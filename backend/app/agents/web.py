"""Website review workflow: passive observation, then optional AI explanation. Both steps are recorded."""
from statistics import mean

from .. import llm, webscan
from .coordinator import agent_step
from .report import Notes


def review(scan_id: str, url: str) -> tuple[list[dict], list[str]]:
    with agent_step(scan_id, "web_observation", "1 authorized local URL") as run:
        items = webscan.run_scan(url)
        run.output_summary = f"{len(items)} passive observations"
        run.confidence = round(mean(i["confidence"] for i in items), 2) if items else None
        run.approval_state = "awaiting_human_review" if items else "not_required"

    errors = []
    with agent_step(scan_id, "web_explanation", f"{len(items)} redacted observations") as run:
        if llm.mode() == "mock" or not items:
            run.output_summary = "Template explanations (offline mode)"
        else:
            data = [{"finding_id": i["id"], "title": i["title"], "observed": i["observed"]} for i in items]
            try:
                reply = llm.ask_json("For each website observation explain in at most 2 sentences what it may mean. "
                                     "These are passive observations, so state uncertainty.", data, Notes)
                by_id = {i["id"]: i for i in items}
                for note in reply.notes:
                    if note.finding_id in by_id:
                        by_id[note.finding_id]["ai_note"] = note.note[:600]
                run.output_summary = f"{sum('ai_note' in i for i in items)} AI notes"
            except llm.LLMError as exc:
                run.status, run.error = "failed", f"AI notes unavailable, observations kept. {exc}"
                errors.append(run.error)
    return items, errors
