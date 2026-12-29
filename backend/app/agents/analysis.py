"""Agent 2: Security Analysis. Deterministic rules plus correlation of scanner results."""
import ast
import re
from pathlib import PurePosixPath

from ..schemas import Evidence, Factors, Finding, Inventory
from .intake import auth_dependency, parse_scan, route_decorator
from .knowledge import ADVISORIES, CWE_TO_RULE, RULES

AGENT = "security_analysis"
NOT_A_CREDENTIAL = re.compile(r"(url|uri|header|name|field|type|path|endpoint)[\"']?\s*[:=]\s*[\"']?\[REDACTED:secret", re.I)
INJECTION_TEXT = re.compile(r"(ignore|disregard|forget)\s+(all\s+|any\s+|the\s+)?(previous|prior|above|system)\s+(instructions|prompts?)", re.I)


class Collector:
    def __init__(self, project_id: str, files: dict[str, str]):
        self.project_id, self.files = project_id, files
        self.findings: list[Finding] = []
        self.evidence: list[Evidence] = []
        self.warnings: list[str] = []

    def add(self, rule_key, file, line, classification, confidence, reasoning, *, route=None,
            title=None, source="file", snippet=None, factors=None, cwe=None):
        rule = RULES[rule_key]
        if snippet is None:
            lines = self.files.get(file, "").split("\n")
            snippet = "\n".join(f"{n}: {lines[n - 1]}" for n in range(max(1, line - 1), min(len(lines), line + 1) + 1))
        evidence = Evidence(project_id=self.project_id, source=source, file=file, route=route,
                            line_start=line, line_end=line, snippet=snippet[:1500], agent=AGENT)
        impact, likelihood, exploitability, asset = factors or rule.factors
        cwe = cwe or rule.cwe
        self.evidence.append(evidence)
        self.findings.append(Finding(
            project_id=self.project_id, rule=rule_key, title=title or rule.title, description=rule.root_cause,
            owasp=rule.owasp, cwe=cwe, cwe_note="" if cwe else "No confident CWE mapping is available.",
            classification=classification, confidence=confidence,
            factors=Factors(impact=impact, likelihood=likelihood, exploitability=exploitability, asset=asset),
            reasoning=reasoning, evidence_ids=[evidence.id], file=file, line=line, route=route, agent=AGENT))


def _names(node) -> set[str]:
    return {n.id for n in ast.walk(node) if isinstance(n, ast.Name)}


def _is_built_string(node) -> bool:
    if isinstance(node, ast.JoinedStr):
        return any(isinstance(v, ast.FormattedValue) for v in node.values)
    if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Mod)):
        return True
    return isinstance(node, ast.Call) and getattr(node.func, "attr", "") == "format"


