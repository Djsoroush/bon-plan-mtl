"""Free daily festival watch (no AI): runs in GitHub Actions.

For each festival in festivals/watch.json it opens its pages, collects the links that look like shows
(its own "pattern", or a general one), and compares them with yesterday's list in festivals/state.json.
New show links (or a festival page that changed a lot) are added to festivals/pending.json.
On the first check of a festival that is not on the site yet, the shows already listed are queued too.
The "Bon Plan MTL festival watch" AI task reads pending.json every morning: if it is empty it stops
at once (no work, almost no usage); otherwise it adds or updates only those festivals, then empties it.

    python scripts/watch_festivals.py            # check and update state.json / pending.json
    python scripts/watch_festivals.py --dry-run  # only print what it finds
"""
import json, re, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone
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
    print("\n".join(report))
    print(f"pending: {[p['key'] for p in pending['festivals']] or 'nothing'}")
    if dry:
        return
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    pending["updated"] = TODAY
    PENDING.write_text(json.dumps(pending, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
