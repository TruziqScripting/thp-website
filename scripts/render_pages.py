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
    extra = ""
    if "form" in scripts.split(","):
        extra = """<script src="config.js"></script>
<script src="vendor/supabase-2.120.0.js"></script>
<script src="js/form.js"></script>
"""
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
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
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
  <a class="brand" href="index.html">
    <span class="logo mark" aria-hidden="true"></span>
    <span class="logo word" aria-hidden="true"></span>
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
      <p class="footer-brand">Project THP · The Heart Pulse</p>
      <p class="slogan">Live the Moment. Embrace the Shock. Feel the Pulse.</p>
    </div>
    <p data-en="Copy follows Official Master Overview V3.0 (30 November 2026) and the THP Content System V3. Anything those documents do not state is marked as a placeholder.">Tekst volgt Official Master Overview V3.0 (30 november 2026) en THP Content System V3. Wat die documenten niet vermelden, staat als placeholder.</p>
    <div>
      <p><span data-en="Contact">Contact</span>: <span data-contact-slot data-en="not published yet">nog niet gepubliceerd</span></p>
      <p data-en="Instagram, TikTok, the website, the community platform and the Academy platform are the named channels. No handles or profile links are in the documents.">Instagram, TikTok, de website, het communityplatform en het Academy-platform zijn de genoemde kanalen. Handles of profiellinks staan niet in de documenten.</p>
      <p class="placeholder-block"><span class="ph-label">Placeholder</span> <span data-en="Social profile URLs are not in the source documents.">URL's van sociale profielen staan niet in de brondocumenten.</span></p>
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
