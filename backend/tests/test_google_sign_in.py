"""Checks that Google sign-in only accepts tokens made for our app. Run from backend/: python -m unittest discover tests

Google and the database are faked, so it needs no network or Postgres.
"""
import os
import unittest
from datetime import datetime
from unittest.mock import MagicMock, patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

OUR_APP = "our-app.apps.googleusercontent.com"


class GoogleSignInTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Set before importing the app, so it can't use the real database from .env
        os.environ["DATABASE_URL"] = "postgresql://fake@127.0.0.1:1/fake"
        os.environ.setdefault("GROQ_API_KEY", "fake")
        os.environ.setdefault("JWT_SECRET_KEY", "fake")
        from app import models
        from app.dependencies import get_db
        from app.routers import auth
        cls.auth = auth
        cls.user = models.User(id=1, name="Asha", email="asha@example.com", role="admin",
                               categories=[], created_at=datetime(2026, 1, 1))
        app = FastAPI()
        app.include_router(auth.router)
        app.dependency_overrides[get_db] = lambda: MagicMock()
        cls.client = TestClient(app)

    def sign_in(self, token_info, our_app=OUR_APP, token_status=200, verified=True):
        userinfo = {"email": "asha@example.com", "email_verified": verified, "name": "Asha"}
        with patch.object(self.auth, "GOOGLE_CLIENT_ID", our_app), \
             patch.object(self.auth.httpx, "post", return_value=httpx.Response(token_status, json=token_info)), \
             patch.object(self.auth.httpx, "get", return_value=httpx.Response(200, json=userinfo)), \
             patch.object(self.auth.crud, "get_or_create_google_user", return_value=self.user) as find_user:
            response = self.client.post("/auth/google", json={"access_token": "token"})
        self.assertEqual(find_user.called, response.status_code == 200)
        return response

    def test_token_for_our_app_signs_in(self):
        for verified in [True, "true"]:
            with self.subTest(verified=verified):
                response = self.sign_in({"aud": OUR_APP}, verified=verified)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertIn("access_token", response.json())

    def test_token_for_another_app_is_rejected(self):
        self.assertEqual(self.sign_in({"aud": "other-app.apps.googleusercontent.com"}).status_code, 401)
        self.assertEqual(self.sign_in({}).status_code, 401)

    def test_invalid_token_is_rejected(self):
        self.assertEqual(self.sign_in({"error": "invalid_token"}, token_status=400).status_code, 401)

    def test_unverified_email_is_rejected(self):
        for verified in [False, "false", None]:
            with self.subTest(verified=verified):
                self.assertEqual(self.sign_in({"aud": OUR_APP}, verified=verified).status_code, 401)

    def test_missing_client_id_never_lets_anyone_in(self):
        self.assertEqual(self.sign_in({"aud": ""}, our_app="").status_code, 503)


if __name__ == "__main__":
    unittest.main()
