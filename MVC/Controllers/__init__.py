"""
Controllers package for SafeText Guardian API
Contains all API route controllers
"""

from .auth_controller import router as auth_router
from .user_controller import router as user_router
from .approval_controller import router as approval_router
from .student_controller import router as student_router
from .role_controller import router as role_router

__all__ = [
    "auth_router",
    "user_router",
    "approval_router", 
    "student_router",
    "role_router"
]
