"""Checks what customers can do and see through the API.

Needs a local Postgres and TEST_DATABASE_URL: see test_suggest_agent.py for the commands.
"""
import json
import unittest

from server_case import ServerTestCase

INTERNAL_FIELDS = {"confidence", "routing_reasoning", "needs_review", "ai_draft_response",
                   "assigned_agent_id", "assigned_agent", "assigned_at", "assignment_reason", "ai_suggested_agent_id"}


class CustomerAccessTest(ServerTestCase):
    def assert_customer_version(self, ticket):
        self.assertEqual(INTERNAL_FIELDS & ticket.keys(), set())
        self.assertEqual(ticket["category"], "Billing")  # still shown to customers

    def test_customer_cannot_change_status(self):
        path = f"/tickets/{self.ticket_id}"
        response = self.call("PATCH", f"{path}/status", self.customer_token, json={"status": "closed"})
        self.assertEqual(response.status_code, 403)
        self.assertEqual(self.call("GET", path, self.customer_token).json()["status"], "open")

    def test_admin_can_change_status(self):
        response = self.call("PATCH", f"/tickets/{self.ticket_id}/status", self.admin_token,
                             json={"status": "resolved"})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["status"], "resolved")

    def test_customer_does_not_get_internal_fields(self):
        self.assert_customer_version(
            self.call("GET", f"/tickets/{self.ticket_id}", self.customer_token).json())
        self.assert_customer_version(self.call("GET", "/tickets/", self.customer_token).json()[0])

    def test_admin_still_gets_internal_fields(self):
        for ticket in [self.call("GET", f"/tickets/{self.ticket_id}", self.admin_token).json(),
                       self.call("GET", "/tickets/", self.admin_token).json()[0]]:
            self.assertEqual(INTERNAL_FIELDS - ticket.keys(), set())
            self.assertEqual(ticket["ai_draft_response"], "Hi Cara")

    def test_live_updates_hide_internal_fields_from_customers(self):
        customer_page = self.open_page(self.customer_token)
        admin_page = self.open_page(self.admin_token)
        self.call("PATCH", f"/tickets/{self.ticket_id}/reply", self.admin_token,
                  json={"reply": "All sorted"}).raise_for_status()

        def read(page):
            return json.loads(next(page.iter_lines()).removeprefix("data: "))

        update = read(customer_page)
        self.assert_customer_version(update)
        self.assertEqual(update["_event"], "ticket_replied")
        self.assertEqual(update["agent_reply"], "All sorted")
        self.assertEqual(read(admin_page)["ai_draft_response"], "Hi Cara")


if __name__ == "__main__":
    unittest.main()
