from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
import math

from database import get_db
from MVC.Models.user_models import User
from MVC.Views.toxic_text_views import (
    ToxicTextCreate, ToxicTextUpdate, ToxicTextResolve, ToxicTextResponse,
    ToxicTextListResponse, ToxicTextStatistics, StudentToxicTextSummary,
    ClassToxicTextSummary, BrowserExtensionData
)
from MVC.Views.user_views import MessageResponse
from MVC.Services.toxic_text_service import ToxicTextService
from MVC.Utils.auth_utils import (
    get_current_approved_user, get_current_admin_user, 
    get_current_teacher_user, get_current_student_user
)


def convert_toxic_text_to_response(toxic_text) -> ToxicTextResponse:
    """Convert ToxicText model to ToxicTextResponse format."""
    try:
        return ToxicTextResponse(
            toxic_id=toxic_text.toxic_id,
            student_id=toxic_text.student_id,
            class_id=toxic_text.class_id,
            toxic_data=toxic_text.toxic_data if hasattr(toxic_text, 'toxic_data') else {},
            severity_level=toxic_text.severity_level if hasattr(toxic_text, 'severity_level') else 'low',
            notes=toxic_text.notes if hasattr(toxic_text, 'notes') else None,
            detected_at=toxic_text.detected_at,
            is_resolved=toxic_text.is_resolved if hasattr(toxic_text, 'is_resolved') else False,
            resolved_at=toxic_text.resolved_at if hasattr(toxic_text, 'resolved_at') else None,
            resolved_by=toxic_text.resolved_by if hasattr(toxic_text, 'resolved_by') else None,
            student_info={
                "user_id": toxic_text.student.user_id,
                "username": toxic_text.student.username,
                "email": toxic_text.student.email
            } if toxic_text.student else None,
            class_info={
                "class_id": toxic_text.class_obj.class_id,
                "class_name": toxic_text.class_obj.class_name,
                "class_code": toxic_text.class_obj.class_code
            } if toxic_text.class_obj else None
        )
    except Exception as e:
        import logging
        logging.error(f"Error converting toxic text to response: {str(e)}")
        # Return a minimal response to prevent crashes
        return ToxicTextResponse(
            toxic_id=toxic_text.toxic_id,
            student_id=toxic_text.student_id,
            class_id=toxic_text.class_id,
            toxic_data={},
            severity_level='low',
            notes=None,
            detected_at=toxic_text.detected_at,
            is_resolved=False,
            resolved_at=None,
            resolved_by=None,
            student_info=None,
            class_info=None
        )


router = APIRouter(prefix="/toxic-texts", tags=["toxic-texts"])


