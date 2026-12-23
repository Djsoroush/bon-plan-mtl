<p align="center">
  <img src="docs/banner.png" alt="Bon Plan MTL — Montreal’s best shows and nights out, for less" width="100%">
</p>

<p align="center">
  <a href="https://bonplanmtl.pages.dev"><b>🌐 bonplanmtl.pages.dev</b></a>
  &nbsp;·&nbsp; 🇬🇧 English &nbsp;·&nbsp; 🇫🇷 Français
  &nbsp;·&nbsp; 📱 Works on phones &nbsp;·&nbsp; 🌙 Day & night mode &nbsp;·&nbsp; 💸 Free, no ads, no sign-up
</p>

<p align="center">
  <img alt="Hosted on Cloudflare Pages" src="https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white">
  <img alt="Updated Mon / Wed / Fri" src="https://img.shields.io/badge/updated-Mon%20·%20Wed%20·%20Fri-1E7B4F">
  <a href="https://github.com/Djsoroush/bon-plan-mtl/actions/workflows/check.yml"><img alt="Event data check" src="https://github.com/Djsoroush/bon-plan-mtl/actions/workflows/check.yml/badge.svg?branch=main"></a>
  <img alt="Bilingual EN / FR" src="https://img.shields.io/badge/bilingual-EN%20%2F%20FR-1F49A6">
  <img alt="No framework" src="https://img.shields.io/badge/stack-HTML%20·%20JS%20·%20JSON-15171C">
  <img alt="Posters" src="https://img.shields.io/badge/posters-drawn%20by%20code-C2410C">
  <img alt="Day and night mode" src="https://img.shields.io/badge/mode-day%20%2F%20night-2B2140">
</p>

---

**Bon Plan MTL** (French for *“good deal, Montreal”*) is a hand-picked, bilingual guide to Montreal’s
shows, music, free events and nights out — with **the best deal for each**: free entry, student and
18–34 prices, promo codes, presales and seasonal sales. Every event links to its **own official page**,
and every event has its **own original poster**, drawn automatically in the site’s style.

## ✨ Highlights

