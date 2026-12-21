from logic.chatbot import generate_chatbot_reply


def test_chatbot_balance_reply_uses_totals():
    result = generate_chatbot_reply(
        "What is my balance?",
        totals={"income": 15000, "expenses": 6000, "balance": 9000},
    )
    assert "reply" in result
    assert "9,000.00" in result["reply"]


def test_chatbot_savings_tip_with_high_rate():
    result = generate_chatbot_reply(
        "Give me a saving tip",
        totals={"income": 20000, "expenses": 10000, "balance": 10000},
    )
    assert "reply" in result
    assert "50%" in result["reply"]


def test_chatbot_savings_tip_without_income():
    result = generate_chatbot_reply(
        "How can I save?",
        totals={"income": 0, "expenses": 0, "balance": 0},
    )
    assert "reply" in result
    assert "salary" in result["reply"].lower()
