"""Shared setup for tests that need a real server: a customer, an admin and one classified ticket.

Needs a local Postgres and TEST_DATABASE_URL: see test_suggest_agent.py for the commands.
Runs in its own temporary Postgres schema, which is deleted at the end.
"""
import os
import threading
import time
import unittest

import httpx
import uvicorn
from fastapi import FastAPI
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

TEST_URL = os.environ.get("TEST_DATABASE_URL")
SCHEMA = "triage_server_test"


@unittest.skipUnless(TEST_URL, "TEST_DATABASE_URL is not set")
class ServerTestCase(unittest.TestCase):
    def setUp(self):
        # Safety: never run against a hosted database such as Supabase
        if make_url(TEST_URL).host not in ("localhost", "127.0.0.1"):
            raise RuntimeError("TEST_DATABASE_URL must point to a local database")

        # Set before importing the app, so it can't pick up the real values from .env
        os.environ["DATABASE_URL"] = TEST_URL
        os.environ.setdefault("GROQ_API_KEY", "fake")
        os.environ.setdefault("JWT_SECRET_KEY", "fake")
        from app import database, models
        from app.routers import analytics, customers, tickets
        from app.services import auth_service

        admin_engine = create_engine(TEST_URL)
        self.addCleanup(admin_engine.dispose)

        def run_sql(*statements):
            with admin_engine.begin() as connection:
                for statement in statements:
                    connection.execute(text(statement))

        run_sql(f"DROP SCHEMA IF EXISTS {SCHEMA} CASCADE", f"CREATE SCHEMA {SCHEMA}")
        self.addCleanup(run_sql, f"DROP SCHEMA {SCHEMA} CASCADE")

        self.engine = create_engine(TEST_URL, connect_args={"options": f"-csearch_path={SCHEMA}"})
        self.addCleanup(self.engine.dispose)
        original_engine = database.SessionLocal.kw["bind"]
        database.SessionLocal.configure(bind=self.engine)
        self.addCleanup(database.SessionLocal.configure, bind=original_engine)
        models.Base.metadata.create_all(self.engine)

        with database.SessionLocal() as db:
            user = models.User(name="Cara", email="cara@example.com", role="user")
            db.add(user)
            db.flush()
            db.add(models.User(name="Ann", email="ann@example.com", role="admin"))
            ticket = models.Ticket(user_id=user.id, customer_name="Cara", customer_email=user.email,
                                   subject="Invoice", message="Where is it?", category="Billing",
                                   confidence=0.9, routing_reasoning="Asks about an invoice.",
                                   needs_review=False, ai_draft_response="Hi Cara")
            db.add(ticket)
            db.commit()
            self.ticket_id = ticket.id
        self.customer_token = auth_service.create_access_token({"sub": "cara@example.com"})
        self.admin_token = auth_service.create_access_token({"sub": "ann@example.com"})

        # A real server, because the test client can't keep several streams open
        app = FastAPI()
        for router in (analytics.router, customers.router, tickets.router):
            app.include_router(router)
        server = uvicorn.Server(uvicorn.Config(app, port=0, log_level="error"))
        thread = threading.Thread(target=server.run, daemon=True)
        thread.start()
        self.addCleanup(thread.join, 10)
        self.addCleanup(setattr, server, "should_exit", True)
        while not server.started:
            self.assertTrue(thread.is_alive(), "The test server did not start")
            time.sleep(0.05)
        port = server.servers[0].sockets[0].getsockname()[1]
        self.client = httpx.Client(base_url=f"http://127.0.0.1:{port}", timeout=10)
        self.addCleanup(self.client.close)

    def open_page(self, token):
        request = self.client.build_request(
            "GET", f"/tickets/{self.ticket_id}/stream", params={"token": token})
        response = self.client.send(request, stream=True)
        self.addCleanup(response.close)
        return response

    def call(self, method, path, token, **kwargs):
        return self.client.request(method, path, headers={"Authorization": f"Bearer {token}"}, **kwargs)
