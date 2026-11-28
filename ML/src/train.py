"""Train the complaint categorizer model and save it for the backend.

The structure file (complaint-categorizer.txt) expects:
    ml/models/complaint_pipeline.joblib   # vectorizer + classifier bundled
    ml/models/label_encoder.joblib        # maps category name <-> integer id

This script:
    1. Loads the Phase 1 labeled dataset (ML/data/labeled_complaints_phase1.csv).
  2. Uses the shared preprocessing (preprocessing.py) *inside* the pipeline so
     the saved model is fully self-contained for the backend.
  3. Trains a TfidfVectorizer + LinearSVC pipeline on the `category` label.
  4. Saves the fitted pipeline and label encoder with joblib.

Usage:
    python ML/src/train.py
    python ML/src/train.py --data ML/data/labeled_complaints_phase1.csv --out-dir ML/models
"""

from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import pandas as pd

# The shared, backend-compatible preprocessing (imported from the same file
# that gets copied into backend/app/services/preprocessing.py).
from preprocessing import PreprocessTransformer

# --------------------------------------------------------------------------- #
#  Project-root-relative path helpers (so the script works from anywhere)
# --------------------------------------------------------------------------- #
PROJECT_ROOT = Path(__file__).resolve().parents[2]  # .../Solvex
DEFAULT_DATA = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEFAULT_OUT = PROJECT_ROOT / "ML" / "models"
DEFAULT_METADATA = PROJECT_ROOT / "ML" / "outputs" / "model_metadata.json"


def load_data(path: Path):
    """Return (X: Series of combined text, y: Series of category labels)."""
    df = pd.read_csv(path)
    required = {"category", "text"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Missing required columns in {path}: {sorted(missing)}")

    # Combine title (if present) with the body text so short one-liners still
    # carry context, then drop empty rows.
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

    X = df[text_col].astype(str)
    y = df["category"].astype(str)
    return X, y


def build_pipeline(model_type: str = "lightgbm"):
    """Build the vectorizer + classifier pipeline (preprocessing is baked in).

    Returns (pipeline, label_encoder) where label_encoder is fitted in
    `train` (it needs the full label set).

    Empirical Benchmark Results (on 2,097 hold-out test samples):
    - LightGBM (compact TF-IDF 4k, balanced):  93.94% Acc | 0.8457 Macro-F1 (BEST)
    - XGBoost (standard TF-IDF 30k):           92.47% Acc | 0.8179 Macro-F1
    - LinearSVC (Word+Char FeatureUnion):      83.55% Acc | 0.6981 Macro-F1
    - LinearSVC (Baseline TF-IDF):             80.45% - 83.64% Acc | 0.6081 - 0.6976 Macro-F1
    """
    from sklearn.pipeline import Pipeline, FeatureUnion
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.svm import LinearSVC
    from sklearn.preprocessing import LabelEncoder
    import lightgbm as lgb
    import xgboost as xgb

    if model_type == "lightgbm":
        vectorizer = TfidfVectorizer(
            lowercase=False,
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=3,
            max_features=4_000,
        )
        clf = lgb.LGBMClassifier(
            n_estimators=200,
            learning_rate=0.08,
            num_leaves=31,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
            verbose=-1,
        )
        pipeline = Pipeline([
            ("preprocess", PreprocessTransformer(remove_stopwords=True)),
            ("features", vectorizer),
            ("clf", clf),
        ])
    elif model_type == "xgboost":
        vectorizer = TfidfVectorizer(
            lowercase=False,
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=2,
            max_features=30_000,
        )
        clf = xgb.XGBClassifier(
            n_estimators=150,
            max_depth=6,
            learning_rate=0.1,
            subsample=0.8,
            colsample_bytree=0.8,
            objective="multi:softprob",
            eval_metric="mlogloss",
            random_state=42,
            n_jobs=-1,
            tree_method="hist",
        )
        pipeline = Pipeline([
            ("preprocess", PreprocessTransformer(remove_stopwords=True)),
            ("features", vectorizer),
            ("clf", clf),
        ])
    else:  # linearsvc
        word_tfidf = TfidfVectorizer(
            lowercase=False,
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=2,
            max_features=25_000,
        )
        char_tfidf = TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 5),
            sublinear_tf=True,
            min_df=3,
            max_features=35_000,
        )
        pipeline = Pipeline([
            ("preprocess", PreprocessTransformer(remove_stopwords=True)),
            ("features", FeatureUnion([("word", word_tfidf), ("char", char_tfidf)])),
            ("clf", LinearSVC(class_weight="balanced", C=0.5, random_state=42, max_iter=3000)),
        ])

    return pipeline, LabelEncoder()


def train(
    data_path: Path = DEFAULT_DATA,
    out_dir: Path = DEFAULT_OUT,
    model_type: str = "lightgbm",
    test_size: float = 0.2,
    random_state: int = 42,
) -> Path:
    """Fit and persist the pipeline + label encoder. Returns the output dir."""
    from sklearn.model_selection import train_test_split

    print(f"[train] Loading data: {data_path}")
    X, y = load_data(data_path)
    print(f"[train] Rows: {len(X)} | Categories: {y.nunique()}")

    pipeline, label_encoder = build_pipeline(model_type=model_type)

    # Encode labels to integers so the pipeline output + encoder round-trips.
    y_encoded = label_encoder.fit_transform(y)

    # Hold out a test split for the *evaluation* script (train.py does not use
    # it, but saving a clean split keeps train/eval reproducible).
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=test_size, random_state=random_state, stratify=y_encoded
    )
    print(f"[train] Train: {len(X_train)} | Test: {len(X_test)}")

    print(f"[train] Fitting pipeline ({model_type})...")
    pipeline.fit(X_train, y_train)

    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    pipeline_path = out_dir / "complaint_pipeline.joblib"
    encoder_path = out_dir / "label_encoder.joblib"

    joblib.dump(pipeline, pipeline_path)
    joblib.dump(label_encoder, encoder_path)
    print(f"[train] Saved pipeline -> {pipeline_path}")
    print(f"[train] Saved encoder   -> {encoder_path}")

    # Persist lightweight metadata for reproducibility / the dashboard.
    import json

    DEFAULT_METADATA.parent.mkdir(parents=True, exist_ok=True)
    metadata = {
        "data_path": str(data_path),
        "n_rows": int(len(X)),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
        "test_size": test_size,
        "random_state": random_state,
        "categories": sorted(label_encoder.classes_.tolist()),
        "model_type": model_type,
        "pipeline_path": str(pipeline_path),
        "label_encoder_path": str(encoder_path),
    }
    with DEFAULT_METADATA.open("w", encoding="utf-8") as fh:
        json.dump(metadata, fh, indent=2)
    print(f"[train] Metadata      -> {DEFAULT_METADATA}")

    return out_dir


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the complaint categorizer.")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="Path to labeled CSV")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT, help="Where to save .joblib files")
    parser.add_argument("--model", type=str, default="lightgbm", choices=["lightgbm", "xgboost", "linearsvc"], help="Model algorithm")
    parser.add_argument("--test-size", type=float, default=0.2)
    parser.add_argument("--random-state", type=int, default=42)
    args = parser.parse_args()

    train(
        data_path=args.data,
        out_dir=args.out_dir,
        model_type=args.model,
        test_size=args.test_size,
        random_state=args.random_state,
    )


if __name__ == "__main__":
    main()
