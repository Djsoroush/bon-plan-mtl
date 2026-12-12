# Poster artist guide — Bon Plan MTL

Used by the **"Bon Plan MTL poster artist"** scheduled task, started by the Mon/Wed/Fri update when a new
event has no art of its own, and by the **Saturday review** (missing art, and monthly seasonal symbols). Goal: every event has its **own** hand-drawn
poster in the site's current style. Two events never share a drawing.

## 1. Find what needs art

```bash
node scripts/check_posters.js
```

It lists events with no hand-drawn scene of their own: no scene in `scripts/make_posters.js` matches them,
or the scene that matches is already used by an earlier event (they show a temporary colour variant).
If the task was started with a list of event ids, do those first; then anything else on the list.

## 2. Draw the art (in `scripts/make_posters.js` only)

Read `scripts/make_posters.js` first: the colours `C`, the symbol library `S`, and `SCENES`. Look at 3–4
existing posters in `posters/` (e.g. `cinderella.jpg`, `xmas-market.jpg`, `nutcracker.jpg`) with the Read
tool so you match them.

For each event, add **one new scene** to `SCENES`:
- Put it in the **specific scenes** part (before `// ---- general genres`), so it wins over general scenes.
- `k`: a regex on the event's own words (title/description, EN + FR), specific enough to match **only this
  event** (e.g. `/igloofest/i`, `/riverdance/i`), not a whole genre.
- `pal`: 1–2 palettes `P(bg, band)` from the existing colours; `floor`, `stars` / `snow` / `sides` like the
  other scenes; `mirror: true` if it still reads well flipped.
- `draw(R)`: an 800×650 picture that tells **what this event is**, standing on its floor. Reuse symbols
  from `S` where they fit and **add new symbols to `S`** when needed (flat SVG shapes, the same colours, no
  outlines-only art, no gradients, no text, no photos).
- Never copy a real poster, logo, brand mark, mascot or a real person's face; no trademarked characters.
  Use generic objects (an igloo, skates, a harp, a film reel, a juggler's clubs).
- Keep the style: flat shapes, cream/yellow/orange/teal accents, a calm sky with stars or snow, objects on a floor.

## 3. Check

```bash
node scripts/check_posters.js          # the events you drew must be gone from the list
node scripts/make_posters.js           # draws posters locally (needs Playwright, already installed)
```

- Open each new `posters/<id>.jpg` (and `<id>-card.svg` if unsure) with the Read tool: it must look like the
  other posters, and nothing may be cut off or covered by the text band.
- Make sure no **other** event changed scene: compare `node -e` output of `sceneFor` for every event before and
  after your edit; only the events you drew may change.
- Then throw away the local pictures — the GitHub Action redraws them: `git checkout -- posters og`.

## 4. Save

Commit **only `scripts/make_posters.js`** to `main` (message like `Poster art: igloofest-2027, tranquille-rink`)
and push with `git -c push.negotiate=true push origin main`. The "Posters and share images" Action redraws
the posters and Cloudflare Pages publishes them (live, no approval needed).

## Festivals: one drawing per festival

A festival's shows all share **one** drawing (Soroush's choice): each show still gets its own poster file with its
own title, date and price, in a different colour variant. `check_posters.js` lists a festival that has no drawing
yet as `fest-<festival id>`. Add **one scene** for it in the "festivals" part of `SCENES`:

```js
{ id: 'francos', fest: 'francos-2027', k: /$^/, pal: [P(...), P(...), P(...)], stars: C.yellow, floor: [600, C.ink],
  draw: (R) => ... },
```
- `fest` = the festival's id in `events.json`; `k: /$^/` (never matches other events).
- Give it **2–3 palettes** (and `mirror: true` if it reads well flipped), so its shows look a bit different.
- Make it a great, rich poster: it is the festival's own poster on its festival page and in shared links. Draw what
  makes that festival special (Jazz Fest: an outdoor stage with a double bass and a sax; Igloofest: an igloo with
  a DJ deck, lasers and a crowd in tuques).

## Seasonal symbols (asked by the Saturday review, once a month)

Look 2–3 months ahead (events already announced on the sources in `AGENT_GUIDE.md`, plus the season:
winter festivals, spring, summer festivals such as jazz, comedy, fireworks, outdoor shows). Add about 8–15
new **symbols** to `S` and new scenes only for events that are already in `events.json`. Symbols that no
scene uses yet are fine — they are ready for the next events.
