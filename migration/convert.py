"""Convert the WordPress/Elementor export of lecart.ch into Hugo content.

Reads raw/*.json (WP REST API dumps) and writes:
  ../site/content/...         Markdown pages and articles
  ../site/data/intervenants.yaml
  ../site/data/documents.yaml
  out/assets.txt              every /wp-content/uploads/ file the site needs
  out/report.txt              what was converted, skipped or needs a human look

Run:  uv run --with beautifulsoup4 --with markdownify --with pyyaml python -I convert.py
"""
import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import yaml
from bs4 import BeautifulSoup, NavigableString, Tag
from markdownify import markdownify

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
SITE = HERE.parent / "site"
OUT = HERE / "out"
CONTENT = SITE / "content"

UPLOADS = "https://lecart.ch/wp-content/uploads/"
assets: set[str] = set()
report: list[str] = []
widget_count = Counter()

# Pages that are not migrated as they are
SKIP_PAGES = {
    "ers-cery-2": "published test page (content: 'Test')",
    "les-mentions-legales": "empty duplicate of /mentions-legales/",
    "liste-des-breves-biographies-des-intervenants": "rebuilt from data/intervenants.yaml",
}
INTERVENANTS_CAT = 26

posts = json.load(open(RAW / "posts_full.json"))
pages = json.load(open(RAW / "pages_full.json"))
cats = {c["id"]: c for c in json.load(open(RAW / "cats.json"))}
post_cats_by_url = {p["link"]: [cats[c]["slug"] for c in p["categories"]] for p in posts}
post_cats_by_id = {p["id"]: [cats[c]["slug"] for c in p["categories"]] for p in posts}
# speaker bios become entries of one page: links to /marc-boivin/ go to its anchor
SPEAKERS = {p["slug"] for p in posts if INTERVENANTS_CAT in p["categories"]}
SPEAKER_PAGE = "/liste-des-breves-biographies-des-intervenants/"
# anchors the menu links to but the live site never defined: (page slug, heading text) -> id
HEADING_ANCHORS = {("association", "Les Archives"): "archives"}


# ---------------------------------------------------------------- helpers
def fix_url(u: str) -> str:
    """Make lecart.ch links site-relative and record uploads to download."""
    if not u:
        return u
    u = u.strip()
    if u.startswith(UPLOADS):
        assets.add(u.split("#")[0].split("?")[0])
        return "/uploads/" + u[len(UPLOADS):]
    u = re.sub(r"^https?://(www\.)?lecart\.ch", "", u)
    u = u.replace("/accueil/#", "/#")
    if u == "":
        u = "/"
    m = re.fullmatch(r"/([a-z0-9-]+)/?", u)
    if m and m.group(1) in SPEAKERS:
        u = f"{SPEAKER_PAGE}#{m.group(1)}"
    return u


def clean_text(s: str) -> str:
    s = s.replace("\u00a0", " ").replace("\u202f", " ")
    return re.sub(r"[ \t]+", " ", s).strip()


def md_from_html(fragment: str) -> str:
    soup = BeautifulSoup(fragment, "html.parser")
    for t in soup(["script", "style", "svg"]):
        t.decompose()
    for a in soup.select("a[href]"):
        a["href"] = fix_url(a["href"])
    for i in soup.select("img[src]"):
        if "s.w.org/images/core/emoji" in i["src"] or "emoji" in i.get("class", []):
            i.replace_with(i.get("alt", ""))   # WordPress turns emoji into images; keep the character
            continue
        i["src"] = fix_url(i["src"])
    md = markdownify(str(soup), heading_style="ATX", bullets="-", strip=["span", "div"])
    md = md.replace("\u00a0", " ")
    md = md.replace("****", " ")
    md = re.sub(r"[ \t]+\n", "\n", md)
    md = re.sub(r"\n{3,}", "\n\n", md)
    # headings inside text: demote h1 to h2
    md = re.sub(r"(?m)^# ", "## ", md)
    return md.strip()


def q(s: str) -> str:
    """Quote a value for a shortcode parameter."""
    return '"' + re.sub(r"\s+", " ", clean_text(s)).replace('"', "&quot;") + '"'


def is_widget(el: Tag) -> bool:
    return el.has_attr("data-widget_type")


def is_container(el: Tag) -> bool:
    return el.get("data-element_type") in ("container", "section", "column")


def anchor_id(el: Tag):
    i = el.get("id")
    if i and not i.startswith(("e-n-", "elementor", "form-field", "loop-", "pp-")) and not i.isdigit():
        return i
    return None


