import json, sys, collections
from bs4 import BeautifulSoup
c = collections.Counter(); where = collections.defaultdict(set); ids = collections.defaultdict(list)
for f in ["raw/pages_full.json", "raw/posts_full.json"]:
    for p in json.load(open(f)):
        s = BeautifulSoup(p["content"]["rendered"], "html.parser")
        ws = s.select("[data-widget_type]")
        if not ws: c["(no elementor)"] += 1; where["(no elementor)"].add(p["slug"])
        for w in ws:
            c[w["data-widget_type"]] += 1; where[w["data-widget_type"]].add(p["slug"])
        for e in s.select("[id]"):
            if not e["id"].startswith(("e-n-", "elementor")): ids[p["slug"]].append(e["id"])
for k, v in c.most_common(): print(f"{v:5} {k:40} {sorted(where[k])[:6]}")
print({k: v for k, v in ids.items()})
