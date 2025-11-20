#!/usr/bin/env python3
"""
Clean and Seed Database Script for SafeText Guardian
This script will:
1. Drop all existing data
2. Recreate all tables
3. Populate with meaningful test data according to system design
"""

import sys
import argparse
from sqlalchemy import text, inspect
from database import SessionLocal, engine, Base
from MVC.Models.user_models import (
    Role, User, School, Class, ClassTeacher, ClassStudent, 
    Student, ApprovalRequest, ToxicText, Notification, AuditLog
)
from MVC.Utils.auth_utils import get_password_hash
from datetime import datetime, timedelta
import random

def drop_all_tables():
    """Drop all existing tables."""
    print("[CLEAN] Dropping all existing tables...")
    try:
        # Get all table names
        inspector = inspect(engine)
        tables = inspector.get_table_names()
        
        if not tables:
            print("[INFO] No tables to drop")
            return True
        
        # Drop all tables
        with engine.connect() as conn:
            # Check database type
            db_url = str(engine.url)
            is_mysql = 'mysql' in db_url.lower()
            
            if is_mysql:
                # MySQL/MariaDB
                conn.execute(text("SET FOREIGN_KEY_CHECKS = 0"))
            
            for table in tables:
                if is_mysql:
                    conn.execute(text(f"DROP TABLE IF EXISTS `{table}`"))
                else:
                    # PostgreSQL or SQLite
                    conn.execute(text(f'DROP TABLE IF EXISTS "{table}" CASCADE'))
                print(f"   [OK] Dropped table: {table}")
            
            if is_mysql:
                # Re-enable foreign key checks
                conn.execute(text("SET FOREIGN_KEY_CHECKS = 1"))
            
            conn.commit()
        
        print("[SUCCESS] All tables dropped successfully")
        return True
    except Exception as e:
        print(f"[ERROR] Error dropping tables: {e}")
        import traceback
        traceback.print_exc()
        return False

def create_all_tables():
    """Create all database tables."""
    print("[CREATE] Creating all database tables...")
    try:
        Base.metadata.create_all(bind=engine)
        print("[SUCCESS] All tables created successfully")
        return True
    except Exception as e:
        print(f"[ERROR] Error creating tables: {e}")
        return False

def initialize_roles():
    """Initialize all roles."""
    print("[INIT] Initializing roles...")
    try:
        db = SessionLocal()
        
        roles_data = [
            {"role_name": "Super Admin"},
            {"role_name": "Admin"},
            {"role_name": "Teacher"},
            {"role_name": "Parent"},
            {"role_name": "Student"}
        ]
        
        for role_data in roles_data:
            role = Role(**role_data)
            db.add(role)
        
        db.commit()
        print("[SUCCESS] Roles initialized:")
        for role_data in roles_data:
            print(f"   [OK] {role_data['role_name']}")
        db.close()
        return True
    except Exception as e:
        print(f"[ERROR] Error initializing roles: {e}")
        db.close()
        return False

def create_super_admin():
    """Create Super Admin user."""
    print("[CREATE] Creating Super Admin...")
    try:
        db = SessionLocal()
        
        super_admin_role = db.query(Role).filter(Role.role_name == "Super Admin").first()
        
        super_admin = User(
            username="superadmin",
            email="superadmin@safetext.edu",
            password_hash=get_password_hash("SuperAdmin123!"),
            role_id=super_admin_role.role_id,
            school_id=None,  # Super Admin has no school
            is_approved=True,
            first_name="Super",
            last_name="Admin",
            created_by=None
        )
        
        db.add(super_admin)
        db.commit()
        db.refresh(super_admin)
        print("[SUCCESS] Super Admin created:")
        print(f"   Username: superadmin")
        print(f"   Email: superadmin@safetext.edu")
        print(f"   Password: SuperAdmin123!")
        db.close()
        return super_admin
    except Exception as e:
        print(f"[ERROR] Error creating Super Admin: {e}")
        db.close()
        return None

