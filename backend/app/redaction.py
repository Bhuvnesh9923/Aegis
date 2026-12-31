"""Remove secrets BEFORE anything is stored, logged, reported or sent to a model."""
import hashlib
import re

PLACEHOLDER_VALUES = re.compile(r"^(change[-_]?me|your[-_].*|<.*>|x{3,}|\*+|example.*|dummy|none|null|\$\{\w+\}|)$", re.I)

# Whole match is the secret
TOKEN_PATTERNS = [
    ("private_key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----", re.S)),
    ("aws_key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("google_key", re.compile(r"\bAIza[0-9A-Za-z_\-]{30,}")),
    ("google_key", re.compile(r"\bAQ\.[A-Za-z0-9_\-]{20,}")),
    ("api_key", re.compile(r"\bsk[-_][A-Za-z0-9_\-]{16,}")),
    ("github_token", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}")),
    ("jwt", re.compile(r"\beyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}")),
]
SECRET_NAME = r"[A-Za-z0-9_\-]*(?:password|passwd|secret|api[_\-]?key|token|private[_\-]?key)[A-Za-z0-9_\-]*"
# Group 2 is the secret
VALUE_PATTERNS = [
    ("secret", re.compile(rf"({SECRET_NAME}[\"']?\s*[:=]\s*[\"'])([^\"'\n]{{4,}})([\"'])", re.I)),
    ("url_password", re.compile(r"(://[^/\s:@\"']+:)([^@\s\"'/]+)(@)")),
]
# Unquoted KEY=value, only used for env-style files and Dockerfiles
ENV_PATTERN = re.compile(rf"^(\s*(?:export\s+|ENV\s+)?{SECRET_NAME}\s*[= ]\s*)([^\s\"'#\[]{{4,}})()", re.I | re.M)


def _mask(kind: str, value: str) -> str:
    return f"[REDACTED:{kind}:{hashlib.sha256(value.encode()).hexdigest()[:8]}]"


def redact(text: str, filename: str = "") -> str:
    for kind, pattern in TOKEN_PATTERNS:
        text = pattern.sub(lambda m: _mask(kind, m.group(0)), text)

    name = filename.lower().rsplit("/", 1)[-1]
    patterns = list(VALUE_PATTERNS)
    if ".env" in name or "dockerfile" in name or name.endswith((".ini", ".cfg", ".properties", ".yml", ".yaml")):
        patterns.append(("secret", ENV_PATTERN))

    for kind, pattern in patterns:
        def replace(m, kind=kind):
            value = m.group(2)
            if value.startswith("[REDACTED") or PLACEHOLDER_VALUES.match(value):
                return m.group(0)
            return m.group(1) + _mask(kind, value) + m.group(3)
        text = pattern.sub(replace, text)
    return text
