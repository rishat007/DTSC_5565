from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from MVC.Models.user_models import User, Notification
from MVC.Views.notification_views import (
    NotificationResponse,
    NotificationListResponse,
    NotificationUpdate
)
from MVC.Views.user_views import MessageResponse
from MVC.Services.notification_service import NotificationService
from MVC.Utils.auth_utils import get_current_approved_user

router = APIRouter(prefix="/notifications", tags=["notifications"])


def convert_notification_to_response(notification: Notification) -> NotificationResponse:
    """Convert Notification model to NotificationResponse."""
    return NotificationResponse(
        notification_id=notification.notification_id,
        user_id=notification.user_id,
        title=notification.title,
        message=notification.message,
        type=notification.type,
        related_id=notification.related_id,
        is_read=notification.is_read,
        created_at=notification.created_at,
        read_at=notification.read_at
    )


@router.get("/", response_model=NotificationListResponse)
async def get_notifications(
    unread_only: bool = Query(False, description="Return only unread notifications"),
    limit: int = Query(50, ge=1, le=100, description="Maximum number of notifications to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get notifications for current user."""
    notification_service = NotificationService(db)
    
    notifications = notification_service.get_user_notifications(
        user_id=current_user.user_id,
        limit=limit,
        unread_only=unread_only
    )
    
    unread_count = notification_service.get_unread_count(current_user.user_id)
    
    return NotificationListResponse(
        notifications=[convert_notification_to_response(n) for n in notifications],
        unread_count=unread_count,
        total_count=len(notifications)
    )


@router.get("/unread-count", response_model=dict)
async def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get count of unread notifications for current user."""
    notification_service = NotificationService(db)
    count = notification_service.get_unread_count(current_user.user_id)
    return {"unread_count": count}


@router.put("/{notification_id}/read", response_model=MessageResponse)
async def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Mark a notification as read."""
    notification_service = NotificationService(db)
    success = notification_service.mark_as_read(notification_id, current_user.user_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or already read"
        )
    
    return MessageResponse(message="Notification marked as read", success=True)


@router.put("/mark-all-read", response_model=MessageResponse)
async def mark_all_notifications_as_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Mark all notifications as read for current user."""
    notification_service = NotificationService(db)
    count = notification_service.mark_all_as_read(current_user.user_id)
    
    return MessageResponse(
        message=f"Marked {count} notifications as read",
        success=True
    )

