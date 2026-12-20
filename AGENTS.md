# Wording rules of L’ÉCART

Any person or agent (Claude or another) who edits or proofreads the texts of L’ÉCART reads this
file first. These forms were chosen by the association when it reviewed the proofreading of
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
