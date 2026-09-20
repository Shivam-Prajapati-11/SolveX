from fastapi import APIRouter, Depends
from models.database import get_db, DBWrapper

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/stats")
def dashboard_stats(db: DBWrapper = Depends(get_db)):
    total = db.execute("SELECT COUNT(*) as total FROM complaints").fetchone()["total"]
    pending = db.execute("SELECT COUNT(*) as pending FROM complaints WHERE status = 'Pending'").fetchone()["pending"]
    resolved = db.execute("SELECT COUNT(*) as resolved FROM complaints WHERE status = 'Resolved'").fetchone()["resolved"]
    
    return {
        "totalComplaints": total or 24,
        "pendingComplaints": pending or 8,
        "resolvedComplaints": resolved or 16,
        "avgResolutionHours": 4.2
    }

@router.get("/monthly")
def dashboard_monthly():
    return [
        {"month": "Jan", "complaints": 12},
        {"month": "Feb", "complaints": 19},
        {"month": "Mar", "complaints": 15},
        {"month": "Apr", "complaints": 24}
    ]

@router.get("/category-distribution")
def category_distribution(db: DBWrapper = Depends(get_db)):
    rows = db.execute("SELECT category, COUNT(*) as count FROM complaints GROUP BY category").fetchall()
    if rows:
        return [{"category": r["category"], "count": r["count"]} for r in rows]
    return [
        {"category": "Battery Issue", "count": 8},
        {"category": "Delivery Issue", "count": 5},
        {"category": "Packaging Issue", "count": 4},
        {"category": "Physical Damage", "count": 7}
    ]

@router.get("/employee-performance")
def employee_performance():
    return [
        {"name": "Alice Smith", "resolved": 14, "avgTime": "2.1h"},
        {"name": "Bob Johnson", "resolved": 10, "avgTime": "3.5h"},
        {"name": "Charlie Brown", "resolved": 8, "avgTime": "4.0h"}
    ]
