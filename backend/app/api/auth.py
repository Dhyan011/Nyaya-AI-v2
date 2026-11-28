"""Auth routes: signup, login, me."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.security import hash_password, verify_password, create_access_token
from ..core.deps import get_current_user
from ..db.session import get_db
from ..db.models import User
from .schemas import UserCreate, UserLogin, UserOut, TokenOut


router = APIRouter(prefix="/api/auth", tags=["auth"])
DEMO_ENVS = {"development", "dev", "test"}


def demo_login_is_enabled() -> bool:
    return settings.demo_login_enabled and settings.app_env.lower() in DEMO_ENVS


@router.get("/demo-status")
def demo_status():
    """Expose demo credentials only when the development-only demo is enabled."""
    if not demo_login_is_enabled():
        return {"enabled": False}
    return {
        "enabled": True,
        "email": settings.demo_email,
        "password": settings.demo_password,
        "notice": "Shared demo workspace. Do not enter personal or case information.",
    }


@router.post("/signup", response_model=TokenOut, status_code=201)
def signup(payload: UserCreate, db: Session = Depends(get_db)):
    email = str(payload.email).strip().casefold()
    if email == settings.demo_email.strip().casefold():
        raise HTTPException(409, detail="This email is reserved for the development demo account")
    if db.query(User).filter(func.lower(User.email) == email).first():
        raise HTTPException(400, detail="Email already registered")
    user = User(
        email=email,
        name=payload.name,
        # Public signup must never be able to grant privileged roles.
        role="citizen",
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    email = str(payload.email).strip().casefold()
    is_demo_credentials = (
        demo_login_is_enabled()
        and email == settings.demo_email.strip().casefold()
        and payload.password == settings.demo_password
    )
    user = db.query(User).filter(func.lower(User.email) == email).first()
    if is_demo_credentials and user is None:
        user = User(
            email=email,
            name="NyayaAI Demo",
            role="citizen",
            hashed_password=hash_password(settings.demo_password),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    if is_demo_credentials and user is not None and not verify_password(payload.password, user.hashed_password):
        raise HTTPException(409, detail="The demo email is already assigned to a different account")
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(401, detail="Invalid email or password")
    token = create_access_token(user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user
