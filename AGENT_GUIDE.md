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

Festivals (see "Festivals" below): check each one's lineup page for newly announced shows
- https://montrealjazzfest.com/en/ (Festival International de Jazz, late June – early July)
- https://igloofest.ca/en/ (January – February) and https://www.montrealenlumiere.com/en (February – March)
- https://francosmontreal.com/en/ (Les Francos, June) and https://www.hahaha.com/en (Just for Laughs, July)
- https://osheaga.com/en (Osheaga, early August) and https://festivalnuitsdafrique.com/en/ (Nuits d'Afrique, July)
- https://muralfestival.com/en/ (MURAL, June) and https://fantasiafestival.com/en/ (Fantasia, July – August)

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
   When a page gives a price for people 18–34 (or "34 and under", "35 and under") or for students, also add it to
   `rates`, for **My price**: `"rates": {"young": {"en": "$34 (limited seats)", "fr": "34 $ (places limitées)"}}` and/or
   `"student": {…}`. Only the prices the official page or the organiser's own rates page gives; never work out an
   amount yourself ("30% off (34 and under)" is fine). A rate for 17 and under does not count as `young`.
   Remove a rate if the page no longer offers it. In `sales`, keep each `id`; `remind` (MM-DD) is the day of the
   calendar reminder, just before the sale usually starts, and `last` its last day when it is always the same.
7. Skip sports, private events, parking/VIP packages and anything not in Montreal.
8. At most 5 new events per run; pick the best ones and leave the rest for the next run.

## Festivals

A festival (Jazz Fest, Igloofest, Francos…) is **one entry** in the top-level `festivals` list, and each of its
shows is a **normal event** with `"festival": "<festival id>"`. The site then shows the festival in its own
"Festivals" row with a festival page (`/f/<id>`) listing every show by day, a coloured band in the calendar, and a
festival badge on its shows.

- **A new festival counts as 1 of the 5 new events per run**, and all of its announced shows are added in the same
  run (they don't count toward the 5). Shows announced later are updates (they don't count either).
- **Add every show** of the festival, not only the best ones. Give the best ones a `tag` (`best`, `promo`, `free`,
  `value`, `popular`, `unique`, `selling`, `onenight`, `soldout`): **only tagged shows appear in the main list**; the
  others are on the festival page, in the calendar ("Festival shows: All") and in search. Tag about 4–8 per festival.
- Festival show ids start with the festival's short name: `jazzfest27-norah-jones-jun30`. Two nights of the same
  act are two events (`-jun30`, `-jul1`).
- Each show links to its **own page** on the festival site (not the lineup page). If prices are not shown yet, write
  `"Tickets on sale · see official site"` / `"Billets en vente · voir le site officiel"` and `min: null`.
- Write the venue in `where` the usual way (`Salle Wilfrid-Pelletier`, `MTELUS`, `Club Soda`, `Gesù`…) and add
  new venues to `venues`.

Festival:
```json
{
 "id": "jazzfest-2027",
 "name": {"en": "Montreal International Jazz Festival 2027", "fr": "Festival International de Jazz de Montréal 2027"},
 "short": {"en": "Jazz Fest", "fr": "Festival de jazz"},
 "desc": {"en": "One short line", "fr": "Une ligne courte"},
 "start": "2027-06-25", "end": "2027-07-04",
 "where": "Quartier des Spectacles",
 "deals": [{"en": "Early-bird passes until March 1", "fr": "Passes en prévente jusqu'au 1er mars"}],
 "url": "https://montrealjazzfest.com/en/",
 "added": "YYYY-MM-DD"
}
```
- `short` is the badge on its shows (2–3 words). `deals` = passes, presales, free days, youth prices (can be `[]`).
- `url` may be the festival's home page. Never delete a festival; past ones are hidden automatically.
- A new festival needs **one** poster drawing for all its shows: `check_posters.js` lists it as
  `fest-<id>` until the poster artist adds a scene with `fest: '<id>'` (see `POSTER_ARTIST.md`).

## Festival watch (the "Bon Plan MTL festival watch" task)

