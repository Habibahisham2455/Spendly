import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from logic.alerts import (
    build_notifications,
    check_duty_alerts,
    check_overspending_alerts,
)


class TestAlertsLogic(unittest.TestCase):
    def test_overspending_danger_and_warning(self):
        budgets = [
            {"category": "Food", "spent": 600, "limit": 500},
            {"category": "Transport", "spent": 170, "limit": 200},
            {"category": "Entertainment", "spent": 50, "limit": 300},
        ]
        alerts = check_overspending_alerts(budgets)
        self.assertEqual(len(alerts), 2)
        self.assertEqual(alerts[0]["severity"], "danger")
        self.assertEqual(alerts[1]["severity"], "warning")

    def test_duty_upcoming_overdue_and_completed(self):
        duties = [
            {
                "id": "1",
                "title": "Internet bill",
                "due_date": "2026-12-03T00:00:00Z",
                "completed": False,
            },
            {
                "id": "2",
                "title": "Rent",
                "due_date": "2026-11-29T00:00:00Z",
                "completed": False,
            },
            {
                "id": "3",
                "title": "Paid item",
                "due_date": "2026-11-28T00:00:00Z",
                "completed": True,
            },
        ]
        alerts = check_duty_alerts(duties, reference_date="2026-12-01T00:00:00Z")
        self.assertEqual(len(alerts), 2)
        self.assertTrue(
            any(a["title"] == "Rent" and a["severity"] == "danger" for a in alerts)
        )
        self.assertTrue(
            any(
                a["title"] == "Internet bill" and a["severity"] == "warning"
                for a in alerts
            )
        )

    def test_build_notifications_combines_alerts(self):
        combined = build_notifications(
            budgets=[{"category": "Shopping", "spent": 400, "limit": 300}],
            duties=[
                {
                    "id": "d1",
                    "title": "Electricity",
                    "due_date": "2026-12-02T00:00:00Z",
                    "completed": False,
                }
            ],
            reference_date="2026-12-01T00:00:00Z",
        )
        self.assertEqual(len(combined), 2)


if __name__ == "__main__":
    unittest.main()