"""Passive website review, restricted to this computer. A few slow GET requests, no payloads."""
import socket
import ssl
import time
from urllib.parse import urlsplit

import httpx

from .redaction import redact
from .schemas import new_id, now

ALLOWED_HOSTS = {"localhost", "127.0.0.1", "::1"}
DELAY_SECONDS = 0.5
HEADERS = {"content-security-policy": ("Missing Content-Security-Policy header", "Medium"),
           "x-content-type-options": ("Missing X-Content-Type-Options header", "Low"),
           "x-frame-options": ("Missing X-Frame-Options header", "Low"),
           "referrer-policy": ("Missing Referrer-Policy header", "Informational")}


class ScanRefused(ValueError):
    pass


def check_allowed(url: str) -> None:
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https") or parts.hostname not in ALLOWED_HOSTS or parts.username or parts.query:
        raise ScanRefused("Only http/https URLs on localhost or 127.0.0.1 may be reviewed")


def _item(url, title, severity, confidence, observed, inference, verify, owasp="A05:2021"):
    return {"id": new_id("w"), "url": url, "title": title, "severity": severity, "confidence": confidence,
            "owasp": owasp, "observed": redact(observed)[:600], "ai_inference": inference,
            "manual_verification": verify, "timestamp": now(), "status": "needs_review"}


def _tls_item(url: str) -> dict:
    parts = urlsplit(url)
    try:
        context = ssl.create_default_context()
        with socket.create_connection((parts.hostname, parts.port or 443), timeout=5) as raw:
            with context.wrap_socket(raw, server_hostname=parts.hostname) as tls:
                cert = tls.getpeercert()
                observed = f"{tls.version()}, certificate expires {cert.get('notAfter')}, issuer {cert.get('issuer')}"
                return _item(url, "TLS certificate metadata", "Informational", 1.0, observed,
                             "The certificate is trusted by this computer.", "Check the expiry date.", "A02:2021")
    except (OSError, ssl.SSLError) as exc:
        return _item(url, "TLS certificate could not be verified", "Medium", 0.7, str(exc),
                     "Expected for a self-signed lab certificate; a problem in production.",
                     "Inspect the certificate in the browser.", "A02:2021")


def run_scan(url: str) -> list[dict]:
    check_allowed(url)
    items = []
    with httpx.Client(follow_redirects=False, timeout=5, trust_env=False, verify=False) as client:
        def fetch(target):
            time.sleep(DELAY_SECONDS)
            with client.stream("GET", target) as response:  # headers plus at most 4 KB of body
                body = next(response.iter_bytes(4096), b"")
            return response, body.decode("utf-8", errors="replace")

        response, _ = fetch(url)
        status_line = f"GET {url} -> HTTP {response.status_code}"
        for header, (title, severity) in HEADERS.items():
            if header not in response.headers:
                items.append(_item(url, title, severity, 0.95, f"{status_line}; header '{header}' absent",
                                   "The browser gets no instruction for this protection.", "Check the response headers in DevTools."))
        for cookie in response.headers.get_list("set-cookie"):
            name, attrs = cookie.split("=", 1)[0], [a.strip().split("=")[0].lower() for a in cookie.split(";")[1:]]
            missing = [a for a in ("httponly", "secure", "samesite") if a not in attrs]
            if missing:
                items.append(_item(url, f"Cookie '{name}' lacks {', '.join(missing)}", "Medium", 0.95,
                                   f"Set-Cookie: {name}=<masked>; attributes: {', '.join(attrs) or 'none'}",
                                   "The cookie may be exposed to scripts or insecure requests.", "Inspect the cookie in DevTools."))
        if url.startswith("http://"):
            location = response.headers.get("location", "")
            if not (300 <= response.status_code < 400 and location.startswith("https://")):
                items.append(_item(url, "HTTP is not redirected to HTTPS", "Medium", 0.8,
                                   f"{status_line}; Location: {location or 'none'}",
                                   "Traffic can stay unencrypted. Common and acceptable on a local lab.",
                                   "Confirm how the deployed site handles HTTP.", "A02:2021"))
        else:
            items.append(_tls_item(url))
            if "strict-transport-security" not in response.headers:
                items.append(_item(url, "Missing Strict-Transport-Security header", "Medium", 0.95, status_line,
                                   "Browsers may still try HTTP.", "Check the response headers."))
        for header in ("server", "x-powered-by"):
            if header in response.headers:
                items.append(_item(url, f"Technology hint in '{header}' header", "Informational", 0.9,
                                   f"{header}: {response.headers[header]}", "Version details can help an attacker choose targets.",
                                   "Decide whether the header is needed."))
        parts = urlsplit(url)
        robots_url = f"{parts.scheme}://{parts.netloc}/robots.txt"
        robots, body = fetch(robots_url)
        if robots.status_code == 200 and "disallow:" in body.lower():
            items.append(_item(robots_url, "robots.txt lists paths", "Informational", 0.6, body,
                               "Listed paths are public knowledge and are not protected by this file. They were not visited.",
                               "Confirm those paths require login.", "A01:2021"))
    return items


def _one_line(text: str) -> str:
    return text.replace("\n", " ").replace("<", "&lt;")


def report_markdown(scan: dict) -> str:
    items = scan["items"]
    counts = {s: sum(i["severity"] == s for i in items) for s in ("Critical", "High", "Medium", "Low", "Informational")}
    order = list(counts)
    ranked = sorted(items, key=lambda i: order.index(i["severity"]))
    out = [f"# Website review: {scan['url']}", f"Scanned {scan['created_at']}",
           f"Authorization acknowledged by user at {scan['authorization']['acknowledged_at']}", "",
           "## Executive summary", f"{len(items)} observations. " + ", ".join(f"{k}: {v}" for k, v in counts.items() if v),
           "", "## Priorities and OWASP mapping", "| # | Severity | OWASP | Observation | Status |", "|---|---|---|---|---|"]
    out += [f"| {n} | {i['severity']} | {i['owasp']} | {i['title']} | {i['status']} |" for n, i in enumerate(ranked, 1)]
    out += ["", "## Technical findings"]
    for n, i in enumerate(ranked, 1):
        out += [f"### {n}. {i['title']}", f"- URL: {i['url']}", f"- Time: {i['timestamp']}",
                f"- Severity: {i['severity']}; confidence {i['confidence']}", "- Observed evidence:",
                "~~~~", i["observed"].replace("~~~~", "~ ~ ~ ~"), "~~~~",
                f"- Inference: {i['ai_inference']}",
                *([f"- AI commentary (inference, not evidence): {_one_line(i['ai_note'])}"] if i.get("ai_note") else []),
                f"- Manual check: {i['manual_verification']}", ""]
    out += ["## Limitations", "- Passive checks of one page and robots.txt only. No crawling, login or attack traffic.",
            "- Inference text is template-based interpretation, not observed evidence."]
    return "\n".join(out) + "\n"
