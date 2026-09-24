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
PROJECT_ROOT = Path(__file__).resolve().parents[2]  # .../SGP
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


def build_pipeline():
    """Build the vectorizer + classifier pipeline (preprocessing is baked in).

    Returns (pipeline, label_encoder) where label_encoder is fitted in
    `train` (it needs the full label set).

    Config chosen empirically (see ML/notebooks experiments / evaluate output):
    - preprocess: lowercase + remove stopwords (negation words kept)
    - features:   word TF-IDF (1-2 grams) UNION character TF-IDF (char_wb 3-5)
    - classifier: LinearSVC(C=0.5, class_weight='balanced')
    This reached ~78% test accuracy / ~0.74 macro-F1 on the held-out set.
    """
    from sklearn.pipeline import Pipeline, FeatureUnion
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.svm import LinearSVC
    from sklearn.preprocessing import LabelEncoder

    # Word-level features (already-lowercased text from preprocessing step).
    word_tfidf = TfidfVectorizer(
        lowercase=False,  # preprocessing already lowercased
        ngram_range=(1, 2),
        sublinear_tf=True,
        min_df=2,
        max_features=30_000,
    )
    # Character-level features: capture subword patterns / typos (e.g. "charg",
    # "brken", "batty") that word n-grams would miss.
    char_tfidf = TfidfVectorizer(
        analyzer="char_wb",
        ngram_range=(3, 5),
        sublinear_tf=True,
        min_df=3,
        max_features=50_000,
    )

    pipeline = Pipeline(
        steps=[
            # 1. Shared preprocessing (lowercase, remove stopwords, keep negations)
            ("preprocess", PreprocessTransformer(remove_stopwords=True)),
            # 2. Combine word + character TF-IDF features
            ("features", FeatureUnion([("word", word_tfidf), ("char", char_tfidf)])),
            # 3. Linear SVM (near-best for text); balanced handles class imbalance.
            ("clf", LinearSVC(class_weight="balanced", C=0.5, random_state=42, max_iter=3000)),
        ]
    )
    return pipeline, LabelEncoder()


def train(
    data_path: Path = DEFAULT_DATA,
    out_dir: Path = DEFAULT_OUT,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Path:
    """Fit and persist the pipeline + label encoder. Returns the output dir."""
    from sklearn.model_selection import train_test_split

    print(f"[train] Loading data: {data_path}")
    X, y = load_data(data_path)
    print(f"[train] Rows: {len(X)} | Categories: {y.nunique()}")

    pipeline, label_encoder = build_pipeline()

    # Encode labels to integers so the pipeline output + encoder round-trips.
    y_encoded = label_encoder.fit_transform(y)

    # Hold out a test split for the *evaluation* script (train.py does not use
    # it, but saving a clean split keeps train/eval reproducible).
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=test_size, random_state=random_state, stratify=y_encoded
    )
    print(f"[train] Train: {len(X_train)} | Test: {len(X_test)}")

    print("[train] Fitting pipeline (preprocess -> tfidf -> LinearSVC)...")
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
        "model_type": "FeatureUnion(word+char TF-IDF) + LinearSVC",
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
    parser.add_argument("--test-size", type=float, default=0.2)
    parser.add_argument("--random-state", type=int, default=42)
    args = parser.parse_args()

    train(
        data_path=args.data,
        out_dir=args.out_dir,
        test_size=args.test_size,
        random_state=args.random_state,
    )


if __name__ == "__main__":
    main()
