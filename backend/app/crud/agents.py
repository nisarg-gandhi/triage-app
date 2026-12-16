"""Agents, their workload, and who to suggest for a ticket."""
from typing import List, Optional

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from .. import models
from .tickets import ACTIVE_STATUSES


def open_ticket_counts(db: Session):
    """Subquery: how many open or in-progress tickets each agent has."""
    return (
        db.query(
            models.Ticket.assigned_agent_id,
            func.count(models.Ticket.id).label("open_count"),
        )
        .filter(models.Ticket.status.in_(ACTIVE_STATUSES))
        .filter(models.Ticket.assigned_agent_id.isnot(None))
        .group_by(models.Ticket.assigned_agent_id)
        .subquery()
    )


def get_agents(db: Session) -> List[dict]:
    """
    Return all users with role='agent', each annotated with their
    current open ticket count (open or in_progress tickets assigned to them).
    """
    workload = open_ticket_counts(db)

    rows = (
        db.query(
            models.User,
            func.coalesce(workload.c.open_count, 0).label("open_ticket_count"),
        )
        .outerjoin(workload, models.User.id == workload.c.assigned_agent_id)
        .filter(models.User.role == "agent")
        .order_by(models.User.name.asc())
        .all()
    )

    result = []
    for user, open_ticket_count in rows:
        result.append({
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "categories": user.categories or [],
            "open_ticket_count": open_ticket_count,
        })
    return result


def suggest_agent(db: Session, category: Optional[str]) -> Optional[models.User]:
    """
    Find the best available agent for a given ticket category.

    Specialists (agents whose `categories` contain the ticket category) come first.
    Agents with no categories handle anything, so they are the fallback.
    Within each group, the agent with the fewest open tickets wins.
    Returns the top result, or None if no match is found.
    """
    if not category:
        return None

    workload = open_ticket_counts(db)
    has_no_categories = func.cardinality(models.User.categories) == 0

    # Query agents that handle this category, ranked by workload
    agent = (
        db.query(models.User)
        .outerjoin(workload, models.User.id == workload.c.assigned_agent_id)
        .filter(models.User.role == "agent")
        # "category = ANY(categories)" works whether the column is varchar[] or text[]
        .filter(or_(models.User.categories.any(category), has_no_categories))
        .order_by(has_no_categories, func.coalesce(workload.c.open_count, 0), models.User.id)
        .first()
    )
    return agent
