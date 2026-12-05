"""Adds upcoming Montreal music and theatre events from Ticketmaster to events.json.

Runs on GitHub Actions every 2 days. Hand-picked events are never changed.
Needs the secret TM_API_KEY (free Ticketmaster developer key).
"""
import datetime as dt
import json
import os
import sys
import urllib.parse
import urllib.request

FILE = "events.json"
DAYS_AHEAD = 90
MAX_EVENTS = 40
SKIP_WORDS = ("parking", "package", "vip", "upgrade", "voucher", "gift card", "stationnement", "forfait")
CATEGORY = {"Music": "music", "Arts & Theatre": "shows"}
MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MON_FR = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
DAY_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
DAY_FR = ["Lun.", "Mar.", "Mer.", "Jeu.", "Ven.", "Sam.", "Dim."]


def fetch(key, start, end, segment):
    params = {
        "apikey": key, "city": "Montreal", "countryCode": "CA", "segmentName": segment,
        "startDateTime": start.strftime("%Y-%m-%dT00:00:00Z"), "endDateTime": end.strftime("%Y-%m-%dT23:59:59Z"),
        "sort": "date,asc", "size": "200", "locale": "*",
    }
    url = "https://app.ticketmaster.com/discovery/v2/events.json?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r).get("_embedded", {}).get("events", [])


def time_text(t, lang):
    if not t:
        return ""
    h, m = int(t[:2]), int(t[3:5])
    if lang == "fr":
        return f"{h} h" + (f" {m:02d}" if m else "")
    ap = "a.m." if h < 12 else "p.m."
    h12 = h % 12 or 12
    return f"{h12}" + (f":{m:02d}" if m else "") + f" {ap}"


def when_text(dates, t, lang):
    a, b = dates[0], dates[-1]
    if lang == "en":
        if a == b:
            s = f"{DAY_EN[a.weekday()]}, {MON_EN[a.month - 1]} {a.day}"
            return s + (f" · {time_text(t, 'en')}" if t else "")
        s = f"{MON_EN[a.month - 1]} {a.day} – {MON_EN[b.month - 1]} {b.day}"
        return s + f" · {len(dates)} shows"
    if a == b:
        s = f"{DAY_FR[a.weekday()]} {a.day} {MON_FR[a.month - 1]}"
        return s + (f" · {time_text(t, 'fr')}" if t else "")
    return f"{a.day} {MON_FR[a.month - 1]} au {b.day} {MON_FR[b.month - 1]} · {len(dates)} représentations"


def best_image(ev):
    imgs = [i for i in ev.get("images", []) if i.get("ratio") == "16_9" and i.get("width", 0) >= 640]
    imgs.sort(key=lambda i: i.get("width", 0))
    return imgs[0]["url"] if imgs else None


def main():
    key = os.environ.get("TM_API_KEY")
    if not key:
        sys.exit("TM_API_KEY is missing. Add it in GitHub: Settings → Secrets and variables → Actions.")
    today = dt.date.today()
    data = json.load(open(FILE, encoding="utf-8"))
    old = {e["id"]: e for e in data["events"]}
    hand_titles = [e["title"]["en"].lower() for e in data["events"] if e.get("source") != "ticketmaster"]

    raw = []
    for seg in CATEGORY:
        raw += fetch(key, today, today + dt.timedelta(days=DAYS_AHEAD), seg)

    groups = {}
    for ev in raw:
        name = ev.get("name", "").strip()
        low = name.lower()
        if not name or any(w in low for w in SKIP_WORDS):
            continue
        if any(h in low or low in h for h in hand_titles):
            continue
        cls = (ev.get("classifications") or [{}])[0]
        cat = CATEGORY.get(cls.get("segment", {}).get("name"))
        start = ev.get("dates", {}).get("start", {})
        if not cat or not start.get("localDate"):
            continue
        venue = (ev.get("_embedded", {}).get("venues") or [{}])[0].get("name", "Montréal")
        k = (low, venue.lower())
        g = groups.setdefault(k, {"ev": ev, "name": name, "cat": cat, "venue": venue, "dates": [], "time": start.get("localTime"),
                                  "genre": cls.get("genre", {}).get("name"), "prices": []})
        g["dates"].append(dt.date.fromisoformat(start["localDate"]))
        for p in ev.get("priceRanges") or []:
            if p.get("min"):
                g["prices"].append(float(p["min"]))

    fresh = []
    for g in sorted(groups.values(), key=lambda g: min(g["dates"]))[:MAX_EVENTS]:
        ev, dates = g["ev"], sorted(set(g["dates"]))
        eid = "tm-" + ev["id"]
        genre = g["genre"] if g["genre"] and g["genre"] != "Undefined" else ("Concert" if g["cat"] == "music" else "Show")
        low = min(g["prices"]) if g["prices"] else None
        fresh.append({
            "id": eid, "category": g["cat"],
            "title": {"en": g["name"], "fr": g["name"]},
            "desc": {"en": f"{genre} at {g['venue']}", "fr": f"{genre} · {g['venue']}"},
            "where": g["venue"], "start": dates[0].isoformat(), "end": dates[-1].isoformat(), "recurring": None,
            "when": {"en": when_text(dates, g["time"], "en"), "fr": when_text(dates, g["time"], "fr")},
            "price": {"en": f"From ${low:.0f}" if low is not None else "See site",
                      "fr": f"À partir de {low:.0f} $" if low is not None else "Voir le site"},
            "min": low, "tag": None, "lang": None, "url": ev.get("url"),
            "added": old.get(eid, {}).get("added", today.isoformat()),
            "image": best_image(ev), "source": "ticketmaster",
        })

    # Keep hand-picked events and past Ticketmaster events; replace upcoming Ticketmaster ones.
    kept = [e for e in data["events"] if e.get("source") != "ticketmaster" or dt.date.fromisoformat(e["end"]) < today]
    kept_ids = {e["id"] for e in kept}
    data["events"] = kept + [e for e in fresh if e["id"] not in kept_ids]
    data["updated"] = today.isoformat()
    json.dump(data, open(FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(fresh)} Ticketmaster events, {len(data['events'])} events in total.")


if __name__ == "__main__":
    main()
