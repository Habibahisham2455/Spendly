from unittest.mock import patch

from fastapi.testclient import TestClient

from logic.chatbot import format_totals_summary, generate_chatbot_reply
from main import app

client = TestClient(app)


def test_format_totals_summary():
    summary = format_totals_summary(
        {
            "totals": {"salary": 20000, "total_expenses": 7500, "remaining": 12500},
            "alerts": [{"id": "1"}],
        }
    )
    assert "salary=20000" in summary
    assert "total_expenses=7500" in summary
    assert "remaining=12500" in summary
    assert "active_alerts=1" in summary


def test_chatbot_fallback_uses_totals():
    result = generate_chatbot_reply(
        "What is my remaining budget?",
        context={"totals": {"salary": 15000, "total_expenses": 6000, "remaining": 9000}},
        use_grok=False,
    )
    assert result["source"] == "fallback"
    assert result["intent"] == "totals"
    assert "9000" in result["reply"]


def test_chatbot_uses_grok_when_available():
    with patch("logic.chatbot._call_grok_api", return_value="You have 9000 EGP left."):
        result = generate_chatbot_reply(
            "How much is left?",
            context={"totals": {"remaining": 9000}},
            use_grok=True,
        )
    assert result["source"] == "grok"
    assert result["reply"] == "You have 9000 EGP left."


def test_chatbot_endpoint_returns_reply_and_totals():
    with patch("main.generate_chatbot_reply") as mock_reply:
        mock_reply.return_value = {
            "intent": "totals",
            "source": "fallback",
            "reply": "Mocked totals reply",
            "suggestions": ["Do I have any alerts?"],
        }
        response = client.post(
            "/api/chatbot",
            json={"message": "What is my balance?", "use_grok": False},
        )

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Mocked totals reply"
    assert "totals" in body