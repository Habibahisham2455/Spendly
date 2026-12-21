"""Financial insight generation for SmartSpend AI."""

from logic.budget import get_category_alerts
from logic.calculations import get_by_category, get_monthly_totals
from logic.goals import get_goal_progress


def get_insights(
    transactions: list[dict],
    budgets: dict[str, float],
    goals: list[dict],
    year: int,
    month: int,
) -> list[dict]:
    insights: list[dict] = []
    totals = get_monthly_totals(transactions, year, month)
    income = totals["income"]
    expenses = totals["expenses"]

    if income > 0:
        savings_rate = round(((income - expenses) / income) * 100)
        if savings_rate >= 20:
            insights.append(
                {
                    "type": "positive",
                    "title": "Healthy Savings Rate",
                    "message": f"You are preserving {savings_rate}% of your monthly income (EGP {income - expenses:,.2f}).",
                }
            )
        elif savings_rate < 0:
            insights.append(
                {
                    "type": "warning",
                    "title": "Spending Exceeds Income",
                    "message": f"Monthly expenses exceed income by EGP {abs(income - expenses):,.2f}.",
                }
            )

    by_cat = get_by_category(transactions)
    if by_cat:
        top = by_cat[0]
        insights.append(
            {
                "type": "info",
                "title": f"Top Category: {top['category']}",
                "message": f"You have spent EGP {top['total']:,.2f} on {top['category']}.",
            }
        )

    for alert in get_category_alerts(transactions, budgets, year, month):
        insights.append(
            {
                "type": alert["level"],
                "title": f"{alert['category']} Budget Alert",
                "message": alert["message"],
            }
        )

    for g in goals or []:
        pct = get_goal_progress(g)
        if pct >= 80:
            insights.append(
                {
                    "type": "positive",
                    "title": f"Goal Almost Complete: {g.get('title', 'Savings Goal')}",
                    "message": f"You have reached {pct}% of your EGP {float(g.get('targetAmount', 0)):,.2f} target.",
                }
            )

    return insights