def categories_in(el: Tag) -> str:
    """Majority category slug of the posts listed inside a posts/loop widget."""
    c = Counter()
    for a in el.select("a[href]"):
        for slug in post_cats_by_url.get(a["href"], []):
            c[slug] += 1
    for art in el.select("[class*=category-]"):
        for cl in art.get("class", []):
            if cl.startswith("category-"):
                c[cl[len("category-"):]] += 1
    for item in el.select(".e-loop-item"):
        for cl in item.get("class", []):
            m = re.fullmatch(r"post-(\d+)", cl)
            if m:
                for slug in post_cats_by_id.get(int(m.group(1)), []):
                    c[slug] += 1
    return c.most_common(1)[0][0] if c else ""


# ---------------------------------------------------------------- widgets
CARD_TYPES = {"call-to-action.default", "icon-box.default", "image-box.default"}


def card(w: Tag, wt: str) -> str:
    title = text = img = link = ""
    if wt == "call-to-action.default":
        t = w.select_one(".elementor-cta__title"); title = t.get_text(" ", strip=True) if t else ""
        d = w.select_one(".elementor-cta__description"); text = d.get_text(" ", strip=True) if d else ""
        bg = w.select_one(".elementor-cta__bg")
        m = re.search(r"url\(([^)]+)\)", bg.get("style", "")) if bg else None
        img = fix_url(m.group(1)) if m else ""
        a = w.select_one("a[href]"); link = fix_url(a["href"]) if a else ""
    elif wt == "icon-box.default":
        t = w.select_one(".elementor-icon-box-title"); title = t.get_text(" ", strip=True) if t else ""
        d = w.select_one(".elementor-icon-box-description"); text = d.get_text(" ", strip=True) if d else ""
        a = w.select_one("a[href]"); link = fix_url(a["href"]) if a else ""
    else:  # image-box
        t = w.select_one(".elementor-image-box-title"); title = t.get_text(" ", strip=True) if t else ""
        d = w.select_one(".elementor-image-box-description"); text = d.get_text(" ", strip=True) if d else ""
        i = w.select_one("img"); img = fix_url(i["src"]) if i else ""
        a = w.select_one("a[href]"); link = fix_url(a["href"]) if a else ""
    parts = [f"titre={q(title)}"] if title else []
    if text: parts.append(f"texte={q(text)}")
    if img: parts.append(f"image={q(img)}")
    if link: parts.append(f"lien={q(link)}")
    return "{{< carte " + " ".join(parts) + " >}}"


