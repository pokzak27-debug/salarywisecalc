"""Build the Netlify site and fingerprint its own static assets."""

import hashlib
from pathlib import Path
import re
import shutil


ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
ASSETS = ("style.css", "script.js", "home-analytics.js", "js/salary-helper.js")


def build():
    if DIST.exists():
        shutil.rmtree(DIST)
    (DIST / "assets/v").mkdir(parents=True)

    styles = (ROOT / "style.css").read_text(encoding="utf-8")
    urls = {}
    for name in ASSETS:
        data = (ROOT / name).read_bytes()
        digest = hashlib.sha256(data).hexdigest()[:12]
        stem = Path(name).stem
        suffix = Path(name).suffix
        url = f"assets/v/{stem}.{digest}{suffix}"
        (DIST / url).write_bytes(data)
        (DIST / name).parent.mkdir(parents=True, exist_ok=True)
        (DIST / name).write_bytes(data)
        urls[name] = f"/{url}"

    for page in sorted(ROOT.glob("*.html")):
        html = page.read_text(encoding="utf-8")
        if page.name == "index.html":
            html, count = re.subn(
                r'<link rel="stylesheet" href="style\.css(?:\?[^"]+)?"\s*>',
                lambda match: f"<style>\n{styles}</style>",
                html,
                count=1,
            )
            if count != 1:
                raise ValueError("Expected exactly one stylesheet in index.html")

        for name, url in urls.items():
            html = re.sub(r'(["\'])' + re.escape(name) + r"(?:\?[^\"']+)?\1", f'"{url}"', html)

        (DIST / page.name).write_text(html, encoding="utf-8")

    for name in ("ads.txt", "robots.txt", "sitemap.xml", "favicon.svg", "apple-touch-icon.svg"):
        shutil.copyfile(ROOT / name, DIST / name)


if __name__ == "__main__":
    build()
