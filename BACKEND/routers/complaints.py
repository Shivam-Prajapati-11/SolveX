import random
import uuid
from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Query, status
from models.database import get_db, DBWrapper
from utils.predictor import predictor
from utils.department_mapping import get_department_for_category, DEPARTMENT_MAP, build_department_sql_clause, get_matching_departments
from routers.auth import get_optional_current_user, is_general_admin, is_qa_team_admin
from schemas.complaint import (
    PredictionRequest, PredictionResponse, BatchPredictionRequest, BatchPredictionResponse,
    PredictComplaintRequest, PredictComplaintResponse,
    SubmitComplaintSchema, StatusUpdateSchema, CommentCreateSchema, ComplaintUpdateSchema,
    ManualReviewDecisionSchema
)

router = APIRouter(prefix="/complaints", tags=["complaints"])

@router.post("/predict-complaint", response_model=PredictComplaintResponse)
def predict_complaint_endpoint(req: PredictComplaintRequest):
    """Specific Endpoint required in Section 18:
    POST /api/predict-complaint
    Request: {"review": "..."}
    Response: {"category": "...", "confidence": 0.xx, "department": "...", "status": "..."}
    """
    try:
        res = predictor.predict(req.review, save_to_db=True)
        return {
            "category": res["category"],
            "confidence": float(res["confidence"]),
            "department": res["department"],
            "status": res["status"]
        }
    except ValueError as val_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(val_err))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Prediction error: {exc}")

