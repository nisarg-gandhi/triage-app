"""Checks that the right agent is suggested for a ticket.

Needs a real Postgres, so it only runs when TEST_DATABASE_URL is set. Run from backend/:
  docker run -d --rm --name triage-test-pg -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:55432:5432 postgres:16-alpine
  TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres python -m unittest discover tests
  docker stop triage-test-pg

Every test is rolled back, so nothing is saved.
"""
import os
import unittest
from unittest.mock import patch

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

TEST_URL = os.environ.get("TEST_DATABASE_URL")


@unittest.skipUnless(TEST_URL, "TEST_DATABASE_URL is not set")
class SuggestAgentTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Safety: never run against a hosted database such as Supabase
        if make_url(TEST_URL).host not in ("localhost", "127.0.0.1"):
            raise RuntimeError("TEST_DATABASE_URL must point to a local database")

        # Set before importing the app, so it can't pick up the real values from .env
        os.environ["DATABASE_URL"] = TEST_URL
        os.environ.setdefault("GROQ_API_KEY", "fake")
        os.environ.setdefault("JWT_SECRET_KEY", "fake")
        from app import crud, models, schemas
        cls.crud, cls.models, cls.schemas = crud, models, schemas
        cls.engine = create_engine(TEST_URL)

    @classmethod
    def tearDownClass(cls):
        cls.engine.dispose()

    def setUp(self):
        connection = self.engine.connect()
        self.addCleanup(connection.close)
        transaction = connection.begin()
        self.addCleanup(transaction.rollback)
        self.models.Base.metadata.create_all(connection)
        self.db = Session(bind=connection, join_transaction_mode="create_savepoint")
        self.addCleanup(self.db.close)

    def add_user(self, name, role="agent", categories=()):
        user = self.models.User(
            name=name, email=f"{name.lower()}@example.com", role=role, categories=list(categories)
        )
        self.db.add(user)
        self.db.flush()
        return user

    def test_finds_matching_agent_on_both_column_types(self):
        asha = self.add_user("Asha", categories=["Billing", "Refund Request"])
        self.add_user("Ben", categories=["Bug Report"])
        for column_type in ["varchar[]", "text[]"]:
            with self.subTest(column_type=column_type):
                self.db.execute(text(f"ALTER TABLE users ALTER COLUMN categories TYPE {column_type}"))
                self.assertEqual(self.crud.suggest_agent(self.db, "Billing"), asha)

    def test_picks_the_least_busy_agent(self):
        busy = self.add_user("Busy", categories=["Billing"])
        free = self.add_user("Free", categories=["Billing"])
        self.db.add(self.models.Ticket(subject="Old", status="open", assigned_agent_id=busy.id))
        self.db.flush()
        self.assertEqual(self.crud.suggest_agent(self.db, "Billing"), free)

    def test_no_match_returns_none(self):
        self.add_user("New")  # an agent with no categories
        self.add_user("Cara", role="user", categories=["Billing"])  # not an agent
        self.assertIsNone(self.crud.suggest_agent(self.db, "Billing"))

    def test_submitting_a_ticket_saves_it(self):
        asha = self.add_user("Asha", categories=["Billing"])
        customer = self.add_user("Cara", role="user")
        answer = {"category": "Billing", "urgency": "Low", "sentiment": "Neutral",
                  "confidence": 0.9, "reasoning": "Invoice question."}
        ticket = self.schemas.TicketCreate(subject="Invoice", message="Where is my invoice for May?")
        with patch.object(self.crud.ai_service, "classify_ticket", return_value=answer), \
             patch.object(self.crud.ai_service, "generate_draft_response", return_value="Hi"):
            saved = self.crud.create_ticket(self.db, ticket, user_id=customer.id, user=customer)
        self.assertIsNotNone(saved.id)
        self.assertEqual(saved.category, "Billing")
        self.assertEqual(saved.ai_suggested_agent_id, asha.id)
        self.assertFalse(saved.needs_review)


if __name__ == "__main__":
    unittest.main()
