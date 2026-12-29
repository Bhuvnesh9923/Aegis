import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    """Each test gets its own database and never calls a real model."""
    from app import config  # loads .env first, so the overrides below win
    monkeypatch.setenv("CYBERSHIELD_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("LLM_MODE", "mock")


@pytest.fixture
def client():
    from fastapi.testclient import TestClient
    from app.main import app
    return TestClient(app, headers={"X-Requested-With": "cybershield"})


@pytest.fixture
def analyzed(client):
    project_id = client.post("/api/projects/sample").json()["id"]
    assert client.post(f"/api/projects/{project_id}/analyze").status_code == 200
    return client, project_id
