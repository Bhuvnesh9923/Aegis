import io
import zipfile

import pytest

from app.agents import intake


def make_zip(files: dict[str, str]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, text in files.items():
            archive.writestr(name, text)
    return buffer.getvalue()


@pytest.mark.parametrize("name", ["../evil.py", "/etc/evil.py", "a/../../evil.py", "C:/evil.py"])
def test_path_traversal_is_rejected(name):
    with pytest.raises(intake.IntakeError):
        intake.read_uploads([("p.zip", make_zip({name: "x = 1"}))])


def test_inventory_and_scan_parsing():
    files, _ = intake.read_uploads([("p.zip", make_zip({
        "app.py": "from fastapi import FastAPI\napp = FastAPI()\n@app.get('/x')\ndef x():\n    return 1\n",
        "requirements.txt": "PyYAML==5.3.1\n",
        "s.json": '{"findings": [{"title": "t", "cwe": "CWE-89", "file": "app.py", "line": 3}]}'}))])
    inventory = intake.build_inventory(files, [])
    assert [(r.method, r.path) for r in inventory.routes] == [("GET", "/x")]
    assert inventory.dependencies[0].version == "5.3.1" and "FastAPI" in inventory.frameworks
    assert intake.parse_scan("s.json", files["s.json"])[0][0]["cwe"] == "CWE-89"


def test_broken_scan_file_gives_a_visible_warning():
    assert intake.parse_scan("bad.sarif", "{not json")[1]


def test_env_and_openapi_are_read():
    files, _ = intake.read_uploads([(".env", b"API_TOKEN=abcd1234efgh"), ("openapi.yaml", b"paths:\n  /y:\n    post: {}\n")])
    assert "abcd1234efgh" not in files[".env"]
    assert intake.build_inventory(files, []).routes[0].path == "/y"


def test_setting_names_are_not_confirmed_secrets():
    from app.agents.analysis import analyze
    files, _ = intake.read_uploads([("c.py", b'TOKEN_URL = "/auth/token"\n')])
    found = analyze("p", files, intake.build_inventory(files, [])).findings
    assert [f.classification for f in found] == ["needs_manual_verification"]
