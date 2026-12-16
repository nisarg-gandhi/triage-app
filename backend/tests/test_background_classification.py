"""Checks that tickets are saved first and classified in the background.

Needs a local Postgres and TEST_DATABASE_URL: see test_suggest_agent.py for the commands.
Runs in its own temporary Postgres schema, which is deleted at the end.
"""
import asyncio
import os
import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

TEST_URL = os.environ.get("TEST_DATABASE_URL")
SCHEMA = "triage_background_test"
ANSWER = {"category": "Billing", "urgency": "Low", "sentiment": "Neutral",
          "confidence": 0.9, "reasoning": "Invoice question."}
TICKET = {"subject": "Invoice", "message": "Where is my invoice for May?"}


@unittest.skipUnless(TEST_URL, "TEST_DATABASE_URL is not set")
class BackgroundClassificationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Safety: never run against a hosted database such as Supabase
        if make_url(TEST_URL).host not in ("localhost", "127.0.0.1"):
            raise RuntimeError("TEST_DATABASE_URL must point to a local database")

        # Set before importing the app, so it can't pick up the real values from .env
        os.environ["DATABASE_URL"] = TEST_URL
        os.environ.setdefault("GROQ_API_KEY", "fake")
        os.environ.setdefault("JWT_SECRET_KEY", "fake")
        from app import ai_service, crud, database, models
        from app.routers import tickets
        from app.services import auth_service
        cls.ai_service, cls.crud, cls.models, cls.tickets = ai_service, crud, models, tickets
        cls.SessionLocal = database.SessionLocal

        cls.admin_engine = create_engine(TEST_URL)
        cls.engine = create_engine(TEST_URL, connect_args={"options": f"-csearch_path={SCHEMA}"})
        original_engine = database.SessionLocal.kw["bind"]
        database.SessionLocal.configure(bind=cls.engine)
        cls.addClassCleanup(database.SessionLocal.configure, bind=original_engine)

        app = FastAPI()
        app.include_router(tickets.router)
        cls.client = TestClient(app)
        token = auth_service.create_access_token({"sub": "cara@example.com"})
        cls.headers = {"Authorization": f"Bearer {token}"}

    def setUp(self):
        self.run_sql(f"DROP SCHEMA IF EXISTS {SCHEMA} CASCADE", f"CREATE SCHEMA {SCHEMA}")
        self.addCleanup(self.run_sql, f"DROP SCHEMA {SCHEMA} CASCADE")
        self.addCleanup(self.engine.dispose)
        self.models.Base.metadata.create_all(self.engine)
        self.add(self.models.User(name="Cara", email="cara@example.com", role="user"))

        # A fake AI that records what the database looked like while it was running
        self.seen = []
        for name, answer in [("classify_ticket", ANSWER), ("generate_draft_response", "Hi Cara")]:
            patcher = patch.object(self.ai_service, name, side_effect=self.fake_ai(answer))
            patcher.start()
            self.addCleanup(patcher.stop)

    def fake_ai(self, answer):
        def call(**kwargs):
            connections = self.engine.pool.checkedout()
            with self.SessionLocal() as db:
                # Waiting tickets are marked for review, in case the AI never finishes
                saved = db.query(self.models.Ticket).filter(self.models.Ticket.needs_review).count()
            self.seen.append({"saved_tickets": saved, "connections_in_use": connections})
            return answer
        return call

    def run_sql(self, *statements):
        with self.admin_engine.begin() as connection:
            for statement in statements:
                connection.execute(text(statement))

    def add(self, row):
        with self.SessionLocal() as db:
            db.add(row)
            db.commit()
            return row.id

    def ticket(self, ticket_id):
        with self.SessionLocal() as db:
            return db.get(self.models.Ticket, ticket_id)

    def add_ticket(self, **values):
        return self.add(self.models.Ticket(
            customer_name="Cara", customer_email="cara@example.com", **TICKET, **values))

    def assert_classified(self, ticket_id):
        ticket = self.ticket(ticket_id)
        self.assertEqual(ticket.category, "Billing")
        self.assertEqual(ticket.ai_draft_response, "Hi Cara")
        self.assertFalse(ticket.needs_review)

    def test_logged_in_ticket(self):
        response = self.client.post("/tickets/", json=TICKET, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        # The reply goes out before the AI has an answer
        self.assertIsNone(response.json()["category"])
        # During both AI calls the ticket was already saved and no connection was held
        self.assertEqual(self.seen, [{"saved_tickets": 1, "connections_in_use": 0}] * 2)
        self.assert_classified(response.json()["id"])

    def test_public_ticket(self):
        body = {"name": "Dev", "email": "dev@example.com", **TICKET}
        response = self.client.post("/tickets/public", json=body)
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(self.seen, [{"saved_tickets": 1, "connections_in_use": 0}] * 2)
        self.assert_classified(response.json()["ticket_id"])

    def test_already_classified_ticket_is_not_changed(self):
        ticket_id = self.add_ticket(category="Bug Report")
        self.assertIsNone(self.crud.classify_saved_ticket(ticket_id))
        self.assertEqual(self.ticket(ticket_id).category, "Bug Report")
        self.assertEqual(self.seen, [])

    def test_open_ticket_page_is_updated(self):
        ticket_id = self.add_ticket()

        async def classify_while_page_is_open():
            queue = asyncio.Queue()
            with patch.dict(self.tickets.ticket_subscribers, {ticket_id: [queue]}):
                await self.tickets.classify_in_background(ticket_id)
            return queue.get_nowait()

        self.assertIn('"category":"Billing"', asyncio.run(classify_while_page_is_open()))

    def test_unfinished_tickets_are_picked_up_after_a_restart(self):
        unfinished = [self.add_ticket(), self.add_ticket(status="in_progress")]
        closed = self.add_ticket(status="closed")
        asyncio.run(self.tickets.classify_unfinished_tickets(pause_seconds=0))
        for ticket_id in unfinished:
            self.assert_classified(ticket_id)
        self.assertIsNone(self.ticket(closed).category)


if __name__ == "__main__":
    unittest.main()
