#!/usr/bin/env python3
"""Wrap src/pages fragments in the shared THP document shell."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src" / "pages"
BASE = "https://truziqscripting.github.io/thp-website"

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
        '    <a class="nav-login" href="https://truziqscripting.github.io/thp-members/" data-en="Log in for members">Log in voor leden</a>'
    )
    return "\n".join(parts)


def render(meta: dict, body: str) -> str:
    nav = meta.get("nav", "")
    scripts = meta.get("scripts", "")
    parts = []
    names = [s.strip() for s in scripts.split(",") if s.strip()]
    if "form" in names or "pulse" in names:
        parts.append('<script src="vendor/supabase-2.120.0.js"></script>')
    if "pulse" in names:
        parts.append('<script src="js/pulse.js"></script>')
    if "form" in names:
        parts.append('<script src="js/form.js"></script>')
    extra = ("\n".join(parts) + "\n") if parts else ""
    canonical = BASE + "/" if meta["file"] == "index.html" else f"{BASE}/{meta['file']}"
    return f"""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#FFFFFF">
<meta name="description" content="{meta['desc_nl']}">
<meta property="og:title" content="{meta['title_nl']}">
<meta property="og:description" content="{meta['desc_nl']}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
<meta property="og:locale" content="nl_NL">
<link rel="canonical" href="{canonical}">
<title>{meta['title_nl']}</title>
<link rel="icon" href="assets/brand/thp-mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/Urbanist-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/ClashDisplay-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="styles.css">
<script src="js/boot.js"></script>
</head>
<body data-title-nl="{meta['title_nl']}" data-title-en="{meta['title_en']}" data-page="{nav}">
<a class="skip" href="#inhoud" data-en="Skip to content">Naar de inhoud</a>
<header class="topbar">
  <a class="brand" href="index.html" aria-label="The Heart Pulse, home">
    <span class="logo mark" aria-hidden="true"></span>
    <span class="sr-only">The Heart Pulse</span>
  </a>
  <div class="top-actions">
    <a class="tool leden-link" href="https://truziqscripting.github.io/thp-members/" data-en-label="Log in for members" aria-label="Log in voor leden"><span data-en="Members">Leden</span></a>
    <button type="button" class="tool" id="lang-toggle" aria-pressed="false" aria-label="Switch to English">EN</button>
    <button type="button" class="tool" id="theme-toggle" aria-pressed="false" aria-label="Schakel naar donker">Donker</button>
    <button type="button" class="tool nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" data-en-label="Open menu" aria-label="Open menu">
      <span class="nav-toggle-bars" aria-hidden="true"></span>
      <span class="sr-only" data-en="Menu">Menu</span>
    </button>
  </div>
  <nav id="site-nav" class="site-nav" data-en-label="Main menu" aria-label="Hoofdmenu">
{nav_html(nav)}
  </nav>
</header>
<main id="inhoud">
{body}</main>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <span class="logo word-h footer-logo" role="img" aria-label="The Heart Pulse"></span>
      <p class="slogan">Live the Moment. Embrace the Shock. Feel the Pulse.</p>
    </div>
    <p data-en="Copy follows Official Master Overview V3.0 (30 November 2026), the THP Content System V3 and the project notes on the courses.">Tekst volgt Official Master Overview V3.0 (30 november 2026), THP Content System V3 en de projectnotities over de courses.</p>
    <div>
      <p><span data-en="Contact">Contact</span>: <span data-contact-slot data-en="on request">op aanvraag</span></p>
      <p><a href="https://www.instagram.com/project.thp/">Instagram</a> · @project.thp</p>
      <p><a href="https://www.tiktok.com/@project.thp">TikTok</a> · @project.thp</p>
    </div>
  </div>
</footer>
<script src="config.js"></script>
<script src="js/site.js"></script>
{extra}</body>
</html>
"""


def main():
    for path in sorted(SRC.glob("*.html")):
        meta, body = parse(path.read_text(encoding="utf-8"))
        meta["file"] = meta.get("file", path.name)
        out = ROOT / meta["file"]
        out.write_text(render(meta, body), encoding="utf-8")
        print("wrote", out.name)


if __name__ == "__main__":
    main()
