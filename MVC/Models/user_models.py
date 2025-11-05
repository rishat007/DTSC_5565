from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base


class Role(Base):
    __tablename__ = "roles"

    role_id = Column(Integer, primary_key=True, index=True)
    role_name = Column(String(20), unique=True, nullable=False)

    # Relationship
    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(Text, nullable=False)
    role_id = Column(Integer, ForeignKey("roles.role_id"), nullable=False)
    created_by = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    is_approved = Column(Boolean, default=False)
    profile_picture = Column(String(255), nullable=True)  # URL or path to profile picture
    first_name = Column(String(50), nullable=True)
    last_name = Column(String(50), nullable=True)
    phone = Column(String(20), nullable=True)
    bio = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    role = relationship("Role", back_populates="users")
    creator = relationship("User", remote_side=[user_id], backref="created_users")
    approval_requests = relationship("ApprovalRequest", foreign_keys="ApprovalRequest.user_id", back_populates="user")
    requested_approvals = relationship("ApprovalRequest", foreign_keys="ApprovalRequest.requested_by", back_populates="requester")
    reviewed_approvals = relationship("ApprovalRequest", foreign_keys="ApprovalRequest.reviewed_by", back_populates="reviewer")
    student_info = relationship("Student", back_populates="user", uselist=False, foreign_keys="Student.student_id")
    audit_logs = relationship("AuditLog", back_populates="user", foreign_keys="AuditLog.user_id")


class ApprovalRequest(Base):
    __tablename__ = "approval_requests"

    request_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    requested_action = Column(String(20), nullable=False)  # 'create', 'edit', 'delete'
    details = Column(JSON, nullable=True)  # Store change details
    status = Column(String(20), default='pending')  # 'pending', 'approved', 'rejected'
    requested_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    reviewed_by = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="approval_requests")
    requester = relationship("User", foreign_keys=[requested_by], back_populates="requested_approvals")
    reviewer = relationship("User", foreign_keys=[reviewed_by], back_populates="reviewed_approvals")


class Student(Base):
    __tablename__ = "students"

    student_id = Column(Integer, ForeignKey("users.user_id"), primary_key=True)
    grade_level = Column(String(20), nullable=True)
    parent_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    teacher_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    class_id = Column(Integer, ForeignKey("classes.class_id"), nullable=True)  # Added class_id
    additional_info = Column(JSON, nullable=True)

    # Relationships
    user = relationship("User", back_populates="student_info", foreign_keys=[student_id])
    parent = relationship("User", foreign_keys=[parent_id], backref="children")
    teacher = relationship("User", foreign_keys=[teacher_id], backref="students")
    class_obj = relationship("Class", foreign_keys=[class_id], backref="students")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    action = Column(String(50), nullable=False)
    target_user = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    details = Column(JSON, nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="audit_logs")
    target = relationship("User", foreign_keys=[target_user], backref="audit_targets")


class Class(Base):
    __tablename__ = "classes"

    class_id = Column(Integer, primary_key=True, index=True)
    class_name = Column(String(100), nullable=False)
    class_code = Column(String(20), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    subject = Column(String(100), nullable=True)
    grade_level = Column(String(20), nullable=True)
    created_by = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", foreign_keys=[created_by], backref="created_classes")
    class_teachers = relationship("ClassTeacher", back_populates="class_obj", cascade="all, delete-orphan")
    class_students = relationship("ClassStudent", back_populates="class_obj", cascade="all, delete-orphan")
    toxic_texts = relationship("ToxicText", back_populates="class_obj", cascade="all, delete-orphan")


class ClassTeacher(Base):
    __tablename__ = "class_teachers"

    class_teacher_id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classes.class_id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    is_primary = Column(Boolean, default=False)  # Primary teacher for the class
    assigned_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    class_obj = relationship("Class", back_populates="class_teachers")
    teacher = relationship("User", foreign_keys=[teacher_id], backref="assigned_classes")


class ClassStudent(Base):
    __tablename__ = "class_students"

    class_student_id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classes.class_id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    enrolled_at = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)

    # Relationships
    class_obj = relationship("Class", back_populates="class_students")
    student = relationship("User", foreign_keys=[student_id], backref="enrolled_classes")


class ToxicText(Base):
    __tablename__ = "toxic_texts"

    toxic_id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.class_id"), nullable=False)
    toxic_data = Column(JSON, nullable=False)  # Store the toxic text data as JSON
    severity_level = Column(String(20), nullable=True)  # low, medium, high, critical
    detected_at = Column(DateTime(timezone=True), server_default=func.now())
    is_resolved = Column(Boolean, default=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    resolved_by = Column(Integer, ForeignKey("users.user_id"), nullable=True)
    notes = Column(Text, nullable=True)  # Additional notes from teachers/admins

    # Relationships
    student = relationship("User", foreign_keys=[student_id], backref="toxic_texts")
    class_obj = relationship("Class", back_populates="toxic_texts")
    resolver = relationship("User", foreign_keys=[resolved_by], backref="resolved_toxic_texts")


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), nullable=False)  # 'approval', 'toxic_text', 'system', 'user'
    related_id = Column(Integer, nullable=True)  # ID of related entity (approval_request_id, toxic_id, etc.)
    is_read = Column(Boolean, default=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    read_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="notifications")