from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import Optional, List
import math

from database import get_db
from MVC.Models.user_models import User, Class
from MVC.Views.class_views import (
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    ClassStudentAssignment, ClassTeacherAssignment
)
from MVC.Views.user_views import MessageResponse
from MVC.Services.class_service import ClassService
from MVC.Utils.auth_utils import get_current_admin_user, get_current_approved_user, get_current_teacher_user

router = APIRouter(prefix="/classes", tags=["classes"])


def convert_class_to_response(db_class: Class) -> ClassResponse:
    """Convert Class model to ClassResponse format."""
    # Get teachers
    teachers = []
    for class_teacher in db_class.class_teachers:
        teachers.append({
            "teacher_id": class_teacher.teacher_id,
            "username": class_teacher.teacher.username,
            "email": class_teacher.teacher.email,
            "is_primary": class_teacher.is_primary,
            "assigned_at": class_teacher.assigned_at
        })
    
    # Get students
    students = []
    for class_student in db_class.class_students:
        students.append({
            "student_id": class_student.student_id,
            "username": class_student.student.username,
            "email": class_student.student.email,
            "enrolled_at": class_student.enrolled_at,
            "is_active": class_student.is_active
        })
    
    return ClassResponse(
        class_id=db_class.class_id,
        class_name=db_class.class_name,
        class_code=db_class.class_code,
        description=db_class.description,
        subject=db_class.subject,
        grade_level=db_class.grade_level,
        created_by=db_class.created_by,
        is_active=db_class.is_active,
        created_at=db_class.created_at,
        updated_at=db_class.updated_at,
        teachers=teachers,
        students=students
    )


@router.post("/", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_class(
    class_data: ClassCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Create a new class. Admin only."""
    try:
        class_service = ClassService(db)
        db_class = class_service.create_class(class_data, current_user.user_id)
        return convert_class_to_response(db_class)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=ClassListResponse)
async def get_classes(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    search: Optional[str] = Query(None, description="Search term for class name, code, or description"),
    subject: Optional[str] = Query(None, description="Filter by subject"),
    grade_level: Optional[str] = Query(None, description="Filter by grade level"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get list of classes with pagination and filtering. Admin only.
    
    Role-based access:
    - Super Admin: Can see all classes
    - School Admin (Admin): Can only see classes in their school
    """
    skip = (page - 1) * size
    class_service = ClassService(db)
    classes, total = class_service.get_classes(
        skip=skip,
        limit=size,
        search=search,
        subject=subject,
        grade_level=grade_level,
        is_active=is_active,
        current_user=current_user  # Pass current user for role-based filtering
    )
    
    pages = math.ceil(total / size) if total > 0 else 1
    
    return ClassListResponse(
        classes=[convert_class_to_response(class_obj) for class_obj in classes],
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/teacher/my-classes", response_model=ClassListResponse)
async def get_teacher_classes(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Page size"),
    search: Optional[str] = Query(None, description="Search term for class name, code, or description"),
    subject: Optional[str] = Query(None, description="Filter by subject"),
    grade_level: Optional[str] = Query(None, description="Filter by grade level"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get classes assigned to the current teacher."""
    skip = (page - 1) * size
    class_service = ClassService(db)
    
    # Get classes assigned to this teacher
    classes, total = class_service.get_teacher_classes(
        teacher_id=current_user.user_id,
        skip=skip,
        limit=size,
        search=search,
        subject=subject,
        grade_level=grade_level,
        is_active=is_active
    )
    
    pages = math.ceil(total / size) if total > 0 else 1
    
    return ClassListResponse(
        classes=[convert_class_to_response(class_obj) for class_obj in classes],
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/{class_id}", response_model=ClassResponse)
async def get_class(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get a specific class by ID. Admin only."""
    class_service = ClassService(db)
    db_class = class_service.get_class(class_id)
    
    if db_class is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    return convert_class_to_response(db_class)


@router.put("/{class_id}", response_model=ClassResponse)
async def update_class(
    class_id: int,
    class_update: ClassUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Update a class. Admin only."""
    try:
        class_service = ClassService(db)
        db_class = class_service.update_class(class_id, class_update, current_user.user_id)
        
        if db_class is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Class not found"
            )
        
        return convert_class_to_response(db_class)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{class_id}", response_model=MessageResponse)
async def delete_class(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Delete a class. Admin only."""
    class_service = ClassService(db)
    success = class_service.delete_class(class_id, current_user.user_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    return MessageResponse(message="Class deleted successfully", success=True)


@router.post("/{class_id}/assign-students", response_model=MessageResponse)
async def assign_students_to_class(
    class_id: int,
    assignment: ClassStudentAssignment,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Assign students to a class. Admin only."""
    try:
        class_service = ClassService(db)
        
        # Check if class exists
        db_class = class_service.get_class(class_id)
        if not db_class:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Class not found"
            )
        
        # Validate students
        from MVC.Models.user_models import User, Role
        students = db.query(User).filter(
            and_(
                User.user_id.in_(assignment.student_ids),
                User.is_approved == True,
                User.role_id == db.query(Role).filter(Role.role_name == "Student").first().role_id
            )
        ).all()
        
        if len(students) != len(assignment.student_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more students not found or not approved"
            )
        
        # Remove existing assignments
        from MVC.Models.user_models import ClassStudent
        db.query(ClassStudent).filter(ClassStudent.class_id == class_id).delete()
        
        # Add new assignments
        for student_id in assignment.student_ids:
            class_student = ClassStudent(
                class_id=class_id,
                student_id=student_id
            )
            db.add(class_student)
        
        db.commit()
        
        return MessageResponse(
            message=f"Successfully assigned {len(assignment.student_ids)} students to class",
            success=True
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )


@router.post("/{class_id}/assign-teachers", response_model=MessageResponse)
async def assign_teachers_to_class(
    class_id: int,
    assignment: ClassTeacherAssignment,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Assign teachers to a class. Admin only."""
    try:
        class_service = ClassService(db)
        
        # Check if class exists
        db_class = class_service.get_class(class_id)
        if not db_class:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Class not found"
            )
        
        # Validate teachers
        from MVC.Models.user_models import User, Role
        teachers = db.query(User).filter(
            and_(
                User.user_id.in_(assignment.teacher_ids),
                User.is_approved == True,
                User.role_id == db.query(Role).filter(Role.role_name == "Teacher").first().role_id
            )
        ).all()
        
        if len(teachers) != len(assignment.teacher_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more teachers not found or not approved"
            )
        
        # Remove existing assignments
        from MVC.Models.user_models import ClassTeacher
        db.query(ClassTeacher).filter(ClassTeacher.class_id == class_id).delete()
        
        # Add new assignments
        for i, teacher_id in enumerate(assignment.teacher_ids):
            is_primary = (teacher_id == assignment.primary_teacher_id) if assignment.primary_teacher_id else (i == 0)
            class_teacher = ClassTeacher(
                class_id=class_id,
                teacher_id=teacher_id,
                is_primary=is_primary
            )
            db.add(class_teacher)
        
        db.commit()
        
        return MessageResponse(
            message=f"Successfully assigned {len(assignment.teacher_ids)} teachers to class",
            success=True
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )


@router.get("/statistics/overview")
async def get_class_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    """Get class statistics for dashboard. Admin only.
    
    Role-based access:
    - Super Admin: Can see all class statistics
    - School Admin (Admin): Can only see statistics for classes in their school
    """
    class_service = ClassService(db)
    stats = class_service.get_class_statistics(current_user=current_user)
    return stats
