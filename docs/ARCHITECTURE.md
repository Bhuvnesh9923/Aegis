# Architecture

```mermaid
flowchart TD
  U[User: browser UI] -->|upload ZIP, SARIF, JSON| API[FastAPI on 127.0.0.1]
  API --> C[Coordinator]
  C --> A1[1 Intake and Inventory<br/>safe unzip, redaction, parsing]
  A1 --> A2[2 Security Analysis<br/>code rules, dependency list, scanner correlation]
  A2 --> A3[3 Risk Triage<br/>score, dedup, confidence, review flag]
  A3 --> A4[4 Report and Remediation]
  A4 -.redacted findings only.-> LLM[Gemini API or offline mock]
  LLM -.validated commentary.-> A4
  C --> DB[(SQLite: redacted files, evidence, findings, agent runs, audit log)]
  A4 --> H{{Human approval: confirm each status change}}
  H --> DB
  DB --> OUT[Dashboard, finding detail, chat, Markdown report]
  U -->|authorization checkbox| W[Passive website review<br/>localhost only]
  W --> DB
```

Website review records two steps of its own: passive observation and optional AI explanation.

Each agent run stores input and output summaries, confidence, error, approval state and timestamps.
If the model fails, the run is marked failed and the rule-based results are kept.
