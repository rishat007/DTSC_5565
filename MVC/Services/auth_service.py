from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timedelta
from MVC.Models.user_models import User
from MVC.Utils.auth_utils import verify_password, create_access_token
from config import settings


class AuthService:
    """Service class for authentication-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """Authenticate a user with email and password."""
        user = self.db.query(User).filter(User.email == email).first()
        if not user:
            return None
        
        # Try bcrypt verification first, then simple hash for backward compatibility
        try:
            if verify_password(password, user.password_hash):
                return user
        except:
            # If bcrypt fails, try simple hash verification
            import hashlib
            simple_hash = hashlib.sha256(password.encode()).hexdigest()
            if simple_hash == user.password_hash:
                return user
        
        return None
    
    def create_access_token_for_user(self, user: User) -> str:
        """Create an access token for a user."""
        access_token_expires = timedelta(minutes=settings.access_token_expire_minutes)
        access_token = create_access_token(
            data={"sub": str(user.user_id)}, expires_delta=access_token_expires
        )
        return access_token
    
    def check_user_permissions(self, user: User, target_user: User, action: str) -> bool:
        """Check if a user has permission to perform an action on another user."""
        if not user.role or not target_user.role:
            return False
        
        user_role = user.role.role_name
        target_role = target_user.role.role_name
        
        # Admin can do anything
        if user_role == "Admin":
            return True
        
        # Users can always act on themselves
        if user.user_id == target_user.user_id:
            return True
        
        # Teachers and Parents can manage Students
        if user_role in ["Teacher", "Parent"] and target_role == "Student":
            return True
        
        return False
    
    def is_admin(self, user: User) -> bool:
        """Check if user is an admin."""
        return user.role and user.role.role_name == "Admin"
    
    def is_teacher_or_parent(self, user: User) -> bool:
        """Check if user is a teacher or parent."""
        return user.role and user.role.role_name in ["Teacher", "Parent"]
    
    def is_teacher(self, user: User) -> bool:
        """Check if user is a teacher."""
        return user.role and user.role.role_name == "Teacher"
    
    def is_parent(self, user: User) -> bool:
        """Check if user is a parent."""
        return user.role and user.role.role_name == "Parent"
    
    def is_student(self, user: User) -> bool:
        """Check if user is a student."""
        return user.role and user.role.role_name == "Student"
    
    def is_approved(self, user: User) -> bool:
        """Check if user account is approved."""
        return user.is_approved
