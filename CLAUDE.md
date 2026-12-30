# lecart.ch: project notes for Claude

The website of L’ÉCART – Trouble Mental et Prison, an association in French-speaking
Switzerland. It is a static Hugo site rebuilt from the old WordPress site (lecart.ch).
Content is French Markdown. There is no web editor: changes go through Claude with the
`lecart` skill (`.claude/skills/lecart/SKILL.md`), which holds the step-by-step recipes.
This file holds the facts about the site.

The repository is **public** (github.com/jwist/lecart). Never write a password, API secret or
personal address into it.

## Where things are

| What | Where |
|---|---|
| Pages | `site/content/*.md` (`_index.md` is the home page) |
| Articles, one folder per section of the site | `site/content/articles/<section>/<slug>.md`: `affaires`, `bulletins`, `publications`, `temoignages`, `univers-de` |
| Images, PDFs, videos | `site/static/uploads/<year>/<month>/`, linked as `/uploads/<year>/<month>/<file>` |
| Banner images | `site/assets/ciels/`, listed in `site/data/ciels.yaml` |
| Groupe de Proches meeting programme (cards on Actions concrètes) | `site/data/programme.yaml` |
| Rencontres and events with their own page (/event/<adresse>/, cards on Actions concrètes) | `site/data/rencontres.yaml` (template at the top), pages from `site/content/rencontres/_content.gotmpl` |
| Bulletins of the Groupe de Proches (accordion on Actions concrètes, `{{< bulletins >}}`) | `site/data/bulletins.yaml` (picture optional), each with its page in `site/content/articles/bulletins/` |
| "Les Actualités" on the home page (new on the site, press, activities) | `site/data/actualites.yaml` |
| Documents page (PDF list) | `site/data/documents.yaml` |
| Speakers' bios | `site/data/intervenants.yaml` |
| Menu, contact details, site settings | `site/hugo.toml` |
| Settings per build | `site/config/pages/` (GitHub Pages preview), `site/config/poc/` (local, against the mock) |
| Templates and blocks | `site/layouts/` (`shortcodes/` are the blocks used in the text) |
| Reading bar, share links, « À lire aussi » under each article | `site/layouts/partials/lecture/` (rules in AGENTS.md, "Reading an article") |
| Styles and scripts | `site/assets/css/main.css`, `site/assets/js/` |
| Form handler (Google Apps Script) | `apps-script/Code.gs`, tests in `apps-script/test.mjs` |
| Local stand-in for Google | `mock/server.mjs` (port 8788) |
| Site checks | `tests/check_site.py`; before each commit `.githooks/pre-commit` (`scripts/verifier-commit.py`) |
| Cleaning a PDF before publishing | `scripts/pdf-propre.py` |

## Content format

An article (a new one uses the "magazine" format, `layout: magazine`: see "Online articles" in `AGENTS.md`; a publication of
L’ÉCART, an affaire or a bulletin uses `layout: publication`: see "Publications, affaires and bulletins" there):

```markdown
---
layout: magazine
auteur: Prénom Nom, lieu, mois et année
title: Témoignage de la maman de Christian
date: '2026-12-20T10:00:00'
url: /temoignage-de-la-maman-de-christian/
categories:
- temoignages
image: /uploads/2026/12/photo.jpg   # no picture: "ciel: mer-de-nuages" instead (AGENTS.md, "Tiles")
date_texte: 2021-06-25              # only for an older text: its own date, which places it in the lists
description: One or two sentences, shown in lists and by Google.
---

Text in Markdown.
```

