"""==========================================
SMART COMPLAINT RESOLUTION BACKEND (FastAPI)
==========================================

Modular FastAPI backend loading ML pipeline on startup
and serving REST API endpoints for Frontend & Swagger UI.
"""

import sqlite3
from contextlib import asynccontextmanager
from fastapi import FastAPI, APIRouter, Depends
from fastapi.middleware.cors import CORSMiddleware

from models.database import init_db
from utils.predictor import predictor
from routers import auth, complaints, dashboard, users, categories, notifications, reports, settings, analytics
from schemas.complaint import PredictionRequest, PredictionResponse, BatchPredictionRequest, BatchPredictionResponse

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event: initialize DB and load ML model ONCE at startup."""
    print("[Startup] Initializing database...")
    init_db()
    print("[Startup] Loading ML Model Pipeline (joblib)...")
    loaded = predictor.load()
    if loaded:
        print("[Startup] ML Model Pipeline successfully loaded and ready for predictions.")
    else:
        print("[Startup] Model load fallback: using rule-based predictor until model files are present.")
    yield
    print("[Shutdown] Cleaning up backend resources...")

app = FastAPI(
    title="Smart Complaint Resolver API",
    description="REST API for automated complaint classification, routing, and management.",
    version="1.0.0",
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

# Direct top-level endpoints (aliases for /predict and /predict/batch as listed in prompt checklist)
@app.post("/predict", response_model=PredictionResponse, tags=["ml"])
def root_predict(req: PredictionRequest):
    return predictor.predict(req.text, save_to_db=True)

@app.post("/predict/batch", response_model=BatchPredictionResponse, tags=["ml"])
def root_predict_batch(req: BatchPredictionRequest):
    results = predictor.predict_batch(req.texts, save_to_db=True)
    flagged_count = sum(1 for p in results if p.get("needsReview"))
    return {"predictions": results, "total": len(results), "flaggedForReviewCount": flagged_count}

from models.database import get_db, DBWrapper
from typing import Optional
from fastapi import Depends, Query

@app.get("/analytics", tags=["analytics"])
@app.get("/stats", tags=["analytics"])
def root_analytics(department: Optional[str] = Query(None), db: DBWrapper = Depends(get_db)):
    from routers.analytics import get_analytics
    return get_analytics(department=department, db=db)

# API Router under /api prefix
api_router = APIRouter(prefix="/api")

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

@app.get("/")
def read_root():
    return {
        "message": "Smart Resolve Backend API is running!",
        "ml_model_loaded": predictor.is_loaded,
        "docs": "/docs"
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "ml_model_loaded": predictor.is_loaded
    }

# Register all /api routes
app.include_router(api_router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=5000, reload=True)