def create_schools(super_admin_id):
    """Create sample schools."""
    print("[CREATE] Creating schools...")
    try:
        db = SessionLocal()
        
        schools_data = [
            {
                "school_name": "Lincoln High School",
                "school_code": "LHS001",
                "address": "123 Education Ave, Springfield, IL 62701",
                "phone": "(217) 555-0100",
                "email": "info@lincolnhigh.edu"
            },
            {
                "school_name": "Roosevelt Middle School",
                "school_code": "RMS002",
                "address": "456 Learning St, Springfield, IL 62702",
                "phone": "(217) 555-0200",
                "email": "info@rooseveltms.edu"
            },
            {
                "school_name": "Central STEM Academy",
                "school_code": "CSA003",
                "address": "789 Innovation Blvd, Springfield, IL 62703",
                "phone": "(217) 555-0300",
                "email": "hello@centralstem.edu"
            },
            {
                "school_name": "Green Valley Elementary",
                "school_code": "GVE004",
                "address": "321 Park Lane, Springfield, IL 62704",
                "phone": "(217) 555-0400",
                "email": "contact@greenvalleyelem.edu"
            },
            {
                "school_name": "Maple Ridge Charter School",
                "school_code": "MRC005",
                "address": "987 Oak Street, Springfield, IL 62705",
                "phone": "(217) 555-0500",
                "email": "info@mapleridgecharter.edu"
            }
        ]
        
        schools = []
        for school_data in schools_data:
            school = School(
                **school_data,
                created_by=super_admin_id,
                is_active=random.choice([True, True, True, False])
            )
            db.add(school)
            schools.append(school)
        
        db.commit()
        for school in schools:
            db.refresh(school)
            print(f"   [OK] {school.school_name} ({school.school_code})")
        db.close()
        return schools
    except Exception as e:
        print(f"[ERROR] Error creating schools: {e}")
        db.close()
        return []

def create_school_admins(schools, super_admin_id):
    """Create school admin users."""
    print("[CREATE] Creating school admins...")
    try:
        db = SessionLocal()
        admin_role = db.query(Role).filter(Role.role_name == "Admin").first()
        
        admins = []
        for school in schools:
            admin = User(
                username=f"admin_{school.school_code.lower()}",
                email=f"admin@{school.school_code.lower()}.edu",
                password_hash=get_password_hash("Admin123!"),
                role_id=admin_role.role_id,
                school_id=school.school_id,
                is_approved=True,
                first_name="School",
                last_name="Admin",
                created_by=super_admin_id
            )
            db.add(admin)
            admins.append(admin)
        
        db.commit()
        for admin in admins:
            db.refresh(admin)
            print(f"   [OK] {admin.username} ({admin.email})")
        db.close()
        return admins
    except Exception as e:
        print(f"[ERROR] Error creating school admins: {e}")
        db.close()
        return []

def create_teachers(schools, admin_ids):
    """Create teacher users."""
    print("[CREATE] Creating teachers...")
    try:
        db = SessionLocal()
        teacher_role = db.query(Role).filter(Role.role_name == "Teacher").first()
        
        teachers_data = [
            {"first_name": "John", "last_name": "Smith", "subject": "Mathematics"},
            {"first_name": "Sarah", "last_name": "Johnson", "subject": "Science"},
            {"first_name": "Michael", "last_name": "Williams", "subject": "English"},
            {"first_name": "Emily", "last_name": "Brown", "subject": "History"},
            {"first_name": "Daniel", "last_name": "Martinez", "subject": "Physics"},
            {"first_name": "Olivia", "last_name": "Lopez", "subject": "Chemistry"},
            {"first_name": "Noah", "last_name": "Garcia", "subject": "Biology"},
            {"first_name": "Sophia", "last_name": "Hernandez", "subject": "Computer Science"},
            {"first_name": "Liam", "last_name": "Rodriguez", "subject": "Art"},
            {"first_name": "Ava", "last_name": "Gonzalez", "subject": "Physical Education"},
        ]
        
        teachers = []
        for i, school in enumerate(schools):
            start_idx = i * 2
            school_teachers = teachers_data[start_idx:start_idx + 2] or teachers_data[start_idx:]
            for j, teacher_data in enumerate(school_teachers):
                teacher = User(
                    username=f"teacher{j+1}_{school.school_code.lower()}",
                    email=f"teacher{j+1}@{school.school_code.lower()}.edu",
                    password_hash=get_password_hash("Teacher123!"),
                    role_id=teacher_role.role_id,
                    school_id=school.school_id,
                    is_approved=True,
                    first_name=teacher_data["first_name"],
                    last_name=teacher_data["last_name"],
                    created_by=admin_ids[i] if i < len(admin_ids) else admin_ids[0]
                )
                db.add(teacher)
                teachers.append((teacher, teacher_data["subject"]))
        
        db.commit()
        for teacher, subject in teachers:
            db.refresh(teacher)
            print(f"   [OK] {teacher.username} - {teacher.first_name} {teacher.last_name} ({subject})")
        db.close()
        return teachers
    except Exception as e:
        print(f"[ERROR] Error creating teachers: {e}")
        db.close()
        return []

