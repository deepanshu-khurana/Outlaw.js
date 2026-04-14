#!/usr/bin/env python3
"""
Web Vulnerability Scanner
=========================
A professional Python-based vulnerability scanner designed as a backend
utility for a MERN application. It performs passive fingerprinting,
reflected XSS testing, error-based SQLi testing, and outputs a
structured JSON report to stdout.

Usage:
    python scanner.py --url <target_url> [--threads N] [--timeout N] [--output file.json]
"""

import argparse
import json
import re
import sys
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone

import requests
from bs4 import BeautifulSoup


def log(msg: str) -> None:
    """Write a timestamped progress line to stderr (streamed to MERN frontend)."""
    ts = datetime.now().strftime("%H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line, file=sys.stderr, flush=True)


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

XSS_PAYLOAD = "<script>console.log('XSS')</script>"

SQLI_PAYLOADS = [
    "'",
    '"',
    "' OR '1'='1",
    "\" OR \"1\"=\"1",
    "OR 1=1--",
    "' OR 1=1--",
    "1' ORDER BY 1--",
    "1 UNION SELECT NULL--",
]

# Database-specific error patterns
DB_ERROR_PATTERNS = {
    "MySQL": [
        r"you have an error in your sql syntax",
        r"warning:\s*mysql",
        r"mysql_fetch",
        r"mysql_num_rows",
        r"mysql_query",
        r"MySqlException",
    ],
    "PostgreSQL": [
        r"pg_query",
        r"pg_exec",
        r"PSQLException",
        r"unterminated quoted string",
        r"postgresql.*error",
        r"ERROR:\s+syntax error at or near",
    ],
    "SQLite": [
        r"sqlite3\.OperationalError",
        r"SQLite\/JDBCDriver",
        r"sqlite_error",
        r"SQLITE_MISUSE",
        r"unrecognized token",
    ],
    "MSSQL": [
        r"microsoft sql native client error",
        r"unclosed quotation mark after the character string",
        r"mssql_query",
        r"\bOLE DB\b.*\bSQL Server\b",
        r"SqlException",
        r"Incorrect syntax near",
    ],
    "Oracle": [
        r"ORA-\d{5}",
        r"oracle.*error",
        r"oracle.*driver",
        r"quoted string not properly terminated",
    ],
}

# CMS detection signatures (checked against response body)
CMS_SIGNATURES = {
    "WordPress": [
        r'<meta\s+name=["\']generator["\']\s+content=["\']WordPress',
        r"/wp-content/",
        r"/wp-includes/",
    ],
    "Drupal": [
        r'<meta\s+name=["\']generator["\']\s+content=["\']Drupal',
        r'jQuery\.extend\(Drupal\.settings',
        r"/sites/default/files/",
    ],
    "Joomla": [
        r'<meta\s+name=["\']generator["\']\s+content=["\']Joomla',
        r"/media/jui/",
        r"/components/com_",
    ],
    "Shopify": [
        r"cdn\.shopify\.com",
        r"Shopify\.theme",
    ],
}

# Headers that leak technology info
TECH_HEADERS = [
    "Server",
    "X-Powered-By",
    "X-Generator",
    "X-AspNet-Version",
    "X-AspNetMvc-Version",
    "X-Drupal-Cache",
    "X-Varnish",
    "X-Runtime",
]


# ---------------------------------------------------------------------------
# Severity Scorer
# ---------------------------------------------------------------------------

class SeverityScorer:
    """Assigns severity ratings to vulnerability findings."""

    @staticmethod
    def score(vuln_type: str) -> str:
        """Return 'High', 'Medium', or 'Low' based on vulnerability type."""
        vuln_type_lower = vuln_type.lower()
        if "sql" in vuln_type_lower:
            return "High"
        if "xss" in vuln_type_lower:
            return "Medium"
        return "Low"


# ---------------------------------------------------------------------------
# Passive Fingerprinter
# ---------------------------------------------------------------------------

class PassiveFingerprinter:
    """Analyze HTTP headers and response body to identify server technologies."""

    def __init__(self, session: requests.Session, timeout: int = 10):
        self.session = session
        self.timeout = timeout

    def fingerprint(self, url: str) -> dict:
        """Return {'tech_stack': [...], 'vulnerabilities': [...]}."""
        log("[RECON] Initiating passive fingerprinting...")
        tech_stack: list[str] = []
        vulnerabilities: list[dict] = []

        try:
            resp = self.session.get(url, timeout=self.timeout, verify=False)
        except requests.RequestException as exc:
            return {
                "tech_stack": tech_stack,
                "vulnerabilities": [{
                    "type": "Scan Error",
                    "severity": "Low",
                    "description": f"Failed to connect to {url}",
                    "evidence": str(exc),
                }],
            }

        # --- Header analysis ---
        log("[RECON] Analyzing HTTP response headers...")
        for header in TECH_HEADERS:
            value = resp.headers.get(header)
            if value:
                tech_stack.append(f"{header}: {value}")
                vulnerabilities.append({
                    "type": "Information Disclosure",
                    "severity": SeverityScorer.score("info"),
                    "description": f"HTTP header '{header}' exposes technology information.",
                    "evidence": f"{header}: {value}",
                })

        # --- Cookie flags ---
        for cookie in resp.cookies:
            flags: list[str] = []
            if not cookie.secure:
                flags.append("Missing Secure flag")
            if not cookie.has_nonstandard_attr("HttpOnly") and "httponly" not in str(cookie).lower():
                flags.append("Missing HttpOnly flag")
            if flags:
                vulnerabilities.append({
                    "type": "Insecure Cookie",
                    "severity": "Low",
                    "description": f"Cookie '{cookie.name}' has insecure attributes.",
                    "evidence": ", ".join(flags),
                })

        # --- Security headers check ---
        log("[RECON] Checking security headers...")
        security_headers = {
            "Strict-Transport-Security": "HSTS not set — transport layer not enforced.",
            "Content-Security-Policy": "CSP not set — increases XSS risk.",
            "X-Content-Type-Options": "X-Content-Type-Options not set — MIME sniffing possible.",
            "X-Frame-Options": "X-Frame-Options not set — clickjacking possible.",
        }
        for hdr, desc in security_headers.items():
            if hdr.lower() not in {k.lower() for k in resp.headers}:
                vulnerabilities.append({
                    "type": "Missing Security Header",
                    "severity": "Low",
                    "description": desc,
                    "evidence": f"Header '{hdr}' is absent from the response.",
                })

        # --- CMS detection from body ---
        log("[RECON] Scanning for CMS signatures...")
        body = resp.text
        for cms, patterns in CMS_SIGNATURES.items():
            for pat in patterns:
                if re.search(pat, body, re.IGNORECASE):
                    if cms not in tech_stack:
                        tech_stack.append(cms)
                    break

        log(f"[RECON] Fingerprinting complete. Identified {len(tech_stack)} technologies.")
        return {"tech_stack": tech_stack, "vulnerabilities": vulnerabilities}


# ---------------------------------------------------------------------------
# XSS Scanner
# ---------------------------------------------------------------------------

class XSSScanner:
    """Detect reflected XSS by injecting a safe payload into HTML forms."""

    def __init__(self, session: requests.Session, timeout: int = 10):
        self.session = session
        self.timeout = timeout

    def scan(self, url: str) -> list[dict]:
        """Return a list of vulnerability dicts."""
        log("[XSS] Initiating reflected XSS scan...")
        vulnerabilities: list[dict] = []

        try:
            resp = self.session.get(url, timeout=self.timeout, verify=False)
        except requests.RequestException:
            return vulnerabilities

        soup = BeautifulSoup(resp.text, "html.parser")
        forms = soup.find_all("form")
        log(f"[XSS] Discovered {len(forms)} HTML form(s) on target.")

        for idx, form in enumerate(forms):
            action = form.get("action", "")
            method = form.get("method", "get").lower()
            target_url = urllib.parse.urljoin(url, action)

            # Gather input fields
            inputs: dict[str, str] = {}
            for inp in form.find_all(["input", "textarea", "select"]):
                name = inp.get("name")
                if not name:
                    continue
                inp_type = inp.get("type", "text").lower()
                if inp_type in ("submit", "button", "image", "reset"):
                    inputs[name] = inp.get("value", "Submit")
                else:
                    inputs[name] = XSS_PAYLOAD

            if not inputs:
                continue

            try:
                if method == "post":
                    test_resp = self.session.post(
                        target_url, data=inputs, timeout=self.timeout, verify=False
                    )
                else:
                    test_resp = self.session.get(
                        target_url, params=inputs, timeout=self.timeout, verify=False
                    )
            except requests.RequestException:
                continue

            # Check if payload is reflected unescaped
            if XSS_PAYLOAD in test_resp.text:
                log(f"[XSS] ⚠ VULNERABLE — Form #{idx + 1} reflects payload unescaped!")
                vulnerabilities.append({
                    "type": "Reflected XSS",
                    "severity": SeverityScorer.score("xss"),
                    "description": (
                        f"Form #{idx + 1} at '{target_url}' reflects the XSS payload "
                        f"unescaped in the response body."
                    ),
                    "evidence": (
                        f"Payload '{XSS_PAYLOAD}' injected via {method.upper()} "
                        f"into fields {list(inputs.keys())} was returned unescaped."
                    ),
                })

        # --- Also test URL query parameters for reflected XSS ---
        parsed = urllib.parse.urlparse(url)
        params = urllib.parse.parse_qs(parsed.query)
        if params:
            log(f"[XSS] Testing {len(params)} URL parameter(s) for reflected XSS...")
            for param_name in params:
                test_params = {k: v[0] for k, v in params.items()}
                test_params[param_name] = XSS_PAYLOAD
                try:
                    test_resp = self.session.get(
                        url.split("?")[0],
                        params=test_params,
                        timeout=self.timeout,
                        verify=False,
                    )
                except requests.RequestException:
                    continue

                if XSS_PAYLOAD in test_resp.text:
                    vulnerabilities.append({
                        "type": "Reflected XSS",
                        "severity": SeverityScorer.score("xss"),
                        "description": (
                            f"URL parameter '{param_name}' reflects the XSS payload "
                            f"unescaped in the response body."
                        ),
                        "evidence": (
                            f"Payload '{XSS_PAYLOAD}' injected into parameter "
                            f"'{param_name}' was returned unescaped."
                        ),
                    })

        log(f"[XSS] XSS scan complete. Found {len(vulnerabilities)} issue(s).")
        return vulnerabilities


# ---------------------------------------------------------------------------
# SQLi Scanner
# ---------------------------------------------------------------------------

class SQLiScanner:
    """Detect error-based SQL injection in URL parameters and form inputs."""

    def __init__(self, session: requests.Session, timeout: int = 10):
        self.session = session
        self.timeout = timeout

    def scan(self, url: str) -> list[dict]:
        """Return a list of vulnerability dicts."""
        log("[SQLi] Initiating SQL injection scan...")
        vulnerabilities: list[dict] = []

        # --- Test URL query parameters ---
        parsed = urllib.parse.urlparse(url)
        params = urllib.parse.parse_qs(parsed.query)
        base_url = url.split("?")[0]

        if params:
            log(f"[SQLi] Testing {len(params)} URL parameter(s) for error-based SQLi...")
            for param_name in params:
                for payload in SQLI_PAYLOADS:
                    test_params = {k: v[0] for k, v in params.items()}
                    test_params[param_name] = payload
                    vuln = self._test_request(
                        "GET", base_url, params=test_params,
                        context=f"URL parameter '{param_name}'", payload=payload,
                    )
                    if vuln:
                        vulnerabilities.append(vuln)
                        break  # One finding per parameter is enough

        # --- Test form inputs ---
        log("[SQLi] Enumerating form inputs for injection points...")
        try:
            resp = self.session.get(url, timeout=self.timeout, verify=False)
        except requests.RequestException:
            return vulnerabilities

        soup = BeautifulSoup(resp.text, "html.parser")
        forms = soup.find_all("form")

        for idx, form in enumerate(forms):
            action = form.get("action", "")
            method = form.get("method", "get").lower()
            target_url = urllib.parse.urljoin(url, action)

            input_names: list[str] = []
            for inp in form.find_all(["input", "textarea"]):
                name = inp.get("name")
                if name:
                    inp_type = inp.get("type", "text").lower()
                    if inp_type not in ("submit", "button", "image", "reset", "hidden"):
                        input_names.append(name)

            for field_name in input_names:
                for payload in SQLI_PAYLOADS:
                    data = {name: "test" for name in input_names}
                    data[field_name] = payload
                    vuln = self._test_request(
                        method.upper(), target_url,
                        data=data if method == "post" else None,
                        params=data if method != "post" else None,
                        context=f"Form #{idx + 1} field '{field_name}'",
                        payload=payload,
                    )
                    if vuln:
                        vulnerabilities.append(vuln)
                        break  # One finding per field is enough

        log(f"[SQLi] SQLi scan complete. Found {len(vulnerabilities)} issue(s).")
        return vulnerabilities

    def _test_request(
        self, method: str, url: str, *,
        params: dict | None = None,
        data: dict | None = None,
        context: str,
        payload: str,
    ) -> dict | None:
        """Send a request and check response for DB error strings."""
        try:
            if method == "POST":
                resp = self.session.post(
                    url, data=data, timeout=self.timeout, verify=False
                )
            else:
                resp = self.session.get(
                    url, params=params, timeout=self.timeout, verify=False
                )
        except requests.RequestException:
            return None

        body = resp.text.lower()
        for db_name, patterns in DB_ERROR_PATTERNS.items():
            for pat in patterns:
                if re.search(pat, body, re.IGNORECASE):
                    return {
                        "type": "SQL Injection",
                        "severity": SeverityScorer.score("sql"),
                        "description": (
                            f"{context} appears vulnerable to error-based SQL injection "
                            f"({db_name}). The server returned a database error when "
                            f"the payload was injected."
                        ),
                        "evidence": (
                            f"Payload: {payload} | "
                            f"Matched error pattern: {pat} ({db_name})"
                        ),
                    }
        return None


# ---------------------------------------------------------------------------
# Orchestrator
# ---------------------------------------------------------------------------

class VulnerabilityScanner:
    """Orchestrates all scan modules and produces the final JSON report."""

    def __init__(self, url: str, threads: int = 5, timeout: int = 10):
        self.url = self._normalize_url(url)
        self.threads = threads
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
        })

    @staticmethod
    def _normalize_url(url: str) -> str:
        """Ensure the URL has a scheme."""
        if not url.startswith(("http://", "https://")):
            url = "http://" + url
        return url.rstrip("/")

    def run(self) -> dict:
        """Execute all scan modules and return the JSON-serialisable report."""
        log(f"[OUTLAW] ═══════════════════════════════════════")
        log(f"[OUTLAW] Target acquired: {self.url}")
        log(f"[OUTLAW] Deploying scan modules...")
        log(f"[OUTLAW] ═══════════════════════════════════════")
        start_time = time.time()
        timestamp = datetime.now(timezone.utc).isoformat()

        tech_stack: list[str] = []
        all_vulns: list[dict] = []

        fingerprinter = PassiveFingerprinter(self.session, self.timeout)
        xss_scanner = XSSScanner(self.session, self.timeout)
        sqli_scanner = SQLiScanner(self.session, self.timeout)

        with ThreadPoolExecutor(max_workers=self.threads) as executor:
            futures = {
                executor.submit(fingerprinter.fingerprint, self.url): "fingerprint",
                executor.submit(xss_scanner.scan, self.url): "xss",
                executor.submit(sqli_scanner.scan, self.url): "sqli",
            }

            for future in as_completed(futures):
                module_name = futures[future]
                try:
                    result = future.result()
                except Exception as exc:
                    all_vulns.append({
                        "type": "Scan Error",
                        "severity": "Low",
                        "description": f"Module '{module_name}' encountered an error.",
                        "evidence": str(exc),
                    })
                    continue

                if module_name == "fingerprint":
                    tech_stack.extend(result.get("tech_stack", []))
                    all_vulns.extend(result.get("vulnerabilities", []))
                else:
                    all_vulns.extend(result)

        # Build summary
        summary = self._build_summary(all_vulns)

        elapsed = round(time.time() - start_time, 2)

        log(f"[OUTLAW] ═══════════════════════════════════════")
        log(f"[OUTLAW] Scan complete in {elapsed}s")
        log(f"[OUTLAW] Total findings: {summary['total']} (H:{summary['high']} M:{summary['medium']} L:{summary['low']})")
        log(f"[OUTLAW] ═══════════════════════════════════════")

        report = {
            "target_url": self.url,
            "timestamp": timestamp,
            "scan_duration_seconds": elapsed,
            "tech_stack": tech_stack,
            "vulnerabilities": all_vulns,
            "summary": summary,
        }

        return report

    @staticmethod
    def _build_summary(vulns: list[dict]) -> dict:
        """Build a summary with counts by severity and type."""
        summary: dict = {
            "total": len(vulns),
            "high": 0,
            "medium": 0,
            "low": 0,
            "by_type": {},
        }
        for v in vulns:
            sev = v.get("severity", "Low").lower()
            if sev in summary:
                summary[sev] += 1

            vtype = v.get("type", "Unknown")
            summary["by_type"][vtype] = summary["by_type"].get(vtype, 0) + 1

        return summary


