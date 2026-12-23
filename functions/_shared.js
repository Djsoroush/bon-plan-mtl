// Shared by the page functions (/, /e/…, /f/…, /sitemap.xml). Files starting with "_" are not pages themselves.
// The site draws itself with JavaScript. These helpers also put the real text in the page the server sends,
// so search engines (and people on a slow connection) can read it straight away. index.html then replaces it.

export const SITE = 'Bon Plan MTL';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const langOf = (request) => ((request.headers.get('accept-language') || '').toLowerCase().startsWith('fr') ? 'fr' : 'en');
export const picker = (lang) => (o) => (o && (o[lang] || o.en)) || '';
export const T = {
  en: { official: 'Official site', all: 'See all events', ended: 'Ended', shows: 'shows', show: 'show', title: 'Bon Plan MTL · Free and cheap things to do in Montreal' },
  fr: { official: 'Site officiel', all: 'Voir tous les événements', ended: 'Terminé', shows: 'spectacles', show: 'spectacle', title: 'Bon Plan MTL · Sorties gratuites et pas chères à Montréal' },
};

// Today's date in Montreal, as YYYY-MM-DD.
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// A JSON file of the site, or null if it can't be read (the page then works as the plain site).
export async function readJson(env, url, path) {
  try { return await (await env.ASSETS.fetch(new URL(path, url))).json(); } catch (e) { return null; }
}

// The "page not found" page, with a real 404 status so search engines don't list wrong addresses.
export async function notFound(env, url) {
  const page = await env.ASSETS.fetch(new URL('/404', url));
  return new Response(page.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const MO = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'] };
export function festDates(f, lang) {
  const [a, b] = [f.start, f.end].map((x) => x.split('-').map(Number)), m = MO[lang];
  return lang === 'fr' ? `${a[2]} ${m[a[1] - 1]} au ${b[2]} ${m[b[1] - 1]} ${b[0]}` : `${m[a[1] - 1]} ${a[2]} – ${m[b[1] - 1]} ${b[2]}, ${b[0]}`;
}

// ---------- Event details in Google's format (schema.org) ----------
const venueOf = (where) => where.replace(/\s*\([^)]*\)\s*/g, ' ').split(/,| · | – /)[0].trim();
function place(where, venues) {
  const p = { '@type': 'Place', name: where, address: { '@type': 'PostalAddress', addressLocality: 'Montréal', addressRegion: 'QC', addressCountry: 'CA' } };
  const ll = (venues || {})[venueOf(where)];
  if (ll) p.geo = { '@type': 'GeoCoordinates', latitude: ll[0], longitude: ll[1] };
  return p;
}
// "2027-01-15" + "19:30" → "2027-01-15T19:30:00-05:00" (winter) or -04:00 (summer), Montreal time.
function withTime(day, time) {
  const [h, m] = time.split(':').map(Number);
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-05:00`)).find((x) => x.type === 'timeZoneName').value.slice(3);
  return `${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00${zone}`;
}
export function eventData(e, { lang, link, image, venues }) {
  // "Any night" and weekly places have no single date, so they are not described as one event.
  if (e.recurring) return null;
  const pick = picker(lang), oneDay = e.start === e.end, title = pick(e.title);
  const d = {
    '@context': 'https://schema.org', '@type': 'Event', name: title, description: pick(e.desc), url: link, image: [image],
    startDate: oneDay && e.times && e.times.length === 1 ? withTime(e.start, e.times[0]) : e.start,
    eventStatus: /\((cancelled|annulé)\)/i.test(title) ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: place(e.where, venues),
  };
  if (!oneDay) d.endDate = e.end;
  if (typeof e.min === 'number') d.offers = { '@type': 'Offer', price: e.min, priceCurrency: 'CAD', url: e.url, availability: `https://schema.org/${e.tag === 'soldout' ? 'SoldOut' : 'InStock'}` };
  return d;
}
export function festivalData(f, { lang, link, image, venues }) {
  const pick = picker(lang);
  return { '@context': 'https://schema.org', '@type': 'Festival', name: pick(f.name), description: pick(f.desc), url: link, image: [image], startDate: f.start, endDate: f.end,
    eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: place(f.where, venues) };
}

// ---------- The page the server sends ----------
// Same look as the event sheet index.html draws, which takes its place once events.json has loaded.
export function sheet({ lang, poster, title, meta, desc, more, url, kind }) {
  const t = T[lang];
  return `<div class="sheet-bg"><div class="sheet${poster ? ' has-poster' : ''}${kind ? ` ${kind}` : ''}">${poster ? `<div class="pwrap"><img class="poster" src="${esc(poster)}" alt=""></div>` : ''}<div class="sbody">
<h1>${esc(title)}</h1>
<div class="meta">${esc(meta)}</div>
<div class="desc">${esc(desc)}</div>
${more || ''}
<div class="acts"><a class="off" href="${esc(url)}" target="_blank" rel="noopener">${t.official}</a></div>
<a class="all" href="/">${t.all}</a>
</div></div></div>`;
}

// Puts an event's or festival's own title, preview, details and text into the site's page.
export function fillPage(page, { lang, title, desc, metaDesc, link, image, w, h, alt, data, body }) {
  const tags = `
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(link)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="${w}">
<meta property="og:image:height" content="${h}">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<link rel="canonical" href="${esc(link)}">${data ? `
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}`;
  const skip = { element(el) { el.remove(); } };
  return fresh(new HTMLRewriter()
    .on('html', { element(el) { el.setAttribute('lang', lang); } })
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', metaDesc || desc); } })
    .on('meta[property="og:title"]', skip)
    .on('meta[property="og:description"]', skip)
    .on('meta[property="og:url"]', skip)
    .on('meta[property="og:image"]', skip)
    .on('meta[property="og:image:width"]', skip)
    .on('meta[property="og:image:height"]', skip)
    .on('head', { element(el) { el.append(tags, { html: true }); } })
    .on('main', { element(el) { el.after(body, { html: true }); } })
    .transform(page));
}

// The page now depends on events.json and on the language, so index.html's own version tag no longer describes it.
export function fresh(page) {
  const res = new Response(page.body, page);
  res.headers.delete('etag');
  res.headers.append('vary', 'Accept-Language');
  return res;
}
