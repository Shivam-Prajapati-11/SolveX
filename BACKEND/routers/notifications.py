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

@router.get("")
def get_notifications(
    user_id: Optional[str] = Query(None, alias="userId"),
    db: DBWrapper = Depends(get_db)
):
    """Retrieve notifications for a specific user (or global broadcasts where user_id IS NULL)."""
    if user_id:
        rows = db.execute(
            """SELECT id, user_id, title, message, type, is_read, created_at 
               FROM notifications 
               WHERE user_id = ? OR user_id IS NULL OR user_id = ''
               ORDER BY created_at DESC LIMIT 50""",
            (user_id,)
        ).fetchall()
    else:
        rows = db.execute(
            """SELECT id, user_id, title, message, type, is_read, created_at 
               FROM notifications 
               ORDER BY created_at DESC LIMIT 50"""
        ).fetchall()

    return [
        {
            "id": r["id"],
            "userId": r["user_id"],
            "title": r["title"],
            "message": r["message"],
            "type": r["type"] or "info",
            "isRead": bool(r["is_read"]),
            "read": bool(r["is_read"]),
            "createdAt": r["created_at"],
            "time": r["created_at"]
        }
        for r in rows
    ]

@router.post("/broadcast")
def broadcast_notification(data: BroadcastNotification, db: DBWrapper = Depends(get_db)):
    """Broadcast a system notification to all users across the platform."""
    if not data.title.strip() or not data.message.strip():
        raise HTTPException(status_code=400, detail="Title and message are required.")
    
    notif_id = f"notif-{uuid.uuid4().hex[:8]}"
    db.execute(
        """INSERT INTO notifications (id, user_id, title, message, type, is_read)
           VALUES (?, NULL, ?, ?, ?, 0)""",
        (notif_id, data.title.strip(), data.message.strip(), data.type or "info")
    )
    db.commit()
    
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
    notif_id = f"notif-{uuid.uuid4().hex[:8]}"
    db.execute(
        """INSERT INTO notifications (id, user_id, title, message, type, is_read)
           VALUES (?, ?, ?, ?, ?, 0)""",
        (notif_id, data.user_id, data.title.strip(), data.message.strip(), data.type or "info")
    )
    db.commit()
    return {
        "id": notif_id,
        "userId": data.user_id,
        "title": data.title,
        "message": data.message,
        "type": data.type
    }

@router.put("/{notification_id}/read")
def mark_read(notification_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notification_id,))
    db.commit()
    return {"message": "Notification marked as read", "id": notification_id}

@router.put("/read-all")
def mark_all_read(db: DBWrapper = Depends(get_db)):
    db.execute("UPDATE notifications SET is_read = 1")
    db.commit()
    return {"message": "All notifications marked as read"}

@router.delete("/{notification_id}")
def delete_notification(notification_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("DELETE FROM notifications WHERE id = ?", (notification_id,))
    db.commit()
    return {"message": "Notification deleted", "id": notification_id}

