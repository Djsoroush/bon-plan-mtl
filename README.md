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
| 💸 **The best deal for each** | Free, student, 18–34 and 35-and-under prices, promo codes, sales and a yearly list of *sale dates*. |
| 🔥 **Top picks slideshow** | 5 events chosen every day by deal, popularity and urgency (this weekend, last chance), in a soft orange frame. |
| 🎨 **An original poster for every event** | Drawn by code: hand-made scenes (a midnight clock for *Cinderella*, a jester’s hat for *Rigoletto*) plus thousands of free drawings picked from each event’s own words (an igloo for *Igloofest*, a juggler for *Cirque du Soleil*). Same style everywhere, never repeated, no AI, nothing copied. |
| 🔗 **Share to any app** | Each event has its own link. Previews show the event’s poster (wide for Telegram/Facebook/X, square for WhatsApp). |
| 📸 **Instagram story in one tap** | A ready-made 1080×1920 story picture with the event’s link. |
| 🇬🇧🇫🇷 **Fully bilingual** | Every title, date, price and button in English and French; follows the phone’s language. |
| 🗓️ **Always up to date by itself** | “Happening now”, “This week”, “Last chance”, “New” and “Sold out” labels change with the date; past events turn grey. |
| 🔍 **Search & filters** | Category chips with live counts, then **one small button per filter**: **📍 Near me** (orange outline), Price, Date, Deal type, Time of day, Venue and Sort. Each opens its own little panel (a bottom sheet on phones) with a two-handle **price slider** that shows the lowest and highest price above its handles, your own dates, deal types, and a **scrollable venue list** (busiest venues first, with a search box), all with live counts. A chosen filter turns **light orange** and shows its value (“Under $50”), and a **Clear all** link appears as soon as any filter is on; the site remembers your choices. Every option is built from the event list, so **new venues, prices and deals appear by themselves**. |
| 📅 **Calendar view** | A **List \| Calendar** switch next to “Coming up” (and a *Calendar* link in the menu, or `/#calendar`). The month view is a wall of posters: each day square splits to show every one-time event’s poster (1 full, 2 halves, 3 = one big + two small, 4 quarters, “+N” after that) with an orange count; click a day to see its events, times and prices on the right. Shows that run for a week or more (The Nutcracker, markets) sit in an **“On all month”** row and under **“Also on this day”**, so they don’t fill every square. Switch to **Week** for a planner of poster cards; change month and year, jump to Today, and **search** inside the calendar. The chips, filters and search all apply to the calendar too. |
| 📍 **Near me** | Tap it and the browser asks straight away to share your location (if location is blocked for the site, a short note says how to allow it); then every event shows its distance, you can pick 1, 3, 5 or 10 km, and the list sorts nearest first. The location stays on the device: it is never sent or saved. Each venue’s map position is kept in `events.json`, and the update assistant adds new venues. |
| 🌙 **Day & night mode** | Follows the phone or computer’s dark-mode setting, with a ☀️/🌙 button that remembers your choice. The Montreal skyline lights up at night. |
| 📱 **Phone-first** | Clean bordered cards on phones, a compact one-line header, and can be added to the home screen like an app. |

## 🖥️ The site

<p align="center"><img src="docs/screenshot-home.png" alt="Home page with the Top picks slideshow" width="100%"></p>
<p align="center"><img src="docs/screenshot-list.png" alt="Events list with category colours and filters" width="100%"></p>
<p align="center"><img src="docs/screenshot-calendar.png" alt="Calendar view: a month of event posters with the chosen day on the right on a computer, and the same calendar on a phone" width="100%"></p>
<p align="center"><img src="docs/screenshot-filters.png" alt="One small button per filter, with Near me in orange: the Price panel with its price labels on a computer, and the Venue list as a bottom sheet on a phone" width="100%"></p>
<p align="center"><img src="docs/screenshot-event.png" alt="Event page with its poster, Official site, Share and Instagram story buttons" width="100%"></p>

## 📱 On the phone

<p align="center"><img src="docs/screenshot-phone.png" alt="Bon Plan MTL on a phone: home, list and event page" width="100%"></p>

## 🌙 Day & night

<p align="center"><img src="docs/screenshot-night.png" alt="Bon Plan MTL in night mode on a computer and a phone" width="100%"></p>

## 🎨 A poster for every event

Each poster is assembled by `scripts/make_posters.js` from a fixed template (same fonts, colours, floor,
stars or snow, and the logo line in exactly the same place), in one of two ways:

1. **Hand-made scene** — about 50 scenes drawn for this site, chosen by rules that read the event’s title and
   description (a clock and pumpkin for *Cinderella*, chalets for a Christmas market). Each scene is given to
   **one event only**: the first one added.
