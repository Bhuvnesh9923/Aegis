# Security design note

## Prompt-injection defenses
Repository and scanner text is data. It is sent inside `<untrusted_data>` tags with `<` escaped, under a system prompt that
forbids following it. The model has no tools and cannot write files or change findings' severity, classification or status.
Replies must pass a Pydantic schema (one retry, then a visible failure). Instruction-like text is also reported as a finding.
Residual risk: commentary or chat wording can still be influenced, so it is labelled as inference and cites evidence.

## Model data handling
Mock mode sends nothing. Gemini mode sends redacted finding titles, reasoning, evidence snippets and the chat question.
Whole files are not sent. Use synthetic data only: provider retention and training terms depend on the plan, so read the
current Gemini API terms before using real code.

A free-tier provider may use prompts to improve its products and have people review them.

## Public demo mode
A hosted copy must set `DEMO_MODE=1`, which disables uploads, scanning, status changes, API docs and model calls.
No API key should be configured on the host. There is no rate limiting.

## Data at rest
Uploads are not saved as files by the application. Redacted text is stored in `cybershield.db`. Delete that file to erase everything.
The web framework may briefly spool a large upload to a temporary file.

## Access control
The server listens on 127.0.0.1, checks the Host header and requires a custom header on changes. There is no login or role
separation; this is a single-user local tool.

## Audit logging
The `audit` table records uploads, analyses, status changes, exports, web scans and refused targets, with timestamps and
redacted details. It is not tamper-proof.
