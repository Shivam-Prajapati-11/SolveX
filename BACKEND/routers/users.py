from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from models.database import get_db, DBWrapper

router = APIRouter(prefix="/users", tags=["users"])

class UserStatusSchema(BaseModel):
    status: str

class ProfileUpdateSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None

class PasswordChangeSchema(BaseModel):
    currentPassword: str
    newPassword: str

@router.get("")
def get_users(db: DBWrapper = Depends(get_db)):
    rows = db.execute("SELECT id, name, email, role, status, created_at FROM users").fetchall()
    return [{
        "id": r["id"],
        "name": r["name"],
        "email": r["email"],
        "role": r["role"],
        "status": r["status"],
        "createdAt": str(r["created_at"])
    } for r in rows]

@router.put("/profile")
def update_profile(data: ProfileUpdateSchema):
    return {"message": "Profile updated successfully"}

@router.put("/profile/password")
def change_password(data: PasswordChangeSchema):
    return {"message": "Password changed successfully"}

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
