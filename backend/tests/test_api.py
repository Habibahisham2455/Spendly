from fastapi.testclient import TestClient
from app.main import app
from app.categorize import categorize

client = TestClient(app)

def test_categorize_food():
    assert categorize("Burger King") == "food"

def test_categorize_shopping():
    assert categorize("New shoes") == "shopping"

def test_categorize_unknown():
    assert categorize("xyz") == "other"

def test_add_and_list_expense():
    r = client.post("/expenses", json={"title": "Pizza", "cost": 120})
    assert r.status_code == 201
    assert r.json()["category"] == "food"
    assert any(e["title"] == "Pizza" for e in client.get("/expenses").json())

def test_edit_expense_recategorizes():
    eid = client.post("/expenses", json={"title": "Pizza", "cost": 50}).json()["id"]
    r = client.put(f"/expenses/{eid}", json={"title": "Shoes", "cost": 900})
    assert r.json()["category"] == "shopping"

def test_delete_expense():
    eid = client.post("/expenses", json={"title": "Bus", "cost": 10}).json()["id"]
    assert client.delete(f"/expenses/{eid}").status_code == 200
    assert client.delete(f"/expenses/{eid}").status_code == 404

def test_invalid_cost_rejected():
    assert client.post("/expenses", json={"title": "X", "cost": -5}).status_code == 422

def test_add_salary():
    r = client.post("/salary", json={"amount": 8000, "month": "2026-12"})
    assert r.status_code == 201