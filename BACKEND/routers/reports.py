from typing import Optional
from fastapi import APIRouter, Depends, Query
from models.database import get_db, DBWrapper
from utils.model_metrics import get_model_metrics
from routers.auth import get_optional_current_user, is_general_admin

router = APIRouter(prefix="/reports", tags=["reports"])

from utils.department_mapping import build_department_sql_clause

def enforce_dept_scope(current_user: Optional[dict], requested_dept: Optional[str]) -> Optional[str]:
    if current_user and (current_user.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            return current_user.get("department") or "QA Team"
    return requested_dept

def build_filter_clause(from_date: Optional[str], to_date: Optional[str], department: Optional[str] = None, date_col: str = "created_at"):
    clauses = []
    params = []
    if from_date:
        clauses.append(f"date({date_col}) >= date(?)")
        params.append(from_date)
    if to_date:
        clauses.append(f"date({date_col}) <= date(?)")
        params.append(to_date)
    if department and department != "All":
        dept_clause, dept_params = build_department_sql_clause(department)
        if dept_clause:
            clean_clause = dept_clause.strip()
            if clean_clause.upper().startswith("AND "):
                clean_clause = clean_clause[4:].strip()
            clauses.append(clean_clause)
            params.extend(dept_params)
    where_sql = (" WHERE " + " AND ".join(clauses)) if clauses else ""
    return where_sql, params

@router.get("/summary")
def get_report_summary(
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    department: Optional[str] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    department = enforce_dept_scope(current_user, department)
    metrics = get_model_metrics()
    where_sql, params = build_filter_clause(from_date, to_date, department)
    
    query = (
        "SELECT COUNT(*) as total, "
        "SUM(CASE WHEN LOWER(status) = 'resolved' THEN 1 ELSE 0 END) as resolved, "
        "SUM(CASE WHEN LOWER(status) = 'pending' THEN 1 ELSE 0 END) as pending, "
        "SUM(CASE WHEN LOWER(status) IN ('in progress', 'progress') THEN 1 ELSE 0 END) as in_prog "
        f"FROM complaints{where_sql}"
    )
    comp_row = db.execute(query, tuple(params)).fetchone()
    
    total = (comp_row["total"] if comp_row else 0) or 0
    resolved = (comp_row["resolved"] if comp_row else 0) or 0
    pending = (comp_row["pending"] if comp_row else 0) or 0
    in_prog = (comp_row["in_prog"] if comp_row else 0) or 0
    
    rate = round((resolved / total * 100), 1) if total > 0 else 0
    
    return {
        "total": total,
        "resolved": resolved,
        "pending": pending,
        "inProgress": in_prog,
        "resolutionRate": f"{rate}%",
        "modelAccuracy": metrics["accuracyFormatted"]
    }

@router.get("/monthly")
def get_monthly_report(
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    department: Optional[str] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    department = enforce_dept_scope(current_user, department)
    where_sql, params = build_filter_clause(from_date, to_date, department)
    if db.is_pg:
        query = (
            "SELECT TO_CHAR(created_at, 'YYYY-MM') as year_month, "
            "TO_CHAR(created_at, 'MM') as month_num, "
            "COUNT(*) as total, "
            "SUM(CASE WHEN LOWER(status) = 'resolved' THEN 1 ELSE 0 END) as resolved "
            f"FROM complaints{where_sql} "
            "GROUP BY TO_CHAR(created_at, 'YYYY-MM'), TO_CHAR(created_at, 'MM') "
            "ORDER BY TO_CHAR(created_at, 'YYYY-MM') ASC"
        )
    else:
        query = (
            "SELECT strftime('%Y-%m', created_at) as year_month, "
            "strftime('%m', created_at) as month_num, "
            "COUNT(*) as total, "
            "SUM(CASE WHEN LOWER(status) = 'resolved' THEN 1 ELSE 0 END) as resolved "
            f"FROM complaints{where_sql} "
            "GROUP BY strftime('%Y-%m', created_at) "
            "ORDER BY strftime('%Y-%m', created_at) ASC"
        )
    rows = db.execute(query, tuple(params)).fetchall()
    month_names = {
        "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun",
        "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec"
    }
    
    if rows and any(r["month_num"] for r in rows):
        result = []
        for r in rows:
            if not r["month_num"]:
                continue
            tot = r["total"] or 0
            res = r["resolved"] or 0
            rate = round((res / tot * 100), 1) if tot > 0 else 0
            result.append({
                "month": month_names.get(r["month_num"], "Month"),
                "total": tot,
                "resolved": res,
                "rate": rate
            })
        return result
        
    return []

@router.get("/categories")
def get_category_report(
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    department: Optional[str] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    department = enforce_dept_scope(current_user, department)
    where_sql, params = build_filter_clause(from_date, to_date, department)
    rows = db.execute(
        f"SELECT category, COUNT(*) as count FROM complaints{where_sql} GROUP BY category ORDER BY count DESC",
        tuple(params)
    ).fetchall()
    if rows:
        return [{"category": r["category"] or "Uncategorized", "count": r["count"]} for r in rows]
    return []

@router.get("/priorities")
def get_priority_report(
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    department: Optional[str] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    department = enforce_dept_scope(current_user, department)
    where_sql, params = build_filter_clause(from_date, to_date, department)
    rows = db.execute(
        f"SELECT priority, COUNT(*) as count FROM complaints{where_sql} GROUP BY priority",
        tuple(params)
    ).fetchall()
    
    counts = {r["priority"].capitalize() if r["priority"] else "Medium": r["count"] for r in rows}
    
    return [
        {"priority": "High", "count": counts.get("High", 0)},
        {"priority": "Medium", "count": counts.get("Medium", 0)},
        {"priority": "Low", "count": counts.get("Low", 0)},
    ]

@router.get("/status")
def get_status_report(
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    department: Optional[str] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    department = enforce_dept_scope(current_user, department)
    where_sql, params = build_filter_clause(from_date, to_date, department)
    rows = db.execute(
        f"SELECT status, COUNT(*) as count FROM complaints{where_sql} GROUP BY status",
        tuple(params)
    ).fetchall()
    
    counts = {r["status"].lower() if r["status"] else "": r["count"] for r in rows}
    
    return [
        {"status": "Pending", "count": counts.get("pending", 0)},
        {"status": "In Progress", "count": counts.get("in progress", 0) + counts.get("progress", 0)},
        {"status": "Resolved", "count": counts.get("resolved", 0)}
    ]

