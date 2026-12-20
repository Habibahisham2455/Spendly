"""FastAPI backend server for SmartSpend AI."""

import json
import uuid
from datetime import date
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from logic.budget import get_budget_status, get_category_alerts

from logic.installments import get_installment_alerts

from logic.chatbot import generate_chatbot_reply

DATA_FILE = Path(__file__).parent / "data.json"


def _default_store() -> dict:
    return {
        "transactions": [],
        "budgets": {},
        "goals": [],
        "routineExpenses": [],
        "bankAccounts": [],
        "installments": [],
        "profile": {"name": "", "monthlyIncome": 0.0, "currency": "EGP"},
    }


def load_store() -> dict:
    if not DATA_FILE.exists():
        return _default_store()
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return _default_store()


def save_store(store: dict) -> None:
    DATA_FILE.write_text(json.dumps(store, indent=2), encoding="utf-8")


app = FastAPI(title="SmartSpend AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Schemas ──────────────────────────────────────────────────────────────────


class TransactionCreate(BaseModel):
    type: Literal["income", "expense"]
    amount: float = Field(..., gt=0)
    category: str = "Salary"
    note: str = ""
    date: str = Field(default_factory=lambda: date.today().isoformat())


class BudgetUpsert(BaseModel):
    category: str = Field(..., min_length=1)
    limit: float = Field(..., gt=0)


class GoalCreate(BaseModel):
    name: str = Field(..., min_length=1)
    targetAmount: float = Field(..., gt=0)
    savedAmount: float = Field(default=0.0, ge=0)


class GoalUpdate(BaseModel):
    savedAmount: float = Field(..., ge=0)


class RoutineCreate(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    cost: float = Field(..., gt=0)
    days: list[int] = Field(..., min_length=1)


class BankAccountCreate(BaseModel):
    bankName: str = Field(..., min_length=1)
    accountType: str = "Checking"
    accountNumber: str = "0000"
    balance: float = 0.0


class ProfileUpdate(BaseModel):
    name: str | None = None
    monthlyIncome: float | None = Field(default=None, ge=0)
    currency: str | None = None


class SmsParseRequest(BaseModel):
    smsText: str


class InstallmentCreate(BaseModel):
    title: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    endDate: str = Field(..., min_length=10, max_length=10)  # ISO YYYY-MM-DD
    alertDays: int = Field(default=7, ge=1, le=90)


class InstallmentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1)
    amount: float | None = Field(default=None, gt=0)
    endDate: str | None = Field(default=None, min_length=10, max_length=10)
    alertDays: int | None = Field(default=None, ge=1, le=90)

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    year: int | None = None
    month: int | None = None
    use_grok: bool = True

# ─── Routes ───────────────────────────────────────────────────────────────────


@app.get("/api/health")
def health_check():
    return {"status": "ok", "backend": "python-fastapi", "currency": "EGP"}


@app.get("/api/state")
def get_state():
    return load_store()


@app.get("/api/transactions")
def list_transactions():
    return load_store()["transactions"]


@app.post("/api/transactions")
def add_transaction(payload: TransactionCreate):
    store = load_store()
    tx = payload.model_dump()
    tx["id"] = str(uuid.uuid4())
    if tx["type"] == "income":
        tx["category"] = "Salary"
        tx["note"] = "Salary"
    store["transactions"].insert(0, tx)
    save_store(store)
    return tx


@app.delete("/api/transactions/{tx_id}")
def delete_transaction(tx_id: str):
    store = load_store()
    before = len(store["transactions"])
    store["transactions"] = [t for t in store["transactions"] if t["id"] != tx_id]
    if len(store["transactions"]) == before:
        raise HTTPException(status_code=404, detail="Transaction not found")
    save_store(store)
    return {"deleted": tx_id}


@app.post("/api/budgets")
def upsert_budget(payload: BudgetUpsert):
    store = load_store()
    store["budgets"][payload.category] = payload.limit
    save_store(store)
    return store["budgets"]


@app.delete("/api/budgets/{category}")
def delete_budget(category: str):
    store = load_store()
    store["budgets"].pop(category, None)
    save_store(store)
    return store["budgets"]


@app.post("/api/goals")
def add_goal(payload: GoalCreate):
    store = load_store()
    goal = payload.model_dump()
    goal["id"] = str(uuid.uuid4())
    goal["createdAt"] = date.today().isoformat()
    store["goals"].append(goal)
    save_store(store)
    return goal


@app.patch("/api/goals/{goal_id}")
def update_goal(goal_id: str, payload: GoalUpdate):
    store = load_store()
    for g in store["goals"]:
        if g["id"] == goal_id:
            g["savedAmount"] = payload.savedAmount
            save_store(store)
            return g
    raise HTTPException(status_code=404, detail="Goal not found")


@app.delete("/api/goals/{goal_id}")
def delete_goal(goal_id: str):
    store = load_store()
    store["goals"] = [g for g in store["goals"] if g["id"] != goal_id]
    save_store(store)
    return {"deleted": goal_id}


@app.post("/api/routines")
def add_routine(payload: RoutineCreate):
    store = load_store()
    routine = payload.model_dump()
    routine["id"] = str(uuid.uuid4())
    store["routineExpenses"].append(routine)
    save_store(store)
    return routine


@app.delete("/api/routines/{routine_id}")
def delete_routine(routine_id: str):
    store = load_store()
    store["routineExpenses"] = [r for r in store["routineExpenses"] if r["id"] != routine_id]
    save_store(store)
    return {"deleted": routine_id}


@app.post("/api/bank-accounts")
def add_bank_account(payload: BankAccountCreate):
    store = load_store()
    acct = payload.model_dump()
    acct["id"] = str(uuid.uuid4())
    acct["accountNumber"] = f"•••• {acct['accountNumber'][-4:]}"
    store["bankAccounts"].append(acct)
    save_store(store)
    return acct


@app.delete("/api/bank-accounts/{account_id}")
def delete_bank_account(account_id: str):
    store = load_store()
    store["bankAccounts"] = [b for b in store["bankAccounts"] if b["id"] != account_id]
    save_store(store)
    return {"deleted": account_id}


@app.patch("/api/profile")
def update_profile(payload: ProfileUpdate):
    store = load_store()
    updates = payload.model_dump(exclude_none=True)
    store["profile"].update(updates)
    save_store(store)
    return store["profile"]


@app.get("/api/dashboard")
def get_dashboard(year: int | None = None, month: int | None = None):
    today = date.today()
    y = year or today.year
    m = month or today.month
    store = load_store()
    txs = store["transactions"]
    budgets = store["budgets"]
    goals = store["goals"]
    routines = store["routineExpenses"]

    month_tx = [
        t for t in txs
        if str(t.get("date", "")).startswith(f"{y:04d}-{m:02d}")
    ]

    workday_daily = sum(
        r["cost"] for r in routines if len(r["days"]) == 5 and all(1 <= d <= 5 for d in r["days"])
    )
    weekend_daily = sum(
        r["cost"] for r in routines if len(r["days"]) == 2 and all(d in (0, 6) for d in r["days"])
    )

    return {
        "year": y,
        "month": m,
        "budgetStatus": get_budget_status(txs, budgets, y, m),
        "alerts": get_category_alerts(txs, budgets, y, m),
    }



# ─── Installments ─────────────────────────────────────────────────────────────


@app.get("/api/installments")
def list_installments():
    store = load_store()
    return store.get("installments", [])


@app.post("/api/installments")
def add_installment(payload: InstallmentCreate):
    store = load_store()
    inst = payload.model_dump()
    inst["id"] = str(uuid.uuid4())
    inst["status"] = "unpaid"
    inst["paidDate"] = None
    if "installments" not in store:
        store["installments"] = []
    store["installments"].append(inst)
    save_store(store)
    return inst


@app.patch("/api/installments/{inst_id}")
def update_installment(inst_id: str, payload: InstallmentUpdate):
    store = load_store()
    updates = payload.model_dump(exclude_none=True)
    for inst in store.get("installments", []):
        if inst["id"] == inst_id:
            inst.update(updates)
            save_store(store)
            return inst
    raise HTTPException(status_code=404, detail="Installment not found")


@app.patch("/api/installments/{inst_id}/pay")
def mark_installment_paid(inst_id: str):
    store = load_store()
    for inst in store.get("installments", []):
        if inst["id"] == inst_id:
            inst["status"] = "paid"
            inst["paidDate"] = date.today().isoformat()
            save_store(store)
            return inst
    raise HTTPException(status_code=404, detail="Installment not found")


@app.delete("/api/installments/{inst_id}")
def delete_installment(inst_id: str):
    store = load_store()
    before = len(store.get("installments", []))
    store["installments"] = [i for i in store.get("installments", []) if i["id"] != inst_id]
    if len(store["installments"]) == before:
        raise HTTPException(status_code=404, detail="Installment not found")
    save_store(store)
    return {"deleted": inst_id}


@app.get("/api/installments/alerts")
def installment_alerts():
    store = load_store()
    return get_installment_alerts(store.get("installments", []))


def _build_chatbot_context(store: dict, year: int | None = None, month: int | None = None) -> dict:
    today = date.today()
    y = year or today.year
    m = month or today.month
    txs = store.get("transactions", [])
    budgets = store.get("budgets", {})
    profile = store.get("profile", {})

    month_tx = [
        t for t in txs
        if str(t.get("date", "")).startswith(f"{y:04d}-{m:02d}")
    ]
    total_income = sum(
        float(t.get("amount", 0.0)) for t in month_tx if t.get("type") == "income"
    )
    if total_income == 0.0:
        total_income = float(profile.get("monthlyIncome", 0.0) or 0.0)

    total_expenses = sum(
        float(t.get("amount", 0.0)) for t in month_tx if t.get("type") == "expense"
    )
    remaining = total_income - total_expenses

    category_alerts = get_category_alerts(txs, budgets, y, m)
    installment_alerts = get_installment_alerts(store.get("installments", []))

    return {
        "totals": {
            "salary": total_income,
            "total_expenses": total_expenses,
            "remaining": remaining,
            "currency": profile.get("currency", "EGP"),
        },
        "alerts": [*category_alerts, *installment_alerts],
    }


@app.post("/api/chatbot")
def chatbot_endpoint(payload: ChatRequest):
    store = load_store()
    context = _build_chatbot_context(store, year=payload.year, month=payload.month)
    result = generate_chatbot_reply(
        message=payload.message,
        context=context,
        use_grok=payload.use_grok,
    )
    return {
        **result,
        "totals": context["totals"],
    }