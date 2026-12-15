"""Checks that nobody can give themselves extra rights at sign-up. Run from backend/: python -m unittest discover tests

The database is faked, so it needs no Postgres.
"""
import os
import unittest
from datetime import datetime
from unittest.mock import MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient


class RegisterTest(unittest.TestCase):
    def setUp(self):
        # Set before importing the app, so it can't use the real database from .env
        os.environ["DATABASE_URL"] = "postgresql://fake@127.0.0.1:1/fake"
        os.environ.setdefault("GROQ_API_KEY", "fake")
        os.environ.setdefault("JWT_SECRET_KEY", "fake")
        from app.dependencies import get_db
        from app.routers import auth

        def fill_in_saved_values(user):
            user.id, user.categories, user.created_at = 1, [], datetime(2026, 1, 1)

        self.db = MagicMock()
        self.db.query.return_value.filter.return_value.first.return_value = None
        self.db.refresh.side_effect = fill_in_saved_values
        app = FastAPI()
        app.include_router(auth.router)
        app.dependency_overrides[get_db] = lambda: self.db
        self.client = TestClient(app)

    def register(self, **extra):
        body = {"name": "Dev", "email": "dev@example.com", "password": "local-test-1", **extra}
        return self.client.post("/auth/register", json=body)

    def test_normal_sign_up_creates_a_customer(self):
        for extra in [{}, {"role": "user"}]:
            with self.subTest(extra):
                response = self.register(**extra)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json()["role"], "user")

    def test_cannot_choose_a_role_with_more_rights(self):
        for role in ["agent", "admin", "Agent", "owner"]:
            with self.subTest(role=role):
                self.assertEqual(self.register(role=role).status_code, 403)
        self.db.add.assert_not_called()


if __name__ == "__main__":
    unittest.main()
