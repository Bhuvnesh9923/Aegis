---
name: run-and-test
description: >-
  Run Aegis locally on Windows, start the localhost demo web target, and execute
  the pytest test suite. Use when asked to start, run, verify, or test the app.
---

# Run and Test Aegis

## Prerequisites
- Python 3.11+ on `PATH`.
- Never open, print, or commit `.env` or API keys.

## First-Time Setup (Windows)
1. Run `.\setup.bat` from the repository root (creates `.venv`, installs `backend\requirements.txt`, copies `.env.example` to `.env` if missing).

## Run the App
1. Run `.\run.bat` (starts FastAPI on `http://127.0.0.1:8000` serving `frontend/dist/`).
2. In the browser, open `http://127.0.0.1:8000` and click **Load sample project**.
3. For a quick health check: `GET http://127.0.0.1:8000/health` returns `{"ok": true, "llm_mode": "mock"}` (or `"gemini"` if configured).

## Run the Website Review Demo Target
1. Run `.\run-demo-target.bat` (starts `samples\web_target\server.py` on `http://127.0.0.1:8081`).
2. Open the **Website review** tab, keep `http://127.0.0.1:8081`, check authorization, and click **Run review**.

## Run Automated Tests
1. Run `.\test.bat` (executes `.venv\Scripts\python -m pytest backend\tests -v`).
2. Note: `backend/tests/conftest.py` isolates each test with a temp `CYBERSHIELD_DB` and forces `LLM_MODE=mock`.
3. Never delete or weaken tests. If running outside Windows scripts, use `python -m pytest backend/tests -v`.