| | |
|---|---|
| 🎟️ **Hand-picked events** | Ballet, opera, orchestras, jazz, rock, theatre, markets and free events — only good-value or special ones. |
| 🎪 **Festivals** | Festivals (Jazz Fest, Igloofest…) get their own **Festivals** section above “Coming up”, set apart on a sunny band with flags and confetti (deep navy in dark mode): small cards that all fit on the screen (4 across on a computer, 2 across on a phone, no sideways scrolling), each with a countdown (“Starts in 196 days”). Each one opens a **festival page** (`/f/<id>`, shareable) with its poster, dates, deals and **every show, grouped by day** — switch between *All*, *Our picks* and *My plan*. Only the tagged picks also appear in the main list, with a coloured festival badge, so one big festival never floods it. One hand-drawn poster per festival covers all its shows (each in its own colours). |
| 🔭 **Festival watch** | A free check every morning (GitHub, no AI) reads the program pages of the main festivals — Jazz Fest, Francos, Igloofest, Montréal en Lumière, Nuits d'Afrique, Fantasia, POP Montréal and Fierté — and spots new shows. Only when something changed does a small AI task add or update **just those shows**, months before the festival (dates, early-bird passes, then the lineup). Just for Laughs, Osheaga and MURAL need a browser, so the AI task checks them on Saturdays. When a festival that is not on the site yet is first watched, the shows already announced are queued too. The list is `festivals/watch.json`. |
| ♡ **My plan** | A ♡ on every event and festival show saves it to **My plan** (a chip next to the categories). It mixes regular events and festival shows in one personal list and calendar. Nothing to sign up for: it stays on the device. |
| 📆 **Add to calendar** | Every event page has **Add to calendar**: iPhone, Mac or Outlook (an `.ics` file) or Google Calendar, with the right time, place and a link back to the event. In My plan, **Add all to my calendar** puts every saved event in one go. |
| 💸 **The best deal for each** | Free, student, 18–34 and 35-and-under prices, promo codes, sales and a yearly list of *sale dates*. |
| 🔥 **Top picks slideshow** | 5 events chosen every day by deal, popularity and urgency (this weekend, last chance), in a soft orange frame. |
| 🎨 **An original poster for every event** | Drawn by code from a library of ~50 symbols — a midnight clock for *Cinderella*, a jester’s hat for *Rigoletto*, an organ for a Bach recital. No AI images, nothing copied. |
| 🔗 **Share to any app** | Each event has its own link. Previews show the event’s poster (wide for Telegram/Facebook/X, square for WhatsApp). |
| 📸 **Instagram story in one tap** | A ready-made 1080×1920 story picture with the event’s link. |
| 🇬🇧🇫🇷 **Fully bilingual** | Every title, date, price and button in English and French; follows the phone’s language. |
| 🗓️ **Always up to date by itself** | “Happening now”, “This week”, “Last chance”, “New” and “Sold out” labels change with the date, and shows that are not on every day only say “Happening now” on the days they are; past events turn grey. |
| 🔍 **Search & filters** | Search works with or without accents (*noel* finds *Noël*). Category chips with live counts, then **one small button per filter**: **📍 Near me** (orange outline), Price, Date, Deal type, Time of day, Venue and Sort. Each opens its own little panel (a bottom sheet on phones) with a two-handle **price slider** that shows the lowest and highest price above its handles, your own dates, deal types, and a **scrollable venue list** (busiest venues first, with a search box), all with live counts. A chosen filter turns **light orange** and shows its value (“Under $50”), and a **Clear all** link appears as soon as any filter is on; the site remembers your choices. Every option is built from the event list, so **new venues, prices and deals appear by themselves**. |
| 📅 **Calendar view** | A **List \| Calendar** switch next to “Coming up” (and a *Calendar* link in the menu, or `/#calendar`). The month view is a wall of posters: each day square splits to show every one-time event’s poster (1 full, 2 halves, 3 = one big + two small, 4 quarters, “+N” after that) with an orange count; click a day to see its events, times and prices on the right. **Show** switches (Free, Shows, Music, Nights out, Festivals, with counts and their colours) turn each kind on or off. Shows that run for a week or more sit behind one **“16 shows running all month”** button that opens a **scrollable list** like the Venue filter (a bottom sheet on phones, with a search box), soonest-ending first; the side panel shows 4 of them with *Show all*. Switch to **Week** for a planner of poster cards; change month and year, jump to Today, and **search** inside the calendar. **Festivals** show as a coloured band under their days, with a **festival chip you tap to switch between our picks and all its shows** (✓ and a coloured border when all are shown; › opens the festival page), and the chosen day says which festival is on. |
| 📍 **Near me** | Tap it and the browser asks straight away to share your location (if location is blocked for the site, a short note says how to allow it); then every event shows its distance, you can pick 1, 3, 5 or 10 km, and the list sorts nearest first. The location stays on the device: it is never sent or saved. Each venue’s map position is kept in `events.json`, and the update assistant adds new venues. |
| 🌙 **Day & night mode** | Follows the phone or computer’s dark-mode setting, with a ☀️/🌙 button that remembers your choice. The Montreal skyline lights up at night. |
| 📱 **Phone-first** | Clean bordered cards on phones, a compact one-line header, and can be added to the home screen like an app. |

## 🖥️ The site

<p align="center"><img src="docs/screenshot-home.png" alt="Home page with the Top picks slideshow" width="100%"></p>
<p align="center"><img src="docs/screenshot-list.png" alt="Events list with category colours and filters" width="100%"></p>
<p align="center"><img src="docs/screenshot-calendar.png" alt="Calendar view: a month of event posters with Show switches for each kind of event and the long-running shows in a scrollable list; on a phone, the same list as a bottom sheet" width="100%"></p>
<p align="center"><img src="docs/screenshot-filters.png" alt="One small button per filter, with Near me in orange: the Price panel with its price labels on a computer, and the Venue list as a bottom sheet on a phone" width="100%"></p>
<p align="center"><img src="docs/screenshot-event.png" alt="Event page with its poster, Official site, Share and Instagram story buttons" width="100%"></p>

## 🎪 Festivals

<p align="center"><img src="docs/screenshot-festivals.png" alt="The Jazz Fest festival page with its poster, deals and every show by day on a computer; the same page on a phone; and the Festivals section in French" width="100%"></p>
<p align="center"><img src="docs/screenshot-calendar-festival.png" alt="The calendar in June 2027 with the Jazz Fest band under its days and the Jazz Fest chip switched on to show all its shows; a festival show's page on a phone with ♡, Share and Add to calendar" width="100%"></p>

## ♡ My plan and Add to calendar

