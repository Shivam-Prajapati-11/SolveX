import random
from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Query, status
from models.database import get_db, DBWrapper
from utils.predictor import predictor
from routers.auth import get_optional_current_user
from schemas.complaint import (
    PredictionRequest, PredictionResponse, BatchPredictionRequest, BatchPredictionResponse,
    SubmitComplaintSchema, StatusUpdateSchema, CommentCreateSchema, ComplaintUpdateSchema
)

router = APIRouter(prefix="/complaints", tags=["complaints"])

@router.post("/predict", response_model=PredictionResponse)
def predict_complaint(req: PredictionRequest):
    """Real ML Prediction Endpoint using Week 2 TF-IDF + LinearSVC model pipeline."""
    try:
        result = predictor.predict(req.text, save_to_db=True)
        return result
    except ValueError as val_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(val_err))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Prediction error: {exc}")

@router.post("/predict/batch", response_model=BatchPredictionResponse)
def predict_complaint_batch(req: BatchPredictionRequest):
    """Batch ML Prediction Endpoint for dashboard / bulk review processing."""
    try:
        results = predictor.predict_batch(req.texts, save_to_db=True)
        flagged_count = sum(1 for p in results if p.get("needsReview"))
        return {
            "predictions": results,
            "total": len(results),
            "flaggedForReviewCount": flagged_count
        }
    except ValueError as val_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(val_err))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Batch prediction error: {exc}")

@router.get("")
def get_complaints(
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None, alias="userId"),
    user_id_alt: Optional[str] = Query(None, alias="user_id"),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    # Enforce strict department isolation for department-scoped admins
    if current_user and current_user.get("role") == "admin":
        user_dept = current_user.get("department")
        if user_dept and user_dept not in ("General", "IT") and current_user.get("email") != "admin@example.com":
            department = user_dept

    query = """
        SELECT c.*, u.name as user_name, u.email as user_email 
        FROM complaints c 
        LEFT JOIN users u ON c.user_id = u.id 
        WHERE 1=1
    """
    params = []
    
    target_user_id = user_id or user_id_alt
    if target_user_id:
        query += " AND c.user_id = ?"
        params.append(target_user_id)

    if status_filter:
        query += " AND c.status = ?"
        params.append(status_filter)
    if category:
        query += " AND c.category = ?"
        params.append(category)
    if priority:
        query += " AND c.priority = ?"
        params.append(priority)
    if department:
        query += " AND LOWER(c.department) = LOWER(?)"
        params.append(department)
    if search:
        query += " AND (c.title LIKE ? OR c.description LIKE ?)"
        params.extend([f"%{search}%", f"%{search}%"])
        
    query += " ORDER BY c.created_at DESC"
    rows = db.execute(query, tuple(params)).fetchall()
    
    result = []
    for r in rows:
        user_display = r.get("user_name") or r.get("user_email") or r.get("user_id") or "Anonymous"
        result.append({
            "id": r["id"],
            "userId": r["user_id"],
            "user": user_display,
            "userName": r.get("user_name") or user_display,
            "userEmail": r.get("user_email") or "",
            "title": r["title"],
            "description": r["description"],
            "category": r["category"],
            "confidence": r["confidence"],
            "priority": r["priority"],
            "department": r["department"],
            "status": r["status"],
            "assignedTo": r["assigned_to"],
            "createdAt": str(r["created_at"]),
            "date": str(r["created_at"])[:10] if r.get("created_at") else "N/A"
        })
    return result

@router.get("/{complaint_id}")
def get_complaint_by_id(complaint_id: str, db: DBWrapper = Depends(get_db)):
    r = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not r:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return {
        "id": r["id"],
        "userId": r["user_id"],
        "title": r["title"],
        "description": r["description"],
        "category": r["category"],
        "confidence": r["confidence"],
        "priority": r["priority"],
        "department": r["department"],
        "status": r["status"],
        "assignedTo": r["assigned_to"],
        "createdAt": str(r["created_at"])
    }

@router.post("")
def submit_complaint(data: SubmitComplaintSchema, db: DBWrapper = Depends(get_db)):
    desc = data.description or data.text or data.title or ""
    if not desc.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Complaint description/text cannot be empty")
        
    pred = predictor.predict(desc, save_to_db=True)
    
    category = data.category or pred["category"]
    confidence = data.confidence if data.confidence is not None else pred["confidence"]
    priority = data.priority or pred["priority"]
    department = data.department or pred["department"]
    
    user_id = data.user_id or data.userId or "user-1"
    
    complaint_id = f"CMP-{random.randint(1000, 9999)}"
    db.execute(
        """INSERT INTO complaints (id, user_id, title, description, category, confidence, priority, department)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (complaint_id, user_id, data.title or "Complaint Issue", desc, category, confidence, priority, department)
    )
    db.commit()
    return {
        "id": complaint_id,
        "userId": user_id,
        "title": data.title or "Complaint Issue",
        "description": desc,
        "category": category,
        "confidence": confidence,
        "priority": priority,
        "department": department,
        "status": "Pending",
        "createdAt": datetime.utcnow().isoformat()
    }

@router.put("/{complaint_id}")
def update_complaint(complaint_id: str, data: ComplaintUpdateSchema, db: DBWrapper = Depends(get_db)):
    r = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not r:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    title = data.title if data.title is not None else r["title"]
    desc = data.description if data.description is not None else r["description"]
    priority = data.priority if data.priority is not None else r["priority"]
    category = data.category if data.category is not None else r["category"]
    department = data.department if data.department is not None else r["department"]
    status_val = data.status if data.status is not None else r["status"]

    db.execute(
        """UPDATE complaints 
           SET title = ?, description = ?, priority = ?, category = ?, department = ?, status = ?
           WHERE id = ?""",
        (title, desc, priority, category, department, status_val, complaint_id)
    )
    db.commit()
    return {"message": "Complaint updated successfully", "id": complaint_id}

@router.put("/{complaint_id}/status")
def update_complaint_status(
    complaint_id: str,
    data: StatusUpdateSchema,
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    # Allow any authenticated admin (including department-scoped admins)
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required to update complaint status")
    if current_user.get("role", "").lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admin accounts can update complaint status")

    # Department-scoped admins can only update complaints in their department
    complaint = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    user_dept = current_user.get("department")
    if user_dept and user_dept not in ("General", "IT") and current_user.get("email") != "admin@example.com":
        if (complaint["department"] or "").lower() != user_dept.lower():
            raise HTTPException(status_code=403, detail="You can only update complaints in your department")

    if data.assignedTo:
        db.execute("UPDATE complaints SET status = ?, assigned_to = ? WHERE id = ?", (data.status, data.assignedTo, complaint_id))
    else:
        db.execute("UPDATE complaints SET status = ? WHERE id = ?", (data.status, complaint_id))
    db.commit()
    return {"message": "Status updated successfully", "id": complaint_id, "status": data.status}

@router.delete("/{complaint_id}")
def delete_complaint(complaint_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("DELETE FROM complaints WHERE id = ?", (complaint_id,))
    db.commit()
    return {"message": "Complaint deleted successfully", "id": complaint_id}

@router.post("/{complaint_id}/comments")
def add_comment(complaint_id: str, data: CommentCreateSchema):
    return {"message": "Comment added successfully", "id": complaint_id, "text": data.text}
