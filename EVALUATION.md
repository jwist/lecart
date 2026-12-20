# lecart.ch prototype – what was tested and what it shows

Date: 20 December 2026. Hugo 0.172, Pagefind 1.6, tested in Chromium (desktop 1280 px and phone 375 px).

**Short answer:** the static version holds the whole site. All content was converted
automatically and every feature tested works.
Two points still need a real Google account to confirm (below). Changes are made through Claude
Code with the `lecart` skill; there is no web editor.

## What was migrated

| Content | Live site | Prototype |
|---|---|---|
| Main pages | 14 (incl. a test page and an empty duplicate) | 11 (the 2 junk pages and the bios page dropped, the bios rebuilt from data) |
| Articles | 25 + 34 speaker bios as separate posts | 25 articles; the 34 bios on one filterable page |
| Category listings | 6 | 6, same addresses (`/category/temoignages/` …) |
| Events | 8 (plugin) | 11 in Google Calendar: the 8 plus 3 meetings that were only written in the "Programme" text |
| Documents | 74 PDFs in the media library + older ones linked from pages | 79 on one page, grouped by type (duplicates removed) |
| Images, PDFs, videos | | 164 files, 105 MB, copied unchanged |
| Accordions | 52 + 5 + 3 | 52 + 5 + 3 (counted on both sites) |

Conversion is a script (`migration/convert.py`), so it can be re-run on the day of the switch.

## Feature tests

| Feature | How it was tested | Result |
|---|---|---|
| Menus with sub-menus | Mouse hover, keyboard focus, phone menu button | Pass |
| Jump links (`#groupe-de-proches` …) | Every link checked against its target page | Pass. 1 menu link (`#archives`) is broken on the live site; fixed here |
| Accordions | Opened, counted against live site | Pass |
| Card grids, article grids by category | Compared to live counts (4 / 2 / 7) | Pass |
| Image carousel | Next/previous buttons, swipe | Pass (5 images) |
| Self-hosted video | Loaded and read its length (91 s) | Pass |
| YouTube video | Shown as poster + link; nothing loaded from YouTube until clicked | Pass (no cookies, no iframe) |
| Speaker bios | Filter by name, accents ignored, "no result" message | Pass |
| Old addresses | 34 bio pages, 8 event pages, `/politique-de-cookies/`, `/accueil/` | Pass: each lands on the right page and, for bios, opens the right entry |
| Agenda (Google Calendar) | Upcoming and past lists, all-day and multi-day events, time zone, .ics download, subscribe links | Pass. 17:30 Zurich exported as 16:30 UTC in winter, correct |
| Agenda when Google is down | Mock returns errors | Pass: message + link to the Google calendar |
| Agenda safety | Event text containing scripts and `javascript:` links | Pass: removed, nothing runs |
| API key restriction | Request from another website | Pass: refused (403) |
| The form (message, membership, sponsorship) | Filled in the browser with different boxes ticked, delivered to the real `Code.gs` (run by the mock) | Pass: 1 email and 1 Sheet row each; subjects "Parrainage", "Adhésion + Fonds de défense (avec message)", "Message" |
| Form spam protection | Hidden decoy field, sending within 3 s, 6th message in an hour from one address | Pass: blocked (decoy gets a fake "thank you") |
| Forms without JavaScript | Plain form post | Pass: the script answers with a thank-you page |
| Forms and CORS | Same request sent as JSON | Blocked by the browser, as expected with Apps Script; the site sends form data, which works |
| Form handler logic | 12 automated tests (subjects, required fields per tick, pages built before the merge, header injection, formulas in Sheets, Zurich time…) | 12/12 pass |
| Newsletter (Infomaniak) | Embed copied unchanged; loaded, not submitted | Pass: form and anti-spam widget load, no cookies set |
| Donations | Stripe link, TWINT PDF | Pass (links unchanged) |
| Site search | Pagefind: "Curabilis", "temoignage" (no accent), "article 59" | Pass: 38 pages indexed, accents ignored |
| 404 page | Unknown address | Pass |
| SEO | Title, description, canonical, Open Graph on every page; sitemap; robots.txt; RSS | Pass (47 URLs in the sitemap, 25 articles in RSS) |
| Accessibility basics | `lang`, alt attributes, one h1 per page, skip link, visible focus, colour contrast | Pass. Body text contrast 9.8:1 (live site: 4.3:1, below the WCAG minimum) |
| Phone layout | 13 pages at 375 px | Pass: no sideways scrolling |
| Cookies | Any page | None set, so no cookie banner is needed |

