# L’ÉCART: notes for every agent

Any person or agent (Claude or another) who works on the site or the texts of L’ÉCART reads this
file first. Two parts: the wording rules, then the sections of the site.

# Wording rules

These forms were chosen by the association when it reviewed the proofreading of
December 2026. Never "correct" them. They apply to this site (`site/`) and to the old WordPress
site (lecart.ch) alike, in any later review.

- **co-Fondatrice** (and co-fondateur, co-fondatrice): keep the hyphen. Never change it to
  "cofondatrice". Madeleine Pont's line on the home page stays exactly "Initiatrice, co-Fondatrice
  du Graap", capital F included.
- **Ordinals as written: 4ème, 2ème, 33ème, 1ère, Ière.** Never shorten them to 4e, 2e, 1re, Ire.
  Where a text already writes "11e", leave that too: do not change ordinals in either direction.
  A missing ending may be added in the long form ("13 Café Prison" becomes "13ème Café Prison").
- **Ordinal endings in superscript: ème, er, ère** (4<sup>ème</sup>, 1<sup>er</sup>,
  1<sup>ère</sup>, I<sup>ère</sup>).
  - In Markdown text, write `4<sup>ème</sup>`, `1<sup>er</sup>`, `1<sup>ère</sup>`. Never inside a
    link address, a file name or a shortcode parameter.
  - Titles, dates and data lists are put in superscript by the template partial
    `site/layouts/partials/exposant.html`. So front matter `title:`, `data/*.yaml` titles and dates
    stay plain text ("Résumé 4ème débat"), and new templates that show such text on the page pass it
    through `partial "exposant"`. Never in `<title>`, meta tags or attributes.
  - On WordPress, use the editor's superscript button (or `<sup>…</sup>` in the text view).
- **The modern spelling (rectifications of 1990) is preferred** wherever both spellings are
  accepted: "le Graap-Association est dissout" (not dissous), "au compte-goutte", "aout",
  "reconnait". Never "correct" a modern spelling back to the traditional one. When you write or
  fix a word, use the modern spelling. Do not convert existing traditional spellings across the
  site without asking (that is a separate decision).

# Sections of the site

The names to use when talking about the site: "change X" means the section called X here. Paths
are relative to `site/`. How to write each block is in `CLAUDE.md`, "Page layout blocks".

**These notes are being filled in with the association.** Where "Changes" says "to be defined",
ask; do not guess how often a section changes. Add what they decide here.

## Home page (`content/_index.md`)

The home page hardly changes. **Only "Les Actualités" is updated regularly. Everything else changes
only to correct a mistake**: for any other change to this page, check that it is really wanted.

| Section | Anchor | Where its content is | Changes |
|---|---|---|---|
| Banner and introduction | (top) | `content/_index.md` | corrections only |
| Pourquoi L’ÉCART ? | `#pourquoi` | `content/_index.md` | corrections only |
| Du Graap à L’ÉCART (ends with a link section) | `#graap` | `content/_index.md` | corrections only |
| **Les Actualités** (three subsections, see below) | `#actualites` | `data/actualites.yaml` | **regularly** |
| Des Actions concrètes (five tiles, `tuile`: see "Tiles that lead to an article") | `#actions-concretes` | `content/_index.md` | corrections only |
| Le Collectif 59 (one tile, the same) | `#collectif-59` | `content/_index.md` | corrections only |
| Des Partenaires | `#partenaires` | `content/_index.md` | corrections only |

"Pourquoi L’ÉCART ?" and "Du Graap à L’ÉCART" are one column, 85 to 95 characters a line
depending on the window (association, December 2026): never two columns or the full width again. The width is
in `assets/css/main.css`, "ONE READING COLUMN" (the same width as every page). **Every title of the home page is on the left**, on the same
edge, with its text under it: none is centred. The title in the banner photo sits on that same edge (`.bandeau`). The
quotation of Madeleine Pont has no green bar.

### Les Actualités: the three subsections

All three are edited in `data/actualites.yaml` (how to write an entry is explained at its top; template
`layouts/partials/accueil-actualites.html`). The titles of the subsections
and the small line under each were chosen by the association: they never change, whatever is shown.

