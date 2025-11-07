from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import Optional, List
import math
import os
import uuid
from datetime import datetime

from database import get_db
from MVC.Models.user_models import User
from MVC.Views.user_views import (
    UserCreate, UserUpdate, UserResponse, UserListResponse, 
    PasswordChange, MessageResponse
)
from MVC.Services.user_service import UserService
from MVC.Utils.auth_utils import (
    get_current_approved_user, get_current_admin_user, 
    verify_password, get_password_hash, check_user_permissions
)

def convert_user_to_response(user):
    """Convert User model to UserResponse format."""
    return UserResponse(
        user_id=user.user_id,
        email=user.email,
        username=user.username,
        role_id=user.role_id,
        is_approved=user.is_approved,
        created_by=user.created_by,
        profile_picture=user.profile_picture,
        first_name=user.first_name,
        last_name=user.last_name,
        phone=user.phone,
        bio=user.bio,
        created_at=user.created_at,
        updated_at=user.updated_at,
        role={"role_id": user.role.role_id, "role_name": user.role.role_name} if user.role else None
    )

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_new_user(
    user: UserCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Create a new user with approval workflow."""
    try:
        user_service = UserService(db)
        db_user, approval_request = user_service.create_user_with_approval(
            user=user, 
            created_by=current_user.user_id
        )
        
        if approval_request:
            return convert_user_to_response(db_user)
        else:
            return convert_user_to_response(db_user)
            
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=UserListResponse)
async def read_users(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    search: Optional[str] = Query(None, description="Search term for email or username"),
    role_id: Optional[int] = Query(None, description="Filter by role ID"),
    is_approved: Optional[bool] = Query(None, description="Filter by approval status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get list of users with pagination and filtering.
    
    Role-based access:
    - Super Admin: Can see all users
    - School Admin (Admin): Can only see users in their school (excluding other School Admins and Super Admins)
    - Other roles: Limited access based on permissions
    """
    skip = (page - 1) * size
    user_service = UserService(db)
    users, total = user_service.get_users(
        skip=skip, 
        limit=size, 
        search=search, 
        role_id=role_id, 
        is_approved=is_approved,
        current_user=current_user  # Pass current user for role-based filtering
    )
    
    pages = math.ceil(total / size) if total > 0 else 1
    
    return UserListResponse(
        users=[convert_user_to_response(user) for user in users],
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/{user_id}", response_model=UserResponse)
async def read_user(
    user_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get a specific user by ID.
    
    Role-based access:
    - Super Admin: Can see any user
    - School Admin (Admin): Can only see users in their school (excluding other School Admins and Super Admins)
    - Other roles: Limited access based on permissions
    """
    user_service = UserService(db)
    db_user = user_service.get_user(user_id)
    
    if db_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="User not found"
        )
    
    # Role-based access control - School Admin restrictions
    if current_user.role:
        user_role = current_user.role.role_name
        
        # School Admin (Admin) cannot see Super Admins or other School Admins
        if user_role == "Admin":
            target_user_role = db_user.role.role_name if db_user.role else None
            
            # Check if target user is Super Admin or Admin
            if target_user_role in ["Super Admin", "Admin"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied. You cannot view Super Admin or other School Admin accounts."
                )
            
            # Check if target user is in the same school
            if current_user.school_id and db_user.school_id != current_user.school_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied. You can only view users in your school."
                )
    
    # Check permissions
    if not check_user_permissions(current_user, db_user, "read"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    return convert_user_to_response(db_user)


@router.put("/{user_id}", response_model=UserResponse)
async def update_existing_user(
    user_id: int,
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Update a user with approval workflow."""
    try:
        user_service = UserService(db)
        db_user, approval_request = user_service.update_user_with_approval(
            user_id=user_id, 
            user_update=user_update,
            updated_by=current_user.user_id
        )
        
        if db_user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        if approval_request:
            raise HTTPException(
                status_code=status.HTTP_202_ACCEPTED,
                detail="Update request submitted for approval"
            )
        
        return convert_user_to_response(db_user)
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{user_id}", response_model=MessageResponse)
async def delete_existing_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Delete a user with approval workflow."""
    try:
        user_service = UserService(db)
        success, approval_request = user_service.delete_user_with_approval(
            user_id=user_id, 
            deleted_by=current_user.user_id
        )
        
        if not success and approval_request:
            raise HTTPException(
                status_code=status.HTTP_202_ACCEPTED,
                detail="Delete request submitted for approval"
            )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        return MessageResponse(message="User deleted successfully", success=True)
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/statistics/overview")
async def get_user_statistics_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get user statistics for dashboard. Admin only.
    
    Role-based access:
    - Super Admin: Can see all user statistics
    - School Admin (Admin): Can only see statistics for users in their school
    """
    user_service = UserService(db)
    stats = user_service.get_user_statistics(current_user=current_user)
    return stats


@router.put("/{user_id}/password", response_model=MessageResponse)
async def change_user_password(
    user_id: int,
    password_change: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Change user password."""
    user_service = UserService(db)
    db_user = user_service.get_user(user_id)
    
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check permissions
    if not check_user_permissions(current_user, db_user, "update"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    # Verify current password
    if not verify_password(password_change.current_password, db_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Update password
    db_user.password_hash = get_password_hash(password_change.new_password)
    db.commit()
    
    return MessageResponse(message="Password changed successfully", success=True)


@router.get("/me/profile", response_model=UserResponse)
async def get_current_user_profile(
    current_user: User = Depends(get_current_approved_user)
):
    """Get current user's profile."""
    return convert_user_to_response(current_user)


@router.put("/me/profile", response_model=UserResponse)
async def update_current_user_profile(
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Update current user's profile with approval workflow."""
    try:
        user_service = UserService(db)
        db_user, approval_request = user_service.update_user_with_approval(
            user_id=current_user.user_id, 
            user_update=user_update,
            updated_by=current_user.user_id
        )
        
        if approval_request:
            raise HTTPException(
                status_code=status.HTTP_202_ACCEPTED,
                detail="Profile update request submitted for approval"
            )
        
        return convert_user_to_response(db_user)
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