# ---------------------------------------------------------------------------
# CLI Entry Point
# ---------------------------------------------------------------------------

def main():
    """Parse arguments, run the scan, and output JSON."""
    parser = argparse.ArgumentParser(
        description="Web Vulnerability Scanner — backend utility for MERN apps.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  python scanner.py --url http://example.com\n"
            "  python scanner.py --url http://example.com --threads 10 --output report.json\n"
        ),
    )
    parser.add_argument(
        "--url", required=True,
        help="Target URL to scan (e.g. http://example.com).",
    )
    parser.add_argument(
        "--threads", type=int, default=5,
        help="Number of threads for concurrent scanning (default: 5).",
    )
    parser.add_argument(
        "--timeout", type=int, default=10,
        help="HTTP request timeout in seconds (default: 10).",
    )
    parser.add_argument(
        "--output", type=str, default=None,
        help="Optional file path to write the JSON report.",
    )

    args = parser.parse_args()

    # Suppress only the InsecureRequestWarning from urllib3
    import urllib3
    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

    scanner = VulnerabilityScanner(
        url=args.url,
        threads=args.threads,
        timeout=args.timeout,
    )

    report = scanner.run()
    json_output = json.dumps(report, indent=2, ensure_ascii=False)

    # Always print to stdout (for MERN backend capture via child_process)
    print(json_output)

    # Optionally write to file
    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(json_output)
        print(f"\n[*] Report saved to {args.output}", file=sys.stderr)


if __name__ == "__main__":
    main()
