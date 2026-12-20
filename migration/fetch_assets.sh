#!/bin/bash
# Download every upload listed in out/assets.txt into ../site/static/uploads/
cd "$(dirname "$0")"
while read -r u; do
  rel="$(python3 -c 'import sys,urllib.parse;print(urllib.parse.unquote(sys.argv[1]))' "${u#https://lecart.ch/wp-content/uploads/}")"
  dest="../site/static/uploads/$rel"
  [ -s "$dest" ] && continue
  mkdir -p "$(dirname "$dest")"
  curl -sS -f -A "Mozilla/5.0 (Macintosh) site-migration" -o "$dest" "$u" || echo "FAILED $u"
  sleep 1
done < out/assets.txt
echo DONE
