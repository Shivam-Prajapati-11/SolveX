"""ML Model loading and inference utilities for the FastAPI backend (21-Class LightGBM).

Loads the saved 21-class joblib model pipeline and label encoder ONCE at app startup
(via lifespan event) and provides clean, fast predictions (single & batch) per request.
Applies confidence threshold rejection:
- confidence >= threshold: Complaint Category -> Department (Technical Support, Product Support, Order / Delivery Team)
- confidence < threshold: 'Needs Review' -> department: None, status: 'Manual Review Required'
'Irrelevant or Unclear' is never predicted or exposed.
"""

from __future__ import annotations

import os
import sys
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

from utils.department_mapping import (
    DEPARTMENT_MAP,
    PRIORITY_MAP,
    route_complaint,
    get_configured_confidence_threshold,
    VALID_COMPLAINT_CATEGORIES,
)
from models.database import DB_PATH, get_db_connection, DBWrapper

PHASE1_CATEGORIES = set(DEPARTMENT_MAP.keys())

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
    if any(k in val for k in LOW_PRIORITY_KEYWORDS) and category in ("Needs Review", "Packaging Issue"):
        return "Low"

    # 3. Base category mapping
    cat_priority = PRIORITY_MAP.get(category)
    if cat_priority:
        return cat_priority

    # 4. Fallback based on operational keywords
    if any(k in val for k in ["delay", "late", "wrong", "courier", "package", "torn", "refund"]):
        return "Medium"

    return "Low" if category == "Needs Review" else "Medium"


