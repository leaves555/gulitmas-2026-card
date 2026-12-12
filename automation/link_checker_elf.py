#!/usr/bin/env python3
"""Link Checker Elf for 12 Days of Guildmas (Stop D).

Checks local relative links and asset references in Markdown and HTML files,
and (optionally) external HTTP(S) links, then writes LINK_REPORT.md.
Exits non-zero if broken local links are found when --strict is passed.
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
import re
import sys
import urllib.request
from pathlib import Path

SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "dist", "build"}
MD_LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
HTML_REF = re.compile(r"""(?:href|src)\s*=\s*["']([^"'#][^"']*)["']""")


def iter_refs(root: Path):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            fpath = Path(dirpath) / fname
            suffix = fpath.suffix.lower()
            if suffix not in {".md", ".html"}:
                continue
            text = fpath.read_text(encoding="utf-8", errors="ignore")
            pattern = MD_LINK if suffix == ".md" else HTML_REF
            for idx, line in enumerate(text.splitlines(), start=1):
                for m in pattern.finditer(line):
                    yield fpath, idx, m.group(1)


def check_external(url: str) -> bool:
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "guildmas-link-elf"})
        with urllib.request.urlopen(req, timeout=8) as resp:
            return resp.status < 400
    except Exception:
        return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Guildmas Link Checker Elf")
    parser.add_argument("--repo", default=".", help="Repository root")
    parser.add_argument("--out", default="LINK_REPORT.md", help="Output markdown path")
    parser.add_argument("--external", action="store_true", help="Also check http(s) links")
    parser.add_argument("--strict", action="store_true", help="Exit 1 on broken local links")
    args = parser.parse_args()

    root = Path(args.repo).resolve()
    local_ok = local_bad = ext_ok = ext_bad = 0
    broken: list[str] = []

    for fpath, line, ref in iter_refs(root):
        rel_file = fpath.relative_to(root)
        if ref.startswith(("mailto:", "tel:", "data:", "javascript:")):
            continue
        if ref.startswith(("http://", "https://")):
            if args.external:
                if check_external(ref):
                    ext_ok += 1
                else:
                    ext_bad += 1
                    broken.append(f"- `{rel_file}:{line}` external `{ref}`")
            continue
        target = (fpath.parent / ref.split("#", 1)[0].split("?", 1)[0]).resolve()
        if target.exists():
            local_ok += 1
        else:
            local_bad += 1
            broken.append(f"- `{rel_file}:{line}` local `{ref}`")

    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        "# Guildmas Link Checker Elf Report",
        "",
        f"- **Repository**: `{root.name}`",
        f"- **Generated**: {now}",
        f"- **Local links OK / broken**: {local_ok} / {local_bad}",
        f"- **External links OK / broken**: {ext_ok} / {ext_bad}" + ("" if args.external else " (skipped)"),
        "",
        "## Broken Links",
        *(broken or ["- None! Every link is delivered safely."]),
        "",
    ]
    report = "\n".join(lines)
    out = Path(args.out)
    if not out.is_absolute():
        out = root / out
    out.write_text(report, encoding="utf-8")
    print(report)
    return 1 if (args.strict and local_bad) else 0


if __name__ == "__main__":
    sys.exit(main())
