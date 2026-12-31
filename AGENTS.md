# Aegis — Agent Guide

Aegis is a local, defensive security review copilot built for the *CyberShield Copilot* internship assignment (SNGC AI Labs). It ingests a project archive, manifests, OpenAPI specs, and SARIF/JSON scanner reports, runs a 4-agent Python pipeline, maps findings to OWASP Top 10:2021 and CWE, prioritizes them transparently, and provides a React UI with grounded chat, Markdown export, and a localhost-only passive website reviewer.

## Read First
1. `SPEC.md` — assignment requirements, safety boundary, deadline.
2. `CONTRACTS.md` — Pydantic schemas, risk formula, classification rules, API contract.
3. `HANDOFF.md` — latest session state and unverified items.
4. `TODO.md` — task checklist and remaining work.
5. `.agents/rules/project-rules.md` — mandatory coding and safety rules.
6. `docs/ARCHITECTURE.md` — agents, data flow, DB, API, approval points.

## Folder Map
- `backend/app/` — FastAPI server (`main.py`), SQLite store (`db.py`), settings (`config.py`), schemas (`schemas.py`), secret masking (`redaction.py`), LLM wrapper (`llm.py`), grounded chat (`chat.py`), localhost web scanner (`webscan.py`).
- `backend/app/agents/` — `coordinator.py`, `intake.py`, `analysis.py`, `triage.py`, `report.py`, `knowledge.py`.
- `backend/tests/` — `pytest` suite (`conftest.py`, `test_intake.py`, `test_redaction.py`, `test_scoring.py`, `test_workflow.py`).
- `frontend/src/` — React + Tailwind v4 + Vite UI (`App.jsx`, `Dashboard.jsx`, `Findings.jsx`, `Chat.jsx`, `WebScan.jsx`, `ui.jsx`, `api.js`, `brand.js`, `index.css`, `main.jsx`). Built output is committed in `frontend/dist/`.
- `samples/vulnerable_app/` — intentionally vulnerable synthetic FastAPI target (do not fix).
- `samples/scans/` — synthetic scanner outputs (`sast.sarif`, `findings.json`).
- `samples/web_target/server.py` — intentionally misconfigured localhost target (`127.0.0.1:8081`).
- `docs/` — project documentation (`ARCHITECTURE.md`, `CONTEXT.md`, `STATUS.md`, `DONE.md`, `SECURITY_DESIGN.md`, `DEMO_SCRIPT.md`, `SYSTEM_REDESIGN.md`).
- `setup.bat`, `run.bat`, `test.bat`, `run-demo-target.bat` — Windows helper scripts.
- `Dockerfile`, `docker-compose.yml` — container setup (build/run not verified yet).

## Commands (Windows)
- Setup: `.\setup.bat` (creates `.venv`, installs `backend\requirements.txt`, copies `.env.example` to `.env` if missing)
- Run app: `.\run.bat` (serves `http://127.0.0.1:8000`)
- Run tests: `.\test.bat` (runs `.venv\Scripts\python -m pytest backend\tests -v`)
- Run demo web target: `.\run-demo-target.bat` (serves `http://127.0.0.1:8081`)
- Rebuild UI (only after editing `frontend/src/`): `cd frontend && npm install && npm run build` (updates `frontend/dist/`, which FastAPI serves directly)
- Dev UI with proxy: `cd frontend && npm run dev` (proxies `/api` to `127.0.0.1:8000`)
- Docker (not verified): `docker compose up --build`

## Non-Negotiable Constraints
- Default AI mode is `LLM_MODE=mock` (offline). Never hardcode or read `.env` or API keys.
- Uploaded and sample code is untrusted data — never execute it and never auto-modify it.
- Keep `samples/vulnerable_app/` and `samples/web_target/server.py` intentionally vulnerable/misconfigured.
- Keep website review restricted to localhost (`localhost`, `127.0.0.1`, `::1`).
- Record contract changes in `HANDOFF.md`.
