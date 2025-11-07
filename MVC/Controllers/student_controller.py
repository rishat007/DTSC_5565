from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from MVC.Models.user_models import User
from MVC.Views.student_views import StudentCreate, StudentResponse
from MVC.Views.user_views import UserCreate
from pydantic import BaseModel
from typing import Optional, Dict, Any
from MVC.Services.student_service import StudentService
from MVC.Services.user_service import UserService
from MVC.Utils.auth_utils import get_current_teacher_or_parent_user, get_current_approved_user, get_current_admin_user

# Schema for complete student creation
class StudentCreateComplete(BaseModel):
    email: str
    username: str
    password: str
    grade_level: Optional[str] = None
    parent_id: Optional[int] = None
    teacher_id: Optional[int] = None
    class_id: Optional[int] = None  # Added class_id
    additional_info: Optional[Dict[str, Any]] = None


# Custom dependency for student creation (Admin, Teacher, or Parent)
def get_current_admin_teacher_or_parent_user(current_user: User = Depends(get_current_approved_user)) -> User:
    """Get current user who can create students (Admin, Teacher, or Parent)."""
    if not current_user.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User role not found"
        )
    
    role_name = current_user.role.role_name
    if role_name not in ["Admin", "Teacher", "Parent"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin, Teacher, or Parent access required"
        )
    
    return current_user


router = APIRouter(prefix="/students", tags=["students"])


@router.post("/create", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student_complete(
    student_data: StudentCreateComplete,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_teacher_or_parent_user)
):
    """Create a student with user account and student record in one step."""
    try:
        # Create user data
        user_create = UserCreate(
            email=student_data.email,
            username=student_data.username,
            password=student_data.password,
            role_id=4  # Student role
        )
        
        # Create the user first
        user_service = UserService(db)
        db_user, approval_request = user_service.create_user_with_approval(
            user=user_create,
            created_by=current_user.user_id
        )
        
        # Create the student record
        student_create = StudentCreate(
            student_id=db_user.user_id,
            grade_level=student_data.grade_level,
            parent_id=student_data.parent_id,
            teacher_id=student_data.teacher_id,
            class_id=student_data.class_id,  # Added class_id
            additional_info=student_data.additional_info
        )
        
        student_service = StudentService(db)
        db_student = student_service.create_student(student_create, current_user.user_id)
        
        # Convert to response format with class info
        response_data = {
            "student_id": db_student.student_id,
            "grade_level": db_student.grade_level,
            "parent_id": db_student.parent_id,
            "teacher_id": db_student.teacher_id,
            "class_id": db_student.class_id,
            "additional_info": db_student.additional_info,
            "user": {
                "user_id": db_user.user_id,
                "username": db_user.username,
                "email": db_user.email,
                "is_approved": db_user.is_approved
            },
            "class_info": None
        }
        
        # Add class info if class_id exists
        if db_student.class_id:
            from MVC.Services.class_service import ClassService
            class_service = ClassService(db)
            class_obj = class_service.get_class(db_student.class_id)
            if class_obj:
                response_data["class_info"] = {
                    "class_id": class_obj.class_id,
                    "class_name": class_obj.class_name,
                    "class_code": class_obj.class_code
                }
        
        return StudentResponse(**response_data)
        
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
    current_user: User = Depends(get_current_admin_teacher_or_parent_user)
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
    """Get list of students.
    
    Role-based access:
    - Super Admin: Can see all students
    - School Admin (Admin): Can only see students in their school
    """
    try:
        student_service = StudentService(db)
        students = student_service.get_students(skip=skip, limit=limit, current_user=current_user)
        
        # Convert students to response format
        student_responses = []
        for student in students:
            try:
                response_data = {
                    "student_id": int(student.student_id) if student.student_id else None,  # Ensure integer type
                    "grade_level": student.grade_level,
                    "parent_id": int(student.parent_id) if student.parent_id else None,  # Ensure integer type
                    "teacher_id": int(student.teacher_id) if student.teacher_id else None,  # Ensure integer type
                    "class_id": int(student.class_id) if student.class_id else None,  # Ensure integer type
                    "additional_info": student.additional_info,
                    "user": {
                        "user_id": student.user.user_id,
                        "username": student.user.username,
                        "email": student.user.email,
                        "is_approved": student.user.is_approved
                    } if student.user else None,
                    "class_info": None
                }
                
                # Add class info if class_id exists
                if student.class_id and hasattr(student, 'class_obj') and student.class_obj:
                    response_data["class_info"] = {
                        "class_id": int(student.class_obj.class_id),  # Ensure integer type
                        "class_name": student.class_obj.class_name,
                        "class_code": student.class_obj.class_code
                    }
                
                student_responses.append(StudentResponse(**response_data))
            except Exception as e:
                import logging
                logging.error(f"Error converting student {student.student_id} to response: {str(e)}")
                continue  # Skip this student if conversion fails
        
        return student_responses
    except Exception as e:
        import logging
        import traceback
        logging.error(f"Error fetching students: {str(e)}")
        logging.error(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error loading students: {str(e)}"
        )


