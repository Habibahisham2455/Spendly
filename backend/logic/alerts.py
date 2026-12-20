from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


def _parse_date(value: Any) -> datetime:
    if isinstance(value, datetime):
        dt = value
    else:
        text = str(value).strip()
        if text.endswith("Z"):
            text = text[:-1] + "+00:00"
        dt = datetime.fromisoformat(text)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def check_overspending_alerts(
    budgets: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    if not budgets:
        return []

    alerts: List[Dict[str, Any]] = []
    for item in budgets:
        if not item:
            continue
        limit = float(item.get("limit", 0) or 0)
        if limit <= 0:
            continue

        spent = float(item.get("spent", 0) or 0)
        category = str(item.get("category", "General"))
        ratio = spent / limit

        if ratio >= 1.0:
            alerts.append(
                {
                    "id": f"overspend-{category}",
                    "type": "overspending",
                    "severity": "danger",
                    "category": category,
                    "spent": spent,
                    "limit": limit,
                    "message": f"Over budget in {category}! Spent {spent} of {limit}.",
                }
            )
        elif ratio >= 0.8:
            alerts.append(
                {
                    "id": f"overspend-warn-{category}",
                    "type": "overspending",
                    "severity": "warning",
                    "category": category,
                    "spent": spent,
                    "limit": limit,
                    "message": f"Nearing budget limit in {category} ({round(ratio * 100)}%).",
                }
            )

    return alerts


def check_duty_alerts(
    duties: Optional[List[Dict[str, Any]]] = None,
    reference_date: Any = None,
) -> List[Dict[str, Any]]:
    if not duties:
        return []

    now = (
        _parse_date(reference_date)
        if reference_date is not None
        else datetime.now(timezone.utc)
    )
    seconds_per_day = 86400.0
    alerts: List[Dict[str, Any]] = []

    for duty in duties:
        if not duty or duty.get("completed") or not duty.get("due_date"):
            continue

        title = str(duty.get("title", "Duty"))
        duty_id = str(duty.get("id", title))
        due = _parse_date(duty["due_date"])
        delta_seconds = (due - now).total_seconds()
        days_left = (
            int(delta_seconds // seconds_per_day)
            if delta_seconds < 0
            else int((delta_seconds + seconds_per_day - 1) // seconds_per_day)
        )

        if days_left < 0:
            alerts.append(
                {
                    "id": f"duty-overdue-{duty_id}",
                    "type": "duty",
                    "severity": "danger",
                    "title": title,
                    "due_date": duty["due_date"],
                    "days_left": days_left,
                    "message": f'Duty overdue: "{title}" was due {abs(days_left)} day(s) ago.',
                }
            )
        elif days_left <= 3:
            alerts.append(
                {
                    "id": f"duty-soon-{duty_id}",
                    "type": "duty",
                    "severity": "warning",
                    "title": title,
                    "due_date": duty["due_date"],
                    "days_left": days_left,
                    "message": f'Duty due soon: "{title}" in {days_left} day(s).',
                }
            )

    return alerts


def build_notifications(
    budgets: Optional[List[Dict[str, Any]]] = None,
    duties: Optional[List[Dict[str, Any]]] = None,
    reference_date: Any = None,
) -> List[Dict[str, Any]]:
    return check_overspending_alerts(budgets) + check_duty_alerts(
        duties, reference_date
    )