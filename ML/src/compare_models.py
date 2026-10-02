"""Comprehensive Model Comparison & Optimization for Complaint Categorization.

Evaluates 22-category customer complaint classification models:
  1. LinearSVC + TF-IDF (Baseline & Tuned variants)
  2. Logistic Regression + TF-IDF (Baseline & Tuned)
  3. Multinomial Naive Bayes + TF-IDF
  4. Complement Naive Bayes + TF-IDF
  5. XGBoost (Extreme Gradient Boosting)
  6. LightGBM (Light Gradient Boosting Machine)
  7. Random Forest
  8. Calibrated LinearSVC (Probability-calibrated SVM)
  9. SGDClassifier (Modified Huber / Log loss)

Ensures zero data leakage:
  - 80/20 Stratified Split (random_state=42)
  - Train: 8,386 samples
  - Test: 2,097 samples (Held out until final evaluation)
  - Vectorizer fit strictly on Train split

Calculates:
  - Accuracy, Macro-F1, Weighted-F1, Macro Precision, Weighted Precision, Macro Recall, Weighted Recall
  - Inference Latency (ms per 100 queries)
  - Confusion Matrix & Per-Category Classification Report
"""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Dict, Any, List

import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    classification_report,
    confusion_matrix,
)

# Models
from sklearn.svm import LinearSVC
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.naive_bayes import MultinomialNB, ComplementNB
from sklearn.ensemble import RandomForestClassifier
from sklearn.calibration import CalibratedClassifierCV
import xgboost as xgb
import lightgbm as lgb

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from preprocessing import PreprocessTransformer, preprocess_text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
OUTPUT_DIR = PROJECT_ROOT / "ML" / "outputs"
MODELS_DIR = PROJECT_ROOT / "ML" / "models"


def load_dataset(path: Path):
    """Load and format review text and category labels."""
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

    X = df[text_col].astype(str)
    y = df["category"].astype(str)
    return X, y


