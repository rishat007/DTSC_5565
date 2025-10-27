#!/usr/bin/env python3
"""
Simple script to add only the class management tables to existing database
No sample data, no user creation - just the tables
"""

import sys
from sqlalchemy import create_engine, text
from config import settings

def main():
    """Add class management tables to existing database."""
    print("Adding Class Management Tables to Existing Database")
    print("=" * 60)
    print("This will ONLY add the new tables. Your existing data is safe.")
    print()
    
    try:
        # Create database engine
        engine = create_engine(settings.database_url)
        
        # Test connection
        print("1. Testing database connection...")
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("SUCCESS: Database connection successful")
        
        # Check if tables already exist
        print("\n2. Checking if tables already exist...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name IN ('classes', 'class_teachers', 'class_students')
            """))
            existing_tables = [row[0] for row in result]
            
            if len(existing_tables) == 3:
                print("SUCCESS: All class management tables already exist!")
                print("   Your database is up to date.")
                return True
            
            print(f"   Found {len(existing_tables)} existing tables: {existing_tables}")
        
        # Create tables
        print("\n3. Creating class management tables...")
        with engine.connect() as conn:
            trans = conn.begin()
            
            try:
                # Create classes table
                print("   Creating 'classes' table...")
                conn.execute(text("""
                    CREATE TABLE classes (
                        class_id SERIAL PRIMARY KEY,
                        class_name VARCHAR(100) NOT NULL,
                        class_code VARCHAR(20) UNIQUE NOT NULL,
                        description TEXT,
                        subject VARCHAR(100),
                        grade_level VARCHAR(20),
                        created_by INTEGER NOT NULL REFERENCES users(user_id),
                        is_active BOOLEAN DEFAULT TRUE,
                        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                    )
                """))
                
                # Create index for class_code
                conn.execute(text("""
                    CREATE INDEX ix_classes_class_code ON classes (class_code)
                """))
                
                # Create class_teachers table
                print("   Creating 'class_teachers' table...")
                conn.execute(text("""
                    CREATE TABLE class_teachers (
                        class_teacher_id SERIAL PRIMARY KEY,
                        class_id INTEGER NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
                        teacher_id INTEGER NOT NULL REFERENCES users(user_id),
                        is_primary BOOLEAN DEFAULT FALSE,
                        assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                    )
                """))
                
                # Create class_students table
                print("   Creating 'class_students' table...")
                conn.execute(text("""
                    CREATE TABLE class_students (
                        class_student_id SERIAL PRIMARY KEY,
                        class_id INTEGER NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
                        student_id INTEGER NOT NULL REFERENCES users(user_id),
                        enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                        is_active BOOLEAN DEFAULT TRUE
                    )
                """))
                
                trans.commit()
                print("SUCCESS: All tables created successfully!")
                
            except Exception as e:
                trans.rollback()
                print(f"ERROR: Error creating tables: {e}")
                return False
        
        # Verify tables
        print("\n4. Verifying new tables...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name IN ('classes', 'class_teachers', 'class_students')
                ORDER BY table_name
            """))
            new_tables = [row[0] for row in result]
            
            if len(new_tables) == 3:
                print("SUCCESS: All tables verified successfully!")
                for table in new_tables:
                    print(f"   - {table}")
            else:
                print(f"ERROR: Expected 3 tables, found {len(new_tables)}")
                return False
        
        print("\n" + "=" * 60)
        print("Database update completed successfully!")
        print("\nNew tables added:")
        print("   - classes: Main class information")
        print("   - class_teachers: Teacher-class assignments") 
        print("   - class_students: Student-class assignments")
        print("\nYour existing data has been preserved")
        print("You can now use the class management API!")
        
        return True
        
    except Exception as e:
        print(f"ERROR: Database update failed: {e}")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
