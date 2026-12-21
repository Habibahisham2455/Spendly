"""Budget status and alert helpers for SmartSpend AI."""

from datetime import date


def _month_expenses(transactions: list[dict], year: int, month: int) -> dict[str, float]:
    totals: dict[str, float] = {}
    for tx in transactions:
        if tx.get("type") != "expense":
            continue
        raw = str(tx.get("date", ""))
        try:
            d = date.fromisoformat(raw[:10])
        except ValueError:
            continue
        if d.year == year and d.month == month:
            cat = tx.get("category") or "Other"
            totals[cat] = totals.get(cat, 0.0) + float(tx.get("amount", 0) or 0)
    return totals


def get_budget_status(
    transactions: list[dict], budgets: dict[str, float], year: int, month: int
) -> list[dict]:
    spent_map = _month_expenses(transactions, year, month)
    result = []
    for category, raw_limit in (budgets or {}).items():
        limit = float(raw_limit or 0)
        spent = round(spent_map.get(category, 0.0), 2)
        pct = round((spent / limit) * 100, 1) if limit > 0 else 0.0
        status = "over" if pct >= 100 else "warning" if pct >= 80 else "ok"
        result.append(
            {
                "category": category,
                "limit": limit,
                "spent": spent,
                "remaining": round(limit - spent, 2),
                "percentage": pct,
                "status": status,
            }
        )
    return result


def get_category_alerts(
    transactions: list[dict], budgets: dict[str, float], year: int, month: int
) -> list[dict]:
    alerts = []
    for item in get_budget_status(transactions, budgets, year, month):
        if item["status"] in ("warning", "over"):
            alerts.append(
                {
                    "category": item["category"],
                    "level": "danger" if item["status"] == "over" else "warning",
                    "percentage": item["percentage"],
                    "spent": item["spent"],
                    "limit": item["limit"],
                    "message": (
                        f"{item['category']} exceeded its EGP {item['limit']:,.2f} budget ({item['percentage']}%)."
                        if item["status"] == "over"
                        else f"{item['category']} reached {item['percentage']}% of its EGP {item['limit']:,.2f} budget."
                    ),
                }
            )
    return alerts