@router.post("/", response_model=ToxicTextResponse, status_code=status.HTTP_201_CREATED)
async def create_toxic_text(
    toxic_text: ToxicTextCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Create a new toxic text record."""
    try:
        toxic_text_service = ToxicTextService(db)
        db_toxic_text = toxic_text_service.create_toxic_text(toxic_text, current_user.user_id)
        return convert_toxic_text_to_response(db_toxic_text)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/browser-extension", response_model=ToxicTextResponse, status_code=status.HTTP_201_CREATED)
async def create_toxic_text_from_browser(
    toxic_data: BrowserExtensionData,
    db: Session = Depends(get_db)
):
    """Create a toxic text record from browser extension (no authentication required)."""
    try:
        # Convert browser extension data to toxic text create format
        toxic_text_create = ToxicTextCreate(
            student_id=toxic_data.student_id,
            class_id=toxic_data.class_id,
            toxic_data=toxic_data.toxic_data,
            severity_level=toxic_data.severity_level
        )
        
        toxic_text_service = ToxicTextService(db)
        # Use student_id as the creator for browser extension submissions
        db_toxic_text = toxic_text_service.create_toxic_text(toxic_text_create, toxic_data.student_id)
        return convert_toxic_text_to_response(db_toxic_text)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=ToxicTextListResponse)
async def get_toxic_texts(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    student_id: Optional[int] = Query(None, description="Filter by student ID"),
    class_id: Optional[int] = Query(None, description="Filter by class ID"),
    severity_level: Optional[str] = Query(None, description="Filter by severity level"),
    is_resolved: Optional[bool] = Query(None, description="Filter by resolution status"),
    start_date: Optional[datetime] = Query(None, description="Filter by start date"),
    end_date: Optional[datetime] = Query(None, description="Filter by end date"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get list of toxic texts with pagination and filtering."""
    skip = (page - 1) * size
    toxic_text_service = ToxicTextService(db)
    
    # Apply role-based filtering
    if current_user.role and current_user.role.role_name == "Student":
        # Students can only see their own toxic texts
        student_id = current_user.user_id
    elif current_user.role and current_user.role.role_name == "Teacher":
        # Teachers can only see toxic texts from their classes
        # Get teacher's classes and filter by those class IDs
        from MVC.Services.class_service import ClassService
        class_service = ClassService(db)
        teacher_classes = class_service.get_teacher_classes(current_user.user_id)
        if not teacher_classes:
            return ToxicTextListResponse(
                toxic_texts=[],
                total=0,
                page=page,
                size=size,
                pages=0
            )
        # Note: This would require modifying the service to accept multiple class IDs
        # For now, we'll use the existing filtering
    
    toxic_texts, total = toxic_text_service.get_toxic_texts(
        skip=skip,
        limit=size,
        student_id=student_id,
        class_id=class_id,
        severity_level=severity_level,
        is_resolved=is_resolved,
        start_date=start_date,
        end_date=end_date,
        current_user=current_user  # Pass current user for role-based filtering
    )
    
    pages = math.ceil(total / size) if total > 0 else 1
    
    return ToxicTextListResponse(
        toxic_texts=[convert_toxic_text_to_response(tt) for tt in toxic_texts],
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/{toxic_id}", response_model=ToxicTextResponse)
async def get_toxic_text(
    toxic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get a specific toxic text by ID."""
    toxic_text_service = ToxicTextService(db)
    toxic_text = toxic_text_service.get_toxic_text(toxic_id)
    
    if not toxic_text:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Toxic text not found"
        )
    
    # Check permissions
    if (current_user.role and current_user.role.role_name == "Student" and 
        toxic_text.student_id != current_user.user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    return convert_toxic_text_to_response(toxic_text)


@router.put("/{toxic_id}", response_model=ToxicTextResponse)
async def update_toxic_text(
    toxic_id: int,
    update_data: ToxicTextUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Update a toxic text record."""
    try:
        toxic_text_service = ToxicTextService(db)
        db_toxic_text = toxic_text_service.update_toxic_text(toxic_id, update_data, current_user.user_id)
        
        if not db_toxic_text:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Toxic text not found"
            )
        
        return convert_toxic_text_to_response(db_toxic_text)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.put("/{toxic_id}/resolve", response_model=ToxicTextResponse)
async def resolve_toxic_text(
    toxic_id: int,
    resolve_data: ToxicTextResolve,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Resolve or unresolve a toxic text record."""
    try:
        toxic_text_service = ToxicTextService(db)
        db_toxic_text = toxic_text_service.resolve_toxic_text(toxic_id, resolve_data, current_user.user_id)
        
        if not db_toxic_text:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Toxic text not found"
            )
        
        return convert_toxic_text_to_response(db_toxic_text)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{toxic_id}", response_model=MessageResponse)
async def delete_toxic_text(
    toxic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Delete a toxic text record. Admin only."""
    toxic_text_service = ToxicTextService(db)
    success = toxic_text_service.delete_toxic_text(toxic_id, current_user.user_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Toxic text not found"
        )
    
    return MessageResponse(message="Toxic text deleted successfully", success=True)


@router.get("/student/{student_id}/summary", response_model=StudentToxicTextSummary)
async def get_student_toxic_summary(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get toxic text summary for a specific student."""
    # Check permissions
    if (current_user.role and current_user.role.role_name == "Student" and 
        student_id != current_user.user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    try:
        toxic_text_service = ToxicTextService(db)
        summary = toxic_text_service.get_student_toxic_summary(student_id)
        return StudentToxicTextSummary(**summary)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/class/{class_id}/summary", response_model=ClassToxicTextSummary)
async def get_class_toxic_summary(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get toxic text summary for a specific class. Teacher only."""
    try:
        toxic_text_service = ToxicTextService(db)
        summary = toxic_text_service.get_class_toxic_summary(class_id)
        return ClassToxicTextSummary(**summary)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/statistics/overview", response_model=ToxicTextStatistics)
async def get_toxic_text_statistics(
    class_id: Optional[int] = Query(None, description="Filter by class ID"),
    days: int = Query(30, ge=1, le=365, description="Number of days to look back"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get toxic text statistics. Admin only."""
    try:
        toxic_text_service = ToxicTextService(db)
        stats = toxic_text_service.get_toxic_text_statistics(class_id=class_id, days=days, current_user=current_user)
        
        # Ensure recent_activity is properly formatted
        if 'recent_activity' in stats and isinstance(stats['recent_activity'], list):
            # Convert any non-dict items to dicts
            stats['recent_activity'] = [
                item if isinstance(item, dict) else {}
                for item in stats['recent_activity']
            ]
        
        return ToxicTextStatistics(**stats)
    except Exception as e:
        # Return default statistics if there's an error
        return ToxicTextStatistics(
            total_toxic_texts=0,
            resolved_count=0,
            unresolved_count=0,
            severity_breakdown={},
            recent_activity=[]
        )


@router.get("/teacher")
async def get_teacher_toxic_texts(
    limit: int = Query(100, ge=1, le=500, description="Maximum number of toxic texts to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get toxic texts for classes taught by the current teacher.
    Returns empty list on error to prevent frontend crashes.
    """
    try:
        toxic_text_service = ToxicTextService(db)
        toxic_texts = toxic_text_service.get_teacher_toxic_texts(current_user.user_id, limit)
        
        result = []
        for tt in toxic_texts:
            try:
                result.append(convert_toxic_text_to_response(tt))
            except Exception as e:
                import logging
                logging.error(f"Error converting toxic text {tt.toxic_id}: {str(e)}")
                continue
        
        return result
    except Exception as e:
        import logging
        import traceback
        logging.error(f"Error fetching teacher toxic texts: {str(e)}")
        logging.error(traceback.format_exc())
        return []


@router.get("/student/my-toxic-texts")
async def get_my_toxic_texts(
    limit: int = Query(50, ge=1, le=200, description="Maximum number of toxic texts to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_student_user)
):
    """Get toxic texts for the current student."""
    toxic_text_service = ToxicTextService(db)
    toxic_texts = toxic_text_service.get_student_toxic_texts(current_user.user_id, limit)
    return [convert_toxic_text_to_response(tt) for tt in toxic_texts]
