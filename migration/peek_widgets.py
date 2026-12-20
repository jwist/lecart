import json, re
from bs4 import BeautifulSoup
want = ["nested-accordion.default","call-to-action.default","icon-box.default","image-box.default","posts.cards","loop-carousel.post","image-carousel.default","video.default","html.default","button.default","shortcode.default"]
seen = set()
for f in ["raw/pages_full.json", "raw/posts_full.json"]:
    for p in json.load(open(f)):
        s = BeautifulSoup(p["content"]["rendered"], "html.parser")
        for w in s.select("[data-widget_type]"):
            t = w["data-widget_type"]
            if t in want and t not in seen:
                seen.add(t)
                h = str(w)
                h = re.sub(r'\s+', ' ', h)
                print(f"\n===== {t} ({p['slug']}) settings={w.get('data-settings','')[:300]}\n{h[:1400]}")