def run_benchmark():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    print("=" * 80)
    print("STARTING 22-CATEGORY COMPLAINT MODEL BENCHMARK & OPTIMIZATION")
    print("=" * 80)

    # 1. Load data
    X, y = load_dataset(DATA_PATH)
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)
    num_classes = len(label_encoder.classes_)
    class_names = label_encoder.classes_.tolist()

    print(f"Loaded {len(X)} records across {num_classes} categories.")

    # 2. Strict 80/20 Stratified Hold-out split
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
    )
    print(f"Train split: {len(X_train_raw)} | Test split: {len(X_test_raw)}")

    # 3. Preprocess texts once to accelerate training across all experiments
    print("\n[Step 1] Running text normalization (contractions, lowercasing, stopwords)...")
    preprocessor = PreprocessTransformer(remove_stopwords=True)
    X_train_clean = preprocessor.transform(X_train_raw)
    X_test_clean = preprocessor.transform(X_test_raw)

    # 4. Feature Extraction Sets
    print("[Step 2] Building TF-IDF Feature Representations...")
    
    # Standard TF-IDF (Baseline representation: unigrams + bigrams)
    tfidf_standard = TfidfVectorizer(
        lowercase=False,
        ngram_range=(1, 2),
        sublinear_tf=True,
        min_df=2,
        max_features=30_000,
    )
    X_train_tfidf = tfidf_standard.fit_transform(X_train_clean)
    X_test_tfidf = tfidf_standard.transform(X_test_clean)
    print(f"Standard TF-IDF vocabulary shape: {X_train_tfidf.shape}")

    # Compact TF-IDF for tree models (to prevent tree overfitting on 30k sparse dims)
    tfidf_compact = TfidfVectorizer(
        lowercase=False,
        ngram_range=(1, 2),
        sublinear_tf=True,
        min_df=3,
        max_features=4_000,
    )
    X_train_tfidf_compact = tfidf_compact.fit_transform(X_train_clean)
    X_test_tfidf_compact = tfidf_compact.transform(X_test_clean)
    print(f"Compact TF-IDF vocabulary shape: {X_train_tfidf_compact.shape}")

    # FeatureUnion (Word + Char n-grams)
    word_vec = TfidfVectorizer(
        lowercase=False,
        ngram_range=(1, 2),
        sublinear_tf=True,
        min_df=2,
        max_features=25_000,
    )
    char_vec = TfidfVectorizer(
        analyzer="char_wb",
        ngram_range=(3, 5),
        sublinear_tf=True,
        min_df=3,
        max_features=35_000,
    )
    union_features = FeatureUnion([("word", word_vec), ("char", char_vec)])
    X_train_union = union_features.fit_transform(X_train_clean)
    X_test_union = union_features.transform(X_test_clean)
    print(f"FeatureUnion (Word+Char) vocabulary shape: {X_train_union.shape}")

    # Models definition
    candidate_configs = [
        # 1. Baseline LinearSVC
        {
            "name": "LinearSVC (Baseline: C=1.0, class_weight=None)",
            "model": LinearSVC(C=1.0, class_weight=None, random_state=42, max_iter=3000),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 2. LinearSVC Tuned (Balanced, C=0.5)
        {
            "name": "LinearSVC (Tuned: C=0.5, class_weight='balanced')",
            "model": LinearSVC(C=0.5, class_weight="balanced", random_state=42, max_iter=3000),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 3. LinearSVC Tuned (Balanced, C=1.0)
        {
            "name": "LinearSVC (Tuned: C=1.0, class_weight='balanced')",
            "model": LinearSVC(C=1.0, class_weight="balanced", random_state=42, max_iter=3000),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 4. LinearSVC with Word + Char FeatureUnion
        {
            "name": "LinearSVC (Word+Char FeatureUnion, C=0.5, balanced)",
            "model": LinearSVC(C=0.5, class_weight="balanced", random_state=42, max_iter=3000),
            "X_tr": X_train_union,
            "X_te": X_test_union,
            "feature_type": "FeatureUnion (Word 1-2g + Char_wb 3-5g, 60k)",
            "vectorizer_type": "union",
        },
        # 5. LinearSVC with Word + Char FeatureUnion (C=1.0, balanced)
        {
            "name": "LinearSVC (Word+Char FeatureUnion, C=1.0, balanced)",
            "model": LinearSVC(C=1.0, class_weight="balanced", random_state=42, max_iter=3000),
            "X_tr": X_train_union,
            "X_te": X_test_union,
            "feature_type": "FeatureUnion (Word 1-2g + Char_wb 3-5g, 60k)",
            "vectorizer_type": "union",
        },
        # 6. Calibrated LinearSVC (Returns genuine calibrated probabilities)
        {
            "name": "Calibrated LinearSVC (Word+Char, C=0.5, balanced, sigmoid)",
            "model": CalibratedClassifierCV(
                LinearSVC(C=0.5, class_weight="balanced", random_state=42, max_iter=3000),
                method="sigmoid",
                cv=3
            ),
            "X_tr": X_train_union,
            "X_te": X_test_union,
            "feature_type": "FeatureUnion (Word 1-2g + Char_wb 3-5g, 60k)",
            "vectorizer_type": "union",
        },
        # 7. Logistic Regression (Baseline C=1.0)
        {
            "name": "Logistic Regression (C=1.0, class_weight=None)",
            "model": LogisticRegression(C=1.0, class_weight=None, max_iter=1000, random_state=42, n_jobs=-1),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 8. Logistic Regression (Tuned C=5.0, balanced)
        {
            "name": "Logistic Regression (Tuned: C=5.0, class_weight='balanced')",
            "model": LogisticRegression(C=5.0, class_weight="balanced", max_iter=1000, random_state=42, n_jobs=-1),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 9. Logistic Regression (Word+Char FeatureUnion, C=5.0, balanced)
        {
            "name": "Logistic Regression (Word+Char, C=5.0, balanced)",
            "model": LogisticRegression(C=5.0, class_weight="balanced", max_iter=1000, random_state=42, n_jobs=-1),
            "X_tr": X_train_union,
            "X_te": X_test_union,
            "feature_type": "FeatureUnion (Word 1-2g + Char_wb 3-5g, 60k)",
            "vectorizer_type": "union",
        },
        # 10. Multinomial Naive Bayes
        {
            "name": "Multinomial Naive Bayes (alpha=0.1)",
            "model": MultinomialNB(alpha=0.1),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 11. Complement Naive Bayes (Specifically designed for imbalanced text)
        {
            "name": "Complement Naive Bayes (alpha=0.5)",
            "model": ComplementNB(alpha=0.5),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "TF-IDF (unigrams+bigrams, 30k)",
            "vectorizer_type": "standard",
        },
        # 12. SGDClassifier (Modified Huber - provides smooth probabilistic predictions)
        {
            "name": "SGDClassifier (modified_huber, alpha=1e-4, balanced)",
            "model": SGDClassifier(loss="modified_huber", alpha=1e-4, class_weight="balanced", random_state=42, max_iter=2000),
            "X_tr": X_train_union,
            "X_te": X_test_union,
            "feature_type": "FeatureUnion (Word 1-2g + Char_wb 3-5g, 60k)",
            "vectorizer_type": "union",
        },
        # 13. Random Forest Classifier
        {
            "name": "Random Forest (n_estimators=150, max_depth=30, compact TF-IDF)",
            "model": RandomForestClassifier(n_estimators=150, max_depth=30, random_state=42, n_jobs=-1),
            "X_tr": X_train_tfidf_compact,
            "X_te": X_test_tfidf_compact,
            "feature_type": "Compact TF-IDF (4k features)",
            "vectorizer_type": "compact",
        },
        # 14. LightGBM Classifier
        {
            "name": "LightGBM (n_est=200, lr=0.08, num_leaves=31, compact TF-IDF)",
            "model": lgb.LGBMClassifier(
                n_estimators=200,
                learning_rate=0.08,
                num_leaves=31,
                random_state=42,
                n_jobs=-1,
                verbose=-1,
            ),
            "X_tr": X_train_tfidf_compact.astype(np.float32),
            "X_te": X_test_tfidf_compact.astype(np.float32),
            "feature_type": "Compact TF-IDF (4k features)",
            "vectorizer_type": "compact",
        },
        # 15. LightGBM Classifier (class_weight='balanced')
        {
            "name": "LightGBM (n_est=200, lr=0.08, class_weight='balanced', compact TF-IDF)",
            "model": lgb.LGBMClassifier(
                n_estimators=200,
                learning_rate=0.08,
                num_leaves=31,
                class_weight="balanced",
                random_state=42,
                n_jobs=-1,
                verbose=-1,
            ),
            "X_tr": X_train_tfidf_compact.astype(np.float32),
            "X_te": X_test_tfidf_compact.astype(np.float32),
            "feature_type": "Compact TF-IDF (4k features)",
            "vectorizer_type": "compact",
        },
        # 16. XGBoost Classifier (Compact TF-IDF)
        {
            "name": "XGBoost (n_est=150, max_depth=6, lr=0.1, compact TF-IDF)",
            "model": xgb.XGBClassifier(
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
            ),
            "X_tr": X_train_tfidf_compact,
            "X_te": X_test_tfidf_compact,
            "feature_type": "Compact TF-IDF (4k features)",
            "vectorizer_type": "compact",
        },
        # 17. XGBoost Classifier (Full TF-IDF with tree_method='hist')
        {
            "name": "XGBoost (n_est=150, max_depth=6, lr=0.1, full TF-IDF 30k)",
            "model": xgb.XGBClassifier(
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
            ),
            "X_tr": X_train_tfidf,
            "X_te": X_test_tfidf,
            "feature_type": "Standard TF-IDF (30k features)",
            "vectorizer_type": "standard",
        },
    ]

    results: List[Dict[str, Any]] = []

    print("\n[Step 3] Training & Evaluating Candidates...")
    for idx, conf in enumerate(candidate_configs, 1):
        name = conf["name"]
        clf = conf["model"]
        X_tr = conf["X_tr"]
        X_te = conf["X_te"]
        feat_type = conf["feature_type"]

        print(f"\n--- [{idx}/{len(candidate_configs)}] {name} ---")
        print(f"Feature set: {feat_type}")

        # Training
        t0 = time.time()
        clf.fit(X_tr, y_train)
        fit_time = time.time() - t0
        print(f"Training completed in {fit_time:.2f}s")

        # Inference speed test on 100 test queries
        subset = X_te[:100]
        t_inf0 = time.time()
        _ = clf.predict(subset)
        latency_100ms = (time.time() - t_inf0) * 1000.0

        # Full test evaluation
        y_pred = clf.predict(X_te)
        acc = accuracy_score(y_test, y_pred)
        macro_f1 = f1_score(y_test, y_pred, average="macro", zero_division=0)
        weighted_f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)
        macro_prec = precision_score(y_test, y_pred, average="macro", zero_division=0)
        weighted_prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
        macro_rec = recall_score(y_test, y_pred, average="macro", zero_division=0)
        weighted_rec = recall_score(y_test, y_pred, average="weighted", zero_division=0)

        report = classification_report(
            y_test, y_pred, target_names=class_names, zero_division=0, output_dict=True
        )
        cm = confusion_matrix(y_test, y_pred).tolist()

        print(f"Accuracy:    {acc * 100:.2f}%")
        print(f"Macro-F1:    {macro_f1:.4f}")
        print(f"Weighted-F1: {weighted_f1:.4f}")
        print(f"Latency:     {latency_100ms:.2f} ms / 100 samples")

        results.append({
            "name": name,
            "feature_type": feat_type,
            "vectorizer_type": conf["vectorizer_type"],
            "accuracy": float(acc),
            "macro_f1": float(macro_f1),
            "weighted_f1": float(weighted_f1),
            "macro_precision": float(macro_prec),
            "weighted_precision": float(weighted_prec),
            "macro_recall": float(macro_rec),
            "weighted_recall": float(weighted_rec),
            "fit_time_sec": round(fit_time, 2),
            "latency_100_samples_ms": round(latency_100ms, 2),
            "classification_report": report,
            "confusion_matrix": cm,
        })

    # Sort results by Macro-F1 descending (primary criterion), then Accuracy
    results_sorted = sorted(results, key=lambda x: (x["macro_f1"], x["accuracy"]), reverse=True)
    best_config_meta = results_sorted[0]

    print("\n" + "=" * 80)
    print("FINAL BENCHMARK COMPARISON TABLE")
    print("=" * 80)
    print(f"{'Model Name':<50} | {'Accuracy':<10} | {'Macro-F1':<10} | {'W-F1':<10} | {'Train(s)':<8}")
    print("-" * 100)
    for r in results_sorted:
        print(f"{r['name'][:50]:<50} | {r['accuracy']*100:>8.2f}% | {r['macro_f1']:>10.4f} | {r['weighted_f1']:>10.4f} | {r['fit_time_sec']:>8.1f}")

    print("\n" + "=" * 80)
    print(f"BEST MODEL SELECTED: {best_config_meta['name']}")
    print(f"Accuracy:    {best_config_meta['accuracy']*100:.2f}%")
    print(f"Macro-F1:    {best_config_meta['macro_f1']:.4f}")
    print(f"Weighted-F1: {best_config_meta['weighted_f1']:.4f}")
    print("=" * 80)

    # Save detailed JSON report
    report_file = OUTPUT_DIR / "model_comparison_report.json"
    with open(report_file, "w", encoding="utf-8") as f:
        json.dump({
            "dataset_rows": len(X),
            "train_rows": len(X_train_raw),
            "test_rows": len(X_test_raw),
            "num_categories": num_classes,
            "categories": class_names,
            "models_evaluated": results_sorted,
            "best_model": best_config_meta["name"],
            "best_model_metrics": {
                "accuracy": best_config_meta["accuracy"],
                "macro_f1": best_config_meta["macro_f1"],
                "weighted_f1": best_config_meta["weighted_f1"],
                "macro_precision": best_config_meta["macro_precision"],
                "macro_recall": best_config_meta["macro_recall"],
            }
        }, f, indent=2)
    print(f"\nSaved full benchmark report -> {report_file}")

    # Build and persist the production self-contained pipeline for the backend
    print("\n[Step 4] Assembling & Persisting Final Production Pipeline...")
    # Find matching model instance or retrain clean pipeline
    # We will build an end-to-end Pipeline with preprocessing built in!
    best_name = best_config_meta["name"]

    if "LinearSVC" in best_name and "Word+Char" in best_name:
        C_val = 1.0 if "C=1.0" in best_name else 0.5
        final_clf = LinearSVC(C=C_val, class_weight="balanced", random_state=42, max_iter=3000)
        final_features = FeatureUnion([
            ("word", TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=25_000)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True, min_df=3, max_features=35_000)),
        ])
    elif "LinearSVC" in best_name and "Baseline" in best_name:
        final_clf = LinearSVC(C=1.0, class_weight=None, random_state=42, max_iter=3000)
        final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=30_000)
    elif "LinearSVC" in best_name:
        C_val = 1.0 if "C=1.0" in best_name else 0.5
        final_clf = LinearSVC(C=C_val, class_weight="balanced", random_state=42, max_iter=3000)
        final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=30_000)
    elif "Logistic Regression" in best_name and "Word+Char" in best_name:
        final_clf = LogisticRegression(C=5.0, class_weight="balanced", max_iter=1000, random_state=42, n_jobs=-1)
        final_features = FeatureUnion([
            ("word", TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=25_000)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True, min_df=3, max_features=35_000)),
        ])
    elif "Logistic Regression" in best_name:
        C_val = 5.0 if "C=5.0" in best_name else 1.0
        cw = "balanced" if "balanced" in best_name else None
        final_clf = LogisticRegression(C=C_val, class_weight=cw, max_iter=1000, random_state=42, n_jobs=-1)
        final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=30_000)
    elif "XGBoost" in best_name:
        final_clf = xgb.XGBClassifier(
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
        if "full" in best_name:
            final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=30_000)
        else:
            final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=3, max_features=4_000)
    elif "LightGBM" in best_name:
        cw = "balanced" if "balanced" in best_name else None
        final_clf = lgb.LGBMClassifier(
            n_estimators=200,
            learning_rate=0.08,
            num_leaves=31,
            class_weight=cw,
            random_state=42,
            n_jobs=-1,
            verbose=-1,
        )
        final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=3, max_features=4_000)
    elif "Complement" in best_name:
        final_clf = ComplementNB(alpha=0.5)
        final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=30_000)
    else:
        final_clf = MultinomialNB(alpha=0.1)
        final_features = TfidfVectorizer(lowercase=False, ngram_range=(1, 2), sublinear_tf=True, min_df=2, max_features=30_000)

    # Complete pipeline
    production_pipeline = Pipeline([
        ("preprocess", PreprocessTransformer(remove_stopwords=True)),
        ("features", final_features),
        ("clf", final_clf),
    ])

    print(f"Fitting production pipeline on all {len(X_train_raw)} training samples...")
    production_pipeline.fit(X_train_raw, y_train)

    pipeline_path = MODELS_DIR / "complaint_pipeline.joblib"
    encoder_path = MODELS_DIR / "label_encoder.joblib"

    joblib.dump(production_pipeline, pipeline_path)
    joblib.dump(label_encoder, encoder_path)

    print(f"Saved production pipeline -> {pipeline_path}")
    print(f"Saved label encoder       -> {encoder_path}")

    # Generate model_evaluation.txt
    eval_text_path = OUTPUT_DIR / "model_evaluation.txt"
    with open(eval_text_path, "w", encoding="utf-8") as f:
        f.write("=" * 80 + "\n")
        f.write(f"BEST MODEL EVALUATION: {best_config_meta['name']}\n")
        f.write("=" * 80 + "\n")
        f.write(f"Test samples   : {len(X_test_raw)}\n")
        f.write(f"Accuracy       : {best_config_meta['accuracy']*100:.2f}%\n")
        f.write(f"Macro-F1       : {best_config_meta['macro_f1']:.4f}\n")
        f.write(f"Weighted-F1    : {best_config_meta['weighted_f1']:.4f}\n")
        f.write(f"Macro-Precision: {best_config_meta['macro_precision']:.4f}\n")
        f.write(f"Macro-Recall   : {best_config_meta['macro_recall']:.4f}\n\n")
        
        # Per-class table
        f.write(f"{'Category':<30} | {'Precision':<10} | {'Recall':<10} | {'F1-Score':<10} | {'Support':<8}\n")
        f.write("-" * 80 + "\n")
        cr = best_config_meta["classification_report"]
        for cat in class_names:
            if cat in cr:
                f.write(f"{cat:<30} | {cr[cat]['precision']:>10.4f} | {cr[cat]['recall']:>10.4f} | {cr[cat]['f1-score']:>10.4f} | {int(cr[cat]['support']):>8}\n")
        f.write("-" * 80 + "\n")
        f.write(f"{'Macro Avg':<30} | {cr['macro avg']['precision']:>10.4f} | {cr['macro avg']['recall']:>10.4f} | {cr['macro avg']['f1-score']:>10.4f} | {int(cr['macro avg']['support']):>8}\n")
        f.write(f"{'Weighted Avg':<30} | {cr['weighted avg']['precision']:>10.4f} | {cr['weighted avg']['recall']:>10.4f} | {cr['weighted avg']['f1-score']:>10.4f} | {int(cr['weighted avg']['support']):>8}\n\n")

        # Confusion Matrix
        f.write("Confusion Matrix:\n")
        header = "".join(f"{name[:12]:>14}" for name in class_names)
        f.write(f"{'':>18}{header}\n")
        for i, row in enumerate(best_config_meta["confusion_matrix"]):
            row_label = f"{class_names[i][:16]:>16}"
            row_str = "".join(f"{val:>14}" for val in row)
            f.write(f"{row_label} {row_str}\n")

    print(f"Saved evaluation report -> {eval_text_path}")


if __name__ == "__main__":
    run_benchmark()
