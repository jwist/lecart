---
name: lecart
description: Edit and publish the lecart.ch website (L’ÉCART – Trouble Mental et Prison, Hugo site in ~/sandbox/lecart-hugo, published on GitHub Pages). Use for any change to that site - new article, testimony, bulletin or affaire, a Word/PDF document to publish, a new event in the agenda, a change to a page or a section, a banner, a PDF for the documents page, a speaker bio, a new page in the menu - and for "publish this on lecart", "put this on the site", "/lecart …". Asks the questions it should not guess, makes the change, checks it, shows it, and publishes only after a yes.
---

# lecart: edit and publish the L’ÉCART website

The site lives in `~/sandbox/lecart-hugo`. Read `CLAUDE.md` there first: it has the folder map,
the content format, the layout blocks, the build and the rules. This skill is the way of working.

The people asking may not be technical. Talk to them in their language (usually French), in plain
words, without file names unless they ask. They see the result as a web page, not as Markdown.

## The five steps, every time

1. **Understand what they want.** Read what they sent (text, Word, PDF, photos, a pasted piece of a
   page). Find the place on the site it belongs to: `grep -rn` the content for a phrase they quote.
2. **Ask what you must not invent** (below), in one short numbered list, with your suggestion for
   each so they can answer "ok". Skip what the material already says. Never ask twice.
3. **Make the change**, matching the surrounding text: same blocks, same typography, same order.
4. **Check it**: build, run the site checks, open the page in the browser (desktop, and phone width
   when the layout changed), and show them a screenshot or the local link. Fix what looks wrong.
5. **Publish only after a clear yes**: commit only the files of this change, push, wait for the
   GitHub build, check the live page, and give them its address.

## What to ask (and what to suggest)

| For | Ask | Suggest |
|---|---|---|
| Any new article | title; date to show; category; picture (if any); one-line summary | title from the document; today; the category that fits; the summary from its first lines |
| Its web address (slug) | confirm the address | built from the title: `/temoignage-de-marie-2026/` (lower case, no accents, hyphens; check it is free) |
| An event | title, day, start and end time, place, short description, link | end = start + 2 h; place as an address so the map link works |
| A document (PDF) | its title on the documents page; its group (one of the 8 in `data/documents.yaml`) | the PDF's own title; the group that fits |
| A page change | which page and section, if not obvious | the section you found, quoted back |
| A new page | title, where it goes in the menu, banner | a banner from `data/ciels.yaml` that is not used yet |
| A bio | name, canton or role, photo, text | |

Also ask, every time it applies:
- **Personal data.** The site talks about patients, detainees and their families. If the material
  holds a surname, address, phone number, case number, date of birth or medical detail, ask
  whether to publish it, and suggest the first name only (the site writes "Christian*").
- **Pictures of people**: ask whether the person agreed to be on the site, unless already public.
- **Replacing or removing** existing text or files: quote what goes and ask before doing it.
- **A PDF**: say it will be cleaned (title set, author, software, company, keywords removed) and offer
  to do it; tell them what you saw that needs them (private e-mail or phone in a forwarded e-mail, over
  3 MB, a scan without text). Recipe below.

## Recipes

### New article (news, testimony, affaire, univers de…, bulletin)
1. `site/content/articles/<section>/<slug>.md` (section: `affaires`, `bulletins`, `publications`,
   `temoignages` or `univers-de`, where it will be listed) with the front matter from `CLAUDE.md` (`url: /<slug>/`),
   in the magazine format (`layout: magazine`, see "Online articles" in `AGENTS.md`). A publication of L’ÉCART or an affaire
   uses `layout: publication` ("Publications, affaires and bulletins" in `AGENTS.md`). Ask who the author is.
2. Pictures and PDFs into `site/static/uploads/<this year>/<this month>/`, file names without
   spaces or accents. Shrink big photos: `sips -Z 2000 photo.jpg` (keep JPEG for photos).
   Clean every PDF (recipe "Every PDF, before it is committed" below).
3. The first picture goes in `image:` only: the magazine format shows it under the title.
   No picture: `ciel: <key>`, a calm sky for its tile. An older text: also `date_texte:`, its own date
   (`AGENTS.md`, "Tiles that lead to an article").
4. It shows by itself on its category page. On the home page it shows only if it is announced in
   `site/data/actualites.yaml` ("À découvrir sur le site"): propose it every time (spotlight or link,
   and what it replaces), and add it only after a yes.

### A Word or PDF document to publish as an article or page
- Word: `pandoc input.docx -t gfm --wrap=none --extract-media=<scratch dir>`, then move the images
  into uploads and fix their links. PDF: read its text (Read tool) and rebuild the Markdown.
- Clean up: real headings (`##`, `###`), no empty bold, no manual line breaks, links kept,
  footnotes as a short list at the end. Keep the author's wording; do not rewrite or shorten
  unless asked.
- If the PDF itself should be downloadable, also do the "Document" recipe and link it with a button.

