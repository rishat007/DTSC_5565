from pydantic import BaseModel, validator
from typing import Optional, Dict, Any
from datetime import datetime


# Approval Request schemas
class ApprovalRequestBase(BaseModel):
    user_id: int
    requested_action: str  # 'create', 'edit', 'delete'
    details: Optional[Dict[str, Any]] = None

    @validator('requested_action')
    def action_must_be_valid(cls, v):
        if v not in ['create', 'edit', 'delete']:
            raise ValueError('Requested action must be create, edit, or delete')
        return v


class ApprovalRequestCreate(ApprovalRequestBase):
    pass


# Simple user info for approval relationships
class ApprovalUserInfo(BaseModel):
    user_id: int
    username: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_approved: bool
    
    class Config:
        from_attributes = True


class ApprovalRequestResponse(ApprovalRequestBase):
    request_id: int
    status: str
    requested_by: int
    reviewed_by: Optional[int] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None
    # Relationship fields
    requester: Optional[ApprovalUserInfo] = None
    reviewer: Optional[ApprovalUserInfo] = None
    user: Optional[ApprovalUserInfo] = None  # target_user
    target_user: Optional[ApprovalUserInfo] = None  # alias for user

    class Config:
        from_attributes = True


class ApprovalRequestUpdate(BaseModel):
    status: str  # 'approved', 'rejected'

    @validator('status')
    def status_must_be_valid(cls, v):
        if v not in ['approved', 'rejected']:
            raise ValueError('Status must be approved or rejected')
        return v
