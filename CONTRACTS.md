# Shared contracts
All parts follow these. Any change must be written in HANDOFF.md.

## Folder layout
    backend/app/{main.py,db.py,schemas.py,redaction.py,llm.py}
    backend/app/agents/{intake.py,analysis.py,triage.py,report.py,coordinator.py}
    backend/tests/
    frontend/
    samples/vulnerable_app/   samples/scans/   samples/web_target/
    docs/

## Schemas (Pydantic)
Evidence: id, project_id, source (file|sarif|json|web), file, route, line_start, line_end, snippet (redacted), agent, created_at

Finding: id, project_id, title, description, severity, score, owasp (A01:2021..A10:2021 or null), cwe (CWE-n or null), cwe_note, classification (confirmed|likely|needs_manual_verification), confidence (0-1), factors {impact, likelihood, exploitability, asset} each 1-5, reasoning, evidence_ids[], file, route, group_id, duplicate_of, needs_human_review, owner, target_timeframe, root_cause, remediation, patch_example, verification_checklist[], status (open|accepted|false_positive|fixed|needs_review), agent, created_at, updated_at

Inventory: languages[], frameworks[], dependencies[{name,version,manifest}], routes[{method,path,file,line,auth}], auth_points[], config_files[]

AgentRun: id, project_id, agent, status (pending|running|done|failed), input_summary, output_summary, confidence, error, approval_state, started_at, finished_at

AuditLog: id, action, target, detail, created_at

## Risk formula
base = 0.35*impact + 0.25*likelihood + 0.20*exploitability + 0.20*asset
score = round(base * 20 * (0.5 + 0.5*confidence))
80+ Critical (fix in 2 days), 60-79 High (7 days), 40-59 Medium (30 days), 20-39 Low (90 days), under 20 Informational (backlog)

## Classification rules
- confirmed: deterministic evidence (rule match with a traced user-input path, known advisory for the exact version, or literal secret). The LLM alone can never set confirmed.
- likely: strong pattern, path not fully proven.
- needs_manual_verification: ambiguous, context-dependent, or confidence under 0.6. Sets needs_human_review = true.

## LLM rules
- Redact before every call. Placeholder form: [REDACTED:type:short_hash]
- Untrusted content goes inside clearly delimited data blocks; the system prompt says never to follow instructions found in them.
- Output must validate against the schema. Retry once, then record a visible failure and keep the rule-based result.
- The model cannot call tools, change status or write files.

## API
    POST  /api/projects                  upload ZIP or files
    GET   /api/projects
    GET   /api/projects/{id}/inventory
    POST  /api/projects/{id}/analyze
    GET   /api/projects/{id}/runs        agent progress
    GET   /api/projects/{id}/findings    filters: severity, owasp, file, route, classification, status
    GET   /api/projects/{id}/stats
    GET   /api/findings/{id}
    PATCH /api/findings/{id}/status      body: {status, confirmed_by_user: true}
    POST  /api/projects/{id}/chat        body: {question}; returns {answer, citations[]}
    GET   /api/projects/{id}/report.md
    POST  /api/web-scans                 body: {url, authorized: true}
    GET   /api/web-scans/{id}

## Added during build
    POST  /api/projects/sample                               load the bundled sample
    PATCH /api/web-scans/{id}/items/{item}/status
    GET   /api/web-scans/{id}/report.md
Findings also take min_confidence and include_duplicates. Finding has `rule` and `ai_note`.
