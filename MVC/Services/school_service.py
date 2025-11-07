from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from MVC.Models.user_models import School, User
from MVC.Views.school_views import SchoolCreate, SchoolUpdate
from MVC.Services.audit_service import AuditService
import math


class SchoolService:
    """Service class for school-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
        try:
            self.audit_service = AuditService(db)
        except Exception:
            # If audit service fails to initialize, set to None
            # We'll handle this in methods that use it
            self.audit_service = None
    
    def get_school(self, school_id: int) -> Optional[School]:
        """Get a school by ID."""
        return self.db.query(School).filter(School.school_id == school_id).first()
    
    def get_school_by_code(self, school_code: str) -> Optional[School]:
        """Get a school by code."""
        return self.db.query(School).filter(School.school_code == school_code).first()
    
    def get_schools(
        self, 
        skip: int = 0, 
        limit: int = 100,
        search: Optional[str] = None,
        is_active: Optional[bool] = None
    ) -> tuple[List[School], int]:
        """Get list of schools with pagination and filtering."""
        try:
            query = self.db.query(School)
            
            if search:
                search_pattern = f"%{search}%"
                # Build filter conditions - handle nullable email field
                conditions = [
                    School.school_name.ilike(search_pattern),
                    School.school_code.ilike(search_pattern)
                ]
                # Add email filter (email can be None, but ilike works with None)
                conditions.append(School.email.ilike(search_pattern))
                
                query = query.filter(or_(*conditions))
            
            # Filter by is_active status
            # When is_active is None (not filtered), return all schools
            # When is_active is True, return only active schools
            # When is_active is False, return only inactive schools
            if is_active is not None:
                query = query.filter(School.is_active == is_active)
            
            # Get total count before pagination
            total = query.count()
            
            # Apply ordering and pagination
            schools = query.order_by(School.school_name).offset(skip).limit(limit).all()
            
            return schools, total
        except Exception as e:
            # Log error with full details for debugging
            import logging
            import traceback
            logging.error(f"Error in get_schools: {str(e)}")
            logging.error(traceback.format_exc())
            # Return empty result to prevent frontend crash
            return [], 0
    
    def create_school(self, school_data: SchoolCreate, created_by: int) -> School:
        """Create a new school."""
        # Check if school code already exists
        existing = self.get_school_by_code(school_data.school_code)
        if existing:
            raise ValueError(f"School code '{school_data.school_code}' already exists")
        
        school = School(
            school_name=school_data.school_name,
            school_code=school_data.school_code,
            address=school_data.address,
            phone=school_data.phone,
            email=school_data.email,
            created_by=created_by
        )
        
        self.db.add(school)
        self.db.commit()
        self.db.refresh(school)
        
        # Audit log (if audit service is available)
        if self.audit_service:
            try:
                self.audit_service.log_action(
                    user_id=created_by,
                    action="create_school",
                    target_user=None,
                    details={"school_id": school.school_id, "school_code": school.school_code}
                )
            except Exception:
                # If audit logging fails, continue anyway
                pass
        
        return school
    
    def update_school(self, school_id: int, school_data: SchoolUpdate, updated_by: int) -> Optional[School]:
        """Update a school."""
        school = self.get_school(school_id)
        if not school:
            return None
        
        if school_data.school_name is not None:
            school.school_name = school_data.school_name
        if school_data.address is not None:
            school.address = school_data.address
        if school_data.phone is not None:
            school.phone = school_data.phone
        if school_data.email is not None:
            school.email = school_data.email
        if school_data.is_active is not None:
            school.is_active = school_data.is_active
        
        self.db.commit()
        self.db.refresh(school)
        
        # Audit log (if audit service is available)
        if self.audit_service:
            try:
                self.audit_service.log_action(
                    user_id=updated_by,
                    action="update_school",
                    target_user=None,
                    details={"school_id": school_id}
                )
            except Exception:
                # If audit logging fails, continue anyway
                pass
        
        return school
    
    def delete_school(self, school_id: int, deleted_by: int) -> bool:
        """Delete (deactivate) a school."""
        school = self.get_school(school_id)
        if not school:
            return False
        
        # Soft delete - set is_active to False
        school.is_active = False
        self.db.commit()
        
        # Audit log (if audit service is available)
        if self.audit_service:
            try:
                self.audit_service.log_action(
                    user_id=deleted_by,
                    action="delete_school",
                    target_user=None,
                    details={"school_id": school_id}
                )
            except Exception:
                # If audit logging fails, continue anyway
                pass
        
        return True

