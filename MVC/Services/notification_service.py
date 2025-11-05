from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime

from MVC.Models.user_models import Notification, ApprovalRequest, ToxicText, User, Student


class NotificationService:
    def __init__(self, db: Session):
        self.db = db

    def create_notification(
        self,
        user_id: int,
        title: str,
        message: str,
        notification_type: str,
        related_id: Optional[int] = None
    ) -> Notification:
        """Create a new notification."""
        notification = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notification_type,
            related_id=related_id,
            is_read=False
        )
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def get_user_notifications(
        self,
        user_id: int,
        limit: int = 50,
        unread_only: bool = False
    ) -> List[Notification]:
        """Get notifications for a user."""
        query = self.db.query(Notification).filter(Notification.user_id == user_id)
        
        if unread_only:
            query = query.filter(Notification.is_read == False)
        
        return query.order_by(Notification.created_at.desc()).limit(limit).all()

    def get_unread_count(self, user_id: int) -> int:
        """Get count of unread notifications for a user."""
        return self.db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).count()

    def mark_as_read(self, notification_id: int, user_id: int) -> bool:
        """Mark a notification as read."""
        notification = self.db.query(Notification).filter(
            Notification.notification_id == notification_id,
            Notification.user_id == user_id
        ).first()
        
        if notification and not notification.is_read:
            notification.is_read = True
            notification.read_at = datetime.now()
            self.db.commit()
            return True
        return False

    def mark_all_as_read(self, user_id: int) -> int:
        """Mark all notifications as read for a user."""
        count = self.db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).update({
            'is_read': True,
            'read_at': datetime.now()
        })
        self.db.commit()
        return count

    def create_approval_notification(self, approval_request: ApprovalRequest):
        """Create notification when approval request is created or updated."""
        if approval_request.status == 'pending':
            # Notify admin about new approval request
            from MVC.Models.user_models import Role
            admin_role = self.db.query(Role).filter(Role.role_name == 'Admin').first()
            if admin_role:
                admin_users = self.db.query(User).filter(User.role_id == admin_role.role_id).all()
            else:
                admin_users = []
            
            for admin in admin_users:
                self.create_notification(
                    user_id=admin.user_id,
                    title="New Approval Request",
                    message=f"User {approval_request.requester.username if approval_request.requester else 'Unknown'} requested {approval_request.requested_action}",
                    notification_type='approval',
                    related_id=approval_request.request_id
                )
        elif approval_request.status in ['approved', 'rejected']:
            # Notify the requester about the decision
            self.create_notification(
                user_id=approval_request.requested_by,
                title=f"Approval Request {approval_request.status.title()}",
                message=f"Your {approval_request.requested_action} request has been {approval_request.status}",
                notification_type='approval',
                related_id=approval_request.request_id
            )

    def create_toxic_text_notification(self, toxic_text: ToxicText):
        """Create notification when toxic text is detected."""
        from MVC.Models.user_models import Student
        
        # Get student info
        student_info = self.db.query(Student).filter(Student.student_id == toxic_text.student_id).first()
        student_name = toxic_text.student.username if toxic_text.student else 'Unknown'
        
        # Notify teacher
        if student_info and student_info.teacher_id:
            self.create_notification(
                user_id=student_info.teacher_id,
                title="Toxic Text Detected",
                message=f"Toxic text detected for student {student_name}",
                notification_type='toxic_text',
                related_id=toxic_text.toxic_id
            )
        
        # Notify parent
        if student_info and student_info.parent_id:
            self.create_notification(
                user_id=student_info.parent_id,
                title="Toxic Text Alert",
                message=f"Toxic text detected for your child {student_name}",
                notification_type='toxic_text',
                related_id=toxic_text.toxic_id
            )

