"""Finding and creating accounts."""
import secrets
from typing import Optional

from sqlalchemy.orm import Session

from .. import models
from ..services import auth_service


def get_user_by_email(db: Session, email: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.email == email).first()


def get_agent(db: Session, agent_id: int) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.id == agent_id, models.User.role == "agent").first()


def create_customer(db: Session, name: str, email: str, password: str) -> models.User:
    """Every sign-up creates a customer. Agents and admins are set in the database."""
    user = models.User(
        name=name,
        email=email,
        hashed_password=auth_service.get_password_hash(password),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_or_create_customer(db: Session, name: str, email: str) -> models.User:
    """
    For people who never chose a password: public ticket forms and Google sign-in.
    A new account gets a random password that nobody knows.

    If the email already has an account, that account is returned, whatever its role.
    So Google and password sign-in share one account per email.
    """
    return get_user_by_email(db, email) or create_customer(db, name, email, secrets.token_urlsafe(32))
