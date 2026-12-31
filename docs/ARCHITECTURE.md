# Architecture

Aegis runs as a single local FastAPI process on `127.0.0.1:8000` that serves both the REST API and the built React interface (`frontend/dist/`).

## Diagram

```mermaid
flowchart TD
  U["User (browser UI)"] -->|"ZIP / files / SARIF / JSON"| API["FastAPI (127.0.0.1:8000)<br/>Host check + X-Requested-With header"]
  API --> C["Coordinator (coordinator.py)"]
  C --> A1["1. intake_inventory (intake.py)<br/>in-memory unzip, redaction, AST/manifest/OpenAPI"]
  A1 --> A2["2. security_analysis (analysis.py)<br/>AST/text rules, offline advisories, scan correlation"]
  A2 --> A3["3. risk_triage (triage.py)<br/>score, severity, confidence cap, dedup, review flag"]
  A3 --> A4["4. report_remediation (report.py)<br/>curated fixes, Markdown export, optional AI notes"]
  A4 -.->|"redacted findings in untrusted_data tags"| LLM["llm.py: Gemini (google-genai) or mock"]
  LLM -.->|"schema-validated notes (no tools)"| A4
  C --> DB[("SQLite (cybershield.db)<br/>projects, files, evidence, findings, runs, audit, web_scans")]
  A4 --> H{{"Human approval<br/>confirmed_by_user: true"}}
  H --> DB
  DB --> OUT["Dashboard, Findings, Chat (chat.py), Agent trace, report.md"]
  U -->|"authorized: true (localhost only)"| W["webscan.py<br/>passive GET checks + 4 KB cap"]
  W --> DB
```

