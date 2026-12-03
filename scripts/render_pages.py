#!/usr/bin/env python3
"""Wrap src/pages fragments in the shared THP document shell."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src" / "pages"
BASE = "https://truziqscripting.github.io/thp-website"
V = "10"

NAV = [
    ("home", "index.html", "Home", "Home"),
    ("filosofie", "filosofie.html", "Filosofie", "Philosophy"),
    ("academy", "academy.html", "THP Academy", "THP Academy"),
    ("lifestyle", "lifestyle.html", "THP Lifestyle", "THP Lifestyle"),
    ("movement", "movement.html", "THP Movement", "THP Movement"),
    ("apparel", "apparel.html", "THP Apparel", "THP Apparel"),
    ("diensten", "diensten.html", "Diensten", "Offerings"),
]


def parse(text: str):
    if not text.startswith("---\n"):
        raise SystemExit("fragment missing front matter")
    meta_raw, body = text.split("\n---\n", 1)
    meta = {}
    for line in meta_raw.splitlines()[1:]:
        if not line.strip():
            continue
        key, value = line.split(":", 1)
        meta[key.strip()] = value.strip()
    return meta, body.strip() + "\n"


def nav_html(current: str) -> str:
    parts = []
    for key, href, nl, en in NAV:
        current_attr = ' aria-current="page"' if key == current else ""
        if nl == en:
            label = nl
        else:
            label = f'<span data-en="{en}">{nl}</span>'
        parts.append(f'    <a href="{href}" data-nav="{key}"{current_attr}>{label}</a>')
    parts.append(
        '    <a class="nav-login" href="https://truziqscripting.github.io/thp-members/" rel="noopener noreferrer" data-en="Log in">Inloggen</a>'
    )
    parts.append(
        '    <a class="nav-join" href="diensten.html#aanvraag" data-en="Become a member">Word lid</a>'
    )
    return "\n".join(parts)


def members_spec():
    import json
    return json.loads((ROOT / "assets" / "members" / "manifest.json").read_text(encoding="utf-8"))


def members_picture(screen: dict) -> str:
    from html import escape
    sid = screen["id"]
    alt = escape(screen["alt_nl"], quote=True)
    alt_en = escape(screen["alt_en"], quote=True)
    sizes = "(max-width:767px) 168px, 176px"
    return (
        f'<picture class="phone-frame">'
        f'<source type="image/avif" srcset="assets/members/{sid}-390.avif 390w, assets/members/{sid}-780.avif 780w" sizes="{sizes}">'
        f'<source type="image/webp" srcset="assets/members/{sid}-390.webp 390w, assets/members/{sid}-780.webp 780w" sizes="{sizes}">'
        f'<img src="assets/members/{sid}-390.webp" width="390" height="844" alt="{alt}" data-en-alt="{alt_en}" decoding="async" loading="lazy">'
        f'</picture>'
    )


def members_enabled():
    return [s for s in members_spec()["screens"] if s.get("enabled") is not False]


def members_features() -> str:
    """One compact showcase. Screens, alts and captions come from the manifest."""
    from html import escape
    cards = []
    for screen in members_enabled():
        lines = []
        for nl, en in zip(screen["headline_nl"], screen["headline_en"]):
            lines.append(f'<span data-en="{escape(en, quote=True)}">{escape(nl)}</span>')
        caption = escape(screen["caption_nl"])
        caption_en = escape(screen["caption_en"], quote=True)
        cards.append(
            '<article class="shot-card">'
            f'{members_picture(screen)}'
            f'<div class="caption"><h3>{"".join(lines)}</h3>'
            f'<p data-en="{caption_en}">{caption}</p></div>'
            "</article>"
        )
    return (
        '<section class="section band" id="platform">'
        '<div class="wrap">'
        '<div class="section-head">'
        '<span class="eyebrow" data-en="Members platform">Ledenplatform</span>'
        '<h2><span data-en="Three screens.">Drie schermen.</span>'
        '<span data-en="One members app.">Eén ledenapp.</span></h2>'
        '<p class="prose" data-en="Courses, the feed and the tools, as they appear in the members platform.">'
        "Courses, de feed en de tools, zoals ze in het ledenplatform staan.</p>"
        "</div>"
        '<div class="showcase" role="region" data-en-label="Members platform screens" aria-label="Schermen van het ledenplatform">'
        + "".join(cards)
        + "</div></div></section>"
    )


def render(meta: dict, body: str) -> str:
    nav = meta.get("nav", "")
    scripts = meta.get("scripts", "")
    parts = []
    names = [s.strip() for s in scripts.split(",") if s.strip()]
    if "form" in names or "pulse" in names:
        parts.append(f'<script src="js/lazy-supabase.min.js?v={V}" defer></script>')
    if "pulse" in names:
        parts.append(f'<script src="js/pulse.min.js?v={V}" defer></script>')
    if "form" in names:
        parts.append(f'<script src="js/form.min.js?v={V}" defer></script>')
    extra = ("\n".join(parts) + "\n") if parts else ""
    if "@@MEMBERS_FEATURES@@" in body:
        body = body.replace("@@MEMBERS_FEATURES@@", members_features())
    canonical = BASE + "/" if meta["file"] == "index.html" else f"{BASE}/{meta['file']}"
    return f"""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#FFFFFF">
