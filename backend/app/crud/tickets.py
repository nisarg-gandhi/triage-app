"""Reading, creating and updating tickets."""
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy import or_
from sqlalchemy.orm import Session

from .. import models, schemas
from .users import get_or_create_customer

# Tickets someone still has to work on
ACTIVE_STATUSES = ["open", "in_progress"]


def visible_tickets(db: Session, user_id: int, role: str):
    """
    The tickets this person may see:
    - users: only their own
    - agents: assigned to them, or unassigned (so agents can't see each other's tickets)
    - admins: all
    """
    query = db.query(models.Ticket)
    if role == "user":
        return query.filter(models.Ticket.user_id == user_id)
    if role == "agent":
        return query.filter(
            or_(
                models.Ticket.assigned_agent_id == user_id,
                models.Ticket.assigned_agent_id.is_(None),
            )
        )
    return query


def get_tickets(
    db: Session,
    user_id: int,
    role: str = "user",
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    urgency: Optional[str] = None
):
    query = visible_tickets(db, user_id, role)

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                models.Ticket.subject.ilike(search_term),
                models.Ticket.customer_name.ilike(search_term),
                models.Ticket.message.ilike(search_term)
            )
        )

    if status:
        query = query.filter(models.Ticket.status == status)

    if category:
        query = query.filter(models.Ticket.category == category)

    if urgency:
        query = query.filter(models.Ticket.urgency == urgency)

    return query.order_by(models.Ticket.id.desc()).offset(skip).limit(limit).all()


def get_ticket(db: Session, ticket_id: int, user_id: int, role: str = "user"):
    return visible_tickets(db, user_id, role).filter(models.Ticket.id == ticket_id).first()


def get_needs_review_tickets(db: Session, user_id: int, role: str = "user", skip: int = 0, limit: int = 100):
    query = db.query(models.Ticket).filter(
        models.Ticket.needs_review == True,
        models.Ticket.status == "open"
    )

    # Only filter by user_id for regular users; admins and agents see all needs-review tickets
    if role == "user":
        query = query.filter(models.Ticket.user_id == user_id)

    return query.order_by(models.Ticket.id.desc()).offset(skip).limit(limit).all()


def get_my_queue(db: Session, agent_id: int) -> List[models.Ticket]:
    """
    Return all open/in_progress tickets assigned to a specific agent.
    Used for the agent's My Queue view.
    """
    return (
        db.query(models.Ticket)
        .filter(
            models.Ticket.assigned_agent_id == agent_id,
            models.Ticket.status.in_(ACTIVE_STATUSES),
        )
        .order_by(models.Ticket.id.desc())
        .all()
    )


def create_ticket(db: Session, ticket: schemas.TicketCreate, user_id: int, user: models.User):
    """
    Save a new ticket straight away, without waiting for the AI.
    classify_saved_ticket() fills in the AI fields afterwards.
    """
    db_ticket = models.Ticket(
        user_id=user_id,
        customer_name=user.name,
        customer_email=user.email,
        subject=ticket.subject,
        message=ticket.message,
        status="open", # Default status when a ticket is created
        needs_review=True, # If the AI never finishes, a human still sees the ticket
    )
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket


def count_recent_public_tickets(db: Session, email: str, window_hours: int = 1) -> int:
    """
    Count tickets submitted from this email address in the last `window_hours` hours.
    Queries tickets.customer_email directly (denormalized column) — no join needed.
    Used for basic spam protection on the public endpoint.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(hours=window_hours)
    return (
        db.query(models.Ticket)
        .filter(
            models.Ticket.customer_email == email,
            models.Ticket.created_at >= cutoff,
        )
        .count()
    )


def create_public_ticket(
    db: Session,
    ticket_data: schemas.PublicTicketCreate,
) -> schemas.PublicTicketResponse:
    """
    End-to-end handler for unauthenticated ticket submission.
    Resolves (or creates) a guest user, then delegates to the existing
    create_ticket(). The router starts AI classification in the background.
    Returns a minimal PublicTicketResponse — no internal AI fields exposed.
    """
    user = get_or_create_customer(db, name=ticket_data.name, email=ticket_data.email)

    ticket_create = schemas.TicketCreate(
        subject=ticket_data.subject,
        message=ticket_data.message,
    )
    db_ticket = create_ticket(db=db, ticket=ticket_create, user_id=user.id, user=user)

    return schemas.PublicTicketResponse(
        ticket_id=db_ticket.id,
        status=db_ticket.status,
        message="Ticket submitted successfully",
    )


def update_ticket_status(db: Session, ticket_id: int, status: str, user_id: int, role: str = "user"):
    db_ticket = get_ticket(db, ticket_id, user_id, role=role)
    if db_ticket:
        db_ticket.status = status

        # Set or clear resolved_at
        if status == "resolved":
            db_ticket.resolved_at = datetime.now(timezone.utc)
        else:
            db_ticket.resolved_at = None

        # Set or clear closed_at
        if status == "closed":
            db_ticket.closed_at = datetime.now(timezone.utc)
        else:
            db_ticket.closed_at = None

        db.commit()
        db.refresh(db_ticket)

    return db_ticket


def assign_agent(
    db: Session,
    ticket_id: int,
    agent_id: int,
    reason: str,
) -> Optional[models.Ticket]:
    """
    Assign an agent to a ticket.

    Sets assigned_agent_id, assigned_at, and assignment_reason.
    Returns the updated ticket or None if not found.
    """
    db_ticket = db.get(models.Ticket, ticket_id)
    if not db_ticket:
        return None

    db_ticket.assigned_agent_id = agent_id
    db_ticket.assigned_at = datetime.now(timezone.utc)
    db_ticket.assignment_reason = reason

    db.commit()
    db.refresh(db_ticket)
    return db_ticket


def send_ticket_reply(db: Session, ticket_id: int, reply: str) -> Optional[models.Ticket]:
    """
    Store an agent's reply on a ticket.
    Sets agent_reply and agent_reply_at. Overwrites any previous reply.
    Returns the updated ticket, or None if not found.
    """
    db_ticket = db.get(models.Ticket, ticket_id)
    if not db_ticket:
        return None
    db_ticket.agent_reply = reply
    db_ticket.agent_reply_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket
