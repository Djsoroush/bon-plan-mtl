"""Checks events.json before it is saved, so a bad edit can't break the site.

Run: python3 scripts/check_events.py   (prints problems; exit code 1 if any)
"""
import datetime as dt
import json
import re
import sys

CATS = {"free", "shows", "music", "nights"}
TAGS = {"free", "best", "promo", "value", "popular", "unique", "selling", "onenight", "soldout", None}
BAD_URL_ENDINGS = ("/programming", "/programmation", "/free-activities", "/activites-gratuites", "/en", "/fr", "/en/", "/fr/")
WEEKDAYS = ("sun", "mon", "tue", "wed", "thu", "fri", "sat")
errors = []
not_daily = []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def date(where, value, field):
    try:
        return dt.date.fromisoformat(value)
    except (TypeError, ValueError):
        err(where, f"{field} must be YYYY-MM-DD, got {value!r}")


def pair(where, obj, field):
    v = obj.get(field)
    if not (isinstance(v, dict) and isinstance(v.get("en"), str) and isinstance(v.get("fr"), str) and v["en"] and v["fr"]):
        err(where, f"{field} needs non-empty 'en' and 'fr' text")


try:
    data = json.load(open("events.json", encoding="utf-8"))
except Exception as e:  # noqa: BLE001
    sys.exit(f"events.json is not valid JSON: {e}")

for key in ("updated", "events", "codes", "sales"):
    if key not in data:
        err("events.json", f"missing top-level '{key}'")
date("events.json", data.get("updated"), "updated")

seen = set()
for i, e in enumerate(data.get("events", [])):
    w = f"event {i} ({e.get('id', '?')})"
    if not e.get("id"):
        err(w, "missing id")
    elif e["id"] in seen:
        err(w, "duplicate id")
    seen.add(e.get("id"))
    if e.get("category") not in CATS:
        err(w, f"category must be one of {sorted(CATS)}")
    if e.get("tag") not in TAGS:
        err(w, f"unknown tag {e.get('tag')!r}")
    for f in ("title", "desc", "when", "price"):
        pair(w, e, f)
    if not isinstance(e.get("where"), str) or not e["where"]:
        err(w, "missing where")
    s, en = date(w, e.get("start"), "start"), date(w, e.get("end"), "end")
    if s and en and en < s:
        err(w, "end is before start")
    date(w, e.get("added"), "added")
    tms = e.get("times")
    if tms is not None and not (isinstance(tms, list) and all(isinstance(x, str) and len(x) in (4, 5) and ":" in x for x in tms)):
        err(w, 'times must be a list like ["19:30"]')
    r = e.get("recurring")
    if r not in (None, "any") and not (isinstance(r, str) and r.startswith("weekly:") and r[7:].isdigit() and 0 <= int(r[7:]) <= 6):
        err(w, "recurring must be null, 'any' or 'weekly:0'…'weekly:6'")
    # Runs that are not open every day: "dates" (the only days it is on) or "closed" (weekdays or dates it is not).
    for fld in ("dates", "closed"):
        v = e.get(fld)
        if v is None:
            continue
        if not isinstance(v, list) or not v:
            err(w, f"{fld} must be a non-empty list")
            continue
        for x in v:
            if fld == "closed" and x in WEEKDAYS:
                continue
            day = date(w, x, fld)
            if day and s and en and not s <= day <= en:
                err(w, f"{fld}: {x} is outside start–end")
    if e.get("dates") and e.get("closed"):
        err(w, "use dates or closed, not both")
    if not r and not e.get("dates") and not e.get("closed") and s and en and (en - s).days >= 6 \
            and re.search(r"weekend|select|some |closed|sat & sun|\d+ shows|mostly", str((e.get("when") or {}).get("en")), re.I):
        not_daily.append(e.get("id"))
    if e.get("lang") not in (None, "fr"):
        err(w, "lang must be null or 'fr'")
    m = e.get("min")
    if m is not None and not isinstance(m, (int, float)):
        err(w, "min must be a number or null")
    url = e.get("url", "")
    if not isinstance(url, str) or not url.startswith("https://"):
        err(w, "url must start with https://")
    elif e.get("source") != "ticketmaster" and url.rstrip("/").endswith(tuple(x.rstrip("/") for x in BAD_URL_ENDINGS)):
        err(w, f"url looks like a general listing page, not the event's own page: {url}")

