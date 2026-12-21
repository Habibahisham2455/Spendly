"""Financial assistant chatbot reply generator for SmartSpend AI."""

import re


def generate_chatbot_reply(
    message: str,
    history: list[dict] | None = None,
    totals: dict | None = None,
) -> dict:
    text = (message or "").strip()
    lower = text.lower()
    t = totals or {}
    income = float(t.get("income", 0) or 0)
    expenses = float(t.get("expenses", 0) or 0)
    balance = float(t.get("balance", income - expenses) or 0)

    if any(k in lower for k in ("balance", "how much", "net worth", "total")):
        reply = (
            f"Your current balance is EGP {balance:,.2f} "
            f"(Monthly Income: EGP {income:,.2f} | Monthly Expenses: EGP {expenses:,.2f})."
        )
    elif any(k in lower for k in ("save", "saving", "tip", "advice", "budget")):
        rate = round(((income - expenses) / income) * 100) if income > 0 else 0
        if income <= 0:
            reply = (
                "Add your salary jobs on Banks & Profile so I can calculate your savings rate "
                "and recommend tailored category budgets."
            )
        elif rate >= 20:
            reply = (
                f"You're saving about {rate}% of your monthly income (EGP {income - expenses:,.2f}). "
                "Consider routing part of that surplus into a Savings Goal."
            )
        else:
            reply = (
                f"Your current savings rate is {rate}%. Reviewing your top spending categories "
                "and routine expenses can help free up at least 20% each month."
            )
    elif re.search(r"\b(add|spent|paid|expense|income)\b", lower):
        m = re.search(r"(\d+(?:\.\d{1,2})?)", text)
        if m:
            amt = float(m.group(1))
            kind = "income" if any(k in lower for k in ("income", "salary", "received")) else "expense"
            reply = f"Got it — you can log that {kind} of EGP {amt:,.2f} using Quick Add (press N) or from your Bank Card."
        else:
            reply = "Please include an amount, for example: 'Add EGP 150 for Drinks'."
    elif any(k in lower for k in ("hello", "hi", "hey", "salam", "مرحبا")):
        reply = (
            f"Hello! Your current balance is EGP {balance:,.2f}. "
            "Ask me about your balance, savings rate, budgets, or spending tips."
        )
    else:
        reply = (
            f"Here is your snapshot: Balance EGP {balance:,.2f}, Income EGP {income:,.2f}, "
            f"Expenses EGP {expenses:,.2f}. Ask about your savings rate, budgets, or tips anytime."
        )

    return {
        "reply": reply,
        "totals": {"income": income, "expenses": expenses, "balance": balance},
        "currency": "EGP",
    }
