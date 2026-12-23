"""Free daily festival watch (no AI): runs in GitHub Actions.

For each festival in festivals/watch.json it opens its pages, collects the links that look like shows
(its own "pattern", or a general one), and compares them with yesterday's list in festivals/state.json.
New show links (or a festival page that changed a lot) are added to festivals/pending.json.
On the first check of a festival that is not on the site yet, the shows already listed are queued too.
It also opens each new show's page and saves its title and its date / time / place / price lines in
pending.json ("facts"), so the AI task never has to open a website (that needs a permission, and nobody
is there to give it at 6 a.m.).
The "Bon Plan MTL festival watch" AI task reads pending.json every morning: if it is empty it stops
at once (no work, almost no usage); otherwise it adds or updates only those festivals, then empties it.

    python scripts/watch_festivals.py            # check and update state.json / pending.json
    python scripts/watch_festivals.py --dry-run  # only print what it finds
"""
import html as htmllib
import json, re, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.parse import urljoin, urlparse

ROOT = Path(__file__).resolve().parent.parent
WATCH, STATE, PENDING = ROOT / "festivals/watch.json", ROOT / "festivals/state.json", ROOT / "festivals/pending.json"
UA = "Mozilla/5.0 (compatible; BonPlanMTL-festival-watch/1.0; +https://bonplanmtl.pages.dev)"
# Words in a link that usually mean "a show / an artist / a film / an event" on a festival site (EN + FR).
GENERAL = re.compile(r"/(artist|artiste|artistes|programmation|programming|program|programme|lineup|line-up|show|shows|spectacle|spectacles|"
                     r"event|events|evenement|evenements|événement|événements|film|films|concert|concerts|activit|week-end|weekend|soiree|soirée)", re.I)
SKIP = re.compile(r"\.(jpg|jpeg|png|gif|svg|webp|pdf|css|js|ico|mp4|zip)(\?|$)|/(wp-content|wp-json|cdn-cgi|feed|tag|tags|category|author|search|login|account|cart|panier)/|[?&](utm_|share=)|#", re.I)
HREF = re.compile(r"""href\s*=\s*["']([^"'<>]+)["']""", re.I)
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-CA,fr-CA;q=0.8"})
    for attempt in range(2):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.status, r.read(3_000_000).decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            return e.code, ""
        except Exception as e:  # network error: try once more
            err = str(e)
            time.sleep(5)
    return 0, err


# ---- Facts from a show's own page. Only the title and short lines with a date, time, place or price are kept
# (never descriptions or other long text: those belong to the festival). ----
DROP = re.compile(r"<(script|style|noscript|svg|nav|header|footer|form|template)\b.*?</\1\s*>|<!--.*?-->", re.I | re.S)
BREAK = re.compile(r"</?(p|div|li|ul|ol|br|h[1-6]|section|article|tr|td|th|dt|dd|time|address|a|button|span|figure|main)\b[^>]*>", re.I)
FACT = re.compile(r"\b\d{1,2}\s?h(\s?\d{2})?\b|\b\d{1,2}:\d{2}\b|\b\d{1,2}\s?[ap]\.?m\b|\b20\d\d\b|\$|"
                  r"\b(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|january|february|march|april|may|"
                  r"june|july|august|september|october|november|december)\b|"
                  r"\b(gratuit|free|complet|sold out|annulé|cancelled|reporté|postponed|billets?|tickets?|prix|price|admission|"
                  r"salle|théâtre|theatre|club|mtelus|gesù|place des arts|scène|stage|boul|rue|chaque semaine|every week)\b", re.I)
META = re.compile(r"<meta\b[^>]*>", re.I)


def clean(s):
    return re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def montreal(v):
    """2027-02-27T01:00:00Z → 2027-02-26 20:00 (event data often gives UTC, which can be the next day)."""
    try:
        d = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
    except ValueError:
        return v
    return d.astimezone(ZoneInfo("America/Toronto")).strftime("%Y-%m-%d %H:%M") if d.tzinfo else v


def page_title(html):
    for tag in META.findall(html):
        if re.search(r"""property\s*=\s*["']og:title["']""", tag, re.I):
            m = re.search(r"""content\s*=\s*(["'])(.*?)\1""", tag, re.I | re.S)
            if m and clean(m[2]):
                return clean(m[2])[:160]
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
    return clean(m[1])[:160] if m else ""