**Rule for all three subsections** (association, December 2026; replaces the earlier ones): this section
is a showcase, and what it shows is **an individual choice, made day by day**. There is no fixed rule
about what goes in or how many. Each time, ask the association’s staff which subjects they want to put
forward, in each of the three subsections. Suggest something (what is new, and what it would replace),
and change the showcase only after their answer.

**For now, nothing is chosen** (association, 29 December 2026): each subsection keeps its title and its small
line, with three dots under them. That is `montrer: false` in `data/actualites.yaml`, one for each
subsection. When they have chosen for one of them, fill it in and set `montrer: true` there; the others
keep their dots. What the file holds under `montrer: false` is the former content, not a choice.

**Once a subsection is shown again, without a choice, fall back on the most recent items.**

| Subsection | What it is for | Without a choice | To show a choice |
|---|---|---|---|
| À découvrir sur le site | what is new on the site: pages and texts | what is there stays; suggest the newest pages and texts | `decouvrir`, `liens` |
| La presse, nos choix | press articles, then the button "Toute la presse" to the full list | the five most recent of `data/presse.yaml`, by itself | `presse`, `choix`: the `lien` of each article wanted, in order. Empty the list to go back to the most recent |
| Activités de L’ÉCART | the group’s own activities: meetings, general assembly, bulletins | the next two meetings, by themselves from `data/programme.yaml`, and the latest bulletin | `activites`: `prochaines` (how many meetings, 0 for none) and `liens`. What has a `date` disappears by itself the day after |

**Two kinds of links** (chosen by the association in December 2026), both as wide as one column, to mix
freely in the three subsections:

| Kind | What it shows | How |
|---|---|---|
| Simple | arrow, or sheet for a PDF; title; a small grey line (newspaper, author, date) | `titre`, `note`, `lien` |
| With a picture | picture on the left; title; a text of **four lines at most** (about 150 characters); the same small grey line. **Exactly as tall as three simple links**, gaps included | the same, plus `image` and `texte` |

`image` is a key of `data/ciels.yaml` or an upload. Take a photo or a drawing: a poster with words is cut.
For the press, an entry of `choix` is the `lien` alone, or `lien` + `image` + `texte`. For a meeting of the
programme, write a link with the same `date` in `activites`: it takes the place of the automatic one.
On a wide window "À découvrir" fills two columns, left then right, with the press and the activities below;
on a phone everything is in one column and the text is never cut. The template is
`layouts/partials/lien-actu.html`; the look is in `assets/css/main.css`, "its two kinds of links". Never
add a third kind for one item.

**"Activités de L’ÉCART" has no page of its own**, and that is on purpose: it is only a set of links to
pages that exist elsewhere on the site (a meeting, the Groupe de Proches section, a bulletin…). Do not
create a page or a full list of the activities, and do not add a button like "Toute la presse" there.

**The full press list is not a choice.** The accordion "La presse, nos choix" on Actions concrètes
(`#presse`) shows every article, by year (each year folds with a triangle, the latest one is open), from `data/presse.yaml`. A new article is added once, in that
file, with its date; nothing is taken off. Then ask whether it goes in the showcase: if the home page has
a choice (`choix`), the new article does not appear there by itself. Never write an article directly in
`content/actions-concretes.md`.

## Agenda: hidden for now

The association does not publish the agenda for the moment (December 2026) and does not need the
calendar. The switch is one line, `draft: true`, in `content/events.md`. It hides the Agenda page
(/events/), its menu entry and the button "Tout l’agenda" on the home page, all together. Do not
remove it, add events to the Google Calendar, or link to /events/ unless the association asks to
bring the agenda back.

Not part of the agenda, still published: the programme and the rencontres of the Groupe de Proches.

## Link section ("section de liens")

One or more links shown as white buttons with an ochre outline, in one column on the left, all the
same width, icon before the title (sheet = PDF, arrow = page), optional grey line under the title
(author, date). Every list of links on the site has this look. A new one uses the same block; never
make another style for one page.

Links inside a sentence or a list of text are underlined, in the same ochre and **in italics**, on every
page, by themselves: write a plain Markdown link, without asterisks (titles, menus, buttons, cards and the
list of the Documents page stay upright). One place for them all: `a` and the rules just under it, near the
top of `assets/css/main.css`.

**To change the links of one section**, edit its list in the content: `<div class="liens-discrets">`
with one `lien-discret` per line.

**To change the look of all link sections at once**, edit only these:

