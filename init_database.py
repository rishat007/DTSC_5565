#!/usr/bin/env python3
"""
Database initialization script for SafeText Guardian API
Creates all tables and initial data including the new class management system
"""

import sys
import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from config import settings
from MVC.Models.user_models import Base, Role, User, Class, ClassTeacher, ClassStudent, ApprovalRequest, Student, AuditLog, ToxicText
from MVC.Utils.auth_utils import get_password_hash

def create_database_tables():
    """Create all database tables."""
    print("🔧 Creating database tables...")
    
    try:
        # Create all tables
        Base.metadata.create_all(bind=engine)
        print("✅ Database tables created successfully")
        return True
    except Exception as e:
        print(f"❌ Error creating tables: {e}")
        return False

def initialize_roles():
    """Initialize default roles."""
    print("🔧 Initializing roles...")
    
    try:
        db = SessionLocal()
        
        # Check if roles already exist
        existing_roles = db.query(Role).count()
        if existing_roles > 0:
            print("✅ Roles already exist, skipping initialization")
            db.close()
            return True
        
        # Create default roles
        roles = [
            {"role_name": "Admin"},
            {"role_name": "Teacher"},
            {"role_name": "Parent"},
            {"role_name": "Student"}
        ]
        
        for role_data in roles:
            role = Role(**role_data)
            db.add(role)
        
        db.commit()
        print("✅ Roles initialized successfully")
        db.close()
        return True
        
    except Exception as e:
        print(f"❌ Error initializing roles: {e}")
        db.close()
        return False

def create_admin_user():
    """Create default admin user."""
    print("🔧 Creating admin user...")
    
    try:
        db = SessionLocal()
        
        # Check if admin already exists
        admin_exists = db.query(User).filter(User.email == "admin@example.com").first()
        if admin_exists:
            print("✅ Admin user already exists")
            db.close()
            return True
        
        # Get admin role
        admin_role = db.query(Role).filter(Role.role_name == "Admin").first()
        if not admin_role:
            print("❌ Admin role not found")
            db.close()
            return False
        
        # Create admin user
        admin_user = User(
            email="admin@example.com",
            username="admin",
            password_hash=get_password_hash("admin123"),
            role_id=admin_role.role_id,
            created_by=None,  # First admin user
            is_approved=True  # Admin is auto-approved
        )
        
        db.add(admin_user)
        db.commit()
        print("✅ Admin user created successfully")
        print("   Email: admin@example.com")
        print("   Username: admin")
        print("   Password: admin123")
        db.close()
        return True
        
    except Exception as e:
        print(f"❌ Error creating admin user: {e}")
        db.close()
        return False

