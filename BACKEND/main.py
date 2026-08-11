# ==========================================
# 1. IMPORT LIBRARIES
# ==========================================

from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import random


# ==========================================
# 2. CREATE FASTAPI APP
# ==========================================

app = FastAPI()


# This list temporarily stores all predictions.
# Later, we can replace this with a database.
prediction_history = []


# ==========================================
# 3. ENABLE CORS
# ==========================================
# CORS allows our React frontend to communicate
# with this FastAPI backend.
#
# Vite React normally runs on:
# http://localhost:5173

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 4. REQUEST / RESPONSE SCHEMAS
# ==========================================

# Schema for a single complaint request.
#
# Example:
# {
#     "text": "My product arrived damaged"
# }

class ComplaintRequest(BaseModel):
    text: str


# Schema for the prediction response.
#
# Example:
# {
#     "category": "Physical Damage",
#     "confidence": 0.87,
#     "priority": "High",
#     "department": "QA Team"
# }

class PredictionResponse(BaseModel):
    category: str
    confidence: float
    priority: str
    department: str


# Schema for multiple complaints.
#
# Example:
# {
#     "texts": [
#         "My product arrived damaged",
#         "My battery is not working"
#     ]
# }

class ComplaintBatchRequest(BaseModel):
    texts: list[str]


# ==========================================
# 5. HOME / ROOT ENDPOINT
# ==========================================

@app.get("/")
def read_root():

    # Simple test to check whether backend is running.
    return {
        "message": "Backend is alive"
    }


# ==========================================
# 6. COMPLAINT CATEGORIES
# ==========================================
# These are the categories decided by our project.
#
# IMPORTANT:
# Currently the model is not being used.
# mock_predict() will randomly select one of these.
#
# Later, the real ML model will predict these.

CATEGORIES = [
    "Battery Issue",
    "Delivery Issue",
    "Packaging Issue",
    "Missing Item",
    "Physical Damage",
    "Wrong Product",
    "Defective Product",
    "Irrelevant/Unclear"
]


# ==========================================
# 7. PRIORITY MAPPING
# ==========================================
# This is rule-based logic.
#
# Example:
# Physical Damage -> High
# Delivery Issue  -> Medium

PRIORITY_MAP = {

    "Physical Damage": "High",

    "Defective Product": "High",

    "Missing Item": "High",

    "Delivery Issue": "Medium",

    "Packaging Issue": "Medium",

    "Battery Issue": "Medium",

    "Wrong Product": "Medium",

    "Irrelevant/Unclear": "Low"
}


# ==========================================
# 8. DEPARTMENT MAPPING
# ==========================================
# This decides which department should handle
# the complaint.

DEPARTMENT_MAP = {

    "Battery Issue": "QA Team",

    "Defective Product": "QA Team",

    "Physical Damage": "QA Team",

    "Delivery Issue": "Logistics",

    "Packaging Issue": "Logistics",

    "Missing Item": "Logistics",

    "Wrong Product": "Fulfillment",

    "Irrelevant/Unclear": "General"
}


# ==========================================
# 9. MOCK PREDICTOR
# ==========================================
# We don't have the real ML model yet.
#
# So for now this function randomly selects
# a category and confidence.
#
# Later, we will replace the inside of this
# function with the REAL ML MODEL.

def mock_predict(text: str):

    # Randomly select a category
    category = random.choice(CATEGORIES)

    # Generate fake confidence between 0.60 and 0.99
    confidence = round(
        random.uniform(0.60, 0.99),
        3
    )

    return category, confidence


# ==========================================
# 10. /predict ENDPOINT
# ==========================================
# This endpoint handles ONE complaint.
#
# React sends:
#
# {
#     "text": "My product arrived damaged"
# }
#
# Backend returns:
#
# {
#     "category": "...",
#     "confidence": 0.87,
#     "priority": "...",
#     "department": "..."
# }

