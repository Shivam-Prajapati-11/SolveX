from fastapi import APIRouter

router = APIRouter(prefix="/settings", tags=["settings"])

@router.get("")
def get_settings():
    return {
        "autoAssignment": True,
        "emailNotifications": True,
        "confidenceThreshold": 0.75,
        "theme": "system"
    }

@router.put("")
def update_settings(updates: dict):
    return {"message": "Settings updated successfully", "settings": updates}
