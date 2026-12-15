"""Checks the two addresses our uptime monitor visits. Run from backend/: python -m unittest discover tests

The database and Groq are faked, so it needs no Postgres or quota.
"""
import os
import unittest
from unittest.mock import MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError


class HealthTest(unittest.TestCase):
    def setUp(self):
        # Set before importing the app, so it can't use the real database from .env
        os.environ["DATABASE_URL"] = "postgresql://fake@127.0.0.1:1/fake"
        os.environ.setdefault("GROQ_API_KEY", "fake")
        from app import ai_service
        from app.database import get_db
        from app.routers import health
        self.ai_service = ai_service
        self.db = MagicMock()
        app = FastAPI()
        app.include_router(health.router)
        app.dependency_overrides[get_db] = lambda: self.db
        self.client = TestClient(app)

        # Start every test with no AI failures
        patcher = patch.dict(ai_service.last_call_ok, {"classify": True, "draft": True})
        patcher.start()
        self.addCleanup(patcher.stop)

    def assert_status(self, path, expected):
        # Uptime monitors may send either GET or HEAD
        self.assertEqual(self.client.get(path).status_code, expected)
        self.assertEqual(self.client.head(path).status_code, expected)

    def ask_ai(self, classify=None, draft=None):
        """Handle one ticket. Pass an exception to make that AI call fail."""
        good = MagicMock()
        good.choices[0].message.content = "{}"
        fake = MagicMock()
        fake.chat.completions.create.side_effect = [classify or good, draft or good]
        with patch.object(self.ai_service, "client", fake), patch("builtins.print"):
            self.ai_service.classify_ticket("Subject", "Message")
            self.ai_service.generate_draft_response("Asha", "Subject", "Message", "Billing", "Low", "Neutral")

    def test_health_queries_the_database(self):
        self.assert_status("/health", 200)
        self.db.execute.assert_called()

    def test_health_fails_when_the_database_is_down(self):
        self.db.execute.side_effect = OperationalError("SELECT", {}, Exception("secret host name"))
        self.assert_status("/health", 503)
        self.assertNotIn("secret", self.client.get("/health").text)

    def test_ai_health_follows_the_last_call(self):
        self.assert_status("/health/ai", 200)
        self.ask_ai(classify=RuntimeError("model removed"))
        self.assert_status("/health/ai", 503)
        self.ask_ai()
        self.assert_status("/health/ai", 200)

    def test_ai_health_notices_when_only_drafts_fail(self):
        self.ask_ai(draft=RuntimeError("model removed"))
        self.assert_status("/health/ai", 503)


if __name__ == "__main__":
    unittest.main()
