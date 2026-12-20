"""Installment tracking logic — due-date alerts and payment status helpers."""

from datetime import date


def days_until_due(end_date_str: str, today: date | None = None) -> int:
    """Return number of days between today and the installment end date.

    Positive means still upcoming; zero means due today; negative means overdue.
    """
    today = today or date.today()
    due = date.fromisoformat(end_date_str)
    return (due - today).days


def is_paid(installment: dict) -> bool:
    """Return True when the installment has been marked paid."""
    return installment.get("status") == "paid"


def get_due_soon(installments: list[dict], days: int = 7, today: date | None = None) -> list[dict]:
    """Return unpaid installments due within *days* from *today* (inclusive)."""
    today = today or date.today()
    results = []
    for inst in installments:
        if is_paid(inst):
            continue
        remaining = days_until_due(inst["endDate"], today)
        if 0 <= remaining <= days:
            results.append({**inst, "daysRemaining": remaining})
    return results


def get_overdue(installments: list[dict], today: date | None = None) -> list[dict]:
    """Return unpaid installments whose due date has passed."""
    today = today or date.today()
    results = []
    for inst in installments:
        if is_paid(inst):
            continue
        remaining = days_until_due(inst["endDate"], today)
        if remaining < 0:
            results.append({**inst, "daysOverdue": abs(remaining)})
    return results


def get_installment_alerts(installments: list[dict], today: date | None = None) -> list[dict]:
    """Generate alert objects for unpaid installments within their configured alertDays window or overdue.

    Each installment can specify `alertDays` (e.g. 7 for 1 week, 14 for 2 weeks; defaults to 7).
    Returns a sorted list (most urgent first) of dicts:
        { id, title, amount, endDate, alertDays, severity: 'urgent'|'warning', daysRemaining, message }
    """
    today = today or date.today()
    alerts: list[dict] = []

    for inst in installments:
        if is_paid(inst):
            continue
        remaining = days_until_due(inst["endDate"], today)
        alert_window = int(inst.get("alertDays") or 7)

        if remaining < 0:
            alerts.append({
                "id": inst["id"],
                "title": inst["title"],
                "amount": inst["amount"],
                "endDate": inst["endDate"],
                "alertDays": alert_window,
                "severity": "urgent",
                "daysRemaining": remaining,
                "message": f"'{inst['title']}' is {abs(remaining)} day(s) overdue!",
            })
        elif remaining <= alert_window:
            severity = "urgent" if remaining <= 7 else "warning"
            due_text = "due today!" if remaining == 0 else f"due in {remaining} day(s)" + ("!" if severity == "urgent" else ".")
            alerts.append({
                "id": inst["id"],
                "title": inst["title"],
                "amount": inst["amount"],
                "endDate": inst["endDate"],
                "alertDays": alert_window,
                "severity": severity,
                "daysRemaining": remaining,
                "message": f"'{inst['title']}' is {due_text}",
            })

    alerts.sort(key=lambda a: a["daysRemaining"])
    return alerts
