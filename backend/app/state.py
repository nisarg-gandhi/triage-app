"""Which ticket pages are open right now, and how to send them updates."""
import asyncio
import json

from . import schemas

# ticket_id -> one queue per open page. Kept in memory, so it only works with one backend process.
ticket_subscribers: dict[int, list[asyncio.Queue]] = {}


async def send_live_update(ticket: schemas.Ticket, event: str | None = None):
    """
    Send the ticket to every page that has it open.
    Always the full ticket, so the page never has to guess which fields changed.
    `event` becomes "_event", which tells the page what happened.
    """
    payload = ticket.model_dump(mode="json")
    if event:
        payload["_event"] = event
    data = json.dumps(payload, separators=(",", ":"))
    for queue in list(ticket_subscribers.get(ticket.id, [])):
        await queue.put(data)