def widget(w: Tag, ctx: dict) -> str:
    wt = w["data-widget_type"]
    widget_count[wt] += 1
    if wt == "heading.default":
        h = w.find(re.compile("^h[1-6]$"))
        txt = clean_text(w.get_text(" ", strip=True))
        if not txt:
            return ""
        if ctx.get("strip_title") and txt.lower() == ctx["strip_title"].lower():
            ctx["strip_title"] = None
            return ""
        level = int(h.name[1]) if h else 3
        level = max(2, level)
        a = w.select_one("a[href]")
        if a:
            txt = f"[{txt}]({fix_url(a['href'])})"
        return "#" * level + " " + txt
    if wt == "text-editor.default":
        inner = w.select_one(".elementor-widget-container") or w
        return md_from_html(inner.decode_contents())
    if wt == "shortcode.default":
        inner = w.select_one(".elementor-shortcode") or w
        for t in inner.select("#cmplz-manage-consent-container, #cmplz-manage-consent-container-nojavascript, .cmplz-manage-consent-container"):
            t.decompose()
        return md_from_html(inner.decode_contents())
    if wt == "button.default":
        a = w.select_one("a")
        if not a or not a.get("href"):
            return ""
        return "{{< bouton lien=" + q(fix_url(a["href"])) + " >}}" + clean_text(a.get_text(" ", strip=True)) + "{{< /bouton >}}"
    if wt == "image.default":
        i = w.select_one("img")
        if not i:
            return ""
        alt = clean_text(i.get("alt", ""))
        md = f"![{alt}]({fix_url(i['src'])})"
        a = w.select_one("a[href]")
        if a:
            md = f"[{md}]({fix_url(a['href'])})"
        cap = w.select_one("figcaption")
        if cap and cap.get_text(strip=True):
            md += "\n*" + clean_text(cap.get_text(" ", strip=True)) + "*"
        return md
    if wt in CARD_TYPES:
        return card(w, wt)
    if wt == "nested-accordion.default":
        out = []
        for d in w.select("details.e-n-accordion-item"):
            title = d.select_one(".e-n-accordion-item-title-text")
            title = clean_text(title.get_text(" ", strip=True)) if title else "…"
            body_el = d.find(lambda t: isinstance(t, Tag) and t.name != "summary" and is_container(t), recursive=False)
            body = walk(body_el, ctx) if body_el else ""
            out.append(f"{{{{% accordeon titre={q(title)} %}}}}\n\n{body}\n\n{{{{% /accordeon %}}}}")
        return "\n\n".join(out)
    if wt == "image-carousel.default":
        imgs = [f"![{clean_text(i.get('alt', ''))}]({fix_url(i['src'])})" for i in w.select("img.swiper-slide-image")]
        return "{{% carrousel %}}\n" + "\n".join(imgs) + "\n{{% /carrousel %}}"
    if wt == "video.default":
        v = w.select_one("video")
        if v:
            return "{{< video src=" + q(fix_url(v["src"])) + (" poster=" + q(fix_url(v["poster"])) if v.get("poster") else "") + " >}}"
        st = json.loads(w.get("data-settings") or "{}")
        m = re.search(r"(?:v=|youtu\.be/)([\w-]{11})", st.get("youtube_url", ""))
        if m:
            poster = fix_url((st.get("image_overlay") or {}).get("url", ""))
            return "{{< youtube-lien id=" + q(m.group(1)) + (" poster=" + q(poster) if poster else "") + " >}}"
        report.append(f"[{ctx['slug']}] video widget not converted: {st}")
        return ""
    if wt in ("posts.cards", "loop-carousel.post"):
        if w.select_one(".type-tribe_events"):
            return '{{< agenda nombre="3" >}}'
        cat = categories_in(w)
        kind = "carrousel" if "carousel" in wt else "grille"
        return "{{< liste-articles categorie=" + q(cat) + " style=" + q(kind) + " >}}"
    if wt == "form.default":
        txt = w.get_text(" ", strip=True)
        if "devenir membre" in txt:
            ftype = "adhesion"
        elif "Parrainer" in txt:
            ftype = "parrainage"
        else:
            ftype = "contact"
        return "{{< formulaire type=" + q(ftype) + " >}}"
    if wt == "html.default":
        if "newsletter.infomaniak.com" in str(w):
            return "{{< newsletter >}}"
        report.append(f"[{ctx['slug']}] custom HTML widget dropped (rebuilt in templates)")
        return ""
    if wt in ("spacer.default", "loop-grid.post", "theme-post-title.default", "theme-post-featured-image.default", "divider.default"):
        return ""
    report.append(f"[{ctx['slug']}] UNHANDLED widget {wt}")
    return md_from_html(str(w))


def walk(el: Tag, ctx: dict) -> str:
    """Walk containers in document order, emitting Markdown blocks."""
    blocks: list[str] = []
    cards: list[str] = []

    def flush():
        if cards:
            blocks.append('<div class="cartes">\n\n' + "\n\n".join(cards) + "\n\n</div>")
            cards.clear()

    for ch in el.children:
        if not isinstance(ch, Tag):
            continue
        aid = anchor_id(ch)
        if aid and aid not in ctx["anchors"]:
            flush()
            ctx["anchors"].add(aid)
            blocks.append(f'<span id="{aid}" class="ancre"></span>')
        if is_widget(ch):
            wt = ch["data-widget_type"]
            out = widget(ch, ctx)
            if wt in CARD_TYPES:
                cards.append(out)
                continue
            flush()
            if out:
                blocks.append(out)
            # loop/carousel widgets hold their own items: never descend into them
        elif ch.name in ("details", "summary"):
            continue
        else:
            flush()
            inner = walk(ch, ctx)
            if inner:
                blocks.append(inner)
    flush()
    return "\n\n".join(b for b in blocks if b.strip())


def tidy_headings(md: str) -> str:
    """Elementor splits one title over several heading widgets.
    Join a heading with the next one when the next starts in lower case.
    In a run of consecutive headings, the ones after the first sit one level below it."""
    out, run_level = [], None
    for b in md.split("\n\n"):
        m = re.fullmatch(r"(#{2,6}) (.+)", b.strip())
        prev = re.fullmatch(r"(#{2,6}) (.+)", out[-1].strip()) if out else None
        if m and prev:
            if m.group(2)[:1].islower():
                out[-1] = f"{prev.group(1)} {prev.group(2)} {m.group(2)}"
                continue
            out.append("#" * min(run_level + 1, 6) + " " + m.group(2))
            continue
        run_level = len(m.group(1)) if m else None
        out.append(b)
    return "\n\n".join(out)


