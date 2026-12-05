#!/usr/bin/env python3
"""Fail if a source color is outside the THP brand kit.

Allowed hues: #000000, #FFFFFF, #F2F2F2, #1C1C1C.
Alpha variants of those four are allowed (rgba() and 4/8-digit hex).
Scans CSS, HTML, JS and SVG. Skips vendor/ and binary images.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXTS = {".css", ".html", ".js", ".svg"}
SKIP_DIRS = {
    ".git",
    "vendor",
    "node_modules",
    "icons",
    "assets/img",
    "assets/fonts",
    "assets/members",
    "assets/members-src",
}
ALLOWED_RGB = {"000000", "ffffff", "f2f2f2", "1c1c1c"}
HEX_RE = re.compile(
    r"(?<![\w-])#([0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})(?![\w-])"
)
RGB_RE = re.compile(
    r"rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)"
    r"(?:\s*(?:,|/)\s*((?:\d+(?:\.\d+)?)|(?:\.\d+))%?\s*)?\)",
    re.I,
)
HSL_RE = re.compile(r"hsla?\([^)]*\)", re.I)
NAMED_RE = re.compile(
    r"(?<![\w-])(red|blue|green|orange|yellow|purple|pink|gray|grey|silver|white|black|"
    r"gold|teal|navy|brown|cyan|magenta|lime|maroon|olive|aqua|fuchsia|coral|indigo|"
    r"violet|beige|ivory|khaki|plum|salmon|tan|azure|crimson|tomato|wheat|linen|"
    r"lavender|turquoise|chocolate|firebrick|darkred|whitesmoke|gainsboro)(?![\w-])",
    re.I,
)
ID_RE = re.compile(r"""\bid\s*=\s*["']([^"']+)["']""")
SKIP_BEFORE = re.compile(
    r"(?:href\s*=\s*[\"'][^\"']*|querySelector(?:All)?\s*\(\s*[\"'][^\"']*|location\.hash\s*=\s*[\"'][^\"']*)$",
    re.I,
)


def expand_hex(body: str):
    raw = body.lower()
    if len(raw) in (3, 4):
        raw = "".join(ch * 2 for ch in raw)
    return raw[:6]


def allowed_hex(body: str) -> bool:
    return expand_hex(body) in ALLOWED_RGB


def channel(value: str) -> int:
    number = float(value)
    if number <= 1 and "." in value:
        return int(round(number * 255))
    return int(round(number))


def load_ids() -> set:
    found = set()
    for path in iter_sources():
        if path.suffix != ".html":
            continue
        found.update(ID_RE.findall(path.read_text(encoding="utf-8", errors="replace")))
    return found


def iter_sources():
    for path in ROOT.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in EXTS:
            continue
        rel = path.relative_to(ROOT).as_posix()
        if any(rel == skip or rel.startswith(skip + "/") for skip in SKIP_DIRS):
            continue
        if "\0" in path.read_bytes()[:512].decode("latin1"):
            continue
        yield path


def offenses_in(text: str, ids: set):
    found = []

    def add(match, token):
        line = text[:match.start()].count("\n") + 1
        found.append((line, token))

    id_set = {item.lower() for item in ids}
    for match in HEX_RE.finditer(text):
        body = match.group(1)
        before = text[max(0, match.start() - 80):match.start()]
        if body.lower() in id_set or SKIP_BEFORE.search(before):
            continue
        if not allowed_hex(body):
            add(match, "#" + body)
    for match in RGB_RE.finditer(text):
        rgb = tuple(channel(match.group(i)) for i in (1, 2, 3))
        key = "".join(f"{part:02x}" for part in rgb)
        if key not in ALLOWED_RGB:
            add(match, match.group(0))
    for match in HSL_RE.finditer(text):
        add(match, match.group(0))
    if text.lstrip().startswith("<") or "{" in text or "color" in text or "fill" in text or "stroke" in text:
        for match in NAMED_RE.finditer(text):
            window = text[max(0, match.start() - 24):match.end() + 8].lower()
            if any(key in window for key in ("color", "fill", "stroke", "background", "border", "outline", "shadow")):
                add(match, match.group(0))
    return found


def self_check():
    ids = {"inhoud", "pijlers"}
    ok = "a{color:#FFFFFF;background:#000;border-color:#F2F2F2;outline-color:#1C1C1C;box-shadow:0 0 0 rgba(0,0,0,.4)}"
    bad_samples = [
        "a{color:#ff0000}",
        "a{color:#C8C8CD}",
        "a{background:rgb(11,11,12)}",
        "a{color:rgba(11,11,12,.5)}",
        "a{color:hsl(0,0%,50%)}",
        "a{color:red}",
    ]
    if offenses_in(ok, ids):
        raise SystemExit("brand kit self-check rejected an allowed color")
    for sample in bad_samples:
        if not offenses_in(sample, ids):
            raise SystemExit("brand kit self-check missed " + sample)
    if offenses_in('<a href="#inhoud">', ids):
        raise SystemExit("brand kit self-check flagged an id reference")


def main():
    self_check()
    ids = load_ids()
    problems = []
    for path in iter_sources():
        text = path.read_text(encoding="utf-8", errors="replace")
        for line, token in offenses_in(text, ids):
            problems.append(f"{path.relative_to(ROOT).as_posix()}:{line}: {token}")
    if problems:
        print("Brand kit colors only: #000000 #FFFFFF #F2F2F2 #1C1C1C (alpha of those is allowed).", file=sys.stderr)
        for item in problems:
            print(item, file=sys.stderr)
        return 1
    print(f"brand kit ok ({len(list(iter_sources()))} files)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
