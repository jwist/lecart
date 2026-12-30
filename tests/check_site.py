"""Static checks on the built site (site/public). Prints PASS/FAIL per check, and WARN for
things to look at that do not fail the run (weight, sizes, HTML errors, duplicate titles, banners).

  uv run --quiet --no-project --with beautifulsoup4 --with html5lib --with pillow python -I tests/check_site.py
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
    results.append((name, "PASS" if ok else "FAIL", detail))


def warn(name, found, detail=""):
    """A check that only warns: printed as WARN when it finds something, never fails the run."""
    results.append((name, "WARN" if found else "PASS", detail))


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
n_md = len([f for f in (Path(__file__).resolve().parent.parent / "site/content/articles").rglob("*.md") if f.name != "_index.md"])
check("every article built (one per file of content/articles/)", len(arts) == n_md, f"{len(arts)} pages, {n_md} files")
check("redirects: 34 speakers, /politique-de-cookies/, /accueil/, /ers-cery-2/, /les-mentions-legales/, /category/intervenants/, /category/affaire-en-cours/, /category/affaires/, /category/non-classe/",
      len(redirects) == 42, f"{len(redirects)} redirect pages")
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

# 7b. no script written into a page: the security policy (head.html, script-src 'self') blocks it without a word
#     (the old-address redirect of the 404 page stopped working that way after the audit). JSON-LD is data, allowed.
inline = sorted({f"{f.relative_to(PUB)}: {'<script>' if t.name == 'script' else t.name + ' ' + a}"
                 for f, s in pages.items()
                 for t in s.find_all(True)
                 for a in ([None] if t.name == "script" and not t.get("src") and t.get("type") not in ("application/ld+json", "application/json") else [k for k in t.attrs if k.startswith("on")])})
check("no script or onclick written into a page (blocked by the security policy)", not inline, "\n      ".join(inline[:20]))

# 8. third-party hosts the pages load or link to
loads = {h: k for h, k in ext_hosts.items() if any(not x.startswith("a[") for x in k)}
check("third-party resources loaded by pages (expected: Infomaniak newsletter, GoatCounter's script on published builds, Google's calendar view on the Agenda page; forms/calendar data go to the mock here)",
      set(loads) <= {"newsletter.infomaniak.com", "127.0.0.1:8788", "calendar.google.com", "gc.zgo.at"} | ({"script.google.com"} if PREVIEW else set()), ", ".join(f"{h} ({','.join(sorted(k))})" for h, k in loads.items()))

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

# ---- weight, sizes and validity (audit PERF-19, VIS-01): warnings, except the form endpoint
import html5lib
from PIL import Image

# what pages show or link to, to tell used files from files only copied into the build
used = set()
for f, s in real.items():
    for e in s.find_all(["img", "source", "video", "a", "meta"]):
        for attr in ("src", "poster", "href", "content"):
            if e.get(attr):
                used.add(unquote(urlparse(e[attr]).path))
        for part in (e.get("srcset") or "").split(","):
            if part.strip():
                used.add(unquote(urlparse(part.split()[0]).path))
used_files = {url_to_file(u) for u in used if u.startswith(BASE)}


def ko(n):
    return f"{n / 1e3:.0f} KB" if n < 1e6 else f"{n / 1e6:.1f} MB"


# 17. heavy files: a picture over 300 KB, a PDF over 3 MB
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".tif", ".tiff", ".bmp"}
heavy_img = sorted(((f.stat().st_size, f) for f in PUB.rglob("*") if f.suffix.lower() in IMG_EXT and f.stat().st_size > 300_000), reverse=True)
heavy_pdf = sorted(((f.stat().st_size, f) for f in PUB.rglob("*") if f.suffix.lower() == ".pdf" and f.stat().st_size > 3_000_000), reverse=True)
def _lines(lst, n=12):
    return [f"{ko(z)}  {f.relative_to(PUB)}{'  (used by a page)' if f in used_files else ''}" for z, f in lst[:n]]
warn("pictures under 300 KB, PDFs under 3 MB (audit PERF-19)", heavy_img or heavy_pdf,
     f"{len(heavy_img)} pictures over 300 KB ({sum(f in used_files for _, f in heavy_img)} used by a page, {ko(sum(z for z, _ in heavy_img))} in all); "
     f"{len(heavy_pdf)} PDFs over 3 MB ({sum(f in used_files for _, f in heavy_pdf)} linked)"
     + "".join("\n      " + x for x in _lines(heavy_img) + _lines(heavy_pdf)))

# 18. <img> without width and height (the page jumps while pictures load)
nodim = defaultdict(set)
for f, s in real.items():
    for i in s.find_all("img"):
        if not (i.get("width") and i.get("height")):
            nodim[i.get("src")].add(str(f.relative_to(PUB)))
n_tags = sum(1 for s in real.values() for i in s.find_all("img") if not (i.get("width") and i.get("height")))
worst = sorted(nodim.items(), key=lambda kv: -len(kv[1]))
warn("every <img> has width and height (audit PERF-19)", n_tags,
     f"{n_tags} tags, {len(nodim)} different pictures, on {len(set().union(*nodim.values())) if nodim else 0} pages"
     + "".join(f"\n      {len(v):3d} pages  {k}" for k, v in worst[:12]))

# 19. HTML parse errors (html5lib, the parser browsers follow)
parse_err, err_kinds = {}, defaultdict(int)
for f in real:
    parser = html5lib.HTMLParser(strict=False)
    parser.parse(f.read_bytes(), likely_encoding="utf-8")
    if parser.errors:
        parse_err[str(f.relative_to(PUB))] = parser.errors
        for _pos, code, _data in parser.errors:
            err_kinds[code] += 1
warn("HTML parses without errors (html5lib; audit PERF-19)", parse_err,
     f"{sum(len(v) for v in parse_err.values())} errors on {len(parse_err)} pages; kinds: "
     + ", ".join(f"{k} {n}" for k, n in sorted(err_kinds.items(), key=lambda kv: -kv[1]))
     + "".join(f"\n      {len(v):3d}  {k}: {v[0][1]} {v[0][2] or ''} (line {v[0][0][0]})" for k, v in sorted(parse_err.items(), key=lambda kv: -len(kv[1]))[:12]))

# 20. one <title> per page (search results and tabs tell pages apart by it)
by_title = defaultdict(list)
for f, s in real.items():
    if s.title and s.title.string:
        by_title[s.title.string.strip()].append(str(f.relative_to(PUB)).replace("index.html", ""))
dups = {t: v for t, v in by_title.items() if len(v) > 1}
warn("no two pages share a <title> (audit PERF-19)", dups,
     f"{len(dups)} titles on {sum(len(v) for v in dups.values())} pages"
     + "".join(f"\n      {len(v)}× « {t} »: {', '.join(sorted(v)[:4])}{' …' if len(v) > 4 else ''}" for t, v in sorted(dups.items(), key=lambda kv: -len(kv[1]))[:12]))

# 21. no form without a destination, except in a local preview (poc against the mock, hugo server):
# the build is local when the home page's canonical address is on this machine (baseURL of config/poc)
_home = real.get(PUB / "index.html")
_canon = _home.select_one('link[rel="canonical"]') if _home else None
LOCAL = bool(_canon) and urlparse(_canon.get("href", "")).hostname in ("localhost", "127.0.0.1")
empty_forms = sorted({str(f.relative_to(PUB)).replace("index.html", "") or "/" for f, s in real.items()
                      for fo in s.find_all("form") if not (fo.get("action") or "").strip()})
if LOCAL:
    check("every form has a destination (not enforced in a local preview)", True,
          f"local build; {len(empty_forms)} pages with an empty form[action]" + (": " + ", ".join(empty_forms) if empty_forms else ""))
else:
    check("every form has a destination (form[action] not empty; audit PERF-05/PERF-19)", not empty_forms, ", ".join(empty_forms))

# 22. banners: every source in site/assets/ciels/ at least 2000 px wide (audit VIS-01: smaller ones blur on wide screens)
SITE = Path(__file__).resolve().parent.parent / "site"
small, unread = [], []
_ciels = (SITE / "data" / "ciels.yaml").read_text()
for cle, fichier in re.findall(r"^\s*-\s*cle:\s*(\S+)\s*\n(?:\s+(?!-)\S.*\n)*?\s+fichier:\s*(\S+)", _ciels, re.M):
    src = SITE / "assets" / "ciels" / fichier
    if fichier.startswith("/") or not src.exists():   # an upload (/uploads/...) is not a sky of the bank
        continue
    try:
        with Image.open(src) as im:
            if im.width < 2000:
                small.append((im.width, cle, fichier, im.height))
    except OSError:
        unread.append(fichier)
small.sort()
warn("banner skies in data/ciels.yaml are at least 2000 px wide (audit VIS-01)", small or unread,
     f"{len(small)} under 2000 px" + "".join(f"\n      {w:5d}×{h} px  {c} ({fi})" for w, c, fi, h in small)
     + (f"\n      unreadable: {', '.join(unread)}" if unread else ""))

fails = warns = 0
for name, status, detail in results:
    fails += status == "FAIL"
    warns += status == "WARN"
    print(f"{status}  {name}")
    if detail:
        print("      " + detail)
print(f"\n{len(results)} checks: {len(results) - fails - warns} pass, {warns} warn, {fails} fail")
sys.exit(1 if fails else 0)
