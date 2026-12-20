# Spendly ChatBot Backend

## Overview
The chatbot backend provides a FastAPI endpoint (`POST /api/chatbot`) that answers user financial questions using Grok API when configured, with a totals-aware rule-based fallback.

## Environment Variables
Copy `backend/.env.example` to `backend/.env` and set your values:

- `GROK_API_KEY`: API key for Grok (`https://api.x.ai/v1/chat/completions`). Optional; if omitted or failing, the service falls back to rule-based replies.
- `GROK_API_URL`: Defaults to `https://api.x.ai/v1/chat/completions`.
- `GROK_MODEL`: Defaults to `grok-2-latest`.

## Key Files
- `backend/logic/chatbot.py`: Totals formatting, Grok API client, rule-based fallback, and `generate_chatbot_reply`.
- `backend/main.py`: FastAPI `POST /api/chatbot` route and request/response schemas.
- `backend/tests/test_chatbot.py`: Unit and endpoint tests.

## Running Tests
From `backend`:

```bash
pytest