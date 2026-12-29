"""Agent 3: Risk Triage. Transparent scoring, deduplication, grouping and review flags."""
from ..schemas import Factors, Finding
from .knowledge import RULES

SEVERITY_BANDS = [(80, "Critical", "2 days"), (60, "High", "7 days"), (40, "Medium", "30 days"),
                  (20, "Low", "90 days"), (0, "Informational", "Backlog")]


def risk_score(factors: Factors, confidence: float) -> int:
    base = (0.35 * factors.impact + 0.25 * factors.likelihood
            + 0.20 * factors.exploitability + 0.20 * factors.asset)
    return round(base * 20 * (0.5 + 0.5 * confidence))


def severity_for(score: int) -> tuple[str, str]:
    return next((name, days) for floor, name, days in SEVERITY_BANDS if score >= floor)


def triage(findings: list[Finding]) -> list[Finding]:
    primaries: list[Finding] = []
    for f in findings:
        if f.confidence < 0.6:
            f.classification = "needs_manual_verification"
        f.needs_human_review = f.classification == "needs_manual_verification"
        f.score = risk_score(f.factors, f.confidence)
        f.severity, f.target_timeframe = severity_for(f.score)
        f.owner = RULES[f.rule].owner
        f.group_id = f"{f.owasp or 'unmapped'}/{f.cwe or f.rule}"
        original = next((p for p in primaries if p.file == f.file and p.rule == f.rule
                         and abs(p.line - f.line) <= 3 and (f.rule != "scanner" or p.title == f.title)), None)
        if original:
            f.duplicate_of = original.id
            original.evidence_ids += f.evidence_ids
        else:
            primaries.append(f)
    return sorted(findings, key=lambda f: (-f.score, -f.confidence, f.file, f.line))
