"""Agent 1: Intake and Inventory. Reads uploads in memory; uploaded code is never executed."""
import ast
import io
import json
import re
import zipfile
import zlib
from pathlib import PurePosixPath

import yaml

from ..redaction import redact
from ..schemas import Dependency, Inventory, Route

MAX_FILES, MAX_FILE_BYTES, MAX_TOTAL_BYTES = 500, 500_000, 5_000_000
TEXT_SUFFIXES = {".py", ".js", ".jsx", ".ts", ".tsx", ".json", ".sarif", ".yaml", ".yml", ".toml", ".txt",
                 ".md", ".html", ".ini", ".cfg", ".env", ".example", ".properties", ".xml"}
SKIP_DIRS = {"node_modules", ".git", ".venv", "venv", "__pycache__", "dist", "build"}
LANGUAGES = {".py": "Python", ".js": "JavaScript", ".jsx": "JavaScript", ".ts": "TypeScript", ".tsx": "TypeScript", ".html": "HTML"}
FRAMEWORKS = {"fastapi": "FastAPI", "flask": "Flask", "django": "Django", "express": "Express", "react": "React"}
HTTP_METHODS = {"get", "post", "put", "patch", "delete"}


class IntakeError(ValueError):
    pass


def _safe_name(name: str) -> str | None:
    """Normalise an archive path; refuse anything that could escape the project."""
    name = name.replace("\\", "/")
    path = PurePosixPath(name)
    if path.is_absolute() or ".." in path.parts or re.match(r"^[A-Za-z]:", name):
        raise IntakeError(f"Unsafe path in upload: {name}")
    if SKIP_DIRS.intersection(path.parts):
        return None
    if path.suffix.lower() not in TEXT_SUFFIXES and path.name != "Dockerfile" and not path.name.startswith(".env"):
        return None
    return str(path)


def read_uploads(uploads: list[tuple[str, bytes]]) -> tuple[dict[str, str], list[str]]:
    """Return {path: REDACTED text} and warnings."""
    files: dict[str, str] = {}
    warnings: list[str] = []
    total = 0

    def add(name: str, size: int, read):
        nonlocal total
        safe = _safe_name(name)
        if safe is None:
            warnings.append(f"Skipped unsupported file: {name}")
            return
        if size > MAX_FILE_BYTES:
            warnings.append(f"Skipped large file: {safe}")
            return
        total += size
        if total > MAX_TOTAL_BYTES or len(files) >= MAX_FILES:
            raise IntakeError("Upload is too large (limit: 500 files, 5 MB of text)")
        data = read()
        if b"\x00" in data:
            warnings.append(f"Skipped binary file: {safe}")
            return
        files[safe] = redact(data.decode("utf-8-sig", errors="replace").replace("\r\n", "\n"), safe)

    for filename, content in uploads:
        if filename.lower().endswith(".zip"):
            try:
                with zipfile.ZipFile(io.BytesIO(content)) as archive:
                    for info in archive.infolist():
                        if not info.is_dir():
                            add(info.filename, info.file_size, lambda: archive.read(info))
            except (zipfile.BadZipFile, zlib.error, RuntimeError, NotImplementedError) as error:
                raise IntakeError(f"Could not read ZIP file: {error}") from error
        else:
            add(filename, len(content), lambda: content)
    if not files:
        raise IntakeError("No readable source, manifest or scan files were found")
    return files, warnings


def route_decorator(node) -> tuple[str, str] | None:
    """('GET', '/path') if the function is decorated like @app.get('/path')."""
    for dec in node.decorator_list:
        if (isinstance(dec, ast.Call) and isinstance(dec.func, ast.Attribute) and dec.func.attr in HTTP_METHODS
                and dec.args and isinstance(dec.args[0], ast.Constant) and isinstance(dec.args[0].value, str)):
            return dec.func.attr.upper(), dec.args[0].value
    return None


def auth_dependency(node) -> str | None:
    """Name of the parameter filled by an authentication dependency, if any."""
    args = node.args.args
    for arg, default in zip(args[len(args) - len(node.args.defaults):], node.args.defaults):
        if isinstance(default, ast.Call) and getattr(default.func, "id", "") in {"Depends", "Security"}:
            if re.search(r"user|auth|token|admin", ast.unparse(default), re.I):
                return arg.arg
    return None


def parse_python(path: str, text: str, inventory: Inventory) -> None:
    try:
        tree = ast.parse(text)
    except (SyntaxError, ValueError, RecursionError):
        inventory.warnings.append(f"Could not parse Python file: {path}")
        return
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            route = route_decorator(node)
            if route:
                auth = "dependency" if auth_dependency(node) else "none visible"
                inventory.routes.append(Route(method=route[0], path=route[1], file=path, line=node.lineno, auth=auth))
            if re.search(r"current_user|authenticate|require_auth|login|session", node.name, re.I):
                inventory.auth_points.append(f"{path}:{node.lineno} {node.name}")
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            module = getattr(node, "module", None) or node.names[0].name
            framework = FRAMEWORKS.get(module.split(".")[0])
            if framework:
                inventory.frameworks.append(framework)


