import json
from typing import Optional, Any, Union
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from models.database import get_db, DBWrapper
from routers.auth import get_current_user_from_token, user_row_to_dict, hash_password

router = APIRouter(prefix="/users", tags=["users"])

class UserStatusSchema(BaseModel):
    status: str

class ProfileUpdateSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    twoFactorEnabled: Optional[bool] = None
    two_factor_enabled: Optional[bool] = None
    notificationPrefs: Optional[Any] = None
    notification_prefs: Optional[Any] = None
    appSettings: Optional[Any] = None
    app_settings: Optional[Any] = None

class PasswordChangeSchema(BaseModel):
    currentPassword: str
    newPassword: str

@router.get("")
def get_users(db: DBWrapper = Depends(get_db)):
    rows = db.execute("SELECT id, name, email, role, status, phone, department, created_at FROM users").fetchall()
    return [{
        "id": r["id"],
        "name": r["name"],
        "email": r["email"],
        "role": r["role"],
        "status": r["status"],
        "phone": r.get("phone") or "",
        "department": r.get("department") or "IT",
        "createdAt": str(r["created_at"])
    } for r in rows]

@router.put("/profile")
def update_profile(
    data: ProfileUpdateSchema,
    current_user: dict = Depends(get_current_user_from_token),
    db: DBWrapper = Depends(get_db)
):
    user_id = current_user["id"]
    updates = {}
    
    if data.name is not None:
        updates["name"] = data.name.strip()
    if data.email is not None:
        updates["email"] = data.email.lower().strip()
    if data.phone is not None:
        updates["phone"] = data.phone.strip()
    if data.department is not None:
        updates["department"] = data.department.strip()
    if data.twoFactorEnabled is not None or data.two_factor_enabled is not None:
        val = data.twoFactorEnabled if data.twoFactorEnabled is not None else data.two_factor_enabled
        updates["two_factor_enabled"] = 1 if val else 0
    if data.notificationPrefs is not None or data.notification_prefs is not None:
        prefs = data.notificationPrefs if data.notificationPrefs is not None else data.notification_prefs
        updates["notification_prefs"] = json.dumps(prefs) if isinstance(prefs, (dict, list)) else str(prefs)
    if data.appSettings is not None or data.app_settings is not None:
        settings = data.appSettings if data.appSettings is not None else data.app_settings
        updates["app_settings"] = json.dumps(settings) if isinstance(settings, (dict, list)) else str(settings)

    if updates:
        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        values = list(updates.values()) + [user_id]
        db.execute(f"UPDATE users SET {set_clause} WHERE id = ?", tuple(values))
        db.commit()

    updated_row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return {
        "message": "Profile updated successfully",
        "user": user_row_to_dict(updated_row)
    }

@router.put("/profile/password")
def change_password(
    data: PasswordChangeSchema,
    current_user: dict = Depends(get_current_user_from_token),
    db: DBWrapper = Depends(get_db)
):
    user_id = current_user["id"]
    curr_hash = hash_password(data.currentPassword)
    if current_user.get("password_hash") != curr_hash:
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    new_hash = hash_password(data.newPassword)
    db.execute("UPDATE users SET password_hash = ? WHERE id = ?", (new_hash, user_id))
    db.commit()
    return {"message": "Password updated successfully"}

@router.put("/{user_id}/status")
def update_user_status(user_id: str, data: UserStatusSchema, db: DBWrapper = Depends(get_db)):
    db.execute("UPDATE users SET status = ? WHERE id = ?", (data.status, user_id))
    db.commit()
    return {"id": user_id, "status": data.status}

@router.delete("/{user_id}")
def delete_user(user_id: str, db: DBWrapper = Depends(get_db)):
    db.execute("DELETE FROM users WHERE id = ?", (user_id,))
    db.commit()
    return {"message": "User deleted", "id": user_id}
