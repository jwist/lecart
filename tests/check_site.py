"""Static checks on the built site (site/public). Prints PASS/FAIL per check.

  uv run --with beautifulsoup4 python -I tests/check_site.py
"""
import re
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse, unquote

from bs4 import BeautifulSoup

# Optional: --dir <built site> --base <sub-folder>, e.g. a Pages build with --base /lecart/
_args = sys.argv[1:]
PUB = Path(_args[_args.index("--dir") + 1]).resolve() if "--dir" in _args else Path(__file__).resolve().parent.parent / "site" / "public"
BASE = _args[_args.index("--base") + 1] if "--base" in _args else "/"
PREVIEW = BASE != "/"   # the GitHub Pages preview: noindex, real form handler, own host
results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))


pages = {}
for f in PUB.rglob("*.html"):
    if "pagefind" in f.parts:   # the search index, not a page
        continue
    pages[f] = BeautifulSoup(f.read_text(), "html.parser")
redirects = {f: s for f, s in pages.items() if s.select_one('meta[http-equiv="refresh"]')}
real = {f: s for f, s in pages.items() if f not in redirects}


def url_to_file(path):
    if not path.startswith(BASE):          # a link that lost (or never had) the sub-folder
        return PUB / "__missing_base__"
    p = PUB / unquote(path[len(BASE):]).lstrip("/")
    if p.is_dir() or path.endswith("/"):
        p = p / "index.html"
    return p


ids = {f: {e["id"] for e in s.select("[id]")} for f, s in real.items()}

# 1. counts
arts = [f for f, s in real.items() if s.select_one("article.article, article.publication")]
check("33 articles built", len(arts) == 33, f"{len(arts)}")
check("redirects: 34 speakers, /politique-de-cookies/, /accueil/, /ers-cery-2/, /les-mentions-legales/, /category/intervenants/, /category/affaire-en-cours/",
      len(redirects) == 40, f"{len(redirects)} redirect pages")
# the old event addresses are real pages again, one per entry of data/rencontres.yaml
evts = sorted(f.parent.name for f in real if f.parent.parent.name == "event")
check("8 old events have their page at /event/<slug>/", len(evts) >= 8 and all(real[PUB / "event" / e / "index.html"].select_one(".rencontre") for e in evts), f"{len(evts)}: {', '.join(evts)}")

# 2. internal links, anchors and assets
broken, bad_anchor, ext_hosts = [], [], defaultdict(set)
for f, s in real.items():
    page = BASE + str(f.relative_to(PUB)).replace("index.html", "")
    for tag, attr in (("a", "href"), ("img", "src"), ("link", "href"), ("script", "src"), ("video", "src"), ("video", "poster"), ("form", "action")):
        for e in s.find_all(tag):
            u = e.get(attr)
            if not u or u.startswith(("mailto:", "tel:", "javascript:", "data:", "webcal:")):
                continue
            pu = urlparse(u)
            if pu.scheme in ("http", "https") and pu.netloc not in ("localhost:8090", "jwist.github.io"):
                ext_hosts[pu.netloc].add(f"{tag}[{attr}]")
                continue
            path = pu.path or page
            target = url_to_file(path)
            if not target.exists():
                broken.append(f"{page} → {u}")
                continue
            if pu.fragment and tag == "a" and target in ids and pu.fragment not in ids[target]:
                bad_anchor.append(f"{page} → {u}")
check("no broken internal links or missing files", not broken, "\n      ".join(sorted(set(broken))[:30]))
# links that are already broken on the live site (the target never had this anchor)
LIVE_BUGS = ("/association/#bio-catherine-favre", "/association/#bio-elix-kordo")
known = sorted({b for b in bad_anchor if b.endswith(LIVE_BUGS)})
check("all #anchors exist on their target page", not [b for b in bad_anchor if not b.endswith(LIVE_BUGS)],
      "\n      ".join(sorted(set(bad_anchor) - set(known))))
check("(info) anchors already broken on the live site, left as found", True, "\n      ".join(known))

# 3. redirects land somewhere real
bad_redir = []
for f, s in redirects.items():
    tgt = re.search(r"url=(.+)", s.select_one('meta[http-equiv="refresh"]')["content"]).group(1)
    pu = urlparse(tgt)
    tf = url_to_file(pu.path)
    if not tf.exists() or (pu.fragment and pu.fragment not in ids.get(tf, set())):
        bad_redir.append(f"{f.relative_to(PUB)} → {tgt}")
