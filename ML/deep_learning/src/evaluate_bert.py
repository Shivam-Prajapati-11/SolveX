"""
Evaluates the fine-tuned DistilBERT model.
"""

import argparse
import pandas as pd
import torch
import joblib
from pathlib import Path
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix
from transformers import DistilBertTokenizerFast, DistilBertForSequenceClassification
import warnings

# Suppress Hugging Face warnings
warnings.filterwarnings("ignore")

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_DATA = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEEP_LEARNING_DIR = PROJECT_ROOT / "ML" / "deep_learning"
DEFAULT_MODEL = DEEP_LEARNING_DIR / "models" / "bert_complaint_model"
DEFAULT_ENCODER = DEEP_LEARNING_DIR / "models" / "bert_label_encoder.joblib"
DEFAULT_OUT = DEEP_LEARNING_DIR / "outputs" / "bert_evaluation.txt"

def load_and_prepare_data(data_path: Path):
    df = pd.read_csv(data_path)
    
    text_col = "text"
    if "title" in df.columns:
        df["_feature_text"] = df["title"].fillna("").astype(str) + " " + df["text"].fillna("").astype(str)
        text_col = "_feature_text"
        
    df = df[df[text_col].astype(str).str.strip() != ""]
    df = df[df["category"].notna() & (df["category"].astype(str).str.strip() != "")]
    
    X = df[text_col].astype(str).tolist()
    y = df["category"].astype(str).tolist()
    
    return X, y

def evaluate(data_path=DEFAULT_DATA, model_dir=DEFAULT_MODEL, encoder_path=DEFAULT_ENCODER, out_path=DEFAULT_OUT):
    from sklearn.model_selection import train_test_split
    
    print(f"Loading data from {data_path}...")
    X, y = load_and_prepare_data(data_path)
    
    label_encoder = joblib.load(encoder_path)
    y_encoded = label_encoder.transform(y)
    
    _, X_test, _, y_test = train_test_split(
        X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
    )
    
    print(f"Loading model from {model_dir}...")
    tokenizer = DistilBertTokenizerFast.from_pretrained(model_dir)
    model = DistilBertForSequenceClassification.from_pretrained(model_dir)
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        device = torch.device("mps")
    
    model.to(device)
    model.eval()
    
    print(f"Predicting on {len(X_test)} hold-out rows...")
    y_pred = []
    
    # Predict in batches to save memory
    batch_size = 64
    for i in range(0, len(X_test), batch_size):
        batch_text = X_test[i:i+batch_size]
        inputs = tokenizer(batch_text, padding=True, truncation=True, max_length=128, return_tensors="pt").to(device)
        
        with torch.no_grad():
            outputs = model(**inputs)
            logits = outputs.logits
            preds = torch.argmax(logits, dim=-1).cpu().numpy()
            y_pred.extend(preds)
            
    # Calculate metrics
    accuracy = accuracy_score(y_test, y_pred)
    target_names = label_encoder.classes_
    
    report = classification_report(y_test, y_pred, target_names=target_names, digits=4)
    cm = confusion_matrix(y_test, y_pred)
    
    # Format Confusion Matrix nicely
    cm_df = pd.DataFrame(cm, index=target_names, columns=[n[:12] for n in target_names])
    
    out_str = []
    out_str.append("=" * 70)
    out_str.append("COMPLAINT CATEGORIZER - BERT MODEL EVALUATION")
    out_str.append("=" * 70)
    out_str.append(f"Data           : {data_path}")
    out_str.append(f"Model          : {model_dir}")
    out_str.append(f"Test rows      : {len(X_test)}")
    out_str.append(f"Accuracy       : {accuracy:.4f}\n")
    out_str.append("Classification report (hold-out set):")
    out_str.append(report)
    out_str.append("\nConfusion matrix (rows = true, cols = predicted):")
    out_str.append(cm_df.to_string())
    out_str.append("\n" + "=" * 70)
    
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as f:
        f.write("\n".join(out_str))
        
    print("\n" + "\n".join(out_str))
    print(f"\n[eval] Report saved -> {out_path}")
    
    return {"accuracy": accuracy}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--model-dir", type=Path, default=DEFAULT_MODEL)
    parser.add_argument("--out-path", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    
    evaluate(data_path=args.data, model_dir=args.model_dir, out_path=args.out_path)
