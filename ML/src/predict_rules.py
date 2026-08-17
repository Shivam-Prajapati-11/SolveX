"""Generate rule-based predictions CSV for quick inspection.

Writes ML/data/predictions.csv with an additional `predicted_category` column.
"""
from pathlib import Path
import pandas as pd

import re

KEYWORDS = {
    "Defective Product": [
        r"\bdoesn[''\u2019]?t work", r"does not work", r"didn[''\u2019]?t work",
        r"did not work", r"won[''\u2019]?t work", r"will not work",
        r"wouldn[''\u2019]?t work", r"would not work",
        r"not working", r"doesn[''\u2019]?t function",
        r"stop\w* working", r"stopped working", r"never worked",
        r"\bbroke\b", r"\bbroken\b", r"\bdead\b", r"\bdied\b",
        r"\bfail\w*\b", r"\bmalfunction\w*\b", r"\bjunk\b",
        r"\buseless\b", r"\bwaste\b", r"\bgarbage\b", r"\btrash\b",
        r"\bdefect\w*\b", r"\bfaulty\b", r"\bcheaply made\b",
        r"\bdoa\b", r"dead on arrival",
        r"won[''\u2019]?t turn on", r"won[''\u2019]?t charge",
        r"won[''\u2019]?t connect", r"won[''\u2019]?t pair",
        r"\flag\w*\b", r"\bfreeze\w*\b",
        r"\berror\b", r"\bcrash\w*\b", r"\bglitch\w*\b",
        r"keeps?\s+(?:disconnect|drop|freez|resetting|restarting)",
        r"\bunusable\b", r"distorted", r"tinny", r"muted sound",
        r"no\s+(?:sound|audio|video|display|picture)",
        r"(?:is|was)\s+(?:a\s+)?(?:total\s+)?(?:waste|lemon|dud|bust)",
    ],
    "Battery Issue": [
        r"\bbattery\b", r"\bcharge\w*\b", r"\bdrain\w*\b",
        r"\bpower\b", r"\bdies?\s+quickly\b",
        r"battery\s+life",
        r"(?:only|just)\s+\d+\s*(?:min\w*|hour\w*).*?(?:battery|charge|power)",
        r"won[''\u2019]?t\s+(?:hold|keep)\s+(?:a\s+)?charge",
        r"doesn[''\u2019]?t\s+(?:hold|keep)\s+(?:a\s+)?charge",
        r"(?:battery|power)\s+(?:drains?|dies?|runs?\s+out)",
        r"(?:lasts?|lasted)\s+(?:only\s+)?\d+\s*(?:min|hour|second)",
    ],
    "Physical Damage": [
        r"\bcrack\w*\b", r"\bscratch\w*\b", r"\bdent\w*\b",
        r"\bbent\b", r"\bchip\w*\b", r"\bshatter\w*\b",
        r"\bfracture\w*\b", r"\bsplit\b", r"\btorn\b",
        r"\bdamag\w*\b",
        r"(?:screen|display|glass|lens)\s+(?:cracked|broken|shattered|scratched|chipped)",
        r"(?:was|is|appeared)\s+(?:damaged|broken|cracked)\s+(?:on|upon)\s+(?:arrival|delivery|opening)",
    ],
    "Missing Item": [
        r"\bmissing\b", r"\bnot\s+include\w*\b",
        r"didn[''\u2019]?t\s+come\s+with", r"did\s+not\s+come\s+with",
        r"wasn[''\u2019]?t\s+include",
        r"(?:no|without|missing)\s+(?:manual|instructions|cable|charger|adapter|battery|parts|screws)",
        r"(?:part|piece|component|accessor)\w*\s+missing",
    ],
    "Delivery Issue": [
        r"\bdelivery\b", r"\blate\b", r"\bdelay\w*\b",
        r"\bcourier\b", r"\btracking\b", r"\bshipping\b",
        r"(?:never|couldn[''\u2019]?t|didn[''\u2019]?t)\s+(?:arrive|deliver|come|get|receive)",
        r"not\s+(?:yet\s+)?(?:delivered|arrived|received)",
        r"\bship\w*\b",
    ],
    "Packaging Issue": [
        r"\bpackag\w*\b", r"\bbox\b", r"\bseal\w*\b",
        r"\btorn\b", r"\bwrap\w*\b", r"\bbubble\s+wrap\b",
        r"(?:package|box|packaging)\s+(?:was\s+)?(?:damaged|crushed|smashed|open|torn|ripped)",
        r"no\s+(?:bubble\s+)?(?:wrap|padding|cushion|protection)",
    ],
    "Wrong Product": [
        r"\bwrong\b", r"\bdifferent\b", r"\bincorrect\b",
        r"not\s+what\s+i\s+ordered",
        r"(?:ordered|bought|purchased)\s+.*?(?:got|received|came|rrived).*?(?:different|wrong|not)",
        r"(?:came|arrived|sent|received)\s+(?:as\s+)?(?:the\s+)?wrong",
        r"(?:doesn[''\u2019]?t|does\s+not)\s+(?:fit|match|work\s+with)",
        r"not\s+(?:compatible|for\s+me|for\s+my)",
        r"(?:different|wrong)\s+(?:item|product|model|size|color|version)",
    ],
}


def predict_text(text: str) -> str:
    if not isinstance(text, str):
        return "Irrelevant/Unclear"
    s = text.lower()
    if len(s.strip()) < 30:
        return "Irrelevant/Unclear"
    order = ["Defective Product", "Battery Issue", "Physical Damage",
             "Missing Item", "Delivery Issue", "Packaging Issue", "Wrong Product"]
    for cat in order:
        for pattern in KEYWORDS[cat]:
            if re.search(pattern, s):
                return cat
    return "Irrelevant/Unclear"


def find_input() -> Path:
    candidates = [Path("ML/data/filtered_complaints.csv"), Path("ML/data/raw/electronics_review_dataset.csv"), Path("ml/data/filtered_complaints.csv")]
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


# NOTE: Already executed once. Uncomment below to regenerate predictions.
# if __name__ == "__main__":
#     main()
