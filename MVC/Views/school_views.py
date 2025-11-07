from pydantic import BaseModel, validator
from typing import Optional
from datetime import datetime


class SchoolBase(BaseModel):
    school_name: str
    school_code: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None

    @validator('school_name')
    def school_name_must_be_valid(cls, v):
        if len(v.strip()) < 2:
            raise ValueError('School name must be at least 2 characters long')
        if len(v) > 100:
            raise ValueError('School name cannot be longer than 100 characters')
        return v.strip()

    @validator('school_code')
    def school_code_must_be_valid(cls, v):
        if len(v.strip()) < 2:
            raise ValueError('School code must be at least 2 characters long')
        if len(v) > 20:
            raise ValueError('School code cannot be longer than 20 characters')
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('School code can only contain letters, numbers, hyphens, and underscores')
        return v.strip().upper()


class SchoolCreate(SchoolBase):
    pass


class SchoolUpdate(BaseModel):
    school_name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None


class SchoolResponse(SchoolBase):
    school_id: int
    is_active: bool
    created_by: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SchoolListResponse(BaseModel):
    schools: list[SchoolResponse]
    total: int
    page: int
    size: int
    pages: int