def page_events(html):
    """Dates, place and price from the page's own event data (schema.org), when it has some."""
    out = []

    def walk(x):
        if isinstance(x, list):
            for y in x:
                walk(y)
        elif isinstance(x, dict):
            if "startDate" in x:
                loc = x.get("location")
                loc = loc[0] if isinstance(loc, list) and loc else loc
                offers = x.get("offers")
                offers = offers[0] if isinstance(offers, list) and offers else offers
                e = {"name": x.get("name"), "start": montreal(x.get("startDate")), "end": montreal(x.get("endDate")),
                     "where": loc.get("name") if isinstance(loc, dict) else loc}
                if isinstance(offers, dict):
                    e["price"] = offers.get("price") or offers.get("lowPrice")
                    e["availability"] = offers.get("availability")
                e = {k: clean(str(v))[:160] for k, v in e.items() if v}
                if e not in out:
                    out.append(e)
            for y in x.values():
                walk(y)

    for block in re.findall(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", html, re.I | re.S):
        try:
            walk(json.loads(block))
        except ValueError:
            pass
    return out[:12]


def page_facts(url):
    status, html = fetch(url)
    if status != 200 or not html:
        return {"error": f"HTTP {status}" if status else "no answer", "checked": TODAY}
    lines, seen, size = [], set(), 0
    for line in BREAK.sub("\n", DROP.sub(" ", html)).split("\n"):
        line = clean(line)
        if len(line) < 2 or len(line) > 160 or line.lower() in seen or not FACT.search(line):
            continue
        seen.add(line.lower())
        size += len(line)
        if size > 1200:
            break
        lines.append(line)
    out = {"title": page_title(html), "lines": lines, "checked": TODAY}
    events = page_events(html)
    if events:
        out["events"] = events
    return out


def add_facts(pending, watch):
    """Reads the page of every waiting show that has no facts yet (a page that failed is tried again)."""
    skip = {f["key"]: re.compile(f["skip_text"], re.I) for f in watch if f.get("skip_text")}
    for item in pending["festivals"]:
        facts = item.setdefault("facts", {})
        for url in list(item["new_links"]):
            if url not in facts or "error" in facts[url]:
                facts[url] = page_facts(url)
                time.sleep(1)
            pat = skip.get(item["key"])
            if pat and any(pat.search(x) for x in facts[url].get("lines", [])):  # e.g. a club's weekly night
                item["new_links"].remove(url)
                del facts[url]
        for url in [u for u in facts if u not in item["new_links"]]:
            del facts[url]
    pending["festivals"] = [p for p in pending["festivals"] if p["new_links"] or p.get("removed", 0) >= 5]


def show_links(f):
    links, notes = set(), []
    pat = re.compile(f["pattern"], re.I) if f.get("pattern") else GENERAL
    for page in f["pages"]:
        status, html = fetch(page)
        if status != 200 or not html:
            notes.append(f"{page}: {'HTTP ' + str(status) if status else 'no answer'}")
            continue
        host = urlparse(page).netloc.replace("www.", "")
        if "--debug" in sys.argv:
            paths = sorted({urlparse(urljoin(page, h)).path for h in HREF.findall(html) if urlparse(urljoin(page, h)).netloc.replace("www.", "") == host and not SKIP.search(urljoin(page, h)) and not re.search(r"/(_next|_app|assets|static|images)/", urljoin(page, h))})
            print(f"DEBUG {f['key']} {page} status={status} bytes={len(html)} paths={len(paths)}: " + " ".join(paths[:70]))
        for h in HREF.findall(html):
            u = urljoin(page, h.strip()).split("#")[0].rstrip("/")
            p = urlparse(u)
            if p.scheme not in ("http", "https") or p.netloc.replace("www.", "") != host or SKIP.search(u):
                continue
            if pat.search(p.path) and p.path.strip("/") not in ("", "en", "fr") and u.rstrip("/") != page.rstrip("/"):
                links.add(u)
    return sorted(links), notes


def main():
    dry = "--dry-run" in sys.argv
    watch = json.loads(WATCH.read_text(encoding="utf-8"))["festivals"]
    state = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}
    pending = json.loads(PENDING.read_text(encoding="utf-8")) if PENDING.exists() else {"festivals": []}
    report = []
    for f in watch:
        if f.get("check") == "weekly":  # needs a browser: the AI festival task checks it on Saturdays
            state[f["key"]] = {"checked": TODAY, "readable": False, "count": 0, "links": [], "notes": ["checked by the AI task on Saturdays"], "unreadable_since": None}
            report.append(f"{f['key']:14} (the AI task checks it on Saturdays)")
            continue
        links, notes = show_links(f)
        old = state.get(f["key"], {})
        prev = set(old.get("links", []))
        readable = len(links) >= 3
        entry = {"checked": TODAY, "readable": readable, "count": len(links), "links": links, "notes": notes,
                 "unreadable_since": None if readable else (old.get("unreadable_since") or TODAY)}
        if not readable and prev:  # keep yesterday's list so a bad day doesn't look like "everything is new" tomorrow
            entry["links"] = sorted(prev)
        new = sorted(set(links) - prev) if (readable and old.get("links")) else []
        gone = len(prev - set(links)) if readable else 0
        first = readable and not old.get("links")
        if first and not f.get("ids"):  # not on the site yet: queue what is already announced, don't count it as seen
            new = links
        report.append(f"{f['key']:14} {'ok ' if readable else 'N/A'} {len(links):4} links  +{len(new)} -{gone}{'  (first check)' if first else ''}  {'; '.join(notes)}")
        if new or (gone >= 5 and gone >= len(prev) // 3):
            item = next((p for p in pending["festivals"] if p["key"] == f["key"]), None)
            if not item:
                item = {"key": f["key"], "name": f["name"], "site": f["site"], "ids": f.get("ids", []), "since": TODAY, "new_links": [], "removed": 0}
                pending["festivals"].append(item)
            item["new_links"] = sorted(set(item["new_links"]) | set(new))[:80]
            item["removed"] += gone
            item["last_change"] = TODAY
        state[f["key"]] = entry
    add_facts(pending, watch)
    print("\n".join(report))
    if "--debug" in sys.argv:
        print("FACTS " + json.dumps([[p["key"], p.get("removed"), p.get("facts")] for p in pending["festivals"]], ensure_ascii=False, indent=1))
    print(f"pending: {[p['key'] for p in pending['festivals']] or 'nothing'}")
    if dry:
        return
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    pending["updated"] = TODAY
    PENDING.write_text(json.dumps(pending, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
