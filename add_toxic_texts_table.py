#!/usr/bin/env python3
"""
Script to add the toxic texts table to existing database
This will add the new table for storing toxic text data from browser extensions
"""

import sys
from sqlalchemy import create_engine, text
from config import settings

def main():
    """Add toxic texts table to existing database."""
    print("🔧 Adding Toxic Texts Table to Existing Database")
    print("=" * 60)
    print("This will add the toxic_texts table for storing browser extension data.")
    print()
    
    try:
        # Create database engine
        engine = create_engine(settings.database_url)
        
        # Test connection
        print("1. Testing database connection...")
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("✅ Database connection successful")
        
        # Check if table already exists
        print("\n2. Checking if toxic_texts table already exists...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'toxic_texts'
            """))
            existing_table = result.fetchone()
            
            if existing_table:
                print("✅ Toxic texts table already exists!")
                print("   Your database is up to date.")
                return True
            
            print("   Table not found, will create it...")
        
        # Create table
        print("\n3. Creating toxic_texts table...")
        with engine.connect() as conn:
            trans = conn.begin()
            
            try:
                # Create toxic_texts table
                print("   Creating 'toxic_texts' table...")
                conn.execute(text("""
                    CREATE TABLE toxic_texts (
                        toxic_id SERIAL PRIMARY KEY,
                        student_id INTEGER NOT NULL REFERENCES users(user_id),
                        class_id INTEGER NOT NULL REFERENCES classes(class_id),
                        toxic_data JSONB NOT NULL,
                        severity_level VARCHAR(20) CHECK (severity_level IN ('low', 'medium', 'high', 'critical')),
                        detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                        is_resolved BOOLEAN DEFAULT FALSE,
                        resolved_at TIMESTAMP WITH TIME ZONE,
                        resolved_by INTEGER REFERENCES users(user_id),
                        notes TEXT
                    )
                """))
                
                # Create indexes for better performance
                print("   Creating indexes...")
                conn.execute(text("""
                    CREATE INDEX ix_toxic_texts_toxic_id ON toxic_texts (toxic_id)
                """))
                
                conn.execute(text("""
                    CREATE INDEX ix_toxic_texts_student_id ON toxic_texts (student_id)
                """))
                
                conn.execute(text("""
                    CREATE INDEX ix_toxic_texts_class_id ON toxic_texts (class_id)
                """))
                
                conn.execute(text("""
                    CREATE INDEX ix_toxic_texts_detected_at ON toxic_texts (detected_at)
                """))
                
                conn.execute(text("""
                    CREATE INDEX ix_toxic_texts_is_resolved ON toxic_texts (is_resolved)
                """))
                
                conn.execute(text("""
                    CREATE INDEX ix_toxic_texts_severity_level ON toxic_texts (severity_level)
                """))
                
                trans.commit()
                print("✅ Toxic texts table created successfully!")
                
            except Exception as e:
                trans.rollback()
                print(f"❌ Error creating table: {e}")
                return False
        
        # Verify table
        print("\n4. Verifying new table...")
        with engine.connect() as conn:
            result = conn.execute(text("""
                SELECT table_name, column_name, data_type, is_nullable
                FROM information_schema.columns 
                WHERE table_schema = 'public' 
                AND table_name = 'toxic_texts'
                ORDER BY ordinal_position
            """))
            columns = result.fetchall()
            
            if len(columns) > 0:
                print("✅ Table verified successfully!")
                print("   Columns created:")
                for col in columns:
                    nullable = "NULL" if col[3] == "YES" else "NOT NULL"
                    print(f"   - {col[1]} ({col[2]}) {nullable}")
            else:
                print("❌ Table verification failed")
                return False
        
        print("\n" + "=" * 60)
        print("🎉 Database update completed successfully!")
        print("\n📝 New table added:")
        print("   - toxic_texts: Store toxic text data from browser extensions")
        print("   - Includes student_id, class_id, toxic_data (JSON), severity_level")
        print("   - Tracks resolution status and notes")
        print("\n✅ Your existing data has been preserved")
        print("🚀 You can now use the toxic text API endpoints!")
        
        return True
        
    except Exception as e:
        print(f"❌ Database update failed: {e}")
        return False

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
