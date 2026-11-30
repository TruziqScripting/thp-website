#!/usr/bin/env python3
"""Turn assets/members-src PNGs into sized WebP and AVIF files.

The list of screens lives in assets/members/manifest.json.
Replace a PNG, keep the same file name, then run this script
(or python3 scripts/render_pages.py, which calls it).
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "assets" / "members" / "manifest.json"
SRC = ROOT / "assets" / "members-src"
OUT = ROOT / "assets" / "members"


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def build():
    spec = json.loads(MANIFEST.read_text())
    frame_h = int(spec["cropHeight"])
    widths = [int(w) for w in spec["widths"]]
    OUT.mkdir(parents=True, exist_ok=True)
    for screen in spec["screens"]:
        if screen.get("enabled") is False:
            continue
        src = SRC / screen["file"]
        if not src.exists():
            raise SystemExit(f"missing screenshot: {src}")
        crop_h = int(screen.get("cropHeight", frame_h))
        for width in widths:
            vf = f"crop=780:min({crop_h}\\,ih):0:0,pad=780:{frame_h}:0:0:white,scale={width}:-2"
            stem = OUT / f"{screen['id']}-{width}"
            run([
                "ffmpeg", "-y", "-i", str(src), "-vf", vf,
                "-c:v", "libwebp", "-quality", "64", f"{stem}.webp",
            ])
            run([
                "ffmpeg", "-y", "-i", str(src), "-vf", vf,
                "-c:v", "libsvtav1", "-preset", "10", "-crf", "38",
                "-still-picture", "1", f"{stem}.avif",
            ])
    shown = [s for s in spec["screens"] if s.get("enabled") is not False]
    print(f"members {len(shown)} screens")


if __name__ == "__main__":
    build()
