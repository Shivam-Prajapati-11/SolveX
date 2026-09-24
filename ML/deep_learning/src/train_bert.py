"""
Fine-tunes DistilBERT for complaint categorization.
"""

import os
import argparse
import pandas as pd
import torch
import numpy as np
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from transformers import (
    DistilBertTokenizerFast,
    DistilBertForSequenceClassification,
    Trainer,
    TrainingArguments,
    DataCollatorWithPadding
)
from datasets import Dataset
import json
import joblib

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_DATA = PROJECT_ROOT / "ML" / "data" / "labeled_complaints_phase1.csv"
DEEP_LEARNING_DIR = PROJECT_ROOT / "ML" / "deep_learning"
DEFAULT_OUT = DEEP_LEARNING_DIR / "models" / "bert_complaint_model"
DEFAULT_ENCODER = DEEP_LEARNING_DIR / "models" / "bert_label_encoder.joblib"

# Fix for accelerating on windows CPU if needed
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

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

class CustomTrainer(Trainer):
    def __init__(self, class_weights, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.class_weights = torch.tensor(class_weights, dtype=torch.float32).to(self.model.device)
        
    def compute_loss(self, model, inputs, return_outputs=False, num_items_in_batch=None):
        labels = inputs.pop("labels")
        outputs = model(**inputs)
        logits = outputs.logits
        loss_fct = torch.nn.CrossEntropyLoss(weight=self.class_weights)
        loss = loss_fct(logits.view(-1, self.model.config.num_labels), labels.view(-1))
        
        if return_outputs:
            return (loss, outputs)
        return loss

def train(data_path=DEFAULT_DATA, out_dir=DEFAULT_OUT, encoder_path=DEFAULT_ENCODER):
    from sklearn.utils.class_weight import compute_class_weight
    
    print(f"Loading data from {data_path}...")
    X, y = load_and_prepare_data(data_path)
    
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)
    
    num_labels = len(label_encoder.classes_)
    class_weights = compute_class_weight('balanced', classes=np.unique(y_encoded), y=y_encoded)
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
    )
    
    print("Tokenizing data...")
    tokenizer = DistilBertTokenizerFast.from_pretrained("distilbert-base-uncased")
    
    train_encodings = tokenizer(X_train, truncation=True, padding=True, max_length=128)
    test_encodings = tokenizer(X_test, truncation=True, padding=True, max_length=128)
    
    train_dataset = Dataset.from_dict({
        'input_ids': train_encodings['input_ids'],
        'attention_mask': train_encodings['attention_mask'],
        'labels': y_train
    })
    
    test_dataset = Dataset.from_dict({
        'input_ids': test_encodings['input_ids'],
        'attention_mask': test_encodings['attention_mask'],
        'labels': y_test
    })
    
    print("Initializing model...")
    id2label = {i: label for i, label in enumerate(label_encoder.classes_)}
    label2id = {label: i for i, label in enumerate(label_encoder.classes_)}
    
    model = DistilBertForSequenceClassification.from_pretrained(
        "distilbert-base-uncased", 
        num_labels=num_labels,
        id2label=id2label,
        label2id=label2id
    )
    
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    encoder_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Enable CPU training optimizations if MPS/CUDA not found
    use_cpu = not (torch.cuda.is_available() or hasattr(torch.backends, 'mps') and torch.backends.mps.is_available())
    
    training_args = TrainingArguments(
        output_dir=str(out_dir / "checkpoints"),
        num_train_epochs=3,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=64,
        warmup_steps=500,
        weight_decay=0.01,
        logging_dir=str(out_dir / "logs"),
        logging_steps=50,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="eval_loss",
        use_cpu=use_cpu
    )
    
    trainer = CustomTrainer(
        class_weights=class_weights,
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=test_dataset,
        data_collator=DataCollatorWithPadding(tokenizer)
    )
    
    print("Starting training...")
    trainer.train()
    
    print(f"Saving model to {out_dir}...")
    trainer.save_model(str(out_dir))
    tokenizer.save_pretrained(str(out_dir))
    joblib.dump(label_encoder, encoder_path)
    
    print("Training complete!")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    train(data_path=args.data, out_dir=args.out_dir)
