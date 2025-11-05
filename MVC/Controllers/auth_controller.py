from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from MVC.Models.user_models import User
from MVC.Views.user_views import UserLogin, TokenResponse, UserResponse
from MVC.Services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/login", response_model=TokenResponse)
async def login(user_credentials: UserLogin, db: Session = Depends(get_db)):
    """Authenticate user and return access token."""
    auth_service = AuthService(db)
    user = auth_service.authenticate_user(user_credentials.email, user_credentials.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth_service.create_access_token_for_user(user)
    
    # Convert user to response format - include ALL user fields including profile_picture
    user_data = {
        "user_id": user.user_id,
        "email": user.email,
        "username": user.username,
        "role_id": user.role_id,
        "is_approved": user.is_approved,
        "created_by": user.created_by,
        "profile_picture": user.profile_picture,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "phone": user.phone,
        "bio": user.bio,
        "created_at": user.created_at,
        "updated_at": user.updated_at,
        "role": {"role_id": user.role.role_id, "role_name": user.role.role_name} if user.role else None
    }
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(**user_data)
    )
