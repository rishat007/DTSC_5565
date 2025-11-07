from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from MVC.Models.user_models import User, Class
from MVC.Views.class_views import (
    TeacherClassStudentResponse, TeacherClassResponse
)
from MVC.Views.user_views import MessageResponse
from MVC.Services.class_service import ClassService
from MVC.Utils.auth_utils import get_current_teacher_user, get_current_approved_user

router = APIRouter(prefix="/teacher", tags=["teacher-classes"])


@router.get("/classes", response_model=List[TeacherClassResponse])
async def get_teacher_classes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get all classes assigned to the current teacher.
    Returns empty list on error to prevent frontend crashes.
    """
    try:
        class_service = ClassService(db)
        classes = class_service.get_teacher_classes(current_user.user_id)
        
        result = []
        for class_obj in classes:
            try:
                # Count students in this class
                student_count = len(class_service.get_class_students(class_obj.class_id))
                
                # Check if teacher is primary
                is_primary = False
                for class_teacher in class_obj.class_teachers:
                    if class_teacher.teacher_id == current_user.user_id:
                        is_primary = class_teacher.is_primary
                        break
                
                result.append(TeacherClassResponse(
                    class_id=int(class_obj.class_id),  # Ensure integer type
                    class_name=class_obj.class_name,
                    class_code=class_obj.class_code,
                    subject=class_obj.subject,
                    grade_level=class_obj.grade_level,
                    is_primary=is_primary,
                    student_count=int(student_count),  # Ensure integer type
                    created_at=class_obj.created_at
                ))
            except Exception as e:
                import logging
                logging.error(f"Error processing class {class_obj.class_id}: {str(e)}")
                continue
        
        return result
    except Exception as e:
        import logging
        import traceback
        logging.error(f"Error fetching teacher classes: {str(e)}")
        logging.error(traceback.format_exc())
        return []


@router.get("/classes/{class_id}/students", response_model=List[TeacherClassStudentResponse])
async def get_class_students(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get students in a specific class. Teacher must be assigned to this class."""
    class_service = ClassService(db)
    
    # Check if teacher is assigned to this class
    teacher_classes = class_service.get_teacher_classes(current_user.user_id)
    class_ids = [c.class_id for c in teacher_classes]
    
    if class_id not in class_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this class"
        )
    
    # Get students in the class
    students = class_service.get_class_students(class_id)
    
    result = []
    for student in students:
        # Get enrollment info
        enrolled_at = class_service._get_student_enrollment_date(class_id, student.user_id)
        is_active = class_service._get_student_enrollment_status(class_id, student.user_id)
        
        # Get class info
        class_obj = class_service.get_class(class_id)
        
        result.append(TeacherClassStudentResponse(
            student_id=student.user_id,
            username=student.username,
            email=student.email,
            grade_level=student.student_info.grade_level if student.student_info else None,
            enrolled_at=enrolled_at,
            is_active=is_active,
            class_info={
                "class_id": class_obj.class_id,
                "class_name": class_obj.class_name,
                "class_code": class_obj.class_code,
                "subject": class_obj.subject,
                "grade_level": class_obj.grade_level
            }
        ))
    
    return result


@router.get("/students", response_model=List[TeacherClassStudentResponse])
async def get_all_teacher_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get all students assigned to the teacher across all their classes."""
    class_service = ClassService(db)
    students_data = class_service.get_teacher_students(current_user.user_id)
    
    result = []
    for student_data in students_data:
        result.append(TeacherClassStudentResponse(
            student_id=student_data["student_id"],
            username=student_data["username"],
            email=student_data["email"],
            grade_level=student_data["grade_level"],
            enrolled_at=student_data["enrolled_at"],
            is_active=student_data["is_active"],
            class_info=student_data["class_info"]
        ))
    
    return result


@router.get("/classes/{class_id}")
async def get_class_details(
    class_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get details of a specific class. Teacher must be assigned to this class."""
    class_service = ClassService(db)
    
    # Check if teacher is assigned to this class
    teacher_classes = class_service.get_teacher_classes(current_user.user_id)
    class_ids = [c.class_id for c in teacher_classes]
    
    if class_id not in class_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this class"
        )
    
    # Get class details
    class_obj = class_service.get_class(class_id)
    if not class_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class not found"
        )
    
    # Get students count
    students = class_service.get_class_students(class_id)
    
    # Check if teacher is primary
    is_primary = False
    for class_teacher in class_obj.class_teachers:
        if class_teacher.teacher_id == current_user.user_id:
            is_primary = class_teacher.is_primary
            break
    
    return {
        "class_id": class_obj.class_id,
        "class_name": class_obj.class_name,
        "class_code": class_obj.class_code,
        "description": class_obj.description,
        "subject": class_obj.subject,
        "grade_level": class_obj.grade_level,
        "is_primary": is_primary,
        "student_count": len(students),
        "is_active": class_obj.is_active,
        "created_at": class_obj.created_at,
        "updated_at": class_obj.updated_at
    }


@router.get("/statistics")
async def get_teacher_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_teacher_user)
):
    """Get statistics for the current teacher.
    Returns empty stats on error to prevent frontend crashes.
    """
    try:
        class_service = ClassService(db)
        
        # Get teacher's classes
        classes = class_service.get_teacher_classes(current_user.user_id)
        
        # Get all students across all classes
        all_students = class_service.get_teacher_students(current_user.user_id)
        
        # Count by class
        class_stats = {}
        for class_obj in classes:
            try:
                students = class_service.get_class_students(class_obj.class_id)
                class_stats[class_obj.class_name] = {
                    "class_id": class_obj.class_id,
                    "class_code": class_obj.class_code,
                    "subject": class_obj.subject,
                    "student_count": len(students)
                }
            except Exception as e:
                import logging
                logging.error(f"Error getting students for class {class_obj.class_id}: {str(e)}")
                continue
        
        # Count unique students (students can be in multiple classes)
        try:
            unique_students = len(set(student.get("student_id", student.get("student_id")) for student in all_students if isinstance(student, dict)))
        except Exception:
            unique_students = len(all_students) if isinstance(all_students, list) else 0
        
        return {
            "total_classes": len(classes),
            "total_students": len(all_students) if isinstance(all_students, list) else 0,
            "unique_students": unique_students,
            "class_breakdown": class_stats
        }
    except Exception as e:
        import logging
        import traceback
        logging.error(f"Error fetching teacher statistics: {str(e)}")
        logging.error(traceback.format_exc())
        return {
            "total_classes": 0,
            "total_students": 0,
            "unique_students": 0,
            "class_breakdown": {}
        }
