#!/usr/bin/env python3
"""
Migration script to add school support to existing database
Adds schools table and school_id columns to users and classes
"""

from database import SessionLocal, engine
from sqlalchemy import text

def migrate_database():
    """Add school support to existing database."""
    print("=" * 60)
    print("Database Migration - Adding School Support")
    print("=" * 60)
    print()
    
    db = SessionLocal()
    
    try:
        # Check if schools table exists
        result = db.execute(text("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'schools'
            );
        """))
        schools_table_exists = result.scalar()
        
        if not schools_table_exists:
            print("[INFO] Creating schools table...")
            db.execute(text("""
                CREATE TABLE schools (
                    school_id SERIAL PRIMARY KEY,
                    school_name VARCHAR(100) NOT NULL,
                    school_code VARCHAR(20) UNIQUE NOT NULL,
                    address TEXT,
                    phone VARCHAR(20),
                    email VARCHAR(100),
                    is_active BOOLEAN DEFAULT TRUE,
                    created_by INTEGER NOT NULL REFERENCES users(user_id),
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX ix_schools_school_id ON schools(school_id);
                CREATE INDEX ix_schools_school_code ON schools(school_code);
            """))
            print("[SUCCESS] Schools table created")
        else:
            print("[INFO] Schools table already exists")
        
        # Check if users.school_id exists
        result = db.execute(text("""
            SELECT EXISTS (
                SELECT FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'users' 
                AND column_name = 'school_id'
            );
        """))
        users_school_id_exists = result.scalar()
        
        if not users_school_id_exists:
            print("[INFO] Adding school_id to users table...")
            db.execute(text("""
                ALTER TABLE users 
                ADD COLUMN school_id INTEGER REFERENCES schools(school_id);
            """))
            print("[SUCCESS] Added school_id to users table")
        else:
            print("[INFO] users.school_id already exists")
        
        # Check if classes.school_id exists
        result = db.execute(text("""
            SELECT EXISTS (
                SELECT FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'classes' 
                AND column_name = 'school_id'
            );
        """))
        classes_school_id_exists = result.scalar()
        
        if not classes_school_id_exists:
            print("[INFO] Adding school_id to classes table...")
            # First, create a default school if none exists
            result = db.execute(text("SELECT COUNT(*) FROM schools"))
            school_count = result.scalar()
            
            if school_count == 0:
                print("[INFO] Creating default school for existing data...")
                # Get first admin user or create a temporary one
                result = db.execute(text("""
                    SELECT user_id FROM users 
                    WHERE role_id = (SELECT role_id FROM roles WHERE role_name = 'Admin') 
                    LIMIT 1
                """))
                admin_user_id = result.scalar()
                
                if not admin_user_id:
                    # Create a temporary admin for migration
                    from MVC.Utils.auth_utils import get_password_hash
                    db.execute(text("""
                        INSERT INTO users (username, email, password_hash, role_id, is_approved)
                        VALUES ('migration_admin', 'migration@temp.com', :pwd, 
                                (SELECT role_id FROM roles WHERE role_name = 'Admin'), TRUE)
                        RETURNING user_id
                    """), {"pwd": get_password_hash("temp")})
                    result = db.execute(text("SELECT user_id FROM users WHERE username = 'migration_admin'"))
                    admin_user_id = result.scalar()
                
                db.execute(text("""
                    INSERT INTO schools (school_name, school_code, created_by)
                    VALUES ('Default School', 'DEFAULT', :admin_id)
                    RETURNING school_id
                """), {"admin_id": admin_user_id})
                print("[INFO] Created default school")
            
            # Get the first school
            result = db.execute(text("SELECT school_id FROM schools LIMIT 1"))
            default_school_id = result.scalar()
            
            # Add school_id column (nullable first)
            db.execute(text("""
                ALTER TABLE classes 
                ADD COLUMN school_id INTEGER;
            """))
            
            # Set all existing classes to default school
            db.execute(text("""
                UPDATE classes 
                SET school_id = :school_id 
                WHERE school_id IS NULL
            """), {"school_id": default_school_id})
            
            # Make it NOT NULL
            db.execute(text("""
                ALTER TABLE classes 
                ALTER COLUMN school_id SET NOT NULL;
                ALTER TABLE classes 
                ADD CONSTRAINT classes_school_id_fkey 
                FOREIGN KEY (school_id) REFERENCES schools(school_id);
            """))
            print("[SUCCESS] Added school_id to classes table")
        else:
            print("[INFO] classes.school_id already exists")
        
        # Update unique constraints
        print("[INFO] Updating unique constraints...")
        
        # Drop old unique constraints if they exist
        try:
            db.execute(text("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_username_key"))
            db.execute(text("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key"))
            db.execute(text("ALTER TABLE classes DROP CONSTRAINT IF EXISTS classes_class_code_key"))
        except Exception as e:
            print(f"   [INFO] Some constraints may not exist: {e}")
        
        # Add new composite unique constraints
        try:
            db.execute(text("""
                ALTER TABLE users 
                ADD CONSTRAINT uq_user_username_school 
                UNIQUE (username, school_id)
            """))
        except Exception as e:
            print(f"   [INFO] Constraint may already exist: {e}")
        
        try:
            db.execute(text("""
                ALTER TABLE users 
                ADD CONSTRAINT uq_user_email_school 
                UNIQUE (email, school_id)
            """))
        except Exception as e:
            print(f"   [INFO] Constraint may already exist: {e}")
        
        try:
            db.execute(text("""
                ALTER TABLE classes 
                ADD CONSTRAINT uq_class_code_school 
                UNIQUE (class_code, school_id)
            """))
        except Exception as e:
            print(f"   [INFO] Constraint may already exist: {e}")
        
        db.commit()
        print("[SUCCESS] Migration completed successfully!")
        print()
        print("Next: Run seed_schools_data.py to create Super Admin and sample schools")
        
    except Exception as e:
        print(f"[ERROR] Migration failed: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    migrate_database()

