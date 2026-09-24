"""Create the Phase 1 electronics complaint-category dataset.

This script performs only review-to-category labeling. Department routing,
priority assignment, and complaint resolution belong to later phases.
"""

from __future__ import annotations

import re
from pathlib import Path

import pandas as pd

from preprocessing import preprocess_text


PROJECT_ROOT = Path(__file__).resolve().parents[2]
ML_ROOT = PROJECT_ROOT / "ML"
INPUT_CSV = ML_ROOT / "data" / "filtered_complaints.csv"
OUTPUT_CSV = ML_ROOT / "data" / "labeled_complaints_phase1.csv"
REPORT_CSV = ML_ROOT / "data" / "category_distribution_phase1.csv"

CATEGORIES = [
    "Battery Issue",
    "Charging Issue",
    "Power Issue",
    "Performance Issue",
    "Connectivity Issue",
    "Software Issue",
    "Display Issue",
    "Audio Issue",
    "Physical Damage",
    "Defective Product",
    "Build Quality Issue",
    "Product Quality Issue",
    "Packaging Issue",
    "Delivery Issue",
    "Wrong Product",
    "Missing Item",
    "Compatibility Issue",
    "Feature Issue",
    "Product Information Issue",
    "Return/Refund Issue",
    "Warranty/Service Issue",
    "Irrelevant or Unclear",
]

# Ordered from the most specific technical or fulfillment issue to the
# deliberately broad fallback categories. Patterns are applied to normalized
# text, so contractions such as "doesn't" retain their negation meaning.
RULES = [
    ("Physical Damage", r"\b(?:crack(?:ed|s)?|shatter(?:ed|s)?|scratch(?:ed|es)?|dent(?:ed|s)?|bent|broken|breaks|damage(?:d)?|loose lens|physical damage)\b"),
    ("Wrong Product", r"\b(?:wrong (?:product|model|colour|color|size|version)|different (?:product|model|item)|not what i ordered|sent (?:me )?the wrong)\b"),
    ("Missing Item", r"\b(?:missing|not included|not include|incomplete|missing (?:charger|cable|accessory|item)|without (?:a )?(?:charger|cable|accessory))\b"),
    ("Return/Refund Issue", r"\b(?:refund|return(?:ed|ing)?|returned|money back|reimburse)\b"),
    ("Warranty/Service Issue", r"\b(?:warranty|repair|service center|service centre|technician|replacement claim)\b"),
    ("Delivery Issue", r"\b(?:delivery|delivered|shipping|shipped|courier|tracking|arrived late|late arrival|never arrived|not delivered)\b"),
    ("Packaging Issue", r"\b(?:packag(?:e|ing|ed)|box|sealed|packing|bubble wrap|poor protection)\b"),
    ("Product Information Issue", r"\b(?:specification|specs|description|listing|advertised|advertisement|misleading|not as described)\b"),
    ("Compatibility Issue", r"\b(?:compatib(?:le|ility)|does not work with|doesn't work with|won't work with|not compatible|pair with)\b"),
    ("Charging Issue", r"\b(?:charg(?:e|es|ed|ing)|charger|charging port|slow charg)\b"),
    ("Battery Issue", r"\b(?:battery|batteries|battery life|holds? (?:a )?charge|drains? (?:quickly|fast))\b"),
    ("Power Issue", r"\b(?:won't turn on|will not turn on|doesn't turn on|does not turn on|won't stay on|shut(?:s|ting)? down|los(?:es|ing) power|power button)\b"),
    ("Display Issue", r"\b(?:screen|display|pixel|flicker|dim|brightness|backlight|touchscreen)\b"),
    ("Audio Issue", r"\b(?:speaker|sound|audio|microphone|mic|volume|noise|distort(?:ed|ion))\b"),
    ("Connectivity Issue", r"\b(?:bluetooth|wi fi|wifi|wireless|connection|disconnect(?:s|ed|ing)?|pair(?:ing|ed)?|network)\b"),
    ("Software Issue", r"\b(?:software|firmware|app|application|operating system|update|crash(?:es|ed)?|bug)\b"),
    ("Feature Issue", r"\b(?:feature|noise cancellation|fingerprint sensor|sensor|function(?:al)?|doesn't have)\b"),
    ("Performance Issue", r"\b(?:slow|lag(?:s|ging)?|freeze(?:s|d|ing)?|performance|hang(?:s|ing)?|overheat(?:s|ed|ing)?)\b"),
    ("Build Quality Issue", r"\b(?:loose parts?|weak construction|cheap(?:ly)? built|poor material|falls? apart|breaks? easily|build quality|durab(?:ility|le))\b"),
    ("Defective Product", r"\b(?:defect(?:ive)?|faulty|malfunction(?:s|ed|ing)?|stopped working|doesn't work|does not work|not working|not function(?:ing)?)\b"),
    ("Product Quality Issue", r"\b(?:product quality|overall quality|quality is poor|poor quality|quality disappointing|below expectations)\b"),
]

