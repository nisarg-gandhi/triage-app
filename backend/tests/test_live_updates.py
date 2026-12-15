"""Checks that open ticket pages don't use up the database connections.

Needs a local Postgres and TEST_DATABASE_URL: see test_suggest_agent.py for the commands.
"""
import unittest

from server_case import ServerTestCase


class LiveUpdatesTest(ServerTestCase):
    def test_open_pages_hold_no_database_connections(self):
        pages = [self.open_page(self.customer_token) for _ in range(3)]
        self.assertEqual([page.status_code for page in pages], [200] * 3)
        self.assertEqual(self.engine.pool.checkedout(), 0)

        # Every open page still gets the live update
        self.call("PATCH", f"/tickets/{self.ticket_id}/status", self.admin_token,
                  json={"status": "in_progress"}).raise_for_status()
        for page in pages:
            self.assertIn("in_progress", next(page.iter_lines()))

    def test_bad_token_is_rejected(self):
        self.assertEqual(self.open_page("wrong").status_code, 401)


if __name__ == "__main__":
    unittest.main()
