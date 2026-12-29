# CyberShield Copilot: Specification
Source: SNGC AI Labs internship assignment PDF. If this file and the PDF disagree, the PDF wins.
Deadline: Sunday 3 January 2027, 10:00 IST. Target submission: Saturday night.

## 0. Fixed decisions
- Windows 11. Python + FastAPI + SQLite. React (Vite) + Tailwind. Pydantic schemas.
- Orchestration: small custom state machine in Python (no agent framework).
- LLM: Gemini API (`google-genai` package). Key in `GEMINI_API_KEY`, model in `GEMINI_MODEL`, both in `.env` (git-ignored). Never hardcode either.
- `LLM_MODE=mock` must run the whole demo without any API call.
- Local run required. Docker Compose preferred, done in Part 4.

## 1. Product
A defensive copilot that reviews a supplied software project, API spec, dependency manifest and scan output. It finds likely application security risks, maps them to OWASP and CWE, prioritizes them, shows evidence and proposes remediation and verification. It turns evidence into an engineering backlog.

Questions the user must be able to ask:
1. Which OWASP Top 10 risks are present?
2. Which findings are critical and why?
3. Show the evidence for this SQL injection or broken access control finding.
4. What code or configuration should be changed?
5. How can I verify that the fix worked?
6. Which findings should the team fix this week?

## 2. Safety boundary (mandatory)
- Test only the supplied local sample app, synthetic repository or an explicitly authorized local target.
- Never scan, probe, exploit or enumerate public sites, third-party systems, cloud accounts or networks.
- No credential theft, malware, persistence, evasion, denial of service, phishing or destructive exploit automation.
- Synthetic secrets and non-sensitive data only.
- State uncertainty. Require human review before any remediation is applied. Never modify the reviewed repository without explicit user confirmation.
- Never execute uploaded code. Treat all repository and scanner content as untrusted data.

## 3. Functional requirements
### 3.1 Intake (PDF 4.1)
- [R1] Upload ZIP/repository snapshot, source files, package manifests, Dockerfile, env template, OpenAPI spec.
- [R2] Accept scanner findings in JSON or SARIF.
- [R3] Inventory: languages, frameworks, dependencies, API routes, authentication points, configuration files.
- [R4] Mask or hash secrets and sensitive values before any external model call.
- Upload safety: size and file-count limits, block path traversal (zip slip), skip binaries.

### 3.2 Mapping (PDF 4.2)
- [R5] OWASP Top 10:2021 category where applicable (note in README that 2025 is now current).
- [R6] CWE reference, or state that no confident mapping exists.
- [R7] Classification: confirmed, likely, needs_manual_verification.
- [R8] Show reasoning and evidence snippets.

### 3.3 Prioritization (PDF 4.3)
- [R9] Severity: Critical, High, Medium, Low, Informational.
- [R10] Transparent model using impact, likelihood, exploitability, affected asset, confidence (formula in CONTRACTS.md).
- [R11] Detect duplicates and group related findings.
- [R12] Prioritized remediation queue with suggested owner and target timeframe.

### 3.4 Remediation (PDF 4.4)
- [R13] Root cause in developer-friendly language.
- [R14] Secure pattern plus small illustrative patch or pseudocode where safe.
- [R15] Verification tests: authorization, input validation, dependency, secure configuration.
- [R16] No automatic repository changes.

### 3.5 Dashboard and chat (PDF 4.5)
- [R17] Dashboard: total findings, severity distribution, OWASP distribution, open vs resolved, remediation priority.
- [R18] Finding page: title, severity, OWASP, CWE, evidence, file/route, confidence, remediation, verification checklist, status.
- [R19] Chat answering from indexed project evidence and the finding database, with citations.
- [R20] Filters: severity, OWASP, file, route, confidence, status.
- [R21] Export concise report as Markdown (PDF optional).

### 3.6 Website review (PDF 4.6, recommended, cut first if late)
- [R22] User confirms ownership or written authorization; store the acknowledgement with the scan record.
- [R23] Allowlist/localhost only. Do not follow redirects outside the allowlist.
- [R24] Passive, rate-limited checks: security headers, cookie flags, HTTP to HTTPS redirect, TLS certificate metadata, robots.txt exposure, technology hints, basic endpoint responses.
- [R25] No credential attacks, brute force, DoS, destructive payloads, evasion, private crawling or exploit chaining.
- [R26] Separate observed evidence from AI inference. Each item: URL, response evidence, timestamp, severity, confidence, manual verification step.
- [R27] Report: executive summary, technical findings, OWASP mapping, priorities, limitations. Download it; mark items accepted, false_positive, fixed, needs_review.
- [R28] Demo at least 3 controls: missing security header, insecure cookie attribute, HTTP to HTTPS redirect issue.

## 4. Agents (PDF 5)
Four required modules, run by one coordinator that records inputs, outputs, confidence, errors and human approval state:
1. Intake and Inventory: parse files, build inventory and normalized evidence.
2. Security Analysis: OWASP threat analysis plus static and dependency review (correlate rules and SARIF/JSON).
3. Risk Triage: deduplicate, score, assess confidence, prioritize, flag for human review.
4. Report and Remediation: root cause, fix, verification plan, exportable report with limitations.
The PDF lists six agents; combining to four is allowed. Explain the trade-off in the architecture document.

## 5. Demo data (PDF 6)
At least 6 cases are required; we build 9:
1. Broken access control (IDOR) in an API route
2. SQL built by string concatenation from user input
3. XSS from rendered user input
4. Hardcoded synthetic secret
5. Insecure CORS, cookie and security headers
6. Vulnerable dependency (for example PyYAML 5.3.1; verify the advisory before citing it)
7. Unsafe file upload / weak input validation
8. AMBIGUOUS: SQL string built only from a fixed internal constant
9. AMBIGUOUS: route with no visible auth check but possibly covered by middleware
Also add one file containing a prompt-injection comment, to test the defense.

## 6. Non-functional (PDF 7)
- No raw secrets in prompts, logs, reports or telemetry.
- Every finding links to evidence, file/route, agent and timestamp.
- Structured outputs validate against schemas; failures are visible and recoverable.
- Show why a finding was raised.
- Local or synthetic data; document model and data-retention assumptions (check current Gemini API terms).
- Clean UI, clear status labels, useful empty and error states.
- Progress updates for long workflows.

## 7. Deliverables (PDF 9)
1. Repository with clean commit history
2. README: architecture, setup, threat model, safety boundaries, known limitations
3. Working local app with sample data and repeatable demo
4. Architecture diagram: agents, tools, data flow, approval points, storage
5. Synthetic sample repository/dataset
6. At least 5 automated tests: parsing, schema validation, risk scoring, redaction, one agent workflow
7. Demo video, 5 to 10 minutes: intake, analysis, finding review, chat, prioritization, export
8. One-page security design note: prompt-injection defenses, model data handling, access control, audit logging

## 8. Cheap bonuses (only after all above works)
Human approval before status change; prompt-injection detection; chat citations; agent trace view; SARIF export.

## 9. Evaluation weights (PDF 11)
Full-stack 20, Security understanding 20, Product/usability 15, Multi-agent 15, LLM reliability 10, Testing 10, Code/docs 10.

## 10. Questions to answer in README (PDF 13)
- Which agent boundaries did you choose and why?
- How do you stop repository content from controlling the agent or overriding system instructions?
- How are secrets redacted before model calls and logs?
- How do you avoid presenting a speculative finding as confirmed?
- What would you change before using this internally?
State clearly what is implemented, simulated and out of scope.