- Categories in use: `affaires`, `affaire-en-cours`, `temoignages`, `univers-de`, `bulletins`,
  `non-classe`. Only `bulletins`, `temoignages` and `univers-de` have a page at `/category/<name>/` (the others are
  not built, issue #6; the old addresses `/category/affaires/` and `/category/non-classe/` redirect); Collectif 59 lists `affaires`,
  `univers-de` and `temoignages`. The home page does not list articles by itself: they are announced in
  `data/actualites.yaml`.
- The folder of an article is the section where it is listed: its `rubrique:` for a publication, an affaire or a
  bulletin, otherwise its category (`temoignages`, `univers-de`). The folder changes nothing on the site; the file
  name is the page address (`url: /<file name>/`). An article that fits no folder: ask where it belongs.
- `url` is the page address. Old articles keep their WordPress address; a new one uses its slug:
  lower case, no accents, words joined by hyphens, and not already used by another page
  (`grep -rh '^url:' site/content`).
- A page has `title`, `description` and usually `bandeau` (the banner key from `data/ciels.yaml`; without it, the
  calm sky `bleu-cumulus`). Every page has the same format, with nothing to set: one reading column, the
  « Sur cette page » box, sections in pale green and white in turn (see "Every page: one format" in `AGENTS.md`).

## Page layout blocks

Every picture in a page gets rounded corners by itself (`main img` in `main.css`); nothing to add in the
content. Left square on purpose: the sky banners, the newspapers' logos, and pictures at the top of a tile.

Each `##` heading starts a full-width section; the sections are pale green and white in turn, by themselves
(the first green). At the end of the heading, `{#name}` gives its anchor (menu links point at these: do not
rename one without updating `hugo.toml`). There is no class to colour or centre one section.

Blocks (shortcodes) in the text:

| Block | Syntax |
|---|---|
| Columns (in the reading column they follow one another, in the order of the file) | `{{% colonnes %}}` … `{{% colonne %}}` … `{{% /colonnes %}}`; option `fond="vert"`, `"turquoise"`, `"gris"` on `colonnes` (first column) or on each `colonne` |
| Compact tile (contact or bank details, or one item of a list such as the press items on Actions concrètes) | `{{% encadre %}}` lines ending in `\` stay together, a blank line starts a group `{{% /encadre %}}`; option `fond="turquoise"` or `"gris"` (default pale green) |
| Image beside text | `{{% image-texte image="/uploads/…" cote="droite" largeur="40" legende="…" alt="…" %}}` text `{{% /image-texte %}}` |
| Cards (`bouton="Label" bouton-lien="/page/"` adds a link button under the text) | `{{< cartes >}}{{< carte titre="…" texte="…" image="…" lien="…" >}}…{{< /cartes >}}` |
| Tile that leads to a section or a page (same look as the article tiles, three per row; `bouton="Label" bouton-lien="…"` adds a second link) | `<div class="grille-articles par-trois">` around `{{< tuile titre="…" texte="…" image="…" lien="…" >}}` |
| Button | `{{< bouton lien="/uploads/…pdf" >}}Label{{< /bouton >}}` |
| Discreet link (white button with an ochre outline, on the left; document icon for a PDF, arrow for a page) | `{{< lien-discret lien="/uploads/…pdf" >}}Label (PDF){{< /lien-discret >}}` |
| Press article in a compact list (logo left, title, date, summary, links) | `{{< presse logo="…png" journal="Le Temps" titre="« … »" date="…" lien="https://…" pdf="/uploads/….pdf" >}}Summary{{< /presse >}}` |
| Quotation in a pale green band | `{{< citation source="rappelait …" suite="…" >}}« … »{{< /citation >}}`; option `taille="petite"`: smaller, green bar, at the bottom of a column |
| A list of links (always one column on the left, same-width ochre buttons; `note="Interview de … – 2025"` adds author and date in grey inside) | `<div class="liens-discrets">`, a blank line, one `lien-discret` per line, a blank line, `</div>` |
| An image on its own, centred, 80% wide, rounded corners | `![description](/uploads/….png)` then `{.image-centree}` on the next line |
| A row of small posters under a text (six across, three on a phone) | one `![description](/uploads/….jpg)` per line, then `{.vignettes}` on the next line |
| Photos sliding by themselves (3 at a time, one step every 5 s, CSS only; still for people who reduce motion) | `{{< defile >}}` then one `![description](/uploads/….jpg)` per line, then `{{< /defile >}}` |
| Accordion | `{{% accordeon titre="…" id="…" %}}` text `{{% /accordeon %}}`; with `id`, a link to `/page/#id` opens it on arrival; to put one forward, `image="/uploads/…"` (small picture on the left, green frame) and `sous_titre="…"` (also when the id is on a `<span class="ancre">` just before it) |
| Meeting programme | `{{< programme >}}`: cards from `data/programme.yaml` (date on a dark band, title, text), sorted by date; past meetings hide themselves in the browser |
| Rencontres | `{{< rencontres >}}` (next ones, large cards with a centred title and a link button) and `{{< rencontres passees >}}`: cards from `data/rencontres.yaml` linking to each page; a rencontre moves to the past list by itself |
| Link in a box (looks like a closed accordion, "+" on the right; accordions and these boxes that follow one another alternate white and pale green by themselves) | `{{< boite-lien lien="/uploads/…pdf" >}}Title{{< /boite-lien >}}` |
| Article list | `{{< liste-articles categorie="temoignages" >}}` |
| Agenda | `{{< agenda nombre="3" >}}` |
| Video | `{{< video src="/uploads/….mp4" poster="/uploads/….jpg" >}}`; options `largeur="60"` (percent of the column), `citation="…"` (short quote beside a small video, as on lecart.ch), `legende="…"` (caption under it), YouTube, played in the page after a click on its picture: `{{< youtube-lien id="…" poster="/uploads/….png" titre="…" >}}` |
| Form, newsletter | `{{< formulaire >}}`, `{{< newsletter >}}` |

`{{% %}}` blocks contain Markdown; `{{< >}}` blocks take their content as is.
The README's "Page layout" section explains the banners and blocks in more detail.

## Agenda and forms (Google)

- **Agenda: hidden for now** (`draft: true` in `site/content/events.md`, see `AGENTS.md`). When it is shown, the browser reads a public Google Calendar through the Calendar API
  (`assets/js/agenda.js`), using `[params.agenda]` in the build's settings (`id`, `apiKey`).
  So a new event in the calendar is a calendar entry, not a file in this repository (a rencontre with its own page is an entry of `data/rencontres.yaml`), and it shows on the site
  without a rebuild. The Agenda page shows Google's own calendar view (month view, list view on
  phones) under the subscribe buttons, after one click (it connects to Google: privacy page); the home page links to it (Actions concrètes shows the rencontres of `data/rencontres.yaml` instead).
  Event text: title, place (`location`, linked to a map), description (simple
  HTML: bold, italics, links, lists). Events have no pictures.
  The calendar must be public with "See all event details" (with "free/busy only" events show as
  "(sans titre)"). Test calendar "Lecart": ID and key in `site/config/pages/hugo.toml`.
