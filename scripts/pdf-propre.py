"""Clean a PDF before it goes on the site (audit of 30 December 2026, SEC-13 and PERF-11).

What it does to each file, in place:
- sets the title shown in the browser tab and read by screen readers (/Title, and "show the title"),
- removes what tells more than the document itself: author, software, company, keywords, subject,
  the printer's fields and the XMP metadata (the user name of whoever exported it is often there),
- keeps the pages exactly as they are (it checks the page count is unchanged).

It also warns about what it cannot fix by itself:
- a file over 3 MB (compress it first: ask Claude; check page 1 looks the same before and after),
- a scan without text (no search, nothing for a screen reader: ask for the original export).

Usage, from the repository folder:
  uv run --no-project --with pikepdf python -I scripts/pdf-propre.py site/static/uploads/2027/01/file.pdf "Title of the document"
  uv run --no-project --with pikepdf python -I scripts/pdf-propre.py --verifier      # list every PDF still to clean

It never reads or prints the text of the PDF: look at the content yourself for personal details
(AGENTS.md, "PDFs: clean them before they go on the site").
"""
import pathlib
import sys

import pikepdf

UPLOADS = pathlib.Path(__file__).resolve().parent.parent / "site" / "static" / "uploads"
GARDER = {"/Title", "/CreationDate", "/ModDate", "/Trapped", "/GTS_PDFXVersion", "/PDFVersion"}
TROP_LOURD = 3 * 1024 * 1024


def a_nettoyer(p):
    """Info fields to remove, and whether XMP metadata is present."""
    champs = [str(k) for k in p.docinfo.keys() if str(k) not in GARDER]
    xmp = "/Metadata" in p.Root or any("/Metadata" in pg.obj for pg in p.pages)
    return champs, xmp


def sans_texte(p):
    """True when no page has a font: a scan, not a text."""
    for pg in p.pages:
        res = pg.obj.get("/Resources")
        if res is not None and "/Font" in res:
            return False
    return True


def nettoyer(chemin, titre):
    chemin = pathlib.Path(chemin)
    with pikepdf.open(chemin, allow_overwriting_input=True) as p:
        pages = len(p.pages)
        champs, _ = a_nettoyer(p)
        for k in champs:
            del p.docinfo[k]
        p.docinfo["/Title"] = pikepdf.String(titre)
        if "/Metadata" in p.Root:
            del p.Root["/Metadata"]
        for pg in p.pages:
            if "/Metadata" in pg.obj:
                del pg.obj["/Metadata"]
        vp = p.Root.get("/ViewerPreferences")
        if vp is None:
            p.Root["/ViewerPreferences"] = pikepdf.Dictionary(DisplayDocTitle=True)
        else:
            vp["/DisplayDocTitle"] = True
        scan = sans_texte(p)
        p.save(chemin, fix_metadata_version=False)
    with pikepdf.open(chemin) as q:
        if len(q.pages) != pages:
            sys.exit(f"STOP: {chemin} had {pages} pages and now has {len(q.pages)}. Restore it from git.")
    taille = chemin.stat().st_size
    print(f"ok  {chemin}  « {titre} »  {pages} page(s), {taille / 1e6:.1f} MB")
    if champs:
        print(f"    removed: {', '.join(champs)} and the XMP metadata")
    if taille > TROP_LOURD:
        print("    WARNING: over 3 MB. Compress it (same file name) and check page 1 looks the same.")
    if scan:
        print("    WARNING: a scan without text. Ask the association for the original export if they have it.")


def verifier():
    reste = 0
    for f in sorted(UPLOADS.rglob("*.pdf")):
        rel = f.relative_to(UPLOADS)
        try:
            with pikepdf.open(f) as p:
                champs, xmp = a_nettoyer(p)
                titre = str(p.docinfo.get("/Title", "")).strip()
        except Exception:
            print(f"not a readable PDF: {rel}")
            reste += 1
            continue
        manque = []
        if not titre:
            manque.append("no title")
        if champs:
            manque.append("fields " + ", ".join(champs))
        if xmp:
            manque.append("XMP metadata")
        if f.stat().st_size > TROP_LOURD:
            manque.append(f"{f.stat().st_size / 1e6:.1f} MB")
        if manque:
            reste += 1
            print(f"{rel}: {'; '.join(manque)}")
    print(f"{reste} PDF(s) to look at" if reste else "every PDF is clean")
    return reste


if __name__ == "__main__":
    if sys.argv[1:] == ["--verifier"]:
        sys.exit(1 if verifier() else 0)
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    nettoyer(sys.argv[1], sys.argv[2])
