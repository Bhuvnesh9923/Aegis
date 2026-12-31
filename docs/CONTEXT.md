# Project Context

## Assignment & Deadline
- **Project:** Aegis, built for the SNGC AI Labs *CyberShield Copilot* internship assignment (`SNGC_AI_Labs_CyberShield_Copilot_Internship_Assignment.pdf`).
- **Hard deadline:** Sunday 3 January 2027, 10:00 IST. Target submission: Saturday night (2 January 2027) per `SPEC.md`.

## Problem
Engineering and security teams receive findings from scattered sources (source code, dependency manifests, OpenAPI specs, Dockerfiles, SARIF/JSON scanners, HTTP headers). Reviewing them manually makes it hard to deduplicate, separate confirmed issues from false positives, prioritize fixes, and verify remediation.

## Users
Single local reviewer (developer, AppSec engineer, or evaluator) running Aegis on their own machine against synthetic or authorized local projects. There is no multi-user login or role system.

## Scope
- **In scope (implemented):** ZIP/file intake with secret redaction; inventory; deterministic static rules, offline dependency checks, and SARIF/JSON correlation; risk scoring and deduplication; remediation templates and optional Gemini notes; React dashboard, filters, finding detail with human-confirmed status changes, read-only grounded chat with citations, agent trace, Markdown export; localhost-only passive website review.
- **Simulated:** `samples/scans/` contains synthetic scanner outputs; `LLM_MODE=mock` uses offline templates and rule-based chat rather than a live model.
- **Out of scope:** PDF export, SARIF export, authentication/roles, automatic code patching, live vulnerability databases, and scanning remote/public hosts.

## Key Decisions and Why
1. **Python + FastAPI + SQLite + React (Vite) + Tailwind v4:** Minimal local setup; FastAPI serves the pre-built `frontend/dist/` bundle so Windows users only need Python to run the app. SQLite stores JSON documents in one file (`cybershield.db`) with no external DB service.
2. **Custom Python coordinator instead of an agent framework:** `backend/app/agents/coordinator.py` runs 4 deterministic steps in sequence and records `AgentRun` rows in SQLite. Fewer dependencies, predictable control flow, and easier failure handling.
3. **4 agents instead of 6:** The assignment brief lists 6 agents; static and dependency review are merged into `security_analysis` because both emit the same `Evidence` and `Finding` schemas. Trade-off: simpler handoffs, but `analysis.py` handles more responsibilities.
4. **Rules first, LLM second (read-only commentary):** `knowledge.py` + AST/regex rules determine findings, OWASP/CWE mapping, classification, confidence, and scores. The LLM (`google-genai`) cannot call tools, change status, or mark findings `confirmed`, and falls back visibly on failure.
5. **Mandatory `LLM_MODE=mock` default:** Lets the full workflow, UI, and tests run offline without API keys or external data exposure.
6. **Redact before storage and model calls:** `redaction.py` masks matching secrets as `[REDACTED:type:short_hash]` at intake, before audit logging, and before every model prompt.
7. **OWASP Top 10:2021:** Followed because the assignment brief specifies 2021; `README.md` notes OWASP Top 10:2025 is now current.
8. **Human confirmation for status changes:** `PATCH` status routes reject requests unless `confirmed_by_user: true`, and the UI uses a confirmation dialog. No reviewed code is ever edited.
9. **Localhost-only passive web review:** `webscan.py` restricts scans to `localhost`, `127.0.0.1`, and `::1`, disables redirects, rate-limits GET requests (0.5 s), reads at most 4 KB of body, and requires an authorization checkbox.
