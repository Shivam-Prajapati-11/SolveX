from fastapi import APIRouter

router = APIRouter(prefix="/reports", tags=["reports"])

@router.get("/summary")
def get_report_summary():
    return {"total": 42, "resolved": 30, "pending": 12, "resolutionRate": "71.4%"}

@router.get("/monthly")
def get_monthly_report():
    return [
        {"month": "Jan", "total": 10, "resolved": 8},
        {"month": "Feb", "total": 15, "resolved": 11},
        {"month": "Mar", "total": 17, "resolved": 11}
    ]

@router.get("/categories")
def get_category_report():
    return [
        {"category": "Battery Issue", "count": 14},
        {"category": "Delivery Issue", "count": 10},
        {"category": "Packaging Issue", "count": 8},
        {"category": "Physical Damage", "count": 10}
    ]

@router.get("/priorities")
def get_priority_report():
    return [
        {"priority": "High", "count": 24},
        {"priority": "Medium", "count": 14},
        {"priority": "Low", "count": 4}
    ]

@router.get("/status")
def get_status_report():
    return [
        {"status": "Pending", "count": 12},
        {"status": "In Progress", "count": 6},
        {"status": "Resolved", "count": 24}
    ]