def convert_html(rendered: str, slug: str, title: str) -> str:
    soup = BeautifulSoup(rendered, "html.parser")
    root = soup.select_one("[data-elementor-type]")
    ctx = {"slug": slug, "anchors": set(), "strip_title": title}
    if root is None:
        report.append(f"[{slug}] no Elementor markup, plain conversion")
        return md_from_html(rendered)
    md = walk(root, ctx)
    md = tidy_headings(md)
    # cards that sat in sibling Elementor columns form one grid
    md = re.sub(r'\n\n</div>\n\n<div class="cartes">\n\n', "\n\n", md)
    for (page, heading), aid in HEADING_ANCHORS.items():
        if page == slug:
            md = re.sub(rf"(?m)^(#+ {re.escape(heading)})$", rf"\1 {{#{aid}}}", md)
    md = re.sub(r"\n{3,}", "\n\n", md)
    return md.strip() + "\n"


def front_matter(d: dict) -> str:
    return "---\n" + yaml.safe_dump(d, allow_unicode=True, sort_keys=False, width=1000) + "---\n\n"


def featured(p: dict) -> str:
    try:
        return fix_url(p["_embedded"]["wp:featuredmedia"][0]["source_url"])
    except (KeyError, IndexError, TypeError):
        return ""


def plain(s: str) -> str:
    return clean_text(BeautifulSoup(html.unescape(s), "html.parser").get_text(" "))


# ---------------------------------------------------------------- pages
(CONTENT / "articles").mkdir(parents=True, exist_ok=True)
(SITE / "data").mkdir(parents=True, exist_ok=True)
OUT.mkdir(exist_ok=True)

# old addresses that must keep working (linked from the legal pages, or the old home URL)
PAGE_ALIASES = {"politique-de-cookies-ue": ["/politique-de-cookies/"], "accueil": ["/accueil/"]}
PAGE_WEIGHT = {"accueil": 1, "actions-concretes": 2, "collectif-59": 3, "association": 4, "coordonnees": 5, "soutenir": 6}
for p in pages:
    slug = p["slug"]
    if slug in SKIP_PAGES:
        report.append(f"[{slug}] page skipped: {SKIP_PAGES[slug]}")
        continue
    title = plain(p["title"]["rendered"])
    body = convert_html(p["content"]["rendered"], slug, title)
    fm = {"title": title, "date": p["date"], "lastmod": p["modified"]}
    desc = plain(p["excerpt"]["rendered"])[:200]
    if desc:
        fm["description"] = desc
    if slug == "accueil":
        fm["title"] = "L’ÉCART – Trouble Mental et Prison"
        path = CONTENT / "_index.md"
    else:
        fm["url"] = f"/{slug}/"
        path = CONTENT / f"{slug}.md"
    if slug in PAGE_ALIASES:
        fm["aliases"] = PAGE_ALIASES[slug]
    if slug == "politique-de-cookies-ue":
        report.append("[politique-de-cookies-ue] Complianz text kept as is; must be rewritten (the static site sets no cookies)")
    path.write_text(front_matter(fm) + body)

# ---------------------------------------------------------------- articles + intervenants
intervenants = []
for p in posts:
    slug = p["slug"]
    title = plain(p["title"]["rendered"])
    if INTERVENANTS_CAT in p["categories"]:
        soup = BeautifulSoup(p["content"]["rendered"], "html.parser")
        texts = [md_from_html((w.select_one(".elementor-widget-container") or w).decode_contents())
                 for w in soup.select('[data-widget_type="text-editor.default"]')]
        role = [clean_text(h.get_text(" ", strip=True)) for h in soup.select('[data-widget_type="heading.default"]')]
        role = [re.sub(rf"^{re.escape(title)}\s*[-–]\s*", "", r) for r in role if r.lower() != title.lower()]
        intervenants.append({
            "nom": title, "slug": slug, "photo": featured(p),
            "fonction": " · ".join(role), "bio": "\n\n".join(t for t in texts if t),
        })
        continue
    body = convert_html(p["content"]["rendered"], slug, title)
    fm = {
        "title": title, "date": p["date"], "lastmod": p["modified"], "url": f"/{slug}/",
        "categories": [cats[c]["slug"] for c in p["categories"]],
    }
    img = featured(p)
    if img:
        fm["image"] = img
    desc = plain(p["excerpt"]["rendered"])
    if desc:
        fm["description"] = desc[:220].rsplit(" ", 1)[0] + ("…" if len(desc) > 220 else "")
    (CONTENT / "articles" / f"{slug}.md").write_text(front_matter(fm) + body)

