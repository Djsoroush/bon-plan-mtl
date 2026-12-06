# Bon Plan MTL

A free, personal guide to Montreal shows, music, free events and deals, in English and French.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole website: design, English/French text and logic. Works on phones and computers. |
| `events.json` | The list of events, codes and sales. **This is the only file you edit to add events.** |
| `icon.svg`, `icon-*.png` | The ticket-pin logo: browser tab and phone home-screen icons. |
| `manifest.webmanifest` | Lets the site open like an app after "Add to Home Screen". |
| `robots.txt` | Asks search engines not to list the site (link-preview bots are allowed, so shared links show a preview). |
| `functions/e/[id].js` | Shared event links (`/e/<event id>`): opens that event's page on the site and gives WhatsApp, Facebook, X etc. a preview with the event's picture, title, date, place and price (square picture for WhatsApp). |
| `og.png` | The general picture shown in link previews (homepage, or events without their own picture). |
| `posters/` | Each event's own poster (event page), card drawing (list) and Instagram story picture, made automatically by `scripts/make_posters.js` (no AI: a symbol library + rules that read each event's title). `needs-art.json` lists events that only got a general scene. |
| `functions/index.js` | Gives WhatsApp a square link picture for the homepage. |
| `og-square.png` | The homepage's square link picture for WhatsApp. |
| `og/` | One preview picture per event (English and French), made automatically by `scripts/make_share_images.js` and the "Share images" GitHub Action whenever `events.json` changes. |

## What updates by itself

The site reads today's date every time it opens, so these change automatically:

- "Happening now", "This week", "Next week" and month labels
- The groups: Now on → This week → Next two weeks → Later → Past events
- Past events turn grey and move to "Past events" (kept for one year)
- Pick of the weekend: chosen from events on this Saturday or Sunday, favouring free events and deals
- "New" badge: events added in the last 2 days
- "Last chance" badge: events ending within 3 days
- Codes that have ended turn grey and move to the end

To test another date, open the site with `?today=2027-01-10` at the end of the address.

## Adding an event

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

- `category`: `free`, `deals`, `shows`, `music` or `nights`
- `tag`: `free`, `best`, `promo`, `value`, `popular`, `unique`, `selling` or `onenight`
- `lang`: `"fr"` for shows in French (shows the "In French" tag), otherwise `null`
- `recurring`: `null`, `"any"` (most nights) or `"weekly:1"` (every Monday; 0 = Sunday … 6 = Saturday)
- `added`: the day you add it (for the "New" badge)
- `image`: reserved for real posters later

## Publishing for free (GitHub + Cloudflare Pages)

1. Create a **private** repository on GitHub and upload all these files.
2. In Cloudflare, go to **Workers & Pages → Create → Pages → Connect to Git**, and choose the repository.
3. Build settings: framework **None**, build command **empty**, output directory **/**.
4. Choose the project name carefully. It becomes the address (`name.pages.dev`), and it can't be renamed later.
5. Every time you change a file on GitHub, the site updates in about a minute.

Optional: to make the site login-only, add **Cloudflare Access** (Zero Trust, free for up to 50 people) for your `pages.dev` address.

## Next step (later)

A GitHub Actions script that updates `events.json` automatically every 2 days from the Ticketmaster API, venue pages and newsletters, including real poster images in the `image` field.
