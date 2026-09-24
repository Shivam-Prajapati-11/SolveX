"""Audit auto-labeled rows and merge verified high-confidence rows into training data.

``auto_label_pipeline.py`` writes model *predictions* (not ground truth) into
``ML/data/auto_labeled``. The classic model scored a prediction as
"Auto-labeled" when its decision-fn confidence was >= a threshold. Those
predictions are *not* verified labels, so blindly adding them to the training
set would train a new model on the old model's own guesses.

This script performs an **independent cross-model audit** by re-scoring each
auto-labeled row with the fine-tuned DistilBERT model and keeping a row as a
**verified** label only when the classic prediction and the BERT prediction
agree on the same category AND the BERT softmax probability >= --bert-threshold.

Usage:
    python ML/src/audit_merge.py
    python ML/src/audit_merge.py --bert-threshold 0.7 --out data/labeled_complaints_phase1.csv

The canonical training file is ML/data/labeled_complaints_phase1.csv. It is read,
new verified rows are merged in, and the same file is written back in place.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import torch

# Allow importing the shared preprocessing module from src/.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from preprocessing import preprocess_text  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_AUTO_LABELED = PROJECT_ROOT / "ML" / "data" / "auto_labeled" / "electronics_review_dataset_labeled.csv"
DEFAULT_TRAIN = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEFAULT_OUT = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEFAULT_BERT_MODEL = PROJECT_ROOT / "ML" / "deep_learning" / "models" / "bert_complaint_model"
DEFAULT_BERT_ENCODER = PROJECT_ROOT / "ML" / "deep_learning" / "models" / "bert_label_encoder.joblib"
DEFAULT_REPORT = PROJECT_ROOT / "ML" / "outputs" / "audit_report.json"

TEXT_COLUMNS = ("text", "review_text", "review", "reviewText", "comments", "description")
TITLE_COLUMNS = ("title", "review_title", "summary", "headline")
CATEGORY_COLUMNS = ("category", "predicted_category")

RENAME_MAP = {"predicted_category": "category"}

PRIORITY_MAP = {
    "Battery Issue": "High",
    "Charging Issue": "Medium",
    "Power Issue": "Medium",
    "Performance Issue": "Medium",
    "Connectivity Issue": "Medium",
    "Software Issue": "Medium",
    "Display Issue": "Medium",
    "Audio Issue": "Medium",
    "Defective Product": "High",
    "Physical Damage": "High",
    "Build Quality Issue": "Medium",
    "Product Quality Issue": "Medium",
    "Missing Item": "High",
    "Delivery Issue": "Medium",
    "Wrong Product": "Medium",
    "Packaging Issue": "Medium",
    "Compatibility Issue": "Medium",
    "Feature Issue": "Medium",
    "Product Information Issue": "Medium",
    "Return/Refund Issue": "Medium",
    "Warranty/Service Issue": "Medium",
    "Irrelevant or Unclear": "Low",
}

DEPARTMENT_MAP = {
    "Battery Issue": "QA / Product Support",
    "Charging Issue": "QA / Product Support",
    "Power Issue": "QA / Product Support",
    "Performance Issue": "QA / Product Support",
    "Connectivity Issue": "QA / Product Support",
    "Software Issue": "QA / Product Support",
    "Display Issue": "QA / Product Support",
    "Audio Issue": "QA / Product Support",
    "Defective Product": "QA / Product Support",
    "Physical Damage": "Returns / QA",
    "Build Quality Issue": "QA / Product Support",
    "Product Quality Issue": "QA / Product Support",
    "Missing Item": "Operations / Fulfillment",
    "Wrong Product": "Operations / Fulfillment",
    "Delivery Issue": "Logistics / Shipping",
    "Packaging Issue": "Logistics / Packaging",
    "Compatibility Issue": "QA / Product Support",
    "Feature Issue": "QA / Product Support",
    "Product Information Issue": "QA / Product Support",
    "Return/Refund Issue": "Returns / Support",
    "Warranty/Service Issue": "Warranty / Service",
    "Irrelevant or Unclear": "Manual Review / Ignore for modeling",
}

def find_column(columns, candidates) -> str | None:
    """Return the actual column name matching one of the candidates (case-insensitive)."""
    by_lower = {str(c).lower(): c for c in columns}
    for cand in candidates:
        if cand.lower() in by_lower:
            return by_lower[cand.lower()]
    return None


def build_feature_text(frame: pd.DataFrame) -> pd.Series:
    """Match train.py: combine optional title with required text."""
    text_col = find_column(frame.columns, TEXT_COLUMNS)
    if text_col is None:
        raise ValueError("No review-text column found in auto-labeled file.")
    title_col = find_column(frame.columns, TITLE_COLUMNS)
    text = frame[text_col].fillna("").astype(str)
    if title_col is not None:
        text = frame[title_col].fillna("").astype(str) + " " + text
    return text.str.strip()


def predict_bert(feature_series: pd.Series, model_dir, encoder_path, batch_size, device):
    """Return (bert_categories, bert_probs) aligned to feature_series order."""
    from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification

    tokenizer = DistilBertTokenizerFast.from_pretrained(model_dir)
    model = DistilBertForSequenceClassification.from_pretrained(model_dir)
    model.to(device)
    model.eval()

    label_encoder = joblib.load(encoder_path)
    classes = label_encoder.classes_

    pred_ids: list[int] = []
    probs: list[float] = []
    texts = feature_series.fillna("").tolist()
    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        inputs = tokenizer(batch, padding=True, truncation=True, max_length=128, return_tensors="pt")
        inputs = {k: v.to(device) for k, v in inputs.items()}
        with torch.no_grad():
            logits = model(**inputs).logits
            p = torch.softmax(logits, dim=-1).cpu().numpy()
        pred_ids.extend(np.argmax(p, axis=-1).tolist())
        probs.extend(p.max(axis=-1).tolist())

    categories = [classes[i] for i in pred_ids]
    return categories, probs

def main() -> None:
    parser = argparse.ArgumentParser(description="Audit auto-labeled rows with BERT and merge verified rows into training data.")
    parser.add_argument("--auto-labeled", type=Path, default=DEFAULT_AUTO_LABELED)
    parser.add_argument("--train", type=Path, default=DEFAULT_TRAIN)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--bert-model", type=Path, default=DEFAULT_BERT_MODEL)
    parser.add_argument("--bert-encoder", type=Path, default=DEFAULT_BERT_ENCODER)
    parser.add_argument("--bert-threshold", type=float, default=0.7, help="Min BERT softmax prob to accept a verified label")
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--device", type=str, default=None, help="cpu / cuda / mps (auto-detected if omitted)")
    args = parser.parse_args()

    if not 0.0 <= args.bert_threshold <= 1.0:
        parser.error("--bert-threshold must be between 0 and 1")

    device = args.device
    if device is None:
        device = "cuda" if torch.cuda.is_available() else "cpu"
        if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            device = "mps"

    # 1. Load the existing (human-reviewed) training set.
    train = pd.read_csv(args.train)
    train_cols = list(train.columns)
    print(f"[audit] Training rows: {len(train)} ({args.train.name})")

    # 2. Keep only the high-confidence auto-labeled rows.
    auto = pd.read_csv(args.auto_labeled)
    status_col = find_column(auto.columns, ("review_status",))
    if status_col is None:
        raise ValueError("auto-labeled file has no review_status column")
    auto = auto[auto[status_col].astype(str).str.strip() == "Auto-labeled"].copy()
    print(f"[audit] Auto-labeled rows to audit: {len(auto)} ({args.auto_labeled.name})")

    cat_col = find_column(auto.columns, CATEGORY_COLUMNS)
    if cat_col is None:
        raise ValueError("auto-labeled file has no category/predicted_category column")
    classic_cats = auto[cat_col].astype(str)
    feature_series = build_feature_text(auto)

    # 3. Independent audit with BERT.
    print(f"[audit] Running BERT verification on device={device} ...")
    bert_cats, bert_probs = predict_bert(feature_series, args.bert_model, args.bert_encoder, args.batch_size, device)
    auto["_bert_category"] = bert_cats
    auto["_bert_prob"] = bert_probs

    agree = (auto["_bert_category"] == classic_cats).to_numpy()
    high_bert = (auto["_bert_prob"] >= args.bert_threshold).to_numpy()
    verified_mask = agree & high_bert
    verified = auto[verified_mask].copy()
    print(
        f"[audit] Classic==BERT agreement: {int(agree.sum())}/{len(auto)} | "
        f"BERT prob>=threshold: {int(high_bert.sum())} | Verified (both): {len(verified)}"
    )

    # 4. Map verified rows into the training-file schema.
    verified = verified.rename(columns=RENAME_MAP)
    for drop_col in ("_bert_category", "_bert_prob", "review_status", "source_file"):
        if drop_col in verified.columns:
            verified = verified.drop(columns=[drop_col])

    # Ensure the verified category label is present.
    verified["category"] = classic_cats.to_numpy()[verified_mask]

    # Fill auxiliary training columns to match the training schema.
    verified["prelabel_suggestion"] = classic_cats.to_numpy()[verified_mask].astype(str)
    if "legacy_category" not in verified.columns:
        verified["legacy_category"] = ""
    if "priority" not in verified.columns or verified["priority"].isna().any():
        verified["priority"] = verified["category"].map(PRIORITY_MAP)
    if "department" not in verified.columns or verified["department"].isna().any():
        verified["department"] = verified["category"].map(DEPARTMENT_MAP)
    if "text_preprocessed" not in verified.columns:
        verified["text_preprocessed"] = verified["text"].fillna("").map(lambda t: preprocess_text(str(t)))

    # Align column order to the training schema, padding any missing columns.
    for c in train_cols:
        if c not in verified.columns:
            verified[c] = ""
    verified = verified[train_cols].copy()

    # 5. Deduplicate: drop verified rows already present in the training set (title+text match).
    train_key = (train["title"].fillna("").astype(str) + "||" + train["text"].fillna("").astype(str)).str.lower()
    verified_key = (verified["title"].fillna("").astype(str) + "||" + verified["text"].fillna("").astype(str)).str.lower()
    known = set(train_key)
    new_rows = verified[~verified_key.isin(known) & (verified_key != "||")]
    print(f"[audit] Verified rows after deduplication: {len(new_rows)}")

    # 6. Build and write the extended training set.
    extended = pd.concat([train, new_rows], ignore_index=True)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    extended.to_csv(args.out, index=False)
    print(f"[audit] Extended training set -> {args.out} ({len(extended)} rows)")

    # 7. Write the audit report.
    report = {
        "auto_labeled_rows": int(len(auto)),
        "bert_threshold": args.bert_threshold,
        "agreement_rows": int(agree.sum()),
        "high_bert_rows": int(high_bert.sum()),
        "verified_rows": int(len(verified)),
        "new_rows_added": int(len(new_rows)),
        "original_train_rows": int(len(train)),
        "extended_train_rows": int(len(extended)),
        "added_by_category": new_rows["category"].value_counts().to_dict(),
        "note": (
            "Verified = classic model high-confidence prediction agrees with "
            "DistilBERT top prediction and BERT softmax prob >= bert_threshold. "
            "Disagreements were discarded, not trusted."
        ),
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"[audit] Report -> {args.report}")
    print("[audit] Done.")


if __name__ == "__main__":
    main()