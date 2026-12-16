"""Numbers for the dashboard, reports and customers pages."""
from sqlalchemy import Date, cast, func
from sqlalchemy.orm import Session

from .. import models, schemas
from .tickets import get_ticket


def get_analytics_overview(db: Session, user_id: int, role: str = "user"):
    base_query = db.query(models.Ticket)

    # Only filter by user_id for regular users; admins and agents see all tickets
    if role == "user":
        base_query = base_query.filter(models.Ticket.user_id == user_id)

    total_tickets = base_query.count()
    open_tickets = base_query.filter(models.Ticket.status == "open").count()
    in_progress_tickets = base_query.filter(models.Ticket.status == "in_progress").count()
    resolved_tickets = base_query.filter(models.Ticket.status == "resolved").count()
    high_urgency_tickets = base_query.filter(models.Ticket.urgency == "High").count()

    # Calculate a resolution rate (resolved / total)
    resolution_rate = round((resolved_tickets / total_tickets * 100) if total_tickets > 0 else 0)

    return {
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "in_progress_tickets": in_progress_tickets,
        "resolved_tickets": resolved_tickets,
        "high_urgency_tickets": high_urgency_tickets,
        "resolution_rate": resolution_rate
    }


def get_analytics_charts(db: Session, user_id: int, role: str = "user"):
    # Real tickets created over time, grouped by date
    date_group = cast(models.Ticket.created_at, Date)

    daily_volume_query = db.query(
        date_group.label("date"),
        func.count(models.Ticket.id)
    )

    # Only filter by user_id for regular users; admins and agents see all tickets
    if role == "user":
        daily_volume_query = daily_volume_query.filter(models.Ticket.user_id == user_id)

    # Newest first so the limit keeps the latest 30 days, then oldest to newest for the chart
    daily_volume = daily_volume_query.group_by(
        date_group
    ).order_by(
        date_group.desc()
    ).limit(30).all()

    volume_trend = [{"name": str(date), "tickets": count} for date, count in reversed(daily_volume)]

    # Category distribution
    categories_query = db.query(
        models.Ticket.category,
        func.count(models.Ticket.id)
    )
    if role == "user":
        categories_query = categories_query.filter(models.Ticket.user_id == user_id)
    categories = categories_query.group_by(models.Ticket.category).all()
    category_distribution = [{"name": cat or "Uncategorized", "value": count} for cat, count in categories]

    # Status distribution
    statuses_query = db.query(
        models.Ticket.status,
        func.count(models.Ticket.id)
    )
    if role == "user":
        statuses_query = statuses_query.filter(models.Ticket.user_id == user_id)
    statuses = statuses_query.group_by(models.Ticket.status).all()
    status_distribution = [{"name": stat, "value": count} for stat, count in statuses]

    return {
        "volume_trend": volume_trend,
        "category_distribution": category_distribution,
        "status_distribution": status_distribution
    }


def get_aggregated_customers(db: Session, user_id: int, role: str = "user"):
    # Group by customer_name and email, calculate ticket count and get max ticket ID for latest info
    agg_query = db.query(
        models.Ticket.customer_name,
        models.Ticket.customer_email,
        func.count(models.Ticket.id).label("ticket_count"),
        func.max(models.Ticket.id).label("latest_ticket_id")
    )

    # Only filter by user_id for regular users; admins and agents see all tickets
    if role == "user":
        agg_query = agg_query.filter(models.Ticket.user_id == user_id)

    results = agg_query.group_by(
        models.Ticket.customer_name,
        models.Ticket.customer_email
    ).all()

    # Now we need the status of the latest ticket for each customer
    customers = []
    for r in results:
        # Fetch the latest ticket for this customer
        latest_ticket = get_ticket(db, r.latest_ticket_id, user_id, role=role)
        status = latest_ticket.status if latest_ticket else "unknown"
        last_active = schemas.as_utc(latest_ticket.created_at).isoformat() if latest_ticket else None

        customers.append({
            "name": r.customer_name or "Unknown",
            "email": r.customer_email or "",
            "tickets": r.ticket_count,
            "status": status,
            "lastActive": last_active
        })

    # Sort by ticket count descending
    customers.sort(key=lambda x: x["tickets"], reverse=True)
    return customers
