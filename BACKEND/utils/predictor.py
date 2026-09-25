"""ML Model loading and inference utilities for the FastAPI backend.

Loads the saved joblib model pipeline and label encoder ONCE at app startup
(via lifespan event) and provides clean, fast predictions (single & batch) per request.
Also persists prediction history and low-confidence flags to SQLite database for dashboard statistics.
"""

from __future__ import annotations

import os
import sys
import sqlite3
import uuid
from pathlib import Path
from typing import Tuple, Dict, Any, Optional, List

import joblib
import numpy as np

# Ensure BACKEND/utils/preprocessing.py is in Python path for unpickling
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Import PreprocessTransformer so joblib can unpickle the pipeline cleanly
import utils.preprocessing
sys.modules['preprocessing'] = utils.preprocessing
from utils.preprocessing import PreprocessTransformer  # noqa: F401, E402

from models.database import DB_PATH

PHASE1_CATEGORIES = {
    "Battery Issue", "Charging Issue", "Power Issue", "Performance Issue",
    "Connectivity Issue", "Software Issue", "Display Issue", "Audio Issue",
    "Physical Damage", "Defective Product", "Build Quality Issue",
    "Product Quality Issue", "Packaging Issue", "Delivery Issue", "Wrong Product",
    "Missing Item", "Compatibility Issue", "Feature Issue", "Product Information Issue",
    "Return/Refund Issue", "Warranty/Service Issue", "Irrelevant or Unclear",
}

PRIORITY_MAP: Dict[str, str] = {
    "Battery Issue": "High",
    "Charging Issue": "Medium",
    "Power Issue": "Medium",
    "Performance Issue": "Medium",
    "Connectivity Issue": "Medium",
    "Software Issue": "Medium",
    "Display Issue": "Medium",
    "Audio Issue": "Medium",
    "Defective Product": "High",
    "Physical Damage": "High",
    "Build Quality Issue": "Medium",
    "Product Quality Issue": "Medium",
    "Missing Item": "High",
    "Delivery Issue": "Medium",
    "Wrong Product": "Medium",
    "Packaging Issue": "Medium",
    "Compatibility Issue": "Medium",
    "Feature Issue": "Medium",
    "Product Information Issue": "Medium",
    "Return/Refund Issue": "Medium",
    "Warranty/Service Issue": "Medium",
    "Irrelevant or Unclear": "Low",
}

DEPARTMENT_MAP: Dict[str, str] = {
    "Battery Issue": "QA Team",
    "Charging Issue": "QA Team",
    "Power Issue": "QA Team",
    "Performance Issue": "QA Team",
    "Connectivity Issue": "QA Team",
    "Software Issue": "QA Team",
    "Display Issue": "QA Team",
    "Audio Issue": "QA Team",
    "Defective Product": "QA Team",
    "Physical Damage": "QA Team",
    "Build Quality Issue": "QA Team",
    "Product Quality Issue": "QA Team",
    "Delivery Issue": "Logistics",
    "Packaging Issue": "Logistics",
    "Missing Item": "Logistics",
    "Wrong Product": "Fulfillment",
    "Compatibility Issue": "QA Team",
    "Feature Issue": "QA Team",
    "Product Information Issue": "General",
    "Return/Refund Issue": "Returns",
    "Warranty/Service Issue": "Service",
    "Irrelevant or Unclear": "General",
}

# High-priority keyword triggers for urgency & critical safety issues
HIGH_PRIORITY_KEYWORDS = [
    # Safety & Hazards
    "battery", "overheat", "overheating", "fire", "spark", "sparking", "burn", "burning", 
    "smoke", "smoking", "shock", "electric", "explosion", "explode", "exploding",
    "hazard", "danger", "hazardous", "injury", "hurt", "safety", "emergency", "urgent", "urgently",
    "asap", "immediately", "critical", "severe", "escalate", "escalation", "fatal", "toxic", "melted",
    
    # Severe Defect & Physical Damage
    "shattered", "shatter", "crack", "cracked", "broken", "smashed", "dead", "defective", "not working",
    "won't turn on", "wont turn on", "fails to start", "blank screen", "black screen", "ruined",
    "destroyed", "unusable", "faulty hardware", "stopped working", "flashing", "burned out",
    
    # Missing / Stolen / Critical Loss
    "stolen", "theft", "lost package", "never arrived", "empty box", "missing item", "missing pieces",
    "fraud", "unauthorized", "stole", "package stolen", "lost in transit"
]

