# SafeText Guardian Approval System Guide

## Overview

The SafeText Guardian API now includes a comprehensive approval workflow system that ensures proper authorization for all user management operations. This system implements the exact requirements you specified for role-based permissions and approval workflows.

## Approval Workflow Rules

### 1. User Creation Rules

#### **Admin Users**
- ✅ **Can create any user** (Admin, Teacher, Parent, Student)
- ✅ **Auto-approved** - No approval needed
- ✅ **Can create other admins**

#### **Teacher/Parent Users**
- ✅ **Can create students** - Auto-approved
- ✅ **Can create their own account** - Requires admin approval
- ❌ **Cannot create other teachers/parents/admins**

#### **Student Users**
- ❌ **Cannot create any users**

### 2. User Edit/Delete Rules

#### **Admin Users**
- ✅ **Can edit/delete any user** - Auto-approved
- ✅ **No approval needed**

#### **Teacher/Parent Users**
- ✅ **Can edit/delete students they created** - Auto-approved
- ✅ **Can edit/delete their own profile** - Requires admin approval
- ❌ **Cannot edit/delete other teachers/parents/admins**

#### **Student Users**
- ✅ **Can edit/delete their own profile** - Requires teacher/parent approval
- ❌ **Cannot edit/delete other users**

## API Response Codes

### Success Codes
- `200 OK` - Action completed successfully
- `201 Created` - User created successfully
- `202 Accepted` - Request submitted for approval

### Error Codes
- `400 Bad Request` - Invalid data or validation error
- `401 Unauthorized` - Authentication required
- `403 Forbidden` - Insufficient permissions or account not approved
- `404 Not Found` - User or resource not found

## Approval Request Status

### Status Values
- `pending` - Waiting for approval
- `approved` - Request approved and executed
- `rejected` - Request rejected

### Request Types
- `create` - User creation request
- `edit` - User update request
- `delete` - User deletion request

## Example Workflows

### Scenario 1: Teacher Creates Student
```bash
# Teacher creates a student
POST /users/
{
  "email": "student@school.edu",
  "username": "student123",
  "password": "SecurePass123",
  "role_id": 4  # Student role
}

# Response: 201 Created (auto-approved)
# Student is immediately active and can login
```

### Scenario 2: Teacher Creates Their Own Account
```bash
# Teacher creates their own account
POST /users/
{
  "email": "teacher@school.edu",
  "username": "teacher123",
  "password": "SecurePass123",
  "role_id": 2  # Teacher role
}

# Response: 201 Created
# User is created but is_approved = false
# Admin must approve before teacher can login
```

### Scenario 3: Student Updates Profile
```bash
# Student updates their profile
PUT /users/5
{
  "email": "newemail@school.edu"
}

# Response: 202 Accepted
# Update request submitted for approval
# Teacher/Parent must approve the change
```

### Scenario 4: Admin Approves Request
```bash
# Admin approves a pending request
POST /approvals/1/approve

# Response: 200 OK
# Request approved and changes applied
```

## Database Tables

### Roles Table
```sql
CREATE TABLE roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(20) UNIQUE NOT NULL CHECK (role_name IN ('Admin', 'Teacher', 'Parent', 'Student'))
);
```

### Users Table
```sql
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id INT NOT NULL REFERENCES roles(role_id),
    created_by INT REFERENCES users(user_id) ON DELETE SET NULL,
    is_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Approval Requests Table
```sql
CREATE TABLE approval_requests (
    request_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    requested_action VARCHAR(20) NOT NULL CHECK (requested_action IN ('create', 'edit', 'delete')),
    details JSONB,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    requested_by INT NOT NULL REFERENCES users(user_id),
    reviewed_by INT REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP
);
```

## Getting Started

### 1. Initialize Database
```bash
python init_db.py
```

### 2. Create Admin User
When prompted during initialization, create an admin user:
- Email: admin@school.edu
- Username: admin
- Password: AdminPass123

### 3. Login as Admin
```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@school.edu",
    "password": "AdminPass123"
  }'
```

### 4. Create Teachers/Parents
```bash
curl -X POST "http://localhost:8000/users/" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@school.edu",
    "username": "teacher123",
    "password": "TeacherPass123",
    "role_id": 2
  }'
```

### 5. Approve Teacher Account
```bash
# Get pending approvals
curl -X GET "http://localhost:8000/approvals/pending" \
  -H "Authorization: Bearer ADMIN_TOKEN"

# Approve the request
curl -X POST "http://localhost:8000/approvals/1/approve" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

## Monitoring and Analytics

### Admin Dashboard Endpoints
- `GET /approvals/statistics` - Get approval statistics
- `GET /approvals/activity` - Get system activity
- `GET /users/statistics/overview` - Get user statistics

### Audit Trail
All actions are logged in the `audit_logs` table:
- User creation, updates, deletions
- Approval requests and decisions
- Login attempts
- Permission changes

## Security Considerations

1. **Approval Required**: Most user operations require approval
2. **Role-based Access**: Users can only perform actions allowed by their role
3. **Audit Logging**: All actions are logged for security monitoring
4. **JWT Authentication**: Secure token-based authentication
5. **Password Hashing**: Bcrypt for secure password storage

## Troubleshooting

### Common Issues

1. **"Account not approved" error**
   - User account exists but needs admin approval
   - Admin should approve the account via `/approvals/pending`

2. **"Access denied" error**
   - User doesn't have permission for the action
   - Check role permissions and approval status

3. **"Request submitted for approval"**
   - Action requires approval from admin/teacher/parent
   - Check `/approvals/my-requests` for status

### Getting Help

- Check the API documentation at `/docs`
- Review audit logs for action history
- Verify user roles and approval status
- Contact system administrator for permission issues
