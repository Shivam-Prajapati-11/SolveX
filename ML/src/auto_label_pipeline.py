"""Automatically label newly-arrived complaint review CSV files.

Drop one or more CSV files into ``ML/data/incoming`` and run:

    python ML/src/auto_label_pipeline.py

For each input file, the script uses the saved *classic* TF-IDF + LinearSVC
model, writes an enriched CSV under ``ML/data/auto_labeled``, and creates a
category-count summary.  Use ``--watch`` to keep polling the input directory.

The output category is a model prediction, not a verified ground-truth label.
Rows below the confidence threshold are marked ``Needs Manual Review`` and
should be reviewed before adding them to the Phase 1 labeled dataset for retraining.
"""

from __future__ import annotations

import argparse
import json
import re
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_INPUT_DIR = PROJECT_ROOT / "ML" / "data" / "incoming"
DEFAULT_OUTPUT_DIR = PROJECT_ROOT / "ML" / "data" / "auto_labeled"
DEFAULT_MODEL_DIR = PROJECT_ROOT / "ML" / "models"

TEXT_COLUMNS = ("text", "review_text", "review", "reviewText", "comments", "description")
TITLE_COLUMNS = ("title", "review_title", "summary", "headline")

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


def find_column(columns, candidates: tuple[str, ...]) -> str | None:
    """Return a matching column name, case-insensitively."""
    by_lower = {str(column).lower(): column for column in columns}
    for candidate in candidates:
        if candidate.lower() in by_lower:
            return by_lower[candidate.lower()]
    return None


def build_features(frame: pd.DataFrame) -> tuple[pd.Series, str, str | None]:
    """Match training behaviour: combine optional title with required text."""
    text_column = find_column(frame.columns, TEXT_COLUMNS)
    if text_column is None:
        expected = ", ".join(TEXT_COLUMNS)
        raise ValueError(f"No review-text column found. Expected one of: {expected}")

    title_column = find_column(frame.columns, TITLE_COLUMNS)
    text = frame[text_column].fillna("").astype(str)
    if title_column is not None:
        text = frame[title_column].fillna("").astype(str) + " " + text
    return text, str(text_column), None if title_column is None else str(title_column)


def filter_complaints(frame: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, int]]:
    """Apply the same complaint-selection rules as 01_data_filtering.ipynb.

    Datasets without ``rating`` / ``verified_purchase`` are accepted unchanged,
    which keeps the runner usable for genuinely new complaint CSV exports.
    """
    before = len(frame)
    result = frame.loc[:, ~frame.columns.astype(str).str.startswith("Unnamed:")].copy()
    text_column = find_column(result.columns, TEXT_COLUMNS)
    title_column = find_column(result.columns, TITLE_COLUMNS)
    if text_column is None:
        raise ValueError("Cannot filter data without a review-text column.")

    if "rating" in result.columns:
        result = result[pd.to_numeric(result["rating"], errors="coerce") <= 2]
    if "verified_purchase" in result.columns:
        verified = result["verified_purchase"].astype(str).str.strip().str.lower()
        result = result[verified.isin({"true", "1", "yes"})]

    required = [text_column] + ([title_column] if title_column is not None else [])
    result = result.dropna(subset=required)
    for column in required:
        cleaned = result[column].astype(str).str.replace(r"<[^>]+>", "", regex=True)
        result[column] = cleaned.str.replace(r"\s+", " ", regex=True).str.strip()
        result = result[result[column].ne("")]

    # A text with no word characters is effectively emoji/punctuation only.
    result = result[result[text_column].str.contains(r"\w", regex=True, na=False)]
    result = result[result[text_column].str.len() >= 10]
    result = result.drop_duplicates(subset=[text_column])
    return result.reset_index(drop=True), {"input_rows": before, "complaint_rows": len(result)}


def relative_confidence(scores: np.ndarray) -> np.ndarray:
    """Turn LinearSVC decision scores into a relative 0--1 confidence score.

    LinearSVC has no calibrated ``predict_proba``. Softmax-normalising its
    decision scores supplies a useful ranking for review triage, but should
    not be interpreted as a calibrated probability.
    """
    scores = np.asarray(scores, dtype=float)
    if scores.ndim == 1:
        # Binary LinearSVC exposes one signed score. This helper also remains
        # correct if reused with a different number of categories.
        scores = np.column_stack((-scores, scores))
    shifted = scores - scores.max(axis=1, keepdims=True)
    probabilities = np.exp(shifted)
    probabilities /= probabilities.sum(axis=1, keepdims=True)
    return probabilities.max(axis=1)


def load_artifacts(model_dir: Path):
    pipeline_path = model_dir / "complaint_pipeline.joblib"
    encoder_path = model_dir / "label_encoder.joblib"
    if not pipeline_path.exists() or not encoder_path.exists():
        raise FileNotFoundError(
            f"Missing classic-model artifacts in {model_dir}. Run ML/src/train.py first."
        )
    return joblib.load(pipeline_path), joblib.load(encoder_path)


