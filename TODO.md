# Task list
Rules for the coding agent: read SPEC.md, CONTRACTS.md and HANDOFF.md first. Do one task at a time, run its test, tick the box only if it passes, commit, then stop and report. Never commit .env.

## Part 1: Foundation and intake (Tue 29 Dec)
- [ ] 1.1 git init, folder layout, .gitignore, .env.example. Test: `git status` shows no .env
- [ ] 1.2 Python venv, FastAPI health route, SQLite tables, schemas. Test: server starts, /health returns 200
- [ ] 1.3 samples/vulnerable_app with the 9 cases and the injection file (SPEC 5)
- [ ] 1.4 samples/scans: one SARIF and one JSON findings file
- [ ] 1.5 redaction.py. Test: synthetic secrets never appear in output
- [ ] 1.6 Intake agent: safe ZIP extraction, inventory, SARIF/JSON parsing. Test: parsing and zip-slip tests
- [ ] 1.7 Upload and inventory API. Test: sample ZIP returns routes and dependencies

## Part 2: Agents (Wed 30 Dec)
- [ ] 2.1 llm.py: Gemini plus mock mode
- [ ] 2.2 Analysis agent: rules first, LLM for explanation and ambiguous cases, OWASP and CWE
- [ ] 2.3 Triage agent: formula, classification, dedup, grouping, owner, timeframe. Test: scoring
- [ ] 2.4 Report/Remediation agent: root cause, fix, checklist, Markdown report
- [ ] 2.5 Coordinator: AgentRun records, failure handling. Test: full workflow in mock mode, schema validation
- [ ] 2.6 Run on the sample: all 9 cases appear, cases 8 and 9 need human review

## Part 3: API and interface (Thu 31 Dec)
- [ ] 3.1 All remaining API routes in CONTRACTS.md
- [ ] 3.2 React + Tailwind setup, upload page with progress
- [ ] 3.3 Dashboard
- [ ] 3.4 Findings list with 6 filters
- [ ] 3.5 Finding detail with status change and confirmation dialog
- [ ] 3.6 Chat with citations (must answer the 6 questions in SPEC 1)
- [ ] 3.7 Report download, empty and error states

## Part 4: Finish (Fri 1 Jan)
- [ ] 4.1 Local web target and passive website review (skip if behind)
- [ ] 4.2 Docker Compose
- [ ] 4.3 Full test run, secret-leak check across database, logs, report
- [ ] 4.4 README, architecture diagram, security design note
- [ ] 4.5 Demo script

## Sat 2 Jan
- [ ] Fresh clone test, record video, submit by night (hard deadline Sun 10:00)
