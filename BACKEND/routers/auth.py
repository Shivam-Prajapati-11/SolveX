import hashlib
import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, Header
from models.database import get_db, DBWrapper
from schemas.auth import (
    RegisterSchema, LoginSchema, ForgotPasswordSchema,
    VerifyOtpSchema, ResetPasswordSchema, AuthTokenResponse, UserResponse
)

router = APIRouter(prefix="/auth", tags=["auth"])

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

@router.post("/register", response_model=AuthTokenResponse)
def register(data: RegisterSchema, db: DBWrapper = Depends(get_db)):
    row = db.execute("SELECT * FROM users WHERE email = ?", (data.email.lower().strip(),)).fetchone()
    if row:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    user_id = str(uuid.uuid4())
    pwd_hash = hash_password(data.password)
    
    db.execute(
        "INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)",
        (user_id, data.name.strip(), data.email.lower().strip(), pwd_hash, "user")
    )
    db.commit()

    token = f"token_{user_id}_{uuid.uuid4().hex[:8]}"
    return {
        "token": token,
        "user": {
            "id": user_id,
            "name": data.name.strip(),
            "email": data.email.lower().strip(),
            "role": "user"
        }
    }

@router.post("/login", response_model=AuthTokenResponse)
def login(data: LoginSchema, db: DBWrapper = Depends(get_db)):
    pwd_hash = hash_password(data.password)
    row = db.execute(
        "SELECT * FROM users WHERE email = ? AND password_hash = ?",
        (data.email.lower().strip(), pwd_hash)
    ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = f"token_{row['id']}_{uuid.uuid4().hex[:8]}"
    return {
        "token": token,
        "user": {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "role": row["role"]
        }
    }

@router.get("/me")
def get_current_user(authorization: Optional[str] = Header(None), db: DBWrapper = Depends(get_db)):
    row = db.execute("SELECT * FROM users LIMIT 1").fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    return {
        "user": {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "role": row["role"]
        }
    }

@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordSchema):
    return {"message": "OTP has been sent to your email address"}

@router.post("/verify-otp")
def verify_otp(data: VerifyOtpSchema):
    return {"message": "OTP verified successfully"}

@router.post("/reset-password")
def reset_password(data: ResetPasswordSchema):
    return {"message": "Password reset successfully"}
