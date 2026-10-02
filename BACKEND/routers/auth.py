import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, Header
from models.database import get_db, DBWrapper
from schemas.auth import (
    RegisterSchema, LoginSchema, ForgotPasswordSchema,
    VerifyOtpSchema, ResetPasswordSchema, AuthTokenResponse, UserResponse
)

router = APIRouter(prefix="/auth", tags=["auth"])

_reset_codes = {}
_RESET_CODE_TTL = timedelta(minutes=10)

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def user_row_to_dict(row: dict) -> dict:
    if not row:
        return {}
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"],
        "status": row.get("status", "active"),
        "phone": row.get("phone") or "",
        "department": row.get("department") or None,
        "twoFactorEnabled": bool(row.get("two_factor_enabled")),
        "notificationPrefs": row.get("notification_prefs"),
        "appSettings": row.get("app_settings"),
    }

def get_current_user_from_token(authorization: Optional[str] = Header(None), db: DBWrapper = Depends(get_db)):
    if not authorization or not authorization.strip():
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.replace("Bearer ", "").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    user_id = None
    if token.startswith("token_"):
        core = token[6:]
        last_underscore = core.rfind("_")
        if last_underscore != -1:
            user_id = core[:last_underscore]
        else:
            user_id = core
    else:
        user_id = token

    if user_id:
        row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if row:
            return row

    raise HTTPException(status_code=401, detail="Invalid authentication token")

def get_optional_current_user(authorization: Optional[str] = Header(None), db: DBWrapper = Depends(get_db)) -> Optional[dict]:
    if not authorization or not authorization.strip():
        return None
    try:
        return get_current_user_from_token(authorization=authorization, db=db)
    except Exception:
        return None

@router.post("/register", response_model=AuthTokenResponse)
def register(data: RegisterSchema, db: DBWrapper = Depends(get_db)):
    row = db.execute("SELECT * FROM users WHERE email = ?", (data.email.lower().strip(),)).fetchone()
    if row:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    user_id = str(uuid.uuid4())
    pwd_hash = hash_password(data.password)
    dept = data.department.strip() if getattr(data, "department", None) else None
    
    db.execute(
        "INSERT INTO users (id, name, email, password_hash, role, department) VALUES (?, ?, ?, ?, ?, ?)",
        (user_id, data.name.strip(), data.email.lower().strip(), pwd_hash, "user", dept)
    )
    db.commit()

    user_row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    token = f"token_{user_id}_{uuid.uuid4().hex[:8]}"
    return {
        "token": token,
        "user": user_row_to_dict(user_row)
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
        "user": user_row_to_dict(row)
    }

@router.get("/me")
def get_current_user(user: dict = Depends(get_current_user_from_token)):
    return {
        "user": user_row_to_dict(user)
    }

@router.post("/logout")
def logout():
    return {"message": "Logged out successfully"}

@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordSchema, db: DBWrapper = Depends(get_db)):
    email = data.email.lower().strip()
    user = db.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this email address")

    code = f"{secrets.randbelow(1_000_000):06d}"
    _reset_codes[email] = {
        "code": code,
        "expires_at": datetime.now(timezone.utc) + _RESET_CODE_TTL,
    }
    # The application currently has no mail provider, so expose the code for local development.
    return {"message": "OTP has been sent to your email address", "devCode": code}

@router.post("/verify-otp")
def verify_otp(data: VerifyOtpSchema):
    email = data.email.lower().strip()
    reset_request = _reset_codes.get(email)
    if (
        not reset_request
        or reset_request["code"] != data.code
        or reset_request["expires_at"] < datetime.now(timezone.utc)
    ):
        raise HTTPException(status_code=400, detail="Invalid or expired verification code")
    return {"message": "OTP verified successfully"}

@router.post("/reset-password")
def reset_password(data: ResetPasswordSchema, db: DBWrapper = Depends(get_db)):
    email = data.email.lower().strip()
    reset_request = _reset_codes.get(email)
    if (
        not reset_request
        or reset_request["code"] != data.code
        or reset_request["expires_at"] < datetime.now(timezone.utc)
    ):
        raise HTTPException(status_code=400, detail="Invalid or expired verification code")

    result = db.execute(
        "UPDATE users SET password_hash = ? WHERE email = ?",
        (hash_password(data.password), email),
    )
    if result._cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="No account found with this email address")

    db.commit()
    del _reset_codes[email]
    return {"message": "Password reset successfully"}