def create_parents(schools, admin_ids):
    """Create parent users."""
    print("[CREATE] Creating parents...")
    try:
        db = SessionLocal()
        parent_role = db.query(Role).filter(Role.role_name == "Parent").first()
        
        parents_data = [
            {"first_name": "Robert", "last_name": "Davis"},
            {"first_name": "Jennifer", "last_name": "Miller"},
            {"first_name": "David", "last_name": "Wilson"},
            {"first_name": "Lisa", "last_name": "Moore"},
            {"first_name": "Anthony", "last_name": "Thomas"},
            {"first_name": "Maria", "last_name": "Martinez"},
            {"first_name": "Christopher", "last_name": "Lee"},
            {"first_name": "Patricia", "last_name": "Anderson"},
            {"first_name": "Matthew", "last_name": "Taylor"},
            {"first_name": "Elizabeth", "last_name": "White"},
        ]
        
        parents = []
        for i, school in enumerate(schools):
            start_idx = i * 2
            school_parents = parents_data[start_idx:start_idx + 2] or parents_data[start_idx:]
            for j, parent_data in enumerate(school_parents):
                parent = User(
                    username=f"parent{j+1}_{school.school_code.lower()}",
                    email=f"parent{j+1}@{school.school_code.lower()}.edu",
                    password_hash=get_password_hash("Parent123!"),
                    role_id=parent_role.role_id,
                    school_id=school.school_id,
                    is_approved=True,
                    first_name=parent_data["first_name"],
                    last_name=parent_data["last_name"],
                    created_by=admin_ids[i] if i < len(admin_ids) else admin_ids[0]
                )
                db.add(parent)
                parents.append(parent)
        
        db.commit()
        for parent in parents:
            db.refresh(parent)
            print(f"   [OK] {parent.username} - {parent.first_name} {parent.last_name}")
        db.close()
        return parents
    except Exception as e:
        print(f"[ERROR] Error creating parents: {e}")
        db.close()
        return []

def create_classes(schools, teachers_with_subjects, admin_ids):
    """Create classes and assign teachers."""
    print("[CREATE] Creating classes...")
    try:
        db = SessionLocal()
        
        classes_data = []
        teacher_idx = 0
        for school in schools:
            # Create 2 classes per school
            for i in range(2):
                if teacher_idx < len(teachers_with_subjects):
                    teacher, subject = teachers_with_subjects[teacher_idx]
                    grade_level = "10" if i == 0 else "11"
                    
                    class_obj = Class(
                        class_name=f"{subject} {grade_level}",
                        class_code=f"{subject[:3].upper()}{grade_level}{school.school_code[-1]}",
                        subject=subject,
                        grade_level=grade_level,
                        description=f"{subject} class for grade {grade_level}",
                        school_id=school.school_id,
                        is_active=True,
                        created_by=admin_ids[0] if school.school_id == schools[0].school_id else admin_ids[1]
                    )
                    db.add(class_obj)
                    db.flush()  # Get class_id
                    
                    # Assign teacher to class
                    class_teacher = ClassTeacher(
                        class_id=class_obj.class_id,
                        teacher_id=teacher.user_id,
                        is_primary=True,
                        assigned_at=datetime.now()
                    )
                    db.add(class_teacher)
                    
                    classes_data.append((class_obj, teacher))
                    teacher_idx += 1
        
        db.commit()
        for class_obj, teacher in classes_data:
            db.refresh(class_obj)
            print(f"   [OK] {class_obj.class_name} ({class_obj.class_code}) - Teacher: {teacher.username}")
        db.close()
        return [c[0] for c in classes_data]
    except Exception as e:
        print(f"[ERROR] Error creating classes: {e}")
        db.close()
        return []

