from pydantic import BaseModel, validator
from typing import Optional, Dict, Any, List
from datetime import datetime


# Base toxic text schema
class ToxicTextBase(BaseModel):
    student_id: int
    class_id: int
    toxic_data: Dict[str, Any]
    severity_level: Optional[str] = None
    notes: Optional[str] = None

    @validator('severity_level')
    def severity_must_be_valid(cls, v):
        if v is not None and v not in ['low', 'medium', 'high', 'critical']:
            raise ValueError('Severity level must be low, medium, high, or critical')
        return v

    @validator('toxic_data')
    def toxic_data_must_be_dict(cls, v):
        if not isinstance(v, dict):
            raise ValueError('Toxic data must be a dictionary/JSON object')
        return v


# Schema for creating a toxic text record
class ToxicTextCreate(ToxicTextBase):
    pass


# Schema for updating a toxic text record
class ToxicTextUpdate(BaseModel):
    severity_level: Optional[str] = None
    is_resolved: Optional[bool] = None
    notes: Optional[str] = None

    @validator('severity_level')
    def severity_must_be_valid(cls, v):
        if v is not None and v not in ['low', 'medium', 'high', 'critical']:
            raise ValueError('Severity level must be low, medium, high, or critical')
        return v


# Schema for resolving a toxic text record
class ToxicTextResolve(BaseModel):
    is_resolved: bool = True
    notes: Optional[str] = None

    @validator('notes')
    def notes_must_have_content(cls, v):
        if v is not None and len(v.strip()) < 3:
            raise ValueError('Notes must be at least 3 characters long if provided')
        return v


# Schema for toxic text response
class ToxicTextResponse(ToxicTextBase):
    toxic_id: int
    detected_at: datetime
    is_resolved: bool
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[int] = None
    student_info: Optional[dict] = None
    class_info: Optional[dict] = None

    class Config:
        from_attributes = True


# Schema for toxic text list response
class ToxicTextListResponse(BaseModel):
    toxic_texts: List[ToxicTextResponse]
    total: int
    page: int
    size: int
    pages: int


# Schema for toxic text statistics
class ToxicTextStatistics(BaseModel):
    total_toxic_texts: int
    resolved_count: int
    unresolved_count: int
    severity_breakdown: Dict[str, int]
    recent_activity: List[Dict[str, Any]]


# Schema for student toxic text summary
class StudentToxicTextSummary(BaseModel):
    student_id: int
    student_name: str
    student_email: str
    total_toxic_texts: int
    unresolved_count: int
    severity_breakdown: Dict[str, int]
    recent_toxic_texts: List[ToxicTextResponse]


# Schema for class toxic text summary
class ClassToxicTextSummary(BaseModel):
    class_id: int
    class_name: str
    class_code: str
    total_toxic_texts: int
    unresolved_count: int
    severity_breakdown: Dict[str, int]
    students_with_toxic_texts: List[StudentToxicTextSummary]


# Schema for browser extension data submission
class BrowserExtensionData(BaseModel):
    student_id: int
    class_id: int
    toxic_data: Dict[str, Any]
    severity_level: Optional[str] = None
    timestamp: Optional[datetime] = None

    @validator('toxic_data')
    def toxic_data_must_contain_required_fields(cls, v):
        required_fields = ['text', 'url', 'timestamp']
        for field in required_fields:
            if field not in v:
                raise ValueError(f'Toxic data must contain {field} field')
        return v

    @validator('severity_level')
    def severity_must_be_valid(cls, v):
        if v is not None and v not in ['low', 'medium', 'high', 'critical']:
            raise ValueError('Severity level must be low, medium, high, or critical')
        return v
