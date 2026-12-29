"""Small SQLite document store: one row per record, JSON in `data`."""
import json
import sqlite3
from contextlib import closing

from .config import db_path
from .redaction import redact
from .schemas import new_id, now

TABLES = ("projects", "files", "evidence", "findings", "runs", "audit", "web_scans")


def connect() -> sqlite3.Connection:
    con = sqlite3.connect(db_path(), timeout=10)
    for table in TABLES:
        con.execute(f"CREATE TABLE IF NOT EXISTS {table} "
                    "(id TEXT PRIMARY KEY, project_id TEXT, data TEXT NOT NULL)")
    return con


def save(table: str, record_id: str, data: dict, project_id: str = "") -> None:
    assert table in TABLES
    with closing(connect()) as con, con:
        con.execute(f"INSERT OR REPLACE INTO {table} VALUES (?, ?, ?)",
                    (record_id, project_id, json.dumps(data)))


def get(table: str, record_id: str) -> dict | None:
    assert table in TABLES
    with closing(connect()) as con:
        row = con.execute(f"SELECT data FROM {table} WHERE id = ?", (record_id,)).fetchone()
    return json.loads(row[0]) if row else None


def find(table: str, project_id: str | None = None) -> list[dict]:
    assert table in TABLES
    sql, args = f"SELECT data FROM {table}", ()
    if project_id is not None:
        sql, args = sql + " WHERE project_id = ?", (project_id,)
    with closing(connect()) as con:
        return [json.loads(r[0]) for r in con.execute(sql + " ORDER BY rowid", args)]


def clear(table: str, project_id: str) -> None:
    assert table in TABLES
    with closing(connect()) as con, con:
        con.execute(f"DELETE FROM {table} WHERE project_id = ?", (project_id,))


def audit(action: str, target: str, detail: str = "") -> None:
    record_id = new_id("log")
    save("audit", record_id, {"id": record_id, "action": action, "target": target,
                              "detail": redact(detail), "created_at": now()})
