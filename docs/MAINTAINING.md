# How it runs, file by file

[← Back to the README](../README.md)

## The full picture

```mermaid
flowchart LR
    A["🤖 Update assistant<br/>Mon · Wed · Fri"] -->|"checks official sites + festival lineups,<br/>adds up to 5 events (a festival = 1)"| B["events.json"]
    W["🔭 Festival watch<br/>(GitHub Action, daily, free)"] -->|"new shows, with their date,<br/>time, place and price"| FW["🎪 Festival task<br/>(AI, only when needed)"]
    FW --> B
    B --> K["✅ Data check<br/>(a mistake stops here)"]
    B --> C["⚙️ GitHub Action<br/>(free, no AI)"]
    C --> D["🎨 Posters + card drawings<br/>+ Instagram stories"]
    C --> E["🔗 Link-preview pictures<br/>(EN · FR · WhatsApp)"]
    A -.->|"new kind of event?<br/>free poster check"| P["🎨 Poster artist<br/>(draws new art the same day)"]
    P --> C
    S["📋 Saturday review<br/>whole site + text report"] -.->|"art missing /<br/>monthly seasonal"| P
    D --> G["☁️ Cloudflare Pages<br/>bonplanmtl.pages.dev"]
    E --> G
    K --> G
```

- **Facts only from official pages.** Every event links to its own page on the venue or organiser’s site.
- **Posters cost almost nothing to make.** Code draws every poster from our own symbol library. A free check
  (`scripts/check_posters.js`) spots events with no art of their own; only then does an AI "poster artist"
  draw new symbols, the same day, in the same style. Two events never share a drawing.
- **Saturday review.** Once a week an AI task checks the whole site and the week's data, sends Soroush a
  short text report, and starts the poster artist only if art is missing or for the monthly seasonal
  symbols (2–3 months ahead).
- **Festivals are watched every day for free.** A GitHub check compares each festival's program page with
  yesterday's and saves the date, time, place and price of each new show. An AI task then adds them, without
  opening any website; if there is nothing new it stops at once.
- **Festivals count as one.** A new festival is 1 of the 5 new events per run, and all its announced shows come
  with it. Only its tagged picks reach the main list; the rest wait on its festival page.
- **No database, no build step.** One HTML file, one JSON file and five small Cloudflare functions.
- **Every change is checked before it goes live.** `scripts/check_events.py` looks for wrong dates, times, prices, links,
  missing French, copies and deleted events. It runs on GitHub for every change, and again on Cloudflare before
  publishing: if it finds a problem, the new version is not published and the site stays as it was.
- **Search engines read it like people do.** The server puts each event's text, date, place and price straight into its
  page (with Google's event format), and `/sitemap.xml` is made from `events.json`, so new events are listed there by themselves.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole website: design, English/French text and logic. Works on phones and computers. |
| `events.json` | The list of festivals, events, codes and sales. **This is the only file you edit to add events.** |
| `icon.svg`, `icon-*.png` | The ticket-pin logo: browser tab and phone home-screen icons. |
| `manifest.webmanifest` | Lets the site open like an app after "Add to Home Screen". |
| `robots.txt` | Lets search engines and link-preview bots read the site, and tells them where the sitemap is. |
| `functions/sitemap.xml.js` | `/sitemap.xml`: the list of coming events and festivals for search engines, made from `events.json`. |
| `functions/_shared.js` | Code the page functions share: the event's text in the page, its details in Google's event format, and the “not found” answer. |
| `404.html` | The “Page not found” page (English and French) for wrong addresses. |
| `functions/e/[id].js` | Shared event links (`/e/<event id>`): opens that event's page on the site, puts the event's text in the page for search engines, and gives WhatsApp, Facebook, X etc. a preview with the event's picture, title, date, place and price (square picture for WhatsApp). |
| `festivals/watch.json` | The festivals the daily festival watch follows (their program pages). `festivals/state.json` = what it saw last; `festivals/pending.json` = new shows waiting for the festival task. |
| `scripts/watch_festivals.py` | The free daily festival check (run by `.github/workflows/festival-watch.yml`). |
| `functions/f/[id].js` | Shared festival links (`/f/<festival id>`): opens that festival's page and gives link previews the festival's poster, dates and number of shows. |
| `functions/plan.js` | Shared plans (`/plan?ids=<event id>,<event id>`): opens the list of events a friend shared, with its own link preview. Search engines are asked not to list it. |
| `functions/cal/[id].js` | “Add to calendar” files: `/cal/<event id>` for one event, `/cal/plan?ids=…` for everything in My plan, `/cal/sale-<sale id>` for a sale reminder (`.ics`, for iPhone, Mac and Outlook). |
| `og.png` | The general picture shown in link previews (homepage, or events without their own picture). |
| `posters/` | Each event's own poster (event page), card drawing (list) and Instagram story picture, made automatically by `scripts/make_posters.js` (no AI: a symbol library + rules that read each event's title). `needs-art.json` lists events that still need their own art (no matching scene, or a scene another event already uses). |
| `functions/index.js` | The homepage: puts the list of coming events in the page for search engines, and gives WhatsApp a square link picture. |
| `og-square.png` | The homepage's square link picture for WhatsApp. |
| `og/` | One preview picture per event (English and French), made automatically by `scripts/make_share_images.js` and the "Posters and share images" GitHub Action whenever `events.json` changes. |
| `scripts/` | `check_events.py` (checks `events.json`; Cloudflare runs it as the build command, `python3 scripts/check_events.py --live`), `test_check_events.py` (its tests), `test_site.js` (the button test: opens the site on a computer and a phone and tries every main button; GitHub runs it on every change, see `.github/workflows/site-test.yml`), `make_posters.js` (posters), `check_posters.js` (free check: which events need new art), `make_share_images.js` (link pictures), `fonts/` (open-licence fonts). |
| `POSTER_ARTIST.md` | How the poster artist and the Saturday review draw new art in the site's style. |
| `AGENT_GUIDE.md` | The rules the update assistant follows (sources, facts only from official pages, EN + FR, never delete events). |
| `docs/` | This page, the [feature list](FEATURES.md) and the pictures in the README. |

