# Task list
Rules for the coding agent: read SPEC.md, CONTRACTS.md and HANDOFF.md first. Do one task at a time, run its test, tick the box only if it passes, commit, then stop and report. Never commit .env.

## Part 1: Foundation and intake (Tue 29 Dec)
- [x] 1.1 git init, folder layout, .gitignore, .env.example. Test: `git status` shows no .env
- [x] 1.2 Python venv, FastAPI health route, SQLite tables, schemas. Test: server starts, /health returns 200
- [x] 1.3 samples/vulnerable_app with the 9 cases and the injection file (SPEC 5)
- [x] 1.4 samples/scans: one SARIF and one JSON findings file
- [x] 1.5 redaction.py. Test: synthetic secrets never appear in output
- [x] 1.6 Intake agent: safe ZIP extraction, inventory, SARIF/JSON parsing. Test: parsing and zip-slip tests
- [x] 1.7 Upload and inventory API. Test: sample ZIP returns routes and dependencies

## Part 2: Agents (Wed 30 Dec)
- [ ] 2.1 llm.py: Gemini plus mock mode (mock tested; try a real key)
- [x] 2.2 Analysis agent: rules first, LLM for explanation and ambiguous cases, OWASP and CWE
- [x] 2.3 Triage agent: formula, classification, dedup, grouping, owner, timeframe. Test: scoring
- [x] 2.4 Report/Remediation agent: root cause, fix, checklist, Markdown report
- [x] 2.5 Coordinator: AgentRun records, failure handling. Test: full workflow in mock mode, schema validation
- [x] 2.6 Run on the sample: all 9 cases appear, cases 8 and 9 need human review

## Part 3: API and interface (Thu 31 Dec)
- [x] 3.1 All remaining API routes in CONTRACTS.md
- [x] 3.2 React + Tailwind setup, upload page with progress
- [x] 3.3 Dashboard
- [x] 3.4 Findings list with 6 filters
- [x] 3.5 Finding detail with status change and confirmation dialog
- [x] 3.6 Chat with citations (must answer the 6 questions in SPEC 1)
- [x] 3.7 Report download, empty and error states

## Part 4: Finish (Fri 1 Jan)
- [x] 4.1 Local web target and passive website review (skip if behind)
- [ ] 4.2 Docker Compose (files written; run once on a machine with Docker)
- [x] 4.3 Full test run, secret-leak check across database, logs, report
- [x] 4.4 README, architecture diagram, security design note
- [x] 4.5 Demo script

## Sat 2 Jan
- [ ] Fresh clone test, record video, submit by night (hard deadline Sun 10:00)