<p align="center"><img src="docs/screenshot-plan.png" alt="My plan: saved events from the list and from festivals, with Add all to my calendar" width="100%"></p>

## 📱 On the phone

<p align="center"><img src="docs/screenshot-phone.png" alt="Bon Plan MTL on a phone: home, list and event page" width="100%"></p>

## 🌙 Day & night

<p align="center"><img src="docs/screenshot-night.png" alt="Bon Plan MTL in night mode on a computer and a phone" width="100%"></p>

## 🎨 A poster for every event

Each poster is assembled by `scripts/make_posters.js` from a fixed template and a symbol library,
using rules that read the event’s title and description. Same event → same poster; two events never
get the same poster. The logo line sits at exactly the same place on every one.

<p align="center"><img src="docs/posters.png" alt="A dozen automatically drawn posters" width="100%"></p>

## 🔗 Made for sharing

<p align="center"><img src="docs/sharing.png" alt="Link previews for messaging apps and an Instagram story picture" width="100%"></p>

## ⚙️ How it runs by itself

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
  short text report, and starts the poster artist (Opus) only if art is missing or for the monthly seasonal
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
- **This README is kept up to date** with every new feature.

## 🧰 Built with

Plain **HTML, CSS and JavaScript** (no framework) · **Cloudflare Pages** + Pages Functions ·
**GitHub Actions** · **Playwright** (to draw posters) · fonts **Fraunces** and **Inter** (site), **Lora** and **Inter** (posters) (SIL Open Font License).

---

## 🛠️ For maintainers

### Files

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
| `functions/e/[id].js` | Shared event links (`/e/<event id>`): opens that event's page on the site puts the event's text in the page for search engines, and gives WhatsApp, Facebook, X etc. a preview with the event's picture, title, date, place and price (square picture for WhatsApp). |
| `festivals/watch.json` | The festivals the daily festival watch follows (their program pages). `festivals/state.json` = what it saw last; `festivals/pending.json` = new shows waiting for the festival task. |
| `scripts/watch_festivals.py` | The free daily festival check (run by `.github/workflows/festival-watch.yml`). |
| `functions/f/[id].js` | Shared festival links (`/f/<festival id>`): opens that festival's page and gives link previews the festival's poster, dates and number of shows. |
| `functions/cal/[id].js` | “Add to calendar” files: `/cal/<event id>` for one event, `/cal/plan?ids=…` for everything in My plan (`.ics`, for iPhone, Mac and Outlook). |
| `og.png` | The general picture shown in link previews (homepage, or events without their own picture). |
| `posters/` | Each event's own poster (event page), card drawing (list) and Instagram story picture, made automatically by `scripts/make_posters.js` (no AI: a symbol library + rules that read each event's title). `needs-art.json` lists events that still need their own art (no matching scene, or a scene another event already uses). |
| `functions/index.js` | The homepage: puts the list of coming events in the page for search engines, and gives WhatsApp a square link picture. |
| `og-square.png` | The homepage's square link picture for WhatsApp. |
| `og/` | One preview picture per event (English and French), made automatically by `scripts/make_share_images.js` and the "Posters and share images" GitHub Action whenever `events.json` changes. |
| `scripts/` | `check_events.py` (checks `events.json`; Cloudflare runs it as the build command, `python3 scripts/check_events.py --live`), `test_check_events.py` (its tests), `make_posters.js` (posters), `check_posters.js` (free check: which events need new art), `make_share_images.js` (link pictures), `fonts/` (open-licence fonts). |
| `POSTER_ARTIST.md` | How the poster artist and the Saturday review draw new art in the site's style. |
| `AGENT_GUIDE.md` | The rules the update assistant follows (sources, facts only from official pages, EN + FR, never delete events). |
| `docs/` | The pictures in this README. |

### Adding an event by hand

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
- `festival` (optional): the festival's id, for a show that is part of a festival
- `image`: always `null` (posters are drawn automatically; real posters are never copied)


### Adding a festival by hand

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

### Testing another date

Open the site with `?today=2027-01-10` at the end of the address to see it as it will look that day
(`?today=2027-06-27#calendar` shows Jazz Fest in the calendar).

### Publishing

The site is published by **Cloudflare Pages** from the `main` branch: every push goes live in about a minute.
The `preview` branch is published separately at `preview.bonplanmtl.pages.dev`, for checking changes first.

---

<p align="center"><sub>Made with ❤️ in Montréal · Always confirm dates and prices on the official site before buying.</sub></p>