2. **Icon poster** — every other event. `scripts/icon_scenes.js` reads the event’s English title and description,
   picks matching drawings from the free [game-icons.net](https://game-icons.net) library (about 4,000 drawings,
   CC BY 3.0) and places one big drawing with two small ones in the same template. A pattern seeded by the event
   (spotlight, moon, rays or rings) makes each one different. Drawings of weapons or other dark themes are never
   used, and **no two posters ever share the same main drawing**.

Same event → same poster, every time. Everything is automatic and free: no AI, no design sessions, nothing copied.

<p align="center"><img src="docs/posters.png" alt="A dozen hand-made scene posters" width="100%"></p>
<p align="center"><img src="docs/icon-posters.jpg" alt="Eight icon posters: Igloofest, skating, Cirque du Soleil, Riverdance, Metropolis, a craft fair, a midnight mass and an orchestra concert" width="100%"></p>

## 🔗 Made for sharing

<p align="center"><img src="docs/sharing.png" alt="Link previews for messaging apps and an Instagram story picture" width="100%"></p>

## ⚙️ How it runs by itself

```mermaid
flowchart LR
    A["🤖 Update assistant<br/>Mon · Wed · Fri"] -->|"checks official sites,<br/>adds up to 5 events"| B["events.json"]
    T["🎫 Ticketmaster script<br/>(GitHub Action, daily)"] --> B
    B --> C["⚙️ GitHub Action<br/>(free, no AI)"]
    I["🖼️ Free icon library<br/>game-icons.net"] --> C
    C --> D["🎨 Posters + card drawings<br/>+ Instagram stories"]
    C --> E["🔗 Link-preview pictures<br/>(EN · FR · WhatsApp)"]
    D --> G["☁️ Cloudflare Pages<br/>bonplanmtl.pages.dev"]
    E --> G
    B --> G
```

- **Facts only from official pages.** Every event links to its own page on the venue or organiser’s site.
- **Posters cost nothing to make.** Every event gets its own poster automatically, with no AI usage.
- **No database, no build step.** One HTML file, one JSON file and two small Cloudflare functions.
- **This README is kept up to date** with every new feature.

## 🧰 Built with

Plain **HTML, CSS and JavaScript** (no framework) · **Cloudflare Pages** + Pages Functions ·
**GitHub Actions** · **Playwright** (to draw posters) · fonts **Lora** and **Inter** (SIL Open Font License) ·
drawings from **[game-icons.net](https://game-icons.net)** (CC BY 3.0, credited in `posters/CREDITS.md` and on the site).

---

## 🛠️ For maintainers

### Files

| File | What it is |
|---|---|
| `index.html` | The whole website: design, English/French text and logic. Works on phones and computers. |
| `events.json` | The list of events, codes and sales. **This is the only file you edit to add events.** |
| `icon.svg`, `icon-*.png` | The ticket-pin logo: browser tab and phone home-screen icons. |
| `manifest.webmanifest` | Lets the site open like an app after "Add to Home Screen". |
| `robots.txt` | Asks search engines not to list the site (link-preview bots are allowed, so shared links show a preview). |
| `functions/e/[id].js` | Shared event links (`/e/<event id>`): opens that event's page on the site and gives WhatsApp, Facebook, X etc. a preview with the event's picture, title, date, place and price (square picture for WhatsApp). |
| `og.png` | The general picture shown in link previews (homepage, or events without their own picture). |
| `posters/` | Each event's own poster (event page), card drawing (list) and Instagram story picture, made automatically by `scripts/make_posters.js` (no AI: hand-made scenes + free icon drawings picked from each event's words). `icons.json` lists which drawings each icon poster uses; `CREDITS.md` credits their authors. |
| `functions/index.js` | Gives WhatsApp a square link picture for the homepage. |
| `og-square.png` | The homepage's square link picture for WhatsApp. |
| `og/` | One preview picture per event (English and French), made automatically by `scripts/make_share_images.js` and the "Posters and share images" GitHub Action whenever `events.json` changes. |
| `scripts/` | `check_events.py` (checks `events.json`), `make_posters.js` (posters), `icon_scenes.js` (icon posters), `make_share_images.js` (link pictures), `fonts/` (open-licence fonts). |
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
- `added`: the day you add it (for the "New" badge)
- `image`: always `null` (posters are drawn automatically; real posters are never copied)


### Testing another date

Open the site with `?today=2027-01-10` at the end of the address to see it as it will look that day.

### Publishing

The site is published by **Cloudflare Pages** from the `main` branch: every push goes live in about a minute.
The `preview` branch is published separately at `preview.bonplanmtl.pages.dev`, for checking changes first.

---

<p align="center"><sub>Made with ❤️ in Montréal · Always confirm dates and prices on the official site before buying.</sub></p>
