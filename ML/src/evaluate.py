"""Evaluate the saved complaint-categorizer model.

Loads the artifacts written by train.py
    ml/models/complaint_pipeline.joblib
    ml/models/label_encoder.joblib
and reports accuracy, a per-class classification report, and a confusion
matrix on a stratified hold-out split of the labeled data.

Usage:
    python ML/src/evaluate.py
    python ML/src/evaluate.py --data ML/data/labeled_complaints_phase1.csv --model-dir ML/models
"""

from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]  # .../Solvex
DEFAULT_DATA = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEFAULT_MODEL_DIR = PROJECT_ROOT / "ML" / "models"
DEFAULT_OUT = PROJECT_ROOT / "ML" / "outputs" / "model_evaluation.txt"


def load_data(path: Path):
    """Same feature/target extraction as train.py (title + text -> category)."""
    df = pd.read_csv(path)
    text_col = "text"
    if "title" in df.columns:
        df["_feature_text"] = (
            df["title"].fillna("").astype(str)
            + " "
            + df["text"].fillna("").astype(str)
        )
        text_col = "_feature_text"
    df = df[df[text_col].astype(str).str.strip() != ""]
    df = df[df["category"].notna() & (df["category"].astype(str).str.strip() != "")]
    return df[text_col].astype(str), df["category"].astype(str)


def evaluate(
    data_path: Path = DEFAULT_DATA,
    model_dir: Path = DEFAULT_MODEL_DIR,
    test_size: float = 0.2,
    random_state: int = 42,
    out_path: Path = DEFAULT_OUT,
) -> dict:
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import (
        accuracy_score,
        classification_report,
        confusion_matrix,
    )

    pipeline_path = Path(model_dir) / "complaint_pipeline.joblib"
    encoder_path = Path(model_dir) / "label_encoder.joblib"
    if not pipeline_path.exists() or not encoder_path.exists():
        raise FileNotFoundError(
            f"Model artifacts not found in {model_dir}. Run ML/src/train.py first."
        )

    print(f"[eval] Loading pipeline: {pipeline_path}")
    pipeline = joblib.load(pipeline_path)
    label_encoder = joblib.load(encoder_path)

    print(f"[eval] Loading data: {data_path}")
    X, y = load_data(data_path)
    y_encoded = label_encoder.transform(y)

    # Same split as train.py so eval uses the exact hold-out set.
    _, X_test, _, y_test = train_test_split(
        X, y_encoded, test_size=test_size, random_state=random_state, stratify=y_encoded
    )

    print(f"[eval] Predict on {len(X_test)} hold-out rows...")
    y_pred = pipeline.predict(X_test)

    # Report in category names for readability.
    y_test_names = label_encoder.inverse_transform(y_test)
    y_pred_names = label_encoder.inverse_transform(y_pred)

    acc = accuracy_score(y_test_names, y_pred_names)
    report = classification_report(
        y_test_names, y_pred_names, zero_division=0, digits=4
    )
    cm = confusion_matrix(y_test_names, y_pred_names)
    class_names = label_encoder.classes_.tolist()

    try:
        rel_data = Path(data_path).relative_to(PROJECT_ROOT)
        rel_pipeline = Path(pipeline_path).relative_to(PROJECT_ROOT)
    except ValueError:
        rel_data = data_path
        rel_pipeline = pipeline_path

    lines = []
    lines.append("=" * 70)
    lines.append("COMPLAINT CATEGORIZER - MODEL EVALUATION")
    lines.append("=" * 70)
    lines.append(f"Data           : {rel_data}")
    lines.append(f"Model          : {rel_pipeline}")
    lines.append(f"Test rows      : {len(X_test)}")
    lines.append(f"Accuracy       : {acc:.4f}")
    lines.append("")
    lines.append("Classification report (hold-out set):")
    lines.append(report)
    lines.append("")
    lines.append("Confusion matrix (rows = true, cols = predicted):")
    header = "".join(f"{name[:12]:>14}" for name in class_names)
    lines.append(f"{'':>18}{header}")
    for i, row in enumerate(cm):
        row_label = f"{class_names[i][:16]:>16}"
        row_str = "".join(f"{val:>14}" for val in row)
        lines.append(f"{row_label} {row_str}")
    lines.append("")
    lines.append("=" * 70)

    out_text = "\n".join(lines)
    print(out_text)

    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(out_path).write_text(out_text, encoding="utf-8")
    print(f"[eval] Report saved -> {out_path}")

    return {"accuracy": acc, "report": report, "classes": class_names}


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate the saved complaint categorizer.")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="Path to labeled CSV")
    parser.add_argument("--model-dir", type=Path, default=DEFAULT_MODEL_DIR, help="Directory with .joblib artifacts")
    parser.add_argument("--test-size", type=float, default=0.2)
    parser.add_argument("--random-state", type=int, default=42)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Where to write the report")
    args = parser.parse_args()

    evaluate(
        data_path=args.data,
        model_dir=args.model_dir,
        test_size=args.test_size,
        random_state=args.random_state,
        out_path=args.out,
    )


if __name__ == "__main__":
    main()
