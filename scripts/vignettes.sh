#!/bin/sh
# Makes the small picture (first page) of each PDF listed in site/data/bulletins.yaml, beside the
# PDF and with the same name: X.pdf -> X.jpg. Pictures that exist are kept; delete one to redo it.
# Needs pdftoppm (brew install poppler). Run it after adding a bulletin, then commit the .jpg.
set -eu
cd "$(dirname "$0")/../site"
sed -n 's/^ *pdf: *//p' data/bulletins.yaml | while IFS= read -r pdf; do
  sortie="static${pdf%.pdf}"
  [ -e "$sortie.jpg" ] && continue
  pdftoppm -f 1 -l 1 -singlefile -jpeg -jpegopt quality=82 -scale-to-x 420 -scale-to-y -1 "static$pdf" "$sortie"
  echo "made $sortie.jpg"
done
