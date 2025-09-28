# SafeText Guardian API

A FastAPI-based backend for the SafeText Guardian Real-Time Toxicity Monitoring System. This API provides comprehensive user management with an approval workflow system for teachers, parents, administrators, and students.

## Features

- **Approval Workflow System**: Multi-level approval system for user management
- **Role-based Permissions**: Granular permissions based on user roles
- **User Management**: Create, read, update, and delete users with approval workflow
- **Authentication**: JWT-based authentication system
- **Audit Logging**: Complete audit trail for all user actions
- **Student Management**: Specialized student record management
- **Dashboard Analytics**: Comprehensive statistics and reporting
- **Password Management**: Secure password hashing and change functionality

## User Roles & Permissions

### **Admin**
- Can create, edit, delete any user
- Can approve/reject all requests
- Can create other admins
- Full system access

### **Teacher**
- Can create students (auto-approved)
- Can edit/delete students they created
- Can create their own account (requires admin approval)
- Can edit their own profile (requires admin approval)

### **Parent**
- Can create students (auto-approved)
- Can edit/delete students they created
- Can create their own account (requires admin approval)
- Can edit their own profile (requires admin approval)

### **Student**
- Can view and edit their own profile (requires teacher/parent approval)
- Can delete their own account (requires teacher/parent approval)
- Cannot create other users

## API Endpoints

### Authentication
- `POST /auth/login` - User login and token generation

### Role Management
- `GET /roles` - Get all available roles

### User Management
- `POST /users/` - Create a new user (with approval workflow)
- `GET /users/` - Get list of users with pagination and filtering
- `GET /users/{user_id}` - Get a specific user by ID
- `PUT /users/{user_id}` - Update a user (with approval workflow)
- `DELETE /users/{user_id}` - Delete a user (with approval workflow)
- `PUT /users/{user_id}/password` - Change user password

### User Profile Management
- `GET /users/me/profile` - Get current user's profile
- `PUT /users/me/profile` - Update current user's profile (with approval workflow)

### Student Management
- `POST /students/` - Create a student record (Teachers/Parents only)
- `GET /students/` - Get list of students

### Approval System
- `GET /approvals/pending` - Get pending approval requests (Admin only)
- `POST /approvals/{request_id}/approve` - Approve a request (Admin only)
- `POST /approvals/{request_id}/reject` - Reject a request (Admin only)
- `GET /approvals/statistics` - Get approval statistics (Admin only)
- `GET /approvals/activity` - Get system activity (Admin only)
- `GET /approvals/my-requests` - Get current user's approval requests
- `GET /approvals/user/{user_id}/requests` - Get approval requests for a user

### Statistics and Analytics
- `GET /users/statistics/overview` - Get user statistics for dashboard (Admin only)

### System
- `GET /` - API information
- `GET /health` - Health check

## Installation and Setup

### Prerequisites
- Python 3.8+
- PostgreSQL database
- pip (Python package manager)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd safetext-guardian-backend
```

### 2. Create Virtual Environment
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Database Setup
1. Create a PostgreSQL database:
```sql
CREATE DATABASE safetext_guardian;
```

2. Update the database URL in `config.py`:
```python
database_url: str = "postgresql://username:password@localhost:5432/safetext_guardian"
```

3. Initialize the database with roles and optionally create an admin user:
```bash
python init_db.py
```

### 5. Run the Application
```bash
python main.py
```

Or using uvicorn directly:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

## API Documentation

Once the server is running, you can access:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Usage Examples

### 1. Create a User (with Approval Workflow)
```bash
curl -X POST "http://localhost:8000/users/" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@school.edu",
    "username": "teacher123",
    "password": "SecurePass123",
    "role_id": 2
  }'
```

### 2. Login
```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@school.edu",
    "password": "SecurePass123"
  }'
```

### 3. Get Users with Pagination
```bash
curl -X GET "http://localhost:8000/users/?page=1&size=10&role_id=2" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Update User (with Approval Workflow)
```bash
curl -X PUT "http://localhost:8000/users/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newemail@school.edu"
  }'
```

### 5. Approve a Request (Admin only)
```bash
curl -X POST "http://localhost:8000/approvals/1/approve" \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN"
```

### 6. Get Pending Approvals (Admin only)
```bash
curl -X GET "http://localhost:8000/approvals/pending" \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN"
```

## Database Schema

### Roles Table
- `role_id`: Primary key
- `role_name`: Role name (Admin, Teacher, Parent, Student)

### Users Table
- `user_id`: Primary key
- `email`: Unique email address
- `username`: Unique username
- `password_hash`: Bcrypt hashed password
- `role_id`: Foreign key to roles table
- `created_by`: User who created this account
- `is_approved`: Approval status (requires admin approval)
- `created_at`: Account creation timestamp
- `updated_at`: Last update timestamp

### Approval Requests Table
- `request_id`: Primary key
- `user_id`: User requesting the change
- `requested_action`: Action type (create, edit, delete)
- `details`: JSON details of the requested change
- `status`: Request status (pending, approved, rejected)
- `requested_by`: User who made the request
- `reviewed_by`: Admin who reviewed the request
- `created_at`: Request creation timestamp
- `reviewed_at`: Review timestamp

### Students Table
- `student_id`: Primary key (references users.user_id)
- `grade_level`: Student's grade level
- `parent_id`: Associated parent user
- `teacher_id`: Associated teacher user
- `additional_info`: JSON for additional student information

### Audit Logs Table
- `log_id`: Primary key
- `user_id`: User who performed the action
- `action`: Action performed
- `target_user`: User affected by the action
- `timestamp`: When the action occurred
- `details`: JSON details of the action

## Security Features

- **Approval Workflow**: Multi-level approval system for user management
- **Role-based Access Control**: Granular permissions based on user roles
- **Password Hashing**: Bcrypt for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Audit Logging**: Complete audit trail for all actions
- **Input Validation**: Pydantic schemas for data validation
- **SQL Injection Protection**: SQLAlchemy ORM protection
- **CORS Support**: Configurable cross-origin resource sharing

## Development

### Project Structure
```
├── main.py              # FastAPI application and main routes
├── models.py            # SQLAlchemy database models
├── schemas.py           # Pydantic schemas for validation
├── crud.py              # Database CRUD operations with approval workflow
├── auth.py              # Authentication and role-based access control
├── approval_routes.py   # Approval system API endpoints
├── audit.py             # Audit logging system
├── database.py          # Database configuration
├── config.py            # Application configuration
├── init_db.py           # Database initialization script
├── run.py               # Development server runner
├── test_api.py          # API testing script
├── requirements.txt     # Python dependencies
└── README.md           # This file
```

### Adding New Features
1. Update models in `models.py` for new database tables
2. Create Pydantic schemas in `schemas.py` for validation
3. Implement CRUD operations in `crud.py`
4. Add API endpoints in `main.py`
5. Update this README with new endpoint documentation

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is part of the SafeText Guardian system for educational use.

## Support

For support and questions, please contact the development team:
- S M Saiful Islam Badhon (Team Lead): smsaifulislambadhon@my.unt.edu
- Md Al Samiul Amin Rishat: mdalsamiulaminrishat@my.unt.edu
- Abhaya Ladalla: AbhayaLadalla@my.unt.edu
- Sri Sasank Chowdary Kandru: SriSasankChowdaryKandru@my.unt.edu
