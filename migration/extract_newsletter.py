"""Copy the Infomaniak newsletter embed from the live contact page into a Hugo partial."""
import sys
from bs4 import BeautifulSoup
s = BeautifulSoup(open("raw/pg_coordonnees.html").read(), "html.parser")
for w in s.select('[data-widget_type="html.default"]'):
    if "newsletter.infomaniak.com" in str(w):
        inner = w.select_one(".elementor-widget-container") or w
        html = inner.decode_contents().strip()
        open("../site/layouts/partials/newsletter-infomaniak.html", "w").write(
            "{{/* Infomaniak newsletter webform, copied unchanged from lecart.ch/coordonnees (webform 24739) */}}\n" + html + "\n")
        print(len(html))
        for sc in inner.select("script"): print("SCRIPT", sc.get("src"), (sc.string or "")[:300])
