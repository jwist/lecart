import sys
from bs4 import BeautifulSoup
s = BeautifulSoup(open(sys.argv[1]).read(), "html.parser")
logo = s.select_one(".elementor-widget-theme-site-logo img")
print("LOGO", logo and logo.get("src"))
for loc in ["header", "footer"]:
    el = s.select_one(f".elementor-location-{loc}")
    if not el: continue
    for t in el(["script", "style"]): t.decompose()
    print(loc.upper(), " | ".join(el.stripped_strings)[:1200])
    for a in el.select("a[href]"):
        if "lecart.ch" not in a["href"]: print("  ext", a["href"], "|", a.get_text(" ", strip=True), "|", a.get("aria-label"))
    for i in el.select("img"): print("  img", i.get("src"), i.get("alt"))
main = s.select_one('[data-elementor-type="wp-page"]')
for i in main.select("img"): print("main img", i.get("src"), "|", i.get("alt"))
for a in main.select("a[href]"): print("main a", a["href"], "|", a.get_text(" ", strip=True)[:60])