Every day a free GitHub check (`scripts/watch_festivals.py`, list in `festivals/watch.json`) opens each
main festival's program page and compares its show links with yesterday's (`festivals/state.json`). New
links go to **`festivals/pending.json`**. The festival task then:

1. Reads `festivals/pending.json`. If `festivals` is empty (and it is not Saturday) → stop: nothing to do.
2. For each pending festival, read its `facts` in the same file: for each new link, the show page's own title,
   `lines` (its date, time, place and price lines) and sometimes `events` (Montreal time). **Do not open the
   websites**: the run has nobody to allow it, and the facts were already copied from the official page.
   Some `lines` belong to other shows listed on the same page: trust the title and `events` first. If something is
   not in the facts, use the "see official site" wording; if a link has only an `error`, leave that link in
   `pending.json` (the script tries it again the next day). Then follow **Festivals** above:
   - Festival not in `events.json` yet and its **dates are announced** → add it to `festivals` (with deals such
     as early-bird passes), even before the lineup ("Lineup coming soon" in `desc`), then add the shows.
   - New shows → add them (each with its own page). Tag the best ones. No 5-per-run limit for festival shows.
   - Changed shows (price now shown, sold out, new date, extra show) → update them.
   - Links that are not shows (news, merch, a year-round club night) → ignore.
3. Put the festival's id in `ids` in `festivals/watch.json` when you add a new festival.
4. Empty the list: `{"festivals": [], "updated": "<today>"}` in `festivals/pending.json` (keep only links that
   have an `error`).
5. **Saturdays only:** also check the festivals marked `"check": "weekly"` in `festivals/watch.json` (their pages
   need a browser) and any whose `festivals/state.json` entry has `"readable": false` for 3+ days: search
   their site / news for new dates, lineup announcements, ticket on-sales and early-bird deals. Use WebSearch
   first and open only pages it returned (a page that was not in a search result needs a permission).
6. Run `python3 scripts/check_events.py`, commit `events.json` + `festivals/` ("Festival watch: Jazz Fest +4
   shows"), push. If a new festival has no poster drawing, start the poster artist (as the daily update does).

The Mon/Wed/Fri update does **not** touch `festivals/pending.json`.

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
Start the poster artist **without any added text** (the start call refuses text): it draws whatever `scripts/check_posters.js`
lists, and it does the monthly seasonal symbols by itself on the first Saturday of the month.

## events.json format

Top level: `updated` (YYYY-MM-DD), `festivals[]`, `events[]`, `codes[]`, `sales[]`, `venues`.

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
- **Runs that are not open every day** (a week or longer): say which days, or the site shows "Happening now" on a
  closed day. `"dates": ["2027-02-11", "2027-02-12"]` = the only days it is on (best for shows), or
  `"closed": ["mon", "2026-12-25"]` = weekdays and dates it is closed (best for exhibitions and markets). Never both.
- `lang` = `"fr"` when the show is in French only; otherwise `null`.
- `festival` (optional) = the id of the festival this show is part of (see "Festivals").
- `recurring` = `null`, `"any"` (any night) or `"weekly:N"` (N = 0 Sun … 6 Sat).
- Opera and ballet go in `shows`. Free events go in `free`.

Code: `{"org", "offer": {en, fr}, "note": {en, fr}, "url", "ends": "YYYY-MM-DD" or null}`.
Add new promo codes or sales you find; set `ends` when known. Never delete old codes.

Sale calendar item: `{"when": {en, fr}, "name": {en, fr}, "note": {en, fr}}`.

## Every run, in order

1. Read `events.json`.
2. Check the sources. Collect new events, new deals, and changes to existing ones.
3. Edit `events.json`; set `updated` to today.
4. Run `python3 scripts/check_events.py` before you commit. Fix every problem it reports, and look at every
   "Please check" note (correct the event if the note is right). The same check runs on Cloudflare: if a problem is
   pushed anyway, the site is not updated until it is fixed. It also refuses deleted events and changed ids.
5. If anything changed, commit to `main` with a message like
   `Daily update: +3 events, 1 new code` and push. If nothing changed, do not commit.
6. Write a short summary of what you added or changed (titles + why each is a good deal).
