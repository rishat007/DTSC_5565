from pydantic import BaseModel
from typing import Dict, List
from .audit_views import AuditLogResponse


# Statistics schemas
class UserStatisticsResponse(BaseModel):
    total_users: int
    approved_users: int
    pending_approvals: int
    role_distribution: Dict[str, int]
    recent_activity: List[AuditLogResponse]