COMPILED_RULES = [(category, re.compile(pattern)) for category, pattern in RULES]


def find_text_columns(columns: object) -> tuple[str | None, str | None]:
    """Find title and review-body columns without requiring fixed casing."""
    by_lower = {str(column).lower(): str(column) for column in columns}
    text_column = next(
        (by_lower[name] for name in ("text", "review_text", "review", "comments", "description") if name in by_lower),
        None,
    )
    title_column = next(
        (by_lower[name] for name in ("title", "review_title", "summary", "headline") if name in by_lower),
        None,
    )
    return title_column, text_column


def build_review_text(row: pd.Series, title_column: str | None, text_column: str | None) -> str:
    """Combine available review fields and apply shared normalization."""
    parts = []
    for column in (title_column, text_column):
        if column is not None and pd.notna(row.get(column)):
            parts.append(str(row[column]))
    return preprocess_text(" ".join(parts), remove_stopwords=False)


def classify_review(review_text: str) -> str:
    """Assign exactly one category, falling back for non-complaints/ambiguity."""
    if (
        re.search(r"\bbattery\b", review_text)
        and re.search(r"\b(?:drain|life|capacity|condition|hold(?:s|ing)? charge)\b", review_text)
    ):
        return "Battery Issue"
    for category, pattern in COMPILED_RULES:
        if pattern.search(review_text):
            return category
    return "Irrelevant or Unclear"


def label_reviews(frame: pd.DataFrame) -> pd.DataFrame:
    """Return the source columns plus one Phase 1 category column."""
    title_column, text_column = find_text_columns(frame.columns)
    if text_column is None and title_column is None:
        raise ValueError("No review text column found. Expected title or text-like columns.")

    result = frame.copy()
    review_text = result.apply(
        lambda row: build_review_text(row, title_column, text_column),
        axis=1,
    )
    result["category"] = review_text.map(classify_review)
    return result


def write_distribution(frame: pd.DataFrame, path: Path) -> None:
    """Write all 22 categories, including categories with zero reviews."""
    counts = frame["category"].value_counts().reindex(CATEGORIES, fill_value=0)
    report = pd.DataFrame(
        {
            "Category": CATEGORIES,
            "Number of Reviews": counts.to_numpy(),
        }
    )
    report["Percentage"] = (report["Number of Reviews"] / len(frame) * 100).round(2) if len(frame) else 0.0
    path.parent.mkdir(parents=True, exist_ok=True)
    report.to_csv(path, index=False)


def main():
    print(f"Reading {INPUT_CSV}...")
    df = pd.read_csv(INPUT_CSV)
    labeled = label_reviews(df)
    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    labeled.to_csv(OUTPUT_CSV, index=False)
    write_distribution(labeled, REPORT_CSV)
    print(f"Saved labeled data to {OUTPUT_CSV} ({len(labeled)} rows)")
    print(f"Saved category distribution to {REPORT_CSV}")

if __name__ == "__main__":
    main()
