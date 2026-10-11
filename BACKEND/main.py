"""==========================================
SMART COMPLAINT RESOLUTION BACKEND (FastAPI)
==========================================

Modular FastAPI backend loading LightGBM pipeline on startup
and serving REST API endpoints for Frontend & Swagger UI.
"""

from contextlib import asynccontextmanager
from typing import Optional, Dict, Any
from fastapi import FastAPI, APIRouter, Depends, Query
from fastapi.middleware.cors import CORSMiddleware

from models.database import init_db, get_db, DBWrapper
from utils.predictor import predictor
from utils.department_mapping import DEPARTMENT_MAP, OPERATIONAL_DEPARTMENTS, VALID_COMPLAINT_CATEGORIES
from routers import auth, complaints, dashboard, users, categories, notifications, reports, settings, analytics, products, orders, integrations
from schemas.complaint import (
    PredictionRequest, PredictionResponse, BatchPredictionRequest, BatchPredictionResponse,
    PredictComplaintRequest, PredictComplaintResponse
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event: initialize DB and load LightGBM model ONCE at startup."""
    print("[Startup] Initializing database...")
    init_db()
    print("[Startup] Loading LightGBM Model Pipeline (joblib)...")
    loaded = predictor.load()
    if loaded:
        print("[Startup] LightGBM Model Pipeline successfully loaded and ready for predictions.")
    else:
        print("[Startup] Model load fallback: using rule-based predictor until model files are present.")
    yield
    print("[Shutdown] Cleaning up backend resources...")

app = FastAPI(
    title="Smart Complaint Resolver API",
    description="LightGBM Complaint Classification + Automatic Department Routing API",
    version="2.0.0",
    lifespan=lifespan
)

# Enable CORS for React frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Section 18: Specific POST /predict-complaint top-level and api endpoints
@app.post("/predict-complaint", response_model=PredictComplaintResponse, tags=["ml"])
def root_predict_complaint(req: PredictComplaintRequest):
    res = predictor.predict(req.review, save_to_db=True)
    return {
        "category": res["category"],
        "confidence": float(res["confidence"]),
        "department": res["department"],
        "status": res["status"]
    }

# Top-level legacy prediction aliases
@app.post("/predict", response_model=PredictionResponse, tags=["ml"])
def root_predict(req: PredictionRequest):
    return predictor.predict(req.text, save_to_db=True)

@app.post("/predict/batch", response_model=BatchPredictionResponse, tags=["ml"])
def root_predict_batch(req: BatchPredictionRequest):
    results = predictor.predict_batch(req.texts, save_to_db=True)
    flagged_count = sum(1 for p in results if p.get("needsReview"))
    return {"predictions": results, "total": len(results), "flaggedForReviewCount": flagged_count}

@app.get("/categories/mapping", tags=["categories"])
def root_category_mapping():
    return {
        "departments": OPERATIONAL_DEPARTMENTS,
        "mapping": DEPARTMENT_MAP,
        "validComplaintCategories": VALID_COMPLAINT_CATEGORIES,
        "manualReviewClass": "Needs Review"
    }

@app.get("/analytics", tags=["analytics"])
@app.get("/stats", tags=["analytics"])
def root_analytics(department: Optional[str] = Query(None), db: DBWrapper = Depends(get_db)):
    from routers.analytics import get_analytics
    return get_analytics(department=department, db=db)

# API Router under /api prefix
api_router = APIRouter(prefix="/api")

# Register specific Section 18 endpoint under /api/predict-complaint as well
@api_router.post("/predict-complaint", response_model=PredictComplaintResponse, tags=["ml"])
def api_predict_complaint(req: PredictComplaintRequest):
    res = predictor.predict(req.review, save_to_db=True)
    return {
        "category": res["category"],
        "confidence": float(res["confidence"]),
        "department": res["department"],
        "status": res["status"]
    }

@api_router.get("/categories/mapping", tags=["categories"])
def api_category_mapping():
    return {
        "departments": OPERATIONAL_DEPARTMENTS,
        "mapping": DEPARTMENT_MAP,
        "validComplaintCategories": VALID_COMPLAINT_CATEGORIES,
        "manualReviewClass": "Needs Review"
    }

# Include modular sub-routers
api_router.include_router(auth.router)
api_router.include_router(complaints.router)
api_router.include_router(dashboard.router)
api_router.include_router(users.router)
api_router.include_router(categories.router)
api_router.include_router(notifications.router)
api_router.include_router(reports.router)
api_router.include_router(settings.router)
api_router.include_router(analytics.router)
api_router.include_router(products.router)
api_router.include_router(orders.router)
api_router.include_router(integrations.router)

@app.get("/")
def read_root():
    return {
        "message": "LightGBM Complaint Classification & Routing Backend is running!",
        "ml_model_loaded": predictor.is_loaded,
        "model_type": "LightGBM",
        "docs": "/docs"
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "ml_model_loaded": predictor.is_loaded,
        "model_type": "LightGBM"
    }

# Register all /api routes
app.include_router(api_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=5000, reload=True)