# category pages keep their WordPress slug (/category/<slug>/) and their display name
for c in cats.values():
    if c["count"] and c["id"] != INTERVENANTS_CAT:
        d = CONTENT / "categories" / c["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "_index.md").write_text(front_matter({"title": plain(c["name"])}))

intervenants.sort(key=lambda x: x["nom"].split()[-1].lower())
(SITE / "data" / "intervenants.yaml").write_text(yaml.safe_dump({"intervenants": intervenants}, allow_unicode=True, sort_keys=False, width=1000))

# ---------------------------------------------------------------- documents
# Every PDF of the site: the media library plus older files only linked from pages.
# Upload dates are useless here (WordPress re-dated everything in 2026), so the
# list is grouped by kind, guessed from the title or file name.
GROUPES = [
    ("Pétition et lettres ouvertes", r"p[ée]tition|lettre ouverte"),
    ("Bulletins du Groupe de Proches", r"\bbulletin"),
    ("Rapports, statuts et historique", r"rapport|bilan|statuts|\bra[-_ ]|historique|devient association|texte fondateur"),
    ("Presse et communication", r"article|24 ?heures|le temps|courrier|prison-info|newsletter|communiqu|victoire|fil.rouge"),
    ("Entretiens, interviews et analyses", r"entretien|interview|logique|brochure|tap |art\.? ?59|visibiliser|derri[eè]re|cps|arr[eê]t|commentaire"),
    ("Affaires et témoignages", r"affaire|aff\.|t[ée]moignage|lettre|bio|karl|rapha[eë]l|christian|joseph|d[ée]clic|fils|regard|[ée]loge|fourgon|voleur|f[eê]te|interventions"),
    ("Programmes, Cafés Prison et Festival", r"programme|festival|film|d[ée]bat|caf[ée]|charte|bandes"),
]


def kind(text: str) -> str:
    t = text.lower()
    if re.search(r"\bbv\b|versement|twint", t):
        return "Autres documents"
    for name, pat in GROUPES:
        if re.search(pat, t):
            return name
    return "Autres documents"


def tidy_title(t: str) -> str:
    t = re.sub(r"^(z\d+|no\d+[ab]?|aa|\d+)\s*[-–._ ]\s*", "", t, flags=re.I)
    t = re.sub(r"[-_]+", " ", t)
    t = re.sub(r"\s*\b(copie( \d)?|coul)\b\s*$", "", t, flags=re.I)
    return re.sub(r"\s+", " ", t).strip(" .–-")


media_titles = {}
for f in sorted(RAW.glob("media[0-9].json")):
    for m in json.load(open(f)):
        if m["mime_type"] == "application/pdf":
            media_titles[m["source_url"]] = plain(m["title"]["rendered"])
pdfs = sorted({u for u in assets if u.lower().endswith(".pdf")} | set(media_titles))
docs = []
for u in pdfs:
    name = re.sub(r"\.pdf$", "", html.unescape(u.rsplit("/", 1)[-1]), flags=re.I)
    title = media_titles.get(u) or re.sub(r"[-_]+", " ", name)
    title = tidy_title(title.replace(".docx", "")) or tidy_title(name)
    if len(title) < 4:
        title = tidy_title(name.replace(".docx", ""))
    ym = re.search(r"/uploads/(\d{4})/(\d{2})/", u)
    docs.append({"titre": title, "groupe": kind(title + " " + name), "mis_en_ligne": f"{ym.group(1)}-{ym.group(2)}", "fichier": fix_url(u)})
seen = set()
docs = [d for d in docs if not (d["titre"].lower() in seen or seen.add(d["titre"].lower()))]
docs.sort(key=lambda d: (d["groupe"], d["titre"].lower()))
(SITE / "data" / "documents.yaml").write_text(yaml.safe_dump(docs, allow_unicode=True, sort_keys=False, width=1000))

# logo
fix_url("https://lecart.ch/wp-content/uploads/2026/11/cropped-Capture-decran-2026-11-09-a-15.10.51.png")

(OUT / "assets.txt").write_text("\n".join(sorted(assets)) + "\n")
report.insert(0, f"pages: {len(pages) - len(SKIP_PAGES)}  articles: {len(posts) - len(intervenants)}  intervenants: {len(intervenants)}  documents: {len(docs)}  assets: {len(assets)}")
report.append("widgets: " + json.dumps(widget_count.most_common()))
(OUT / "report.txt").write_text("\n".join(report) + "\n")
print("\n".join(report))
