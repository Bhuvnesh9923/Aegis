"""HTTP API. Binds to localhost; also serves the built web interface."""
import io
import os
import zipfile
from collections import Counter

from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import chat, db, llm, webscan
from .agents import coordinator, report, web
from .agents.intake import MAX_TOTAL_BYTES, IntakeError
from .config import ROOT, demo_mode
from .schemas import Status, new_id, now

app = FastAPI(title="Aegis", **({"docs_url": None, "redoc_url": None, "openapi_url": None} if demo_mode() else {}))
EXTRA_HOSTS = [h.strip() for h in os.environ.get("ALLOWED_HOSTS", "").split(",") if h.strip()]
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "testserver", *EXTRA_HOSTS])


def _local_only() -> None:
    if demo_mode():
        raise HTTPException(403, "Disabled in the public demo. Run the project locally to use this feature.")


@app.middleware("http")
async def protect(request: Request, call_next):
    # Other websites cannot add this header cross-origin, which blocks forged requests.
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("x-requested-with") != "cybershield":
        return JSONResponse({"detail": "Missing X-Requested-With header"}, status_code=403)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if not request.url.path.startswith(("/docs", "/openapi")):
        response.headers["Content-Security-Policy"] = "default-src 'self'; style-src 'self' 'unsafe-inline'"
    return response


class StatusChange(BaseModel):
    status: Status
    confirmed_by_user: bool = False


class Question(BaseModel):
    question: str = Field(min_length=2, max_length=500)


class ScanRequest(BaseModel):
    url: str = Field(max_length=300)
    authorized: bool = False


def _require(table: str, record_id: str) -> dict:
    record = db.get(table, record_id)
    if not record:
        raise HTTPException(404, "Not found")
    return record


def _evidence(project_id: str) -> dict[str, dict]:
    return {e["id"]: e for e in db.find("evidence", project_id)}


def _create(name: str, uploads: list[tuple[str, bytes]]) -> dict:
    project_id = new_id("p")
    try:
        inventory = coordinator.ingest(project_id, name, uploads)
    except IntakeError as exc:
        raise HTTPException(400, str(exc)) from exc
    db.audit("upload", project_id, f"{len(uploads)} file(s)")
    return {"id": project_id, "inventory": inventory.model_dump()}


@app.get("/health")
def health():
    return {"ok": True, "llm_mode": llm.mode(), "demo": demo_mode()}


@app.post("/api/projects")
def create_project(files: list[UploadFile]):
    _local_only()
    uploads, total = [], 0
    for item in files:
        content = item.file.read(MAX_TOTAL_BYTES + 1)
        total += len(content)
        if total > MAX_TOTAL_BYTES:
            raise HTTPException(413, "Upload is larger than 5 MB")
        uploads.append((item.filename or "file.txt", content))
    return _create(uploads[0][0], uploads)


@app.post("/api/projects/sample")
def create_sample_project():
    if demo_mode():  # all visitors share one sample, so the database cannot be filled up
        existing = db.find("projects")
        if existing:
            return {"id": existing[0]["id"], "inventory": existing[0]["inventory"]}
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for folder in ("vulnerable_app", "scans"):
            base = ROOT / "samples" / folder
            for path in sorted(base.rglob("*")):
                if path.is_file() and "__pycache__" not in path.parts:
                    archive.write(path, path.relative_to(base).as_posix())
    return _create("Sample toy shop", [("sample.zip", buffer.getvalue())])


@app.get("/api/projects")
def list_projects():
    return [{k: p[k] for k in ("id", "name", "created_at", "analyzed")} for p in db.find("projects")]


@app.get("/api/projects/{project_id}/inventory")
def inventory(project_id: str):
    return _require("projects", project_id)["inventory"]


@app.post("/api/projects/{project_id}/analyze")
def analyze(project_id: str):
    if _require("projects", project_id)["analyzed"] and demo_mode():
        return {"findings": len(findings(project_id))}
    return coordinator.analyze(project_id)


@app.get("/api/projects/{project_id}/runs")
def runs(project_id: str):
    return db.find("runs", project_id)


@app.get("/api/projects/{project_id}/findings")
def findings(project_id: str, severity: str = "", owasp: str = "", file: str = "", route: str = "",
             classification: str = "", status: str = "", min_confidence: float = 0, include_duplicates: bool = False):
    _require("projects", project_id)
    exact = {"severity": severity, "owasp": owasp, "file": file, "route": route,
             "classification": classification, "status": status}
    rows = [f for f in db.find("findings", project_id)
            if all(not value or f[key] == value for key, value in exact.items())
            and f["confidence"] >= min_confidence and (include_duplicates or not f["duplicate_of"])]
    return sorted(rows, key=lambda f: (-f["score"], f["file"], f["line"]))