### Bulletin du Groupe de Proches
A page in the blue format, with its PDF to download: follow "To add a bulletin" in `AGENTS.md`, "Publications,
affaires and bulletins". Then compare the page with the PDF word by word, and check that nothing in it
identifies a detainee or a relative.

### Les Actualités on the home page
Three subsections in `site/data/actualites.yaml` (its top explains the entries, `AGENTS.md` says what
goes where): what is new on the site, press articles, activities. It is a showcase: **what it shows is
chosen day by day by the association**, in all three. Ask which subjects to put forward, with a
suggestion; without a choice, use the most recent items. Never change it without their answer.
A press article always goes in `site/data/presse.yaml` (once, with its date): the accordion "La presse,
nos choix" on Actions concrètes shows them all. Then ask whether it goes on the home page.

### Groupe de Proches: the three kinds of meeting information
Actions concrètes, section "Groupe de Proches", shows meetings in three places. Pick the right
one from the request; when in doubt, ask.

| Request sounds like | Where | What it shows |
|---|---|---|
| "le programme du semestre", "ajoute le 25 mai", a printed programme | `site/data/programme.yaml` | short cards: date band, title, one line |
| "une rencontre avec un invité", "mets l'invitation en ligne", a poster or a guest's photo | `site/data/rencontres.yaml` | a large card beside the text of the section, with picture, and its own page `/event/<adresse>/` |
| "ajoute au calendrier", a date people should subscribe to | Google Calendar (recipe below; **hidden for now**) | the Agenda page and the home page |

The same meeting may go in two or three of them: ask once ("aussi dans le programme et/ou le
calendrier ?"). Keep the wording identical in each (names with the same spelling and hyphens,
e.g. "Jean-Pascal Dujardin"): `grep -rn` the name in `site/data` and `site/content` and fix any
other spelling, saying so.

#### Semester programme (`programme.yaml`)
- One entry per meeting: `date` (YYYY-MM-DD), `titre` (bold first line), `texte` (optional second
  line). `periode` at the top is the line under the heading ("1er semestre 2027").
- Order does not matter (sorted by date); past meetings hide themselves in the browser.
- Only the next 4 meetings show; a button with a triangle unfolds the following ones.
- The calendar icon on each card downloads an .ics file: 17h30 to 19h30 at the stam in Yverdon,
  unless the entry gives `heure`, `fin` or `lieu`. Ask for these when a meeting is elsewhere or
  at another time.
- New semester: change `periode`, add the new dates, delete the old ones (they are hidden anyway).
- Change or cancel a meeting: edit or delete its entry; nothing else to touch.
- "1er" for the first of the month is written by the site; type the date as 2027-04-01.
- Spell-check the French (accents, "Précisions à venir"), keep the association's capitals
  ("Entre Nous"), and show the corrections in the answer.

#### Rencontre with its own page (`rencontres.yaml`)
- Copy the template at the top of the file and fill it in: `adresse` (the page is
  `/event/<adresse>/`: lower case, no accents, hyphens; check it is free with
  `grep -n adresse: site/data/rencontres.yaml`), `date`, optional `fin` (last day), `heure`,
  `titre`, `theme`, `lieu`, `organisateur`, `image`, `texte` (Markdown), `liens` (buttons:
  `titre` + `url`), `inscription: true` (adds "S’annoncer à Karen", text at the top of the file).