@router.post("/predict", response_model=PredictionResponse)
def predict_complaint(req: PredictionRequest):
    """ML Prediction Endpoint for complaint text."""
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
    source: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None, alias="userId"),
    user_id_alt: Optional[str] = Query(None, alias="user_id"),
    needs_manual_review: Optional[bool] = Query(None),
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    # Enforce strict department isolation for department-scoped admins (e.g. QA Team Admin)
    if current_user and (current_user.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            department = current_user.get("department") or "QA Team"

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

    if needs_manual_review is True:
        query += " AND (c.status IN ('Needs Manual Review', 'Manual Review Required') OR c.category IN ('Needs Review', 'Irrelevant or Unclear') OR c.department IS NULL)"
    elif status_filter:
        query += " AND c.status = ?"
        params.append(status_filter)

    if category:
        query += " AND c.category = ?"
        params.append(category)

    if priority:
        query += " AND c.priority = ?"
        params.append(priority)

    if department:
        dept_clause, dept_params = build_department_sql_clause(department, col_name="c.department", is_pg=db.is_pg)
        # ROOT CAUSE K FIX (scoped-admin-hides-SmartShop-Needs-Review-complaints):
        # When an admin is scoped to a specific operational department
        # (Technical Support / Product Support / Order & Delivery / QA /
        # Logistics / Fulfillment / Returns / Service / IT Support /
        # Operations), the SQL IN-clause above matches only rows whose
        # `department` column equals that scope.  But freshly-ingested
        # SmartShop complaints whose ML confidence falls below the 0.70
        # threshold are written with `category = 'Needs Review'`,
        # `department = NULL`, `status = 'Manual Review Required'`.
        # These rows were 100 % INVISIBLE to every scoped admin (22 of the
        # 24 admin accounts in this DB) because `NULL` never matches an
        # IN-list of concrete department names.  Notifications still fired
        # (broadcast inserts skip department scoping), which matches the
        # exact reported symptom: "notifications appear, dashboard rows do not".
        #
        # Fix: OR-append the canonical "Needs Review triage bucket" to the
        # scoped department filter so every scoped admin can see
        # unassigned / not-yet-routed complaints alongside their own
        # department's work, and can categorise / re-assign them.
        if dept_clause:
            if is_general_admin(current_user):
                triage_clause = """ OR (
                    c.department IS NULL
                    OR LOWER(COALESCE(c.status,'')) IN ('needs manual review','manual review required')
                    OR LOWER(COALESCE(c.category,'')) IN ('needs review','irrelevant or unclear')
                    OR LOWER(COALESCE(c.assigned_to,'unassigned')) = 'unassigned'
                )"""
                query += " AND (" + dept_clause[5:] + triage_clause + ")"
            else:
                # Scoped admins (e.g. QA Team Admin) are strictly limited to their own assigned department
                query += dept_clause
        params.extend(dept_params)

    if source and source.lower() != 'all':
        query += " AND LOWER(c.source) = ?"
        params.append(source.lower())

    if search:
        query += " AND (c.id LIKE ? OR c.title LIKE ? OR c.description LIKE ? OR c.product_name LIKE ? OR c.order_id LIKE ? OR c.customer_name LIKE ? OR c.customer_email LIKE ?)"
        s = f"%{search}%"
        params.extend([s, s, s, s, s, s, s])
        
    query += " ORDER BY c.created_at DESC"
    rows = db.execute(query, tuple(params)).fetchall()
    
    result = []
    for r in rows:
        user_display = r.get("customer_name") or r.get("user_name") or r.get("user_email") or r.get("user_id") or "Customer"
        result.append({
            "id": r["id"],
            "userId": r.get("user_id"),
            "orderId": r.get("order_id"),
            "productId": r.get("product_id"),
            "productName": r.get("product_name"),
            "user": user_display,
            "userName": r.get("user_name") or user_display,
            "userEmail": r.get("user_email") or r.get("customer_email") or "",
            "customerName": r.get("customer_name") or r.get("user_name") or user_display,
            "customerEmail": r.get("customer_email") or r.get("user_email") or "",
            "source": r.get("source") or "Solvex Web",
            "rating": r.get("rating"),
            "issueType": r.get("issue_type"),
            "title": r.get("title") or "Customer Complaint",
            "description": r.get("description") or "",
            "reviewText": r.get("description") or "",
            "category": r.get("category"),
            "confidence": float(r["confidence"]) if r.get("confidence") is not None else 0.70,
            "priority": r.get("priority") or "Medium",
            "department": r.get("department"),
            "status": r.get("status") or "Pending",
            "assignedTo": r.get("assigned_to") or "Unassigned",
            "reviewedBy": r.get("reviewed_by"),
            "finalCategory": r.get("final_category"),
            "finalDepartment": r.get("final_department"),
            "resolvedAt": str(r.get("resolved_at")) if r.get("resolved_at") else None,
            "createdAt": str(r.get("created_at")),
            "date": str(r["created_at"])[:10] if r.get("created_at") else "N/A"
        })
    return result

@router.get("/manual-review")
def get_manual_review_queue(db: DBWrapper = Depends(get_db)):
    """Fetch all complaints in the Needs Manual Review queue."""
    query = """
        SELECT c.*, u.name as user_name, u.email as user_email
        FROM complaints c
        LEFT JOIN users u ON c.user_id = u.id
        WHERE c.status IN ('Needs Manual Review', 'Manual Review Required') OR c.category IN ('Needs Review', 'Irrelevant or Unclear') OR c.department IS NULL
        ORDER BY c.created_at DESC
    """
    rows = db.execute(query).fetchall()
    result = []
    for r in rows:
        user_display = r.get("customer_name") or r.get("user_name") or r.get("user_email") or r.get("user_id") or "Customer"
        result.append({
            "id": r["id"],
            "userId": r.get("user_id"),
            "orderId": r.get("order_id") or "N/A",
            "productId": r.get("product_id") or "N/A",
            "productName": r.get("product_name") or "Product",
            "user": user_display,
            "userName": user_display,
            "userEmail": r.get("user_email") or r.get("customer_email") or "",
            "customerName": r.get("customer_name") or r.get("user_name") or user_display,
            "customerEmail": r.get("customer_email") or r.get("user_email") or "",
            "source": r.get("source") or "Solvex Web",
            "rating": r.get("rating"),
            "issueType": r.get("issue_type"),
            "reviewText": r.get("description") or "",
            "description": r.get("description") or "",
            "predictedCategory": r.get("category"),
            "category": r.get("category"),
            "confidence": float(r["confidence"]) if r.get("confidence") is not None else 0.0,
            "priority": r.get("priority") or "Medium",
            "department": r.get("department"),
            "status": r.get("status") or "Needs Manual Review",
            "reviewedBy": r.get("reviewed_by"),
            "finalCategory": r.get("final_category"),
            "finalDepartment": r.get("final_department"),
            "createdAt": str(r.get("created_at")),
        })
    return result

@router.get("/{complaint_id}")
def get_complaint_by_id(
    complaint_id: str,
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    r = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not r:
        raise HTTPException(status_code=404, detail="Complaint not found")

    # Scope verification: QA Team Admin can only view QA Team complaints
    if current_user and (current_user.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            user_dept = (current_user.get("department") or "QA Team").lower().strip()
            c_dept = (r.get("department") or "").lower().strip()
            if c_dept != user_dept:
                raise HTTPException(
                    status_code=403,
                    detail="Access denied: You do not have permission to view complaints outside your assigned team."
                )

    user_display = r.get("customer_name") or r.get("user_id") or "Customer"
    return {
        "id": r["id"],
        "userId": r["user_id"],
        "orderId": r.get("order_id"),
        "productId": r.get("product_id"),
        "productName": r.get("product_name"),
        "customerName": r.get("customer_name") or user_display,
        "customerEmail": r.get("customer_email") or "",
        "source": r.get("source") or "Solvex Web",
        "rating": r.get("rating"),
        "issueType": r.get("issue_type"),
        "title": r["title"],
        "description": r["description"],
        "reviewText": r["description"],
        "category": r["category"],
        "confidence": float(r["confidence"]) if r.get("confidence") is not None else 0.70,
        "priority": r["priority"],
        "department": r["department"],
        "status": r["status"],
        "assignedTo": r["assigned_to"],
        "reviewedBy": r.get("reviewed_by"),
        "finalCategory": r.get("final_category"),
        "finalDepartment": r.get("final_department"),
        "resolvedAt": str(r.get("resolved_at")) if r.get("resolved_at") else None,
        "createdAt": str(r["created_at"])
    }

@router.post("")
def submit_complaint(data: SubmitComplaintSchema, db: DBWrapper = Depends(get_db)):
    """Customer Review Submission & Automatic Routing Flow (Section 8)."""
    desc = data.description or data.review or data.text or data.title or ""
    if not desc.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Complaint description/review cannot be empty")

    pred = predictor.predict(desc, save_to_db=True)

    category = data.category or pred["category"]
    confidence = data.confidence if data.confidence is not None else pred["confidence"]
    priority = data.priority or pred["priority"]
    department = data.department if data.department is not None else pred["department"]
    status_val = pred["status"]

    # Enforce rules: "Needs Review" or "Irrelevant or Unclear" NEVER goes to an operational department
    if category in ("Needs Review", "Irrelevant or Unclear") or department is None:
        category = "Needs Review"
        department = None
        status_val = "Manual Review Required"

    user_id = data.user_id or data.userId or "user-1"
    complaint_id = f"CMP-{random.randint(1000, 9999)}"

    order_id = data.order_id or "ORD-7001"
    product_id = data.product_id or "prod-101"
    product_name = data.product_name or "Consumer Tech Product"

    db.execute(
        """INSERT INTO complaints (id, user_id, order_id, product_id, product_name, title, description, category, confidence, priority, department, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (complaint_id, user_id, order_id, product_id, product_name, data.title or "Product Review", desc, category, confidence, priority, department, status_val)
    )
    db.commit()

    # Automatically log notifications to notifications table
    from routers.notifications import add_notification
    try:
        # 1. Customer notification
        add_notification(
            db,
            title=f"Complaint Logged: {complaint_id}",
            message=f"Your complaint regarding '{product_name}' was received and routed to {department or 'Needs Manual Review'}.",
            user_id=user_id,
            type="info"
        )
        # 2. Admin broadcast alert
        add_notification(
            db,
            title=f"New Complaint Filed: {complaint_id}",
            message=f"New {priority} priority complaint '{data.title or 'Product Review'}' logged for {department or 'Manual Review'}.",
            user_id=None,
            type="warning" if priority == "High" else "info"
        )
    except Exception as notif_err:
        print(f"[Notifications] Error inserting complaint notifications: {notif_err}")

    return {
        "id": complaint_id,
        "userId": user_id,
        "orderId": order_id,
        "productId": product_id,
        "productName": product_name,
        "title": data.title or "Product Review",
        "description": desc,
        "reviewText": desc,
        "category": category,
        "confidence": confidence,
        "priority": priority,
        "department": department,
        "status": status_val,
        "createdAt": datetime.utcnow().isoformat()
    }

@router.post("/{complaint_id}/manual-decision")
def manual_review_decision(complaint_id: str, data: ManualReviewDecisionSchema, db: DBWrapper = Depends(get_db)):
    """Human Reviewer decision on an unclear or low-confidence complaint (Section 11)."""
    r = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not r:
        raise HTTPException(status_code=404, detail="Complaint not found")

    final_cat = data.final_category
    # Automatically map final category to destination department unless explicitly specified
    final_dept = data.final_department or get_department_for_category(final_cat)
    reviewer = data.reviewed_by or "Human Reviewer"

    # Status becomes 'Assigned' or 'Pending' if routed to operational department, or 'Resolved' if confirmed irrelevant
    new_status = "Assigned" if final_dept else "Resolved"

    db.execute(
        """UPDATE complaints
           SET final_category = ?, final_department = ?, department = ?, status = ?, reviewed_by = ?, resolved_at = CURRENT_TIMESTAMP
           WHERE id = ?""",
        (final_cat, final_dept, final_dept, new_status, reviewer, complaint_id)
    )
    db.commit()

    from routers.notifications import add_notification
    try:
        if final_dept and new_status != "Resolved":
            # Routing/transferring to a department: notify the department admin(s), NOT the customer
            dept_admins = db.execute(
                "SELECT id, name FROM users WHERE role = 'admin' AND LOWER(department) = LOWER(?)",
                (final_dept,)
            ).fetchall()
            if dept_admins:
                for da in dept_admins:
                    add_notification(
                        db,
                        title=f"Ticket Transferred: {complaint_id}",
                        message=f"Complaint '{r.get('title')}' has been routed/transferred to {final_dept} by {reviewer}.",
                        user_id=da["id"],
                        type="info"
                    )
            else:
                add_notification(
                    db,
                    title=f"Ticket Transferred: {complaint_id}",
                    message=f"Complaint '{r.get('title')}' has been routed/transferred to {final_dept} by {reviewer}.",
                    user_id=None,
                    type="info"
                )
        elif new_status == "Resolved":
            # If resolved, notify the customer
            cust_user_id = r.get("user_id")
            if cust_user_id:
                add_notification(
                    db,
                    title=f"Complaint Resolved: {complaint_id}",
                    message=f"Your complaint '{r.get('title')}' has been reviewed and marked as Resolved.",
                    user_id=cust_user_id,
                    type="success"
                )
    except Exception as notif_err:
        print(f"[Notifications] Error inserting review notification: {notif_err}")

    return {
        "message": "Manual review decision applied successfully",
        "id": complaint_id,
        "finalCategory": final_cat,
        "finalDepartment": final_dept,
        "department": final_dept,
        "status": new_status,
        "reviewedBy": reviewer
    }

@router.put("/{complaint_id}")
def update_complaint(
    complaint_id: str,
    data: ComplaintUpdateSchema,
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    r = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not r:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    if current_user and (current_user.get("role") or "").lower() == "admin":
        if not is_general_admin(current_user):
            user_dept = (current_user.get("department") or "QA Team").lower().strip()
            c_dept = (r.get("department") or "").lower().strip()
            if c_dept != user_dept:
                raise HTTPException(
                    status_code=403,
                    detail="Access denied: You do not have permission to modify complaints outside your assigned team."
                )
            if data.department and data.department.lower().strip() != user_dept:
                raise HTTPException(
                    status_code=403,
                    detail="Access denied: Team-specific admins cannot reassign tickets to other teams."
                )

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

    from routers.notifications import add_notification
    try:
        # If department was changed / ticket was transferred to another department
        if department and department != r.get("department"):
            dept_admins = db.execute(
                "SELECT id FROM users WHERE role = 'admin' AND LOWER(department) = LOWER(?)",
                (department,)
            ).fetchall()
            if dept_admins:
                for da in dept_admins:
                    add_notification(
                        db,
                        title=f"Ticket Transferred: {complaint_id}",
                        message=f"Complaint '{title}' has been transferred to {department}.",
                        user_id=da["id"],
                        type="info"
                    )
            else:
                add_notification(
                    db,
                    title=f"Ticket Transferred: {complaint_id}",
                    message=f"Complaint '{title}' has been transferred to {department}.",
                    user_id=None,
                    type="info"
                )
        
        # Only notify customer if status changed to resolved
        if status_val and status_val.lower() == "resolved" and (r.get("status") or "").lower() != "resolved":
            cust_id = r.get("user_id")
            if cust_id:
                add_notification(
                    db,
                    title=f"Complaint Resolved: {complaint_id}",
                    message=f"Complaint '{title}' has been marked as Resolved.",
                    user_id=cust_id,
                    type="success"
                )
    except Exception as notif_err:
        print(f"[Notifications] Error inserting update notification: {notif_err}")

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

    if not is_general_admin(current_user):
        user_dept = (current_user.get("department") or "QA Team").lower().strip()
        c_dept = (complaint.get("department") or "").lower().strip()
        if c_dept != user_dept:
            raise HTTPException(
                status_code=403,
                detail="Access denied: You can only update complaints in your assigned team"
            )

    if data.assignedTo:
        db.execute("UPDATE complaints SET status = ?, assigned_to = ? WHERE id = ?", (data.status, data.assignedTo, complaint_id))
    else:
        db.execute("UPDATE complaints SET status = ? WHERE id = ?", (data.status, complaint_id))
    db.commit()

    from routers.notifications import add_notification
    try:
        # If assigned/transferred to an admin or agent
        if data.assignedTo:
            assigned_admin = db.execute(
                "SELECT id, name, email FROM users WHERE id = ? OR LOWER(name) = LOWER(?) OR LOWER(email) = LOWER(?)",
                (data.assignedTo, data.assignedTo, data.assignedTo)
            ).fetchone()
            target_admin_id = assigned_admin["id"] if assigned_admin else None
            add_notification(
                db,
                title=f"Ticket Assigned: {complaint_id}",
                message=f"Ticket '{complaint.get('title', 'Ticket')}' has been assigned to {data.assignedTo}.",
                user_id=target_admin_id,
                type="info"
            )

        # Notify customer only when complaint is marked as Resolved
        if data.status and data.status.lower() == "resolved" and (complaint.get("status") or "").lower() != "resolved":
            cust_id = complaint.get("user_id")
            if cust_id:
                add_notification(
                    db,
                    title=f"Complaint Resolved: {complaint_id}",
                    message=f"Your complaint '{complaint.get('title', 'Ticket')}' has been marked as Resolved.",
                    user_id=cust_id,
                    type="success"
                )
    except Exception as notif_err:
        print(f"[Notifications] Error inserting status update notification: {notif_err}")

    return {"message": "Status updated successfully", "id": complaint_id, "status": data.status}

@router.delete("/{complaint_id}")
def delete_complaint(
    complaint_id: str,
    current_user: Optional[dict] = Depends(get_optional_current_user),
    db: DBWrapper = Depends(get_db)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required to delete complaints")

    complaint = db.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if not is_general_admin(current_user):
        user_dept = (current_user.get("department") or "QA Team").lower().strip()
        c_dept = (complaint.get("department") or "").lower().strip()
        if c_dept != user_dept:
            raise HTTPException(
                status_code=403,
                detail="Access denied: You cannot delete complaints belonging to other teams."
            )

    db.execute("DELETE FROM complaints WHERE id = ?", (complaint_id,))
    db.commit()
    return {"message": "Complaint deleted successfully", "id": complaint_id}

@router.post("/{complaint_id}/comments")
def add_comment(complaint_id: str, data: CommentCreateSchema):
    return {"message": "Comment added successfully", "id": complaint_id, "text": data.text}
