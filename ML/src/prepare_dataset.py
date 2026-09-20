"""Prepare labeled_data_extended.csv from filtered_complaints.csv using keyword rules."""
from pathlib import Path
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
INPUT_CSV = PROJECT_ROOT / "data" / "filtered_complaints.csv"
OUTPUT_CSV = PROJECT_ROOT / "data" / "labeled_data_extended.csv"

KEYWORDS = {
    "Battery Issue": ["battery", "charge", "charging", "drain", "power", "won't turn", "won't start", "battery life"],
    "Delivery Issue": ["delivery", "late", "delay", "courier", "tracking", "never arrived", "not delivered", "shipping"],
    "Packaging Issue": ["packag", "box", "sealed", "torn", "packing", "wrap", "bubble"],
    "Missing Item": ["missing", "not include", "not included", "lost", "missing item", "item missing"],
    "Physical Damage": ["damag", "broken", "crack", "scratch", "dented", "bent", "shattered"],
    "Wrong Product": ["wrong", "not what i ordered", "different product", "sent me wrong"],
    "Defective Product": ["defect", "defective", "doesn't work", "not working", "malfunction", "faulty"],
}

def pre_label(row):
    text = str(row.get("text", "")) + " " + str(row.get("title", ""))
    val = text.lower()
    for category, patterns in KEYWORDS.items():
        for pattern in patterns:
            if pattern in val:
                return category
    return "Irrelevant/Unclear"

def main():
    print(f"Reading {INPUT_CSV}...")
    df = pd.read_csv(INPUT_CSV)
    df["category"] = df.apply(pre_label, axis=1)
    
    # Clean and filter
    df["text"] = df["text"].fillna("")
    df["title"] = df["title"].fillna("")
    
    # Save output
    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(OUTPUT_CSV, index=False)
    print(f"Saved labeled data to {OUTPUT_CSV} ({len(df)} rows)")
    print("Category Distribution:")
    print(df["category"].value_counts())

if __name__ == "__main__":
    main()
