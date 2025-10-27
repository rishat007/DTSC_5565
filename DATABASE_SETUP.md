# Database Setup Guide for Class Management

This guide will help you update your SafeText Guardian database to include the new class management features.

## 🚀 Quick Setup

### Option 1: Automated Setup
```bash
python setup_database.py
```
This will give you options to either:
- Fresh installation (if starting from scratch)
- Update existing database (if you already have data)

### Option 2: Manual Setup

#### For Fresh Installation
```bash
python init_database.py
```

#### For Existing Database
```bash
python update_database.py
```

## 📋 What Gets Added

### New Database Tables

#### 1. **classes** table
```sql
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
);
```

#### 2. **class_teachers** table
```sql
CREATE TABLE class_teachers (
    class_teacher_id SERIAL PRIMARY KEY,
    class_id INTEGER NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
    teacher_id INTEGER NOT NULL REFERENCES users(user_id),
    is_primary BOOLEAN DEFAULT FALSE,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

#### 3. **class_students** table
```sql
CREATE TABLE class_students (
    class_student_id SERIAL PRIMARY KEY,
    class_id INTEGER NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(user_id),
    enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);
```

## 🔧 Prerequisites

### 1. Database Connection
Make sure your `config.py` has the correct database URL:
```python
database_url: str = "postgresql://username:password@localhost:5432/your_database"
```

### 2. Required Python Packages
```bash
pip install -r requirements.txt
```

### 3. Database Server
Ensure your PostgreSQL server is running and accessible.

## 📊 Sample Data

After setup, you'll have:

### Default Users
- **Admin**: admin@example.com / admin123
- **Teachers**: teacher1@school.edu, teacher2@school.edu / TeacherPass123
- **Parents**: parent1@school.edu / ParentPass123  
- **Students**: student1@school.edu, student2@school.edu, student3@school.edu / StudentPass123

### Sample Classes
- **MATH101**: Mathematics 101 (assigned to teachers and students)
- **SCI101**: Science 101 (assigned to teachers and students)

## 🧪 Testing the Setup

### 1. Start the Server
```bash
python run.py
```

### 2. Test API Endpoints
```bash
python test_class_api.py
```

### 3. Check API Documentation
- **Swagger UI**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc

## 🔍 Verification

### Check Tables Exist
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('classes', 'class_teachers', 'class_students');
```

### Check Sample Data
```sql
-- Check classes
SELECT * FROM classes;

-- Check class assignments
SELECT c.class_name, u.username, ct.is_primary
FROM classes c
JOIN class_teachers ct ON c.class_id = ct.class_id
JOIN users u ON ct.teacher_id = u.user_id;

-- Check student enrollments
SELECT c.class_name, u.username, cs.is_active
FROM classes c
JOIN class_students cs ON c.class_id = cs.class_id
JOIN users u ON cs.student_id = u.user_id;
```

## 🚨 Troubleshooting

### Common Issues

#### 1. **Database Connection Failed**
- Check your `config.py` database URL
- Ensure PostgreSQL is running
- Verify credentials and database name

#### 2. **Permission Denied**
- Make sure your database user has CREATE TABLE permissions
- Check if the database exists

#### 3. **Tables Already Exist**
- The scripts will skip existing tables
- Use `update_database.py` for existing databases

#### 4. **Import Errors**
- Make sure you're in the project root directory
- Check that all required packages are installed

### Getting Help

If you encounter issues:

1. **Check the logs** - Look for specific error messages
2. **Verify database connection** - Test with a simple query
3. **Check file permissions** - Ensure scripts can read/write
4. **Review configuration** - Double-check database settings

## 📚 Next Steps

After successful setup:

1. **Start the server**: `python run.py`
2. **Test the API**: Use the provided test script
3. **Explore endpoints**: Check the Swagger documentation
4. **Create your own classes**: Use the admin endpoints
5. **Assign teachers and students**: Use the assignment endpoints

## 🔐 Security Notes

- Change default passwords in production
- Use environment variables for database credentials
- Enable SSL for database connections in production
- Regularly backup your database

---

**Need help?** Check the main README.md or contact the development team.
