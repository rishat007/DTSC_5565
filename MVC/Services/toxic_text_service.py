from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func
from typing import List, Optional, Dict, Any, Tuple
from datetime import datetime, timedelta
from MVC.Models.user_models import ToxicText, User, Class, ClassStudent
from MVC.Views.toxic_text_views import ToxicTextCreate, ToxicTextUpdate, ToxicTextResolve
from MVC.Services.audit_service import AuditService


class ToxicTextService:
    """Service class for toxic text-related business logic"""
    
    def __init__(self, db: Session):
        self.db = db
        self.audit_service = AuditService(db)
    
    def create_toxic_text(self, toxic_text: ToxicTextCreate, created_by: int) -> ToxicText:
        """Create a new toxic text record."""
        # Verify student exists and is approved
        student = self.db.query(User).filter(
            and_(
                User.user_id == toxic_text.student_id,
                User.is_approved == True,
                User.role_id == self._get_student_role_id()
            )
        ).first()
        
        if not student:
            raise ValueError("Student not found or not approved")
        
        # Verify class exists and is active
        class_obj = self.db.query(Class).filter(
            and_(
                Class.class_id == toxic_text.class_id,
                Class.is_active == True
            )
        ).first()
        
        if not class_obj:
            raise ValueError("Class not found or not active")
        
        # Verify student is enrolled in the class
        enrollment = self.db.query(ClassStudent).filter(
            and_(
                ClassStudent.class_id == toxic_text.class_id,
                ClassStudent.student_id == toxic_text.student_id,
                ClassStudent.is_active == True
            )
        ).first()
        
        if not enrollment:
            raise ValueError("Student is not enrolled in this class")
        
        # Create toxic text record
        db_toxic_text = ToxicText(
            student_id=toxic_text.student_id,
            class_id=toxic_text.class_id,
            toxic_data=toxic_text.toxic_data,
            severity_level=toxic_text.severity_level,
            notes=toxic_text.notes
        )
        
        self.db.add(db_toxic_text)
        self.db.commit()
        self.db.refresh(db_toxic_text)
        
        # Log the action
        self.audit_service.log_action(
            user_id=created_by,
            action="toxic_text_created",
            target_user=toxic_text.student_id,
            details={
                "toxic_text_id": db_toxic_text.toxic_id,
                "class_id": toxic_text.class_id,
                "severity": toxic_text.severity_level
            }
        )
        
        # Create notifications for teachers and parents
        try:
            from MVC.Services.notification_service import NotificationService
            notification_service = NotificationService(self.db)
            notification_service.create_toxic_text_notification(db_toxic_text)
        except Exception as e:
            print(f"Warning: Failed to create notification: {e}")
        
        return db_toxic_text
    
    def get_toxic_text(self, toxic_id: int) -> Optional[ToxicText]:
        """Get a toxic text by ID."""
        return self.db.query(ToxicText).filter(ToxicText.toxic_id == toxic_id).first()
    
    def get_toxic_texts(
        self,
        skip: int = 0,
        limit: int = 100,
        student_id: Optional[int] = None,
        class_id: Optional[int] = None,
        severity_level: Optional[str] = None,
        is_resolved: Optional[bool] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        current_user: Optional[User] = None
    ) -> Tuple[List[ToxicText], int]:
        """Get toxic texts with filtering and pagination.
        
        Role-based filtering:
        - Super Admin: Can see all toxic texts
        - School Admin (Admin): Can only see toxic texts from classes in their school
        - Other roles: No special filtering
        """
        query = self.db.query(ToxicText)
        
        # Role-based access control
        if current_user and current_user.role:
            user_role = current_user.role.role_name
            
            # School Admin (Admin) can only see toxic texts from classes in their school
            if user_role == "Admin":
                if current_user.school_id:
                    # Filter by classes in the admin's school
                    query = query.join(Class).filter(Class.school_id == current_user.school_id)
                else:
                    # If admin has no school_id, return empty (shouldn't happen, but safety check)
                    query = query.filter(ToxicText.toxic_id == -1)  # Return no results
        
        # Apply filters
        if student_id:
            query = query.filter(ToxicText.student_id == student_id)
        
        if class_id:
            query = query.filter(ToxicText.class_id == class_id)
        
        if severity_level:
            query = query.filter(ToxicText.severity_level == severity_level)
        
        if is_resolved is not None:
            query = query.filter(ToxicText.is_resolved == is_resolved)
        
        if start_date:
            query = query.filter(ToxicText.detected_at >= start_date)
        
        if end_date:
            query = query.filter(ToxicText.detected_at <= end_date)
        
        # Get total count
        total = query.count()
        
        # Apply pagination and ordering
        toxic_texts = query.order_by(ToxicText.detected_at.desc()).offset(skip).limit(limit).all()
        
        return toxic_texts, total
    
    def update_toxic_text(self, toxic_id: int, update_data: ToxicTextUpdate, updated_by: int) -> Optional[ToxicText]:
        """Update a toxic text record."""
        db_toxic_text = self.get_toxic_text(toxic_id)
        if not db_toxic_text:
            return None
        
        # Update fields
        update_dict = update_data.dict(exclude_unset=True)
        for field, value in update_dict.items():
            setattr(db_toxic_text, field, value)
        
        self.db.commit()
        self.db.refresh(db_toxic_text)
        
        # Log the action
        self.audit_service.log_action(
            user_id=updated_by,
            action="toxic_text_updated",
            target_user=db_toxic_text.student_id,
            details={
                "toxic_text_id": toxic_id,
                "changes": update_dict
            }
        )
        
        return db_toxic_text
    
    def resolve_toxic_text(self, toxic_id: int, resolve_data: ToxicTextResolve, resolved_by: int) -> Optional[ToxicText]:
        """Resolve a toxic text record."""
        db_toxic_text = self.get_toxic_text(toxic_id)
        if not db_toxic_text:
            return None
        
        # Update resolution status
        db_toxic_text.is_resolved = resolve_data.is_resolved
        db_toxic_text.resolved_by = resolved_by
        db_toxic_text.notes = resolve_data.notes
        
        if resolve_data.is_resolved:
            db_toxic_text.resolved_at = datetime.utcnow()
        
        self.db.commit()
        self.db.refresh(db_toxic_text)
        
        # Log the action
        self.audit_service.log_action(
            user_id=resolved_by,
            action="toxic_text_resolved" if resolve_data.is_resolved else "toxic_text_unresolved",
            target_user=db_toxic_text.student_id,
            details={
                "toxic_text_id": toxic_id,
                "is_resolved": resolve_data.is_resolved,
                "notes": resolve_data.notes
            }
        )
        
        return db_toxic_text
    
    def delete_toxic_text(self, toxic_id: int, deleted_by: int) -> bool:
        """Delete a toxic text record."""
        db_toxic_text = self.get_toxic_text(toxic_id)
        if not db_toxic_text:
            return False
        
        student_id = db_toxic_text.student_id
        
        self.db.delete(db_toxic_text)
        self.db.commit()
        
        # Log the action
        self.audit_service.log_action(
            user_id=deleted_by,
            action="toxic_text_deleted",
            target_user=student_id,
            details={"toxic_text_id": toxic_id}
        )
        
        return True
    
    def get_student_toxic_texts(self, student_id: int, limit: int = 50) -> List[ToxicText]:
        """Get toxic texts for a specific student."""
        return self.db.query(ToxicText).filter(
            ToxicText.student_id == student_id
        ).order_by(ToxicText.detected_at.desc()).limit(limit).all()
    
    def get_class_toxic_texts(self, class_id: int, limit: int = 100) -> List[ToxicText]:
        """Get toxic texts for a specific class."""
        return self.db.query(ToxicText).filter(
            ToxicText.class_id == class_id
        ).order_by(ToxicText.detected_at.desc()).limit(limit).all()
    
    def get_teacher_toxic_texts(self, teacher_id: int, limit: int = 100) -> List[ToxicText]:
        """Get toxic texts for classes taught by a teacher."""
        # Get classes taught by the teacher
        teacher_classes = self.db.query(Class).join(ClassStudent).filter(
            and_(
                ClassStudent.teacher_id == teacher_id,
                Class.is_active == True
            )
        ).all()
        
        class_ids = [c.class_id for c in teacher_classes]
        
        if not class_ids:
            return []
        
        return self.db.query(ToxicText).filter(
            ToxicText.class_id.in_(class_ids)
        ).order_by(ToxicText.detected_at.desc()).limit(limit).all()
    
    def get_toxic_text_statistics(self, class_id: Optional[int] = None, days: int = 30, current_user: Optional[User] = None) -> Dict[str, Any]:
        """Get toxic text statistics.
        
        Role-based filtering:
        - Super Admin: Can see all toxic texts
        - School Admin (Admin): Can only see toxic texts from classes in their school
        """
        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days)
            
            query = self.db.query(ToxicText).filter(ToxicText.detected_at >= cutoff_date)
            
            # Role-based access control
            if current_user and current_user.role:
                user_role = current_user.role.role_name
                
                # School Admin (Admin) can only see toxic texts from classes in their school
                if user_role == "Admin":
                    if current_user.school_id:
                        # Filter by classes in the admin's school
                        query = query.join(Class).filter(Class.school_id == current_user.school_id)
                    else:
                        # If admin has no school_id, return empty (shouldn't happen, but safety check)
                        query = query.filter(ToxicText.toxic_id == -1)
            
            if class_id:
                query = query.filter(ToxicText.class_id == class_id)
            
            # Get counts
            total_count = query.count()
            resolved_count = query.filter(ToxicText.is_resolved == True).count()
            unresolved_count = total_count - resolved_count
            
            # Get severity breakdown
            severity_breakdown = {}
            severity_levels = ['low', 'medium', 'high', 'critical']
            for level in severity_levels:
                count = query.filter(ToxicText.severity_level == level).count()
                severity_breakdown[level] = count
            
            # Get recent activity
            recent_toxic_texts = query.order_by(ToxicText.detected_at.desc()).limit(10).all()
            
            # Convert to dictionary format for the response
            recent_activity = []
            for tt in recent_toxic_texts:
                recent_activity.append({
                    "toxic_text_id": getattr(tt, "toxic_id", None),
                    "student_id": tt.student_id,
                    "class_id": tt.class_id,
                    "severity_level": tt.severity_level,
                    "is_resolved": tt.is_resolved,
                    "detected_at": tt.detected_at.isoformat() if tt.detected_at else None,
                    "resolved_at": tt.resolved_at.isoformat() if tt.resolved_at else None,
                    "resolved_by": tt.resolved_by,
                    "resolution_notes": getattr(tt, "notes", None)
                })
            
            return {
                "total_toxic_texts": total_count,
                "resolved_count": resolved_count,
                "unresolved_count": unresolved_count,
                "severity_breakdown": severity_breakdown,
                "recent_activity": recent_activity
            }
        except Exception as e:
            # Return default values if database is not available
            return {
                "total_toxic_texts": 0,
                "resolved_count": 0,
                "unresolved_count": 0,
                "severity_breakdown": {},
                "recent_activity": []
            }
    
    def get_student_toxic_summary(self, student_id: int) -> Dict[str, Any]:
        """Get toxic text summary for a student."""
        student = self.db.query(User).filter(User.user_id == student_id).first()
        if not student:
            raise ValueError("Student not found")
        
        # Get toxic texts for the student
        toxic_texts = self.get_student_toxic_texts(student_id)
        
        # Calculate statistics
        total_count = len(toxic_texts)
        unresolved_count = sum(1 for tt in toxic_texts if not tt.is_resolved)
        
        # Severity breakdown
        severity_breakdown = {}
        for tt in toxic_texts:
            severity = tt.severity_level or 'unknown'
            severity_breakdown[severity] = severity_breakdown.get(severity, 0) + 1
        
        return {
            "student_id": student_id,
            "student_name": student.username,
            "student_email": student.email,
            "total_toxic_texts": total_count,
            "unresolved_count": unresolved_count,
            "severity_breakdown": severity_breakdown,
            "recent_toxic_texts": toxic_texts[:5]  # Last 5 toxic texts
        }
    
    def get_class_toxic_summary(self, class_id: int) -> Dict[str, Any]:
        """Get toxic text summary for a class."""
        class_obj = self.db.query(Class).filter(Class.class_id == class_id).first()
        if not class_obj:
            raise ValueError("Class not found")
        
        # Get toxic texts for the class
        toxic_texts = self.get_class_toxic_texts(class_id)
        
        # Calculate statistics
        total_count = len(toxic_texts)
        unresolved_count = sum(1 for tt in toxic_texts if not tt.is_resolved)
        
        # Severity breakdown
        severity_breakdown = {}
        for tt in toxic_texts:
            severity = tt.severity_level or 'unknown'
            severity_breakdown[severity] = severity_breakdown.get(severity, 0) + 1
        
        # Get students with toxic texts
        students_with_toxic = {}
        for tt in toxic_texts:
            if tt.student_id not in students_with_toxic:
                students_with_toxic[tt.student_id] = {
                    "student_id": tt.student_id,
                    "student_name": tt.student.username,
                    "student_email": tt.student.email,
                    "count": 0,
                    "unresolved": 0
                }
            students_with_toxic[tt.student_id]["count"] += 1
            if not tt.is_resolved:
                students_with_toxic[tt.student_id]["unresolved"] += 1
        
        return {
            "class_id": class_id,
            "class_name": class_obj.class_name,
            "class_code": class_obj.class_code,
            "total_toxic_texts": total_count,
            "unresolved_count": unresolved_count,
            "severity_breakdown": severity_breakdown,
            "students_with_toxic_texts": list(students_with_toxic.values())
        }
    
    def _get_student_role_id(self) -> int:
        """Get the role ID for students."""
        from MVC.Models.user_models import Role
        role = self.db.query(Role).filter(Role.role_name == "Student").first()
        if not role:
            raise ValueError("Student role not found")
        return role.role_id
