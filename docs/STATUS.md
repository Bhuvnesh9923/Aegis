# Project Status

Last checked against source code and git history (no tests or servers were executed during this documentation pass).

## What Works (Implemented in Code)
- **Intake & redaction:** In-memory ZIP/file upload (5 MB, 500 files, 500 KB/file), path-traversal rejection, binary/vendor dir skipping, secret masking before storage (`redaction.py`), Python AST/manifest/OpenAPI inventory, SARIF/JSON scan parsing.
- **Analysis & triage:** Deterministic Python AST rules, text rules (redacted secrets with setting-name downgrade, CORS, raw HTML sinks, prompt-injection text, Dockerfile root user), offline advisories (PyYAML, Jinja2, lodash), scanner correlation, risk formula, severity bands, deduplication, human-review flagging.
- **Remediation & export:** Curated root cause/fix/patch/checklist (`knowledge.py`), optional Gemini `ai_note` with fallback on `LLMError`, Markdown report export for both projects and web scans.
- **API & safety controls:** FastAPI endpoints, `TrustedHostMiddleware`, `X-Requested-With: cybershield` check on mutating methods, security headers, `confirmed_by_user` gate on status updates, `audit` logging with redacted details.
- **UI (`frontend/src/` + committed `frontend/dist/`):** Sidebar navigation with Projects, Dashboard (KPI cards, severity donut SVG, OWASP bars, priority queue, inventory), Findings (7 filter dropdowns, detail view, confirmation dialog, non-persisted checklist scratchpad), Chat (6 preset questions, citations linking to finding detail), Agent trace, Website review.
- **Website review (`webscan.py`):** Localhost-only allowlist, `authorized: true` requirement, passive checks for 4 headers, cookie flags, HTTP→HTTPS redirect, TLS metadata + HSTS (for HTTPS), `server`/`x-powered-by`, and `/robots.txt`, plus `samples/web_target/server.py`.
- **Test suite:** 4 test modules in `backend/tests/` (`test_intake.py`, `test_redaction.py`, `test_scoring.py`, `test_workflow.py`) using isolated temp SQLite DBs and `LLM_MODE=mock`.

*Previous run note from `HANDOFF.md`:* Linux Python 3.13 mock-mode tests and browser flow passed on 29 Dec 2026.

## Not Verified
- Running `.\test.bat` / `pytest` in this Windows environment (not run in this session).
- Running `.\setup.bat`, `.\run.bat`, and `.\run-demo-target.bat` end-to-end on Windows.
- Live Gemini API call (`LLM_MODE=gemini`) with a real key and model (`TODO.md` 2.1).
- `docker compose up --build` and container runtime behavior (`TODO.md` 4.2).
- Rebuilding `frontend/dist/` with `npm run build` on this machine.
- Demo video recording and fresh-clone test.

## Known Gaps & Limitations (Verified in Code)
- Rules mainly target Python/FastAPI plus limited JS/TS/HTML/Dockerfile patterns; data flow is checked within one function only.
- Offline dependency advisory list has only 3 packages (`pyyaml`, `jinja2`, `lodash`).
- Analysis executes synchronously inside the POST request handler.
- No authentication/roles; single-user local tool.
- Verification checklist ticks in `Findings.jsx` are not persisted.
- Finding `severity`, `classification`, `file`, `line` filters are exact match only (no free-text search or sort toggle in API/UI).
- `webscan.py` uses `verify=False` on the httpx GET client (intended for self-signed local targets), while `_tls_item()` verifies certificates separately.
- `samples/web_target/server.py` serves HTTP only; HTTPS/TLS checks in `webscan.py` are not exercised by the bundled target.
- Working tree currently has an unstaged LF/CRLF trailing-newline change in `.dockerignore` and untracked `SNGC_AI_Labs_CyberShield_Copilot_Internship_Assignment.pdf`.

## What Is Left (`TODO.md`)
1. Verify Windows scripts (`setup.bat`, `run.bat`, `run-demo-target.bat`, `test.bat`).
2. Test `LLM_MODE=gemini` with a real API key (`TODO.md` 2.1).
3. Test `docker compose up --build` on a machine with Docker (`TODO.md` 4.2).
4. Fresh clone test, record 5–10 minute demo video (`docs/DEMO_SCRIPT.md`), and submit before Sunday 3 January 2027, 10:00 IST.
