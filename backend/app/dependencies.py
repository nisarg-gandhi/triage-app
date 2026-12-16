from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
import jwt
from jwt.exceptions import InvalidTokenError
from sqlalchemy.orm import Session
from . import crud, models
from .database import get_db
from .services import auth_service

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def require_role(*roles):
    def checker(current_user: models.User = Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return checker

def get_user_from_token(token: str, db: Session) -> models.User | None:
    """The user this login token belongs to, or None if the token is invalid or expired."""
    try:
        payload = jwt.decode(token, auth_service.SECRET_KEY, algorithms=[auth_service.ALGORITHM])
    except InvalidTokenError:
        return None
    email = payload.get("sub")
    return crud.get_user_by_email(db, email) if email else None

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    # "function" closes the connection before the reply, so background tasks don't hold it
    db: Session = Depends(get_db, scope="function"),
):
    user = get_user_from_token(token, db)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user