check("every old address redirects to an existing page/anchor", not bad_redir, "\n      ".join(bad_redir))

# 4. nothing left over from WordPress, no unrendered shortcodes
left = []
for f, s in real.items():
    t = f.read_text()
    for pat in (r"lecart\.ch/wp-", r"(href|src)=[\"']?/wp-", r"elementor", r"\{\{[<%]", r"HAHAHUGO"):
        if re.search(pat, t):
            left.append(f"{f.relative_to(PUB)}: {pat}")
check("no WordPress/Elementor leftovers or raw shortcodes", not left, "\n      ".join(left[:20]))

# 5. SEO basics on every page
seo = []
for f, s in real.items():
    n = str(f.relative_to(PUB))
    if s.html.get("lang") != "fr-CH": seo.append(f"{n}: lang")
    if not (s.title and s.title.string and s.title.string.strip()): seo.append(f"{n}: <title>")
    for sel in ('meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:title"]', 'meta[property="og:image"]'):
        if not s.select_one(sel): seo.append(f"{n}: {sel}")
    if len(s.find_all("h1")) != 1: seo.append(f"{n}: {len(s.find_all('h1'))} h1")
check("lang, title, description, canonical, Open Graph, one h1 on every page", not seo, "\n      ".join(seo[:30]))

# 6. sitemap, robots, RSS
sm = ET.parse(PUB / "sitemap.xml").getroot()
locs = [e.text for e in sm.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
check("sitemap lists pages but not redirects or the search page",
      len(locs) > 40 and not any(x.endswith(("/marc-boivin/", "/recherche/")) for x in locs), f"{len(locs)} URLs")
_robots = (PUB / "robots.txt").read_text() if (PUB / "robots.txt").exists() else ""
if PREVIEW:
    check("robots.txt keeps search engines out of the preview", "Disallow: /\n" in _robots + "\n", _robots.strip().replace("\n", " | "))
else:
    check("robots.txt points crawlers at the sitemap", "Sitemap" in _robots, _robots.strip().replace("\n", " | "))
rss = ET.parse(PUB / "index.xml").getroot()
check("RSS feed is valid XML with items", len(rss.findall(".//item")) > 0, f"{len(rss.findall('.//item'))} items")

# 7. images have alt attributes
noalt = [f"{f.relative_to(PUB)}: {i.get('src')}" for f, s in real.items() for i in s.find_all("img") if i.get("alt") is None]
check("every <img> has an alt attribute", not noalt, "\n      ".join(noalt[:20]))

# 8. third-party hosts the pages load or link to
loads = {h: k for h, k in ext_hosts.items() if any(not x.startswith("a[") for x in k)}
check("third-party resources loaded by pages (expected: Infomaniak newsletter, Google's calendar view on the Agenda page; forms/calendar data go to the mock here)",
      set(loads) <= {"newsletter.infomaniak.com", "127.0.0.1:8788", "calendar.google.com"} | ({"script.google.com"} if PREVIEW else set()), ", ".join(f"{h} ({','.join(sorted(k))})" for h, k in loads.items()))

# 9. colour contrast of the text colours used on white / on green
def lum(hexc):
    c = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)
pairs = {"body text #3f4449 on white": ("#3f4449", "#ffffff"), "links/buttons #2e7d59 on white": ("#2e7d59", "#ffffff"),
         "white on button #2e7d59": ("#ffffff", "#2e7d59"), "headings #54595F on white": ("#54595F", "#ffffff"),
         "live site text #7A7A7A on white (for comparison)": ("#7A7A7A", "#ffffff")}
txt = "; ".join(f"{k}: {ratio(*v):.2f}" for k, v in pairs.items())
check("WCAG AA contrast (≥ 4.5) for the new colours", all(ratio(*v) >= 4.5 for k, v in pairs.items() if "comparison" not in k), txt)

# 10. size
size = sum(f.stat().st_size for f in PUB.rglob("*") if f.is_file())
html_size = sum(f.stat().st_size for f in pages)
check("site size", True, f"{size/1e6:.0f} MB total, of which HTML {html_size/1e6:.1f} MB; {len(real)} pages")

w = max(len(r[0]) for r in results)
fails = 0
for name, ok, detail in results:
    fails += not ok
    print(f"{'PASS' if ok else 'FAIL'}  {name}")
    if detail:
        print("      " + detail)
sys.exit(1 if fails else 0)