| What | Where |
|---|---|
| Colours (text and icon, outline) | `--ocre` (also the links in the text) and `--ocre-clair`, at the top of `assets/css/main.css` |
| Button (size, border, spacing) and what happens under the mouse | `.lien-discret a` in `assets/css/main.css` |
| List (one column, width, space between buttons) | `.liens-discrets` in `assets/css/main.css` |
| Compact version, used by Les Actualités | `.liens-discrets.compacte` in `assets/css/main.css` |
| Icons, their place, the grey line | `layouts/partials/lien-discret.html` |
| Link with a picture, only in Les Actualités | `.lien-image` in `assets/css/main.css`, `layouts/partials/lien-actu.html` |
| Small "Lire en ligne" / "PDF" buttons of the press articles | `.presse-liens` in `assets/css/main.css`, icons in `layouts/shortcodes/presse.html` |

**Where the link sections are**:

| Page | Under |
|---|---|
| Home | Du Graap à L’ÉCART; Les Actualités (compact, three lists); one link in the Communication card |
| Actions concrètes | introduction (one link, Texte fondateur); the card of the next guest ("Pour en savoir plus"); accordions Les Newsletters, Les Publications, La presse, nos choix (one list per year); ERS (one link); Café Prison (one link); Pétition; Festival: the summaries of the debates (framed accordion with the poster; add each new summary there), "Pour en savoir plus" and "Documentation" |
| Association | L’Organisation; accordions "Madeleine Pont et le Graap à l’honneur", "Action Maladie Psychique et Prison" (four lists), "Rapports d’activités" |
| Collectif 59 | Deux victoires coup sur coup |
| Articles | Affaire Christian, Affaire Joseph 2, Affaire Raphaël, L’univers imaginaire de Raphaël |

To list them again: `grep -rn "lien-discret\|liens-discrets" site/content` (those of Les Actualités are in
`data/actualites.yaml`).

## Online articles: the "magazine" format

Chosen by the association in December 2026, first used on L’ERS de Cery (`content/ers-cery.md`, the
example to copy). **Every new article to read online uses it**: `layout: magazine` in the front matter,
except the publications of L’ÉCART, the affaires and the bulletins, which have their own top (next section).
The testimonies and L’univers de… published before keep their look; move one only when the association asks.

Order: small ochre line, title, subtitle, author with place and date, picture, then one column of text.

| What | How |
|---|---|
| Small line above the title, subtitle, author | `surtitre:`, `sous_titre:`, `auteur:` (Prénom Nom, lieu, mois et année) in the front matter, all optional. The author is never written again at the end of the text; ask who it is |
| Picture | `bandeau:` (key of `data/ciels.yaml`) or `image:` |
| First paragraph | larger, by itself |
| Sections | `##` headings, a thin line above each |
| A quote that stands out (large green text, green bar) | `> ` before the paragraph |
| A passage put forward (green bar, normal text) | `{.en-avant}` on the line after the paragraph |
| One item of a list, more important than the others (it keeps its bullet, with the green bar) | the same line, indented by two spaces, after that item only; a blank line between the items |
| Box at the end (dates, sources) | `{.encadre-article}` after the `##` heading; a table without headings reads as a list |

Few passages put forward, or none stands out: ask the association which ones.

Line length: 75 characters on a small window, up to 85 on a large one, never more (`.magazine-colonne`).
The look is in `assets/css/main.css`, "long articles"; the template is `layouts/_default/magazine.html`.

## Publications, affaires and bulletins

One format for every text of « Les Publications de L’ÉCART » (Actions concrètes), « Les Affaires »
(Collectif 59) and « Les Bulletins du Groupe de Proches » (Actions concrètes), after the PDF « Double peine pour Marc » (`content/articles/publications/double-peine-pour-marc.md`, the
example to copy). The text looks the same in all three; **the top tells the reader which section they are in**.

