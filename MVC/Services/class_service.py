from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional, Dict, Any, Tuple
from datetime import datetime
from MVC.Models.user_models import Class, ClassTeacher, ClassStudent, User, Role
from MVC.Views.class_views import ClassCreate, ClassUpdate
from MVC.Services.audit_service import AuditService
import math


class ClassService:
    """Service class for class-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
        self.audit_service = AuditService(db)
    
    def get_class(self, class_id: int) -> Optional[Class]:
        """Get a class by ID."""
        return self.db.query(Class).filter(Class.class_id == class_id).first()
    
    def get_class_by_code(self, class_code: str) -> Optional[Class]:
        """Get a class by class code."""
        return self.db.query(Class).filter(Class.class_code == class_code).first()
    
    def get_classes(
        self, 
        skip: int = 0, 
        limit: int = 100, 
        search: Optional[str] = None,
        subject: Optional[str] = None,
        grade_level: Optional[str] = None,
        is_active: Optional[bool] = None,
        current_user: Optional[User] = None
    ) -> Tuple[List[Class], int]:
        """Get classes with pagination and filtering.
        
        Role-based filtering:
        - Super Admin: Can see all classes
        - School Admin (Admin): Can only see classes in their school
        - Other roles: No special filtering
        """
        query = self.db.query(Class)
        
        # Role-based access control
        if current_user and current_user.role:
            user_role = current_user.role.role_name
            
            # School Admin (Admin) can only see classes in their school
            if user_role == "Admin":
                if current_user.school_id:
                    query = query.filter(Class.school_id == current_user.school_id)
                else:
                    # If admin has no school_id, return empty (shouldn't happen, but safety check)
                    query = query.filter(Class.class_id == -1)  # Return no results
        
        # Apply filters
        if search:
            search_filter = or_(
                Class.class_name.ilike(f"%{search}%"),
                Class.class_code.ilike(f"%{search}%"),
                Class.description.ilike(f"%{search}%")
            )
            query = query.filter(search_filter)
        
        if subject:
            query = query.filter(Class.subject.ilike(f"%{subject}%"))
        
        if grade_level:
            query = query.filter(Class.grade_level == grade_level)
        
        if is_active is not None:
            query = query.filter(Class.is_active == is_active)
        
        # Get total count
        total = query.count()
        
        # Apply pagination
        classes = query.offset(skip).limit(limit).all()
        
        return classes, total
    
    def get_teacher_classes(
        self, 
        teacher_id: int,
        skip: int = 0, 
        limit: int = 100, 
        search: Optional[str] = None,
        subject: Optional[str] = None,
        grade_level: Optional[str] = None,
        is_active: Optional[bool] = None
    ) -> Tuple[List[Class], int]:
        """Get classes assigned to a specific teacher."""
        from MVC.Models.user_models import ClassTeacher
        
        # Start with classes that have this teacher assigned
        query = self.db.query(Class).join(ClassTeacher).filter(
            ClassTeacher.teacher_id == teacher_id
        )
        
        # Apply filters
        if search:
            search_filter = or_(
                Class.class_name.ilike(f"%{search}%"),
                Class.class_code.ilike(f"%{search}%"),
                Class.description.ilike(f"%{search}%")
            )
            query = query.filter(search_filter)
        
        if subject:
            query = query.filter(Class.subject.ilike(f"%{subject}%"))
        
        if grade_level:
            query = query.filter(Class.grade_level == grade_level)
        
        if is_active is not None:
            query = query.filter(Class.is_active == is_active)
        
        # Get total count
        total = query.count()
        
        # Apply pagination
        classes = query.offset(skip).limit(limit).all()
        
        return classes, total
    
    def create_class(self, class_data: ClassCreate, created_by: int) -> Class:
        """Create a new class with teachers and optional students."""
        # Check if class code already exists
        if self.get_class_by_code(class_data.class_code):
            raise ValueError("Class code already exists")
        
        # Validate teachers exist and are approved
        teachers = self.db.query(User).filter(
            and_(
                User.user_id.in_(class_data.teacher_ids),
                User.is_approved == True,
                User.role_id == self._get_teacher_role_id()
            )
        ).all()
        
        if len(teachers) != len(class_data.teacher_ids):
            raise ValueError("One or more teachers not found or not approved")
        
        # Validate students if provided
        students = []
        if class_data.student_ids:
            students = self.db.query(User).filter(
                and_(
                    User.user_id.in_(class_data.student_ids),
                    User.is_approved == True,
                    User.role_id == self._get_student_role_id()
                )
            ).all()
            
            if len(students) != len(class_data.student_ids):
                raise ValueError("One or more students not found or not approved")
        
        # Create the class
        db_class = Class(
            class_name=class_data.class_name,
            class_code=class_data.class_code,
            description=class_data.description,
            subject=class_data.subject,
            grade_level=class_data.grade_level,
            created_by=created_by
        )
        
        self.db.add(db_class)
        self.db.commit()
        self.db.refresh(db_class)
        
        # Assign teachers
        for i, teacher_id in enumerate(class_data.teacher_ids):
            class_teacher = ClassTeacher(
                class_id=db_class.class_id,
                teacher_id=teacher_id,
                is_primary=(i == 0)  # First teacher is primary
            )
            self.db.add(class_teacher)
        
        # Assign students if provided
        if class_data.student_ids:
            for student_id in class_data.student_ids:
                class_student = ClassStudent(
                    class_id=db_class.class_id,
                    student_id=student_id
                )
                self.db.add(class_student)
        
        self.db.commit()
        
        # Log the action
        self.audit_service.log_action(
            user_id=created_by,
            action="class_created",
            target_user=None,
            details={
                "class_id": db_class.class_id,
                "class_name": db_class.class_name,
                "teacher_count": len(class_data.teacher_ids),
                "student_count": len(class_data.student_ids) if class_data.student_ids else 0
            }
        )
        
        return db_class
    
    def update_class(self, class_id: int, class_update: ClassUpdate, updated_by: int) -> Optional[Class]:
        """Update a class."""
        db_class = self.get_class(class_id)
        if not db_class:
            return None
        
        # Check for class code conflicts if updating
        if class_update.class_code and class_update.class_code != db_class.class_code:
            existing_class = self.get_class_by_code(class_update.class_code)
            if existing_class and existing_class.class_id != class_id:
                raise ValueError("Class code already exists")
        
        # Update basic fields
        update_data = class_update.dict(exclude_unset=True, exclude={'teacher_ids', 'student_ids'})
        for field, value in update_data.items():
            setattr(db_class, field, value)
        
        # Update teachers if provided
        if class_update.teacher_ids is not None:
            # Remove existing teacher assignments
            self.db.query(ClassTeacher).filter(ClassTeacher.class_id == class_id).delete()
            
            # Validate new teachers
            teachers = self.db.query(User).filter(
                and_(
                    User.user_id.in_(class_update.teacher_ids),
                    User.is_approved == True,
                    User.role_id == self._get_teacher_role_id()
                )
            ).all()
            
            if len(teachers) != len(class_update.teacher_ids):
                raise ValueError("One or more teachers not found or not approved")
            
            # Add new teacher assignments
            for i, teacher_id in enumerate(class_update.teacher_ids):
                class_teacher = ClassTeacher(
                    class_id=class_id,
                    teacher_id=teacher_id,
                    is_primary=(i == 0)
                )
                self.db.add(class_teacher)
        
        # Update students if provided
        if class_update.student_ids is not None:
            # Remove existing student assignments
            self.db.query(ClassStudent).filter(ClassStudent.class_id == class_id).delete()
            
            # Validate new students
            students = self.db.query(User).filter(
                and_(
                    User.user_id.in_(class_update.student_ids),
                    User.is_approved == True,
                    User.role_id == self._get_student_role_id()
                )
            ).all()
            
            if len(students) != len(class_update.student_ids):
                raise ValueError("One or more students not found or not approved")
            
            # Add new student assignments
            for student_id in class_update.student_ids:
                class_student = ClassStudent(
                    class_id=class_id,
                    student_id=student_id
                )
                self.db.add(class_student)
        
        self.db.commit()
        self.db.refresh(db_class)
        
        # Log the action
        self.audit_service.log_action(
            user_id=updated_by,
            action="class_updated",
            target_user=None,
            details={
                "class_id": class_id,
                "changes": update_data
            }
        )
        
        return db_class
    
    def delete_class(self, class_id: int, deleted_by: int) -> bool:
        """Delete a class and all its assignments."""
        db_class = self.get_class(class_id)
        if not db_class:
            return False
        
        # Delete class (cascade will handle related records)
        self.db.delete(db_class)
        self.db.commit()
        
        # Log the action
        self.audit_service.log_action(
            user_id=deleted_by,
            action="class_deleted",
            target_user=None,
            details={
                "class_id": class_id,
                "class_name": db_class.class_name
            }
        )
        
        return True
    
    def get_teacher_classes(self, teacher_id: int) -> List[Class]:
        """Get all classes assigned to a teacher."""
        return self.db.query(Class).join(ClassTeacher).filter(
            and_(
                ClassTeacher.teacher_id == teacher_id,
                Class.is_active == True
            )
        ).all()
    
    def get_class_students(self, class_id: int) -> List[User]:
        """Get all students in a class."""
        return self.db.query(User).join(ClassStudent).filter(
            and_(
                ClassStudent.class_id == class_id,
                ClassStudent.is_active == True,
                User.is_approved == True
            )
        ).all()
    
    def get_teacher_students(self, teacher_id: int) -> List[Dict[str, Any]]:
        """Get all students assigned to a teacher across all their classes."""
        # Get all classes for the teacher
        classes = self.get_teacher_classes(teacher_id)
        
        students_data = []
        for class_obj in classes:
            students = self.get_class_students(class_obj.class_id)
            for student in students:
                students_data.append({
                    "student_id": student.user_id,
                    "username": student.username,
                    "email": student.email,
                    "grade_level": student.student_info.grade_level if student.student_info else None,
                    "enrolled_at": self._get_student_enrollment_date(class_obj.class_id, student.user_id),
                    "is_active": self._get_student_enrollment_status(class_obj.class_id, student.user_id),
                    "class_info": {
                        "class_id": class_obj.class_id,
                        "class_name": class_obj.class_name,
                        "class_code": class_obj.class_code,
                        "subject": class_obj.subject,
                        "grade_level": class_obj.grade_level
                    }
                })
        
        return students_data
    
    def get_class_statistics(self, current_user: Optional[User] = None) -> Dict[str, Any]:
        """Get class statistics for dashboard.
        
        Role-based filtering:
        - Super Admin: Can see all classes
        - School Admin (Admin): Can only see classes in their school
        """
        try:
            # Base query for classes
            class_query = self.db.query(Class)
            
            # Role-based access control
            if current_user and current_user.role:
                user_role = current_user.role.role_name
                
                # School Admin (Admin) can only see classes in their school
                if user_role == "Admin":
                    if current_user.school_id:
                        class_query = class_query.filter(Class.school_id == current_user.school_id)
                    else:
                        # If admin has no school_id, return empty (shouldn't happen, but safety check)
                        class_query = class_query.filter(Class.class_id == -1)
            
            total_classes = class_query.count()
            active_classes = class_query.filter(Class.is_active == True).count()
            
            # Count by subject (with same filtering)
            subject_counts = {}
            subjects = class_query.filter(Class.subject.isnot(None)).with_entities(Class.subject).distinct().all()
            for subject_tuple in subjects:
                if subject_tuple[0]:  # subject_tuple[0] is the actual subject value
                    count = class_query.filter(
                        and_(Class.subject == subject_tuple[0], Class.is_active == True)
                    ).count()
                    subject_counts[subject_tuple[0]] = count
            
            # Count by grade level (with same filtering)
            grade_counts = {}
            grades = class_query.filter(Class.grade_level.isnot(None)).with_entities(Class.grade_level).distinct().all()
            for grade_tuple in grades:
                if grade_tuple[0]:  # grade_tuple[0] is the actual grade value
                    count = class_query.filter(
                        and_(Class.grade_level == grade_tuple[0], Class.is_active == True)
                    ).count()
                    grade_counts[grade_tuple[0]] = count
            
            return {
                "total_classes": total_classes,
                "active_classes": active_classes,
                "subject_distribution": subject_counts,
                "grade_distribution": grade_counts
            }
        except Exception as e:
            # Return default values if database is not available
            return {
                "total_classes": 0,
                "active_classes": 0,
                "subject_distribution": {},
                "grade_distribution": {}
            }
    
    def _get_teacher_role_id(self) -> int:
        """Get the role ID for teachers."""
        role = self.db.query(Role).filter(Role.role_name == "Teacher").first()
        if not role:
            raise ValueError("Teacher role not found")
        return role.role_id
    
    def _get_student_role_id(self) -> int:
        """Get the role ID for students."""
        role = self.db.query(Role).filter(Role.role_name == "Student").first()
        if not role:
            raise ValueError("Student role not found")
        return role.role_id
    
    def _get_student_enrollment_date(self, class_id: int, student_id: int) -> Optional[datetime]:
        """Get the enrollment date for a student in a class."""
        enrollment = self.db.query(ClassStudent).filter(
            and_(
                ClassStudent.class_id == class_id,
                ClassStudent.student_id == student_id
            )
        ).first()
        return enrollment.enrolled_at if enrollment else None
    
    def _get_student_enrollment_status(self, class_id: int, student_id: int) -> bool:
        """Get the enrollment status for a student in a class."""
        enrollment = self.db.query(ClassStudent).filter(
            and_(
                ClassStudent.class_id == class_id,
                ClassStudent.student_id == student_id
            )
        ).first()
        return enrollment.is_active if enrollment else False