## Adding an event by hand

Copy one block in `events.json` and change it:

```json
{
  "id": "unique-short-name",
  "category": "shows",
  "title": { "en": "English title", "fr": "Titre en français" },
  "desc": { "en": "One short sentence", "fr": "Une courte phrase" },
  "where": "Place des Arts",
  "start": "2027-03-12",
  "end": "2027-03-13",
  "recurring": null,
  "when": { "en": "Mar 12–13", "fr": "12 et 13 mars" },
  "price": { "en": "From $45", "fr": "Dès 45 $" },
  "tag": "popular",
  "lang": null,
  "url": "https://official-event-page",
  "added": "2026-12-20",
  "image": null
}
```

- `category`: `free`, `shows`, `music` or `nights`
- `tag`: `free`, `best`, `promo`, `value`, `popular`, `unique`, `selling`, `onenight` or `soldout`
- `lang`: `"fr"` for shows in French (shows the "In French" tag), otherwise `null`
- `recurring`: `null`, `"any"` (most nights) or `"weekly:1"` (every Monday; 0 = Sunday … 6 = Saturday)
- `dates` or `closed` (optional): for a run that is not open every day, the only days it is on
  (`["2027-02-11", "2027-02-12"]`) or the days it is closed (`["mon", "2026-12-25"]`)
- `added`: the day you add it (for the "New" badge)
- `rates` (optional): what people 18–34 (`young`) and students (`student`) pay, for **My price**:
  `{"young": {"en": "$34 (limited seats)", "fr": "34 $ (places limitées)"}}`
- `festival` (optional): the festival's id, for a show that is part of a festival
- `image`: always `null` (posters are drawn automatically; real posters are never copied)


## Adding a festival by hand

Add the festival to `festivals` in `events.json`, then add each show as a normal event with `"festival": "<festival id>"`
(see `AGENT_GUIDE.md` → *Festivals*). Tag the best shows: only tagged shows appear in the main list.

```json
{
  "id": "jazzfest-2027",
  "name": { "en": "Montreal International Jazz Festival 2027", "fr": "Festival International de Jazz de Montréal 2027" },
  "short": { "en": "Jazz Fest", "fr": "Festival de jazz" },
  "desc": { "en": "One short sentence", "fr": "Une courte phrase" },
  "start": "2027-06-25", "end": "2027-07-04",
  "where": "Quartier des Spectacles",
  "deals": [{ "en": "Newsletter subscribers get offers first", "fr": "Offres en premier pour les abonnés" }],
  "url": "https://montrealjazzfest.com/en/",
  "added": "2026-12-11"
}
```

A new festival needs one poster drawing (a scene with `fest: "<festival id>"` in `scripts/make_posters.js`);
`node scripts/check_posters.js` reminds you.

## Testing another date

Open the site with `?today=2027-01-10` at the end of the address to see it as it will look that day
(`?today=2027-06-27#calendar` shows Jazz Fest in the calendar).

## Publishing

The site is published by **Cloudflare Pages** from the `main` branch: every push goes live in about a minute.
The `preview` branch is published separately at `preview.bonplanmtl.pages.dev`, for checking changes first.

---

<p align="center"><sub>Made with ❤️ in Montréal · Always confirm dates and prices on the official site before buying.</sub></p>
