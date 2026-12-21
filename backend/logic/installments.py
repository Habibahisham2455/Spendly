"""Installment due-date alert helpers for SmartSpend AI."""

from datetime import date


def get_installment_alerts(installments: list[dict], today: date | None = None) -> list[dict]:
    ref = today or date.today()
    alerts: list[dict] = []

    for inst in installments or []:
        if inst.get("status") == "paid":
            continue
        raw_due = str(inst.get("dueDate", ""))
        try:
            due = date.fromisoformat(raw_due[:10])
        except ValueError:
            continue

        days_until = (due - ref).days
        alert_days = int(inst.get("alertDays", 7) or 7)
        if days_until < 0:
            alerts.append(
                {
                    "id": inst.get("id"),
                    "title": inst.get("title"),
                    "amount": float(inst.get("amount", 0) or 0),
                    "dueDate": raw_due[:10],
                    "daysUntil": days_until,
                    "status": "overdue",
                    "message": f"{inst.get('title')} is overdue by {abs(days_until)} day(s).",
                }
            )
        elif days_until <= alert_days:
            alerts.append(
                {
                    "id": inst.get("id"),
                    "title": inst.get("title"),
                    "amount": float(inst.get("amount", 0) or 0),
                    "dueDate": raw_due[:10],
                    "daysUntil": days_until,
                    "status": "near",
                    "message": f"{inst.get('title')} is due in {days_until} day(s).",
                }
            )

    return sorted(alerts, key=lambda a: a["daysUntil"])
