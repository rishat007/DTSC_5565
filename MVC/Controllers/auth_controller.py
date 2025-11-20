from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from MVC.Models.user_models import User, Role
from MVC.Views.user_views import UserLogin, TokenResponse, UserResponse, MessageResponse, RegistrationRequest, UserCreate
from MVC.Views.school_views import SchoolCreate
from MVC.Services.auth_service import AuthService
from MVC.Services.user_service import UserService
from MVC.Services.school_service import SchoolService

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/login", response_model=TokenResponse)
async def login(user_credentials: UserLogin, db: Session = Depends(get_db)):
    """Authenticate user and return access token."""
    auth_service = AuthService(db)
    user = auth_service.authenticate_user(user_credentials.email, user_credentials.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth_service.create_access_token_for_user(user)
    
    # Convert user to response format - include ALL user fields including profile_picture
    user_data = {
        "user_id": user.user_id,
        "email": user.email,
        "username": user.username,
        "role_id": user.role_id,
        "is_approved": user.is_approved,
        "created_by": user.created_by,
        "profile_picture": user.profile_picture,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "phone": user.phone,
        "bio": user.bio,
        "created_at": user.created_at,
        "updated_at": user.updated_at,
        "role": {"role_id": user.role.role_id, "role_name": user.role.role_name} if user.role else None
    }
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(**user_data)
    )


@router.post("/register", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
async def register_user(registration: RegistrationRequest, db: Session = Depends(get_db)):
    """Allow teachers and school admins to submit a registration request."""
    user_service = UserService(db)
    school_service = SchoolService(db)

    # Determine target role
    role = user_service.get_role_by_name(registration.role)
    if not role or role.role_name not in ["Admin", "Teacher"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only School Admin and Teacher roles are available for self-registration."
        )

    # Find a Super Admin to attribute the request to
    super_admin = (
        db.query(User)
        .join(Role)
        .filter(Role.role_name == "Super Admin")
        .order_by(User.user_id.asc())
        .first()
    )
    if not super_admin:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No Super Admin configured to receive registrations."
        )

    school_id = None
    created_school = None

    try:
        if role.role_name == "Admin":
            if not registration.school_name or not registration.school_code:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="School name and school code are required for School Admin registration."
                )

            school_payload = SchoolCreate(
                school_name=registration.school_name,
                school_code=registration.school_code,
                address=registration.school_address,
                phone=registration.school_phone,
                email=registration.school_email or registration.email
            )

            created_school = school_service.create_school(
                school_payload,
                created_by=super_admin.user_id
            )
            school_id = created_school.school_id
        else:
            if not registration.school_code:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="School code is required for Teacher registration."
                )
            school = school_service.get_school_by_code(registration.school_code.strip().upper())
            if not school:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="No school found with the provided code."
                )
            if not school.is_active:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="This school is currently inactive. Please contact the district administrator."
                )
            school_id = school.school_id

        # Create user with pending approval
        user_payload = UserCreate(
            email=registration.email,
            username=registration.username,
            password=registration.password,
            role_id=role.role_id,
            school_id=school_id,
            first_name=registration.first_name,
            last_name=registration.last_name,
            phone=registration.phone
        )

        user_service.create_user_with_approval(
            user=user_payload,
            created_by=super_admin.user_id,
            auto_approve=False
        )

    except HTTPException:
        if created_school:
            db.delete(created_school)
            db.commit()
        raise
    except ValueError as e:
        if created_school:
            db.delete(created_school)
            db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        if created_school:
            db.delete(created_school)
            db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete registration. Please try again later."
        ) from e

    if role.role_name == "Admin":
        message = "Registration received! A Super Admin will review your school request shortly."
    else:
        message = "Registration received! The selected school's admin team will review your request."

    return MessageResponse(message=message, success=True)
