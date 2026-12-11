# Daily agent guide — Bon Plan MTL

This file tells the daily AI agent how to update the site. The site is live at
https://bonplanmtl.pages.dev and is rebuilt by Cloudflare Pages on every push to `main`.

The only file the agent normally edits is **`events.json`**. Never edit `index.html`, icons or
workflows in a daily run.

## Goal

A short, hand-picked list of Montreal shows, music, free events and nights out — with the
**best deal** for each (free, youth 18–34 / student rates, promo codes, presales, sales).
Add **up to 5 new events per run** (the site is updated Monday, Wednesday and Friday). Choose the 5 best
new ones you find: real Montreal shows, concerts, free events and nights out — best deals, free events,
unique or popular shows and events happening soon first. An event without a special deal or one that
is sold out can still be one of the 5 if it is important (for sold out, use tag `soldout` and say
"Sold out" / "Complet" in `price`). Highlight the best deals with tags. Updating existing events
(dates, prices, sold out) and adding codes/sales does not count toward the 5.

## Sources to check every run

Shows, music and dance
- https://www.placedesarts.com/en/programming (and /en/free-activities)
- https://grandsballets.com/en/ (performances, promotions, "Je me pointe!")
- https://www.osm.ca/en/ (concerts, youth/35-and-under prices)
- https://operademontreal.com/en/ (programs, 18–34 tickets)
- https://orchestremetropolitain.com/en/ (Orchestre Métropolitain: concerts, and student / 34-and-under prices at /en/tickets/prices-and-informations/)
- https://dansedanse.ca/en
- https://www.mtl.org/en/what-to-do/festivals-and-events and "things to do this month" pages
- https://www.quartierdesspectacles.com/en/

Deals
- Promo codes, presales, Black Friday / holiday / end-of-season sales on the sites above.

## Rules for every event

1. **Link to the event's own page**, never a general listing page (not /programming,
   not /free-activities). Open the link and confirm the page is about that exact event.
2. **Facts only from the official page:** dates, times, venue, price. If unsure, leave
   the value vague ("See site") rather than guess.
3. **Write EN and FR** for `title`, `desc`, `when`, `price`. Keep `desc` to one short line.
4. **Never copy posters, photos or long text** from other sites. `image` stays `null`.
5. **Never add personal information** about the site owner anywhere.
6. **Do not delete events.** Past events stay (the site greys them out automatically).
   Correct a hand-picked event only if the official page shows a change (date, price, venue,
   cancellation — for a cancellation, add " (cancelled)" / " (annulé)" to the title).
7. **Do not touch** events with `"source": "ticketmaster"`; another script manages them.
8. Skip sports, private events, parking/VIP packages and anything not in Montreal.
9. At most 5 new events per run; pick the best ones and leave the rest for the next run.

## Share pictures (automatic)

Every event gets its own link-preview picture in `og/` (made by `scripts/make_share_images.js`).
A GitHub Action makes them automatically after each push that changes `events.json` or `posters/`,
so the daily agent does not need to do anything. Never edit or delete files in `og/` by hand.

## Posters (automatic — do not touch)

Every event gets its own poster automatically: the "Posters and share images" GitHub Action runs
`scripts/make_posters.js` after each push that changes `events.json`. It picks a scene from the event's
title and description, so write clear titles and descriptions (say "ballet", "opera", "jazz", "choir",
"Christmas market", etc. when true). `posters/` holds the poster (`<id>.jpg`), card drawing (`<id>-card.svg`)
and Instagram story picture (`<id>-story.jpg`). The daily agent never edits, renames or deletes anything in
`posters/` or `og/`, and never changes an existing event's `id`.

Every event must end up with its **own** hand-drawn poster art (two events never share a drawing).
After saving `events.json`, run `node scripts/check_posters.js` (free, a few seconds). It lists events with no
hand-drawn scene of their own yet: no scene matches them, or their scene is already used by an earlier event.
Until new art is drawn they get a temporary colour variant, so nothing on the site breaks. If the list has any
event that is **new in this run**, the daily agent starts the "Bon Plan MTL poster artist" scheduled task
(see its own prompt); the daily agent itself never draws posters or edits `posters/` or `scripts/`.
The Saturday review starts the poster artist for anything still on the list, and once a month for seasonal symbols.

## events.json format

Top level: `updated` (YYYY-MM-DD), `events[]`, `codes[]`, `sales[]`.

Event:
```json
{
 "id": "short-unique-slug",
 "category": "free | shows | music | nights",
 "title": {"en": "…", "fr": "…"},
 "desc": {"en": "…", "fr": "…"},
 "where": "Venue",
 "start": "YYYY-MM-DD",
 "end": "YYYY-MM-DD",
 "recurring": null,
 "when": {"en": "Sat, Dec 12 · 8 p.m.", "fr": "Sam. 12 déc. · 20 h"},
 "price": {"en": "$34 (ages 18–34)", "fr": "34 $ (18–34 ans)"},
 "min": 34,
 "tag": "free | best | promo | value | popular | unique | selling | onenight | soldout",
 "lang": null,
 "url": "https://… exact event page …",
 "added": "YYYY-MM-DD (today, for new events)",
 "image": null
}
```
- `min` = lowest confirmed ticket price as a number (0 for free, `null` if unknown). The price slider and
  the "Biggest discount" sort use it, so fill it whenever the official page shows a price.
- `where` = the venue's official name, written the same way every time (e.g. `Maison symphonique`,
  `Théâtre Maisonneuve`, `Monument-National`). The Venue filter is built from these names, so a new venue
  appears in it automatically. Extra detail goes after a comma or in brackets (`Monument-National, Salle
  Ludger-Duvernay`): the filter keeps only the part before it.
- **Map positions for "Near me":** `events.json` has a top-level `venues` object, `{"Venue name": [latitude, longitude]}`.
  When you add an event at a venue that is not in it yet, add the venue there too, using the same name as in
  `where` (only the part before any comma). Take the position from the venue's official site or a map; 4 decimals
  is enough (e.g. `"Maison symphonique": [45.5084, -73.5664]`). The checker prints a note for any venue missing.
- `times` (optional) = start times in 24-hour form, e.g. `["19:30"]` or `["11:00", "15:00"]`. The Time of day
  filter (daytime / evening / late night) uses it; without it, the site reads the times from `when.en`
  ("7:30 p.m."), so always write times there as `7:30 p.m.` / `11 a.m.`.
- Write deals in `price.en` with clear words, because the Deal type filter reads them: `student`, `youth`,
  `18–34`, `promo code`, `% off`, `sale`, `regular $X`.
- `lang` = `"fr"` when the show is in French only; otherwise `null`.
- `recurring` = `null`, `"any"` (any night) or `"weekly:N"` (N = 0 Sun … 6 Sat).
- Opera and ballet go in `shows`. Free events go in `free`.

Code: `{"org", "offer": {en, fr}, "note": {en, fr}, "url", "ends": "YYYY-MM-DD" or null}`.
Add new promo codes or sales you find; set `ends` when known. Never delete old codes.

Sale calendar item: `{"when": {en, fr}, "name": {en, fr}, "note": {en, fr}}`.

## Every run, in order

1. Read `events.json`.
2. Check the sources. Collect new events, new deals, and changes to existing ones.
3. Edit `events.json`; set `updated` to today.
4. Run `python3 scripts/check_events.py`. Fix every error it reports.
5. If anything changed, commit to `main` with a message like
   `Daily update: +3 events, 1 new code` and push. If nothing changed, do not commit.
6. Write a short summary of what you added or changed (titles + why each is a good deal).
