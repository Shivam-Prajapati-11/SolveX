"""Test script to verify model loading and API predictions in BACKEND."""
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))

from utils.predictor import predictor

def main():
    print("Testing ML predictor loading...")
    success = predictor.load()
    print(f"Model load success: {success}")
    print(f"Is loaded: {predictor.is_loaded}")

    test_cases = [
        "My phone battery drains completely within 10 minutes of charging.",
        "The delivery courier lost my package and it never arrived.",
        "The screen was shattered and broken into pieces inside the package.",
        "They sent me the wrong product color and model.",
        "This is an incredible day for a walk in the park."
    ]

    print("\n--- Test Predictions ---")
    for text in test_cases:
        res = predictor.predict(text)
        print(f"\nInput Text : '{text}'")
        print(f"Category   : {res['category']}")
        print(f"Confidence : {res['confidence']}")
        print(f"Priority   : {res['priority']}")
        print(f"Department : {res['department']}")

if __name__ == "__main__":
    main()
