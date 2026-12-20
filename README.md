# lecart.ch – static prototype (Hugo)

A prototype of lecart.ch rebuilt as a static site, to judge whether the WordPress site can be
replaced. Events come from a public Google Calendar; the site's form (one form: a message, membership,
sponsorship, ticked as wanted) goes to a Google Apps Script that emails the association, with a
subject saying what the request is about, and keeps a copy in a Google Sheet.

The results of the tests are in [EVALUATION.md](EVALUATION.md).

## Folders

| Folder | What it holds |
|---|---|
| `site/` | The Hugo site: `content/` (pages and articles in Markdown), `data/` (speaker bios, documents list), `layouts/` (templates), `assets/` (CSS, the small scripts, the banner images in `ciels/`), `static/uploads/` (images, PDFs, videos copied from the live site) |
| `site/config/poc/` | Prototype settings: calendar and forms point at the local mock instead of Google |
| `apps-script/` | `Code.gs`, the form handler to paste into Google Apps Script, plus its tests |
| `mock/` | A local stand-in for Google (Calendar API and Apps Script) used for testing |
| `migration/` | The scripts that converted the WordPress site, the raw export (`raw/`), the event export for Google Calendar (`out/lecart-evenements.ics`) and the conversion report (`out/report.txt`) |
| `scripts/` | `build.sh` (site + search index), `serve-poc.sh` and `serve.mjs` (local preview) |
| `tests/` | `check_site.py`, the static checks on the built site |
| `.claude/skills/lecart/` | The `lecart` skill: how Claude edits and publishes the site (see below) |

## Run the prototype

Needs Hugo, Node and uv (all installed on this Mac).

```bash
node mock/server.mjs
```

In a second terminal:

```bash
scripts/serve-poc.sh
```

Then open http://localhost:8090. The mock prints every calendar request and form submission;
`curl http://127.0.0.1:8788/mock/outbox` shows the emails the form handler "sent".

## Preview on GitHub Pages

Every push to `main` rebuilds the site and publishes it at https://jwist.github.io/lecart/
(`.github/workflows/pages.yml`, settings in `site/config/pages/hugo.toml`). This copy:

- lives in a `/lecart/` sub-folder, so URLs in templates go through `partials/lien.html` and Markdown
  links through the render hooks in `layouts/_default/_markup/`, which add the sub-folder;
