"""Settings read from the environment or the git-ignored .env file."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def load_env() -> None:
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


load_env()


def demo_mode() -> bool:
    """Public read-only demo: sample data only, no uploads, scans, edits or model calls."""
    return os.environ.get("DEMO_MODE") == "1"


def db_path() -> str:
    return os.environ.get("CYBERSHIELD_DB", str(ROOT / "cybershield.db"))