| | Publications | Affaires | Bulletins |
|---|---|---|---|
| Front matter | `layout: publication`, `rubrique: publications` | `layout: publication`, `rubrique: affaires` | `layout: publication`, `rubrique: bulletins` |
| Banner | beige, « Les publications de L’ÉCART » (`assets/publications-lecart.jpg`) | green, « Les Affaires, Collectif 59 » (`assets/affaires-lecart.svg`) | blue, « Les Bulletins du Groupe de Proches » (`assets/bulletins-lecart.png`, the association’s own drawing) |
| Path above the title | Actions concrètes › Publications | Collectif 59 › Les Affaires | Groupe de Proches › Bulletins |
| Picture under the title | none | `image:`, with `legende:` if there is a caption | the same: the guest or the place. Without `image:`, nothing on the page and the logo « Les Rencontres » on the tile; `image_en_page: false` keeps a picture too small for the page on the tile only |

Above the title, optional: `surtitre:` (a series, such as « Débats et dialogues croisés »). Under the title, all optional: `sous_titre:`, `auteur:` (Markdown, with the link to the person’s bio),
`genre:` (Article, Interview, Commentaire, Brochure, Résumé, Intervention; Affaire en cours; Bulletin) and `pdf:`, which
shows « Télécharger le PDF ». **When there is an original PDF, always give it.**

In the text:

| What | How |
|---|---|
| Introduction (bold, larger) | `{.chapo}` on the line after the paragraph |
| Titles | `##` for a part (green, centred), `###` inside it (ochre), `####` inside that. Never skip a level; two titles numbered 1. and 2. are at the same level. Never a bold line in place of a title |
| Quote put forward (green bar) | `> ` before the paragraph |
| Question of an interview | `{.question}` |
| Note (« * Pseudonyme », thanks) | `{.note}` |
| Two drawings side by side, caption under them | `{.images-cote}`, `{.legende}` |
| Paragraph that starts with a letter a., b. (law articles) | `{.lettre}` |
| Box at the end (Pour aller plus loin, Bibliographie, Notes, Prochaine rencontre) | `{.encadre-article}` after the `##` title |

To add a publication: 1. the PDF in `static/uploads/<year>/<month>/`; 2. the article in `content/articles/publications/` (an affaire: `affaires/`), with the text of the PDF
word for word (title, author and date go in the front matter, not in the text); 3. a line in the accordion
« Les Publications » (`#publications`) of `content/actions-concretes.md`, which leads **to the page, not to the
PDF**; 4. the PDF in `data/documents.yaml`. An affaire appears by itself in Les Affaires (category `affaires`).

To add a bulletin (copy `content/articles/bulletins/bulletin-26-mai-invite-justice-restaurative.md`): 1. the PDF in
`static/uploads/<year>/<month>/`; 2. the article in `content/articles/bulletins/`, category `bulletins`, `date_texte:` = day of the meeting,
title = the subject (« Entre nous », « Visite à Curabilis »: never the date), `sous_titre: "Rencontre du 26 mai
2026 à …"`, author and date of the signature, `pdf:`; the text of the PDF word for word, the box « Prochaine
rencontre » included; 3. an entry in `data/bulletins.yaml` with `page:` and `pdf:`; 4. the PDF in
`data/documents.yaml`. The list on Actions concrètes shows the four newest; its triangle « Tous les bulletins »
leads to /category/bulletins/, which fills itself.

**Summaries of the Festival debates** (one page per debate, eight in all; the 4th came first, December 2026). The
title is the question of the debate, not « Résumé 4ème débat »; the rest of the format does not change:
`title: "La prison, un lieu approprié pour exécuter une mesure ?"`, `genre: "Résumé du 4ème débat"` (the green
label, the ordinal in superscript by itself), `surtitre: "Débats et dialogues croisés"` (above the title),
`sous_titre: "Festival du Film-Santé Mentale et Prison"`, `auteur:` Elix Kordo and the month, `url: /resume-<n>eme-debat/` (the address stays the same if
the title changes), `description:` « Résumé du 4ème débat (7 avril 2025) du Festival… ». The text starts with the
thanks shared by the series, then `## 4<sup>ème</sup> débat - 7 avril 2025` and the summary; the question is not
repeated as a heading. Link each new summary from the Festival section of Actions concrètes.

**Compare each page with its PDF, word by word, before publishing**: the bulletin of 26 May carried for months
a passage of the February one, pasted by mistake.

Before a PDF becomes a page, look for personal details (exact date of birth, diagnosis of a relative): a page
is found by search engines much more easily. Ask before keeping them.

The look is in `assets/css/main.css`, "publications and affaires" and "bulletins of the Groupe de Proches"; the template is
`layouts/_default/publication.html`.