def create_students(schools, classes, parents, admin_ids):
    """Create student users and assign them to classes."""
    print("[CREATE] Creating students...")
    try:
        db = SessionLocal()
        student_role = db.query(Role).filter(Role.role_name == "Student").first()
        
        first_names = [
            "Alice", "Bob", "Charlie", "Diana", "Ethan", "Fiona", "Grace", "Henry",
            "Isabella", "Jackson", "Lily", "Mason", "Natalie", "Owen", "Penelope",
            "Quinn", "Riley", "Samuel", "Tessa", "Victor", "Willow"
        ]
        last_names = [
            "Anderson", "Baker", "Clark", "Davis", "Evans", "Foster", "Green", "Hughes",
            "Irwin", "Jones", "King", "Lopez", "Mitchell", "Nguyen", "Owens",
            "Parker", "Quintana", "Roberts", "Stewart", "Turner", "Vasquez"
        ]
        
        students = []
        name_index = 0
        
        for i, school in enumerate(schools):
            school_classes = [c for c in classes if c.school_id == school.school_id]
            school_parents = [p for p in parents if p.school_id == school.school_id]
            if not school_classes:
                continue
            
            admin_id = admin_ids[i] if i < len(admin_ids) else admin_ids[0]
            
            for class_obj in school_classes:
                for n in range(5):  # create 5 students per class
                    first_name = first_names[name_index % len(first_names)]
                    last_name = last_names[(name_index + n) % len(last_names)]
                    name_index += 1
                    
                    username = f"{class_obj.class_code.lower()}_student{n+1}_{school.school_code.lower()}"
                    email = f"{username}@{school.school_code.lower()}.edu"
                    
                    student_user = User(
                        username=username,
                        email=email,
                        password_hash=get_password_hash("Student123!"),
                        role_id=student_role.role_id,
                        school_id=school.school_id,
                        is_approved=True,
                        first_name=first_name,
                        last_name=last_name,
                        created_by=admin_id
                    )
                    db.add(student_user)
                    db.flush()
                    
                    parent_id = None
                    if school_parents:
                        parent_id = school_parents[(n + i) % len(school_parents)].user_id
                    
                    student = Student(
                        student_id=student_user.user_id,
                        grade_level=class_obj.grade_level or "10",
                        parent_id=parent_id,
                        class_id=class_obj.class_id
                    )
                    db.add(student)
                    
                    class_student = ClassStudent(
                        class_id=class_obj.class_id,
                        student_id=student_user.user_id,
                        is_active=True,
                        enrolled_at=datetime.now()
                    )
                    db.add(class_student)
                    
                    students.append(student_user)
        
        db.commit()
        for student in students:
            db.refresh(student)
            print(f"   [OK] {student.username} - {student.first_name} {student.last_name}")
        db.close()
        return students
    except Exception as e:
        print(f"[ERROR] Error creating students: {e}")
        import traceback
        traceback.print_exc()
        db.close()
        return []

def create_sample_toxic_texts(students, classes):
    """Create some sample toxic text incidents."""
    print("[CREATE] Creating sample toxic texts...")
    try:
        db = SessionLocal()
        
        toxic_samples = [
            {"text": "You're so stupid!", "severity": "medium", "category": "Harassment/Insult"},
            {"text": "I hate you", "severity": "low", "category": "Toxicity"},
            {"text": "Nobody wants you here.", "severity": "high", "category": "Bullying"},
            {"text": "I'm going to make you regret this.", "severity": "critical", "category": "Threat"},
            {"text": "You are such a loser.", "severity": "medium", "category": "Harassment/Insult"},
            {"text": "Stop talking, you're annoying everyone.", "severity": "low", "category": "Harassment/Insult"},
        ]
        
        toxic_texts = []
        # Create incidents for a wider set of students
        for i, student in enumerate(students[:12]):
            student_obj = db.query(Student).filter(Student.student_id == student.user_id).first()
            if student_obj and student_obj.class_id:
                sample = toxic_samples[i % len(toxic_samples)]
                toxic_text = ToxicText(
                    student_id=student.user_id,
                    class_id=student_obj.class_id,
                    toxic_data={"text": sample["text"], "category": sample["category"]},
                    severity_level=sample["severity"],
                    detected_at=datetime.now() - timedelta(days=random.randint(1, 14)),
                    is_resolved=i % 3 == 0  # every third incident is resolved
                )
                db.add(toxic_text)
                toxic_texts.append(toxic_text)
        
        db.commit()
        print(f"   [OK] Created {len(toxic_texts)} toxic text incidents")
        db.close()
        return toxic_texts
    except Exception as e:
        print(f"[ERROR] Error creating toxic texts: {e}")
        db.close()
        return []

