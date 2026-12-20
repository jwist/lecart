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

## Recipes

### New article (news, testimony, affaire, univers de…, bulletin)
1. `site/content/articles/<slug>.md` with the front matter from `CLAUDE.md` (`url: /<slug>/`).
2. Pictures and PDFs into `site/static/uploads/<this year>/<this month>/`, file names without
   spaces or accents. Shrink big photos: `sips -Z 2000 photo.jpg` (keep JPEG for photos).
3. The first picture goes both in `image:` (lists, sharing) and at the top of the text.
4. It shows by itself on the home page and on its category page; nothing else to edit.

### A Word or PDF document to publish as an article or page
- Word: `pandoc input.docx -t gfm --wrap=none --extract-media=<scratch dir>`, then move the images
  into uploads and fix their links. PDF: read its text (Read tool) and rebuild the Markdown.
- Clean up: real headings (`##`, `###`), no empty bold, no manual line breaks, links kept,
  footnotes as a short list at the end. Keep the author's wording; do not rewrite or shorten
  unless asked.
- If the PDF itself should be downloadable, also do the "Document" recipe and link it with a button.

### Bulletin du Groupe de Proches
1. The PDF into uploads.
2. On `actions-concretes.md`, in the accordion "Les Bulletins du Groupe de Proches", add a new
   `## <date>` entry at the top, same shape as the others (subtitle in italics, `bouton` to the PDF).
3. Add it to `data/documents.yaml` (group "Bulletins du Groupe de Proches").
4. Ask whether it also needs an article (category `bulletins`), as past bulletins had.

### Groupe de Proches programme (the cards on Actions concrètes)
The meetings are listed in `site/data/programme.yaml`, one entry each: `date` (YYYY-MM-DD),
`titre` (first line, bold), `texte` (optional second line). Add, change or remove entries there;
never edit the cards in the page. Past meetings hide themselves, so a new semester means adding
the new dates and deleting the old ones. This list is separate from the Google Calendar: ask
whether the same meetings should also go into the calendar (Agenda page).

### Rencontre with its own page ("À l'affiche" on Actions concrètes)
Copy the template at the top of `site/data/rencontres.yaml` and fill it in: `adresse` (the page
is `/event/<adresse>/`, check it is free), `date`, `heure`, `titre`, `theme`, `lieu`, `image`,
optional `texte`, `liens`, `organisateur`, `fin`, and `inscription: true` for "S’annoncer à Karen".
Ask for the picture (an invitation, a poster or the guest's photo, with their agreement) and do not
invent the time or the place. The card shows under "À l'affiche" until the day after, then moves
to "Rencontres et événements passés" by itself. If the semester programme (`programme.yaml`) has
the same day, its card links to the page automatically. Ask whether it also goes in the calendar.

### Event in the agenda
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
- Find it by a phrase, change only that. Keep `{#anchors}` and `{.bande}` classes on headings:
  menu links point at the anchors.
- Layout requests ("put this next to that", "on a green background"): use the blocks in
  `CLAUDE.md` (columns, image beside text, bands). Do not add CSS for one page.

### Document for the documents page
Add `titre`, `groupe`, `mis_en_ligne` (YYYY-MM) and `fichier` to `site/data/documents.yaml`, in
alphabetical order within its group. The PDF goes into uploads.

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

### Contact details, bank details, donate link
In `site/hugo.toml` `[params]` (footer and contact) and on `coordonnees.md` / `soutenir.md`:
change all the places they appear (`grep -rn` the old value in `site/`).

## Checking

From `~/sandbox/lecart-hugo`:

```bash
scripts/build.sh poc
uv run --quiet --no-project --with beautifulsoup4 python -I tests/check_site.py
```

All 15 checks must pass (the "third-party resources" and "broken links" checks fail if a running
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

Then load the live page (https://jwist.github.io/lecart/…, add `?v=<random>` to skip the cache)
and give them its address. If the build fails, read the log (`gh run view --log-failed`), fix,
and tell them.

When lecart.ch moves from WordPress to this site, the publishing target changes: update this
section and `CLAUDE.md` then.

## Do not

- invent dates, names, quotes, places or numbers; ask instead.
- publish, delete or replace anything without a yes for that change.
- commit unrelated files, secrets, or scratch files (scratch goes to the session scratchpad).
- touch `layouts/` or `main.css` to fix one page's content; if a template must change, say why first.
- use em-dashes in text written for the site.