LOW_PRIORITY_KEYWORDS = [
    "inquiry", "just asking", "question", "wondering", "feedback", "suggestion",
    "great product", "good product", "thank you", "thanks", "compliment", "feature request",
    "how to", "how do i", "cosmetic", "minor color", "information", "curious"
]

def determine_priority(text: str, category: str) -> str:
    """Intelligently determine the priority (High, Medium, Low) based on category and textual urgency signals."""
    val = (text or "").lower().strip()
    if not val:
        return "Low"

    # 1. Immediate High Priority triggers from critical keywords
    if any(k in val for k in HIGH_PRIORITY_KEYWORDS):
        return "High"

    # 2. Immediate Low Priority triggers from text (if non-critical inquiry)
    if any(k in val for k in LOW_PRIORITY_KEYWORDS) and category in ("Irrelevant/Unclear", "Irrelevant or Unclear", "General Inquiry", "Packaging Issue"):
        return "Low"

    # 3. Base category mapping
    cat_priority = PRIORITY_MAP.get(category)
    if cat_priority:
        return cat_priority

    # 4. Fallback based on operational keywords
    if any(k in val for k in ["delay", "late", "wrong", "courier", "package", "torn", "refund"]):
        return "Medium"

    return "Low" if category in ("Irrelevant/Unclear", "Irrelevant or Unclear") else "Medium"

# Confidence threshold below which prediction is flagged for human review
CONFIDENCE_REVIEW_THRESHOLD = 0.70


from models.database import get_db_connection, DBWrapper

