from fastapi import APIRouter

router = APIRouter(prefix="/notifications", tags=["notifications"])

@router.get("")
def get_notifications():
    return [
        {"id": "n1", "title": "New Complaint Submitted", "message": "CMP-1024 assigned to QA", "isRead": False, "createdAt": "2026-09-20T10:00:00Z"},
        {"id": "n2", "title": "Status Updated", "message": "CMP-1011 status changed to Resolved", "isRead": True, "createdAt": "2026-09-19T14:30:00Z"}
    ]

@router.put("/{notification_id}/read")
def mark_read(notification_id: str):
    return {"message": "Notification marked as read", "id": notification_id}

@router.put("/read-all")
def mark_all_read():
    return {"message": "All notifications marked as read"}

@router.delete("/{notification_id}")
def delete_notification(notification_id: str):
    return {"message": "Notification deleted", "id": notification_id}
