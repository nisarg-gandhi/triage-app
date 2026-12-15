"""Checks the numbers, charts and times the pages show.

Needs a local Postgres and TEST_DATABASE_URL: see test_suggest_agent.py for the commands.
"""
import json
import unittest
from datetime import datetime, timedelta, timezone

from server_case import ServerTestCase


class DashboardDataTest(ServerTestCase):
    def get(self, path):
        response = self.call("GET", path, self.admin_token)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def add_tickets(self, *rows):
        from app import database, models
        with database.SessionLocal() as db:
            db.add_all([models.Ticket(customer_name="Cara", customer_email="cara@example.com",
                                      subject="Old", message="Old", category="Billing", **row) for row in rows])
            db.commit()

    def test_high_urgency_tickets_are_counted(self):
        self.add_tickets({"urgency": "High"}, {"urgency": "High"}, {"urgency": "Low"})
        self.assertEqual(self.get("/analytics/overview")["high_urgency_tickets"], 2)

    def test_volume_chart_shows_the_latest_30_days_in_order(self):
        today = datetime.now(timezone.utc)
        self.add_tickets(*[{"created_at": today - timedelta(days=n)} for n in range(1, 40)])
        days = [point["name"] for point in self.get("/analytics/charts")["volume_trend"]]
        self.assertEqual(days, [str((today - timedelta(days=n)).date()) for n in range(29, -1, -1)])

    def assert_utc(self, value):
        self.assertEqual(datetime.fromisoformat(value).utcoffset(), timedelta(0), value)
        self.assertIn("T", value)

    def test_times_say_they_are_utc(self):
        self.assert_utc(self.get(f"/tickets/{self.ticket_id}")["created_at"])
        self.assert_utc(self.get("/customers/")[0]["lastActive"])

        page = self.open_page(self.customer_token)
        self.call("PATCH", f"/tickets/{self.ticket_id}/reply", self.admin_token,
                  json={"reply": "Hi"}).raise_for_status()
        update = json.loads(next(page.iter_lines()).removeprefix("data: "))
        self.assert_utc(update["agent_reply_at"])


if __name__ == "__main__":
    unittest.main()
