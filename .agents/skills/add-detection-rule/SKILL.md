---
name: add-detection-rule
description: >-
  Add a new static, text, or dependency detection rule to Aegis's security
  analysis pipeline, including knowledge metadata, chat topic mapping, and tests.
  Use when asked to detect a new vulnerability pattern or scanner CWE.
---

# Add a Detection Rule

## Files to Update
1. **`backend/app/agents/knowledge.py`**
   - Add an entry to `RULES` with `Rule(title, owasp, cwe, factors, owner, root_cause, remediation, patch, checks)`.
   - `owasp` must match `^A(0[1-9]|10):2021$` or be `None`. `cwe` must match `^CWE-\d+$` or be `None`. `factors` is `(impact, likelihood, exploitability, asset)`, each `1..5`.
   - If scanner reports (SARIF/JSON) should map to this rule, add its CWE to `CWE_TO_RULE`.
   - For package advisories, append `(lowercase_pkg, first_fixed_version, advisory_text)` to `ADVISORIES`.
2. **`backend/app/agents/analysis.py`**
   - Add detection logic in `analyze_python()` (AST check — never execute code), `analyze_text()` (line/regex check), or `analyze_dependencies()`.
   - Emit via `out.add(rule_key, path, line, classification, confidence, reasoning, ...)`.
   - Use `"confirmed"` only for deterministic evidence (proven user-input path, exact vulnerable version, literal redacted secret). Use `"needs_manual_verification"` (and `confidence < 0.6`) when ambiguous.
3. **`backend/app/chat.py`** (optional)
   - Add keyword mappings in `TOPICS` so grounded chat finds the new rule.
4. **`backend/tests/`**
   - Add tests verifying both a true positive and an ambiguous/negative case (do not fix `samples/vulnerable_app/`).

## Verify
1. Run `.\test.bat` and confirm all tests pass.
2. Check that new findings conform to `Finding` in `backend/app/schemas.py` and keep `CONTRACTS.md` / `HANDOFF.md` updated if any schema field changes.