Automated: `tests/check_site.py` (15 checks, all pass) and `apps-script/test.mjs` (9 tests, all pass).

## Forms with the real Google (20 December 2026)

`Code.gs` deployed as a web app in a personal Gmail account, with a new Google Sheet, then a
contact form sent from the local site:

| Check | Result |
|---|---|
| Google's redirect after a form is sent | Carries `Access-Control-Allow-Origin: *`, as does the final answer, so the page can read it |
| Same request sent as JSON | Google's preflight answer has no CORS header: blocked, as expected. The site sends form data |
| On the page | "Merci, votre message a bien été envoyé" after about 3 seconds |
| Email | Arrived in Gmail ("[lecart.ch] Message du site – Test Prototype"), sent from the account that owns the script |
| Spreadsheet | Row added in a new "contact" tab, header row created, line breaks in the message kept |
| Incomplete form | Refused (`champs`), nothing sent |

One thing to set when installing it for real: the time zone. The new spreadsheet and script were
on US Pacific time (14:04 Zurich showed as 5:04). Set Europe/Zurich in the spreadsheet
(File > Settings) and in the Apps Script project settings. The script now also writes the
email's "Reçu le" date in Zurich time whatever the project setting.

## One form instead of three

The contact, membership and sponsorship forms are now one form. The person ticks what they
want: *Devenir membre*, *Parrainer un patient détenu*, *Soutenir le Fonds de défense
judiciaire*, any combination, or nothing for a plain message. So sponsoring no longer means
joining, and joining and sponsoring no longer means filling two forms.

- **Email subject** says what it is about, in a fixed order: `[lecart.ch] Adhésion + Parrainage – Anne Exemple`,
  `[lecart.ch] Fonds de défense (avec message) – …`, `[lecart.ch] Message – …`. Gmail filters can
  sort on these words. The body starts with a "Demande :" line.
- **Sheet**: one "demandes" tab, with an "Objet" column holding the same words, so one filter shows
  all memberships, for example.
- **Required fields** follow the ticks: phone and postal address for a membership or a
  sponsorship, a message when nothing is ticked. The page and the script check the same rules.
- The same form is on Soutenir and on Coordonnées. A link can tick a box in advance:
  `/soutenir/?demande=adhesion` (the footer's *Devenir membre* button does this).
- Pages still open in someone's browser with the old forms keep working: the script accepts both.

## Layout closer to lecart.ch

- **Home page**, in the original's order: photo hero, "Pourquoi L'ÉCART ?" on a light green band
  (text left, quote right), "Du Graap à L'ÉCART", the six action cards with their pictures
  (picture left, text right, two per row), Collectif 59, partner logos. The migration had missed
  these nine pictures; they are now in `site/static/uploads/`. The agenda and latest articles sit
  after "Du Graap à L'ÉCART", where the original menu's "Les Actualités" points (the original page
  has no such section). The text stays plain Markdown in `content/_index.md`; each `##` heading's
  `{#id}` picks its band's look.
- **Legal pages** (mentions légales, conditions générales, confidentialité, cookies): no title band,
  large green title on the left, green section headings, wide column, addresses line by line.
- **Footer** light grey, as on the original.
- **Banners and blocks**: every main page opens with a photo banner like the original's (448 px,
  darkened, white title), chosen from an image bank of 19 pictures (`data/ciels.yaml`). Pages are cut
  into full-width sections at each `##` heading, with the original's pale green, turquoise and grey
  bands, and two-column, three-per-row and image-beside-text blocks where the original has them
  (Actions concrètes, Collectif 59, Association, Contact, Soutenir). All of it is set from the page
  itself; see "Page layout" in the README.
