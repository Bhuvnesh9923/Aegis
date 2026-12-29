# Demo video script (about 7 minutes)
| Time | Show | Say |
|---|---|---|
| 0:00 | Title screen, README | The problem: findings from many sources, no single workflow. Defensive and local only. |
| 0:45 | `samples/vulnerable_app/app.py` | A deliberately vulnerable toy API with fake secrets. |
| 1:30 | Load sample project | Intake masks secrets before storing; the four agents run. |
| 2:00 | Dashboard | Counts, severity, OWASP categories, priority queue, inventory. |
| 2:45 | SQL injection detail | Evidence from code and SARIF merged; score factors; fix and verification. |
| 3:45 | Filter "needs manual verification" | Constant-only SQL and the admin route: why they are not "confirmed". |
| 4:30 | Change a status | A person confirms; nothing in the code is modified. |
| 5:00 | Chat: critical, evidence, fix this week | Answers come from stored findings and cite files. |
| 5:45 | Agent trace | Inputs, outputs, confidence, approval state. |
| 6:15 | Website review on the local target | Authorization, passive checks, observed versus inferred. |
| 6:50 | Export report, run `test.bat` | Limitations and what I would improve next. |
