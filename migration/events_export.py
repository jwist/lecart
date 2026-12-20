"""Export the WordPress events (The Events Calendar) for Google Calendar.

Writes:
  out/lecart-evenements.ics       import this into the association's Google Calendar
                                  (Google Calendar > Settings > Import & export)
  ../mock/calendar-events.json    the same events in the shape the Calendar API returns,
                                  served by the local mock for testing
  ../site/static/demo-agenda/calendars/demo/events
                                  the same again, as a static file: the demo agenda of
                                  the GitHub Pages preview (config/pages/hugo.toml)

Also adds the three "Groupe de Proches" meetings that are only listed as text in the
"Programme des rencontres" block of /actions-concretes/ (17h30-19h30, Yverdon, per that page).

Run:  uv run --with beautifulsoup4 python -I events_export.py
"""
import html
import json
import re
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
TZ = ZoneInfo("Europe/Zurich")
CAL_ID = "lecart-poc@group.calendar.google.com"

raw = json.load(open(HERE / "raw" / "events_full.json"))["events"]


def text(h: str) -> str:
    s = BeautifulSoup(h, "html.parser")
    for a in s.select("a[href]"):
        if a["href"] not in a.get_text():
            a.append(f" ({a['href']})")
    for br in s.select("br"):
        br.replace_with("\n")
    for p in s.select("p, li, h1, h2, h3, h4"):
        p.append("\n")
    t = html.unescape(s.get_text())
    t = t.replace("\u00a0", " ")
    return re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", t)).strip()


events = []
for e in raw:
    start = datetime.fromisoformat(e["start_date"])
    end = datetime.fromisoformat(e["end_date"])
    venue = e["venue"] if isinstance(e["venue"], dict) else {}
    loc = ", ".join(x for x in [venue.get("venue"), venue.get("address"), venue.get("city")] if x)
    events.append({
        "uid": f"wp-event-{e['id']}@lecart.ch",
        "summary": html.unescape(e["title"]),
        "all_day": e["all_day"],
        "start": start, "end": end,
        "location": loc,
        "description": text(e["description"]),
        "description_html": e["description"],
        "source": e["url"],
    })

PROGRAMME = [
    ("2026-12-15", "Entre nous – Fête de fin d’année"),
    ("2027-01-26", "Entre nous – Rencontre libre"),
    ("2027-03-30", "Entre nous – Rencontre libre"),
]
for d, title in PROGRAMME:
    day = date.fromisoformat(d)
    events.append({
        "uid": f"programme-{d}@lecart.ch",
        "summary": f"Groupe de Proches : {title}",
        "all_day": False,
        "start": datetime.combine(day, datetime.min.time()).replace(hour=17, minute=30),
        "end": datetime.combine(day, datetime.min.time()).replace(hour=19, minute=30),
        "location": "Yverdon-les-Bains",
        "description": "Rencontre du Groupe de Proches. Une invitation est envoyée par e-mail aux membres du groupe.",
        "description_html": None,
        "source": "https://lecart.ch/actions-concretes/#groupe-de-proches",
    })
events.sort(key=lambda x: x["start"])


# ------------------------------------------------------------------ .ics
def esc(s: str) -> str:
    return s.replace("\\", "\\\\").replace("\n", "\\n").replace(",", "\\,").replace(";", "\\;")


def fold(line: str) -> str:
    out, b = [], line.encode()
    while len(b) > 75:
        cut = 75
        while (b[cut] & 0xC0) == 0x80:
            cut -= 1
        out.append(b[:cut].decode()); b = b" " + b[cut:]
    out.append(b.decode())
    return "\r\n".join(out)


lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//L'ECART//Migration WordPress//FR", "CALSCALE:GREGORIAN",
         "X-WR-CALNAME:L’ÉCART – Agenda", "X-WR-TIMEZONE:Europe/Zurich"]
stamp = datetime.now(ZoneInfo("UTC")).strftime("%Y%m%dT%H%M%SZ")
for ev in events:
    lines += ["BEGIN:VEVENT", f"UID:{ev['uid']}", f"DTSTAMP:{stamp}"]
    if ev["all_day"]:
        lines += [f"DTSTART;VALUE=DATE:{ev['start']:%Y%m%d}",
                  f"DTEND;VALUE=DATE:{(ev['end'].date() + timedelta(days=1)):%Y%m%d}"]
    else:
        lines += [f"DTSTART;TZID=Europe/Zurich:{ev['start']:%Y%m%dT%H%M%S}",
                  f"DTEND;TZID=Europe/Zurich:{ev['end']:%Y%m%dT%H%M%S}"]
    lines.append(f"SUMMARY:{esc(ev['summary'])}")
    if ev["location"]:
        lines.append(f"LOCATION:{esc(ev['location'])}")
    if ev["description"]:
        lines.append(f"DESCRIPTION:{esc(ev['description'])}")
    lines.append("END:VEVENT")
lines.append("END:VCALENDAR")
(HERE / "out").mkdir(exist_ok=True)
(HERE / "out" / "lecart-evenements.ics").write_text("\r\n".join(fold(l) for l in lines) + "\r\n")


# ------------------------------------------------------------------ Calendar API shape
def api_time(ev, which):
    t = ev[which]
    if ev["all_day"]:
        d = t.date() + (timedelta(days=1) if which == "end" else timedelta(0))
        return {"date": d.isoformat()}
    return {"dateTime": t.replace(tzinfo=TZ).isoformat(), "timeZone": "Europe/Zurich"}


items = []
for i, ev in enumerate(events):
    # Google gives HTML for events typed in its UI and plain text for imported ones:
    # the mock mixes both so the page is tested with each.
    desc = ev["description_html"] if (ev["description_html"] and i % 2 == 0) else ev["description"]
    items.append({
        "kind": "calendar#event", "id": f"poc{i:03d}", "status": "confirmed",
        "htmlLink": f"https://www.google.com/calendar/event?eid=poc{i:03d}",
        "summary": ev["summary"], "description": desc, "location": ev["location"] or None,
        "start": api_time(ev, "start"), "end": api_time(ev, "end"),
        "iCalUID": ev["uid"], "eventType": "default",
    })
for it in items:
    if it["location"] is None:
        del it["location"]
mock = HERE.parent / "mock"
mock.mkdir(exist_ok=True)
json.dump({"calendarId": CAL_ID, "items": items}, open(mock / "calendar-events.json", "w"), ensure_ascii=False, indent=1)
demo = HERE.parent / "site" / "static" / "demo-agenda" / "calendars" / "demo"
demo.mkdir(parents=True, exist_ok=True)
json.dump({"calendarId": "demo", "items": items}, open(demo / "events", "w"), ensure_ascii=False, indent=1)
print(f"{len(events)} events → out/lecart-evenements.ics, mock/calendar-events.json and the demo agenda")
for ev in events:
    print(f"  {ev['start']:%Y-%m-%d %H:%M}  {'all-day ' if ev['all_day'] else ''}{ev['summary']}")
