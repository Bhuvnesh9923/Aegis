"""Runs the agents in order and records inputs, outputs, confidence, errors and approval state."""
from contextlib import contextmanager
from statistics import mean

from .. import db, llm
from ..redaction import redact
from ..schemas import AgentRun, Inventory, now
from . import analysis, intake, report, triage


@contextmanager
def agent_step(project_id: str, agent: str, input_summary: str):
    run = AgentRun(project_id=project_id, agent=agent, status="running", input_summary=input_summary)
    db.save("runs", run.id, run.model_dump(), project_id)
    try:
        yield run
        if run.status == "running":
            run.status = "done"
    except Exception as exc:
        run.status, run.error = "failed", redact(f"{type(exc).__name__}: {exc}")[:300]
        raise
    finally:
        run.finished_at = now()
        db.save("runs", run.id, run.model_dump(), project_id)


def ingest(project_id: str, name: str, uploads: list[tuple[str, bytes]]) -> Inventory:
    with agent_step(project_id, "intake_inventory", f"{len(uploads)} upload(s)") as run:
        files, warnings = intake.read_uploads(uploads)
        inventory = intake.build_inventory(files, warnings)
        db.save("files", project_id, files, project_id)
        db.save("projects", project_id, {"id": project_id, "name": redact(name)[:100], "created_at": now(),
                                         "inventory": inventory.model_dump(), "analyzed": False}, project_id)
        run.output_summary = f"{len(files)} files, {len(inventory.routes)} routes, {len(inventory.dependencies)} dependencies"
    return inventory


def update_approval(project_id: str) -> None:
    """Record whether a person has decided on every finding that was flagged for review."""
    pending = any(f["needs_human_review"] and not f["duplicate_of"] and f["status"] in ("open", "needs_review")
                  for f in db.find("findings", project_id))
    for run in db.find("runs", project_id):
        if run["approval_state"] != "not_required":
            run["approval_state"] = "awaiting_human_review" if pending else "reviewed"
            db.save("runs", run["id"], run, project_id)


def analyze(project_id: str) -> dict:
    project = db.get("projects", project_id)
    files = db.get("files", project_id)
    inventory = Inventory.model_validate(project["inventory"])
    previous = {(f["rule"], f["file"], f["line"], f["title"]): f for f in db.find("findings", project_id)}

    with agent_step(project_id, "security_analysis", f"{len(files)} redacted files") as run:
        result = analysis.analyze(project_id, files, inventory)
        run.output_summary = f"{len(result.findings)} candidate findings. " + " ".join(result.warnings)
        run.confidence = round(mean(f.confidence for f in result.findings), 2) if result.findings else None

    with agent_step(project_id, "risk_triage", f"{len(result.findings)} candidates") as run:
        findings = triage.triage(result.findings)
        flagged = sum(f.needs_human_review and not f.duplicate_of for f in findings)
        duplicates = sum(bool(f.duplicate_of) for f in findings)
        run.output_summary = f"{len(findings) - duplicates} distinct, {duplicates} duplicates, {flagged} need human review"
        run.approval_state = "awaiting_human_review" if flagged else "not_required"

    with agent_step(project_id, "report_remediation", f"{len(findings)} ranked findings") as run:
        report.add_remediation(findings)
        run.output_summary = "Remediation and verification plans added (mode: " + llm.mode() + ")"
        try:
            count = report.add_model_notes(findings, {e.id: e.snippet for e in result.evidence})
            run.output_summary += f", {count} AI notes"
        except llm.LLMError as exc:
            run.status, run.error = "failed", f"AI notes unavailable, rule-based results kept. {exc}"
        run.approval_state = "awaiting_human_review"

    for f in findings:  # keep human decisions when a project is analyzed again
        old = previous.get((f.rule, f.file, f.line, f.title))
        if old:
            f.status = old["status"]
    db.clear("findings", project_id)
    db.clear("evidence", project_id)
    for e in result.evidence:
        db.save("evidence", e.id, e.model_dump(), project_id)
    for f in findings:
        db.save("findings", f.id, f.model_dump(), project_id)
    project["analyzed"] = True
    db.save("projects", project_id, project, project_id)
    update_approval(project_id)
    db.audit("analyze", project_id, f"{len(findings)} findings, llm mode {llm.mode()}")
    return {"findings": len(findings) - duplicates, "duplicates": duplicates, "needs_review": flagged}