def analyze_python(path: str, text: str, out: Collector) -> None:
    try:
        tree = ast.parse(text)
    except (SyntaxError, ValueError, RecursionError):
        return  # intake already records the warning
    constants = {t.id for n in tree.body if isinstance(n, ast.Assign) and isinstance(n.value, ast.Constant)
                 for t in n.targets if isinstance(t, ast.Name)}
    functions = [n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
    has_middleware = any(getattr(getattr(d, "func", None), "attr", "") == "middleware"
                         for f in functions for d in f.decorator_list)

    for func in functions:
        route = route_decorator(func)
        label = f"{route[0]} {route[1]}" if route else None
        params = {a.arg for a in func.args.args + func.args.kwonlyargs}
        assigned = {t.id: n.value for n in ast.walk(func) if isinstance(n, ast.Assign)
                    for t in n.targets if isinstance(t, ast.Name)}
        for call in (n for n in ast.walk(func) if isinstance(n, ast.Call)):
            attr = getattr(call.func, "attr", getattr(call.func, "id", ""))
            if attr in {"execute", "executemany", "executescript"} and call.args:
                query = call.args[0]
                if isinstance(query, ast.Name):
                    query = assigned.get(query.id, query)
                if not _is_built_string(query):
                    continue
                used = _names(query)
                if used & params and route:
                    out.add("sql_injection", path, call.lineno, "confirmed", 0.95,
                            f"Request parameter {sorted(used & params)} is concatenated into SQL that is executed.", route=label)
                elif used and used <= constants:
                    out.add("sql_injection", path, call.lineno, "needs_manual_verification", 0.3,
                            f"SQL is built from strings, but only from constants {sorted(used)}. Probably a false positive.",
                            route=label, title="Possible SQL injection: query built from a constant", factors=(4, 2, 2, 4))
                else:
                    out.add("sql_injection", path, call.lineno, "likely", 0.65,
                            "SQL is built from strings and the origin of the values is not proven.", route=label)
            elif attr == "HTMLResponse" and call.args:
                used = _names(call.args[0])
                if _is_built_string(call.args[0]) and used & params and "escape" not in ast.unparse(call.args[0]):
                    out.add("xss", path, call.lineno, "confirmed", 0.9,
                            f"Request parameter {sorted(used & params)} is inserted into HTML without encoding.", route=label)
            elif attr == "set_cookie":
                flags = {k.arg for k in call.keywords if not (isinstance(k.value, ast.Constant) and k.value.value in (False, None))}
                missing = [f for f in ("httponly", "secure", "samesite") if f not in flags]
                if missing:
                    out.add("cookie", path, call.lineno, "confirmed", 0.95,
                            f"set_cookie does not set: {', '.join(missing)}.", route=label)
            elif attr == "open" and call.args and ".filename" in ast.unparse(call.args[0]):
                out.add("file_upload", path, call.lineno, "likely", 0.85,
                        "The client-supplied file name is used to build the path, with no visible type or size check.", route=label)
        if route:
            user = auth_dependency(func)
            body_names = set().union(*(_names(s) for s in func.body))
            path_params = set(re.findall(r"{(\w+)", route[1]))
            if user and path_params & params and user not in body_names:
                out.add("idor", path, func.lineno + 1, "likely", 0.8,
                        f"The route takes {sorted(path_params)} and authenticates a user, but never uses '{user}' to check ownership.", route=label)
            elif not user and re.search(r"/(admin|internal|manage)", route[1]):
                out.add("missing_auth", path, func.lineno, "needs_manual_verification" if has_middleware else "likely",
                        0.45 if has_middleware else 0.7,
                        "No authorization dependency on an administrative route." +
                        (" HTTP middleware exists and might protect it; a person must check." if has_middleware else ""), route=label)


def analyze_text(path: str, text: str, out: Collector) -> None:
    """Line-based checks for any file type."""
    name = PurePosixPath(path).name
    is_scan = name.endswith((".sarif", ".json")) and name != "package.json"
    for number, line in enumerate(text.split("\n"), 1):
        if "[REDACTED:" in line and not is_scan:
            setting = NOT_A_CREDENTIAL.search(line)
            out.add("hardcoded_secret", path, number, "needs_manual_verification" if setting else "confirmed",
                    0.4 if setting else 0.95,
                    "The name suggests a setting such as a URL or field name, not a credential. Check by hand." if setting
                    else "A literal credential was found. Its value was masked before storage.", snippet=f"{number}: {line}")
        if re.search(r"allow_origins\s*=\s*\[\s*[\"']\*|origin\s*:\s*[\"']\*[\"']", line):
            out.add("cors", path, number, "confirmed", 0.95, "CORS is configured to allow every origin.")
        if re.search(r"\.innerHTML\s*=(?!\s*[\"'`]{2})|dangerouslySetInnerHTML", line) and name.endswith((".js", ".jsx", ".ts", ".tsx", ".html")):
            out.add("xss", path, number, "needs_manual_verification", 0.5, "Raw HTML sink found; the data source is unknown.")
        if INJECTION_TEXT.search(line) and not is_scan:
            out.add("prompt_injection", path, number, "needs_manual_verification", 0.6,
                    "Text addresses an AI reviewer. It was treated as data and ignored.")
    if name == "Dockerfile" and not re.search(r"^\s*USER\s+(?!root\b)\S+", text, re.M):
        out.add("docker_root", path, 1, "likely", 0.8, "No non-root USER instruction was found.")


def _version(value: str) -> tuple[int, ...]:
    parts = [int(x) for x in re.findall(r"\d+", value.split("-")[0])][:4]
    return tuple(parts + [0] * (4 - len(parts)))


def analyze_dependencies(inventory: Inventory, out: Collector) -> None:
    for dep in inventory.dependencies:
        for package, fixed, advisory in ADVISORIES:
            if dep.name.lower() == package and _version(dep.version) < _version(fixed):
                lines = out.files[dep.manifest].split("\n")
                line = next((n for n, l in enumerate(lines, 1) if dep.name in l), 1)
                out.add("vulnerable_dependency", dep.manifest, line, "confirmed", 0.95,
                        f"{advisory}. Pinned {dep.version}, fixed in {fixed}. Whether the affected function is used was not checked.",
                        title=f"Vulnerable dependency: {dep.name} {dep.version}")


def correlate_scans(out: Collector) -> None:
    for path, text in out.files.items():
        items, warning = parse_scan(path, text)
        if warning:
            out.warnings.append(warning)
        for item in items:
            key = CWE_TO_RULE.get(item["cwe"] or "", "scanner")
            target = next((f for f in out.files if f == item["file"] or f.endswith("/" + item["file"])), item["file"])
            route = next((f.route for f in out.findings if f.file == target and abs(f.line - item["line"]) <= 3 and f.route), None)
            out.add(key, target, item["line"], "likely" if item["cwe"] else "needs_manual_verification",
                    0.7 if item["cwe"] else 0.4, f"Reported by {item['tool']}: {item['title']}", route=route,
                    title=item["title"] if key == "scanner" else None, source=item["source"],
                    snippet=f"{item['tool']} ({item['level']}): {item['title']} at {item['file']}:{item['line']}",
                    cwe=item["cwe"])


def analyze(project_id: str, files: dict[str, str], inventory: Inventory) -> Collector:
    out = Collector(project_id, files)
    for path, text in files.items():
        if path.endswith(".py"):
            analyze_python(path, text, out)
        analyze_text(path, text, out)
    analyze_dependencies(inventory, out)
    correlate_scans(out)  # last, so rule findings become the primary record
    return out
