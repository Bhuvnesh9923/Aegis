"""Agent 4: Report and Remediation."""
from collections import Counter

from pydantic import BaseModel

from .. import llm
from ..schemas import Finding, now
from .knowledge import OWASP_NAMES, RULES


class Note(BaseModel):
    finding_id: str
    note: str


class Notes(BaseModel):
    notes: list[Note]


def add_remediation(findings: list[Finding]) -> None:
    for f in findings:
        rule = RULES[f.rule]
        f.root_cause, f.remediation = rule.root_cause, rule.remediation
        f.patch_example, f.verification_checklist = rule.patch, list(rule.checks)


def add_model_notes(findings: list[Finding], snippets: dict[str, str]) -> int:
    """One batched call. The model adds commentary only; it cannot change severity or classification."""
    if llm.mode() == "mock":
        return 0
    primaries = {f.id: f for f in findings if not f.duplicate_of}
    data = [{"finding_id": f.id, "title": f.title, "rule_reasoning": f.reasoning,
             "evidence": snippets.get(f.evidence_ids[0], "")} for f in primaries.values()]
    reply = llm.ask_json("For each finding write at most 3 sentences for a developer: why it matters in this code "
                         "and what a person should check. State uncertainty.", data, Notes)
    added = 0
    for item in reply.notes:
        if item.finding_id in primaries:
            primaries[item.finding_id].ai_note = item.note[:800]
            added += 1
    return added


def _fence(text: str) -> str:
    return "~~~~\n" + text.replace("~~~~", "~ ~ ~ ~") + "\n~~~~"


def _cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ").replace("<", "&lt;")


def build_markdown(project: dict, findings: list[dict], evidence: dict[str, dict]) -> str:
    primaries = [f for f in findings if not f["duplicate_of"]]
    active = [f for f in primaries if f["status"] not in ("fixed", "false_positive")]
    by_severity = Counter(f["severity"] for f in active)
    out = [f"# Security review: {_cell(project['name'])}", f"Generated {now()}", "", "## Executive summary",
           f"{len(primaries)} distinct findings, {len(active)} still open. " +
           ", ".join(f"{k}: {by_severity[k]}" for k in ["Critical", "High", "Medium", "Low", "Informational"] if by_severity[k]),
           f"{sum(f['needs_human_review'] for f in active)} open findings need manual verification.", "",
           "## OWASP Top 10:2021 mapping", "| Category | Findings |", "|---|---|"]
    counts = Counter(f["owasp"] for f in primaries)
    out += [f"| {k} {OWASP_NAMES[k]} | {counts[k]} |" for k in sorted(k for k in counts if k)]
    if counts[None]:
        out.append(f"| Not mapped | {counts[None]} |")
    out += ["", "## Remediation queue", "| # | Severity | Score | Finding | Location | Owner | Fix within | Status |",
            "|---|---|---|---|---|---|---|---|"]
    out += [f"| {i} | {f['severity']} | {f['score']} | {_cell(f['title'])} | {_cell(f['file'])}:{f['line']} | "
            f"{f['owner']} | {f['target_timeframe']} | {f['status']} |" for i, f in enumerate(primaries, 1)]
    groups: dict[str, list[int]] = {}
    for i, f in enumerate(primaries, 1):
        groups.setdefault(f["group_id"], []).append(i)
    related = {k: v for k, v in groups.items() if len(v) > 1}
    if related:
        out += ["", "## Related findings (same weakness type)"]
        out += [f"- {key}: queue numbers {', '.join(map(str, numbers))}" for key, numbers in related.items()]
    out += ["", "## Findings"]
    for i, f in enumerate(primaries, 1):
        out += [f"### {i}. {_cell(f['title'])}",
                f"- Severity: {f['severity']} (score {f['score']}); factors {f['factors']}",
                f"- Classification: {f['classification']} (confidence {f['confidence']:.2f})",
                f"- OWASP: {f['owasp'] or 'not mapped'}; CWE: {f['cwe'] or f['cwe_note']}",
                f"- Location: {_cell(f['file'])}:{f['line']} {f['route'] or ''}",
                f"- Why it was raised: {_cell(f['reasoning'])}", "", "Evidence:"]
        for eid in f["evidence_ids"]:
            e = evidence[eid]
            out += [f"*{e['source']} evidence, agent {e['agent']}, {e['created_at']}*", _fence(e["snippet"])]
        out += [f"**Root cause:** {f['root_cause']}", f"**Fix:** {f['remediation']}"]
        if f["patch_example"]:
            out.append(_fence(f["patch_example"]))
        if f["ai_note"]:
            out.append(f"**AI commentary (inference, not evidence):** {_cell(f['ai_note'])}")
        out += ["**Verify:**"] + [f"- [ ] {c}" for c in f["verification_checklist"]] + [""]
    out += ["## Limitations",
            "- Static rules cover a small set of patterns, mainly Python/FastAPI. Absence of findings does not mean secure.",
            "- Dependency checks use a small offline advisory list, not a live vulnerability database.",
            "- No exploit was executed. A person must review every finding before changing code.",
            "- No change was applied to the reviewed project."]
    return "\n".join(out) + "\n"
