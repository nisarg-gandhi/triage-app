"""Database queries and business logic, one file per topic. Use them as crud.<function>."""
from .agents import get_agents, suggest_agent
from .analytics import get_aggregated_customers, get_analytics_charts, get_analytics_overview
from .classification import classify_saved_ticket, get_unclassified_ticket_ids
from .feedback import get_accuracy_metrics, get_agent_feedback_for_ticket, submit_feedback
from .tickets import (
    assign_agent,
    count_recent_public_tickets,
    create_public_ticket,
    create_ticket,
    get_my_queue,
    get_needs_review_tickets,
    get_ticket,
    get_tickets,
    send_ticket_reply,
    update_ticket_status,
)
from .users import create_customer, get_agent, get_or_create_customer, get_user_by_email