def create_pending_approval_requests(teachers_with_subjects, parents, students, admins):
    """Create pending approval requests for testing."""
    print("[CREATE] Creating pending approval requests...")
    try:
        db = SessionLocal()
        
        approval_requests = []
        
        # Extract just the teacher objects from tuples
        teachers = [t[0] if isinstance(t, tuple) else t for t in teachers_with_subjects]
        
        # Create some pending teacher approval requests
        # These would be for new teachers waiting for admin approval
        for i, teacher in enumerate(teachers[:2]):  # First 2 teachers
            # Refresh teacher from database to get latest state
            teacher_obj = db.query(User).filter(User.user_id == teacher.user_id).first()
            if teacher_obj:
                # Make them unapproved first
                teacher_obj.is_approved = False
                db.flush()
                
                # Create approval request
                approval_request = ApprovalRequest(
                    user_id=teacher_obj.user_id,
                    requested_action="create",
                    requested_by=teacher_obj.user_id,  # Self-requested
                    status="pending",
                    details={
                        "role": "Teacher",
                        "username": teacher_obj.username,
                        "email": teacher_obj.email,
                        "school": teacher_obj.school_id
                    }
                )
                db.add(approval_request)
                approval_requests.append(approval_request)
        
        # Create some pending parent approval requests
        for i, parent in enumerate(parents[:2]):  # First 2 parents
            parent_obj = db.query(User).filter(User.user_id == parent.user_id).first()
            if parent_obj:
                # Make them unapproved first
                parent_obj.is_approved = False
                db.flush()
                
                approval_request = ApprovalRequest(
                    user_id=parent_obj.user_id,
                    requested_action="create",
                    requested_by=parent_obj.user_id,  # Self-requested
                    status="pending",
                    details={
                        "role": "Parent",
                        "username": parent_obj.username,
                        "email": parent_obj.email,
                        "school": parent_obj.school_id
                    }
                )
                db.add(approval_request)
                approval_requests.append(approval_request)
        
        # Create some pending student approval requests
        for i, student in enumerate(students[:2]):  # First 2 students
            student_obj = db.query(User).filter(User.user_id == student.user_id).first()
            if student_obj:
                # Make them unapproved first
                student_obj.is_approved = False
                db.flush()
                
                approval_request = ApprovalRequest(
                    user_id=student_obj.user_id,
                    requested_action="create",
                    requested_by=student_obj.user_id,  # Self-requested
                    status="pending",
                    details={
                        "role": "Student",
                        "username": student_obj.username,
                        "email": student_obj.email,
                        "school": student_obj.school_id
                    }
                )
                db.add(approval_request)
                approval_requests.append(approval_request)
        
        # Create some edit requests (for already approved users)
        if len(teachers) > 2:
            edit_teacher = teachers[2]
            edit_teacher_obj = db.query(User).filter(User.user_id == edit_teacher.user_id).first()
            if edit_teacher_obj:
                approval_request = ApprovalRequest(
                    user_id=edit_teacher_obj.user_id,
                    requested_action="edit",
                    requested_by=edit_teacher_obj.user_id,
                    status="pending",
                    details={
                        "changes": {
                            "first_name": edit_teacher_obj.first_name,
                            "last_name": edit_teacher_obj.last_name,
                            "phone": "555-0100"
                        }
                    }
                )
                db.add(approval_request)
                approval_requests.append(approval_request)
        
        db.commit()
        print(f"   [OK] Created {len(approval_requests)} pending approval requests")
        db.close()
        return approval_requests
    except Exception as e:
        print(f"[ERROR] Error creating approval requests: {e}")
        import traceback
        traceback.print_exc()
        db.close()
        return []

