"""Checks events.json, so a mistake in the data can't break the site.

    python3 scripts/check_events.py                  # before saving: also compares with the last commit
    python3 scripts/check_events.py --against <ref>  # compares with that git version (GitHub uses this)
    python3 scripts/check_events.py --live           # compares with the live site (Cloudflare uses this)

"Problems" stop the change (exit code 1). "Please check" lines only warn: they are guesses from the text.
It runs in three places: by the update tasks before they commit, on GitHub for every change
(.github/workflows/check.yml), and on Cloudflare as the build command, where a problem stops the publishing.
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
import urllib.request
from zoneinfo import ZoneInfo

LIVE = "https://bonplanmtl.pages.dev/events.json"
CATS = {"free", "shows", "music", "nights"}
TAGS = {"free", "best", "promo", "value", "popular", "unique", "selling", "onenight", "soldout", None}
BAD_URL_ENDINGS = ("/programming", "/programmation", "/free-activities", "/activites-gratuites", "/en", "/fr", "/en/", "/fr/")
WEEKDAYS = ("sun", "mon", "tue", "wed", "thu", "fri", "sat")
EVENT_FIELDS = {"id", "category", "title", "desc", "where", "start", "end", "dates", "closed", "recurring", "when", "price", "min",
                "tag", "lang", "url", "added", "image", "times", "festival", "rates"}
FEST_FIELDS = {"id", "name", "short", "desc", "where", "start", "end", "deals", "url", "added"}
TOP_FIELDS = {"updated", "festivals", "events", "codes", "sales", "venues"}
ID = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")
DAY = re.compile(r"(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])")
TIME = re.compile(r"([01]?\d|2[0-3]):[0-5]\d")
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.\w+")
FREE = re.compile(r"free|pay what|no cover|\$0\b", re.I)
MONTHS_EN = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
MONTHS_FR = ("janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc")


def months_en(text):
    return {MONTHS_EN.index(m) + 1 for m in re.findall(r"\b(%s)[a-z]*\.?(?=\s*\d)" % "|".join(MONTHS_EN), text)}


def months_fr(text):
    return {MONTHS_FR.index(m) + 1 for m in re.findall(r"\d(?:er)?\s+(%s)" % "|".join(MONTHS_FR), text.lower())}


def texts(value):
    """Every piece of text inside a value."""
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for v in value.values():
            yield from texts(v)
    elif isinstance(value, list):
        for v in value:
            yield from texts(v)


def check(data, today, before=None):
    """Returns (problems, notes). `before` is the version to compare with, to notice deleted events."""
    errors, notes = [], []

    def err(where, msg):
        errors.append(f"{where}: {msg}")

    def date(where, value, field, limit=True):
        try:
            day = dt.date.fromisoformat(value)
        except (TypeError, ValueError):
            err(where, f"{field} must be YYYY-MM-DD, got {value!r}")
            return None
        if limit and not dt.date(2025, 1, 1) <= day <= today + dt.timedelta(days=3 * 365):
            err(where, f"{field} is {value}: is the year right?")
        return day

    def pair(where, obj, field):
        v = obj.get(field)
        if not (isinstance(v, dict) and all(isinstance(v.get(k), str) and v[k].strip() for k in ("en", "fr"))):
            err(where, f"{field} needs non-empty 'en' and 'fr' text")
            return False
        return True

    def common(where, obj, fields, seen):
        """What events and festivals share: id, known fields, clean text, place, dates, link."""
        i = obj.get("id")
        if not i:
            err(where, "missing id")
        elif not isinstance(i, str) or not ID.fullmatch(i):
            err(where, "id may only have small letters, numbers and dashes")
        elif i in seen:
            err(where, "duplicate id")
        seen.add(str(i))
        for k in sorted(set(obj) - fields):
            err(where, f"unknown field {k!r} (a typing mistake?)")
        for t in texts(obj):
            if "<" in t or ">" in t:
                err(where, f"text must not contain HTML: {t!r}")
            if EMAIL.search(t):
                err(where, "text must not contain an email address")
        if not isinstance(obj.get("where"), str) or not obj["where"]:
            err(where, "missing where")
        s, en = date(where, obj.get("start"), "start"), date(where, obj.get("end"), "end")
        if s and en and en < s:
            err(where, "end is before start")
        added = date(where, obj.get("added"), "added")
        if added and added > today + dt.timedelta(days=1):
            err(where, "added is in the future")
        if not isinstance(obj.get("url"), str) or not obj["url"].startswith("https://"):
            err(where, "url must start with https://")
        return s, en

    if not isinstance(data, dict):
        return ["events.json must be an object"], notes
    for key in sorted(TOP_FIELDS - set(data)):
        err("events.json", f"missing top-level '{key}'")
    for key in sorted(set(data) - TOP_FIELDS):
        err("events.json", f"unknown top-level '{key}'")
    for key in ("events", "festivals", "codes", "sales"):
        if not isinstance(data.get(key, []), list) or not all(isinstance(x, dict) for x in data.get(key, [])):
            return errors + [f"events.json: '{key}' must be a list of objects"], notes
    updated = date("events.json", data.get("updated"), "updated")
    if updated and updated > today + dt.timedelta(days=1):
        err("events.json", f"updated is in the future: {data['updated']}")

    events, festivals = data.get("events", []), data.get("festivals", [])
    seen, same, not_daily = set(), {}, []
    for i, e in enumerate(events):
        w = f"event {i} ({e.get('id', '?')})"
        s, en = common(w, e, EVENT_FIELDS, seen)
        if e.get("category") not in CATS:
            err(w, f"category must be one of {sorted(CATS)}")
        if e.get("tag") not in TAGS:
            err(w, f"unknown tag {e.get('tag')!r}")
        ok = {f: pair(w, e, f) for f in ("title", "desc", "when", "price")}
        tms = e.get("times")
        if tms is not None and not (isinstance(tms, list) and tms and all(isinstance(x, str) and TIME.fullmatch(x) for x in tms)):
            err(w, 'times must be a list of real 24-hour times, like ["19:30"]')
            tms = None
        r = e.get("recurring")
        if r not in (None, "any") and not (isinstance(r, str) and re.fullmatch(r"weekly:[0-6]", r)):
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
        if ok["when"] and not r and not e.get("dates") and not e.get("closed") and s and en and (en - s).days >= 6 \
                and re.search(r"weekend|select|some |closed|sat & sun|\d+ shows|mostly", e["when"]["en"], re.I):
            not_daily.append(str(e.get("id")))
        if e.get("lang") not in (None, "fr"):
            err(w, "lang must be null or 'fr'")
        m = e.get("min")
        if m is not None and (isinstance(m, bool) or not isinstance(m, (int, float)) or m < 0):
            err(w, "min must be a number (0 or more) or null")
        if ok["price"] and "$" in e["price"]["en"] and not FREE.search(e["price"]["en"]) and (e.get("tag") == "free" or m == 0):
            err(w, f"marked as free, but the price is {e['price']['en']!r}")
        # "My price": what young people (18–34) and students pay.
        rates = e.get("rates")
        if rates is not None:
            if not isinstance(rates, dict) or not rates or set(rates) - {"young", "student"}:
                err(w, "rates may only have 'young' (18–34) and 'student'")
            else:
                for k in rates:
                    pair(f"{w} rates", rates, k)
        url = e.get("url")
        if isinstance(url, str) and url.rstrip("/").endswith(tuple(x.rstrip("/") for x in BAD_URL_ENDINGS)):
            err(w, f"url looks like a general listing page, not the event's own page: {url}")
        if ok["title"]:
            key = (e["title"]["en"].strip().lower(), e.get("where"), e.get("start"), tuple(tms or ()))
            if key in same:
                err(w, f"same title, place, date and time as {same[key]}")
            same[key] = e.get("id")
        # Dates written in the text: compared with start–end and with the French text. Only a warning.
        if ok["when"] and s and en and s <= en:
            a, b = months_en(e["when"]["en"]), months_fr(e["when"]["fr"])
            run = {(s.month - 1 + k) % 12 + 1 for k in range((en.year - s.year) * 12 + en.month - s.month + 1)}
            if a - run:
                notes.append(f"Please check {e.get('id')}: the text says {e['when']['en']!r}, but the dates are {s} to {en}")
            if a != b:
                notes.append(f"Please check {e.get('id')}: English and French dates differ: {e['when']['en']!r} / {e['when']['fr']!r}")

    # Festivals: {"id", "name", "short", "desc", "start", "end", "where", "url", "deals": [{en, fr}], "added"}.
    # A festival's shows are normal events with "festival": "<festival id>".
    fest_ids = set()
    for i, f in enumerate(festivals):
        w = f"festival {i} ({f.get('id', '?')})"
        common(w, f, FEST_FIELDS, fest_ids)
        for fld in ("name", "short", "desc"):
            pair(w, f, fld)
        for j, deal in enumerate(f.get("deals") or []):
            pair(f"{w} deal {j}", {"x": deal}, "x")
    used = {e["festival"] for e in events if e.get("festival") is not None}
    for e in events:
        if e.get("festival") is not None and e["festival"] not in fest_ids:
            err(f"event {e.get('id')}", f"festival {e['festival']!r} is not in the 'festivals' list")
    for fid in sorted(fest_ids - used):
        err(f"festival {fid}", "has no shows yet (add events with \"festival\": \"%s\")" % fid)

    # Map positions for "Near me": {"Venue name": [latitude, longitude]}
    venues = data.get("venues", {})
    if not isinstance(venues, dict):
        err("events.json", "venues must be an object of name: [latitude, longitude]")
        venues = {}
    for name, ll in venues.items():
        if not (isinstance(ll, list) and len(ll) == 2 and all(isinstance(x, (int, float)) for x in ll) and 45.0 < ll[0] < 46.2 and -74.5 < ll[1] < -73.0):
            err(f"venue {name}", "needs [latitude, longitude] in the Montreal area, e.g. [45.5084, -73.5664]")
    missing = {re.split(r",| · | – ", re.sub(r"\s*\([^)]*\)\s*", " ", str(e.get("where") or "")))[0].strip() for e in events} - set(venues) - {""}
    if missing:
        notes.append("Add map positions to \"venues\" for: " + ", ".join(sorted(missing)))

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
        # Sale reminders: "id", "remind" (the day of the reminder, MM-DD) and, if known, "last" (last day of the sale).
        if s.get("remind") is not None or s.get("last") is not None:
            if not isinstance(s.get("id"), str) or not ID.fullmatch(s["id"]):
                err(f"sale {i}", "needs an id with small letters, numbers and dashes")
            for f in ("remind", "last"):
                if (f == "remind" or s.get(f) is not None) and not (isinstance(s.get(f), str) and DAY.fullmatch(s[f])):
                    err(f"sale {i}", f"{f} must be MM-DD, like 09-20")
    if not_daily:
        notes.append("Not open every day? Add \"dates\" or \"closed\" to: " + ", ".join(not_daily))

    # Events are never deleted (past ones stay on the site, and shared links must keep working).
    if before:
        for key in ("events", "festivals"):
            gone = [x["id"] for x in before.get(key, []) if x.get("id") not in {y.get("id") for y in data.get(key, [])}]
            if gone:
                err("events.json", f"{len(gone)} {key} deleted: {', '.join(gone[:10])}{'…' if len(gone) > 10 else ''}")
        if len(data.get("codes", [])) < len(before.get("codes", [])):
            err("events.json", "a promo code was deleted")
    return errors, notes


def version(ref):
    """events.json as it was in a git version, or None if there is no such version here."""
    out = subprocess.run(["git", "show", f"{ref}:events.json"], capture_output=True)
    try:
        return json.loads(out.stdout) if out.returncode == 0 else None
    except ValueError:
        return None


def live():
    """events.json on the live site now. Only the main branch is compared: a preview may be older."""
    if os.environ.get("CF_PAGES_BRANCH", "main") != "main":
        return None
    try:
        req = urllib.request.Request(LIVE, headers={"User-Agent": "BonPlanMTL-check/1.0"})
        return json.load(urllib.request.urlopen(req, timeout=20))
    except (OSError, ValueError) as e:
        print(f"Note: could not read the live site, so deleted events were not checked ({e})")
        return None


def main():
    ap = argparse.ArgumentParser(description="Checks events.json")
    ap.add_argument("--against", default="HEAD", help="git version to compare with (default: the last commit)")
    ap.add_argument("--live", action="store_true", help="compare with the live site instead")
    args = ap.parse_args()
    try:
        with open("events.json", encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, ValueError) as e:
        sys.exit(f"events.json is not valid JSON: {e}")
    today = dt.datetime.now(ZoneInfo("America/Toronto")).date()
    errors, notes = check(data, today, live() if args.live else version(args.against))
    on_github = os.environ.get("GITHUB_ACTIONS") == "true"
    for n in notes:
        print(f"::warning file=events.json::{n}" if on_github else f"Note: {n}")
    if errors:
        print("Problems found:")
        print("\n".join(f"::error file=events.json::{x}" if on_github else f" - {x}" for x in errors))
        sys.exit(1)
    print(f"OK: {len(data['events'])} events, {len(data['festivals'])} festivals, {len(data['codes'])} codes, {len(data['sales'])} sale-calendar items.")


if __name__ == "__main__":
    main()