- The headings use a green a shade darker than the original's #43AD7D (#399a6d): the original's
  is too pale for headings (2.8:1 against white, the minimum is 3:1).

## Not tested, or only partly

1. **The association's own Google Calendar.** Tested on 20 December 2026 with a real public test
   calendar and a restricted API key: the event's title, date, time, place (map link), description
   (bold, italics, link) and the "add to my calendar" link all show on the Agenda page and on
   Actions concrètes; requests from other sites are refused. Two traps: the calendar must be public
   with **"See all event details"** (with "free/busy only" the events show as "(sans titre)"), and the
   key's website restriction must name the site's address only (`https://lecart.ch/*`), not a page
   path, because browsers send only the address. Still to do: the same with the association's
   calendar and a key in its own Google account.

## Editing: Claude instead of a web editor

A browser editor (Decap CMS) was built and tested first: it handled articles, bios, cards, buttons,
accordions, columns and banners, and saved the content byte for byte. It was then removed
(December 2026), for three reasons: online it needs a login service that GitHub Pages does not
provide; the people who edit the site would still need training; and Claude Code can make the same
changes from a plain request or a document, with the site's checks run before anything is published.
The recipes are in `.claude/skills/lecart/`. The editor is in the git history (commit 547b1e7) if it
is ever wanted back.

## What changes compared with WordPress

- **Events have no pictures.** Google Calendar stores text only. Event descriptions keep links.
- **Two kinds of events.** The Agenda page (`/events/`) shows Google's own calendar view (month
  view, list view on phones) under the subscribe buttons, and the home page shows the next 3
  calendar events as cards. The rencontres and events that had a page on the old site (8, from
  Sept. 2026 to Feb. 2027) are entries of `data/rencontres.yaml`: each keeps its old `/event/…`
  address, and Actions concrètes shows them as cards, the next ones under "À l'affiche" (where the
  original had a slider) and the others under "Rencontres et événements passés".
  The calendar view is a Google frame, so it loads only after a click on "Afficher le calendrier"
  (remembered in the browser's local storage, not a cookie); the privacy and cookie pages say so.
- **The bios are one page** instead of 34 posts; old addresses open the right entry.
- **Same layout blocks, fewer of them.** The pages use the original's banners, bands, columns and
  image-beside-text blocks; Elementor's finer spacing and animations are not copied.
- **The documents page is new**: the live site has no list of its 79 PDFs.
- **No accessibility toolbar.** The pages meet the contrast and structure basics instead.
- **No visitor statistics.** Infomaniak's server logs, or a cookie-free counter, if wanted.

## Things found on the live site (worth fixing whichever way you go)

- Menu link `/association/#archives` goes nowhere (no such anchor).
- Links to `/association/#bio-catherine-favre` and `#bio-elix-kordo` go nowhere (3 places).
- `/ers-cery-2/` is a published page that says "Test"; `/les-mentions-legales/` is an empty duplicate.
- "Troubles mental" on the contact page.
- Body text colour #7A7A7A fails the WCAG contrast minimum.
- The cookie policy describes Complianz cookies; it needs rewriting for a site without cookies
  (kept as is in the prototype).
- The meeting programme on Actions concrètes is typed by hand and duplicates the calendar;
  the prototype already shows the live calendar just above it, so the typed list can go.

## Still to decide

- **Personal data through Google** (from our earlier discussion): forms from relatives of detained
  patients would be stored by Google. The alternative is a ~30-line PHP script on the Infomaniak
  hosting with the same checks as `Code.gs`; the calendar can stay on Google either way.
- **Who edits, and how**: Claude Code with the `lecart` skill needs a person with the repository and a
  Claude account; volunteers send text and pictures to that person.
- **Hosting the build**: build on a computer and upload to Infomaniak, or build automatically from
  a git repository.