def main():
    """Main function to clean and seed database."""
    # Parse command line arguments
    parser = argparse.ArgumentParser(description='Clean and seed SafeText Guardian database')
    parser.add_argument('--yes', '-y', action='store_true', help='Skip confirmation prompt')
    args = parser.parse_args()
    
    print("=" * 70)
    print("SafeText Guardian - Database Clean & Seed Script")
    print("=" * 70)
    print()
    print("WARNING: This will DELETE ALL existing data!")
    print()
    
    # Confirm before proceeding (unless --yes flag is used)
    if not args.yes:
        try:
            confirm = input("Type 'YES' to continue: ").strip()
            if confirm != "YES":
                print("[CANCELLED] Operation cancelled")
                sys.exit(0)
        except KeyboardInterrupt:
            print("\n[CANCELLED] Operation cancelled")
            sys.exit(0)
        except EOFError:
            print("\n[CANCELLED] Operation cancelled (no input available)")
            sys.exit(0)
    else:
        print("[INFO] Skipping confirmation (--yes flag used)")
        print()
    
    print()
    
    # Step 1: Drop all tables
    if not drop_all_tables():
        print("[ERROR] Failed to drop tables")
        sys.exit(1)
    print()
    
    # Step 2: Create all tables
    if not create_all_tables():
        print("[ERROR] Failed to create tables")
        sys.exit(1)
    print()
    
    # Step 3: Initialize roles
    if not initialize_roles():
        print("[ERROR] Failed to initialize roles")
        sys.exit(1)
    print()
    
    # Step 4: Create Super Admin
    super_admin = create_super_admin()
    if not super_admin:
        print("[ERROR] Failed to create Super Admin")
        sys.exit(1)
    print()
    
    # Step 5: Create schools
    schools = create_schools(super_admin.user_id)
    if not schools:
        print("[ERROR] Failed to create schools")
        sys.exit(1)
    print()
    
    # Step 6: Create school admins
    admins = create_school_admins(schools, super_admin.user_id)
    if not admins:
        print("[ERROR] Failed to create school admins")
        sys.exit(1)
    admin_ids = [a.user_id for a in admins]
    print()
    
    # Step 7: Create teachers
    teachers_with_subjects = create_teachers(schools, admin_ids)
    if not teachers_with_subjects:
        print("[ERROR] Failed to create teachers")
        sys.exit(1)
    print()
    
    # Step 8: Create parents
    parents = create_parents(schools, admin_ids)
    if not parents:
        print("[ERROR] Failed to create parents")
        sys.exit(1)
    print()
    
    # Step 9: Create classes
    classes = create_classes(schools, teachers_with_subjects, admin_ids)
    if not classes:
        print("[ERROR] Failed to create classes")
        sys.exit(1)
    print()
    
    # Step 10: Create students
    students = create_students(schools, classes, parents, admin_ids)
    if not students:
        print("[ERROR] Failed to create students")
        sys.exit(1)
    print()
    
    # Step 11: Create sample toxic texts
    create_sample_toxic_texts(students, classes)
    print()
    
    # Step 12: Create pending approval requests
    create_pending_approval_requests(teachers_with_subjects, parents, students, admins)
    print()
    
    # Summary
    print("=" * 70)
    print("[SUCCESS] Database cleaned and seeded successfully!")
    print("=" * 70)
    print()
    print("Test Credentials:")
    print()
    print("   Super Admin:")
    print("   - Username: superadmin")
    print("   - Email: superadmin@safetext.edu")
    print("   - Password: SuperAdmin123!")
    print()
    print("   School Admins:")
    for admin in admins:
        print(f"   - {admin.username} / Admin123!")
    print()
    print("   Teachers:")
    for teacher, subject in teachers_with_subjects:
        print(f"   - {teacher.username} / Teacher123! ({subject})")
    print()
    print("   Parents:")
    for parent in parents:
        print(f"   - {parent.username} / Parent123!")
    print()
    print("   Students:")
    for student in students:
        print(f"   - {student.username} / Student123!")
    print()
    print("=" * 70)

if __name__ == "__main__":
    main()

