from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, distinct
from typing import List, Optional
from database import get_db
from MVC.Models.user_models import Class, Student, User, ClassStudent
from pydantic import BaseModel

router = APIRouter(prefix="/extension", tags=["extension"])


class SchoolOption(BaseModel):
    school_code: str
    school_name: str


class ClassOption(BaseModel):
    class_id: int
    class_code: str
    class_name: str
    school_code: Optional[str] = None


class StudentOption(BaseModel):
    student_id: int
    student_name: str
    username: str
    email: str


@router.get("/schools", response_model=List[SchoolOption])
async def get_schools(
    db: Session = Depends(get_db)
):
    """Get list of active schools.
    Defensive: never raise 500 - return [] if anything goes wrong.
    """
    try:
        from MVC.Models.user_models import School
        schools = db.query(School).filter(School.is_active == True).order_by(School.school_name).all()
        return [
            SchoolOption(school_code=s.school_code, school_name=s.school_name)
            for s in schools
        ]
    except Exception:
        # Avoid breaking the extension UI; return empty list on server-side issues
        return []


@router.get("/classes", response_model=List[ClassOption])
async def get_classes_for_extension(
    school_code: Optional[str] = Query(None, description="Filter by school code"),
    db: Session = Depends(get_db)
):
    """Get list of active classes, optionally filtered by school code."""
    from MVC.Models.user_models import School
    from sqlalchemy.orm import joinedload
    
    try:
        query = db.query(Class).options(joinedload(Class.school)).filter(Class.is_active == True)
    
        if school_code:
            # Find school by code and filter classes by school_id
            school = db.query(School).filter(School.school_code == school_code.upper()).first()
            if school:
                query = query.filter(Class.school_id == school.school_id)
            else:
                return []
    
        classes = query.order_by(Class.class_code).all()
    
        result = []
        for cls in classes:
            school_code_value = cls.school.school_code if cls.school else None
            result.append(ClassOption(
                class_id=cls.class_id,
                class_code=cls.class_code,
                class_name=cls.class_name,
                school_code=school_code_value
            ))
        return result
    except Exception:
        return []


@router.get("/students/{class_id}", response_model=List[StudentOption])
async def get_students_for_class(
    class_id: int,
    db: Session = Depends(get_db)
):
    """Get list of students for a specific class."""
    # Get students through ClassStudent relationship
    try:
        class_students = db.query(ClassStudent).filter(
            ClassStudent.class_id == class_id,
            ClassStudent.is_active == True
        ).all()
        students = []
        for cs in class_students:
            user = db.query(User).filter(User.user_id == cs.student_id).first()
            if user:
                students.append(StudentOption(
                    student_id=user.user_id,
                    student_name=f"{user.first_name or ''} {user.last_name or ''}".strip() or user.username,
                    username=user.username,
                    email=user.email
                ))
        return students
    except Exception:
        return []