def parse_dependencies(path: str, text: str, inventory: Inventory) -> None:
    name = PurePosixPath(path).name.lower()
    found: list[tuple[str, str]] = []
    if name.startswith("requirements") and name.endswith(".txt"):
        found = re.findall(r"^\s*([A-Za-z0-9_.\-]+)(?:\[[^\]]*\])?\s*==\s*([0-9][\w.\-]*)", text, re.M)
    elif name == "package.json":
        try:
            data = json.loads(text)
            for section in ("dependencies", "devDependencies"):
                found += [(k, str(v).lstrip("^~=v")) for k, v in data.get(section, {}).items()]
        except (json.JSONDecodeError, AttributeError):
            inventory.warnings.append(f"Invalid package.json: {path}")
    for dep, version in found:
        inventory.dependencies.append(Dependency(name=dep, version=version, manifest=path))
        if dep.lower() in FRAMEWORKS:
            inventory.frameworks.append(FRAMEWORKS[dep.lower()])


def parse_openapi(path: str, text: str, inventory: Inventory) -> None:
    """Add routes that the API specification declares but the code parser did not find."""
    try:
        spec = yaml.safe_load(text)
        known = {(r.method, r.path) for r in inventory.routes}
        for route_path, operations in spec.get("paths", {}).items():
            for method, operation in operations.items():
                if method in HTTP_METHODS and (method.upper(), route_path) not in known:
                    declared = (operation or {}).get("security", spec.get("security"))
                    inventory.routes.append(Route(method=method.upper(), path=str(route_path), file=path, line=1,
                                                  auth="declared in spec" if declared else "none declared"))
    except (yaml.YAMLError, AttributeError, TypeError, ValueError, RecursionError):
        inventory.warnings.append(f"Could not parse API specification: {path}")


def build_inventory(files: dict[str, str], warnings: list[str]) -> Inventory:
    inventory = Inventory(warnings=list(warnings))
    for path, text in files.items():
        p = PurePosixPath(path)
        if p.suffix in LANGUAGES:
            inventory.languages.append(LANGUAGES[p.suffix])
        if p.suffix == ".py":
            parse_python(path, text, inventory)
        parse_dependencies(path, text, inventory)
        if p.name == "Dockerfile" or ".env" in p.name or "openapi" in p.name.lower() or p.name in {"package.json", "requirements.txt"}:
            inventory.config_files.append(path)
    for path, text in files.items():  # after code, so code routes take priority
        if re.search(r"(openapi|swagger)[^/]*\.(ya?ml|json)$", path, re.I):
            parse_openapi(path, text, inventory)
    inventory.languages = sorted(set(inventory.languages))
    inventory.frameworks = sorted(set(inventory.frameworks))
    return inventory


def parse_scan(path: str, text: str) -> tuple[list[dict], str | None]:
    """Normalise SARIF or JSON findings to {tool,title,cwe,file,line,level,source}."""
    is_sarif = path.endswith(".sarif") or '"runs"' in text
    if not (path.endswith(".sarif") or (path.endswith(".json") and (is_sarif or '"findings"' in text))):
        return [], None
    results = []
    try:
        data = json.loads(text)
        if is_sarif:
            for run in data.get("runs", []):
                driver = run.get("tool", {}).get("driver", {})
                rules = {r.get("id"): r for r in driver.get("rules", [])}
                for item in run.get("results", []):
                    tags = " ".join(rules.get(item.get("ruleId"), {}).get("properties", {}).get("tags", []))
                    cwe = re.search(r"CWE-(\d+)", tags, re.I)
                    location = (item.get("locations") or [{}])[0].get("physicalLocation", {})
                    results.append({"tool": driver.get("name", "sarif"), "title": item.get("message", {}).get("text") or item.get("ruleId", "Scanner finding"),
                                    "cwe": f"CWE-{cwe.group(1)}" if cwe else None,
                                    "file": location.get("artifactLocation", {}).get("uri", path),
                                    "line": location.get("region", {}).get("startLine", 1),
                                    "level": item.get("level", "warning"), "source": "sarif"})
        else:
            for item in data.get("findings", []):
                cwe = str(item.get("cwe") or "").upper()
                results.append({"tool": item.get("tool", "json"), "title": str(item.get("title", "Scanner finding")),
                                "cwe": cwe if re.fullmatch(r"CWE-\d+", cwe) else None,
                                "file": str(item.get("file", path)), "line": int(item.get("line") or 1),
                                "level": str(item.get("severity", "medium")), "source": "json"})
        for r in results:
            r["title"], r["line"] = str(r["title"])[:200], max(1, int(r["line"]))
    except (json.JSONDecodeError, AttributeError, TypeError, ValueError):
        return [], f"Could not read scanner file: {path}"
    return results, None
