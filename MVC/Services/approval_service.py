from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from MVC.Models.user_models import ApprovalRequest, User
from MVC.Views.approval_views import ApprovalRequestCreate
from MVC.Services.audit_service import AuditService


class ApprovalService:
    """Service class for approval-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
        self.audit_service = AuditService(db)

    def get_request(self, request_id: int, include_relationships: bool = False) -> Optional[ApprovalRequest]:
        """Fetch a single approval request, optionally eager-loading relationships."""
        from sqlalchemy.orm import joinedload
        query = self.db.query(ApprovalRequest)
        if include_relationships:
            query = query.options(
                joinedload(ApprovalRequest.requester),
                joinedload(ApprovalRequest.reviewer),
                joinedload(ApprovalRequest.user),
            )
        return query.filter(ApprovalRequest.request_id == request_id).first()
    
    def create_approval_request(
        self,
        user_id: int,
        requested_action: str,
        requested_by: int,
        details: Optional[Dict[str, Any]] = None
    ) -> ApprovalRequest:
        """Create an approval request."""
        approval_request = ApprovalRequest(
            user_id=user_id,
            requested_action=requested_action,
            details=details,
            requested_by=requested_by
        )
        
        self.db.add(approval_request)
        self.db.commit()
        self.db.refresh(approval_request)
        
        # Log the action
        self.audit_service.log_action(
            user_id=requested_by,
            action="approval_requested",
            target_user=user_id,
            details={"action": requested_action, "request_id": approval_request.request_id}
        )
        
        # Create notification for admins
        try:
            from MVC.Services.notification_service import NotificationService
            notification_service = NotificationService(self.db)
            notification_service.create_approval_notification(approval_request)
        except Exception as e:
            print(f"Warning: Failed to create notification: {e}")
        
        return approval_request
    
    def approve_request(self, request_id: int, reviewed_by: int) -> bool:
        """Approve an approval request."""
        print(f"DEBUG: Looking for approval request {request_id}")
        request = self.db.query(ApprovalRequest).filter(ApprovalRequest.request_id == request_id).first()
        if not request:
            print(f"DEBUG: Approval request {request_id} not found")
            return False
        if request.status != "pending":
            print(f"DEBUG: Approval request {request_id} status is {request.status}, not pending")
            return False
        print(f"DEBUG: Found approval request {request_id} for user {request.user_id}, action: {request.requested_action}")
        
        # Update request status
        request.status = "approved"
        request.reviewed_by = reviewed_by
        # Use timezone-aware UTC to match DateTime(timezone=True)
        request.reviewed_at = datetime.now(timezone.utc)
        
        # Execute the requested action
        if request.requested_action == "create":
            # User was already created, just approve it
            print(f"DEBUG: Looking for user {request.user_id} to approve")
            user = self.db.query(User).filter(User.user_id == request.user_id).first()
            if not user:
                print(f"DEBUG: User {request.user_id} not found!")
                raise ValueError(f"User with ID {request.user_id} not found for approval request {request_id}")
            print(f"DEBUG: Found user {request.user_id}, setting is_approved=True")
            user.is_approved = True
        elif request.requested_action == "edit":
            # Apply the stored changes
            if request.details and "update_data" in request.details:
                user = self.db.query(User).filter(User.user_id == request.user_id).first()
                if not user:
                    raise ValueError(f"User with ID {request.user_id} not found for approval request {request_id}")
                update_data = request.details["update_data"]
                for field, value in update_data.items():
                    if hasattr(user, field):
                        setattr(user, field, value)
        elif request.requested_action == "delete":
            # Delete the user
            user = self.db.query(User).filter(User.user_id == request.user_id).first()
            if not user:
                raise ValueError(f"User with ID {request.user_id} not found for approval request {request_id}")
            self.db.delete(user)
        
        print(f"DEBUG: Committing changes to database")
        try:
            self.db.commit()
            print(f"DEBUG: Database commit successful")
        except Exception as commit_error:
            print(f"DEBUG: Database commit failed: {type(commit_error).__name__}: {str(commit_error)}")
            self.db.rollback()
            # Bubble up a clean error to the controller
            raise ValueError(f"Database commit failed: {type(commit_error).__name__}: {str(commit_error)}")
        
        # Log the action
        print(f"DEBUG: Logging audit action")
        self.audit_service.log_action(
            user_id=reviewed_by,
            action="request_approved",
            target_user=request.user_id,
            details={"request_id": request_id, "action": request.requested_action}
        )
        print(f"DEBUG: Audit logging successful")
        
        # Create notification for requester
        try:
            from MVC.Services.notification_service import NotificationService
            notification_service = NotificationService(self.db)
            notification_service.create_approval_notification(request)
        except Exception as e:
            print(f"Warning: Failed to create notification: {e}")
        
        return True
    
    def reject_request(self, request_id: int, reviewed_by: int) -> bool:
        """Reject an approval request."""
        request = self.db.query(ApprovalRequest).filter(ApprovalRequest.request_id == request_id).first()
        if not request or request.status != "pending":
            return False
        
        # Update request status
        request.status = "rejected"
        request.reviewed_by = reviewed_by
        # Use timezone-aware UTC to match DateTime(timezone=True)
        request.reviewed_at = datetime.now(timezone.utc)
        
        # If it was a create request, delete the unapproved user
        if request.requested_action == "create":
            user = self.db.query(User).filter(User.user_id == request.user_id).first()
            if user and not user.is_approved:
                self.db.delete(user)
        
        self.db.commit()
        
        # Log the action
        self.audit_service.log_action(
            user_id=reviewed_by,
            action="request_rejected",
            target_user=request.user_id,
            details={"request_id": request_id, "action": request.requested_action}
        )
        
        # Create notification for requester
        try:
            from MVC.Services.notification_service import NotificationService
            notification_service = NotificationService(self.db)
            notification_service.create_approval_notification(request)
        except Exception as e:
            print(f"Warning: Failed to create notification: {e}")
        
        return True
    
    def get_pending_approvals(self, skip: int = 0, limit: int = 100, current_user: Optional[User] = None) -> List[ApprovalRequest]:
        """Get pending approval requests.
        
        Role-based filtering:
        - Super Admin: Can see all approval requests
        - School Admin (Admin): Can only see approval requests for users in their school
        - Other roles: No special filtering
        """
        from sqlalchemy.orm import joinedload
        
        query = self.db.query(ApprovalRequest).filter(
            ApprovalRequest.status == "pending"
        )
        
        # Eagerly load relationships to avoid N+1 queries and serialization issues
        query = query.options(
            joinedload(ApprovalRequest.requester),
            joinedload(ApprovalRequest.reviewer),
            joinedload(ApprovalRequest.user)
        )
        
        # Role-based access control
        if current_user and current_user.role:
            user_role = current_user.role.role_name
            
            # School Admin (Admin) can only see approval requests for users in their school
            if user_role == "Admin":
                if current_user.school_id:
                    # Filter by users in the admin's school
                    # Specify the join condition explicitly since ApprovalRequest has multiple foreign keys to User
                    query = query.join(User, ApprovalRequest.user_id == User.user_id).filter(User.school_id == current_user.school_id)
                else:
                    # If admin has no school_id, return empty (shouldn't happen, but safety check)
                    query = query.filter(ApprovalRequest.request_id == -1)  # Return no results
        
        return query.offset(skip).limit(limit).all()
    
    def get_user_approval_requests(self, user_id: int) -> List[ApprovalRequest]:
        """Get approval requests for a specific user."""
        from sqlalchemy.orm import joinedload
        return self.db.query(ApprovalRequest).filter(
            ApprovalRequest.user_id == user_id
        ).options(
            joinedload(ApprovalRequest.requester),
            joinedload(ApprovalRequest.reviewer),
            joinedload(ApprovalRequest.user)
        ).order_by(ApprovalRequest.created_at.desc()).all()
    
    def get_user_requested_approvals(self, user_id: int) -> List[ApprovalRequest]:
        """Get approval requests made by a specific user."""
        from sqlalchemy.orm import joinedload
        return self.db.query(ApprovalRequest).filter(
            ApprovalRequest.requested_by == user_id
        ).options(
            joinedload(ApprovalRequest.requester),
            joinedload(ApprovalRequest.reviewer),
            joinedload(ApprovalRequest.user)
        ).order_by(ApprovalRequest.created_at.desc()).all()
