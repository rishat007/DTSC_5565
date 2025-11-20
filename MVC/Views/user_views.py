from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime
from typing import Literal

# For EmailStr, we'll use a simple string with email validation
try:
    from pydantic import EmailStr
except ImportError:
    # Fallback for older pydantic versions
    EmailStr = str


# Base user schema
class UserBase(BaseModel):
    email: EmailStr
    username: str
    role_id: int

    @validator('username')
    def username_must_be_valid(cls, v):
        if len(v) < 3:
            raise ValueError('Username must be at least 3 characters long')
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('Username can only contain letters, numbers, hyphens, and underscores')
        return v


# Schema for creating a user
class UserCreate(UserBase):
    password: str
    school_id: Optional[int] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None

    @validator('password')
    def password_must_be_strong(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if len(v) > 72:
            raise ValueError('Password cannot be longer than 72 characters')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


# Schema for updating a user
class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    role_id: Optional[int] = None
    profile_picture: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None

    @validator('username')
    def username_must_be_valid(cls, v):
        if v is not None:
            if len(v) < 3:
                raise ValueError('Username must be at least 3 characters long')
            if not v.replace('_', '').replace('-', '').isalnum():
                raise ValueError('Username can only contain letters, numbers, hyphens, and underscores')
        return v


# Schema for user response (what gets returned to client)
class UserResponse(UserBase):
    user_id: int
    is_approved: bool
    created_by: Optional[int] = None
    profile_picture: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    role: Optional[dict] = None  # Will be populated with role data

    class Config:
        from_attributes = True


# Schema for user list response
class UserListResponse(BaseModel):
    users: List[UserResponse]
    total: int
    page: int
    size: int
    pages: int


# Schema for login
class UserLogin(BaseModel):
    email: EmailStr
    password: str


# Schema for password change
class PasswordChange(BaseModel):
    current_password: str
    new_password: str

    @validator('new_password')
    def password_must_be_strong(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if len(v) > 72:
            raise ValueError('Password cannot be longer than 72 characters')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v


# Schema for token response
class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


# Schema for message response
class MessageResponse(BaseModel):
    message: str
    success: bool = True


class RegistrationRequest(BaseModel):
    email: EmailStr
    username: str
    password: str
    role: Literal["Admin", "Teacher"]
    school_name: Optional[str] = None
    school_code: Optional[str] = None
    school_address: Optional[str] = None
    school_phone: Optional[str] = None
    school_email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None

    @validator('username')
    def validate_username(cls, v):
        if len(v.strip()) < 3:
            raise ValueError('Username must be at least 3 characters long')
        return v.strip()

    @validator('school_code')
    def normalize_school_code(cls, v):
        if v:
            return v.strip().upper()
        return v
