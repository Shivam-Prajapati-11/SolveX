"""Isolated evaluation script for testing 21-class LightGBM model.

DO NOT MODIFY EXISTING FILES.
This script is strictly read-only with respect to existing project files and models.
Trains an experimental 21-class LightGBM model in-memory and evaluates:
1. Classification metrics on the 21-class hold-out test split.
2. Comparison with existing 22-class baseline.
3. Confidence threshold analysis for Needs Review rejection.
4. Stress test on held-out 'Irrelevant or Unclear' records (rejection efficacy).
5. Department routing simulation.
"""

from __future__ import annotations
import sys
from pathlib import Path

# Add ML/src to path for imports
SRC_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SRC_DIR.parents[1]
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix,
)
import lightgbm as lgb
from preprocessing import PreprocessTransformer

DATA_PATH = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"

# Centralized Department Mapping for Department Routing Evaluation
DEPARTMENT_MAP = {
    # TECHNICAL SUPPORT (10)
    "Audio Issue": "Technical Support",
    "Charging Issue": "Technical Support",
    "Connectivity Issue": "Technical Support",
    "Battery Issue": "Technical Support",
    "Display Issue": "Technical Support",
    "Software Issue": "Technical Support",
    "Compatibility Issue": "Technical Support",
    "Performance Issue": "Technical Support",
    "Feature Issue": "Technical Support",
    "Power Issue": "Technical Support",

    # PRODUCT SUPPORT (6)
    "Defective Product": "Product Support",
    "Physical Damage": "Product Support",
    "Build Quality Issue": "Product Support",
    "Product Quality Issue": "Product Support",
    "Product Information Issue": "Product Support",
    "Warranty/Service Issue": "Product Support",

    # ORDER / DELIVERY TEAM (5)
    "Return/Refund Issue": "Order / Delivery Team",
    "Packaging Issue": "Order / Delivery Team",
    "Missing Item": "Order / Delivery Team",
    "Delivery Issue": "Order / Delivery Team",
    "Wrong Product": "Order / Delivery Team",
}

def load_raw_data():
    df = pd.read_csv(DATA_PATH)
    text_col = "text"
    if "title" in df.columns:
        df["_feature_text"] = df["title"].fillna("").astype(str) + " " + df["text"].fillna("").astype(str)
        text_col = "_feature_text"
    df = df[df[text_col].astype(str).str.strip() != ""]
    df = df[df["category"].notna() & (df["category"].astype(str).str.strip() != "")]
    return df, text_col

