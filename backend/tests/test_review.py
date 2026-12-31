from app.redaction import redact


def test_new_google_key_format_is_masked():
    key = "AQ." + "Fake0Synthetic0Value0Only0123"
    assert key not in redact(f"call with {key}")


def test_related_findings_and_review_state(analyzed):
    client, project_id = analyzed
    rows = client.get(f"/api/projects/{project_id}/findings").json()
    dependency = next(f for f in rows if f["rule"] == "vulnerable_dependency")
    assert client.get(f"/api/findings/{dependency['id']}").json()["related"]
    state = lambda: client.get(f"/api/projects/{project_id}/runs").json()[2]["approval_state"]
    assert state() == "awaiting_human_review"
    for f in rows:
        if f["needs_human_review"]:
            client.patch(f"/api/findings/{f['id']}/status", json={"status": "accepted", "confirmed_by_user": True})
    assert state() == "reviewed"


def test_demo_mode_is_read_only(client, monkeypatch):
    monkeypatch.setenv("DEMO_MODE", "1")
    monkeypatch.setenv("LLM_MODE", "gemini")
    assert client.get("/health").json() == {"ok": True, "llm_mode": "mock", "demo": True}
    first = client.post("/api/projects/sample").json()["id"]
    assert client.post("/api/projects/sample").json()["id"] == first
    assert client.post(f"/api/projects/{first}/analyze").status_code == 200
    finding = client.get(f"/api/projects/{first}/findings").json()[0]["id"]
    assert client.patch(f"/api/findings/{finding}/status", json={"status": "fixed", "confirmed_by_user": True}).status_code == 403
    assert client.post("/api/projects", files={"files": ("a.py", b"x = 1")}).status_code == 403
    assert client.post("/api/web-scans", json={"url": "http://127.0.0.1:8081", "authorized": True}).status_code == 403
