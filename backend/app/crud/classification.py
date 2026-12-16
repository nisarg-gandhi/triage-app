"""Runs the AI on saved tickets and stores its answer."""
from typing import List, Optional

from .. import ai_service, models, schemas
from ..database import SessionLocal
from .agents import suggest_agent
from .tickets import ACTIVE_STATUSES


def classify_saved_ticket(ticket_id: int) -> Optional[schemas.Ticket]:
    """
    Ask the AI to classify a saved ticket and draft a reply, then save the result.
    A ticket with no category has not been classified yet.
    Returns the updated ticket, or None if there was nothing to do.
    """
    with SessionLocal() as db:
        db_ticket = db.get(models.Ticket, ticket_id)
        if db_ticket is None or db_ticket.category is not None:
            return None
        customer_name, subject, message = db_ticket.customer_name, db_ticket.subject, db_ticket.message

    # The AI calls can be slow, so no database connection is held here
    classification = ai_service.classify_ticket(subject=subject, message=message)
    draft_response = ai_service.generate_draft_response(
        customer_name=customer_name,
        subject=subject,
        message=message,
        category=classification["category"],
        urgency=classification["urgency"],
        sentiment=classification["sentiment"],
    )

    with SessionLocal() as db:
        # Check again: something else may have classified the ticket in the meantime
        db_ticket = (
            db.query(models.Ticket)
            .filter(models.Ticket.id == ticket_id, models.Ticket.category.is_(None))
            .with_for_update()
            .first()
        )
        if db_ticket is None:
            return None

        # Suggestion only (read-only from API, used for feedback loops)
        suggested_agent = suggest_agent(db, category=classification["category"])

        db_ticket.category = classification["category"]
        db_ticket.urgency = classification["urgency"]
        db_ticket.sentiment = classification["sentiment"]
        db_ticket.confidence = classification["confidence"]
        db_ticket.routing_reasoning = classification["reasoning"]
        db_ticket.needs_review = classification["confidence"] < 0.70
        db_ticket.ai_draft_response = draft_response
        db_ticket.ai_suggested_agent_id = suggested_agent.id if suggested_agent else None
        db.commit()
        db.refresh(db_ticket)
        return schemas.Ticket.model_validate(db_ticket)


def get_unclassified_ticket_ids(limit: int = 20) -> List[int]:
    """Oldest active tickets the AI never finished, for example after a restart."""
    with SessionLocal() as db:
        rows = (
            db.query(models.Ticket.id)
            .filter(models.Ticket.category.is_(None))
            .filter(models.Ticket.status.in_(ACTIVE_STATUSES))
            .order_by(models.Ticket.id)
            .limit(limit)
            .all()
        )
        return [row.id for row in rows]