@app.post(
    "/predict",
    response_model=PredictionResponse
)
def predict(request: ComplaintRequest):

    # --------------------------------------
    # Check for empty text
    # --------------------------------------

    if not request.text.strip():

        # Create a default prediction
        prediction = PredictionResponse(
            category="Irrelevant/Unclear",
            confidence=0.0,
            priority="Low",
            department="General"
        )

        # Save prediction in history
        prediction_history.append({

            "category": prediction.category,

            "confidence": prediction.confidence,

            "priority": prediction.priority,

            "department": prediction.department
        })

        return prediction


    # --------------------------------------
    # Get prediction from mock model
    # --------------------------------------

    category, confidence = mock_predict(
        request.text
    )


    # --------------------------------------
    # Create final prediction response
    # --------------------------------------

    prediction = PredictionResponse(

        category=category,

        confidence=confidence,

        priority=PRIORITY_MAP[category],

        department=DEPARTMENT_MAP[category]
    )


    # --------------------------------------
    # Save prediction in history
    # --------------------------------------

    prediction_history.append({

        "category": prediction.category,

        "confidence": prediction.confidence,

        "priority": prediction.priority,

        "department": prediction.department
    })


    # Send response to frontend
    return prediction


# ==========================================
# 11. /predict/batch ENDPOINT
# ==========================================
# This endpoint handles MULTIPLE complaints
# at once.
#
# Example request:
#
# {
#     "texts": [
#         "My battery is not working",
#         "My product arrived damaged"
#     ]
# }

@app.post(
    "/predict/batch",
    response_model=list[PredictionResponse]
)
def predict_batch(
    request: ComplaintBatchRequest
):

    # This list will contain all predictions
    results = []


    # Loop through every complaint
    for text in request.texts:

        # ----------------------------------
        # Check for empty complaint
        # ----------------------------------

        if not text.strip():

            prediction = PredictionResponse(

                category="Irrelevant/Unclear",

                confidence=0.0,

                priority="Low",

                department="General"
            )


        else:

            # ------------------------------
            # Predict category
            # ------------------------------

            category, confidence = mock_predict(
                text
            )


            # ------------------------------
            # Create prediction object
            # ------------------------------

            prediction = PredictionResponse(

                category=category,

                confidence=confidence,

                priority=PRIORITY_MAP[category],

                department=DEPARTMENT_MAP[category]
            )


        # ----------------------------------
        # Save prediction in history
        # ----------------------------------

        prediction_history.append({

            "category": prediction.category,

            "confidence": prediction.confidence,

            "priority": prediction.priority,

            "department": prediction.department
        })


        # Add prediction to results
        results.append(prediction)


    # Return all predictions
    return results


# ==========================================
# 12. /stats ENDPOINT
# ==========================================
# This endpoint provides statistics for the
# dashboard.
#
# It counts predictions by:
#
# 1. Category
# 2. Priority
# 3. Department

@app.get("/stats")
def get_stats():

    # Dictionaries to store counts

    category_counts = {}

    priority_counts = {}

    department_counts = {}


    # --------------------------------------
    # Loop through prediction history
    # --------------------------------------

    for prediction in prediction_history:

        # Get values from prediction

        category = prediction["category"]

        priority = prediction["priority"]

        department = prediction["department"]


        # ----------------------------------
        # Count categories
        # ----------------------------------

        category_counts[category] = (
            category_counts.get(category, 0) + 1
        )


        # ----------------------------------
        # Count priorities
        # ----------------------------------

        priority_counts[priority] = (
            priority_counts.get(priority, 0) + 1
        )


        # ----------------------------------
        # Count departments
        # ----------------------------------

        department_counts[department] = (
            department_counts.get(department, 0) + 1
        )


    # ======================================
    # IMPORTANT:
    # return must be OUTSIDE the for loop.
    #
    # Otherwise only the first prediction
    # will be counted.
    # ======================================

    return {

        "category": category_counts,

        "priority": priority_counts,

        "department": department_counts
    }