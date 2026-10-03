"""Train the 21-Class LightGBM Complaint Classification Pipeline.

Rules strictly adhered to:
1. Excludes 'Irrelevant or Unclear' from training labels (keeps only 21 valid complaint categories).
2. Leaves original dataset ML/data/labeled_complaints_phase1.csv unchanged.
3. Preserves preprocessing and feature extraction pipeline:
   - PreprocessTransformer(remove_stopwords=True)
   - TfidfVectorizer(max_features=4000, ngram_range=(1,2), sublinear_tf=True, min_df=3)
   - LGBMClassifier(n_estimators=200, learning_rate=0.08, num_leaves=31, class_weight='balanced', random_state=42)
4. Saves new model pipeline separately as:
   - ML/models/complaint_pipeline_21class.joblib
   - ML/models/label_encoder_21class.joblib
   Original 22-class model is preserved untouched.
"""

from __future__ import annotations

import json
import os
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
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, classification_report
import lightgbm as lgb

from preprocessing import PreprocessTransformer

DATA_PATH = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
OUTPUT_DIR = PROJECT_ROOT / "ML" / "models"
OUTPUT_PIPELINE = OUTPUT_DIR / "complaint_pipeline_21class.joblib"
OUTPUT_ENCODER = OUTPUT_DIR / "label_encoder_21class.joblib"
OUTPUT_METADATA = PROJECT_ROOT / "ML" / "outputs" / "model_21class_metadata.json"

APPROVED_21_CLASSES = [
    "Return/Refund Issue",
    "Audio Issue",
    "Charging Issue",
    "Physical Damage",
    "Connectivity Issue",
    "Battery Issue",
    "Defective Product",
    "Display Issue",
    "Packaging Issue",
    "Product Information Issue",
    "Software Issue",
    "Warranty/Service Issue",
    "Compatibility Issue",
    "Performance Issue",
    "Missing Item",
    "Delivery Issue",
    "Feature Issue",
    "Wrong Product",
    "Build Quality Issue",
    "Power Issue",
    "Product Quality Issue",
]

def load_data():
    df = pd.read_csv(DATA_PATH)
    text_col = "text"
    if "title" in df.columns:
        df["_feature_text"] = df["title"].fillna("").astype(str) + " " + df["text"].fillna("").astype(str)
        text_col = "_feature_text"

    df = df[df[text_col].astype(str).str.strip() != ""]
    df = df[df["category"].notna() & (df["category"].astype(str).str.strip() != "")]

    # Filter out 'Irrelevant or Unclear' in memory
    df_21 = df[df["category"] != "Irrelevant or Unclear"].copy()

    # Verify only approved categories are present
    unexpected = set(df_21["category"].unique()) - set(APPROVED_21_CLASSES)
    if unexpected:
        raise ValueError(f"Unexpected categories found in dataset: {unexpected}")

    return df_21, text_col

def train_and_save():
    print("Loading data for 21-class LightGBM training...")
    df_21, text_col = load_data()
    print(f"Total training candidate samples: {len(df_21)}")
    print(f"Number of categories: {df_21['category'].nunique()}")

    X = df_21[text_col].values
    y_raw = df_21["category"].values

    le = LabelEncoder()
    y_enc = le.fit_transform(y_raw)

    print(f"Classes ({len(le.classes_)}): {list(le.classes_)}")

    # Stratified 80/20 train/test evaluation split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_enc, test_size=0.2, random_state=42, stratify=y_enc
    )
    print(f"Train samples: {len(X_train)}, Test samples: {len(X_test)}")

    pipeline = Pipeline([
        ("preprocess", PreprocessTransformer(remove_stopwords=True)),
        ("features", TfidfVectorizer(
            lowercase=False,
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=3,
            max_features=4000,
        )),
        ("clf", lgb.LGBMClassifier(
            n_estimators=200,
            learning_rate=0.08,
            num_leaves=31,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
            verbose=-1,
        )),
    ])

    print("Fitting 21-class LightGBM pipeline...")
    pipeline.fit(X_train, y_train)

    # Evaluate on test set
    y_pred = pipeline.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Test Accuracy: {acc * 100:.2f}%")

    # Keep pure holdout split: model saved was fitted strictly on X_train, NEVER on X_test
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_METADATA.parent.mkdir(parents=True, exist_ok=True)

    print(f"Saving pipeline (fitted strictly on train split) to: {OUTPUT_PIPELINE}")
    joblib.dump(pipeline, OUTPUT_PIPELINE)

    print(f"Saving label encoder to: {OUTPUT_ENCODER}")
    joblib.dump(le, OUTPUT_ENCODER)

    metadata = {
        "model_type": "LightGBM",
        "num_classes": len(le.classes_),
        "classes": list(le.classes_),
        "train_samples": len(df_21),
        "test_holdout_accuracy": round(float(acc), 4),
        "recommended_confidence_threshold": 0.70,
        "pipeline_file": str(OUTPUT_PIPELINE.name),
        "encoder_file": str(OUTPUT_ENCODER.name),
    }

    with open(OUTPUT_METADATA, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"Saved metadata to: {OUTPUT_METADATA}")
    print("21-Class model training and serialization completed successfully.")

if __name__ == "__main__":
    train_and_save()
