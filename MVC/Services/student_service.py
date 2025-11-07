from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import Optional
from MVC.Models.user_models import Student, User, Role, Class
from MVC.Views.student_views import StudentCreate
from MVC.Services.audit_service import AuditService


class StudentService:
    """Service class for student-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
        self.audit_service = AuditService(db)
    
    def create_student(self, student: StudentCreate, created_by: int) -> Student:
        """Create a student record."""
        # Verify the user exists and is a student
        user = self.db.query(User).filter(User.user_id == student.student_id).first()
        if not user:
            raise ValueError("User not found")
        
        student_role = self.db.query(Role).filter(Role.role_name == "Student").first()
        if not student_role or user.role_id != student_role.role_id:
            raise ValueError("User is not a student")
        
        # Check if student record already exists
        existing_student = self.db.query(Student).filter(Student.student_id == student.student_id).first()
        if existing_student:
            raise ValueError("Student record already exists")
        
        # Verify class exists if class_id is provided
        if student.class_id:
            class_obj = self.db.query(Class).filter(
                and_(
                    Class.class_id == student.class_id,
                    Class.is_active == True
                )
            ).first()
            if not class_obj:
                raise ValueError("Class not found or not active")
        
        db_student = Student(
            student_id=student.student_id,
            grade_level=student.grade_level,
            parent_id=student.parent_id,
            teacher_id=student.teacher_id,
            class_id=student.class_id,  # Added class_id
            additional_info=student.additional_info
        )
        
        self.db.add(db_student)
        self.db.commit()
        self.db.refresh(db_student)
        
        # Log the action
        self.audit_service.log_action(
            user_id=created_by,
            action="student_created",
            target_user=student.student_id,
            details={
                "grade_level": student.grade_level,
                "class_id": student.class_id
            }
        )
        
        return db_student
    
    def get_students(self, skip: int = 0, limit: int = 100, current_user: Optional[User] = None) -> list[Student]:
        """Get list of students with pagination.
        
        Role-based filtering:
        - Super Admin: Can see all students
        - School Admin (Admin): Can only see students in their school
        - Other roles: No special filtering
        """
        from sqlalchemy.orm import joinedload
        
        query = self.db.query(Student).options(joinedload(Student.user))
        
        # Role-based access control
        if current_user and current_user.role:
            user_role = current_user.role.role_name
            
            # School Admin (Admin) can only see students in their school
            if user_role == "Admin":
                if current_user.school_id:
                    # Filter students by their user's school_id
                    # Join User table explicitly using the foreign key relationship
                    query = query.join(User, Student.student_id == User.user_id).filter(
                        User.school_id == current_user.school_id
                    )
                else:
                    # If admin has no school_id, return empty (shouldn't happen, but safety check)
                    query = query.filter(Student.student_id == -1)  # Return no results
        
        return query.offset(skip).limit(limit).all()
    
    def get_student_by_id(self, student_id: int) -> Optional[Student]:
        """Get a student by ID."""
        return self.db.query(Student).filter(Student.student_id == student_id).first()
    
    def get_students_by_teacher(self, teacher_id: int) -> list[Student]:
        """Get students associated with a teacher."""
        return self.db.query(Student).filter(Student.teacher_id == teacher_id).all()
    
    def get_students_by_parent(self, parent_id: int) -> list[Student]:
        """Get students associated with a parent."""
        return self.db.query(Student).filter(Student.parent_id == parent_id).all()
    
    def get_students_by_class(self, class_id: int) -> list[Student]:
        """Get students associated with a class."""
        return self.db.query(Student).filter(Student.class_id == class_id).all()
    
    def update_student(self, student_id: int, update_data: dict) -> Optional[Student]:
        """Update a student record."""
        student = self.get_student_by_id(student_id)
        if not student:
            return None
        
        for field, value in update_data.items():
            if hasattr(student, field):
                setattr(student, field, value)
        
        self.db.commit()
        self.db.refresh(student)
        
        return student
    
    def delete_student(self, student_id: int) -> bool:
        """Delete a student record."""
        student = self.get_student_by_id(student_id)
        if not student:
            return False
        
        self.db.delete(student)
        self.db.commit()
        
        return True
