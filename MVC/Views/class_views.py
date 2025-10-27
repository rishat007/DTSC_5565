from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime


# Base class schema
class ClassBase(BaseModel):
    class_name: str
    class_code: str
    description: Optional[str] = None
    subject: Optional[str] = None
    grade_level: Optional[str] = None

    @validator('class_name')
    def class_name_must_be_valid(cls, v):
        if len(v.strip()) < 2:
            raise ValueError('Class name must be at least 2 characters long')
        if len(v) > 100:
            raise ValueError('Class name cannot be longer than 100 characters')
        return v.strip()

    @validator('class_code')
    def class_code_must_be_valid(cls, v):
        if len(v.strip()) < 2:
            raise ValueError('Class code must be at least 2 characters long')
        if len(v) > 20:
            raise ValueError('Class code cannot be longer than 20 characters')
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('Class code can only contain letters, numbers, hyphens, and underscores')
        return v.strip().upper()


# Schema for creating a class
class ClassCreate(ClassBase):
    teacher_ids: List[int]  # At least one teacher must be assigned
    student_ids: Optional[List[int]] = None  # Optional student assignments

    @validator('teacher_ids')
    def teacher_ids_must_not_be_empty(cls, v):
        if not v or len(v) == 0:
            raise ValueError('At least one teacher must be assigned to the class')
        return v

    @validator('student_ids')
    def student_ids_must_be_unique(cls, v):
        if v is not None:
            if len(v) != len(set(v)):
                raise ValueError('Student IDs must be unique')
        return v


# Schema for updating a class
class ClassUpdate(BaseModel):
    class_name: Optional[str] = None
    class_code: Optional[str] = None
    description: Optional[str] = None
    subject: Optional[str] = None
    grade_level: Optional[str] = None
    is_active: Optional[bool] = None
    teacher_ids: Optional[List[int]] = None
    student_ids: Optional[List[int]] = None

    @validator('class_name')
    def class_name_must_be_valid(cls, v):
        if v is not None:
            if len(v.strip()) < 2:
                raise ValueError('Class name must be at least 2 characters long')
            if len(v) > 100:
                raise ValueError('Class name cannot be longer than 100 characters')
            return v.strip()
        return v

    @validator('class_code')
    def class_code_must_be_valid(cls, v):
        if v is not None:
            if len(v.strip()) < 2:
                raise ValueError('Class code must be at least 2 characters long')
            if len(v) > 20:
                raise ValueError('Class code cannot be longer than 20 characters')
            if not v.replace('_', '').replace('-', '').isalnum():
                raise ValueError('Class code can only contain letters, numbers, hyphens, and underscores')
            return v.strip().upper()
        return v

    @validator('student_ids')
    def student_ids_must_be_unique(cls, v):
        if v is not None:
            if len(v) != len(set(v)):
                raise ValueError('Student IDs must be unique')
        return v


# Schema for teacher assignment
class TeacherAssignment(BaseModel):
    teacher_id: int
    is_primary: bool = False


# Schema for student assignment
class StudentAssignment(BaseModel):
    student_id: int
    is_active: bool = True


# Schema for class response
class ClassResponse(ClassBase):
    class_id: int
    created_by: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    teachers: List[dict] = []
    students: List[dict] = []

    class Config:
        from_attributes = True


# Schema for class list response
class ClassListResponse(BaseModel):
    classes: List[ClassResponse]
    total: int
    page: int
    size: int
    pages: int


# Schema for teacher's class students
class TeacherClassStudentResponse(BaseModel):
    student_id: int
    username: str
    email: str
    grade_level: Optional[str] = None
    enrolled_at: datetime
    is_active: bool
    class_info: dict

    class Config:
        from_attributes = True


# Schema for teacher's classes
class TeacherClassResponse(BaseModel):
    class_id: int
    class_name: str
    class_code: str
    subject: Optional[str] = None
    grade_level: Optional[str] = None
    is_primary: bool
    student_count: int
    created_at: datetime

    class Config:
        from_attributes = True


# Schema for student assignment to class
class ClassStudentAssignment(BaseModel):
    class_id: int
    student_ids: List[int]

    @validator('student_ids')
    def student_ids_must_be_unique(cls, v):
        if len(v) != len(set(v)):
            raise ValueError('Student IDs must be unique')
        return v


# Schema for teacher assignment to class
class ClassTeacherAssignment(BaseModel):
    class_id: int
    teacher_ids: List[int]
    primary_teacher_id: Optional[int] = None

    @validator('teacher_ids')
    def teacher_ids_must_not_be_empty(cls, v):
        if not v or len(v) == 0:
            raise ValueError('At least one teacher must be assigned')
        return v
