# School-Based Multi-Tenancy Migration Guide

## Overview

The system has been restructured to support a SaaS-based multi-tenant architecture where:
- **Super Admin** (1 only) - Manages all schools
- **School/Admin** (multiple) - Each school has its own admin who manages that school's users, classes, and students
- **Teacher, Parent, Student** - Belong to a specific school

## Database Changes

### New Table: `schools`
- `school_id` (Primary Key)
- `school_name`
- `school_code` (Unique)
- `address`, `phone`, `email`
- `is_active`
- `created_by` (Super Admin user_id)
- `created_at`, `updated_at`

### Updated Tables

#### `users`
- Added `school_id` (Foreign Key to schools, NULL for Super Admin)
- Removed unique constraint on `username` and `email` (now unique per school)
- Added composite unique constraints: `(username, school_id)` and `(email, school_id)`

#### `classes`
- Added `school_id` (Foreign Key to schools, NOT NULL)
- Removed unique constraint on `class_code` (now unique per school)
- Added composite unique constraint: `(class_code, school_id)`

### New Role: `Super Admin`
- Added to roles table
- Has no `school_id` (NULL)
- Can create and manage all schools

## Setup Instructions

### 1. Run the Seed Script

```bash
python seed_schools_data.py
```

This will:
- Create all database tables (including new `schools` table)
- Initialize roles (including "Super Admin")
- Create a Super Admin user:
  - Username: `superadmin`
  - Password: `SuperAdmin123!`
  - Email: `superadmin@safetext.com`
- Create 3 sample schools:
  - Lincoln High School (LHS)
  - Roosevelt Middle School (RMS)
  - Washington Elementary (WES)
- Create school admins for each school:
  - `admin_lhs` / `Admin123!`
  - `admin_rms` / `Admin123!`
  - `admin_wes` / `Admin123!`

### 2. For Existing Databases

If you have existing data, you'll need to:

1. **Create the schools table and add school_id columns:**
   ```sql
   -- Add schools table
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

   -- Add school_id to users
   ALTER TABLE users ADD COLUMN school_id INTEGER REFERENCES schools(school_id);

   -- Add school_id to classes
   ALTER TABLE classes ADD COLUMN school_id INTEGER REFERENCES schools(school_id) NOT NULL;

   -- Add Super Admin role
   INSERT INTO roles (role_name) VALUES ('Super Admin') ON CONFLICT DO NOTHING;
   ```

2. **Migrate existing data:**
   - Create a default school for existing users
   - Assign all existing users to that school
   - Assign all existing classes to that school

3. **Update unique constraints:**
   ```sql
   -- Drop old unique constraints
   ALTER TABLE users DROP CONSTRAINT IF EXISTS users_username_key;
   ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;
   ALTER TABLE classes DROP CONSTRAINT IF EXISTS classes_class_code_key;

   -- Add new composite unique constraints
   ALTER TABLE users ADD CONSTRAINT uq_user_username_school UNIQUE (username, school_id);
   ALTER TABLE users ADD CONSTRAINT uq_user_email_school UNIQUE (email, school_id);
   ALTER TABLE classes ADD CONSTRAINT uq_class_code_school UNIQUE (class_code, school_id);
   ```

## API Endpoints

### School Management (Super Admin Only)

- `POST /schools/` - Create a new school
- `GET /schools/` - List all schools (with pagination)
- `GET /schools/{school_id}` - Get school details
- `PUT /schools/{school_id}` - Update school
- `DELETE /schools/{school_id}` - Deactivate school

### Extension Endpoints (Public)

- `GET /extension/schools` - Get all active schools (for dropdown)
- `GET /extension/classes?school_code=X` - Get classes for a school
- `GET /extension/students/{class_id}` - Get students for a class

## Authentication Changes

### New Auth Utilities

- `get_current_super_admin_user()` - Only Super Admin (no school_id)
- `get_current_admin_user()` - Super Admin or School Admin
- `get_current_school_admin_user()` - Only School Admin (has school_id)

### Scoping

All queries should now be scoped by school:
- School Admins can only see/manage users/classes in their school
- Teachers/Parents/Students can only see data in their school
- Super Admin can see everything across all schools

## Testing

1. **Login as Super Admin:**
   ```
   POST /auth/login
   {
     "username": "superadmin",
     "password": "SuperAdmin123!"
   }
   ```

2. **Create a new school:**
   ```
   POST /schools/
   {
     "school_name": "Test School",
     "school_code": "TEST",
     "email": "test@school.edu"
   }
   ```

3. **Login as School Admin:**
   ```
   POST /auth/login
   {
     "username": "admin_lhs",
     "password": "Admin123!"
   }
   ```

4. **Test Extension Dropdowns:**
   - Open browser extension options page
   - School dropdown should show all schools
   - Class dropdown should filter by selected school
   - Student dropdown should filter by selected class

## Notes

- **Username/Email Uniqueness:** Now scoped per school. Same username can exist in different schools.
- **Class Code Uniqueness:** Now scoped per school. Same class code can exist in different schools.
- **Super Admin:** Has no school_id and can manage all schools.
- **School Admin:** Has school_id and can only manage their school.

