import os
from typing import Any, Dict, List, Optional

import httpx

DEFAULT_GROK_API_URL = "https://api.x.ai/v1/chat/completions"
DEFAULT_GROK_MODEL = "grok-2-latest"


def format_totals_summary(context: Optional[Dict[str, Any]] = None) -> str:
    """Format user financial totals into a compact prompt summary."""
    ctx = context or {}
    totals = ctx.get("totals") if isinstance(ctx.get("totals"), dict) else ctx

    salary = totals.get("salary")
    expenses = totals.get("total_expenses", totals.get("expenses"))
    remaining = totals.get("remaining", totals.get("balance"))
    alerts_count = len(ctx.get("alerts", [])) if isinstance(ctx.get("alerts"), list) else 0

    parts: List[str] = []
    if salary is not None:
        parts.append(f"salary={salary}")
    if expenses is not None:
        parts.append(f"total_expenses={expenses}")
    if remaining is not None:
        parts.append(f"remaining={remaining}")
    parts.append(f"active_alerts={alerts_count}")
    return ", ".join(parts)


def _call_grok_api(
    message: str,
    context: Optional[Dict[str, Any]] = None,
    timeout_seconds: float = 15.0,
) -> Optional[str]:
    """Call the Grok chat completions API if GROK_API_KEY is configured."""
    api_key = os.getenv("GROK_API_KEY", "").strip()
    if not api_key:
        return None

    api_url = os.getenv("GROK_API_URL", DEFAULT_GROK_API_URL).strip()
    model = os.getenv("GROK_MODEL", DEFAULT_GROK_MODEL).strip()
    summary = format_totals_summary(context)

    payload = {
        "model": model,
        "temperature": 0.3,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are Spendly's financial assistant. Answer concisely using "
                    f"the user's current totals: {summary}."
                ),
            },
            {"role": "user", "content": message},
        ],
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    try:
        with httpx.Client(timeout=timeout_seconds) as client:
            response = client.post(api_url, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
        choices = data.get("choices") or []
        if not choices:
            return None
        content = (choices[0].get("message") or {}).get("content", "").strip()
        return content or None
    except httpx.HTTPError:
        return None


def _rule_based_reply(
    message: str, context: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """Fallback rule-based reply grounded in the user's totals."""
    text = (message or "").strip().lower()
    ctx = context or {}
    totals = ctx.get("totals") if isinstance(ctx.get("totals"), dict) else ctx

    salary = totals.get("salary")
    expenses = totals.get("total_expenses", totals.get("expenses"))
    remaining = totals.get("remaining", totals.get("balance"))

    if not text:
        return {
            "intent": "fallback",
            "source": "fallback",
            "reply": "Ask about your salary, total expenses, remaining budget, installments, or alerts.",
            "suggestions": [
                "What is my remaining budget?",
                "How much have I spent so far?",
                "Do I have any alerts?",
            ],
        }

    if any(k in text for k in ["alert", "warning", "overspend", "exceed", "danger"]):
        alerts = ctx.get("alerts") if isinstance(ctx.get("alerts"), list) else []
        if alerts:
            return {
                "intent": "alerts",
                "source": "fallback",
                "reply": f"You currently have {len(alerts)} active alerts.",
                "suggestions": ["What is my remaining budget?", "Show my expenses"],
            }
        return {
            "intent": "alerts",
            "source": "fallback",
            "reply": "You have no active overspending or overdue alerts.",
            "suggestions": ["What is my remaining budget?", "Do I have upcoming installments?"],
        }

    if any(k in text for k in ["installment", "duty", "due", "bill", "payment"]):
        return {
            "intent": "installments",
            "source": "fallback",
            "reply": "Check your scheduled duties and alerts for upcoming installment due dates.",
            "suggestions": ["Do I have any alerts?", "What is my remaining budget?"],
        }

    if any(k in text for k in ["total", "remaining", "balance", "budget", "salary", "expense", "spend"]):
        if salary is not None or expenses is not None or remaining is not None:
            return {
                "intent": "totals",
                "source": "fallback",
                "reply": (
                    f"Current totals — salary: {salary if salary is not None else 'N/A'}, "
                    f"expenses: {expenses if expenses is not None else 'N/A'}, "
                    f"remaining: {remaining if remaining is not None else 'N/A'}."
                ),
                "suggestions": ["Do I have any alerts?", "How can I reduce spending?"],
            }
        return {
            "intent": "budget",
            "source": "fallback",
            "reply": "Provide your salary and expense totals so I can calculate your exact remaining balance.",
            "suggestions": ["Do I have any alerts?", "Do I have upcoming installments?"],
        }

    return {
        "intent": "fallback",
        "source": "fallback",
        "reply": "I can answer questions about your totals, budget, expenses, installments, and alerts.",
        "suggestions": [
            "What is my remaining budget?",
            "How much have I spent so far?",
            "Do I have any alerts?",
        ],
    }


def generate_chatbot_reply(
    message: str,
    context: Optional[Dict[str, Any]] = None,
    use_grok: bool = True,
) -> Dict[str, Any]:
    """Generate a chatbot reply using Grok API when configured, with totals-aware fallback."""
    fallback = _rule_based_reply(message, context)
    if not use_grok or not (message or "").strip():
        return fallback

    grok_reply = _call_grok_api(message=message.strip(), context=context)
    if not grok_reply:
        return fallback

    return {
        "intent": fallback["intent"],
        "source": "grok",
        "reply": grok_reply,
        "suggestions": fallback["suggestions"],
    }