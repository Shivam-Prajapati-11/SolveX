"""Evaluate the 21-Class LightGBM Complaint Classifier.

Evaluates:
1. Classification metrics on the 21-class stratified hold-out test set.
2. Confidence distribution & rejection rate at the approved threshold (0.70).
3. Precision, Recall, Macro-F1 across all 21 complaint categories.
4. Stress-test rejection on 'Irrelevant or Unclear' records (to ensure they trigger 'Needs Review').
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# Add ML/src to path
SRC_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SRC_DIR.parents[1]
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

from preprocessing import PreprocessTransformer

DEFAULT_DATA = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEFAULT_MODEL_DIR = PROJECT_ROOT / "ML" / "models"
DEFAULT_OUT = PROJECT_ROOT / "ML" / "outputs" / "model_21class_evaluation.txt"

def load_data(path: Path):
    df = pd.read_csv(path)
    text_col = "text"
    if "title" in df.columns:
        df["_feature_text"] = df["title"].fillna("").astype(str) + " " + df["text"].fillna("").astype(str)
        text_col = "_feature_text"
    df = df[df[text_col].astype(str).str.strip() != ""]
    df = df[df["category"].notna() & (df["category"].astype(str).str.strip() != "")]
    return df, text_col

def evaluate_21class(
    data_path: Path = DEFAULT_DATA,
    model_dir: Path = DEFAULT_MODEL_DIR,
    threshold: float = 0.70,
    out_path: Path = DEFAULT_OUT,
):
    pipeline_path = model_dir / "complaint_pipeline_21class.joblib"
    encoder_path = model_dir / "label_encoder_21class.joblib"

    if not pipeline_path.exists() or not encoder_path.exists():
        raise FileNotFoundError(f"21-class artifacts not found in {model_dir}. Run ML/src/train_21class.py first.")

    print(f"[eval] Loading 21-class pipeline: {pipeline_path}")
    pipeline = joblib.load(pipeline_path)
    label_encoder = joblib.load(encoder_path)

    print(f"[eval] Loading data: {data_path}")
    df, text_col = load_data(data_path)

    # 1. 21-class valid complaints test split
    df_21 = df[df["category"] != "Irrelevant or Unclear"].copy()
    X_21 = np.asarray(df_21[text_col], dtype=object)
    y_21 = np.asarray(df_21["category"], dtype=object)
    y_21_enc = label_encoder.transform(y_21)

    _, X_test_21, _, y_test_21 = train_test_split(
        X_21, y_21_enc, test_size=0.2, random_state=42, stratify=y_21_enc
    )

    print(f"[eval] Evaluating on {len(X_test_21)} holdout valid complaint records...")
    probs = pipeline.predict_proba(X_test_21)
    max_probs = np.max(probs, axis=1)
    pred_indices = np.argmax(probs, axis=1)

    # Direct accuracy without rejection
    acc_raw = accuracy_score(y_test_21, pred_indices)

    # With confidence rejection (>= threshold)
    accepted_mask = max_probs >= threshold
    coverage = float(np.mean(accepted_mask))
    acc_covered = accuracy_score(y_test_21[accepted_mask], pred_indices[accepted_mask])

    y_test_names = label_encoder.inverse_transform(y_test_21)
    y_pred_names = label_encoder.inverse_transform(pred_indices)
    report = classification_report(y_test_names, y_pred_names, zero_division=0, digits=4)

    # 2. Stress test on 'Irrelevant or Unclear' records
    df_unclear = df[df["category"] == "Irrelevant or Unclear"].copy()
    X_unclear = np.asarray(df_unclear[text_col], dtype=object)
    unclear_probs = pipeline.predict_proba(X_unclear)
    unclear_max_probs = np.max(unclear_probs, axis=1)
    rejected_unclear_count = int(np.sum(unclear_max_probs < threshold))
    unclear_rejection_rate = rejected_unclear_count / len(X_unclear)

    try:
        rel_pipeline = pipeline_path.relative_to(PROJECT_ROOT)
        rel_encoder = encoder_path.relative_to(PROJECT_ROOT)
    except ValueError:
        rel_pipeline = pipeline_path
        rel_encoder = encoder_path

    lines = []
    lines.append("=" * 70)
    lines.append("21-CLASS LIGHTGBM COMPLAINT CLASSIFIER - EVALUATION REPORT")
    lines.append("=" * 70)
    lines.append(f"Model Pipeline       : {rel_pipeline}")
    lines.append(f"Label Encoder        : {rel_encoder}")
    lines.append(f"Number of Categories : {len(label_encoder.classes_)}")
    lines.append(f"Approved Threshold   : {threshold:.2f}")
    lines.append("")
    lines.append("1. HOLDOUT VALID COMPLAINT PERFORMANCE:")
    lines.append(f"   Holdout Test Samples : {len(X_test_21)}")
    lines.append(f"   Raw Accuracy         : {acc_raw * 100:.2f}%")
    lines.append(f"   Coverage at >= {threshold:.2f} : {coverage * 100:.2f}% ({np.sum(accepted_mask)} / {len(X_test_21)})")
    lines.append(f"   Precision on Covered : {acc_covered * 100:.2f}%")
    lines.append("")
    lines.append("2. UNCLEAR / VAGUE REVIEWS REJECTION EFFICACY:")
    lines.append(f"   Total Unclear Samples: {len(X_unclear)}")
    lines.append(f"   Sent to 'Needs Review': {rejected_unclear_count} ({unclear_rejection_rate * 100:.2f}%)")
    lines.append("")
    lines.append("3. DETAILED PER-CLASS CLASSIFICATION REPORT:")
    lines.append(report)
    lines.append("=" * 70)

    out_text = "\n".join(lines)
    print(out_text)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(out_text, encoding="utf-8")
    print(f"[eval] Report saved -> {out_path}")

def main():
    parser = argparse.ArgumentParser(description="Evaluate 21-class LightGBM model.")
    parser.add_argument("--threshold", type=float, default=0.70)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    evaluate_21class(threshold=args.threshold, out_path=args.out)

if __name__ == "__main__":
    main()
