from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional
import math

from database import get_db
from MVC.Models.user_models import User, School
from MVC.Views.school_views import (
    SchoolCreate, SchoolUpdate, SchoolResponse, SchoolListResponse
)
from MVC.Views.user_views import MessageResponse
from MVC.Services.school_service import SchoolService
from MVC.Utils.auth_utils import get_current_super_admin_user, get_current_approved_user

router = APIRouter(prefix="/schools", tags=["schools"])


def convert_school_to_response(db_school: School) -> SchoolResponse:
    """Convert School model to SchoolResponse format."""
    # Handle None is_active - default to True if None
    is_active = db_school.is_active if db_school.is_active is not None else True
    return SchoolResponse(
        school_id=db_school.school_id,
        school_name=db_school.school_name,
        school_code=db_school.school_code,
        address=db_school.address,
        phone=db_school.phone,
        email=db_school.email,
        is_active=is_active,
        created_by=db_school.created_by,
        created_at=db_school.created_at,
        updated_at=db_school.updated_at
    )


@router.post("/", response_model=SchoolResponse, status_code=status.HTTP_201_CREATED)
async def create_school(
    school_data: SchoolCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_super_admin_user)
):
    """Create a new school. Super Admin only."""
    try:
        school_service = SchoolService(db)
        db_school = school_service.create_school(school_data, current_user.user_id)
        return convert_school_to_response(db_school)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=SchoolListResponse)
async def get_schools(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    search: Optional[str] = Query(None, description="Search term"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get list of schools with pagination and filtering.
    Returns empty list on error to prevent frontend crashes.
    """
    try:
        skip = (page - 1) * size
        school_service = SchoolService(db)
        schools, total = school_service.get_schools(
            skip=skip,
            limit=size,
            search=search,
            is_active=is_active
        )
        
        pages = math.ceil(total / size) if total > 0 else 1
        
        # Convert schools to response format with error handling
        school_responses = []
        for school in schools:
            try:
                school_responses.append(convert_school_to_response(school))
            except Exception as e:
                import logging
                logging.error(f"Error converting school {school.school_id} to response: {str(e)}")
                # Skip this school if conversion fails
                continue
        
        return SchoolListResponse(
            schools=school_responses,
            total=total,
            page=page,
            size=size,
            pages=pages
        )
    except Exception as e:
        # Log the error for debugging but return empty list to prevent frontend crash
        import logging
        import traceback
        logging.error(f"Error fetching schools: {str(e)}")
        logging.error(traceback.format_exc())
        return SchoolListResponse(
            schools=[],
            total=0,
            page=page,
            size=size,
            pages=0
        )


@router.get("/{school_id}", response_model=SchoolResponse)
async def get_school(
    school_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get a specific school by ID."""
    try:
        school_service = SchoolService(db)
        school = school_service.get_school(school_id)
        
        if not school:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="School not found"
            )
        
        return convert_school_to_response(school)
    except HTTPException:
        raise
    except Exception as e:
        import logging
        logging.error(f"Error fetching school {school_id}: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch school"
        )


@router.put("/{school_id}", response_model=SchoolResponse)
async def update_school(
    school_id: int,
    school_data: SchoolUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_super_admin_user)
):
    """Update a school. Super Admin only."""
    school_service = SchoolService(db)
    school = school_service.update_school(school_id, school_data, current_user.user_id)
    
    if not school:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="School not found"
        )
    
    return convert_school_to_response(school)


@router.delete("/{school_id}", response_model=MessageResponse)
async def delete_school(
    school_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_super_admin_user)
):
    """Delete (deactivate) a school. Super Admin only."""
    school_service = SchoolService(db)
    success = school_service.delete_school(school_id, current_user.user_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="School not found"
        )
    
    return MessageResponse(
        message="School deactivated successfully",
        success=True
    )