@app.get("/api/projects/{project_id}/stats")
def stats(project_id: str):
    rows = findings(project_id)
    open_rows = [f for f in rows if f["status"] not in ("fixed", "false_positive")]
    return {"total": len(rows), "open": len(open_rows), "resolved": len(rows) - len(open_rows),
            "needs_review": sum(f["needs_human_review"] for f in open_rows),
            "severity": Counter(f["severity"] for f in rows),
            "owasp": Counter(f["owasp"] or "Not mapped" for f in rows),
            "queue": [{k: f[k] for k in ("id", "title", "severity", "score", "owner", "target_timeframe")}
                      for f in open_rows[:10]]}


@app.get("/api/findings/{finding_id}")
def finding_detail(finding_id: str):
    finding = _require("findings", finding_id)
    evidence = _evidence(finding["project_id"])
    related = [{k: f[k] for k in ("id", "title", "file", "line", "severity")}
               for f in db.find("findings", finding["project_id"])
               if f["group_id"] == finding["group_id"] and f["id"] != finding_id and not f["duplicate_of"]]
    return {**finding, "evidence": [evidence[i] for i in finding["evidence_ids"]], "related": related}


@app.patch("/api/findings/{finding_id}/status")
def change_status(finding_id: str, change: StatusChange):
    _local_only()
    finding = _require("findings", finding_id)
    if not change.confirmed_by_user:
        raise HTTPException(400, "A person must confirm status changes")
    old = finding["status"]
    finding["status"], finding["updated_at"] = change.status, now()
    db.save("findings", finding_id, finding, finding["project_id"])
    db.audit("status_change", finding_id, f"{old} -> {change.status}")
    coordinator.update_approval(finding["project_id"])
    return finding


@app.post("/api/projects/{project_id}/chat")
def ask(project_id: str, body: Question):
    _require("projects", project_id)
    rows = findings(project_id)
    if not rows:
        raise HTTPException(409, "Run the analysis first")
    return chat.answer(body.question, rows, _evidence(project_id))


@app.get("/api/projects/{project_id}/report.md", response_class=PlainTextResponse)
def export_report(project_id: str):
    project = _require("projects", project_id)
    text = report.build_markdown(project, findings(project_id), _evidence(project_id))
    db.audit("export", project_id, "markdown report")
    return PlainTextResponse(text, headers={"Content-Disposition": 'attachment; filename="security-report.md"'})


@app.post("/api/web-scans")
def web_scan(body: ScanRequest):
    _local_only()
    if not body.authorized:
        raise HTTPException(400, "Confirm that you own this site or have written authorization to test it")
    scan_id = new_id("scan")
    try:
        items, errors = web.review(scan_id, body.url)
    except webscan.ScanRefused as exc:
        db.audit("scan_refused", "web", "target outside the allowlist")
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, f"Could not reach the target: {type(exc).__name__}") from exc
    scan = {"id": scan_id, "url": body.url, "created_at": now(), "items": items, "errors": errors,
            "agents": db.find("runs", scan_id),
            "authorization": {"confirmed": True, "acknowledged_at": now()}}
    db.save("web_scans", scan_id, scan)
    db.audit("web_scan", scan_id, body.url)
    return scan


@app.get("/api/web-scans/{scan_id}")
def get_scan(scan_id: str):
    return _require("web_scans", scan_id)


@app.patch("/api/web-scans/{scan_id}/items/{item_id}/status")
def change_scan_item(scan_id: str, item_id: str, change: StatusChange):
    _local_only()
    scan = _require("web_scans", scan_id)
    item = next((i for i in scan["items"] if i["id"] == item_id), None)
    if not item:
        raise HTTPException(404, "Not found")
    if not change.confirmed_by_user:
        raise HTTPException(400, "A person must confirm status changes")
    item["status"] = change.status
    db.save("web_scans", scan_id, scan)
    db.audit("status_change", item_id, change.status)
    return scan


@app.get("/api/web-scans/{scan_id}/report.md", response_class=PlainTextResponse)
def scan_report(scan_id: str):
    return PlainTextResponse(webscan.report_markdown(_require("web_scans", scan_id)),
                             headers={"Content-Disposition": 'attachment; filename="website-report.md"'})


if (ROOT / "frontend" / "dist").exists():
    app.mount("/", StaticFiles(directory=ROOT / "frontend" / "dist", html=True), name="ui")
