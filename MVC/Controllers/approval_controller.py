from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from MVC.Models.user_models import User, ApprovalRequest
from MVC.Views.approval_views import (
    ApprovalRequestResponse, ApprovalRequestUpdate, ApprovalUserInfo
)
from MVC.Views.user_views import MessageResponse
from MVC.Views.statistics_views import UserStatisticsResponse
from MVC.Services.approval_service import ApprovalService
from MVC.Services.user_service import UserService
from MVC.Services.audit_service import AuditService
from MVC.Utils.auth_utils import get_current_admin_user, get_current_approved_user

router = APIRouter(prefix="/approvals", tags=["approvals"])


def convert_approval_to_response(req: ApprovalRequest) -> ApprovalRequestResponse:
    """Convert ApprovalRequest ORM object to ApprovalRequestResponse with relationships."""
    response_dict = {
        "request_id": req.request_id,
        "user_id": req.user_id,
        "requested_action": req.requested_action,
        "details": req.details,
        "status": req.status,
        "requested_by": req.requested_by,
        "reviewed_by": req.reviewed_by,
        "created_at": req.created_at,
        "reviewed_at": req.reviewed_at,
    }
    
    # Add relationship data if available (using Pydantic v2 model_validate)
    if req.requester:
        response_dict["requester"] = ApprovalUserInfo.model_validate(req.requester)
    if req.reviewer:
        response_dict["reviewer"] = ApprovalUserInfo.model_validate(req.reviewer)
    if req.user:
        user_info = ApprovalUserInfo.model_validate(req.user)
        response_dict["user"] = user_info
        response_dict["target_user"] = user_info  # Alias for frontend compatibility
    
    return ApprovalRequestResponse(**response_dict)


@router.post("/{request_id}/approve-simple", response_model=MessageResponse)
async def approve_approval_request_test(
    request_id: int,
    db: Session = Depends(get_db)
):
    """Test endpoint to debug approval issues without authentication."""
    print(f"DEBUG: Test endpoint called with request_id={request_id}")
    try:
        # First, let's check if the approval request exists
        from MVC.Models.user_models import ApprovalRequest
        request = db.query(ApprovalRequest).filter(ApprovalRequest.request_id == request_id).first()
        if not request:
            return MessageResponse(message=f"Approval request {request_id} not found", success=False)
        
        print(f"DEBUG: Found approval request: user_id={request.user_id}, action={request.requested_action}, status={request.status}")
        
        # Check if the user exists
        from MVC.Models.user_models import User
        user = db.query(User).filter(User.user_id == request.user_id).first()
        if not user:
            return MessageResponse(message=f"User {request.user_id} not found", success=False)
        
        print(f"DEBUG: Found user: {user.username}, is_approved={user.is_approved}")
        
        approval_service = ApprovalService(db)
        print(f"DEBUG: Created approval service")
        success = approval_service.approve_request(request_id, 1)  # Use user_id 1 as dummy
        print(f"DEBUG: Approval result: {success}")
        
        if not success:
            return MessageResponse(
                message="Approval request not found or already processed",
                success=False
            )
        
        return MessageResponse(
            message="Approval request approved successfully",
            success=True
        )
    except Exception as e:
        print(f"DEBUG: Exception in test endpoint: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        return MessageResponse(
            message=f"Error: {type(e).__name__}: {str(e)}",
            success=False
        )


@router.get("/pending", response_model=List[ApprovalRequestResponse])
async def get_pending_approval_requests(
    skip: int = Query(0, ge=0, description="Number of requests to skip"),
    limit: int = Query(100, ge=1, le=100, description="Maximum number of requests to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get pending approval requests. Admin only.
    
    Role-based access:
    - Super Admin: Can see all approval requests
    - School Admin (Admin): Can only see approval requests for users in their school
    """
    try:
        approval_service = ApprovalService(db)
        requests = approval_service.get_pending_approvals(skip=skip, limit=limit, current_user=current_user)
        
        # Convert to response models with relationships
        return [convert_approval_to_response(req) for req in requests]
    except Exception as e:
        import traceback
        print(f"ERROR in get_pending_approval_requests: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching approval requests: {str(e)}"
        )


@router.get("/{request_id}", response_model=ApprovalRequestResponse)
async def get_approval_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Fetch a specific approval request with relationship details."""
    approval_service = ApprovalService(db)
    request = approval_service.get_request(request_id, include_relationships=True)
    if not request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Approval request not found"
        )
    return convert_approval_to_response(request)


@router.put("/{request_id}", response_model=ApprovalRequestResponse)
async def update_approval_request(
    request_id: int,
    update: ApprovalRequestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Update an approval request's status (approve or reject)."""
    approval_service = ApprovalService(db)
    try:
        if update.status == "approved":
            success = approval_service.approve_request(request_id, current_user.user_id)
        else:
            success = approval_service.reject_request(request_id, current_user.user_id)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Approval request not found or already processed"
        )

    updated_request = approval_service.get_request(request_id, include_relationships=True)
    if not updated_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Approval request not found after update"
        )
    return convert_approval_to_response(updated_request)


