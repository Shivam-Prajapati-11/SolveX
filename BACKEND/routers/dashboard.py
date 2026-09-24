from typing import Optional
from fastapi import APIRouter, Depends, Query
from models.database import get_db, DBWrapper

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/stats")
def dashboard_stats(
    user_id: Optional[str] = Query(None, alias="userId"),
    user_id_alt: Optional[str] = Query(None, alias="user_id"),
    db: DBWrapper = Depends(get_db)
):
    target_user_id = user_id or user_id_alt
    if target_user_id:
        total = db.execute("SELECT COUNT(*) as total FROM complaints WHERE user_id = ?", (target_user_id,)).fetchone()["total"] or 0
        pending = db.execute("SELECT COUNT(*) as pending FROM complaints WHERE user_id = ? AND (status = 'Pending' OR status = 'pending')", (target_user_id,)).fetchone()["pending"] or 0
        resolved = db.execute("SELECT COUNT(*) as resolved FROM complaints WHERE user_id = ? AND (status = 'Resolved' OR status = 'resolved')", (target_user_id,)).fetchone()["resolved"] or 0
        in_prog = db.execute("SELECT COUNT(*) as in_prog FROM complaints WHERE user_id = ? AND (status = 'In Progress' OR status = 'progress' OR status = 'in progress')", (target_user_id,)).fetchone()["in_prog"] or 0
        return {
            "total": total,
            "totalComplaints": total,
            "pending": pending,
            "pendingComplaints": pending,
            "resolved": resolved,
            "resolvedComplaints": resolved,
            "inProgress": in_prog,
            "avgResolutionHours": 28.8,
            "avgResolutionDays": 1.2,
        }

    total = db.execute("SELECT COUNT(*) as total FROM complaints").fetchone()["total"]
    pending = db.execute("SELECT COUNT(*) as pending FROM complaints WHERE status = 'Pending'").fetchone()["pending"]
    resolved = db.execute("SELECT COUNT(*) as resolved FROM complaints WHERE status = 'Resolved'").fetchone()["resolved"]
    
    # Query real users and apply rule: if < 10 then 10 + real users, else real users
    u_row = db.execute("SELECT COUNT(*) as u_count FROM users").fetchone()
    real_users = (u_row["u_count"] if u_row else 0) or 0
    display_users = 10 + real_users if real_users < 10 else real_users
    
    return {
        "total": total or 24,
        "totalComplaints": total or 24,
        "pending": pending or 8,
        "pendingComplaints": pending or 8,
        "resolved": resolved or 16,
        "resolvedComplaints": resolved or 16,
        "avgResolutionHours": 28.8,
        "avgResolutionDays": 1.2,
        "realUsers": real_users,
        "activeUsers": display_users,
        "totalUsers": display_users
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
