"""Checks run before every commit (.githooks/pre-commit), on the files being committed.

They come from the site audit of 30 December 2026. Stops the commit (fix, then commit again):
- a PDF in uploads that still carries its author, software, company or keywords, XMP metadata, or no title
  (fix: scripts/pdf-propre.py, see AGENTS.md "PDFs: clean them before they go on the site"),
- a file in uploads whose name has a space or an accent (links break),
- the git-ignored test settings (site/config/test-google/) or a private key.

Warns only (the commit goes on; say it to the person and offer to fix it):
- a PDF over 3 MB, or a scan without text,
- a picture over 300 KB in uploads (the site makes light copies of pictures shown in the text, but a big
  file still weighs on the repository and on links straight to it),
- an em-dash added in a page of the association (not in word-for-word texts: publications, affaires, bulletins).

Usage: uv run --quiet --no-project --with pikepdf python -I scripts/verifier-commit.py [files…]
Without files, it checks what is staged (git diff --cached).
"""
import pathlib
import re
import subprocess
import sys

import pikepdf

RACINE = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RACINE / "scripts"))
from importlib import util as _u  # noqa: E402

_spec = _u.spec_from_file_location("pdf_propre", RACINE / "scripts" / "pdf-propre.py")
pdf_propre = _u.module_from_spec(_spec)
_spec.loader.exec_module(pdf_propre)

IMAGE_LOURDE = 300 * 1024
erreurs, avertissements = [], []


def fichiers_indexes():
    sortie = subprocess.run(["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
                            cwd=RACINE, capture_output=True, check=True).stdout
    return [f for f in sortie.decode().split("\0") if f]


def lignes_ajoutees(f):
    diff = subprocess.run(["git", "diff", "--cached", "-U0", "--", f], cwd=RACINE,
                          capture_output=True, text=True).stdout
    return [l[1:] for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++")]


def mot_pour_mot(chemin):
    """Publications, affaires and bulletins copy a PDF word for word: their wording is not ours to change."""
    try:
        debut = chemin.read_text(encoding="utf-8")[:2000]
    except OSError:
        return False
    return "layout: publication" in debut


def verifier(rel):
    chemin = RACINE / rel
    if not chemin.exists():
        return
    if rel.startswith("site/config/test-google/"):
        erreurs.append(f"{rel}: the local test settings must never be committed (they point at the real Apps Script).")
        return
    if rel.startswith("site/static/uploads/"):
        nom = chemin.name
        if " " in nom or not nom.isascii():
            erreurs.append(f"{rel}: rename the file without spaces or accents (and update its links).")
        ext = chemin.suffix.lower()
        taille = chemin.stat().st_size
        if ext == ".pdf":
            try:
                with pikepdf.open(chemin) as p:
                    champs, xmp = pdf_propre.a_nettoyer(p)
                    titre = str(p.docinfo.get("/Title", "")).strip()
                    scan = pdf_propre.sans_texte(p)
            except Exception:
                erreurs.append(f"{rel}: not a readable PDF.")
                return
            manque = (["no title"] if not titre else []) + (["fields " + ", ".join(champs)] if champs else []) \
                + (["XMP metadata"] if xmp else [])
            if manque:
                erreurs.append(f"{rel}: {'; '.join(manque)}. Clean it: uv run --no-project --with pikepdf "
                               f"python -I scripts/pdf-propre.py {rel} \"<titre du document>\"")
            if taille > pdf_propre.TROP_LOURD:
                avertissements.append(f"{rel}: {taille / 1e6:.1f} MB. Compress it (same name), check page 1 looks the same.")
            if scan:
                avertissements.append(f"{rel}: a scan without text (no search, no screen reader). Ask for the original export.")
        elif ext in (".jpg", ".jpeg", ".png", ".webp", ".gif") and taille > IMAGE_LOURDE:
            avertissements.append(f"{rel}: picture of {taille / 1e3:.0f} KB. For a photo: sips -Z 2000 (JPEG); a poster can be smaller.")
        return
    if chemin.suffix in (".md", ".yaml", ".toml", ".html", ".js", ".gs", ".mjs", ".py", ".css"):
        ajoutees = lignes_ajoutees(rel)
        if any(re.search(r"-----BEGIN [A-Z ]*PRIVATE KEY", l) for l in ajoutees):
            erreurs.append(f"{rel}: a private key. Never commit one (the repository is public).")
        if rel.startswith("site/") and rel.endswith((".md", ".yaml")) and not mot_pour_mot(chemin):
            n = sum(l.count("\u2014") for l in ajoutees)
            if n:
                avertissements.append(f"{rel}: {n} em-dash(es) added. The site uses a colon, a comma or brackets instead.")


def main():
    fichiers = sys.argv[1:] or fichiers_indexes()
    for f in fichiers:
        verifier(f)
    for a in avertissements:
        print(f"  attention: {a}")
    for e in erreurs:
        print(f"  STOP: {e}")
    if erreurs:
        print(f"{len(erreurs)} problem(s): the commit is stopped. Fix them and commit again.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
