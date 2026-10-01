from pydantic import BaseModel, EmailStr
from typing import Optional

class RegisterSchema(BaseModel):
    name: str
    email: str
    password: str
    department: Optional[str] = "QA Team"

class LoginSchema(BaseModel):
    email: str
    password: str

class ForgotPasswordSchema(BaseModel):
    email: str

class VerifyOtpSchema(BaseModel):
    email: str
    code: str

class ResetPasswordSchema(BaseModel):
    email: str
    code: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    phone: Optional[str] = None
    department: Optional[str] = None
    twoFactorEnabled: Optional[bool] = None
    notificationPrefs: Optional[str] = None
    appSettings: Optional[str] = None

class AuthTokenResponse(BaseModel):
    token: str
    user: UserResponse
