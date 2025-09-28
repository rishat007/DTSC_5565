"""
Views package for SafeText Guardian API
Contains all response schemas and view models
"""

from .user_views import (
    UserBase, UserCreate, UserUpdate, UserResponse, UserListResponse,
    UserLogin, PasswordChange, TokenResponse, MessageResponse
)
from .role_views import RoleResponse
from .approval_views import (
    ApprovalRequestBase, ApprovalRequestCreate, ApprovalRequestResponse,
    ApprovalRequestUpdate
)
from .student_views import StudentBase, StudentCreate, StudentResponse
from .audit_views import AuditLogResponse
from .statistics_views import UserStatisticsResponse

__all__ = [
    # User views
    "UserBase", "UserCreate", "UserUpdate", "UserResponse", "UserListResponse",
    "UserLogin", "PasswordChange", "TokenResponse", "MessageResponse",
    
    # Role views
    "RoleResponse",
    
    # Approval views
    "ApprovalRequestBase", "ApprovalRequestCreate", "ApprovalRequestResponse",
    "ApprovalRequestUpdate",
    
    # Student views
    "StudentBase", "StudentCreate", "StudentResponse",
    
    # Audit views
    "AuditLogResponse",
    
    # Statistics views
    "UserStatisticsResponse"
]
