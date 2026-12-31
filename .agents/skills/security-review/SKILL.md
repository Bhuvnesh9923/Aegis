---
name: security-review
description: >-
  Review changes to Aegis against its own safety boundaries: redaction,
  prompt-injection defense, upload safety, localhost-only web scanning, CSRF/host
  checks, safe rendering, and human approval gates. Use before finalizing
  security-sensitive edits or reviewing a PR/diff.
---

# Security Review Checklist (Aegis)

Check every item relevant to the change without opening `.env` or executing sample/uploaded code:

1. **Secrets & Redaction (`backend/app/redaction.py`, `db.py`, `llm.py`)**
   - Are `.env` and API keys excluded from git, logs, and responses?
   - Is uploaded/audited text redacted before SQLite storage, Markdown export, and LLM calls?
2. **Upload & Parsing Safety (`backend/app/agents/intake.py`, `main.py`)**
   - Are ZIP paths validated against absolute paths, `..`, and drive letters?
   - Are file-count/size limits (`500` files, `500_000` bytes/file, `5_000_000` bytes total) and binary checks preserved?
   - Is uploaded code parsed only (never imported or executed)?
3. **LLM & Prompt-Injection Defense (`backend/app/llm.py`, `report.py`, `chat.py`)**
   - Is untrusted data wrapped with `llm.wrap_untrusted()` (`<untrusted_data>` with `<` escaped)?
   - Does the model remain tool-less, unable to set `confirmed`, change severity, or modify status?
   - Are responses schema-validated with visible fallback on `LLMError`?
4. **API & Local Protection (`backend/app/main.py`)**
   - Are `TrustedHostMiddleware`, `X-Requested-With: cybershield` on mutating routes, and security response headers intact?
   - Do status-change endpoints still require `confirmed_by_user: true` and write to `audit`?
5. **Website Review (`backend/app/webscan.py`)**
   - Is `ALLOWED_HOSTS` still `{"localhost", "127.0.0.1", "::1"}` with `follow_redirects=False`, rate limiting, and `authorized: true` enforced?
6. **Frontend XSS & Demo Targets (`frontend/src/`, `samples/`)**
   - Confirm no `dangerouslySetInnerHTML`, `innerHTML`, or raw HTML injection was introduced.
   - Confirm `samples/vulnerable_app/` and `samples/web_target/server.py` were not accidentally "fixed".
7. **Verification**
   - Run `.\test.bat` and verify `git status` shows no `.env` or unintended files.
