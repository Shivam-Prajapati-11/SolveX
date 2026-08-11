"""Generate rule-based predictions CSV for quick inspection.

Writes ML/data/predictions.csv with an additional `predicted_category` column.
"""
from pathlib import Path
import pandas as pd

KEYWORDS = {
    "Battery Issue": ["battery", "charge", "charging", "drain", "power", "won't turn", "won't start"],
    "Delivery Issue": ["delivery", "late", "delay", "courier", "tracking", "never arrived", "not delivered"],
    "Packaging Issue": ["packag", "box", "sealed", "torn", "packing", "wrap", "bubble"],
    "Missing Item": ["missing", "not include", "not included", "lost", "missing item", "item missing"],
    "Physical Damage": ["damag", "broken", "crack", "scratch", "dented", "bent"],
    "Wrong Product": ["wrong", "not what i ordered", "different product", "sent me"],
    "Defective Product": ["defect", "defective", "doesn't work", "not working", "malfunction"],
}


def predict_text(text: str) -> str:
    if not isinstance(text, str):
        return "Irrelevant/Unclear"
    s = text.lower()
    for cat, kws in KEYWORDS.items():
        for kw in kws:
            if kw in s:
                return cat
    return "Irrelevant/Unclear"


def find_input() -> Path:
    candidates = [Path("ML/data/filtered_complaints.csv"), Path("ML/data/electronics_review_dataset.csv"), Path("ml/data/filtered_complaints.csv")]
    for p in candidates:
        if p.exists():
            return p
    raise FileNotFoundError("No input CSV found. Put your CSV at ML/data/filtered_complaints.csv")


def main():
    inp = find_input()
    print("Loading:", inp)
    df = pd.read_csv(inp)
    # detect text column
    for candidate in ["text", "review_text", "review", "comments", "reviewText"]:
        if candidate in df.columns:
            text_col = candidate
            break
    else:
        raise ValueError("No text column found in input CSV")

    df["predicted_category"] = df[text_col].fillna("").astype(str).map(predict_text)
    out = Path("ML/data/predictions.csv")
    out.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(out, index=False)
    print("Saved predictions to", out)


if __name__ == "__main__":
    main()