def create_sample_data():
    """Create sample data for testing."""
    print("🔧 Creating sample data...")
    
    try:
        db = SessionLocal()
        
        # Check if sample data already exists
        existing_users = db.query(User).filter(User.email.like("%@school.edu")).count()
        if existing_users > 0:
            print("✅ Sample data already exists, skipping")
            db.close()
            return True
        
        # Get roles
        teacher_role = db.query(Role).filter(Role.role_name == "Teacher").first()
        parent_role = db.query(Role).filter(Role.role_name == "Parent").first()
        student_role = db.query(Role).filter(Role.role_name == "Student").first()
        admin_role = db.query(Role).filter(Role.role_name == "Admin").first()
        
        if not all([teacher_role, parent_role, student_role, admin_role]):
            print("❌ Required roles not found")
            db.close()
            return False
        
        # Get admin user
        admin_user = db.query(User).filter(User.email == "admin@example.com").first()
        if not admin_user:
            print("❌ Admin user not found")
            db.close()
            return False
        
        # Create sample teachers
        teachers = [
            {
                "email": "teacher1@school.edu",
                "username": "teacher1",
                "password": "TeacherPass123",
                "role_id": teacher_role.role_id
            },
            {
                "email": "teacher2@school.edu", 
                "username": "teacher2",
                "password": "TeacherPass123",
                "role_id": teacher_role.role_id
            }
        ]
        
        created_teachers = []
        for teacher_data in teachers:
            teacher = User(
                email=teacher_data["email"],
                username=teacher_data["username"],
                password_hash=get_password_hash(teacher_data["password"]),
                role_id=teacher_data["role_id"],
                created_by=admin_user.user_id,
                is_approved=True
            )
            db.add(teacher)
            db.flush()  # Get the ID
            created_teachers.append(teacher)
        
        # Create sample parents
        parents = [
            {
                "email": "parent1@school.edu",
                "username": "parent1", 
                "password": "ParentPass123",
                "role_id": parent_role.role_id
            }
        ]
        
        created_parents = []
        for parent_data in parents:
            parent = User(
                email=parent_data["email"],
                username=parent_data["username"],
                password_hash=get_password_hash(parent_data["password"]),
                role_id=parent_data["role_id"],
                created_by=admin_user.user_id,
                is_approved=True
            )
            db.add(parent)
            db.flush()
            created_parents.append(parent)
        
        # Create sample students
        students = [
            {
                "email": "student1@school.edu",
                "username": "student1",
                "password": "StudentPass123",
                "role_id": student_role.role_id
            },
            {
                "email": "student2@school.edu",
                "username": "student2", 
                "password": "StudentPass123",
                "role_id": student_role.role_id
            },
            {
                "email": "student3@school.edu",
                "username": "student3",
                "password": "StudentPass123", 
                "role_id": student_role.role_id
            }
        ]
        
        created_students = []
        for student_data in students:
            student = User(
                email=student_data["email"],
                username=student_data["username"],
                password_hash=get_password_hash(student_data["password"]),
                role_id=student_data["role_id"],
                created_by=admin_user.user_id,
                is_approved=True
            )
            db.add(student)
            db.flush()
            created_students.append(student)
        
        # Create student records
        for student in created_students:
            student_info = Student(
                student_id=student.user_id,
                grade_level="10",
                parent_id=created_parents[0].user_id,
                teacher_id=created_teachers[0].user_id
            )
            db.add(student_info)
        
        # Create sample classes
        classes = [
            {
                "class_name": "Mathematics 101",
                "class_code": "MATH101",
                "description": "Basic Mathematics Course",
                "subject": "Mathematics",
                "grade_level": "10"
            },
            {
                "class_name": "Science 101", 
                "class_code": "SCI101",
                "description": "Basic Science Course",
                "subject": "Science",
                "grade_level": "10"
            }
        ]
        
        created_classes = []
        for class_data in classes:
            class_obj = Class(
                class_name=class_data["class_name"],
                class_code=class_data["class_code"],
                description=class_data["description"],
                subject=class_data["subject"],
                grade_level=class_data["grade_level"],
                created_by=admin_user.user_id
            )
            db.add(class_obj)
            db.flush()
            created_classes.append(class_obj)
        
        # Assign teachers to classes
        class_teachers = [
            {"class_id": created_classes[0].class_id, "teacher_id": created_teachers[0].user_id, "is_primary": True},
            {"class_id": created_classes[0].class_id, "teacher_id": created_teachers[1].user_id, "is_primary": False},
            {"class_id": created_classes[1].class_id, "teacher_id": created_teachers[1].user_id, "is_primary": True}
        ]
        
        for ct_data in class_teachers:
            class_teacher = ClassTeacher(**ct_data)
            db.add(class_teacher)
        
        # Assign students to classes
        class_students = [
            {"class_id": created_classes[0].class_id, "student_id": created_students[0].user_id},
            {"class_id": created_classes[0].class_id, "student_id": created_students[1].user_id},
            {"class_id": created_classes[1].class_id, "student_id": created_students[1].user_id},
            {"class_id": created_classes[1].class_id, "student_id": created_students[2].user_id}
        ]
        
        for cs_data in class_students:
            class_student = ClassStudent(**cs_data)
            db.add(class_student)
        
        db.commit()
        print("✅ Sample data created successfully")
        print("   Teachers: teacher1@school.edu, teacher2@school.edu")
        print("   Parents: parent1@school.edu")
        print("   Students: student1@school.edu, student2@school.edu, student3@school.edu")
        print("   Classes: MATH101, SCI101")
        db.close()
        return True
        
    except Exception as e:
        print(f"❌ Error creating sample data: {e}")
        db.close()
        return False

def verify_database():
    """Verify database setup."""
    print("🔧 Verifying database setup...")
    
    try:
        db = SessionLocal()
        
        # Check tables exist
        tables = [
            "roles", "users", "classes", "class_teachers", 
            "class_students", "approval_requests", "students", "audit_logs", "toxic_texts"
        ]
        
        for table in tables:
            result = db.execute(text(f"SELECT COUNT(*) FROM {table}"))
            count = result.scalar()
            print(f"   ✅ Table '{table}': {count} records")
        
        # Check roles
        roles = db.query(Role).all()
        print(f"   ✅ Roles: {[role.role_name for role in roles]}")
        
        # Check users
        users = db.query(User).count()
        print(f"   ✅ Users: {users} total")
        
        # Check classes
        classes = db.query(Class).count()
        print(f"   ✅ Classes: {classes} total")
        
        db.close()
        print("✅ Database verification completed")
        return True
        
    except Exception as e:
        print(f"❌ Error verifying database: {e}")
        db.close()
        return False

def main():
    """Main initialization function."""
    print("🚀 SafeText Guardian Database Initialization")
    print("=" * 50)
    
    global engine, SessionLocal
    
    try:
        # Create database engine
        engine = create_engine(settings.database_url)
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        # Test database connection
        print("🔧 Testing database connection...")
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("✅ Database connection successful")
        
        # Initialize database
        steps = [
            ("Creating tables", create_database_tables),
            ("Initializing roles", initialize_roles),
            ("Creating admin user", create_admin_user),
            ("Creating sample data", create_sample_data),
            ("Verifying setup", verify_database)
        ]
        
        for step_name, step_func in steps:
            print(f"\n📋 {step_name}...")
            if not step_func():
                print(f"❌ Failed at step: {step_name}")
                return False
        
        print("\n" + "=" * 50)
        print("🎉 Database initialization completed successfully!")
        print("\n📝 Default Credentials:")
        print("   Admin: admin@example.com / admin123")
        print("   Teacher 1: teacher1@school.edu / TeacherPass123")
        print("   Teacher 2: teacher2@school.edu / TeacherPass123")
        print("   Parent: parent1@school.edu / ParentPass123")
        print("   Student 1: student1@school.edu / StudentPass123")
        print("   Student 2: student2@school.edu / StudentPass123")
        print("   Student 3: student3@school.edu / StudentPass123")
        print("\n🏫 Sample Classes:")
        print("   MATH101 - Mathematics 101")
        print("   SCI101 - Science 101")
        
        return True
        
    except Exception as e:
        print(f"❌ Database initialization failed: {e}")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