## PDFs: clean them before they go on the site

From the site audit of 30 December 2026. A PDF carries more than its pages: the name of whoever exported it,
their software, a company, keywords, sometimes the path of the file on their computer. On a public site all of
that can be read. **Every new or replaced PDF goes through `scripts/pdf-propre.py` before it is committed**:

```bash
uv run --no-project --with pikepdf python -I scripts/pdf-propre.py site/static/uploads/2027/01/file.pdf "Titre du document"
```

It sets the title (shown in the browser tab, read by screen readers: the same title as on the Documents page),
removes author, software, company, keywords, subject, printer fields and XMP metadata, and checks the pages are
unchanged. It never changes what the PDF says or shows. `--verifier` lists every PDF of the site still to clean.

When someone sends a PDF to publish, **say that it will be cleaned this way, or offer to do it**, and also:

- **Look at its content for personal details** before publishing it: private e-mail addresses or phone numbers
  (a forwarded e-mail often has them), a surname, a case number, a date of birth, a diagnosis. Ask whether to
  keep each one; the fix is a new export from the source document, never an edit of the PDF.
- **Over 3 MB**: offer to compress it (same file name), and check that page 1 looks the same before and after.
- **A scan without text** (no search, nothing for a screen reader): ask for the original export if there is one.
- **The file name**: no spaces, no accents.

The commit check (next section) stops a PDF that was not cleaned, and warns about the size and the scans.

## Before every commit: the automatic check

`.githooks/pre-commit` runs before each commit. Switch it on once per copy of the repository:
`git config core.hooksPath .githooks`. It checks the files being committed (`scripts/verifier-commit.py`):

| Stops the commit | Warns (say it, offer to fix) |
|---|---|
| a PDF not cleaned (see above), or not a readable PDF | a PDF over 3 MB, a scan without text (its personal data cannot be checked: read it) |
| a file in uploads with a space or an accent in its name | a picture over 300 KB in uploads |
| the git-ignored test settings (`site/config/test-google/`), a private key | an em-dash added in a page of the association (not in word-for-word texts) |
| | **personal data**: an e-mail address, a phone number or an IBAN not listed in `scripts/donnees-publiques.txt`, an AVS number, what looks like a date of birth or a court case number; in the lines added to a text file and in the whole text of a PDF. A warning, never a block: tell the person what was found and ask whether it may be published |

`scripts/donnees-publiques.txt` lists the association's public contacts (its @lecart.ch addresses, its two phone
numbers, the donations account). Add a line only when the person concerned agreed to publication, and say who
agreed and when; never a private address of a member, a patient, a relative or a detainee. A program cannot see
names, diagnoses or other medical details, nor anything in a scanned PDF: those still need a person to read the text.

When the site itself changes, it also builds the site against the mock and runs `tests/check_site.py` (links,
pictures with width and height, empty forms, titles, banners under 2000 px…). `SANS_SITE=1 git commit …` skips
that build for a quick text change; the file checks always run. Never get round the check with
`--no-verify`: fix what it says, or tell the person what it found.

## Reading an article: reading bar, share links, « À lire aussi »

Chosen by the association in December 2026 (mockup C), on every article: publications, affaires, bulletins,
testimonies, « L'univers de… » and the long articles (`magazine`). Nothing to write in the front matter.

- **Reading bar**: a thin green line under the menu, which grows as the reader goes through the text (the text
  only, not the banner or the footer). CSS only (scroll-driven animation); a browser without support (Firefox
  for now) shows no bar, and nothing breaks.
- **Share links**: copy the link, e-mail, WhatsApp, Facebook, LinkedIn. Plain links: nothing is loaded from
  these networks before a click, so no cookie and no change to the privacy policy. From 1280px wide they stand
  in a column on the right of the text and stay in view while reading; on smaller screens they come under the
  text. Instagram has no way to share a link from a web page.
- **« À lire aussi »** at the bottom of every article, the same block everywhere: three articles of the same
  category, as tiles (`[related]` in `hugo.toml`). The association preferred it to an « Autres publications »
  block with the older and the newer text of the series (December 2026): the two said the same thing.

Templates: `layouts/partials/lecture/` (share links, right column, « À lire aussi »); the bar is in
`partials/header.html`; the "Copier le lien" button in `assets/js/partage.js`; the look in `main.css`,
"Reading an article".

