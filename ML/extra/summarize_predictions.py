"""Summarize predicted categories from ML/data/predictions.csv.
Prints counts and writes ML/outputs/prediction_category_counts.csv and .txt
"""
import csv
from collections import Counter
from pathlib import Path


def find_predictions():
    p = Path("ML/data/predictions.csv")
    if p.exists():
        return p
    raise FileNotFoundError("ML/data/predictions.csv not found")


def main():
    p = find_predictions()
    with p.open(encoding="utf-8", errors="ignore") as f:
        reader = csv.DictReader(f)
        # try common column names
        cols = reader.fieldnames or []
        for cand in ("predicted_category", "prelabel_suggestion", "category", "predicted"):
            if cand in cols:
                cat_col = cand
                break
        else:
            # fallback to first non-id text-like column
            cat_col = cols[-1] if cols else None
        if not cat_col:
            raise ValueError("No usable category column found in CSV")

        cnt = Counter()
        total = 0
        for row in reader:
            total += 1
            val = (row.get(cat_col) or "").strip()
            if val == "":
                val = "(blank)"
            cnt[val] += 1

    out_dir = Path("ML/outputs")
    out_dir.mkdir(parents=True, exist_ok=True)
    csv_out = out_dir / "prediction_category_counts.csv"
    txt_out = out_dir / "prediction_category_counts.txt"

    with csv_out.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["category", "count"])
        for cat, n in cnt.most_common():
            w.writerow([cat, n])

    with txt_out.open("w", encoding="utf-8") as f:
        f.write(f"Total rows: {total}\n")
        for cat, n in cnt.most_common():
            f.write(f"{cat}: {n}\n")

    print(f"Total rows: {total}")
    for cat, n in cnt.most_common():
        print(f"{cat}: {n}")
    print(f"Saved CSV: {csv_out}")
    print(f"Saved TXT: {txt_out}")


if __name__ == "__main__":
    main()