<meta name="color-scheme" content="light">
<meta name="description" content="{meta['desc_nl']}">
<meta property="og:site_name" content="Project THP">
<meta property="og:title" content="{meta['title_nl']}">
<meta property="og:description" content="{meta['desc_nl']}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
<meta property="og:locale" content="nl_NL">
<link rel="canonical" href="{canonical}">
<title>{meta['title_nl']}</title>
<link rel="icon" href="assets/brand/thp-mark.svg?v={V}" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v={V}">
<link rel="preload" href="assets/fonts/Urbanist-latin.woff2?v={V}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/ClashDisplay-600.woff2?v={V}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="fonts.min.css?v={V}">
<link rel="stylesheet" href="styles.min.css?v={V}">
<script src="js/boot.min.js?v={V}"></script>
</head>
<body data-title-nl="{meta['title_nl']}" data-title-en="{meta['title_en']}" data-page="{nav}">
<a class="skip" href="#inhoud" data-en="Skip to content">Naar de inhoud</a>
<header class="topbar">
  <div class="wrap nav-row">
    <a class="brand" href="index.html" aria-label="The Heart Pulse, home">
      <span class="logo mark" aria-hidden="true"></span>
      <span class="sr-only">The Heart Pulse</span>
    </a>
    <nav id="site-nav" class="site-nav" data-en-label="Main menu" aria-label="Hoofdmenu">
{nav_html(nav)}
    </nav>
    <div class="top-actions">
      <a class="btn btn-outline desk-only" href="https://truziqscripting.github.io/thp-members/" rel="noopener noreferrer" data-en="Log in">Inloggen</a>
      <a class="btn btn-primary desk-only" href="diensten.html#aanvraag" data-en="Become a member">Word lid</a>
      <button type="button" class="tool" id="lang-toggle" aria-pressed="false" aria-label="EN. Switch to English">EN</button>
      <button type="button" class="tool nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" data-en-label="Open menu" aria-label="Open menu">
        <span class="nav-toggle-bars" aria-hidden="true"></span>
        <span class="sr-only" data-en="Menu">Menu</span>
      </button>
    </div>
  </div>
</header>
<main id="inhoud">
{body}</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <span class="logo word-h footer-logo" role="img" aria-label="The Heart Pulse"></span>
      <p class="slogan">Live the Moment. Embrace the Shock. Feel the Pulse.</p>
    </div>
    <div class="footer-col">
      <p class="footer-label">Platform</p>
      <ul class="footer-links">
        <li><a href="filosofie.html"><span data-en="Philosophy">Filosofie</span></a></li>
        <li><a href="academy.html">THP Academy</a></li>
        <li><a href="lifestyle.html">THP Lifestyle</a></li>
        <li><a href="movement.html">THP Movement</a></li>
        <li><a href="apparel.html">THP Apparel</a></li>
        <li><a href="diensten.html"><span data-en="Offerings">Diensten</span></a></li>
      </ul>
    </div>
    <div class="footer-col">
      <p class="footer-label" data-en="Members">Leden</p>
      <ul class="footer-links">
        <li><a href="https://truziqscripting.github.io/thp-members/" rel="noopener noreferrer" data-en="Log in">Inloggen</a></li>
        <li><a href="diensten.html#aanvraag" data-en="Become a member">Word lid</a></li>
        <li><a href="https://www.instagram.com/projectthp/" rel="noopener noreferrer">Instagram @projectthp</a></li>
        <li><span data-en="Contact">Contact</span>: <span data-contact-slot data-en="on request">op aanvraag</span></li>
      </ul>
    </div>
  </div>
</footer>
<script src="config.js?v={V}"></script>
<script src="js/site.min.js?v={V}" defer></script>
{extra}</body>
</html>
"""


def minify_css(text: str) -> str:
    import re
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s*([{}:;,])\s*", r"\1", text)
    return text.strip() + "\n"


def minify_js():
    import shutil
    import subprocess
    for name in ("boot", "site", "pulse", "form", "lazy-supabase"):
        src = ROOT / "js" / f"{name}.js"
        dest = ROOT / "js" / f"{name}.min.js"
        terser = shutil.which("terser")
        cmd = ["npx", "--yes", "terser", str(src), "-c", "-m", "--comments", "false", "-o", str(dest)]
        if terser:
            cmd = [terser, str(src), "-c", "-m", "--comments", "false", "-o", str(dest)]
        result = subprocess.run(cmd, check=False)
        if result.returncode != 0 or not dest.exists():
            dest.write_text(src.read_text(encoding="utf-8"), encoding="utf-8")
            print("kept", dest.name)
        else:
            print("min", dest.name)


def main():
    from build_members import build
    build()
    (ROOT / "styles.min.css").write_text(minify_css((ROOT / "styles.css").read_text(encoding="utf-8")), encoding="utf-8")
    (ROOT / "fonts.min.css").write_text(minify_css((ROOT / "fonts.css").read_text(encoding="utf-8")), encoding="utf-8")
    print("min css")
    minify_js()
    for path in sorted(SRC.glob("*.html")):
        meta, body = parse(path.read_text(encoding="utf-8"))
        meta["file"] = meta.get("file", path.name)
        out = ROOT / meta["file"]
        out.write_text(render(meta, body), encoding="utf-8")
        print("wrote", out.name)


if __name__ == "__main__":
    main()
