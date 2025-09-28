# SafeText Guardian API - Project Structure

## 📁 Clean Project Organization

```
SafeText Guardian Backend/
├── 📄 main.py                    # FastAPI application entry point
├── 📄 run.py                     # Server runner script
├── 📄 config.py                  # Application configuration
├── 📄 database.py                # Database connection setup
├── 📄 requirements.txt           # Python dependencies
├── 📄 alembic.ini               # Database migration configuration
├── 📄 README.md                 # Main project documentation
├── 📄 APPROVAL_SYSTEM_GUIDE.md  # Approval workflow documentation
├── 📄 PROJECT_STRUCTURE.md      # This file
└── 📁 MVC/                      # Model-View-Controller Architecture
    ├── 📁 Controllers/           # API Route Controllers
    │   ├── __init__.py
    │   ├── auth_controller.py    # Authentication endpoints
    │   ├── user_controller.py    # User management endpoints
    │   ├── approval_controller.py # Approval workflow endpoints
    │   ├── student_controller.py # Student management endpoints
    │   └── role_controller.py    # Role management endpoints
    ├── 📁 Models/                # Database Models (SQLAlchemy)
    │   ├── __init__.py
    │   └── user_models.py        # All database models
    ├── 📁 Services/              # Business Logic Layer
    │   ├── __init__.py
    │   ├── auth_service.py       # Authentication business logic
    │   ├── user_service.py       # User management business logic
    │   ├── approval_service.py   # Approval workflow business logic
    │   ├── student_service.py    # Student management business logic
    │   └── audit_service.py      # Audit logging business logic
    ├── 📁 Views/                 # Data Validation & Serialization (Pydantic)
    │   ├── __init__.py
    │   ├── user_views.py         # User schemas
    │   ├── approval_views.py     # Approval schemas
    │   ├── student_views.py      # Student schemas
    │   ├── role_views.py         # Role schemas
    │   ├── audit_views.py        # Audit schemas
    │   └── statistics_views.py   # Statistics schemas
    └── 📁 Utils/                 # Utility Functions
        ├── __init__.py
        └── auth_utils.py         # Authentication utilities
```

## 🚀 Quick Start

1. **Install Dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure Database:**
   - Update `config.py` with your PostgreSQL credentials
   - Ensure PostgreSQL is running

3. **Run the Server:**
   ```bash
   python run.py
   ```

4. **Access API Documentation:**
   - Swagger UI: `http://localhost:8001/docs`
   - ReDoc: `http://localhost:8001/redoc`

## 🔧 Key Features

- **MVC Architecture**: Clean separation of concerns
- **JWT Authentication**: Secure token-based authentication
- **Approval Workflow**: Multi-level approval system
- **Role-based Permissions**: Granular access control
- **Audit Logging**: Complete action tracking
- **Database Integration**: PostgreSQL with SQLAlchemy ORM

## 📊 Database Schema

- **roles**: User roles (Admin, Teacher, Parent, Student)
- **users**: User accounts with approval status
- **approval_requests**: Pending approval requests
- **students**: Student-specific information
- **audit_logs**: System activity tracking

## 🔐 Default Admin Credentials

- **Email**: admin@example.com
- **Password**: admin123
- **Role**: Admin (auto-approved)

## 📝 API Endpoints

### Authentication
- `POST /auth/login` - User login

### User Management
- `POST /users/` - Create user
- `GET /users/` - List users
- `GET /users/{id}` - Get user details
- `PUT /users/{id}` - Update user
- `DELETE /users/{id}` - Delete user

### Approval Management
- `GET /approvals/` - List approval requests
- `PUT /approvals/{id}/approve` - Approve request
- `PUT /approvals/{id}/reject` - Reject request

### Student Management
- `POST /students/` - Create student
- `GET /students/` - List students
- `PUT /students/{id}` - Update student
- `DELETE /students/{id}` - Delete student

### Role Management
- `GET /roles/` - List all roles

## 🛠️ Development

The project follows MVC architecture with clear separation:
- **Controllers**: Handle HTTP requests/responses
- **Services**: Contain business logic
- **Models**: Define database structure
- **Views**: Handle data validation/serialization
- **Utils**: Provide utility functions

## 📚 Documentation

- `README.md` - Complete project documentation
- `APPROVAL_SYSTEM_GUIDE.md` - Detailed approval workflow guide
- `PROJECT_STRUCTURE.md` - This file