@router.post("/{request_id}/approve", response_model=MessageResponse)
async def approve_approval_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Approve an approval request. Admin only."""
    print(f"DEBUG: Starting approval for request_id={request_id}, user_id={current_user.user_id}")
    try:
        # First, let's check if the approval request exists
        from MVC.Models.user_models import ApprovalRequest, User
        request = db.query(ApprovalRequest).filter(ApprovalRequest.request_id == request_id).first()
        if not request:
            print(f"DEBUG: Approval request {request_id} not found")
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approval request not found")
        
        print(f"DEBUG: Found approval request: user_id={request.user_id}, action={request.requested_action}, status={request.status}")
        
        # Check if the user exists
        user = db.query(User).filter(User.user_id == request.user_id).first()
        if not user:
            print(f"DEBUG: User {request.user_id} not found")
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User {request.user_id} not found")
        
        print(f"DEBUG: Found user: {user.username}, is_approved={user.is_approved}")
        
        approval_service = ApprovalService(db)
        print(f"DEBUG: Created approval service")
        success = approval_service.approve_request(request_id, current_user.user_id)
        print(f"DEBUG: Approval result: {success}")
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Approval request not found or already processed"
            )
        
        return MessageResponse(
            message="Approval request approved successfully",
            success=True
        )
    except HTTPException as he:
        print(f"DEBUG: HTTPException caught: {he.detail}")
        raise
    except ValueError as ve:
        # Surface DB/validation errors as 400
        print(f"DEBUG: ValueError caught: {str(ve)}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        print(f"DEBUG: Exception caught: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        # Surface the actual server error for easier debugging
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"{type(e).__name__}: {str(e)}")


@router.post("/{request_id}/reject", response_model=MessageResponse)
async def reject_approval_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Reject an approval request. Admin only."""
    try:
        approval_service = ApprovalService(db)
        success = approval_service.reject_request(request_id, current_user.user_id)
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Approval request not found or already processed"
            )
        
        return MessageResponse(
            message="Approval request rejected successfully",
            success=True
        )
    except HTTPException:
        raise
    except Exception as e:
        # Surface the actual server error for easier debugging
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/statistics", response_model=UserStatisticsResponse)
async def get_approval_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get approval statistics for dashboard. Admin only."""
    user_service = UserService(db)
    audit_service = AuditService(db)
    
    stats = user_service.get_user_statistics()
    
    # Get recent activity
    recent_activity = audit_service.get_audit_logs(limit=10)
    
    return UserStatisticsResponse(
        total_users=stats["total_users"],
        approved_users=stats["approved_users"],
        pending_approvals=stats["pending_approvals"],
        role_distribution=stats["role_distribution"],
        recent_activity=[{"log_id": log.log_id, "user_id": log.user_id, "action": log.action, 
                         "target_user": log.target_user, "timestamp": log.timestamp, 
                         "details": log.details} for log in recent_activity]
    )


@router.get("/activity")
async def get_system_activity(
    days: int = Query(7, ge=1, le=30, description="Number of days to look back"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get system activity summary. Admin only."""
    audit_service = AuditService(db)
    activity = audit_service.get_system_activity_summary(days=days)
    return activity


@router.get("/my-requests", response_model=List[ApprovalRequestResponse])
async def get_my_approval_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get approval requests made by the current user."""
    approval_service = ApprovalService(db)
    requests = approval_service.get_user_requested_approvals(current_user.user_id)
    return [convert_approval_to_response(req) for req in requests]


@router.get("/user/{user_id}/requests", response_model=List[ApprovalRequestResponse])
async def get_user_approval_requests(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get approval requests for a specific user."""
    user_service = UserService(db)
    approval_service = ApprovalService(db)
    
    # Check if user exists
    target_user = user_service.get_user(user_id)
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Users can only see their own requests unless they're admin
    if current_user.user_id != user_id and (
        not current_user.role or current_user.role.role_name != "Admin"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    requests = approval_service.get_user_approval_requests(user_id)
    return [convert_approval_to_response(req) for req in requests]
