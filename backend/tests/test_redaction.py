import sqlite3

from app.config import db_path
from app.redaction import redact

FAKE = "sk_" + "test_FAKE0000synthetic0000key"


def test_secrets_are_masked():
    text = f'KEY = "{FAKE}"\npassword = "hunter2-fake"\nurl = "postgres://u:fakepass99@host/db"'
    result = redact(text)
    for secret in (FAKE, "hunter2-fake", "fakepass99"):
        assert secret not in result
    assert "[REDACTED:" in result


def test_env_values_masked_but_placeholders_kept():
    result = redact("API_TOKEN=abcd1234efgh\nSECRET_KEY=changeme\n", ".env")
    assert "abcd1234efgh" not in result and "changeme" in result


def test_no_raw_secret_in_database_or_report(analyzed):
    client, project_id = analyzed
    report = client.get(f"/api/projects/{project_id}/report.md").text
    dump = "\n".join(sqlite3.connect(db_path()).iterdump())
    assert FAKE not in report and FAKE not in dump
