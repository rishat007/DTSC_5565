from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import get_db, engine
from MVC.Models.user_models import Base
from MVC.Views.user_views import MessageResponse
from MVC.Controllers.auth_controller import router as auth_router
from MVC.Controllers.user_controller import router as user_router
from MVC.Controllers.profile_controller import router as profile_router
from MVC.Controllers.approval_controller import router as approval_router
from MVC.Controllers.student_controller import router as student_router
from MVC.Controllers.role_controller import router as role_router
from MVC.Controllers.class_controller import router as class_router
from MVC.Controllers.teacher_class_controller import router as teacher_class_router
from MVC.Controllers.toxic_text_controller import router as toxic_text_router
from MVC.Controllers.notification_controller import router as notification_router
from MVC.Controllers.extension_controller import router as extension_router
from MVC.Controllers.school_controller import router as school_router
from config import settings

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="API for SafeText Guardian - Real-Time Toxicity Monitoring System with Approval Workflow (MVC Architecture)",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Include all controller routes
app.include_router(auth_router)
app.include_router(user_router)
app.include_router(profile_router)
app.include_router(approval_router)
app.include_router(student_router)
app.include_router(role_router)
app.include_router(class_router)
app.include_router(teacher_class_router)
app.include_router(toxic_text_router)
app.include_router(notification_router)
app.include_router(extension_router)
app.include_router(school_router)

# Mount static files for uploaded images
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


@app.get("/", response_model=MessageResponse)
async def root():
    """Root endpoint with API information."""
    return MessageResponse(
        message=f"Welcome to {settings.app_name} v{settings.app_version} (MVC Architecture)",
        success=True
    )


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": settings.app_version, "architecture": "MVC"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
