from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
import os
import uuid

from database import get_db
from MVC.Models.user_models import User
from MVC.Views.user_views import UserUpdate, MessageResponse
from MVC.Services.user_service import UserService
from MVC.Utils.auth_utils import get_current_approved_user

router = APIRouter(prefix="/profile", tags=["profile"])


@router.post("/profile-picture", response_model=MessageResponse)
async def upload_profile_picture(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Upload profile picture for current user."""
    try:
        # Validate file type
        if not file.content_type or not file.content_type.startswith('image/'):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File must be an image"
            )
        
        # Validate file size (max 5MB)
        file_size = 0
        content = await file.read()
        file_size = len(content)
        
        if file_size > 5 * 1024 * 1024:  # 5MB
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File size must be less than 5MB"
            )
        
        # Create uploads directory if it doesn't exist
        upload_dir = "uploads/profile_pictures"
        os.makedirs(upload_dir, exist_ok=True)
        
        # Generate unique filename
        file_extension = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'
        unique_filename = f"{current_user.user_id}_{uuid.uuid4().hex}.{file_extension}"
        file_path = os.path.join(upload_dir, unique_filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            buffer.write(content)
        
        # Update user profile picture in database
        user_service = UserService(db)
        relative_path = f"uploads/profile_pictures/{unique_filename}"
        
        # Update user with new profile picture path
        update_data = UserUpdate(profile_picture=relative_path)
        user_service.update_user(current_user.user_id, update_data)
        
        return MessageResponse(message="Profile picture uploaded successfully")
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload profile picture: {str(e)}"
        )


@router.delete("/profile-picture", response_model=MessageResponse)
async def delete_profile_picture(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Delete profile picture for current user."""
    try:
        user_service = UserService(db)
        
        # Get current user to check if they have a profile picture
        db_user = user_service.get_user(current_user.user_id)
        if not db_user or not db_user.profile_picture:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No profile picture found"
            )
        
        # Delete file from filesystem
        profile_picture_path = db_user.profile_picture
        try:
            # Ensure we're using the correct path (handle both relative and absolute paths)
            if os.path.exists(profile_picture_path):
                os.remove(profile_picture_path)
            elif os.path.exists(os.path.join(os.getcwd(), profile_picture_path)):
                os.remove(os.path.join(os.getcwd(), profile_picture_path))
            # If file doesn't exist, continue anyway to update the database
        except OSError as e:
            # Log the error but continue to update the database
            print(f"Warning: Could not delete profile picture file: {e}")
        
        # Update user to remove profile picture path from database
        update_data = UserUpdate(profile_picture=None)
        user_service.update_user(current_user.user_id, update_data)
        
        return MessageResponse(message="Profile picture deleted successfully")
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete profile picture: {str(e)}"
        )
