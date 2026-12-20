# lecart.ch – static prototype (Hugo)

A prototype of lecart.ch rebuilt as a static site, to judge whether the WordPress site can be
replaced. Events come from a public Google Calendar; the site's form (one form: a message, membership,
sponsorship, ticked as wanted) goes to a Google Apps Script that emails the association, with a
subject saying what the request is about, and keeps a copy in a Google Sheet.

The results of the tests are in [EVALUATION.md](EVALUATION.md).

## Folders

| Folder | What it holds |
|---|---|
| `site/` | The Hugo site: `content/` (pages and articles in Markdown), `data/` (speaker bios, documents list), `layouts/` (templates), `assets/` (CSS and the small scripts, including `admin.js` for the editor forms), `static/uploads/` (images, PDFs, videos copied from the live site), `static/admin/config.yml` (what the editor shows) |
| `site/config/poc/` | Prototype settings: calendar and forms point at the local mock instead of Google |
| `apps-script/` | `Code.gs`, the form handler to paste into Google Apps Script, plus its tests |
| `mock/` | A local stand-in for Google (Calendar API and Apps Script) used for testing |
| `migration/` | The scripts that converted the WordPress site, the raw export (`raw/`), the event export for Google Calendar (`out/lecart-evenements.ics`) and the conversion report (`out/report.txt`) |
| `scripts/` | `build.sh` (site + search index), `serve-poc.sh` and `serve.mjs` (local preview) |
| `tests/` | `check_site.py`, the static checks on the built site |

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
- shows a demo agenda (`static/demo-agenda/`, written by `migration/events_export.py`);
- sends its forms to a test deployment of `Code.gs` in a personal Google account (`[params.formulaires]`).

## Try the browser editor

From the project folder, in two terminals:

```bash
npx decap-server
```

```bash
cd site && hugo server --environment poc
```

Then open http://localhost:1313/admin/ and click "Se connecter" (no account locally). Edits are
written straight into `site/content/` and `site/data/`, so back them up or use git first.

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
