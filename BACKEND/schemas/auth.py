from pydantic import BaseModel, EmailStr
from typing import Optional

class RegisterSchema(BaseModel):
    name: str
    email: str
    password: str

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

class AuthTokenResponse(BaseModel):
    token: str
    user: UserResponse