## Tiles that lead to an article

Chosen by the association in December 2026, after the tiles of Les Affaires. The same everywhere (Les
Affaires, L’Univers de…, Témoignages, category pages, "À lire aussi"): a picture, always the same size;
the title; a short text (`description:`); then **« Lire »** (never « Lire la suite »), at the bottom, at
the same height on the whole row. One template: `layouts/partials/carte-article.html`.

- **Picture**: `image:` in the article. Without one, the tile shows a close-up of a sky in its own
  colours: `ciel: <key of data/ciels.yaml>`. Take a calm sky (those marked `tuile: true`), not the same as
  the tiles beside it; no red sunset, which looks like flames next to these stories. Without `ciel:`, a calm
  sky is chosen by itself. A real picture is always better: ask for one.
  Two tiles about the same person carry the same picture (Raphaël’s drawing: Les Affaires and L’Univers de…).
- **Order**: most recent first, by the date of the text itself. `date:` is the day it went on the site; an
  older text also gives `date_texte: 2021-06-25` (the day it was written, said or printed), and the list
  follows that one. Look for the date in the text or its PDF; ask if it is not there.
- **Témoignages: one row of four** (two rows of two in the reading column of a page, where four across is too narrow), the four most recent; the others open with the triangle « Voir plus »
  (`liste-articles … lignes="1"`), the same button as under the programme of the meetings.
- **The same tile for a section or a page** (home page, "Des Actions concrètes" and "Le Collectif 59", December 2026): `{{< tuile titre="…"
  texte="…" image="…" lien="/page/#section" >}}` inside `<div class="grille-articles par-trois">`, three per row. The
  picture is a copy already cut to 3:2, without a border and without half a line of words (`/uploads/2026/12/tuile-*`).
  `bouton="…" bouton-lien="…"` adds one more link under « Lire » (Communication: the newsletters).

## Footer (every page)

Address, coordinator, three buttons, LinkedIn and Instagram icons, legal links. The details and the
two social links are in `hugo.toml`, `[params]`; the layout is `layouts/partials/footer.html`. The
address also appears on the Contact page (`content/coordonnees.md`): change both.

## Text sizes: one scale for every page

Asked by the association in December 2026: the same kind of text has the same size on every page. The eight sizes are
at the top of `assets/css/main.css` ("THE TYPE SCALE"), with their phone version; **change a size there, never write
a size in rem or px in a rule for the text of a page**.

| Size | For | Large window |
|---|---|---|
| `--t-page` | title of a page | 42px |
| `--t-section` | title of a section (`##` of a page) | 40px |
| `--t-partie` | title of a part in a long text (`##` of an article, legal pages, Documents) | 24px |
| `--t-sous-titre` | subsection (`###`); introduction, subtitle and quotes of an article | 21px |
| `--t-texte` | running text; smallest titles (`####`) | 19px |
| `--t-encadre` | what is in a box, a card, an accordion, a form or a table | 17px |
| `--t-petit` | links in boxes, text of the tiles, captions, dates | 15px |
| `--t-note` | grey line in a link (author, date) | 14px |

The menu at the top and the footer keep their own sizes, the same on every page.

## Every page: one format

Asked by the association in December 2026, first for Actions concrètes, then for every page (30 December 2026). The
home page, every page of `content/*.md`, Documents, the speakers, the category lists, the search, the rencontres and
the 404 page all have **the same format**, with nothing to set in the front matter. Articles keep their own formats
(magazine, publications, testimonies: see above).

| Piece | How it works |
|---|---|
| Banner | `bandeau:` in the front matter; without it, the calm sky `bleu-cumulus` (legal pages, search, lists…) |
| « Sur cette page » | under the banner on a small window (a closed fold), a box on the right from 1080px (narrower up to 1280px); one line per `##` section. A section that holds accordions gets a triangle on the right of its title: it unfolds the list of its accordions (folded at first); a click on one opens it on the page (`assets/js/menu.js`). Every accordion has an id for this: `id="…"` when given, otherwise made from its title (`le-parcours-de-madeleine-pont`) |
| Sections | one per `##` heading, **pale green and white in turn, by themselves**, the first green, so the reader sees where a new section starts. A page with a single section stays white. No class on a heading changes this: never colour one section by hand |
| Reading column | titles on the left, 85 to 95 characters a line in the text (`--lecture`), everything (titles, boxes, lists, accordions, photos) at that same width; a long title goes on two lines |