- **Forms**: one form (message, membership, sponsorship) posts to the Apps Script web app in
  `[params.formulaires] endpoint`. It emails the association and copies each answer into a Google
  Sheet. After changing `apps-script/Code.gs`, the person who owns the script pastes it into the
  Apps Script editor and deploys a new version; the address stays the same.

## Credentials (where they are, never what they are)

- **GitHub**: pushes use the local `gh` login and SSH key of the person running Claude. Account
  `jwist`, repository `jwist/lecart`.
- **Google**: the Apps Script and the test Sheet ("lecart.ch – formulaires (test du prototype)")
  live in the Google account of the person who deployed them. The calendar ID and the Calendar
  API key go in `[params.agenda]`; the key is public by design (it is sent to every browser), so it
  must be restricted to the Calendar API and to the site's address in Google Cloud.
- `site/config/test-google/` is git-ignored: local test settings that point at the real Apps Script.

## Build, check, preview, publish

```bash
scripts/build.sh poc                                     # build + search index, against the mock
uv run --quiet --no-project --with beautifulsoup4 --with html5lib --with pillow python -I tests/check_site.py   # 22 checks
```

Every new or replaced PDF is cleaned first with `scripts/pdf-propre.py` (AGENTS.md, "PDFs: clean them before they go
on the site"). A check runs before each commit (`.githooks/pre-commit`, switched on with
`git config core.hooksPath .githooks`): it stops a PDF that was not cleaned and runs the site checks.

Preview with the mock (agenda and forms work offline): `node mock/server.mjs` in one terminal,
`cd site && hugo server --environment poc` in another, then http://localhost:1313.

Publishing = commit to `main` and push. GitHub Actions (`.github/workflows/pages.yml`) builds with
`--environment pages` and publishes https://jwist.github.io/lecart/ in about 30 seconds
(`gh run watch -R jwist/lecart`). lecart.ch itself is still the old WordPress site.

## Rules

- Commit and push only when the person asks for it.
- No em-dashes in text written for the site or the docs.
- Python only through `uv run` (never pip).
- Keep the French typography of the surrounding text (« », ’, space before : ; ! ?).
- People in the articles are patients, detainees and their relatives: never add a surname, case
  number, address or medical detail that the person asking did not explicitly give for publication.

## Wording the association chose, and the sections of the site

`AGENTS.md` holds, for every agent, the association's own wording rules (co-Fondatrice, ordinals such
as 4ème, endings in superscript: never "correct" these) and the sections of the site (their names,
where each one is edited, how often it changes). Read and apply it in every edit and review:

@AGENTS.md
