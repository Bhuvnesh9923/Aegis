# System Redesign Plan (NOT IMPLEMENTED)

> **Status:** Proposal only — **NOT implemented**. None of the items below exist in the current codebase. Do not describe them as built features.

## Goals
Address current limitations in `docs/STATUS.md` and `README.md` without violating Aegis's local-first, human-in-the-loop safety model.

## Proposed UI Redesign (Not Implemented)
1. **Persistent app shell & navigation:** Show current project switcher, active `LLM_MODE` badge (`mock` / `gemini`), and DB/health indicator in the header.
2. **Findings workspace:** Add free-text search, sortable columns, duplicate/evidence count badges, side-by-side detail drawer, and quick keyboard navigation.
3. **Persisted verification checklist:** Store checkbox state per finding in SQLite (currently a non-saved scratchpad in `frontend/src/Findings.jsx`).
4. **Guided workflow empty states:** Step indicator (Upload → Analyze → Review → Export) on Projects and Dashboard tabs.
5. **Diff/patch preview:** Visual side-by-side illustration of vulnerable snippet vs. recommended secure pattern (read-only, never auto-applied).
6. **Status change UX:** Replace `window.confirm` with an accessible inline confirmation modal that also accepts an optional reviewer note saved to `audit`.
7. **Accessibility & theme polish:** Keyboard focus traps for modals, higher contrast for badges/muted text, and optional dark mode.

## Proposed Backend / Architecture Improvements (Not Implemented)
1. **Background job execution:** Move `coordinator.analyze()` off the request thread (task queue or FastAPI background worker) with polling/SSE progress updates for larger repos.
2. **Pluggable analyzer interface:** Split `analysis.py` into separate static, dependency, secret, and scanner-correlation modules behind a common interface.
3. **Real scanners & advisories:** Optional local Semgrep integration, broader secret patterns, and cached OSV/pip-audit/npm-audit lookups (with offline fallback).
4. **Cross-function data flow:** Improve taint tracking beyond single-function Python AST inspection and expand JS/TS rules.
5. **Export formats:** Add SARIF and PDF export alongside Markdown.
6. **Project management:** Support deleting/renaming projects and exporting/purging audit logs.
7. **Production hardening (for internal team use):** Authentication and RBAC, encrypted database storage, tamper-evident audit logs, evaluation harness measuring false-positive rate on real repositories, and documented LLM provider DPA/retention checks.
8. **OWASP edition toggle:** Support OWASP Top 10:2025 mappings alongside 2021.
