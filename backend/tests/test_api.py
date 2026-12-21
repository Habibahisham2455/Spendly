"""Integration tests for FastAPI endpoints in backend/main.py."""

import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

import main


class TestFastAPI(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.orig_data_file = main.DATA_FILE
        main.DATA_FILE = Path(self.tmp_dir.name) / "test_data.json"
        self.client = TestClient(main.app)

    def tearDown(self):
        main.DATA_FILE = self.orig_data_file
        self.tmp_dir.cleanup()

    def test_health(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), {"status": "ok", "backend": "python-fastapi", "currency": "EGP"})

    def test_income_salary_and_expense_flow(self):
        # 1. Enter salary (income without category/title)
        inc_resp = self.client.post("/api/transactions", json={"type": "income", "amount": 5000})
        self.assertEqual(inc_resp.status_code, 200)
        inc_data = inc_resp.json()
        self.assertEqual(inc_data["category"], "Salary")
        self.assertEqual(inc_data["note"], "Salary")

        # 2. Enter expense
        exp_resp = self.client.post(
            "/api/transactions",
            json={"type": "expense", "amount": 250, "category": "Food", "note": "Lunch"},
        )
        self.assertEqual(exp_resp.status_code, 200)

        # 3. Check dashboard totals
        dash = self.client.get("/api/dashboard").json()
        self.assertEqual(dash["totals"]["income"], 5000.0)
        self.assertEqual(dash["totals"]["expenses"], 250.0)
        self.assertEqual(dash["totals"]["balance"], 4750.0)

        # 4. Delete expense
        del_resp = self.client.delete(f"/api/transactions/{exp_resp.json()['id']}")
        self.assertEqual(del_resp.status_code, 200)

    def test_sms_parse_endpoint(self):
        resp = self.client.post(
            "/api/sms/parse",
            json={"smsText": "Purchase of EGP 120.00 with card ending 4321 at Starbucks on 2026-11-30"},
        )
        self.assertEqual(resp.status_code, 200)
        tx = resp.json()["transaction"]
        self.assertEqual(tx["amount"], 120.0)
        self.assertEqual(tx["category"], "Drinks")
        self.assertEqual(tx["accountEnding"], "4321")

    def test_routines_monthly_frequency_and_update(self):
        create_resp = self.client.post(
            "/api/routines",
            json={
                "title": "Internet Bill",
                "category": "Bills",
                "cost": 450,
                "frequency": "monthly",
                "year": 2026,
                "month": 12,
            },
        )
        self.assertEqual(create_resp.status_code, 200)
        created = create_resp.json()
        self.assertEqual(created["frequency"], "monthly")
        self.assertEqual(created["days"], [])

        patch_resp = self.client.patch(
            f"/api/routines/{created['id']}",
            json={"title": "Fiber Internet", "cost": 500},
        )
        self.assertEqual(patch_resp.status_code, 200)
        self.assertEqual(patch_resp.json()["title"], "Fiber Internet")
        self.assertEqual(patch_resp.json()["cost"], 500.0)

        dash = self.client.get("/api/dashboard?year=2026&month=12").json()
        self.assertEqual(dash["scheduleTotals"]["grandTotal"], 500.0)


if __name__ == "__main__":
    unittest.main()
