from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from MVC.Models.user_models import User
from MVC.Views.student_views import StudentCreate, StudentResponse
from MVC.Views.user_views import UserCreate
from MVC.Services.student_service import StudentService
from MVC.Services.user_service import UserService
from MVC.Utils.auth_utils import get_current_teacher_or_parent_user, get_current_approved_user

router = APIRouter(prefix="/students", tags=["students"])


@router.post("/create", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student_complete(
    user_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_or_parent_user)
):
    """Create a student with user account and student record in one step."""
    try:
        # Extract user data and student data
        user_create = UserCreate(
            email=user_data["email"],
            username=user_data["username"],
            password=user_data["password"],
            role_id=4  # Student role
        )
        
        student_data = user_data.get("student_info", {})
        
        # Create the user first
        user_service = UserService(db)
        db_user, approval_request = user_service.create_user_with_approval(
            user=user_create,
            created_by=current_user.user_id
        )
        
        # Create the student record
        student_create = StudentCreate(
            student_id=db_user.user_id,
            grade_level=student_data.get("grade_level"),
            parent_id=student_data.get("parent_id"),
            teacher_id=student_data.get("teacher_id"),
            additional_info=student_data.get("additional_info")
        )
        
        student_service = StudentService(db)
        db_student = student_service.create_student(student_create, current_user.user_id)
        
        return StudentResponse.from_orm(db_student)
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/health")
async def test_student_endpoint():
    """Test endpoint to verify student routes are working."""
    return {"message": "Student endpoint is working!", "status": "success"}


@router.post("/", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student_record(
    student: StudentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_or_parent_user)
):
    """Create a student record. Teachers and Parents only."""
    try:
        student_service = StudentService(db)
        db_student = student_service.create_student(student, current_user.user_id)
        return StudentResponse.from_orm(db_student)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=List[StudentResponse])
async def get_students(
    skip: int = Query(0, ge=0, description="Number of students to skip"),
    limit: int = Query(100, ge=1, le=100, description="Maximum number of students to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get list of students."""
    student_service = StudentService(db)
    students = student_service.get_students(skip=skip, limit=limit)
    return [StudentResponse.from_orm(student) for student in students]


@router.get("/teacher/{teacher_id}", response_model=List[StudentResponse])
async def get_students_by_teacher(
    teacher_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get students associated with a teacher."""
    student_service = StudentService(db)
    students = student_service.get_students_by_teacher(teacher_id)
    return [StudentResponse.from_orm(student) for student in students]


@router.get("/parent/{parent_id}", response_model=List[StudentResponse])
async def get_students_by_parent(
    parent_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get students associated with a parent."""
    student_service = StudentService(db)
    students = student_service.get_students_by_parent(parent_id)
    return [StudentResponse.from_orm(student) for student in students]


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get a specific student by ID."""
    student_service = StudentService(db)
    student = student_service.get_student_by_id(student_id)
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    return StudentResponse.from_orm(student)