- Ask for the picture (invitation, poster, or the guest's photo with their agreement) and never
  invent the time or the place: leave `heure` out if nobody gave it.
- Pictures go to `site/static/uploads/<year>/<month>/`; convert a big PNG photo to JPEG
  (`sips -s format jpeg -s formatOptions 82 in.png --out out.jpg`).
- It shows as a large card (no heading above it) until the day after (`fin`, or `date`), then moves by itself to the
  accordion "Rencontres et événements passés". A programme card on the same day links to the page.
- Change a rencontre: edit its entry. Remove one: ask first (its address may be in e-mails
  already sent); keep old entries, they make the history.
- Never change an existing `adresse`: old links and e-mails point at it. (One old entry,
  Dujardin, keeps the WordPress address `invitee-mme-cindy-steinmann` for that reason.)
- Links to use in e-mails or other pages: the page `/event/<adresse>/`, the next rencontres
  `/actions-concretes/#a-l-affiche`, the past ones `/actions-concretes/#rencontres-passees`
  (opens the accordion on arrival).
- Trap: the page itself has no date on purpose; Hugo does not publish pages dated in the future,
  so never add `dates` to `site/content/rencontres/_content.gotmpl`.

### Event in the agenda
**The agenda is hidden for now** (see "Agenda" in `AGENTS.md`): say so, and suggest the programme or a
rencontre instead. The steps below are for when the association brings it back.

Events live in the public Google Calendar whose ID is `[params.agenda] id` in the settings of the
build that is published (`site/config/pages/hugo.toml` for the GitHub preview, `site/hugo.toml`
for lecart.ch). Nothing in the repository changes, and nothing needs publishing.
1. Show the event as it will appear (title, date, time, place, text) and wait for a yes:
   the calendar is public.
2. Create it with the Google Calendar connector (`create_event`, `calendarId` = that ID,
   `timeZone` "Europe/Zurich", description as simple HTML).
3. Open the Agenda page of the live site and check it is there.
If the calendar ID is empty or "demo", the site has no real calendar yet: say so and stop.

### Change to an existing page or section
- Find it by a phrase, change only that. Keep the `{#anchors}` on headings: menu links point at them.
- Layout requests ("put this next to that", "on a green background"): every page has the same format
  (one reading column, sections green and white in turn by themselves); use the blocks in `CLAUDE.md`
  (columns, image beside text, boxes). Do not add CSS for one page.
- A link that should open an accordion: give the accordion an `id` (`{{% accordeon titre="…"
  id="…" %}}`) and link to `/page/#id`; it opens on arrival and scrolls to it.

### Document for the documents page
Add `titre`, `groupe`, `mis_en_ligne` (YYYY-MM) and `fichier` to `site/data/documents.yaml`, in
alphabetical order within its group. The PDF goes into uploads, cleaned (next recipe).

### Every PDF, before it is committed
Rules in `AGENTS.md`, "PDFs: clean them before they go on the site". In short:
1. Read it (Read tool) for personal details: private e-mail addresses and phones (forwarded e-mails),
   surnames, case numbers, dates of birth, diagnoses. Ask about each; the fix is a new export, never an edit.
2. `uv run --no-project --with pikepdf python -I scripts/pdf-propre.py <file> "<title>"`, the title being
   the one on the Documents page. It removes author, software, company, keywords, XMP and sets the title.
3. It warns over 3 MB (offer to compress, same name; compare page 1 before and after) and for a scan
   without text (ask for the original export).
The commit check stops a PDF that skipped step 2. It warns (never blocks) about any e-mail, phone, IBAN, AVS
number, date of birth or case number (in a PDF or in the text) that is not one of the association's public contacts
(`scripts/donnees-publiques.txt`): tell the person what it found and ask whether it may be published.

### Speaker bio
Add an entry to `site/data/intervenants.yaml` (`nom`, `slug`, `photo`, `fonction`, `bio` in
Markdown), in alphabetical order by surname, as the others.

### Banner, or a new image in the banner bank
A page's banner is `bandeau: <key>` in its front matter. A new image goes into `site/assets/ciels/`
(at least 2000 px wide) with an entry in `site/data/ciels.yaml` (key, description, credit, source,
position). Free images only (Unsplash licence, or the association's own), and record the credit.

### New page
`site/content/<slug>.md` with `title`, `bandeau`, `description`, and the menu entry in
`site/hugo.toml` (`[[menus.main]]`, with `parent` to put it in a sub-menu, `weight` for order).
Then propose to announce it in "À découvrir sur le site" (rule in `AGENTS.md`).

### Contact details, bank details, donate link
In `site/hugo.toml` `[params]` (footer and contact) and on `coordonnees.md` / `soutenir.md`:
change all the places they appear (`grep -rn` the old value in `site/`).

## Checking

From `~/sandbox/lecart-hugo`:

```bash
scripts/build.sh poc
uv run --quiet --no-project --with beautifulsoup4 --with html5lib --with pillow python -I tests/check_site.py
```

All 22 checks must pass (warnings may stay; say them) (the "third-party resources" and "broken links" checks fail if a running
`hugo server` rewrote `site/public/` with its live-reload script: build again). The reverse also happens:
after `scripts/build.sh` runs next to a `hugo server`, the server may serve the other build's settings
(for example the stand-in calendar's address): restart the server. Then preview:
`node mock/server.mjs` and `cd site && hugo server --environment poc` (both in the background), open
the page in the built-in browser, look at it at desktop width and with the phone preset, and reset
the size afterwards. Stop the servers you started when done.

## Publishing (only after "yes", "publie", "push it", or the like)

```bash
git add <the files of this change>
git commit -m "<what changed, in English, one line>"     # plus the co-author line
git push origin main
gh run watch -R jwist/lecart "$(gh run list -R jwist/lecart --limit 1 --json databaseId --jq '.[0].databaseId')" --exit-status
```

The commit runs `.githooks/pre-commit` (if `git config core.hooksPath` is not `.githooks`, set it first). If it
stops the commit, fix what it names (usually a PDF to clean) and commit again; never `--no-verify`. Tell the
person about its warnings and offer to fix them.

Then load the live page (https://jwist.github.io/lecart/…, add `?v=<random>` to skip the cache)
and give them its address. If the build fails, read the log (`gh run view --log-failed`), fix,
and tell them.

When lecart.ch moves from WordPress to this site, the publishing target changes: update this
section and `CLAUDE.md` then.

## Do not

- invent dates, names, quotes, places or numbers; ask instead.
- "correct" a form listed in `AGENTS.md`, the association's wording rules (co-Fondatrice, 4ème,
  endings in superscript), here or on lecart.ch.
- publish, delete or replace anything without a yes for that change.
- commit unrelated files, secrets, or scratch files (scratch goes to the session scratchpad).
- touch `layouts/` or `main.css` to fix one page's content; if a template must change, say why first.
- use em-dashes in text written for the site.