def label_file(
    input_path: Path,
    output_dir: Path,
    pipeline,
    label_encoder,
    confidence_threshold: float,
    overwrite: bool,
    batch_size: int,
) -> Path | None:
    output_path = output_dir / f"{input_path.stem}_labeled.csv"
    if output_path.exists() and not overwrite and output_path.stat().st_mtime >= input_path.stat().st_mtime:
        print(f"[skip] Already processed: {input_path.name}")
        return None

    frame = pd.read_csv(input_path)
    frame, filter_stats = filter_complaints(frame)
    features, text_column, title_column = build_features(frame)
    if frame.empty:
        print(f"[skip] No eligible complaint rows after filtering: {input_path.name}")
        return None

    # Transform once per batch; calling Pipeline.predict and decision_function
    # separately would transform large CSVs twice and consume excessive memory.
    feature_pipeline = pipeline[:-1]
    classifier = pipeline.named_steps["clf"]
    predicted_chunks = []
    confidence_chunks = []
    for start in range(0, len(features), batch_size):
        batch = features.iloc[start : start + batch_size]
        transformed = feature_pipeline.transform(batch)
        predicted_chunks.append(classifier.predict(transformed))
        confidence_chunks.append(relative_confidence(classifier.decision_function(transformed)))
    predicted_ids = np.concatenate(predicted_chunks)
    predicted_categories = label_encoder.inverse_transform(predicted_ids)
    confidence = np.concatenate(confidence_chunks)

    result = frame.copy()
    result["predicted_category"] = predicted_categories
    result["confidence"] = np.round(confidence, 4)
    result["review_status"] = np.where(
        confidence >= confidence_threshold, "Auto-labeled", "Needs Manual Review"
    )
    result["priority"] = result["predicted_category"].map(PRIORITY_MAP)
    result["department"] = result["predicted_category"].map(DEPARTMENT_MAP)
    result["source_file"] = input_path.name

    output_dir.mkdir(parents=True, exist_ok=True)
    result.to_csv(output_path, index=False)

    counts = (
        result.groupby(["predicted_category", "review_status"], dropna=False)
        .size()
        .reset_index(name="count")
        .sort_values("count", ascending=False)
    )
    counts_path = output_dir / f"{input_path.stem}_summary.csv"
    counts.to_csv(counts_path, index=False)

    metadata = {
        "input_file": str(input_path),
        "output_file": str(output_path),
        **filter_stats,
        "rows": int(len(result)),
        "text_column": text_column,
        "title_column": title_column,
        "confidence_threshold": confidence_threshold,
        "auto_labeled_rows": int((result["review_status"] == "Auto-labeled").sum()),
        "manual_review_rows": int((result["review_status"] == "Needs Manual Review").sum()),
        "confidence_note": "Relative LinearSVC decision-score confidence; not calibrated probability.",
    }
    metadata_path = output_dir / f"{input_path.stem}_metadata.json"
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print(
        f"[done] {input_path.name}: {len(result)} rows -> {output_path.name} "
        f"({metadata['auto_labeled_rows']} auto, {metadata['manual_review_rows']} review)"
    )
    return output_path


def process_once(input_path: Path, output_dir: Path, model_dir: Path, threshold: float, overwrite: bool, batch_size: int) -> int:
    if input_path.is_file():
        files = [input_path]
    else:
        input_path.mkdir(parents=True, exist_ok=True)
        files = sorted(path for path in input_path.glob("*.csv") if path.is_file())

    if not files:
        print(f"[wait] No CSV files found in {input_path}")
        return 0

    pipeline, label_encoder = load_artifacts(model_dir)
    processed = 0
    for file_path in files:
        if label_file(file_path, output_dir, pipeline, label_encoder, threshold, overwrite, batch_size):
            processed += 1
    return processed


def main() -> None:
    parser = argparse.ArgumentParser(description="Auto-label new complaint-review CSV files with the classic ML model.")
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT_DIR, help="CSV file or directory to process")
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--model-dir", type=Path, default=DEFAULT_MODEL_DIR)
    parser.add_argument("--threshold", type=float, default=0.65, help="Relative confidence needed for auto-labeling")
    parser.add_argument("--overwrite", action="store_true", help="Process files even when an up-to-date output exists")
    parser.add_argument("--watch", action="store_true", help="Keep polling the input directory for new CSV files")
    parser.add_argument("--interval", type=int, default=30, help="Seconds between --watch scans")
    parser.add_argument("--batch-size", type=int, default=256, help="Rows predicted at once; lower this if memory is limited")
    args = parser.parse_args()

    if not 0.0 <= args.threshold <= 1.0:
        parser.error("--threshold must be between 0 and 1")
    if args.watch and args.input.is_file():
        parser.error("--watch requires --input to be a directory")

    while True:
        process_once(args.input, args.output_dir, args.model_dir, args.threshold, args.overwrite, args.batch_size)
        if not args.watch:
            break
        print(f"[watch] Checking again in {args.interval} seconds. Press Ctrl+C to stop.")
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