- tells search engines not to index it, so it does not compete with lecart.ch;
- reads its agenda from a test Google Calendar ("Lecart", public, in a personal account); the API key
  in `[params.agenda]` is restricted in Google Cloud to the Calendar API and to `https://jwist.github.io/*`
  and `http://localhost:1313/*` (the browser sends only the site's address, never the page path);
- sends its forms to a test deployment of `Code.gs` in a personal Google account (`[params.formulaires]`).

## Editing the site

There is no web editor. Changes are made by Claude Code in this folder, with the `lecart` skill
(`.claude/skills/lecart/`) and the project notes in `CLAUDE.md`. Type `/lecart` followed by what you
want, for example:

- `/lecart new article from this Word file` (attach the file)
- `/lecart add a Groupe de Proches meeting on 14 March, 18:30, in Lausanne`
- `/lecart change the bank details on Soutenir`

Claude asks for anything it should not invent (title, date, category, address of the new page),
makes the change, builds the site, shows the result, and publishes only after a yes.
Events go into the Google Calendar, not into the site's files.

## Page layout: banners, sections and blocks

The pages are built from a few pieces, the same ones lecart.ch uses. Each can be set from the page
itself (its Markdown file), with no template to touch.

| Piece | How to use it | Where it is defined |
|---|---|---|
| Banner at the top of a page | `bandeau: arc-en-ciel` in the front matter. No `bandeau`: a plain title band. | `layouts/partials/bandeau.html` |
| Image bank for the banners | 19 images in `site/assets/ciels/`, listed in `site/data/ciels.yaml` (key, description, credit, part to keep when cropping). Add an image there. | `data/ciels.yaml` |
| Sections | Each `##` heading starts a full-width section. Add `{.bande}` (pale green), `{.bande-turquoise}` or `{.bande-grise}` at the end of the heading for a tinted band, `{.centre}` for a centred grey title, `{#name}` for an anchor. | `layouts/partials/sections.html` |
| Two or three columns | `{{% colonnes %}}` … `{{% colonne %}}` … `{{% /colonnes %}}`. Options: `rapport="1-2"`, `"2-1"`, `"1-1-1"` (three per row, wraps into a grid), `fond="vert"`, `"turquoise"` or `"gris"`. | `layouts/shortcodes/colonnes.html` |
| Compact tile | `{{% encadre %}}` short lines (end a line with `\` to keep the next one in the same group) `{{% /encadre %}}`, for contact or bank details. Option `fond="turquoise"` or `"gris"`. | `layouts/shortcodes/encadre.html` |
| Image beside text | `{{% image-texte image="/uploads/…" %}}` text `{{% /image-texte %}}`. Options: `cote="droite"`, `largeur="40"`, `legende`, `alt`, `lien`. | `layouts/shortcodes/image-texte.html` |
| Meeting programme | `{{< programme >}}` shows the meetings listed in `site/data/programme.yaml` (`date`, `titre`, `texte`) as cards with the date on a dark green band, sorted by date. A meeting disappears the day after it took place, without a rebuild. | `layouts/shortcodes/programme.html` |
| Rencontres | `{{< rencontres >}}` shows the next rencontres of `site/data/rencontres.yaml` as cards (date band, picture, title, "Pour en savoir plus"), `{{< rencontres passees >}}` the past ones. Each rencontre also gets its page at `/event/<adresse>/` (the old WordPress event addresses are kept). The file starts with a template to copy. | `layouts/shortcodes/rencontres.html`, `layouts/rencontres/single.html` |
| Cards, buttons, accordions | as before: `cartes`/`carte`, `bouton`, `accordeon` | `layouts/shortcodes/` |

Which page uses which banner (as on lecart.ch, except Contact, whose original image is only
640 px wide): Accueil `collectif-59`, Actions concrètes `au-dessus-des-nuages`, Collectif 59
`nuages-dores`, Association `gloire-du-soleil`, Contact `nuages-blancs-ciel-bleu`, Soutenir
`arc-en-ciel`, ERS `spirale-bleue`; new on this site: Agenda `rayons-bleus`, Documents
`mer-de-nuages`, Intervenants `cumulus-couchant`. The legal pages and the articles have no banner,
as on lecart.ch.

The 12 new sky photos come from Unsplash (free licence, no credit required); the photographers are
named in `data/ciels.yaml` anyway. The six original banners were copied from lecart.ch.

## Tests

```bash
node --test apps-script/test.mjs
```

```bash
uv run --no-project --with beautifulsoup4 python -I tests/check_site.py
```

## Re-run the migration

```bash
cd migration && uv run --with beautifulsoup4 --with markdownify --with pyyaml python -I convert.py
```

```bash
cd migration && uv run --with beautifulsoup4 python -I events_export.py
```

`convert.py` overwrites the converted pages and articles in `site/content/` (not the hand-written
ones: `events.md`, `intervenants.md`, `documents.md`, `recherche.md`, `redirections/`).
`fetch_assets.sh` downloads any image or PDF not yet in `site/static/uploads/`.

## Connecting the real Google services

1. **Calendar.** In the association's Google account, create a calendar "L’ÉCART – Agenda".
   Settings > Access permissions: *Make available to public* with *See all event details*.
   Settings > Import & export: import `migration/out/lecart-evenements.ics` (11 events).
   Copy the *Calendar ID* (Settings > Integrate calendar).
2. **API key.** In Google Cloud Console: create a project, enable *Google Calendar API*,
   create an API key. Restrict it: *Websites* `https://lecart.ch/*`, and *API* = Calendar API only.
3. **Form handler.** Create a Google Sheet (for the copies). Open https://script.new, paste
   `apps-script/Code.gs`. Project settings > Script properties: `DESTINATAIRE` (the address that
   receives the forms) and `SHEET_ID` (the id in the Sheet's URL). Deploy > New deployment >
   Web app, *Execute as: Me*, *Who has access: Anyone*. Copy the `/exec` URL.
   Set the time zone to Europe/Zurich in both the Sheet (File > Settings) and the script's
   project settings, or the dates in the Sheet are in US time.
   To change the code later and keep the same URL: paste the new `Code.gs`, save, then
   Deploy > Manage deployments > pencil > Version: *New version* > Deploy.
4. Put the calendar ID, the API key and the `/exec` URL in `site/hugo.toml`
   (`[params.agenda]` and `[params.formulaires]`).
5. `scripts/build.sh` and upload `site/public/` to the web hosting.
6. Send the form once from the real site and check the email and the Sheet row.
