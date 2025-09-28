from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime


# Audit Log schemas
class AuditLogResponse(BaseModel):
    log_id: int
    user_id: Optional[int] = None
    action: str
    target_user: Optional[int] = None
    timestamp: datetime
    details: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True
