"""Bank transaction SMS parser and category classifier for SmartSpend AI."""

import re
from datetime import date
from typing import Any

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "Food": [
        "restaurant", "mcdonald", "burger", "kfc", "pizza", "groceries",
        "supermarket", "market", "carrefour", "walmart", "bakery", "dinner", "lunch",
    ],
    "Drinks": [
        "coffee", "starbucks", "costa", "cafe", "espresso", "barista", "dunkin",
    ],
    "Transport": [
        "uber", "lyft", "careem", "metro", "taxi", "bus", "fuel", "petrol",
        "gas station", "shell", "total",
    ],
    "Shopping": [
        "amazon", "zara", "h&m", "nike", "apple", "store", "mall", "boutique", "fashion",
    ],
    "Entertainment": [
        "netflix", "spotify", "cinema", "theatre", "steam", "playstation", "disney",
    ],
    "Healthcare": [
        "pharmacy", "hospital", "clinic", "dentist", "health", "medical", "chemist",
    ],
}

AMOUNT_PATTERN = re.compile(
    r"(?:(?:USD|EUR|GBP|EGP|AED|\$|€|£)\s*(\d+(?:\.\d{1,2})?))|(?:(\d+(?:\.\d{1,2})?)\s*(?:USD|EUR|GBP|EGP|AED))",
    re.IGNORECASE,
)
INCOME_PATTERN = re.compile(r"\b(credited|credit|deposited|refund|received|salary)\b", re.IGNORECASE)
MERCHANT_PATTERN = re.compile(
    r"(?:at|to|in|at\s+merchant)\s+([A-Za-z0-9\s&'-]{2,25})(?:\s+on|\.|\s+using|\s+with|\s+Avail|$)",
    re.IGNORECASE,
)
ACCOUNT_PATTERN = re.compile(
    r"(?:card|account|a/c)(?:\s+ending|\s+no\.?|\s*\*{1,4})?\s*(\d{4})",
    re.IGNORECASE,
)


def detect_category_from_text(text: str = "") -> str:
    """Predict transaction category from merchant name or SMS text."""
    lower = text.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in lower for kw in keywords):
            return category
    return "Other"


def parse_bank_sms(sms_text: str = "") -> dict[str, Any]:
    """Parse an incoming bank SMS alert into a structured transaction dictionary."""
    if not sms_text or not isinstance(sms_text, str):
        return {"success": False, "error": "Empty SMS text provided."}

    clean = sms_text.replace(",", "")
    amount_match = AMOUNT_PATTERN.search(clean)
    raw_amount = float(amount_match.group(1) or amount_match.group(2)) if amount_match else None

    if not raw_amount or raw_amount <= 0:
        return {"success": False, "error": "Could not detect a valid transaction amount from SMS."}

    is_income = bool(INCOME_PATTERN.search(clean))
    tx_type = "income" if is_income else "expense"

    merchant_match = MERCHANT_PATTERN.search(clean)
    note = merchant_match.group(1).strip() if merchant_match else "Bank SMS Transaction"

    account_match = ACCOUNT_PATTERN.search(clean)
    account_ending = account_match.group(1) if account_match else None

    category = "Salary" if is_income else detect_category_from_text(f"{note} {clean}")

    return {
        "success": True,
        "transaction": {
            "amount": round(raw_amount, 2),
            "type": tx_type,
            "category": category,
            "note": "Salary" if is_income else note,
            "date": date.today().isoformat(),
            "accountEnding": account_ending,
            "rawSms": sms_text,
        },
    }
