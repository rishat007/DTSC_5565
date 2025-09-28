from sqlalchemy.orm import Session
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from MVC.Models.user_models import AuditLog, User


class AuditService:
    """Service class for audit logging business logic"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def log_action(
        self,
        user_id: Optional[int],
        action: str,
        target_user: Optional[int] = None,
        details: Optional[Dict[str, Any]] = None
    ) -> AuditLog:
        """Log an action to the audit trail."""
        audit_log = AuditLog(
            user_id=user_id,
            action=action,
            target_user=target_user,
            details=details
        )
        
        self.db.add(audit_log)
        self.db.commit()
        self.db.refresh(audit_log)
        return audit_log
    
    def get_audit_logs(
        self,
        user_id: Optional[int] = None,
        target_user: Optional[int] = None,
        action: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[AuditLog]:
        """Get audit logs with optional filtering."""
        query = self.db.query(AuditLog)
        
        if user_id is not None:
            query = query.filter(AuditLog.user_id == user_id)
        
        if target_user is not None:
            query = query.filter(AuditLog.target_user == target_user)
        
        if action is not None:
            query = query.filter(AuditLog.action == action)
        
        return query.order_by(AuditLog.timestamp.desc()).offset(offset).limit(limit).all()
    
    def get_user_activity_summary(self, user_id: int, days: int = 30) -> Dict[str, Any]:
        """Get activity summary for a user."""
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        # Get recent activity
        recent_logs = self.db.query(AuditLog).filter(
            AuditLog.user_id == user_id,
            AuditLog.timestamp >= cutoff_date
        ).order_by(AuditLog.timestamp.desc()).limit(50).all()
        
        # Count actions by type
        action_counts = {}
        for log in recent_logs:
            action_counts[log.action] = action_counts.get(log.action, 0) + 1
        
        return {
            "total_actions": len(recent_logs),
            "action_breakdown": action_counts,
            "recent_activity": recent_logs
        }
    
    def get_system_activity_summary(self, days: int = 7) -> Dict[str, Any]:
        """Get system-wide activity summary."""
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        # Get recent system activity
        recent_logs = self.db.query(AuditLog).filter(
            AuditLog.timestamp >= cutoff_date
        ).order_by(AuditLog.timestamp.desc()).limit(100).all()
        
        # Count actions by type
        action_counts = {}
        user_activity = {}
        
        for log in recent_logs:
            action_counts[log.action] = action_counts.get(log.action, 0) + 1
            
            if log.user_id:
                user_activity[log.user_id] = user_activity.get(log.user_id, 0) + 1
        
        return {
            "total_actions": len(recent_logs),
            "action_breakdown": action_counts,
            "most_active_users": sorted(user_activity.items(), key=lambda x: x[1], reverse=True)[:10],
            "recent_activity": recent_logs
        }
