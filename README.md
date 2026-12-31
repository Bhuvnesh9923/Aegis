# Aegis
Built for the *CyberShield Copilot* internship assignment.

A local, defensive assistant that reviews a supplied project and scanner output, maps risks to OWASP Top 10:2021 and CWE,
prioritizes them and explains how to fix and verify them.

## Run (Windows)
1. Install Python 3.11 or newer (tick "Add python.exe to PATH").
2. Double-click `setup.bat`, then `run.bat`. Open http://127.0.0.1:8000.
3. Press **Load sample project**.

Other systems: `pip install -r backend/requirements.txt` then `uvicorn app.main:app --app-dir backend`.
Docker: `docker compose up --build` (the website review cannot reach your host's localhost from inside Docker).
Tests: `test.bat` or `python -m pytest backend/tests`.
Rebuild the interface only if you change it (needs Node.js): `cd frontend && npm install && npm run build`.

## AI mode
Default is `LLM_MODE=mock`: fully offline, template explanations, rule-based chat.
For Gemini, set in `.env`: `LLM_MODE=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`. Restart the app.
The model adds commentary and phrases chat answers. It never sets severity, classification or status.

The free Gemini tier may use prompts to improve Google's products, so send only synthetic data.

## Public demo mode
Set `DEMO_MODE=1` and `ALLOWED_HOSTS=your-app-domain`. The demo serves the built-in sample only: no uploads,
website review, status changes or model calls. `Procfile` supports Heroku-style hosting.

## Website review demo
Run `run-demo-target.bat`, open the Website review tab, keep `http://127.0.0.1:8081`, confirm authorization.

## Architecture
See `docs/ARCHITECTURE.md`. Risk model and data contracts: `CONTRACTS.md`.

## Threat model and safety
| Threat | Defense |
|---|---|
| Uploaded code runs | Never executed; files are parsed as text |
| ZIP path traversal, oversized upload | Read in memory, unsafe paths rejected, size and count limits |
| Secret leakage | Redacted before storage, so database, logs, reports and prompts see placeholders |
| Prompt injection from repository | Delimited data blocks, no model tools, schema validation, model cannot change results |
| Other websites calling the local API | Host check and required custom header |
| Scanning third parties | Website review accepts localhost addresses only and needs authorization |

Test only projects and sites you own or are authorized to test. Nothing is modified in the reviewed project.

## Submission questions
**Agent boundaries.** Four agents: intake (untrusted input handling), analysis (detection), triage (judgement about
priority and certainty), report/remediation (communication). The brief lists six; static/dependency review is merged into
analysis because both produce the same evidence records. Trade-off: fewer handoffs and less code, but analysis is larger
and a new scanner means editing that module.

**Controlling the agent.** Repository text is wrapped as untrusted data, `<` is escaped so it cannot close the block, the
model has no tools, replies must match a schema, and findings come from rules. A crafted file can still mislead the AI commentary.

**Redaction.** Pattern-based masking at intake, again before each model call. Patterns can miss unusual secret formats.

**Speculative findings.** Three classifications and a confidence value. Under 60% is always "needs manual verification".
Only deterministic rules can set "confirmed"; a scanner report alone is "likely" at most.

**Before internal use.** Login and roles, a live vulnerability database, a real SAST engine such as Semgrep, a stronger
secret scanner, background jobs, database encryption, evaluation on real code to measure false positives, and a
data-processing agreement for any model provider.

## Implemented, simulated, out of scope
- **Implemented:** upload, inventory, rules, SARIF/JSON import, deduplication, scoring, dashboard, filters, detail, chat,
  Markdown export, localhost website review, audit log, agent trace.
- **Simulated:** scanner files in `samples/scans` are hand-written synthetic output. Mock mode uses templates, not a model.
- **Out of scope:** PDF and SARIF export, automatic patching, authentication, scanning remote hosts.

## Known limitations
- Code rules mainly cover Python/FastAPI and a few JavaScript patterns. No finding does not mean secure.
- Data flow is checked within one function only.
- Dependency advisories are a short offline list (PyYAML, Jinja2, lodash).
- OWASP Top 10:2025 is now the current edition; this project follows the 2021 edition required by the brief.
- Analysis runs inside the request, so it suits small repositories.
- Anyone using this computer can use the app; there is no login.
