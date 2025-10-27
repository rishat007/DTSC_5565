from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional, Dict, Any, Tuple
from MVC.Models.user_models import User, Role, ApprovalRequest
from MVC.Views.user_views import UserCreate, UserUpdate
from MVC.Utils.auth_utils import get_password_hash
from MVC.Services.audit_service import AuditService
import math


class UserService:
    """Service class for user-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
        self.audit_service = AuditService(db)
    
    def get_role_by_name(self, role_name: str) -> Optional[Role]:
        """Get a role by name."""
        return self.db.query(Role).filter(Role.role_name == role_name).first()
    
    def get_user(self, user_id: int) -> Optional[User]:
        """Get a user by ID."""
        return self.db.query(User).filter(User.user_id == user_id).first()
    
    def get_user_by_email(self, email: str) -> Optional[User]:
        """Get a user by email."""
        return self.db.query(User).filter(User.email == email).first()
    
    def get_user_by_username(self, username: str) -> Optional[User]:
        """Get a user by username."""
        return self.db.query(User).filter(User.username == username).first()
    
    def get_users(
        self, 
        skip: int = 0, 
        limit: int = 100, 
        search: Optional[str] = None,
        role_id: Optional[int] = None,
        is_approved: Optional[bool] = None
    ) -> Tuple[List[User], int]:
        """Get users with pagination and filtering."""
        query = self.db.query(User)
        
        # Apply filters
        if search:
            search_filter = or_(
                User.email.ilike(f"%{search}%"),
                User.username.ilike(f"%{search}%")
            )
            query = query.filter(search_filter)
        
        if role_id:
            query = query.filter(User.role_id == role_id)
        
        if is_approved is not None:
            query = query.filter(User.is_approved == is_approved)
        
        # Get total count
        total = query.count()
        
        # Apply pagination
        users = query.offset(skip).limit(limit).all()
        
        return users, total
    
    def create_user_with_approval(
        self, 
        user: UserCreate, 
        created_by: int,
        auto_approve: bool = False
    ) -> Tuple[User, Optional[ApprovalRequest]]:
        """Create a new user with approval workflow."""
        # Check if email already exists
        if self.get_user_by_email(user.email):
            raise ValueError("Email already registered")
        
        # Check if username already exists
        if self.get_user_by_username(user.username):
            raise ValueError("Username already taken")
        
        # Hash the password
        hashed_password = get_password_hash(user.password)
        
        # Get creator's role
        creator = self.get_user(created_by)
        if not creator:
            raise ValueError("Creator not found")
        
        creator_role = creator.role.role_name if creator.role else None
        
        # Determine if auto-approval is needed
        should_auto_approve = auto_approve or (
            creator_role == "Admin" or 
            (creator_role in ["Teacher", "Parent"] and user.role_id == self.get_role_by_name("Student").role_id)
        )
        
        # Create user object
        db_user = User(
            email=user.email,
            username=user.username,
            password_hash=hashed_password,
            role_id=user.role_id,
            created_by=created_by,
            is_approved=should_auto_approve
        )
        
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        
        # Log the action
        self.audit_service.log_action(
            user_id=created_by,
            action="user_created",
            target_user=db_user.user_id,
            details={"auto_approved": should_auto_approve}
        )
        
        # Create approval request if needed
        approval_request = None
        if not should_auto_approve:
            from MVC.Services.approval_service import ApprovalService
            approval_service = ApprovalService(self.db)
            approval_request = approval_service.create_approval_request(
                user_id=db_user.user_id,
                requested_action="create",
                requested_by=created_by,
                details={"user_data": user.dict()}
            )
        
        return db_user, approval_request
    
    def update_user_with_approval(
        self, 
        user_id: int, 
        user_update: UserUpdate,
        updated_by: int
    ) -> Tuple[Optional[User], Optional[ApprovalRequest]]:
        """Update a user with approval workflow."""
        db_user = self.get_user(user_id)
        if not db_user:
            return None, None
        
        # Get updater's role
        updater = self.get_user(updated_by)
        if not updater:
            raise ValueError("Updater not found")
        
        updater_role = updater.role.role_name if updater.role else None
        user_role = db_user.role.role_name if db_user.role else None
        
        # Check permissions
        can_auto_approve = (
            updater_role == "Admin" or
            (updater_role in ["Teacher", "Parent"] and user_role == "Student") or
            (updated_by == user_id)  # Users can always update themselves
        )
        
        if not can_auto_approve:
            # Create approval request
            from MVC.Services.approval_service import ApprovalService
            approval_service = ApprovalService(self.db)
            approval_request = approval_service.create_approval_request(
                user_id=user_id,
                requested_action="edit",
                requested_by=updated_by,
                details={"update_data": user_update.dict(exclude_unset=True)}
            )
            return db_user, approval_request
        
        # Auto-approve the update
        # Check for conflicts
        if user_update.email and user_update.email != db_user.email:
            existing_user = self.get_user_by_email(user_update.email)
            if existing_user and existing_user.user_id != user_id:
                raise ValueError("Email already registered")
        
        if user_update.username and user_update.username != db_user.username:
            existing_user = self.get_user_by_username(user_update.username)
            if existing_user and existing_user.user_id != user_id:
                raise ValueError("Username already taken")
        
        # Update fields
        update_data = user_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_user, field, value)
        
        self.db.commit()
        self.db.refresh(db_user)
        
        # Log the action
        self.audit_service.log_action(
            user_id=updated_by,
            action="user_updated",
            target_user=user_id,
            details={"auto_approved": True, "changes": update_data}
        )
        
        return db_user, None
    
    def update_user(self, user_id: int, user_update: UserUpdate) -> Optional[User]:
        """Update a user directly without approval workflow."""
        db_user = self.get_user(user_id)
        if not db_user:
            return None
        
        # Check for conflicts
        if user_update.email and user_update.email != db_user.email:
            existing_user = self.get_user_by_email(user_update.email)
            if existing_user and existing_user.user_id != user_id:
                raise ValueError("Email already registered")
        
        if user_update.username and user_update.username != db_user.username:
            existing_user = self.get_user_by_username(user_update.username)
            if existing_user and existing_user.user_id != user_id:
                raise ValueError("Username already taken")
        
        # Update fields
        update_data = user_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_user, field, value)
        
        self.db.commit()
        self.db.refresh(db_user)
        
        return db_user
    
    def delete_user_with_approval(
        self, 
        user_id: int, 
        deleted_by: int
    ) -> Tuple[bool, Optional[ApprovalRequest]]:
        """Delete a user with approval workflow."""
        db_user = self.get_user(user_id)
        if not db_user:
            return False, None
        
        # Get deleter's role
        deleter = self.get_user(deleted_by)
        if not deleter:
            raise ValueError("Deleter not found")
        
        deleter_role = deleter.role.role_name if deleter.role else None
        user_role = db_user.role.role_name if db_user.role else None
        
        # Check permissions
        can_auto_approve = (
            deleter_role == "Admin" or
            (deleter_role in ["Teacher", "Parent"] and user_role == "Student") or
            (deleted_by == user_id)  # Users can always delete themselves
        )
        
        if not can_auto_approve:
            # Create approval request
            from MVC.Services.approval_service import ApprovalService
            approval_service = ApprovalService(self.db)
            approval_request = approval_service.create_approval_request(
                user_id=user_id,
                requested_action="delete",
                requested_by=deleted_by
            )
            return False, approval_request
        
        # Auto-approve the deletion
        self.db.delete(db_user)
        self.db.commit()
        
        # Log the action
        self.audit_service.log_action(
            user_id=deleted_by,
            action="user_deleted",
            target_user=user_id,
            details={"auto_approved": True}
        )
        
        return True, None
    
    def get_user_statistics(self) -> Dict[str, Any]:
        """Get user statistics for dashboard."""
        try:
            total_users = self.db.query(User).count()
            approved_users = self.db.query(User).filter(User.is_approved == True).count()
            pending_approvals = self.db.query(ApprovalRequest).filter(ApprovalRequest.status == "pending").count()
            
            # Count by role
            role_counts = {}
            roles = self.db.query(Role).all()
            for role in roles:
                count = self.db.query(User).filter(
                    and_(User.role_id == role.role_id, User.is_approved == True)
                ).count()
                role_counts[role.role_name] = count
            
            return {
                "total_users": total_users,
                "approved_users": approved_users,
                "pending_approvals": pending_approvals,
                "role_distribution": role_counts
            }
        except Exception as e:
            # Return default values if database is not available
            return {
                "total_users": 0,
                "approved_users": 0,
                "pending_approvals": 0,
                "role_distribution": {}
            }
