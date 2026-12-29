"""Grounded chat: answers come only from stored findings and evidence. Read-only."""
import re

from pydantic import BaseModel

from . import llm
from .agents.knowledge import OWASP_NAMES


class Answer(BaseModel):
    answer: str
    finding_ids: list[str]


TOPICS = {"sql": "sql_injection", "access control": "idor", "idor": "idor", "authori": "missing_auth",
          "xss": "xss", "cross-site": "xss", "secret": "hardcoded_secret", "cors": "cors", "cookie": "cookie",
          "depend": "vulnerable_dependency", "upload": "file_upload", "docker": "docker_root",
          "injection text": "prompt_injection", "prompt": "prompt_injection"}


def _line(f: dict) -> str:
    return f"- {f['title']} ({f['severity']}, {f['classification']}) in {f['file']}:{f['line']}"


def select(question: str, findings: list[dict]) -> list[dict]:
    q = question.lower()
    rules = {rule for word, rule in TOPICS.items() if word in q}
    if rules:
        hits = [f for f in findings if f["rule"] in rules or (f["rule"] == "idor" and "missing_auth" in rules)]
        if "access control" in q:
            hits = [f for f in findings if f["owasp"] == "A01:2021"]
        return hits
    named = [f for f in findings if f["file"].lower() in q or (f["route"] and f["route"].split()[-1].lower() in q)]
    if named:
        return named
    if "critical" in q:
        return [f for f in findings if f["severity"] == "Critical"]
    if "week" in q:
        return [f for f in findings if f["severity"] in ("Critical", "High")]
    if re.search(r"owasp|risk|finding|fix|chang|verif|priorit|evidence|summar", q):
        return findings[:8]
    return []


def rule_answer(question: str, hits: list[dict], evidence: dict[str, dict]) -> str:
    q = question.lower()
    if "owasp" in q:
        cats = sorted({f["owasp"] for f in hits if f["owasp"]})
        return "OWASP Top 10:2021 categories present:\n" + "\n".join(
            f"- {c} {OWASP_NAMES[c]}: {sum(f['owasp'] == c for f in hits)}" for c in cats)
    if re.search(r"evidence|show", q):
        return "\n\n".join(f"{f['title']}\n{evidence[f['evidence_ids'][0]]['snippet']}" for f in hits[:3])
    if re.search(r"verif|test|worked", q):
        return "\n\n".join(f"{f['title']}:\n" + "\n".join(f"- {c}" for c in f["verification_checklist"]) for f in hits[:4])
    if re.search(r"chang|how.*fix|remediat|patch", q):
        return "\n\n".join(f"{f['title']} ({f['file']}:{f['line']}):\n{f['remediation']}\n{f['patch_example']}" for f in hits[:4])
    if "why" in q:
        return "\n".join(f"{_line(f)}\n  Score {f['score']}. {f['reasoning']}" for f in hits)
    heading = "Fix this week (Critical and High):" if "week" in q else "Matching findings, highest risk first:"
    return heading + "\n" + "\n".join(_line(f) for f in hits)


def answer(question: str, findings: list[dict], evidence: dict[str, dict]) -> dict:
    active = [f for f in findings if not f["duplicate_of"] and f["status"] not in ("fixed", "false_positive")]
    hits = select(question, active)
    if "owasp" in question.lower():
        hits = active
    if not hits:
        return {"answer": "I could not find anything about that in the open findings of this project. "
                          "Try asking about critical findings, OWASP risks, evidence, fixes or verification.",
                "citations": [], "mode": "rules"}
    text, used, how = rule_answer(question, hits, evidence), hits, "rules"
    if llm.mode() == "gemini":
        data = {"question": question[:500], "findings": [
            {**{k: f[k] for k in ("id", "title", "severity", "score", "classification", "owasp", "file", "line",
                                  "reasoning", "remediation", "verification_checklist", "target_timeframe")},
             "evidence": evidence[f["evidence_ids"][0]]["snippet"]} for f in hits[:10]]}
        try:
            reply = llm.ask_json("Answer the question using only these findings. Put the IDs you relied on in "
                                 "finding_ids. If they do not answer it, say so.", data, Answer)
            cited = [f for f in hits if f["id"] in reply.finding_ids]
            if cited:
                text, used, how = reply.answer, cited, "gemini"
        except llm.LLMError as exc:
            text += f"\n\n(AI answer unavailable: {exc}. Showing the rule-based answer.)"
    return {"answer": text, "mode": how,
            "citations": [{"finding_id": f["id"], "title": f["title"], "file": f["file"], "line": f["line"]} for f in used]}
