#!/usr/bin/env python3
"""Wrap src/pages fragments in the shared THP document shell."""
import base64
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src" / "pages"
BASE = "https://truziqscripting.github.io/thp-website"
V = "28"
MEMBERS = "https://truziqscripting.github.io/thp-members/"

NAV = [
    ("home", "index.html", "Home", "Home"),
    ("filosofie", "filosofie.html", "Filosofie", "Philosophy"),
    ("academy", "academy.html", "Academy", "Academy"),
    ("lifestyle", "lifestyle.html", "Lifestyle", "Lifestyle"),
    ("movement", "movement.html", "Movement", "Movement"),
    ("diensten", "diensten.html", "Diensten", "Offerings"),
    ("apparel", "apparel.html", "Apparel", "Apparel"),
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


def shop_lcp() -> str:
    import json
    path = ROOT / "assets" / "shop-products.json"
    rows = json.loads(path.read_text(encoding="utf-8"))
    live = [row for row in rows if row.get("published") is not False and row.get("images")]
    live.sort(key=lambda row: (row.get("sort") or 0, row.get("name") or ""))
    if not live:
        return ""
    src = live[0]["images"][0]
    if isinstance(src, str) and src.startswith("assets/") and "?" not in src:
        return f"{src}?v={V}"
    return src if isinstance(src, str) else ""


def nav_html(current: str) -> str:
    parts = []
    for key, href, nl, en in NAV:
        current_attr = ' aria-current="page"' if key == current else ""
        extra = ""
        if key == "apparel":
            extra = ' class="nav-fashion"'
            label = 'Apparel<small data-en="Fashion line">Fashion-lijn</small>'
        elif nl == en:
            label = nl
        else:
            label = f'<span data-en="{en}">{nl}</span>'
        parts.append(f'    <a href="{href}" data-nav="{key}"{extra}{current_attr}>{label}</a>')
    parts.append(
        f'    <a class="nav-login" href="{MEMBERS}" rel="noopener noreferrer" data-en="Log in">Inloggen</a>'
    )
    parts.append(
        '    <a class="nav-apply" href="apply.html">Apply Now</a>'
    )
    return "\n".join(parts)


def render_redirect(meta: dict, body: str) -> str:
    target = meta.get("redirect", "apparel.html#shop")
    canonical = f"{BASE}/apparel.html"
    desc = meta.get("desc_nl", "")
    title = meta["title_nl"]
    return f"""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="description" content="{desc}">
<title>{title}</title>
<script src="js/shop-redirect.min.js?v={V}"></script>
<meta http-equiv="refresh" content="0; url={target}">
<link rel="canonical" href="{canonical}">
<style>
html,body{{margin:0;background:#000000;color:#FFFFFF;font:16px/1.5 system-ui,sans-serif}}
body{{min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center}}
a{{color:#FFFFFF}}
</style>
</head>
<body>
{body}</body>
</html>
"""


def render(meta: dict, body: str) -> str:
    if meta.get("redirect"):
        return render_redirect(meta, body)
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
    if "shop" in names:
        parts.append(f'<script src="js/shop.min.js?v={V}" defer></script>')
    extra = ("\n".join(parts) + "\n") if parts else ""
    lcp = meta.get("lcp", "")
    if meta.get("file") == "apparel.html" and not lcp:
        lcp = shop_lcp()
    lcp_attrs = ""
    if meta.get("lcp_srcset"):
        lcp_attrs += f' imagesrcset="{meta["lcp_srcset"]}"'
    if meta.get("lcp_sizes"):
        lcp_attrs += f' imagesizes="{meta["lcp_sizes"]}"'
    lcp_tag = f'<link rel="preload" as="image" href="{lcp}"{lcp_attrs} fetchpriority="high">\n' if lcp else ""
    canonical = BASE + "/" if meta["file"] == "index.html" else f"{BASE}/{meta['file']}"
    boot = (ROOT / "js" / "boot.min.js").read_text(encoding="utf-8").strip()
    boot_hash = base64.b64encode(hashlib.sha256(boot.encode("utf-8")).digest()).decode("ascii")
    html = f"""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-{boot_hash}'; style-src 'self'; font-src 'self'; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
<meta name="description" content="{meta['desc_nl']}">
<meta property="og:site_name" content="Project THP">
<meta property="og:title" content="{meta['title_nl']}">
<meta property="og:description" content="{meta['desc_nl']}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canonical}">
<meta property="og:locale" content="nl_NL">
<link rel="canonical" href="{canonical}">
<title>{meta['title_nl']}</title>
<link rel="icon" href="icons/favicon-32.png?v={V}" type="image/png" sizes="32x32">
<link rel="icon" href="assets/brand/thp-mark.svg?v={V}" type="image/svg+xml">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v={V}">
{lcp_tag}<link rel="preload" href="assets/fonts/Urbanist-latin.woff2?v={V}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/ClashDisplay-600.woff2?v={V}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/ClashDisplay-500.woff2?v={V}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.min.css?v={V}">
<script>__BOOT__</script>
<script src="config.js?v={V}" defer></script>
<script src="js/site.min.js?v={V}" defer></script>
{extra}</head>
<body data-title-nl="{meta['title_nl']}" data-title-en="{meta['title_en']}" data-page="{nav}">
<a class="skip" href="#inhoud" data-en="Skip to content">Naar de inhoud</a>
<header class="topbar">
  <div class="nav-row">
    <a class="brand" href="index.html" aria-label="The Heart Pulse, home">
      <span class="logo mark" aria-hidden="true"></span>
      <span class="sr-only">The Heart Pulse</span>
    </a>
    <nav id="site-nav" class="site-nav" data-en-label="Main menu" aria-label="Hoofdmenu">
{nav_html(nav)}
    </nav>
    <div class="top-actions">
      <a class="text-link desk-only" href="{MEMBERS}" rel="noopener noreferrer" data-en="Log in">Inloggen</a>
      <a class="btn btn-primary top-apply" href="apply.html">Apply Now</a>
      <button type="button" class="lang-toggle" id="lang-toggle" aria-pressed="false" aria-label="NL / EN. Switch to English">
        <span class="lang-nl">NL</span>
        <span class="lang-sep" aria-hidden="true">/</span>
        <span class="lang-en">EN</span>
      </button>
      <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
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
      <p class="footer-label" data-en="Three pillars">Drie pijlers</p>
      <ul class="footer-links">
        <li><a href="academy.html">THP Academy</a></li>
        <li><a href="lifestyle.html">THP Lifestyle</a></li>
        <li><a href="movement.html">THP Movement</a></li>
      </ul>
      <p class="footer-label footer-label-next" data-en="Fashion line">Fashion-lijn</p>
      <ul class="footer-links">
        <li><a href="apparel.html">THP Apparel</a></li>
      </ul>
      <p class="footer-label footer-label-next">Platform</p>
      <ul class="footer-links">
        <li><a href="index.html">Home</a></li>
        <li><a href="filosofie.html"><span data-en="Philosophy">Filosofie</span></a></li>
        <li><a href="diensten.html"><span data-en="Offerings">Diensten</span></a></li>
      </ul>
    </div>
    <div class="footer-col">
      <p class="footer-label" data-en="Members">Leden</p>
      <ul class="footer-links">
        <li><a href="{MEMBERS}" rel="noopener noreferrer" data-en="Log in">Inloggen</a></li>
        <li><a href="apply.html">Apply Now</a></li>
        <li><a href="https://www.instagram.com/projectthp/" rel="noopener noreferrer">Instagram @projectthp</a></li>
        <li><span data-en="Contact">Contact</span>: <span data-contact-slot><a href="apply.html">Apply Now</a></span></li>
      </ul>
    </div>
  </div>
</footer>
</body>
</html>
"""
    return html.replace("__BOOT__", boot)


def minify_css(text: str) -> str:
    import re
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s*([{}:;,])\s*", r"\1", text)
    return text.strip() + "\n"


def minify_js():
    import shutil
    import subprocess
    for name in ("boot", "site", "pulse", "form", "lazy-supabase", "shop", "shop-redirect"):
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
    fonts = minify_css((ROOT / "fonts.css").read_text(encoding="utf-8"))
    styles = minify_css((ROOT / "styles.css").read_text(encoding="utf-8"))
    (ROOT / "fonts.min.css").write_text(fonts, encoding="utf-8")
    (ROOT / "styles.min.css").write_text(fonts + styles, encoding="utf-8")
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
