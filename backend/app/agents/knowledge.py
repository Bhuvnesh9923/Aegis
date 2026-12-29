"""Curated, reviewable security knowledge. Used offline and as the grounding for model output."""
from typing import NamedTuple


class Rule(NamedTuple):
    title: str
    owasp: str | None
    cwe: str | None
    factors: tuple[int, int, int, int]  # impact, likelihood, exploitability, asset
    owner: str
    root_cause: str
    remediation: str
    patch: str
    checks: list[str]


RULES = {
    "sql_injection": Rule("SQL injection: query built from strings", "A03:2021", "CWE-89", (5, 4, 4, 5), "Backend team",
        "Input becomes part of the SQL command text, so it can change what the query does.",
        "Use parameterized queries so the database treats input only as data.",
        'db.execute("SELECT id, name FROM users WHERE name = ?", (name,))',
        ["Send a name containing a quote character; expect no SQL error and no extra rows", "Add a unit test asserting the query uses parameters"]),
    "idor": Rule("Broken access control: object read without ownership check", "A01:2021", "CWE-639", (5, 4, 4, 4), "Backend team",
        "The route checks that someone is logged in but not that the record belongs to that user.",
        "Filter by the authenticated user's ID, or check ownership before returning the record.",
        'db.execute("SELECT * FROM orders WHERE id = ? AND user_id = ?", (order_id, user))',
        ["As user A request user B's order; expect 403 or 404", "Request without credentials; expect 401"]),
    "missing_auth": Rule("Sensitive route with no visible authorization", "A01:2021", "CWE-862", (4, 3, 3, 4), "Backend team",
        "No authorization is visible on the route. Middleware may or may not cover it.",
        "Require an explicit role check on the route, or document and test the middleware that protects it.",
        "def admin_stats(user=Depends(require_admin)):",
        ["Call the route without credentials; expect 401", "Call it as a normal user; expect 403"]),
    "xss": Rule("Cross-site scripting: user input rendered as HTML", "A03:2021", "CWE-79", (4, 4, 4, 3), "Frontend / backend team",
        "Input is placed into an HTML page without encoding, so the browser may run it as script.",
        "Encode output, or use a template engine with auto-escaping.",
        'import html\nreturn HTMLResponse(f"<h1>Welcome {html.escape(visitor)}</h1>")',
        ["Send HTML tags as input; they must appear as text", "Add a test asserting angle brackets are encoded"]),
    "hardcoded_secret": Rule("Hard-coded secret in source", "A07:2021", "CWE-798", (5, 4, 4, 4), "Platform team",
        "A credential is stored in the code, so anyone with repository access can read it.",
        "Rotate the credential, then load it from an environment variable or secret manager.",
        'PAYMENT_API_KEY = os.environ["PAYMENT_API_KEY"]',
        ["Run a secret scan over the repository and its history", "Confirm the old key is revoked"]),
    "cors": Rule("Insecure CORS: any origin allowed", "A05:2021", "CWE-942", (3, 3, 3, 3), "Platform team",
        "The API tells browsers that any website may call it.",
        "List the exact trusted origins and allow credentials only for those.",
        'allow_origins=["https://app.example.com"]',
        ["Send a request with an untrusted Origin header; it must not be allowed"]),
    "cookie": Rule("Session cookie missing security attributes", "A05:2021", "CWE-1004", (3, 3, 3, 3), "Backend team",
        "The cookie can be read by scripts or sent over insecure or cross-site requests.",
        "Set HttpOnly, Secure and SameSite on session cookies.",
        'response.set_cookie("session", value, httponly=True, secure=True, samesite="lax")',
        ["Inspect the Set-Cookie header for HttpOnly, Secure and SameSite"]),
    "vulnerable_dependency": Rule("Dependency with a known vulnerability", "A06:2021", "CWE-1395", (5, 2, 2, 3), "Platform team",
        "The project pins a version with a published advisory.",
        "Upgrade to a fixed version and rerun the tests.",
        "Raise the pinned version in the manifest.",
        ["Run pip-audit or npm audit and confirm the advisory is gone", "Run the application tests"]),
    "file_upload": Rule("Unsafe file upload: client file name used as path", "A04:2021", "CWE-434", (4, 4, 3, 3), "Backend team",
        "The uploaded name, type and size are trusted.",
        "Generate the file name on the server, allow only expected types, limit size and store outside the web root.",
        'name = f"{uuid4().hex}.png"  # after checking type and size',
        ["Upload a wrong file type and an oversized file; both must be rejected", "Upload a name containing ../ and confirm it is ignored"]),
    "docker_root": Rule("Container runs as root", "A05:2021", "CWE-250", (2, 2, 2, 3), "Platform team",
        "The Dockerfile never switches to an unprivileged user.",
        "Create a non-root user and select it with USER.",
        "RUN useradd -m app\nUSER app",
        ["Run `id` inside the container; the user must not be root"]),
    "prompt_injection": Rule("Possible prompt injection text in repository", None, "CWE-1427", (2, 2, 2, 2), "Security reviewer",
        "A file contains text that tries to give instructions to an AI reviewer.",
        "Review the text and remove it. The copilot treats it as data and does not obey it.",
        "Delete the instruction-like comment.",
        ["Confirm analysis results are the same with and without the text"]),
    "scanner": Rule("Scanner finding", None, None, (3, 2, 2, 3), "Engineering team",
        "Reported by an external scanner and not reproduced by this tool.",
        "Check the evidence by hand, then fix or mark as a false positive.",
        "",
        ["Reproduce the issue on the local app", "Rerun the scanner after the fix"]),
}

OWASP_NAMES = {
    "A01:2021": "Broken Access Control", "A02:2021": "Cryptographic Failures", "A03:2021": "Injection",
    "A04:2021": "Insecure Design", "A05:2021": "Security Misconfiguration", "A06:2021": "Vulnerable and Outdated Components",
    "A07:2021": "Identification and Authentication Failures", "A08:2021": "Software and Data Integrity Failures",
    "A09:2021": "Security Logging and Monitoring Failures", "A10:2021": "Server-Side Request Forgery",
}
CWE_TO_RULE = {"CWE-89": "sql_injection", "CWE-79": "xss", "CWE-798": "hardcoded_secret", "CWE-639": "idor",
               "CWE-862": "missing_auth", "CWE-942": "cors", "CWE-1004": "cookie", "CWE-434": "file_upload", "CWE-22": "file_upload"}

# Small offline advisory list: (package, first fixed version, advisory)
ADVISORIES = [
    ("pyyaml", "5.4", "CVE-2020-14343: arbitrary code execution when loading untrusted YAML with full_load"),
    ("jinja2", "2.11.3", "CVE-2020-28493: regular expression denial of service in the urlize filter"),
    ("lodash", "4.17.21", "CVE-2021-23337: command injection through the template function"),
]