def run_experiment():
    print("=" * 70)
    print("STEP 1: INSPECTING EXISTING PIPELINE & DATASET")
    print("=" * 70)
    df, text_col = load_raw_data()
    print(f"Total rows in dataset: {len(df)}")
    print(f"Total categories: {df['category'].nunique()}")
    
    cat_counts = df["category"].value_counts()
    print("\nCategory Distribution:")
    for cat, count in cat_counts.items():
        print(f"  - {cat:30s}: {count:5d} ({count/len(df)*100:5.2f}%)")

    # Split full dataset with same 80/20 stratified split as existing 22-class model
    y_full = df["category"].values
    X_full = df[text_col].values
    X_train_full, X_test_full, y_train_full, y_test_full = train_test_split(
        X_full, y_full, test_size=0.2, random_state=42, stratify=y_full
    )
    print(f"\n22-Class Split: Train={len(X_train_full)}, Test={len(X_test_full)}")
    unclear_test_mask = (y_test_full == "Irrelevant or Unclear")
    X_test_unclear = X_test_full[unclear_test_mask]
    print(f"Held-out 'Irrelevant or Unclear' test samples available for rejection test: {len(X_test_unclear)}")

    print("\n" + "=" * 70)
    print("STEP 2 & 3: TRAINING & EVALUATING 21-CLASS LIGHTGBM MODEL")
    print("=" * 70)
    # Exclude 'Irrelevant or Unclear'
    df_21 = df[df["category"] != "Irrelevant or Unclear"].copy()
    print(f"21-Class Dataset size: {len(df_21)} (excluded {len(df) - len(df_21)} Irrelevant/Unclear records)")

    X_21 = df_21[text_col].values
    y_21 = df_21["category"].values

    le_21 = LabelEncoder()
    y_21_enc = le_21.fit_transform(y_21)

    X_train_21, X_test_21, y_train_21, y_test_21 = train_test_split(
        X_21, y_21_enc, test_size=0.2, random_state=42, stratify=y_21_enc
    )
    print(f"21-Class Stratified Split: Train={len(X_train_21)}, Test={len(X_test_21)}")

    # Build pipeline identical to existing LightGBM config
    pipeline_21 = Pipeline([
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

    print("\nFitting 21-class LightGBM pipeline in-memory...")
    pipeline_21.fit(X_train_21, y_train_21)
    print("Training complete.")

    # Predict on 21-class test set
    y_pred_21 = pipeline_21.predict(X_test_21)
    y_proba_21 = pipeline_21.predict_proba(X_test_21)

    acc_21 = accuracy_score(y_test_21, y_pred_21)
    p_macro, r_macro, f1_macro, _ = precision_recall_fscore_support(y_test_21, y_pred_21, average="macro", zero_division=0)
    p_weight, r_weight, f1_weight, _ = precision_recall_fscore_support(y_test_21, y_pred_21, average="weighted", zero_division=0)

    print("\n--- 21-CLASS LIGHTGBM OVERALL METRICS ---")
    print(f"Test samples    : {len(X_test_21)}")
    print(f"Accuracy        : {acc_21 * 100:.2f}% ({acc_21:.4f})")
    print(f"Macro Precision : {p_macro:.4f}")
    print(f"Macro Recall    : {r_macro:.4f}")
    print(f"Macro F1        : {f1_macro:.4f}")
    print(f"Weighted F1     : {f1_weight:.4f}")

    print("\n--- COMPARISON: 22-CLASS BASELINE vs 21-CLASS EXPERIMENTAL ---")
    print(f"{'Metric':<20} | {'22-Class Baseline':<20} | {'21-Class Experimental':<20} | {'Delta':<10}")
    print("-" * 75)
    print(f"{'Accuracy':<20} | {'93.94%':<20} | {f'{acc_21*100:.2f}%':<20} | {f'{(acc_21 - 0.9394)*100:+.2f}%':<10}")
    print(f"{'Macro Precision':<20} | {'0.8925':<20} | {f'{p_macro:.4f}':<20} | {f'{p_macro - 0.8925:+.4f}':<10}")
    print(f"{'Macro Recall':<20} | {'0.8199':<20} | {f'{r_macro:.4f}':<20} | {f'{r_macro - 0.8199:+.4f}':<10}")
    print(f"{'Macro F1':<20} | {'0.8457':<20} | {f'{f1_macro:.4f}':<20} | {f'{f1_macro - 0.8457:+.4f}':<10}")
    print(f"{'Weighted F1':<20} | {'0.9369':<20} | {f'{f1_weight:.4f}':<20} | {f'{f1_weight - 0.9369:+.4f}':<10}")

    # Per-category report
    class_names_21 = le_21.classes_
    prec_c, rec_c, f1_c, supp_c = precision_recall_fscore_support(y_test_21, y_pred_21, average=None, zero_division=0)
    
    print("\n--- PER-CATEGORY METRICS (21-CLASS MODEL) ---")
    print(f"{'Category':<30} | {'Precision':<10} | {'Recall':<10} | {'F1-Score':<10} | {'Test Supp':<10}")
    print("-" * 75)
    low_sample_warnings = []
    for i, cat in enumerate(class_names_21):
        print(f"{cat:<30} | {prec_c[i]:<10.4f} | {rec_c[i]:<10.4f} | {f1_c[i]:<10.4f} | {supp_c[i]:<10d}")
        if supp_c[i] < 15:
            low_sample_warnings.append((cat, supp_c[i], f1_c[i]))

    if low_sample_warnings:
        print("\n[WARNING] Categories with critically low test support (<15 samples):")
        for cat, sup, f1 in low_sample_warnings:
            print(f"  - {cat:28s}: {sup:2d} test samples (F1: {f1:.4f})")

    print("\n" + "=" * 70)
    print("STEP 4: CONFIDENCE-BASED REJECTION ANALYSIS")
    print("=" * 70)
    # Threshold sweep on 21-class test set
    conf_21 = np.max(y_proba_21, axis=1)
    thresholds = [0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90]
    
    print("Evaluating Confidence Thresholds on Valid Complaint Test Data (N=1,228):")
    print(f"{'Threshold':<12} | {'Auto-Routed (Coverage)':<24} | {'Needs Review (%)':<18} | {'Accuracy of Auto-Routed':<22}")
    print("-" * 82)
    for th in thresholds:
        accepted_mask = conf_21 >= th
        n_accepted = np.sum(accepted_mask)
        coverage_pct = n_accepted / len(conf_21) * 100
        review_pct = 100 - coverage_pct
        if n_accepted > 0:
            acc_accepted = accuracy_score(y_test_21[accepted_mask], y_pred_21[accepted_mask]) * 100
        else:
            acc_accepted = 0.0
        print(f"{th:<12.2f} | {n_accepted:5d} / {len(conf_21)} ({coverage_pct:5.1f}%) | {review_pct:5.1f}% | {acc_accepted:6.2f}%")

    print("\n--- CRITICAL TEST: 21-CLASS MODEL BEHAVIOR ON 'IRRELEVANT OR UNCLEAR' REVIEWS ---")
    print(f"Passing {len(X_test_unclear)} held-out 'Irrelevant or Unclear' reviews into the 21-class model...")
    y_unclear_proba = pipeline_21.predict_proba(X_test_unclear)
    conf_unclear = np.max(y_unclear_proba, axis=1)
    pred_unclear_idx = np.argmax(y_unclear_proba, axis=1)
    pred_unclear_cat = le_21.inverse_transform(pred_unclear_idx)

    print(f"\nMean confidence on Unclear reviews : {np.mean(conf_unclear):.4f}")
    print(f"Median confidence on Unclear reviews: {np.median(conf_unclear):.4f}")

    print(f"\nRejection Rate (Flagged as 'Needs Review') for Unclear Reviews across Thresholds:")
    print(f"{'Threshold':<12} | {'Flagged Needs Review (Correct)':<32} | {'Misrouted to Dept (False Positive)':<35}")
    print("-" * 82)
    for th in thresholds:
        rejected_mask = conf_unclear < th
        n_rejected = np.sum(rejected_mask)
        rej_pct = n_rejected / len(conf_unclear) * 100
        n_misrouted = len(conf_unclear) - n_rejected
        mis_pct = 100 - rej_pct
        print(f"{th:<12.2f} | {n_rejected:4d} / {len(conf_unclear)} ({rej_pct:5.1f}%) | {n_misrouted:4d} / {len(conf_unclear)} ({mis_pct:5.1f}%)")

    print("\nTop 5 Departments/Categories where 'Irrelevant or Unclear' reviews were falsely routed:")
    misrouted_df = pd.DataFrame({"category": pred_unclear_cat, "confidence": conf_unclear})
    print(misrouted_df["category"].value_counts().head(5))

    print("\n" + "=" * 70)
    print("STEP 5: DEPARTMENT ROUTING TEST ON SAMPLE REVIEWS")
    print("=" * 70)
    test_cases = [
        "The battery drains within two hours and the phone becomes very hot.",
        "The screen arrived completely shattered and cracked inside the box.",
        "I requested a return a week ago but received no refund yet.",
        "Good product.",
        "Nice, I like it.",
        "Works okay.",
        "Is there a manual included in the box?",
        "Bluetooth disconnects every 5 minutes while walking.",
        "They sent me the wrong color jacket and wrong size.",
    ]

    th_selected = 0.70
    print(f"Applying Department Mapping with Confidence Threshold = {th_selected}:\n")
    for text in test_cases:
        probs = pipeline_21.predict_proba([text])[0]
        top_idx = int(np.argmax(probs))
        cat = le_21.inverse_transform([top_idx])[0]
        conf = float(probs[top_idx])

        if conf < th_selected:
            dept = "NONE"
            status = "Needs Review"
        else:
            dept = DEPARTMENT_MAP.get(cat, "NONE")
            status = "Auto-Routed"

        print(f"Review   : \"{text}\"")
        print(f"Category : {cat} (Conf: {conf*100:.1f}%)")
        print(f"Routing  : Department: {dept} | Status: {status}")
        print("-" * 60)

if __name__ == "__main__":
    run_experiment()
