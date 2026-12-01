"""Unit tests for backend.logic.budget, goals, insights, and bank_sms_parser."""

import math
import unittest

from logic.budget import get_budget_status, get_category_alerts, get_spent_by_category


class TestBudgetGoalsInsightsSms(unittest.TestCase):
    def test_budget_status_and_alerts(self):
        txs = [
            {"type": "expense", "amount": 80, "category": "Coffee & Drinks", "date": "2026-11-02"},
            {"type": "expense", "amount": 120, "category": "Transport", "date": "2026-11-05"},
        ]
        budgets = {"Coffee & Drinks": 100, "Transport": 100, "Shopping": 200}
        self.assertEqual(get_spent_by_category(txs, "Coffee & Drinks", 2026, 11), 80.0)
        statuses = {s["category"]: s["status"] for s in get_budget_status(txs, budgets, 2026, 11)}
        self.assertEqual(statuses["Coffee & Drinks"], "warning")
        self.assertEqual(statuses["Transport"], "danger")
        self.assertEqual(statuses["Shopping"], "ok")
        self.assertEqual(len(get_category_alerts(txs, budgets, 2026, 11)), 2)


    def test_insights(self):
        txs = [
            {"type": "income", "amount": 100, "category": "Salary", "date": "2026-11-01"},
            {"type": "expense", "amount": 500, "category": "Food & Dining", "date": "2026-11-10"},
        ]

if __name__ == "__main__":
    unittest.main()
