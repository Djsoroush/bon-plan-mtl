// Cloudflare Pages Function for shared event links: https://bonplanmtl.pages.dev/e/<event id>
// It serves the normal site, but puts that event's title, date, place and price into the
// link preview that WhatsApp, Facebook, X, LinkedIn, iMessage etc. show when the link is pasted,
// and the event's text and details into the page itself, so search engines can list it.
import { SITE, T, esc, eventData, fillPage, langOf, notFound, picker, readJson, sheet, today } from '../_shared.js';

export async function onRequest({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const data = await readJson(env, url, '/events.json');
  if (!data) return page;
  const ev = (data.events || []).find((e) => e.id === params.id);
  if (!ev) return notFound(env, url);

  const lang = langOf(request), pick = picker(lang);
  // The event's own preview picture (made by scripts/make_share_images.js); the general one if it has none.
  // WhatsApp shows link pictures as a small square, so it gets a square version.
  const square = /WhatsApp/i.test(request.headers.get('user-agent') || '');
  const [shots, posters] = await Promise.all([readJson(env, url, '/og/manifest.json'), readJson(env, url, '/posters/list.json')]);
  let image = `${url.origin}/${square ? 'og-square.png' : 'og.png'}`;
  if (shots && shots[ev.id]) image = `${url.origin}/og/${encodeURIComponent(ev.id)}${lang === 'fr' ? '-fr' : ''}${square ? '-sq' : ''}.jpg?v=${shots[ev.id]}`;

  const title = pick(ev.title), meta = `${pick(ev.when)} · ${ev.where}`, desc = `${meta} · ${pick(ev.price)}`;
  const link = `${url.origin}/e/${encodeURIComponent(ev.id)}`;
  const past = ev.end < today(), fest = (data.festivals || []).find((f) => f.id === ev.festival);
  const more = `<div class="price">${esc(past ? T[lang].ended : pick(ev.price))}</div>`
    + (fest ? `<a class="all" href="/f/${encodeURIComponent(fest.id)}">${esc(pick(fest.name))}</a>` : '');
  return fillPage(page, {
    lang, title: `${title} · ${SITE}`, desc, metaDesc: `${pick(ev.desc)} · ${desc}`, link, image, w: square ? 600 : 1200, h: square ? 600 : 630, alt: title,
    data: eventData(ev, { lang, link, image, venues: data.venues }),
    body: sheet({ lang, poster: posters && posters.includes(ev.id) ? `/posters/${encodeURIComponent(ev.id)}.jpg` : '', title, meta, desc: pick(ev.desc), more, url: ev.url }),
  });
}
