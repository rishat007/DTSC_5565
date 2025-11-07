#!/usr/bin/env python3
"""
Seed script to initialize schools and sample data
Creates:
- Super Admin role
- Super Admin user
- Sample schools
- Sample school admins, teachers, students, and classes
"""

import sys
from database import SessionLocal, engine
from MVC.Models.user_models import Base, Role, User, School, Class, Student, ClassStudent
from MVC.Utils.auth_utils import get_password_hash
from sqlalchemy.exc import IntegrityError
from sqlalchemy import inspect

def create_tables():
    """Create all database tables."""
    print("[INFO] Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("[SUCCESS] Tables created")

def initialize_roles():
    """Initialize roles including Super Admin."""
    print("[INFO] Initializing roles...")
    db = SessionLocal()
    
    try:
        # Check which roles exist
        existing_role_names = {r.role_name for r in db.query(Role).all()}
        
        # Define all required roles
        required_roles = [
            {"role_name": "Super Admin"},
            {"role_name": "Admin"},
            {"role_name": "Teacher"},
            {"role_name": "Parent"},
            {"role_name": "Student"}
        ]
        
        # Add missing roles
        roles_to_add = [r for r in required_roles if r["role_name"] not in existing_role_names]
        
        if not roles_to_add:
            print("[INFO] All roles already exist")
            db.close()
            return
        
        for role_data in roles_to_add:
            role = Role(**role_data)
            db.add(role)
            print(f"   [INFO] Adding role: {role_data['role_name']}")
        
        db.commit()
        print(f"[SUCCESS] Added {len(roles_to_add)} new role(s)")
    except Exception as e:
        print(f"[ERROR] Error initializing roles: {e}")
        db.rollback()
    finally:
        db.close()

def create_super_admin():
    """Create Super Admin user."""
    print("[INFO] Creating Super Admin user...")
    db = SessionLocal()
    
    try:
        # Check if Super Admin already exists
        super_admin_role = db.query(Role).filter(Role.role_name == "Super Admin").first()
        if not super_admin_role:
            print("[ERROR] Super Admin role not found. Please run initialize_roles first.")
            db.close()
            return None
        
        existing = db.query(User).join(Role).filter(
            Role.role_name == "Super Admin"
        ).first()
        
        if existing:
            print("[INFO] Super Admin already exists")
            db.close()
            return existing
        
        # Create Super Admin
        super_admin = User(
            username="superadmin",
            email="superadmin@safetext.com",
            password_hash=get_password_hash("SuperAdmin123!"),
            role_id=super_admin_role.role_id,
            school_id=None,  # Super Admin has no school
            is_approved=True,
            first_name="Super",
            last_name="Admin"
        )
        
        db.add(super_admin)
        db.commit()
        db.refresh(super_admin)
        print("[SUCCESS] Super Admin created successfully")
        print(f"   Username: superadmin")
        print(f"   Password: SuperAdmin123!")
        print(f"   Email: superadmin@safetext.com")
        return super_admin
    except IntegrityError:
        print("[INFO] Super Admin already exists")
        db.rollback()
        return db.query(User).join(Role).filter(Role.role_name == "Super Admin").first()
    except Exception as e:
        print(f"[ERROR] Error creating Super Admin: {e}")
        db.rollback()
        return None
    finally:
        db.close()

def create_sample_schools(super_admin_id: int):
    """Create sample schools."""
    print("[INFO] Creating sample schools...")
    db = SessionLocal()
    
    try:
        schools_data = [
            {
                "school_name": "Lincoln High School",
                "school_code": "LHS",
                "address": "123 Education St, City, State 12345",
                "phone": "555-0101",
                "email": "info@lincolnhigh.edu"
            },
            {
                "school_name": "Roosevelt Middle School",
                "school_code": "RMS",
                "address": "456 Learning Ave, City, State 12345",
                "phone": "555-0102",
                "email": "info@rooseveltms.edu"
            },
            {
                "school_name": "Washington Elementary",
                "school_code": "WES",
                "address": "789 Knowledge Blvd, City, State 12345",
                "phone": "555-0103",
                "email": "info@washingtonelem.edu"
            }
        ]
        
        created_schools = []
        for school_data in schools_data:
            # Check if school already exists
            existing = db.query(School).filter(
                School.school_code == school_data["school_code"]
            ).first()
            
            if existing:
                print(f"   [INFO] School {school_data['school_code']} already exists")
                created_schools.append(existing)
                continue
            
            school = School(
                **school_data,
                created_by=super_admin_id
            )
            db.add(school)
            db.commit()
            db.refresh(school)
            created_schools.append(school)
            print(f"   [SUCCESS] Created school: {school_data['school_name']} ({school_data['school_code']})")
        
        return created_schools
    except Exception as e:
        print(f"[ERROR] Error creating schools: {e}")
        db.rollback()
        return []
    finally:
        db.close()

def create_sample_classes(schools: list, creator_user_id: int):
    """Create sample classes for each school."""
    print("[INFO] Creating sample classes...")
    db = SessionLocal()
    try:
        created_count = 0
        # Refresh schools in current session
        school_ids = [s.school_id for s in schools]
        schools_in_session = db.query(School).filter(School.school_id.in_(school_ids)).all()

        for school in schools_in_session:
            # Define a couple of classes per school
            classes_data = [
                {
                    "class_name": f"{school.school_code} - English",
                    "class_code": f"{school.school_code}-ENG",
                    "subject": "English",
                    "grade_level": "9"
                },
                {
                    "class_name": f"{school.school_code} - Math",
                    "class_code": f"{school.school_code}-MATH",
                    "subject": "Mathematics",
                    "grade_level": "9"
                }
            ]

            for cdata in classes_data:
                # Check if class exists for this school
                existing = db.query(Class).filter(
                    Class.school_id == school.school_id,
                    Class.class_code == cdata["class_code"]
                ).first()
                if existing:
                    print(f"   [INFO] Class {cdata['class_code']} already exists for {school.school_code}")
                    continue

                cls = Class(
                    class_name=cdata["class_name"],
                    class_code=cdata["class_code"],
                    school_id=school.school_id,
                    description=None,
                    subject=cdata["subject"],
                    grade_level=cdata["grade_level"],
                    created_by=creator_user_id,
                    is_active=True
                )
                db.add(cls)
                db.commit()
                created_count += 1
                print(f"   [SUCCESS] Created class {cdata['class_code']} for {school.school_code}")

        print(f"[SUCCESS] Classes created: {created_count}")
    except Exception as e:
        print(f"[ERROR] Error creating classes: {e}")
        db.rollback()
    finally:
        db.close()


def create_sample_students(schools: list, creator_user_id: int, students_per_class: int = 3):
    """Create sample students for each class and enroll them."""
    print("[INFO] Creating sample students...")
    db = SessionLocal()
    try:
        # Get student role id
        student_role = db.query(Role).filter(Role.role_name == "Student").first()
        if not student_role:
            print("[ERROR] Student role not found")
            return

        # For each school, get classes
        school_ids = [s.school_id for s in schools]
        classes = db.query(Class).filter(Class.school_id.in_(school_ids)).all()
        created_count = 0

        for cls in classes:
            # For each class, create N students
            for i in range(1, students_per_class + 1):
                username = f"{cls.class_code.lower()}_stu{i}"
                email = f"{username}@{cls.class_code.lower()}.edu"

                # Check if user already exists in this school
                existing = db.query(User).filter(
                    User.username == username,
                    User.school_id == cls.school_id
                ).first()
                if existing:
                    continue

                user = User(
                    username=username,
                    email=email,
                    password_hash=get_password_hash("Student123!"),
                    role_id=student_role.role_id,
                    school_id=cls.school_id,
                    created_by=creator_user_id,
                    is_approved=True,
                    first_name="Student",
                    last_name=str(i)
                )
                db.add(user)
                db.commit()
                db.refresh(user)

                # Create Student profile
                student = Student(
                    student_id=user.user_id,
                    grade_level=cls.grade_level or "9",
                    parent_id=None,
                    teacher_id=None,
                    class_id=cls.class_id,
                    additional_info=None
                )
                db.add(student)
                db.commit()

                # Enroll into class
                enrollment = ClassStudent(
                    class_id=cls.class_id,
                    student_id=user.user_id,
                    is_active=True
                )
                db.add(enrollment)
                db.commit()

                created_count += 1
                print(f"   [SUCCESS] Created student {username} in {cls.class_code}")

        print(f"[SUCCESS] Students created: {created_count}")
    except Exception as e:
        print(f"[ERROR] Error creating students: {e}")
        db.rollback()
    finally:
        db.close()


def create_sample_school_admins(schools: list, super_admin_id: int):
    """Create school admin users for each school."""
    print("[INFO] Creating school admins...")
    db = SessionLocal()
    
    try:
        admin_role = db.query(Role).filter(Role.role_name == "Admin").first()
        if not admin_role:
            print("[ERROR] Admin role not found")
            return []
        
        created_admins = []
        # Refresh schools in current session
        school_ids = [s.school_id for s in schools]
        schools_in_session = db.query(School).filter(School.school_id.in_(school_ids)).all()
        
        for school in schools_in_session:
            # Check if admin already exists
            existing = db.query(User).filter(
                User.username == f"admin_{school.school_code.lower()}",
                User.school_id == school.school_id
            ).first()
            
            if existing:
                print(f"   [INFO] Admin for {school.school_code} already exists")
                created_admins.append(existing)
                continue
            
            admin = User(
                username=f"admin_{school.school_code.lower()}",
                email=f"admin@{school.school_code.lower()}.edu",
                password_hash=get_password_hash("Admin123!"),
                role_id=admin_role.role_id,
                school_id=school.school_id,
                created_by=super_admin_id,
                is_approved=True,
                first_name="School",
                last_name="Admin"
            )
            
            db.add(admin)
            db.commit()
            db.refresh(admin)
            created_admins.append(admin)
            print(f"   [SUCCESS] Created admin for {school.school_code}: admin_{school.school_code.lower()} / Admin123!")
        
        return created_admins
    except Exception as e:
        print(f"[ERROR] Error creating school admins: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        return []
    finally:
        db.close()

def main():
    """Main function to seed all data."""
    print("=" * 60)
    print("SafeText Guardian - School Data Seeding")
    print("=" * 60)
    print()
    
    # Create tables
    create_tables()
    print()
    
    # Initialize roles
    initialize_roles()
    print()
    
    # Create Super Admin
    super_admin = create_super_admin()
    if not super_admin:
        print("[ERROR] Failed to create Super Admin. Exiting.")
        sys.exit(1)
    print()
    
    # Create sample schools
    schools = create_sample_schools(super_admin.user_id)
    if not schools:
        print("[WARNING] No schools created")
    print()
    
    # Create school admins
    admins = create_sample_school_admins(schools, super_admin.user_id)
    print()
    
    # Create sample classes for each school
    create_sample_classes(schools, super_admin.user_id)
    print()

    # Create sample students for each class
    create_sample_students(schools, super_admin.user_id, students_per_class=3)
    print()
    
    # Get summary data before closing sessions
    db = SessionLocal()
    try:
        all_schools = db.query(School).filter(School.is_active == True).order_by(School.school_code).all()
        summary_data = []
        for school in all_schools:
            admin = db.query(User).filter(
                User.school_id == school.school_id,
                User.role_id == (db.query(Role).filter(Role.role_name == "Admin").first().role_id)
            ).first()
            if admin:
                summary_data.append((school.school_name, school.school_code, admin.username))
    finally:
        db.close()
    
    print("=" * 60)
    print("[SUCCESS] Seeding completed successfully!")
    print("=" * 60)
    print()
    print("Summary:")
    print(f"   - Super Admin: superadmin / SuperAdmin123!")
    for school_name, school_code, admin_username in summary_data:
        print(f"   - {school_name} ({school_code}): {admin_username} / Admin123!")
    print()
    print("Next steps:")
    print("   1. Login as Super Admin to create more schools")
    print("   2. Login as School Admin to create teachers, students, and classes")
    print("   3. Test the extension dropdowns with the created schools")

if __name__ == "__main__":
    main()