def _save_prediction_to_db(
    text: str,
    category: str,
    confidence: float,
    priority: str,
    department: Optional[str],
    needs_review: bool
) -> str:
    """Save prediction output into database for dashboard history."""
    pred_id = f"PRED-{uuid.uuid4().hex[:8]}"
    try:
        conn, is_pg = get_db_connection()
        db = DBWrapper(conn, is_pg=is_pg)
        db.execute(
            """INSERT INTO predictions (id, text, category, confidence, priority, department, needs_review)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (pred_id, text, category, float(confidence), priority, department or "Unassigned", 1 if needs_review else 0)
        )
        db.commit()
        db.close()
    except Exception as exc:
        print(f"[ModelPredictor] Error saving prediction history: {exc}")
    return pred_id


class ModelPredictor:
    def __init__(self, model_dir: Optional[Path] = None):
        if model_dir is None:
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
        """Load saved 21-class joblib model pipeline & label encoder at startup."""
        # 1. Prefer 21-class model
        pipeline_path = self.model_dir / "complaint_pipeline_21class.joblib"
        encoder_path = self.model_dir / "label_encoder_21class.joblib"

        # 2. Fallback to default pipeline if 21-class not found
        if not pipeline_path.exists() or not encoder_path.exists():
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
                    f"[ModelPredictor] Note: Loaded model has {len(model_categories)} classes."
                )
            self.pipeline = pipeline
            self.label_encoder = label_encoder
            self.is_loaded = True
            print(f"[ModelPredictor] Successfully loaded model with {len(self.label_encoder.classes_)} categories.")
            return True
        except Exception as e:
            print(f"[ModelPredictor] ERROR loading model: {e}")
            self.is_loaded = False
            return False

    def get_threshold(self) -> float:
        """Retrieve threshold dynamically from system_settings DB if available, else ENV."""
        try:
            conn, is_pg = get_db_connection()
            db = DBWrapper(conn, is_pg=is_pg)
            row = db.execute("SELECT value FROM system_settings WHERE key = 'confidenceThreshold'").fetchone()
            db.close()
            if row and row.get("value"):
                import json
                raw = json.loads(row["value"])
                val = float(raw)
                return val / 100.0 if val > 1.0 else val
        except Exception:
            pass
        return get_configured_confidence_threshold()

    def predict(self, text: str, save_to_db: bool = True) -> Dict[str, Any]:
        """Perform inference on a single review/complaint text."""
        threshold = self.get_threshold()

        if not text or not text.strip():
            return {
                "id": None,
                "category": "Needs Review",
                "confidence": 0.0,
                "priority": "Low",
                "department": None,
                "status": "Manual Review Required",
                "needsReview": True,
            }

        if not self.is_loaded or self.pipeline is None or self.label_encoder is None:
            res = self._fallback_predict(text, threshold)
            if save_to_db:
                res["id"] = _save_prediction_to_db(text, res["category"], res["confidence"], res["priority"], res["department"], res["needsReview"])
            return res

        try:
            # 1. Obtain probabilities and prediction
            raw_prediction = None
            confidence = 0.85
            if hasattr(self.pipeline, "predict_proba"):
                try:
                    probs = self.pipeline.predict_proba([text])[0]
                    confidence = round(float(np.max(probs)), 2)
                    pred_idx = int(np.argmax(probs))
                    raw_prediction = str(self.label_encoder.inverse_transform([pred_idx])[0])
                except Exception:
                    raw_prediction = None

            if raw_prediction is None:
                pred_encoded = self.pipeline.predict([text])[0]
                raw_prediction = str(self.label_encoder.inverse_transform([pred_encoded])[0])
                if hasattr(self.pipeline, "decision_function"):
                    try:
                        scores = self.pipeline.decision_function([text])[0]
                        if isinstance(scores, np.ndarray) and len(scores) > 1:
                            # Calibrate decision_function margin scores with temperature-scaled softmax (T = 0.5)
                            scaled = (scores - np.max(scores)) / 0.5
                            probs = np.exp(scaled) / np.sum(np.exp(scaled))
                            confidence = round(float(np.max(probs)), 2)
                    except Exception:
                        confidence = 0.85

            # 2. Confidence-based rejection & Department routing
            category, department, status, needs_review = route_complaint(raw_prediction, confidence, threshold)
            priority = determine_priority(text, category)
            severity_map = {"High": 0.85, "Medium": 0.50, "Low": 0.20}
            severity_score = severity_map.get(priority, 0.50)

            pred_id = None
            if save_to_db:
                pred_id = _save_prediction_to_db(text, category, confidence, priority, department, needs_review)

            return {
                "id": pred_id,
                "category": category,
                "confidence": confidence,
                "priority": priority,
                "department": department,
                "status": status,
                "needsReview": needs_review,
                "severity_score": severity_score,
            }
        except Exception as e:
            print(f"[ModelPredictor] Single prediction error: {e}")
            res = self._fallback_predict(text, threshold)
            if save_to_db:
                res["id"] = _save_prediction_to_db(text, res["category"], res["confidence"], res["priority"], res["department"], res["needsReview"])
            return res

    def predict_batch(self, texts: List[str], save_to_db: bool = True) -> List[Dict[str, Any]]:
        """Perform vectorized batch inference on a list of complaint texts."""
        if not texts:
            return []

        threshold = self.get_threshold()

        if not self.is_loaded or self.pipeline is None or self.label_encoder is None:
            return [self.predict(t, save_to_db=save_to_db) for t in texts]

        try:
            raw_predictions = []
            confidences = [0.85] * len(texts)

            if hasattr(self.pipeline, "predict_proba"):
                try:
                    probs_matrix = self.pipeline.predict_proba(texts)
                    for p in probs_matrix:
                        conf = round(float(np.max(p)), 2)
                        idx = int(np.argmax(p))
                        raw_predictions.append(str(self.label_encoder.inverse_transform([idx])[0]))
                        confidences.append(conf)
                except Exception:
                    raw_predictions = []

            if not raw_predictions:
                preds_encoded = self.pipeline.predict(texts)
                raw_predictions = [str(c) for c in self.label_encoder.inverse_transform(preds_encoded)]
                if hasattr(self.pipeline, "decision_function"):
                    try:
                        scores_mat = self.pipeline.decision_function(texts)
                        confidences = []
                        for scores in scores_mat:
                            scaled = (scores - np.max(scores)) / 0.5
                            probs = np.exp(scaled) / np.sum(np.exp(scaled))
                            confidences.append(round(float(np.max(probs)), 2))
                    except Exception:
                        confidences = [0.85] * len(texts)

            results = []
            for text, raw_pred, conf in zip(texts, raw_predictions, confidences):
                category, department, status, needs_review = route_complaint(raw_pred, conf, threshold)
                priority = determine_priority(text, category)

                pred_id = None
                if save_to_db:
                    pred_id = _save_prediction_to_db(text, category, conf, priority, department, needs_review)

                results.append({
                    "id": pred_id,
                    "category": category,
                    "confidence": conf,
                    "priority": priority,
                    "department": department,
                    "status": status,
                    "needsReview": needs_review,
                })
            return results
        except Exception as e:
            print(f"[ModelPredictor] Batch prediction error: {e}")
            return [self.predict(t, save_to_db=save_to_db) for t in texts]

    def _fallback_predict(self, text: str, threshold: float = 0.70) -> Dict[str, Any]:
        val = text.lower()
        if any(k in val for k in ["battery drains", "battery", "drain"]):
            cat = "Battery Issue"
            conf = 0.95
        elif any(k in val for k in ["charger", "charging port", "slow charge", "charge"]):
            cat = "Charging Issue"
            conf = 0.94
        elif any(k in val for k in ["damage", "broken", "crack", "scratch", "shattered"]):
            cat = "Physical Damage"
            conf = 0.96
        elif any(k in val for k in ["defective", "not working", "faulty", "dead"]):
            cat = "Defective Product"
            conf = 0.92
        elif any(k in val for k in ["delivery", "late", "courier", "shipping"]):
            cat = "Delivery Issue"
            conf = 0.93
        elif any(k in val for k in ["wrong product", "wrong color", "wrong item"]):
            cat = "Wrong Product"
            conf = 0.94
        elif any(k in val for k in ["missing", "not included", "lost item"]):
            cat = "Missing Item"
            conf = 0.95
        elif any(k in val for k in ["package", "box", "packaging"]):
            cat = "Packaging Issue"
            conf = 0.91
        elif any(k in val for k in ["refund", "return", "money back"]):
            cat = "Return/Refund Issue"
            conf = 0.97
        elif any(k in val for k in ["warranty", "repair", "service center"]):
            cat = "Warranty/Service Issue"
            conf = 0.90
        elif any(k in val for k in ["screen", "display", "pixel"]):
            cat = "Display Issue"
            conf = 0.93
        elif any(k in val for k in ["speaker", "sound", "audio", "mic", "headphones"]):
            cat = "Audio Issue"
            conf = 0.96
        elif any(k in val for k in ["bluetooth", "wifi", "connect", "pair"]):
            cat = "Connectivity Issue"
            conf = 0.92
        elif any(k in val for k in ["software", "firmware", "app", "freeze"]):
            cat = "Software Issue"
            conf = 0.91
        elif any(k in val for k in ["turn on", "power off", "won't start"]):
            cat = "Power Issue"
            conf = 0.92
        else:
            cat = "Needs Review"
            conf = 0.40

        category, department, status, needs_review = route_complaint(cat, conf, threshold)
        priority = determine_priority(text, category)

        return {
            "id": None,
            "category": category,
            "confidence": conf,
            "priority": priority,
            "department": department,
            "status": status,
            "needsReview": needs_review,
        }


# Global instance loaded during FastAPI app startup
predictor = ModelPredictor()