In the column:

- The blocks `colonnes` follow one another, **in the order of the file**: write them in the order they should be read
  (title, text, then its picture or video).
- A poster (`{.affiche}`) in the first column is set into the text, as in a book: the text runs beside it, then under it
  (Festival); on a phone it stays above. A picture beside a text (`image-texte`) is set into the text the same way
  (Collectif 59). A picture on its own that would fill the column too much takes `{.image-centree}` (the heart
  « merci à Me Gruber »).
- Tiles (`par-trois`, `par-quatre`) go two a row, one a row on a phone.
- Portraits (`cartes portraits`, Association): one person a row, the photo on the left of the name and role, the
  « Parcours » under it across the column.
- **Café Prison is one continuous text, not tiles**: its paragraphs follow one another, and the posters are a row of
  small pictures at the bottom (`{.vignettes}`), a break before the next section.
- The home page has the « Sur cette page » box too, with « Les Actualités » (which come from data) after « Du Graap à
  L’ÉCART »; its news keep the layout chosen (mock-up B), only narrower.
- The Documents page: its template (`layouts/_default/documents.html`) writes one `##` section per group of
  `data/documents.yaml`, each document a link button (`lien-discret`: icon, title, « PDF » and size), and hands those
  sections to the box (`.Store "contenu"`); the counts « (9) » stay out of the box.

Where it is: the frame `<article class="page une-colonne">` (home: `<div class="accueil une-colonne">`) in each
template of `layouts/`, with `partial "titre-page"` (banner), `partial "sur-cette-page"` and the sections; the look in
`assets/css/main.css`, "EVERY PAGE", "the bands of a page" and "ONE READING COLUMN". A new page template uses the same
frame; a new look for one page is never added.

## Other pages

How often these change is **to be defined** with the association.

| Page | Sections (anchor) | Where the content is |
|---|---|---|
| Actions concrètes, `content/actions-concretes.md` | Groupe de Proches (`#groupe-de-proches`) | text in the page; the next guest (large card under the text, without a heading: the association removed "À l’affiche") and the past meetings in `data/rencontres.yaml`; programme in `data/programme.yaml` |
| | Communication (`#communication`): video, press comments, then the accordions Bulletins (`#bulletins-acc`), Newsletters (`#newsletters`), Publications (`#publications`, each line leads to a page: see "Publications, affaires and bulletins"), La presse (`#presse`, from `data/presse.yaml`) | in the page; bulletins in `data/bulletins.yaml` (the four newest in one column, a picture, the whole box opens the page of the bulletin, which offers the PDF; the triangle leads to all of them) |
| | ERS (`#ers`), Café Prison (`#cafe-prison-ac`), Pétition (`#petition`), Festival du Film (`#festival-04-25`) | in the page |
| Collectif 59, `content/collectif-59.md` | Une mission essentielle, Code pénal (`#code-penal`), Deux victoires (`#deux-victoires`), Assurances sociales (`#assurances`), Documentation (`#documentation`), Adresses utiles (`#adresses-utiles`) | in the page |
| | Les Affaires (`#affaires`), L’Univers de… (`#univers-de`), Témoignages (`#temoignages`) | lists of articles, filled by their category (see "Tiles that lead to an article") |
| Association, `content/association.md` | L’Organisation, Le Comité (`#comite`), La Coordinatrice, L’Équipe (`#equipe`), Les Archives (`#archives`), Les racines de L’ÉCART (one accordion per year) | in the page |
| Soutenir, `content/soutenir.md` | Devenir membre (`#devenir-membre`, form), Pour vos versements (`#don`) | in the page |
| Contact, `content/coordonnees.md` | Les Coordonnées, Newsletter (`#newsletter`), Formulaire de contact | in the page; footer details in `hugo.toml` |
| L’ERS de Cery, `content/ers-cery.md` | one long text, in the "magazine" format (`layout: magazine`, explained at the top of `layouts/_default/magazine.html`) | in the page; author, small line above the title and subtitle in its front matter |
| Documents, `content/documents.md` | list of PDFs by group | `data/documents.yaml` |
| Intervenants, `content/intervenants.md` | speakers’ bios | `data/intervenants.yaml` |