@router.get("/teacher/{teacher_id}", response_model=List[StudentResponse])
async def get_students_by_teacher(
    teacher_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get students associated with a teacher."""
    student_service = StudentService(db)
    students = student_service.get_students_by_teacher(teacher_id)
    
    # Convert students to response format
    student_responses = []
    for student in students:
        response_data = {
            "student_id": int(student.student_id) if student.student_id else None,  # Ensure integer type
            "grade_level": student.grade_level,
            "parent_id": int(student.parent_id) if student.parent_id else None,  # Ensure integer type
            "teacher_id": int(student.teacher_id) if student.teacher_id else None,  # Ensure integer type
            "class_id": int(student.class_id) if student.class_id else None,  # Ensure integer type
            "additional_info": student.additional_info,
            "user": {
                "user_id": student.user.user_id,
                "username": student.user.username,
                "email": student.user.email,
                "is_approved": student.user.is_approved
            } if student.user else None,
            "class_info": None
        }
        
        # Add class info if class_id exists
        if student.class_id and hasattr(student, 'class_obj') and student.class_obj:
            response_data[            "class_info"] = {
                "class_id": int(student.class_obj.class_id),  # Ensure integer type
                "class_name": student.class_obj.class_name,
                "class_code": student.class_obj.class_code
            }
        
        student_responses.append(StudentResponse(**response_data))
    
    return student_responses


@router.get("/parent/{parent_id}", response_model=List[StudentResponse])
async def get_students_by_parent(
    parent_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get students associated with a parent."""
    student_service = StudentService(db)
    students = student_service.get_students_by_parent(parent_id)
    
    # Convert students to response format
    student_responses = []
    for student in students:
        response_data = {
            "student_id": int(student.student_id) if student.student_id else None,  # Ensure integer type
            "grade_level": student.grade_level,
            "parent_id": int(student.parent_id) if student.parent_id else None,  # Ensure integer type
            "teacher_id": int(student.teacher_id) if student.teacher_id else None,  # Ensure integer type
            "class_id": int(student.class_id) if student.class_id else None,  # Ensure integer type
            "additional_info": student.additional_info,
            "user": {
                "user_id": student.user.user_id,
                "username": student.user.username,
                "email": student.user.email,
                "is_approved": student.user.is_approved
            } if student.user else None,
            "class_info": None
        }
        
        # Add class info if class_id exists
        if student.class_id and hasattr(student, 'class_obj') and student.class_obj:
            response_data[            "class_info"] = {
                "class_id": int(student.class_obj.class_id),  # Ensure integer type
                "class_name": student.class_obj.class_name,
                "class_code": student.class_obj.class_code
            }
        
        student_responses.append(StudentResponse(**response_data))
    
    return student_responses


@router.get("/class/{class_id}", response_model=List[StudentResponse])
async def get_students_by_class(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_approved_user)
):
    """Get students associated with a class."""
    student_service = StudentService(db)
    students = student_service.get_students_by_class(class_id)
    
    # Convert students to response format
    student_responses = []
    for student in students:
        response_data = {
            "student_id": int(student.student_id) if student.student_id else None,  # Ensure integer type
            "grade_level": student.grade_level,
            "parent_id": int(student.parent_id) if student.parent_id else None,  # Ensure integer type
            "teacher_id": int(student.teacher_id) if student.teacher_id else None,  # Ensure integer type
            "class_id": int(student.class_id) if student.class_id else None,  # Ensure integer type
            "additional_info": student.additional_info,
            "user": {
                "user_id": student.user.user_id,
                "username": student.user.username,
                "email": student.user.email,
                "is_approved": student.user.is_approved
            } if student.user else None,
            "class_info": None
        }
        
        # Add class info if class_id exists
        if student.class_id and hasattr(student, 'class_obj') and student.class_obj:
            response_data[            "class_info"] = {
                "class_id": int(student.class_obj.class_id),  # Ensure integer type
                "class_name": student.class_obj.class_name,
                "class_code": student.class_obj.class_code
            }
        
        student_responses.append(StudentResponse(**response_data))
    
    return student_responses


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
    
    # Convert student to response format
    response_data = {
        "student_id": student.student_id,
        "grade_level": student.grade_level,
        "parent_id": student.parent_id,
        "teacher_id": student.teacher_id,
        "class_id": student.class_id,
        "additional_info": student.additional_info,
        "user": {
            "user_id": student.user.user_id,
            "username": student.user.username,
            "email": student.user.email,
            "is_approved": student.user.is_approved
        } if student.user else None,
        "class_info": None
    }
    
    # Add class info if class_id exists
    if student.class_id and hasattr(student, 'class_obj') and student.class_obj:
        response_data[            "class_info"] = {
                "class_id": int(student.class_obj.class_id),  # Ensure integer type
                "class_name": student.class_obj.class_name,
                "class_code": student.class_obj.class_code
            }
    
    return StudentResponse(**response_data)
