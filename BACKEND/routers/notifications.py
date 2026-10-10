import uuid
from typing import Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, Query
from models.database import get_db, DBWrapper

router = APIRouter(prefix="/notifications", tags=["notifications"])

class NotificationCreate(BaseModel):
    title: str
    message: str
    type: Optional[str] = "info" # info, success, warning, system
    user_id: Optional[str] = None # None means broadcast to all users

class BroadcastNotification(BaseModel):
    title: str
    message: str
    type: Optional[str] = "info"

def add_notification(db: DBWrapper, title: str, message: str, user_id: Optional[str] = None, type: str = "info") -> str:
    """Helper function to insert a notification directly from backend workflows."""
    notif_id = f"notif-{uuid.uuid4().hex[:8]}"
    db.execute(
        """INSERT INTO notifications (id, user_id, title, message, type, is_read)
           VALUES (?, ?, ?, ?, ?, 0)""",
        (notif_id, user_id, title.strip(), message.strip(), type or "info")
    )
    db.commit()
    return notif_id

@router.get("")
def get_notifications(
    user_id: Optional[str] = Query(None, alias="userId"),
    limit: Optional[int] = Query(100),
    db: DBWrapper = Depends(get_db)
):
    """Retrieve notifications with user details (or global broadcasts where user_id IS NULL)."""
    base_sql = """
        SELECT n.id, n.user_id, n.title, n.message, n.type, n.is_read, n.created_at,
               u.name as user_name, u.email as user_email
        FROM notifications n
        LEFT JOIN users u ON n.user_id = u.id
    """
    if user_id:
        rows = db.execute(
            f"""{base_sql}
               WHERE n.user_id = ? OR n.user_id IS NULL OR n.user_id = ''
               ORDER BY n.created_at DESC LIMIT ?""",
            (user_id, limit or 100)
        ).fetchall()
    else:
        rows = db.execute(
            f"""{base_sql}
               ORDER BY n.created_at DESC LIMIT ?""",
            (limit or 100,)
        ).fetchall()

    return [
        {
            "id": r["id"],
            "userId": r["user_id"],
            "userName": r.get("user_name") or ("All Users (Broadcast)" if not r["user_id"] else "Customer"),
            "userEmail": r.get("user_email") or "",
            "title": r["title"],
            "message": r["message"],
            "type": r.get("type") or "info",
            "isRead": bool(r["is_read"]),
            "read": bool(r["is_read"]),
            "createdAt": str(r["created_at"]),
            "time": str(r["created_at"])
        }
        for r in rows
    ]

@router.post("/broadcast")
def broadcast_notification(data: BroadcastNotification, db: DBWrapper = Depends(get_db)):
    """Broadcast a system notification to all users across the platform."""
    if not data.title.strip() or not data.message.strip():
        raise HTTPException(status_code=400, detail="Title and message are required.")
    
    notif_id = add_notification(db, title=data.title, message=data.message, user_id=None, type=data.type or "info")
    
    return {
        "success": True,
        "message": "Notification broadcasted successfully to all users.",
        "notification": {
            "id": notif_id,
            "title": data.title,
            "message": data.message,
            "type": data.type,
            "broadcast": True
        }
    }

@router.post("")
def create_notification(data: NotificationCreate, db: DBWrapper = Depends(get_db)):
    notif_id = add_notification(db, title=data.title, message=data.message, user_id=data.user_id, type=data.type or "info")
    return {
        "id": notif_id,
        "userId": data.user_id,
        "title": data.title,
        "message": data.message,
        "type": data.type
    }

@router.put("/read-all")
def mark_all_read(user_id: Optional[str] = Query(None, alias="userId"), db: DBWrapper = Depends(get_db)):
    if user_id:
        db.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ? OR user_id IS NULL", (user_id,))
    else:
        db.execute("UPDATE notifications SET is_read = 1")
    db.commit()
    return {"message": "All notifications marked as read"}

@router.put("/{notification_id}/read")
def mark_read(notification_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notification_id,))
    db.commit()
    return {"message": "Notification marked as read", "id": notification_id}

@router.delete("/{notification_id}")
def delete_notification(notification_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("DELETE FROM notifications WHERE id = ?", (notification_id,))
    db.commit()
    return {"message": "Notification deleted", "id": notification_id}


