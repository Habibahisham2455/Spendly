from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from .categorize import categorize

app = FastAPI()

expenses = {}   # id -> expense (in memory for now)
salaries = []
next_id = 1

class ExpenseIn(BaseModel):
    title: str = Field(min_length=1)
    cost: float = Field(gt=0)

class SalaryIn(BaseModel):
    amount: float = Field(gt=0)
    month: str  # e.g. "2026-12"

@app.post("/expenses", status_code=201)
def add_expense(data: ExpenseIn):
    global next_id
    exp = {"id": next_id, "title": data.title, "cost": data.cost,
           "category": categorize(data.title)}
    expenses[next_id] = exp
    next_id += 1
    return exp

@app.get("/expenses")
def list_expenses():
    return list(expenses.values())

@app.put("/expenses/{expense_id}")
def edit_expense(expense_id: int, data: ExpenseIn):
    if expense_id not in expenses:
        raise HTTPException(404, "Expense not found")
    expenses[expense_id].update(title=data.title, cost=data.cost,
                                category=categorize(data.title))
    return expenses[expense_id]

@app.delete("/expenses/{expense_id}")
def delete_expense(expense_id: int):
    if expense_id not in expenses:
        raise HTTPException(404, "Expense not found")
    del expenses[expense_id]
    return {"deleted": expense_id}

@app.post("/salary", status_code=201)
def add_salary(data: SalaryIn):
    salaries.append(data.model_dump())
    return data

@app.get("/salary")
def list_salary():
    return salaries