# Festivals: {"id", "name", "short", "desc", "start", "end", "where", "url", "deals": [{en, fr}], "added"}.
# A festival's shows are normal events with "festival": "<festival id>".
fest_ids = set()
for i, f in enumerate(data.get("festivals", [])):
    w = f"festival {i} ({f.get('id', '?')})"
    if not f.get("id"):
        err(w, "missing id")
    elif f["id"] in fest_ids:
        err(w, "duplicate id")
    fest_ids.add(f.get("id"))
    for fld in ("name", "short", "desc"):
        pair(w, f, fld)
    s, en = date(w, f.get("start"), "start"), date(w, f.get("end"), "end")
    if s and en and en < s:
        err(w, "end is before start")
    date(w, f.get("added"), "added")
    if not isinstance(f.get("where"), str) or not f["where"]:
        err(w, "missing where")
    if not str(f.get("url", "")).startswith("https://"):
        err(w, "url must start with https://")
    for j, deal in enumerate(f.get("deals") or []):
        pair(f"{w} deal {j}", {"x": deal}, "x")
shows = {}
for e in data.get("events", []):
    fid = e.get("festival")
    if fid is None:
        continue
    if fid not in fest_ids:
        err(f"event {e.get('id')}", f"festival {fid!r} is not in the 'festivals' list")
    shows[fid] = shows.get(fid, 0) + 1
for fid in fest_ids:
    if not shows.get(fid):
        err(f"festival {fid}", "has no shows yet (add events with \"festival\": \"%s\")" % fid)

# Map positions for "Near me": {"Venue name": [latitude, longitude]}
import re as _re
venues = data.get("venues", {})
if not isinstance(venues, dict):
    err("events.json", "venues must be an object of name: [latitude, longitude]")
    venues = {}
for name, ll in venues.items():
    if not (isinstance(ll, list) and len(ll) == 2 and all(isinstance(x, (int, float)) for x in ll) and 45.0 < ll[0] < 46.2 and -74.5 < ll[1] < -73.0):
        err(f"venue {name}", "needs [latitude, longitude] in the Montreal area, e.g. [45.5084, -73.5664]")
missing = set()
for e in data.get("events", []):
    if e.get("source") == "ticketmaster":
        continue
    v = _re.split(r",| · | – ", _re.sub(r"\s*\([^)]*\)\s*", " ", e.get("where", "")))[0].strip()
    if v and v not in venues:
        missing.add(v)
if missing:
    print("Note: add map positions to \"venues\" for: " + ", ".join(sorted(missing)))

for i, c in enumerate(data.get("codes", [])):
    w = f"code {i} ({c.get('org', '?')})"
    if not c.get("org"):
        err(w, "missing org")
    pair(w, c, "offer")
    pair(w, c, "note")
    if c.get("ends") is not None:
        date(w, c["ends"], "ends")

for i, s in enumerate(data.get("sales", [])):
    for f in ("when", "name", "note"):
        pair(f"sale {i}", s, f)

if not_daily:
    print("Note: not open every day? Add \"dates\" or \"closed\" to: " + ", ".join(not_daily))

if errors:
    print("Problems found:")
    print("\n".join(" - " + x for x in errors))
    sys.exit(1)
print(f"OK: {len(data['events'])} events, {len(data.get('festivals', []))} festivals, {len(data['codes'])} codes, {len(data['sales'])} sale-calendar items.")
