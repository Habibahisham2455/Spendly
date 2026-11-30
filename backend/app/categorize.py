KEYWORDS = {
    "food": ["burger", "pizza", "lunch", "dinner", "coffee", "restaurant", "grocer", "snack"],
    "shopping": ["shirt", "shoes", "amazon", "mall", "clothes", "jacket"],
    "transport": ["uber", "taxi", "bus", "metro", "fuel"],
}

def categorize(title: str) -> str:
    t = title.lower()
    for category, words in KEYWORDS.items():
        if any(w in t for w in words):
            return category
    return "other"