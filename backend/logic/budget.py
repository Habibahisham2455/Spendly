"""Budget tracking and 80%/100% alert logic for SmartSpend AI."""

from datetime import date
from typing import Any


def get_spent_by_category(
    transactions: list[dict[str, Any]],
    category: str,
    year: int,
    month: int,
) -> float:
    """Calculate total expenses in a category for a specific year and 1-indexed month."""
    total = 0.0
    for tx in transactions:
        if tx.get("type") != "expense" or tx.get("category") != category:
            continue
        try:
            d = date.fromisoformat(str(tx.get("date", ""))[:10])
            if d.year == year and d.month == month:
                total += float(tx["amount"])
        except ValueError:
            continue
    return total


def get_budget_status(
    transactions: list[dict[str, Any]],
    budgets: dict[str, float],
    year: int,
    month: int,
) -> list[dict[str, Any]]:
    """Compute spent, percent, and status ('ok' | 'warning' >=80% | 'danger' >=100%) per category."""
    results = []
    for category, limit in budgets.items():
        spent = get_spent_by_category(transactions, category, year, month)
        percent = (spent / limit) * 100 if limit > 0 else (100.0 if spent > 0 else 0.0)

        if percent >= 100:
            status = "danger"
        elif percent >= 80:
            status = "warning"
        else:
            status = "ok"

        results.append({
            "category": category,
            "limit": limit,
            "spent": spent,
            "percent": percent,
            "status": status,
        })
    return results


def get_category_alerts(
    transactions: list[dict[str, Any]],
    budgets: dict[str, float],
    year: int,
    month: int,
) -> list[dict[str, Any]]:
    """Return only budget items in 'warning' or 'danger' status."""
    return [
        item
        for item in get_budget_status(transactions, budgets, year, month)
        if item["status"] in ("warning", "danger")
    ]
