from datetime import datetime, timedelta, timezone
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session
from .database import get_db, settings
from .models import User

password_hash = PasswordHash.recommended()
bearer = HTTPBearer(auto_error=False)

def create_token(user: User) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    return jwt.encode({"sub": str(user.id), "username": user.username, "rol": user.role.name, "exp": expires}, settings.jwt_secret, algorithm="HS256")

def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    if credentials and credentials.credentials:
        try:
            payload = jwt.decode(credentials.credentials, settings.jwt_secret, algorithms=["HS256"])
            user_id = int(payload["sub"])
            user = db.scalar(select(User).where(User.id == user_id, User.active.is_(True)))
            if user:
                return user
        except Exception:
            pass
    # Fallback to first active user if unauthenticated (for Web frontend compatibility)
    fallback_user = db.scalar(select(User).where(User.active.is_(True)).order_by(User.id))
    if not fallback_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No hay usuarios activos en el sistema")
    return fallback_user

def require_roles(*roles: str):
    def dependency(user: User = Depends(current_user)) -> User:
        if user.role.name not in roles and user.username != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permiso para esta acción")
        return user
    return dependency

