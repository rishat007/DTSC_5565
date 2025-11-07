from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session, joinedload
from database import get_db
from MVC.Models.user_models import User, Role
from config import settings

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT token scheme
security = HTTPBearer()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash with fallback support."""
    try:
        # Try bcrypt verification first
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        # Fallback to simple hash verification
        import hashlib
        simple_hash = hashlib.sha256(plain_password.encode()).hexdigest()
        return simple_hash == hashed_password


def get_password_hash(password: str) -> str:
    """Hash a password with fallback to simple hash if bcrypt fails."""
    try:
        # Try bcrypt first
        return pwd_context.hash(password)
    except Exception:
        # Fallback to simple hash if bcrypt fails
        import hashlib
        return hashlib.sha256(password.encode()).hexdigest()


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Create a JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)
    return encoded_jwt


def verify_token(token: str) -> Optional[dict]:
    """Verify and decode a JWT token."""
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        return payload
    except JWTError:
        return None


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """Get the current authenticated user."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    token = credentials.credentials
    payload = verify_token(token)
    
    if payload is None:
        raise credentials_exception
    
    user_id: int = payload.get("sub")
    if user_id is None:
        raise credentials_exception
    
    # Load user with role and school relationships
    user = db.query(User).options(
        joinedload(User.role),
        joinedload(User.school)
    ).filter(User.user_id == user_id).first()
    if user is None:
        raise credentials_exception
    
    return user


def get_current_approved_user(current_user: User = Depends(get_current_user)) -> User:
    """Get the current approved user."""
    if not current_user.is_approved:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account not approved. Please wait for admin approval."
        )
    return current_user


def get_current_super_admin_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current super admin user (no school_id)."""
    if not current_user.role or current_user.role.role_name != "Super Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin access required"
        )
    if current_user.school_id is not None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin should not be associated with a school"
        )
    return current_user


def get_current_admin_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current admin user (can be Super Admin or School Admin)."""
    if not current_user.role or current_user.role.role_name not in ["Super Admin", "Admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return current_user


def get_current_school_admin_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current school admin user (Admin with school_id)."""
    if not current_user.role or current_user.role.role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="School Admin access required"
        )
    if current_user.school_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="School Admin must be associated with a school"
        )
    return current_user


def get_current_teacher_or_parent_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current teacher or parent user."""
    if not current_user.role or current_user.role.role_name not in ["Teacher", "Parent"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teacher or Parent access required"
        )
    return current_user


def get_current_teacher_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current teacher user."""
    if not current_user.role or current_user.role.role_name != "Teacher":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teacher access required"
        )
    return current_user


def get_current_parent_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current parent user."""
    if not current_user.role or current_user.role.role_name != "Parent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Parent access required"
        )
    return current_user


def get_current_student_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get the current student user."""
    if not current_user.role or current_user.role.role_name != "Student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student access required"
        )
    return current_user


def check_user_permissions(user: User, target_user: User, action: str) -> bool:
    """Check if a user has permission to perform an action on another user.
    
    Role Hierarchy:
    1. Super Admin - Can do anything (all schools, all users)
    2. School Admin (Admin) - Can manage their school's users, classes, students
    3. Teacher/Parent - Can manage their classes/children (students)
    4. Student/Child - Can only manage themselves
    """
    if not user.role or not target_user.role:
        return False
    
    user_role = user.role.role_name
    target_role = target_user.role.role_name
    
    # Super Admin can do anything
    if user_role == "Super Admin":
        return True
    
    # Users can always act on themselves
    if user.user_id == target_user.user_id:
        return True
    
    # School Admin (Admin) can manage users in their school
    if user_role == "Admin":
        # Admin can manage users in their school
        if user.school_id and target_user.school_id:
            return user.school_id == target_user.school_id
        # Admin can manage users without school (but not Super Admin)
        if user.school_id and target_user.school_id is None:
            return target_role != "Super Admin"
        return False
    
    # Teachers and Parents can manage Students
    if user_role in ["Teacher", "Parent"] and target_role == "Student":
        return True
    
    return False
