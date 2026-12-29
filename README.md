<p align="center">
  <a href="https://bonplanmtl.pages.dev"><img src="docs/banner.png" alt="Bon Plan MTL: Montreal’s best shows and nights out, for less" width="100%"></a>
</p>

<h3 align="center">Montreal’s shows, concerts and free events in one place, with the best price for each.</h3>

<p align="center">
  <a href="https://bonplanmtl.pages.dev"><b>🌐 Open the site: bonplanmtl.pages.dev</b></a><br>
  English and French · phone and computer · free, no ads, no sign-up
</p>

<p align="center">
  <a href="https://github.com/Djsoroush/bon-plan-mtl/actions/workflows/check.yml"><img alt="Event data check" src="https://github.com/Djsoroush/bon-plan-mtl/actions/workflows/check.yml/badge.svg?branch=main"></a>
  <img alt="Hosted on Cloudflare Pages" src="https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white">
  <img alt="No framework" src="https://img.shields.io/badge/stack-HTML%20·%20JS%20·%20Python-15171C">
</p>

## Why I built it

I wanted to follow most of the shows in Montreal and find the good ones at the best price. That information is
spread over many sites: each venue has its own calendar, and student prices, promo codes and sales are easy to miss.

So I built one list that does it for me. Every event shows its best deal and links to its official page, and the
site keeps itself up to date.

## Three things that make it different

### 🎨 Every event gets its own poster, drawn by code

My request to Ticketmaster got no reply, so I needed another way to give events a picture. I turned that into my
favourite part of the project: the site draws its own posters.

A script reads each event’s title and builds a poster from a library of about 80 drawings, all in one style: a
midnight clock for *Cinderella*, a jester’s hat for *Rigoletto*, an organ for a Bach recital. Making a poster uses no
AI, so it costs nothing to run. AI is only needed to add a new drawing to the library.
Two events never share a drawing; shows of the same festival share one, each in its own colours.

<p align="center"><img src="docs/posters.png" alt="Twelve posters drawn by code, each for a different event" width="100%"></p>

### 🔭 A free script looks first, and AI works only when there is news

Every day, a small Python script compares the festival pages with the day before. If nothing is new, the AI task stops
at once. If a show was added, the AI task reads the details the script saved and adds only that show.

### ✅ A mistake stops before it reaches the site

Nobody is watching when the updates run, so every change is checked for wrong dates, impossible times, “free” events
that have a price, missing French and deleted events. If the check finds a problem, Cloudflare refuses the new version and
the last good one stays online. The checker has [its own tests](scripts/test_check_events.py).

A [button test](scripts/test_site.js) also opens the site on a computer and a phone after every change that could break
it, tries every main button, and names the one that is broken. It was added after “Add to calendar” had stopped working
on 48 events without anyone noticing.

## What it looks like

<p align="center"><img src="docs/screenshot-phone.png" alt="The site on a phone: home page, See your price and My plan" width="100%"></p>
<p align="center"><img src="docs/screenshot-calendar.png" alt="The calendar: a month of event posters, on a computer and on a phone" width="100%"></p>

<details>
<summary><b>See more pictures</b>: home page, filters, festivals, saved plan, night mode and sharing</summary>
<br>

**Home page and events list**
<p align="center"><img src="docs/screenshot-home.png" alt="Home page with the Top picks slideshow" width="49%"> <img src="docs/screenshot-list.png" alt="Events list with categories and filters" width="49%"></p>

**Event page**
<p align="center"><img src="docs/screenshot-event.png" alt="An event page with its poster, official site, share and calendar buttons" width="100%"></p>

**Filters, with a price slider and a venue list**
<p align="center"><img src="docs/screenshot-filters.png" alt="The Price panel on a computer and the Venue list on a phone" width="100%"></p>

**My price: the 18–34 or student price first, in green**
<p align="center"><img src="docs/screenshot-price.png" alt="Event cards showing the $34 price for people aged 18 to 34" width="100%"></p>

**Festivals, with every show by day**
<p align="center"><img src="docs/screenshot-festivals.png" alt="The Jazz Fest page on a computer and a phone, and the Festivals section in French" width="100%"></p>
<p align="center"><img src="docs/screenshot-calendar-festival.png" alt="The calendar in June 2027 with the Jazz Fest shows switched on" width="100%"></p>

**My plan: saved events, ready to share or to put in your calendar**
<p align="center"><img src="docs/screenshot-plan.png" alt="My plan on a computer, and the shared plan a friend sees on a phone" width="100%"></p>

**Night mode**
<p align="center"><img src="docs/screenshot-night.png" alt="The site in night mode on a computer and a phone" width="100%"></p>

**Link previews and Instagram stories**
<p align="center"><img src="docs/sharing.png" alt="Link previews for messaging apps and an Instagram story picture" width="100%"></p>
</details>

**Main features:** search, filters for price, date, deal and venue, your own 18–34 or student price, “Near me”, a poster
calendar, festival pages, a saved plan you can share without an account, calendar export, sale reminders, and link previews
with each event’s poster.
[See all the features](docs/FEATURES.md).

## How it works

```mermaid
flowchart LR
    A["🔭 Find<br/>scripts and an AI task read<br/>the official pages"] --> B["📄 events.json<br/>all the data"]
    B --> C["✅ Check<br/>mistakes stop here"]
    C --> D["☁️ Publish<br/>Cloudflare Pages"]
    B --> E["🎨 Draw<br/>posters and previews"]
    E --> D
```

| Choice | Why |
|---|---|
| **One JSON file, no database** | The list is small, every change is visible in Git, and hosting is free. |
| **Plain HTML, CSS and JavaScript** | Nothing to install or compile. The downside: `index.html` has grown to about 2,000 lines, so splitting it is on the list below. |
| **Facts only from official pages** | Each event links to its own page. If a price is not confirmed, the site says so instead of guessing. |
| **Text added by the server** | Each event page arrives with its text and event details, so search engines and link previews can read it. |
| **Saved events stay on the device** | No account, and your location is never sent anywhere. |

**Built with:** HTML, CSS, JavaScript, Python, Cloudflare Pages and Functions, GitHub Actions and Playwright.
More detail: [how it runs, file by file](docs/MAINTAINING.md).

## My part

I managed the whole project myself: the idea, what to build, the design choices and the rules the site follows. New
features go to a preview version first, so I can check them before they go live.

The events are updated three times a week by following [written rules](AGENT_GUIDE.md).

## What I learned

**A closed door can lead to a better idea.** The posters exist because Ticketmaster didn’t reply. Drawing them with
code became the best part of the project: each event looks unique, exactly in the style I wanted, and it uses much
less AI than creating a new picture every time.

## Ideas for next

- French pages with their own addresses, so French searches can find them
- Splitting `index.html` into smaller files

## License

[MIT](LICENSE). The fonts in `scripts/fonts` have their own license, the [SIL Open Font License](https://openfontlicense.org).
