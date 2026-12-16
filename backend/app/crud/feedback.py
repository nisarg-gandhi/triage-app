"""Agents' feedback on the AI's answers, and the accuracy it adds up to."""
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import Integer, func
from sqlalchemy.orm import Session

from .. import models, schemas


def get_agent_feedback_for_ticket(
    db: Session,
    ticket_id: int,
    agent_id: int,
) -> Optional[models.ClassificationFeedback]:
    """
    Return the feedback row for this agent+ticket combination, or None.
    """
    return (
        db.query(models.ClassificationFeedback)
        .filter(
            models.ClassificationFeedback.ticket_id == ticket_id,
            models.ClassificationFeedback.agent_id == agent_id,
        )
        .first()
    )


def submit_feedback(
    db: Session,
    ticket_id: int,
    agent_id: int,
    feedback: schemas.FeedbackCreate,
) -> models.ClassificationFeedback:
    """
    Insert a classification_feedback row.
    Raises HTTP 400 if this agent already submitted feedback for this ticket.
    """
    existing = get_agent_feedback_for_ticket(db, ticket_id, agent_id)
    if existing:
        raise HTTPException(status_code=400, detail="Feedback already submitted for this ticket")

    db_feedback = models.ClassificationFeedback(
        ticket_id=ticket_id,
        agent_id=agent_id,
        is_correct=feedback.is_correct,
        correct_category=feedback.correct_category,
        correct_urgency=feedback.correct_urgency,
        feedback_note=feedback.feedback_note,
    )
    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)
    return db_feedback


def get_accuracy_metrics(db: Session) -> schemas.AccuracyMetrics:
    """
    Compute overall AI classification accuracy and a per-category breakdown.
    Joins classification_feedback with tickets to get the ticket category.
    """
    total_feedback = db.query(models.ClassificationFeedback).count()
    correct_count = (
        db.query(models.ClassificationFeedback)
        .filter(models.ClassificationFeedback.is_correct == True)
        .count()
    )
    incorrect_count = total_feedback - correct_count
    accuracy_rate = round((correct_count / total_feedback * 100) if total_feedback > 0 else 0.0, 2)

    # Per-category breakdown: join feedback → tickets to get ticket.category
    rows = (
        db.query(
            models.Ticket.category.label("category"),
            func.count(models.ClassificationFeedback.id).label("total"),
            func.sum(
                func.cast(models.ClassificationFeedback.is_correct, Integer)
            ).label("correct"),
        )
        .join(models.Ticket, models.ClassificationFeedback.ticket_id == models.Ticket.id)
        .group_by(models.Ticket.category)
        .all()
    )

    by_category = [
        schemas.CategoryAccuracy(
            category=row.category or "Uncategorized",
            total=row.total,
            correct=int(row.correct or 0),
            accuracy=round((int(row.correct or 0) / row.total * 100) if row.total > 0 else 0.0, 2),
        )
        for row in rows
    ]

    return schemas.AccuracyMetrics(
        total_feedback=total_feedback,
        correct_count=correct_count,
        incorrect_count=incorrect_count,
        accuracy_rate=accuracy_rate,
        by_category=by_category,
    )
