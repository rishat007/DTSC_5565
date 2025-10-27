from pydantic import BaseModel
from typing import Optional, Dict, Any


# Student schemas
class StudentBase(BaseModel):
    grade_level: Optional[str] = None
    parent_id: Optional[int] = None
    teacher_id: Optional[int] = None
    class_id: Optional[int] = None  # Added class_id
    additional_info: Optional[Dict[str, Any]] = None


class StudentCreate(StudentBase):
    student_id: int  # This should be the user_id


class StudentResponse(StudentBase):
    student_id: int
    user: Optional[dict] = None  # Will be populated with user data
    class_info: Optional[dict] = None  # Will be populated with class data

    class Config:
        from_attributes = True
