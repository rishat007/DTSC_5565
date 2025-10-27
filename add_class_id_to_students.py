#!/usr/bin/env python3
"""
Script to add class_id column to the students table
This will add the class_id foreign key to link students with classes
"""

import sys
from sqlalchemy import create_engine, text
from config import settings

def main():
    """Add class_id column to students table."""
    print("🔧 Adding class_id Column to Students Table")
    print("=" * 60)
    print("This will add the class_id foreign key to the students table.")
    print()
    
    try:
        # Create database engine
        engine = create_engine(settings.database_url)
        
        # Test connection
        print("1. Testing database connection...")
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("✅ Database connection successful")
        
        # Check if column already exists
        print("\n2. Checking if class_id column already exists...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'students'
                AND column_name = 'class_id'
            """))
            existing_column = result.fetchone()
            
            if existing_column:
                print("✅ class_id column already exists!")
                print("   Your database is up to date.")
                return True
            
            print("   Column not found, will create it...")
        
        # Check if classes table exists
        print("\n3. Checking if classes table exists...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'classes'
            """))
            classes_table = result.fetchone()
            
            if not classes_table:
                print("❌ Classes table not found!")
                print("   Please run 'python add_class_tables.py' first to create the classes table.")
                return False
            
            print("✅ Classes table exists")
        
        # Add column
        print("\n4. Adding class_id column to students table...")
        with engine.connect() as conn:
            trans = conn.begin()
            
            try:
                # Add class_id column
                print("   Adding 'class_id' column...")
                conn.execute(text("""
                    ALTER TABLE students 
                    ADD COLUMN class_id INTEGER
                """))
                
                # Add foreign key constraint
                print("   Adding foreign key constraint...")
                conn.execute(text("""
                    ALTER TABLE students 
                    ADD CONSTRAINT fk_students_class_id 
                    FOREIGN KEY (class_id) REFERENCES classes(class_id)
                """))
                
                # Add index for better performance
                print("   Creating index...")
                conn.execute(text("""
                    CREATE INDEX ix_students_class_id ON students (class_id)
                """))
                
                trans.commit()
                print("✅ class_id column added successfully!")
                
            except Exception as e:
                trans.rollback()
                print(f"❌ Error adding column: {e}")
                return False
        
        # Verify column
        print("\n5. Verifying new column...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'students'
                AND column_name = 'class_id'
            """))
            column_info = result.fetchone()
            
            if column_info:
                print("✅ Column verified successfully!")
                print(f"   Column: {column_info[0]}")
                print(f"   Type: {column_info[1]}")
                print(f"   Nullable: {column_info[2]}")
                print(f"   Default: {column_info[3]}")
            else:
                print("❌ Column verification failed")
                return False
        
        # Check foreign key constraint
        print("\n6. Verifying foreign key constraint...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT constraint_name, constraint_type
                FROM information_schema.table_constraints 
                WHERE table_schema = 'public' 
                AND table_name = 'students'
                AND constraint_name = 'fk_students_class_id'
            """))
            constraint_info = result.fetchone()
            
            if constraint_info:
                print("✅ Foreign key constraint verified!")
                print(f"   Constraint: {constraint_info[0]}")
                print(f"   Type: {constraint_info[1]}")
            else:
                print("❌ Foreign key constraint verification failed")
                return False
        
        print("\n" + "=" * 60)
        print("🎉 Database update completed successfully!")
        print("\n📝 Changes made:")
        print("   - Added 'class_id' column to students table")
        print("   - Added foreign key constraint to classes table")
        print("   - Created index for better performance")
        print("\n✅ Your existing data has been preserved")
        print("🚀 Students can now be associated with classes!")
        
        return True
        
    except Exception as e:
        print(f"❌ Database update failed: {e}")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