## Agents & Boundaries
Four modules are run sequentially by `backend/app/agents/coordinator.py` (merging static and dependency review from the brief's 6-agent outline into `security_analysis` because both emit the same records):

1. **`intake_inventory` (`backend/app/agents/intake.py`):** Reads uploads in memory (max 500 files, 500 KB/file, 5 MB total), rejects unsafe archive paths (absolute, `..`, drive letters), skips binaries and build/dependency folders, masks secrets via `redaction.py`, and builds `Inventory` from Python AST, `requirements*.txt`, `package.json`, and OpenAPI/Swagger files. Also provides `parse_scan()` for SARIF/JSON normalization.
2. **`security_analysis` (`backend/app/agents/analysis.py`):** Runs Python AST rules (`sql_injection`, `xss`, `cookie`, `file_upload`, `idor`, `missing_auth`), line-based checks (`hardcoded_secret` from `[REDACTED:` markers, `cors`, JS/TS/HTML raw HTML sinks, `prompt_injection`, `docker_root`), offline dependency advisories (`knowledge.py`: PyYAML, Jinja2, lodash), and scanner correlation (`correlate_scans`).
3. **`risk_triage` (`backend/app/agents/triage.py`):** Forces findings with `confidence < 0.6` to `needs_manual_verification` and sets `needs_human_review`. Computes `score = round((0.35*impact + 0.25*likelihood + 0.20*exploitability + 0.20*asset) * 20 * (0.5 + 0.5*confidence))`, maps severity bands (80+ Critical / 2 days, 60–79 High / 7 days, 40–59 Medium / 30 days, 20–39 Low / 90 days, 0–19 Informational / Backlog), assigns owner and `group_id`, and deduplicates within the same file, rule, and ±3 lines (matching title for generic `scanner` items).
4. **`report_remediation` (`backend/app/agents/report.py`):** Attaches curated `root_cause`, `remediation`, `patch_example`, and `verification_checklist` from `knowledge.py`. In `gemini` mode, makes one batched `llm.ask_json()` call for `ai_note` commentary (max 800 chars). On `LLMError`, marks the run `failed` and keeps rule-based results. Renders `build_markdown()`.

## Data Flow & Trust Boundaries
- Uploaded files are read in memory and redacted **before** being stored in SQLite (`files` table).
- Code is parsed with Python's `ast` module and text/regex checks — never executed.
- `llm.py` wraps payloads inside `<untrusted_data>` tags (escaping `<` to `\u003c`), passes no tools, retries once on failure, and validates JSON via Pydantic.
- `chat.py` queries only open, non-duplicate stored findings; in `gemini` mode it asks the model to answer from up to 10 matched findings and falls back to rule-based text on error or missing citations.
- `webscan.py` allows only `localhost`, `127.0.0.1`, and `::1` over `http`/`https` (no username or query string), disables redirects, waits `0.5s` per request, and reads headers plus at most 4 KB of body.

## Database (`backend/app/db.py`)
SQLite database at `CYBERSHIELD_DB` or `<repo>/cybershield.db`. Each table uses `(id TEXT PRIMARY KEY, project_id TEXT, data TEXT NOT NULL)` storing JSON:
- `projects` — project metadata and `Inventory`
- `files` — map of `{safe_path: redacted_text}`
- `evidence` — `Evidence` snippets (`file`, `sarif`, `json`)
- `findings` — `Finding` records (statuses survive re-analysis by `(rule, file, line, title)`)
- `runs` — `AgentRun` audit trail (`input_summary`, `output_summary`, `confidence`, `error`, `approval_state`, timestamps)
- `audit` — action log with redacted `detail` (`upload`, `analyze`, `status_change`, `export`, `web_scan`, `scan_refused`)
- `web_scans` — passive website review records with authorization acknowledgement and items

## API (`backend/app/main.py`)
Middleware: `TrustedHostMiddleware` (`127.0.0.1`, `localhost`, `testserver`), required `X-Requested-With: cybershield` header on non-GET/HEAD/OPTIONS requests, and response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, CSP).

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Returns `{ok, llm_mode}` |
| POST | `/api/projects` | Upload ZIP or files (5 MB total limit) |
| POST | `/api/projects/sample` | Zip and ingest `samples/vulnerable_app` + `samples/scans` |
| GET | `/api/projects` | List projects |
| GET | `/api/projects/{id}/inventory` | Get project `Inventory` |
| POST | `/api/projects/{id}/analyze` | Run analysis, triage, and report agents |
| GET | `/api/projects/{id}/runs` | List `AgentRun` records |
| GET | `/api/projects/{id}/findings` | Filter findings (`severity`, `owasp`, `file`, `route`, `classification`, `status`, `min_confidence`, `include_duplicates`) |
| GET | `/api/projects/{id}/stats` | Counts, severity/OWASP distributions, top-10 open queue |
| GET | `/api/findings/{id}` | Finding detail with linked `evidence[]` |
| PATCH | `/api/findings/{id}/status` | Update status (requires `confirmed_by_user: true`) |
| POST | `/api/projects/{id}/chat` | Grounded chat (`question` → `{answer, mode, citations}`) |
| GET | `/api/projects/{id}/report.md` | Download Markdown security report |
| POST | `/api/web-scans` | Run localhost passive scan (requires `authorized: true`) |
| GET | `/api/web-scans/{id}` | Get scan record |
| PATCH | `/api/web-scans/{id}/items/{item_id}/status` | Update item status (requires `confirmed_by_user: true`) |
| GET | `/api/web-scans/{id}/report.md` | Download Markdown website report |

## Approval Points
- **Finding and web-scan status changes:** Require `confirmed_by_user: true` in the API and a `window.confirm` prompt in the UI. Recorded in `audit`.
- **Website review launch:** Requires `authorized: true` in the API and a checked authorization box in the UI. Acknowledgement timestamp is stored with the scan record.
- **Ambiguous findings:** `needs_manual_verification` sets `needs_human_review = true`, and `risk_triage` / `report_remediation` mark `approval_state = "awaiting_human_review"`.
- **No automated patching:** Remediation snippets are illustrative only; the app never modifies reviewed files.
