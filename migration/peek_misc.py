import json, re
from bs4 import BeautifulSoup
s = BeautifulSoup(open("raw/home.html").read(), "html.parser")
pop = s.select('[data-elementor-type="popup"]')
for p in pop:
    for t in p(["script","style"]): t.decompose()
    print("POPUP", p.get("data-elementor-id"), " | ".join(p.stripped_strings)[:600]); print([a.get("href") for a in p.select("a[href]")])
c = BeautifulSoup(open("raw/pg_coordonnees.html").read(), "html.parser")
for w in c.select('[data-widget_type="html.default"]'):
    print("NEWSLETTER EMBED:\n", re.sub(r"\s+"," ",str(w))[:3000])
for f in c.select("form"): print("FORM", f.get("name"), [ (i.get("name"), i.get("type"), i.has_attr("required")) for i in f.select("input,textarea,select")])
so = BeautifulSoup(open("raw/pg_soutenir.html").read(), "html.parser")
for f in so.select("form"): print("FORM", f.get("name"), [ (i.get("name"), i.get("type"), i.get("value"), i.has_attr("required")) for i in f.select("input,textarea,select")], " | ".join(f.stripped_strings)[:300])
