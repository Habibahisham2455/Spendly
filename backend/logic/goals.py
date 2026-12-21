"""Savings goal progress helpers for SmartSpend AI."""

import math


def get_goal_progress(goal: dict) -> float:
    target = float(goal.get("targetAmount", 0) or 0)
    saved = float(goal.get("savedAmount", 0) or 0)
    if target <= 0:
        return 0.0
    return round(min(100.0, max(0.0, (saved / target) * 100.0)), 1)


def is_goal_met(goal: dict) -> bool:
    target = float(goal.get("targetAmount", 0) or 0)
    saved = float(goal.get("savedAmount", 0) or 0)
    return target > 0 and saved >= target


def get_months_to_goal(goal: dict, monthly_contribution: float) -> int | None:
    target = float(goal.get("targetAmount", 0) or 0)
    saved = float(goal.get("savedAmount", 0) or 0)
    remaining = max(0.0, target - saved)
    if remaining == 0:
        return 0
    if monthly_contribution <= 0:
        return None
    return int(math.ceil(remaining / monthly_contribution))
