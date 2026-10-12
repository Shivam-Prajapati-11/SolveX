from pydantic import BaseModel, EmailStr
from typing import Optional

class RegisterSchema(BaseModel):
    name: str
    email: str
    password: str
    department: Optional[str] = None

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
    adminType: Optional[str] = None
    admin_type: Optional[str] = None
    isGeneralAdmin: Optional[bool] = None
    isQaAdmin: Optional[bool] = None
    status: Optional[str] = "active"
    phone: Optional[str] = None
    department: Optional[str] = None
    twoFactorEnabled: Optional[bool] = None
    notificationPrefs: Optional[str] = None
    appSettings: Optional[str] = None

class AuthTokenResponse(BaseModel):
    token: str
    user: UserResponse

class SocialLoginSchema(BaseModel):
    provider: str
    email: str
    name: Optional[str] = None
    avatar: Optional[str] = None
    social_id: Optional[str] = None

class OAuthCallbackSchema(BaseModel):
    code: str
    redirect_uri: Optional[str] = None

class OAuthConfigSchema(BaseModel):
    provider: str
    clientId: str
    clientSecret: Optional[str] = ""

class GoogleIdTokenSchema(BaseModel):
    credential: str
