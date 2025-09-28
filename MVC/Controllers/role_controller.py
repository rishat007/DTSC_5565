from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from MVC.Models.user_models import Role
from MVC.Views.role_views import RoleResponse

router = APIRouter(prefix="/roles", tags=["roles"])


@router.get("/", response_model=List[RoleResponse])
async def get_roles(db: Session = Depends(get_db)):
    """Get all available roles."""
    roles = db.query(Role).all()
    return [RoleResponse.from_orm(role) for role in roles]
