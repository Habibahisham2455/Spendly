"""Unit tests for backend.logic.budget, goals, insights, and bank_sms_parser."""

import math
import unittest

from logic.bank_sms_parser import detect_category_from_text, parse_bank_sms
from logic.budget import get_budget_status, get_category_alerts, get_spent_by_category
from logic.goals import get_goal_progress, get_months_to_goal, is_goal_met
from logic.insights import get_insights


class TestBudgetGoalsInsightsSms(unittest.TestCase):
    def test_budget_status_and_alerts(self):
        txs = [
            {"type": "expense", "amount": 80, "category": "Drinks", "date": "2026-11-02"},
            {"type": "expense", "amount": 120, "category": "Transport", "date": "2026-11-05"},
        ]
        budgets = {"Drinks": 100, "Transport": 100, "Shopping": 200}
        self.assertEqual(get_spent_by_category(txs, "Drinks", 2026, 11), 80.0)
        statuses = {s["category"]: s["status"] for s in get_budget_status(txs, budgets, 2026, 11)}
        self.assertEqual(statuses["Drinks"], "warning")
        self.assertEqual(statuses["Transport"], "danger")
        self.assertEqual(statuses["Shopping"], "ok")
        self.assertEqual(len(get_category_alerts(txs, budgets, 2026, 11)), 2)

    def test_goals(self):
        goal = {"targetAmount": 1000, "savedAmount": 400}
        self.assertEqual(get_goal_progress(goal), 40)
        self.assertFalse(is_goal_met(goal))
        self.assertEqual(get_months_to_goal(goal, 200), 3)
        self.assertEqual(get_months_to_goal(goal, 0), math.inf)
        self.assertTrue(is_goal_met({"targetAmount": 500, "savedAmount": 500}))

    def test_insights(self):
        txs = [
            {"type": "income", "amount": 100, "category": "Salary", "date": "2026-11-01"},
            {"type": "expense", "amount": 500, "category": "Food", "date": "2026-11-10"},
        ]
        tips = get_insights(txs, {"Food": 400}, [], 2026, 11)
        types = {t["type"] for t in tips}
        self.assertIn("info", types)
        self.assertIn("danger", types)

    def test_sms_parser(self):
        self.assertEqual(detect_category_from_text("Starbucks Coffee"), "Drinks")
        self.assertEqual(detect_category_from_text("Random Payment 123"), "Other")
        parsed = parse_bank_sms("Purchase of EGP 240.50 with card ending 4321 at Starbucks on 2026-11-20")
        self.assertTrue(parsed["success"])
        self.assertEqual(parsed["transaction"]["amount"], 240.50)
        self.assertEqual(parsed["transaction"]["category"], "Drinks")
        self.assertEqual(parsed["transaction"]["accountEnding"], "4321")
        self.assertFalse(parse_bank_sms("Your OTP is 123456")["success"])


if __name__ == "__main__":
    unittest.main()
