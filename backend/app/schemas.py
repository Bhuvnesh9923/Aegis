"""Typed records passed between agents. Invalid data fails here, not in the UI."""
from datetime import datetime, timezone
from typing import Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field

Severity = Literal["Critical", "High", "Medium", "Low", "Informational"]
Classification = Literal["confirmed", "likely", "needs_manual_verification"]
Status = Literal["open", "accepted", "false_positive", "fixed", "needs_review"]


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:10]}"


class Evidence(BaseModel):
    id: str = Field(default_factory=lambda: new_id("ev"))
    project_id: str
    source: Literal["file", "sarif", "json", "web"]
    file: str
    route: Optional[str] = None
    line_start: int = 1
    line_end: int = 1
    snippet: str
    agent: str
    created_at: str = Field(default_factory=now)


class Factors(BaseModel):
    impact: int = Field(ge=1, le=5)
    likelihood: int = Field(ge=1, le=5)
    exploitability: int = Field(ge=1, le=5)
    asset: int = Field(ge=1, le=5)


class Finding(BaseModel):
    id: str = Field(default_factory=lambda: new_id("f"))
    project_id: str
    rule: str
    title: str
    description: str
    severity: Severity = "Informational"
    score: int = Field(default=0, ge=0, le=100)
    owasp: Optional[str] = Field(default=None, pattern=r"^A(0[1-9]|10):2021$")
    cwe: Optional[str] = Field(default=None, pattern=r"^CWE-\d+$")
    cwe_note: str = ""
    classification: Classification
    confidence: float = Field(ge=0, le=1)
    factors: Factors
    reasoning: str
    evidence_ids: list[str]
    file: str
    line: int = 1
    route: Optional[str] = None
    group_id: str = ""
    duplicate_of: Optional[str] = None
    needs_human_review: bool = False
    owner: str = ""
    target_timeframe: str = ""
    root_cause: str = ""
    remediation: str = ""
    patch_example: str = ""
    verification_checklist: list[str] = []
    ai_note: str = ""
    status: Status = "open"
    agent: str
    created_at: str = Field(default_factory=now)
    updated_at: str = Field(default_factory=now)


class Dependency(BaseModel):
    name: str
    version: str
    manifest: str


class Route(BaseModel):
    method: str
    path: str
    file: str
    line: int
    auth: str


class Inventory(BaseModel):
    languages: list[str] = []
    frameworks: list[str] = []
    dependencies: list[Dependency] = []
    routes: list[Route] = []
    auth_points: list[str] = []
    config_files: list[str] = []
    warnings: list[str] = []


class AgentRun(BaseModel):
    id: str = Field(default_factory=lambda: new_id("run"))
    project_id: str
    agent: str
    status: Literal["pending", "running", "done", "failed"] = "pending"
    input_summary: str = ""
    output_summary: str = ""
    confidence: Optional[float] = None
    error: str = ""
    approval_state: Literal["not_required", "awaiting_human_review", "reviewed"] = "not_required"
    started_at: str = Field(default_factory=now)
    finished_at: Optional[str] = None