def _save_prediction_to_db(text: str, category: str, confidence: float, priority: str, department: str, needs_review: bool) -> str:
    """Save prediction output into database (PostgreSQL or SQLite) for dashboard history."""
    pred_id = f"PRED-{uuid.uuid4().hex[:8]}"
    try:
        conn, is_pg = get_db_connection()
        db = DBWrapper(conn, is_pg=is_pg)
        db.execute(
            """INSERT INTO predictions (id, text, category, confidence, priority, department, needs_review)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (pred_id, text, category, float(confidence), priority, department, 1 if needs_review else 0)
        )
        db.commit()
        db.close()
    except Exception as exc:
        print(f"[ModelPredictor] Error saving prediction history: {exc}")
    return pred_id


class ModelPredictor:
    def __init__(self, model_dir: Optional[Path] = None):
        if model_dir is None:
            # Use relative pathing from file root or env variable
            env_dir = os.getenv("MODEL_DIR")
            if env_dir:
                model_dir = Path(env_dir)
            else:
                root_dir = BACKEND_DIR.parent
                model_dir = root_dir / "ML" / "models"
                if not model_dir.exists():
                    model_dir = BACKEND_DIR / "models"

        self.model_dir = Path(model_dir)
        self.pipeline = None
        self.label_encoder = None
        self.is_loaded = False

    def load(self) -> bool:
        """Load saved joblib model pipeline & label encoder at startup."""
        pipeline_path = self.model_dir / "complaint_pipeline.joblib"
        encoder_path = self.model_dir / "label_encoder.joblib"

        if not pipeline_path.exists() or not encoder_path.exists():
            print(f"[ModelPredictor] WARNING: Model files not found in {self.model_dir}")
            return False

        try:
            print(f"[ModelPredictor] Loading ML pipeline from {pipeline_path}...")
            pipeline = joblib.load(pipeline_path)
            label_encoder = joblib.load(encoder_path)
            model_categories = set(str(category) for category in label_encoder.classes_)
            if model_categories != PHASE1_CATEGORIES:
                print(
                    "[ModelPredictor] WARNING: Saved model does not contain the "
                    "complete Phase 1 22-category taxonomy; using fallback rules."
                )
                self.pipeline = None
                self.label_encoder = None
                self.is_loaded = False
                return False
            self.pipeline = pipeline
            self.label_encoder = label_encoder
            self.is_loaded = True
            print(f"[ModelPredictor] Successfully loaded model with categories: {list(self.label_encoder.classes_)}")
            return True
        except Exception as e:
            print(f"[ModelPredictor] ERROR loading model: {e}")
            self.is_loaded = False
            return False

    def predict(self, text: str, save_to_db: bool = True) -> Dict[str, Any]:
        """Perform inference on a single complaint text."""
        if not text or not text.strip():
            return {
                "id": None,
                "category": "Irrelevant or Unclear",
                "confidence": 0.0,
                "priority": "Low",
                "department": "General",
                "needsReview": True,
            }

        if not self.is_loaded or self.pipeline is None or self.label_encoder is None:
            res = self._fallback_predict(text)
            if save_to_db:
                res["id"] = _save_prediction_to_db(text, res["category"], res["confidence"], res["priority"], res["department"], res["needsReview"])
            return res

        try:
            pred_encoded = self.pipeline.predict([text])[0]
            category = str(self.label_encoder.inverse_transform([pred_encoded])[0])

            confidence = 0.79
            if hasattr(self.pipeline, "decision_function"):
                scores = self.pipeline.decision_function([text])[0]
                if isinstance(scores, np.ndarray) and len(scores) > 1:
                    exp_scores = np.exp(scores - np.max(scores))
                    probs = exp_scores / np.sum(exp_scores)
                    confidence = round(float(np.max(probs)), 2)
            elif hasattr(self.pipeline, "predict_proba"):
                probs = self.pipeline.predict_proba([text])[0]
                confidence = round(float(np.max(probs)), 2)

            priority = determine_priority(text, category)
            department = DEPARTMENT_MAP.get(category, "General")
            needs_review = (confidence < CONFIDENCE_REVIEW_THRESHOLD) or (category == "Irrelevant or Unclear")

            pred_id = None
            if save_to_db:
                pred_id = _save_prediction_to_db(text, category, confidence, priority, department, needs_review)

            return {
                "id": pred_id,
                "category": category,
                "confidence": confidence,
                "priority": priority,
                "department": department,
                "needsReview": needs_review,
            }
        except Exception as e:
            print(f"[ModelPredictor] Single prediction error: {e}")
            res = self._fallback_predict(text)
            if save_to_db:
                res["id"] = _save_prediction_to_db(text, res["category"], res["confidence"], res["priority"], res["department"], res["needsReview"])
            return res

    def predict_batch(self, texts: List[str], save_to_db: bool = True) -> List[Dict[str, Any]]:
        """Perform vectorized batch inference on a list of complaint texts."""
        if not texts:
            return []

        if not self.is_loaded or self.pipeline is None or self.label_encoder is None:
            return [self.predict(t, save_to_db=save_to_db) for t in texts]

        try:
            # Batch ML predict in one pass
            preds_encoded = self.pipeline.predict(texts)
            categories = self.label_encoder.inverse_transform(preds_encoded)

            # Compute decision function scores matrix for confidence
            confidences = [0.79] * len(texts)
            if hasattr(self.pipeline, "decision_function"):
                scores_matrix = self.pipeline.decision_function(texts)
                if isinstance(scores_matrix, np.ndarray) and scores_matrix.ndim == 2:
                    for i in range(len(texts)):
                        scores = scores_matrix[i]
                        exp_scores = np.exp(scores - np.max(scores))
                        probs = exp_scores / np.sum(exp_scores)
                        confidences[i] = round(float(np.max(probs)), 2)

            results = []
            for text, cat, conf in zip(texts, categories, confidences):
                category = str(cat)
                priority = determine_priority(text, category)
                department = DEPARTMENT_MAP.get(category, "General")
                needs_review = (conf < CONFIDENCE_REVIEW_THRESHOLD) or (category == "Irrelevant or Unclear")

                pred_id = None
                if save_to_db:
                    pred_id = _save_prediction_to_db(text, category, conf, priority, department, needs_review)

                results.append({
                    "id": pred_id,
                    "category": category,
                    "confidence": conf,
                    "priority": priority,
                    "department": department,
                    "needsReview": needs_review,
                })
            return results
        except Exception as e:
            print(f"[ModelPredictor] Batch prediction error: {e}")
            return [self.predict(t, save_to_db=save_to_db) for t in texts]

    def _fallback_predict(self, text: str) -> Dict[str, Any]:
        val = text.lower()
        if any(k in val for k in ["battery", "charge", "power", "drain", "overheat"]):
            cat = "Battery Issue"
        elif any(k in val for k in ["missing", "lost", "stolen"]):
            cat = "Missing Item"
        elif any(k in val for k in ["damage", "broken", "crack", "scratch", "shattered"]):
            cat = "Physical Damage"
        elif any(k in val for k in ["defective", "not working", "faulty", "dead"]):
            cat = "Defective Product"
        elif any(k in val for k in ["delivery", "late", "courier", "shipping"]):
            cat = "Delivery Issue"
        elif any(k in val for k in ["wrong product", "wrong color", "wrong item"]):
            cat = "Wrong Product"
        elif any(k in val for k in ["package", "box", "wrapper"]):
            cat = "Packaging Issue"
        elif any(k in val for k in ["refund", "return", "money back"]):
            cat = "Return/Refund Issue"
        elif any(k in val for k in ["warranty", "repair", "service center", "service centre"]):
            cat = "Warranty/Service Issue"
        elif any(k in val for k in ["wrong model", "wrong color", "wrong colour", "wrong product", "different product"]):
            cat = "Wrong Product"
        elif any(k in val for k in ["missing", "not included", "not include"]):
            cat = "Missing Item"
        elif any(k in val for k in ["delivery", "delivered", "courier", "shipping", "never arrived"]):
            cat = "Delivery Issue"
        elif any(k in val for k in ["packaging", "package", "box", "wrapper"]):
            cat = "Packaging Issue"
        elif any(k in val for k in ["compatible", "compatibility", "does not work with", "doesn't work with"]):
            cat = "Compatibility Issue"
        elif any(k in val for k in ["charger", "charging port", "charging", "slow charge"]):
            cat = "Charging Issue"
        elif any(k in val for k in ["battery", "battery life", "drain"]):
            cat = "Battery Issue"
        elif any(k in val for k in ["won't turn on", "doesn't turn on", "shut down", "losing power"]):
            cat = "Power Issue"
        elif any(k in val for k in ["screen", "display", "pixel", "flicker"]):
            cat = "Display Issue"
        elif any(k in val for k in ["speaker", "microphone", "sound", "audio"]):
            cat = "Audio Issue"
        elif any(k in val for k in ["bluetooth", "wifi", "wi-fi", "connection", "pair"]):
            cat = "Connectivity Issue"
        elif any(k in val for k in ["software", "firmware", "app", "application", "update"]):
            cat = "Software Issue"
        elif any(k in val for k in ["feature", "sensor", "noise cancellation"]):
            cat = "Feature Issue"
        elif any(k in val for k in ["slow", "lag", "freeze", "performance"]):
            cat = "Performance Issue"
        elif any(k in val for k in ["loose parts", "cheaply built", "poor material", "build quality"]):
            cat = "Build Quality Issue"
        elif any(k in val for k in ["product quality", "poor quality", "overall quality"]):
            cat = "Product Quality Issue"
        elif any(k in val for k in ["specification", "specs", "description", "advertised", "listing"]):
            cat = "Product Information Issue"
        elif any(k in val for k in ["defective", "not working", "faulty", "malfunction"]):
            cat = "Defective Product"
        elif any(k in val for k in ["battery", "charge", "power", "drain"]):
            cat = "Battery Issue"
        else:
            cat = "Irrelevant or Unclear"

        conf = 0.85 if cat != "Irrelevant/Unclear" else 0.50
        needs_review = (conf < CONFIDENCE_REVIEW_THRESHOLD) or (cat == "Irrelevant/Unclear")
        priority = determine_priority(text, cat)
        conf = 0.80
        needs_review = (conf < CONFIDENCE_REVIEW_THRESHOLD) or (cat == "Irrelevant or Unclear")
        return {
            "id": None,
            "category": cat,
            "confidence": conf,
            "priority": priority,
            "department": DEPARTMENT_MAP.get(cat, "General"),
            "needsReview": needs_review,
        }


# Global instance loaded during FastAPI app startup
predictor = ModelPredictor()
