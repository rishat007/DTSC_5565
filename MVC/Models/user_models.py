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
    additional_info = Column(JSON, nullable=True)

    # Relationships
    user = relationship("User", back_populates="student_info", foreign_keys=[student_id])
    parent = relationship("User", foreign_keys=[parent_id], backref="children")
    teacher = relationship("User", foreign_keys=[teacher_id], backref="students")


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
