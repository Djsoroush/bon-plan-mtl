// Cloudflare Pages Function for shared festival links: https://bonplanmtl.pages.dev/f/<festival id>
// It serves the normal site (which opens that festival's page), but puts the festival's name, dates and
// number of shows into the link preview that WhatsApp, Telegram, Facebook, X, iMessage etc. show,
// and its text and list of shows into the page itself, so search engines can list it.
import { SITE, T, esc, festDates, festivalData, fillPage, langOf, notFound, picker, readJson, sheet } from '../_shared.js';

export async function onRequest({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const data = await readJson(env, url, '/events.json');
  if (!data) return page;
  const f = (data.festivals || []).find((x) => x.id === params.id);
  if (!f) return notFound(env, url);

  const lang = langOf(request), pick = picker(lang), t = T[lang];
  const shows = (data.events || []).filter((e) => e.festival === f.id).sort((a, b) => a.start.localeCompare(b.start));
  // The festival's own poster (posters/fest-<id>.jpg, 800×1000); the general picture if it has none yet.
  const posters = await readJson(env, url, '/posters/list.json'), own = !!posters && posters.includes('fest-' + f.id);
  const poster = own ? `/posters/fest-${encodeURIComponent(f.id)}.jpg` : '';
  const image = url.origin + (poster || '/og.png');

  const name = pick(f.name), meta = `${festDates(f, lang)} · ${f.where}`;
  const desc = `${meta} · ${shows.length} ${shows.length === 1 ? t.show : t.shows}`;
  const link = `${url.origin}/f/${encodeURIComponent(f.id)}`;
  const more = `<ul class="plain">${shows.map((e) => `<li><a href="/e/${encodeURIComponent(e.id)}">${esc(pick(e.title))}</a> · ${esc(pick(e.when))} · ${esc(e.where)}</li>`).join('')}</ul>`;
  return fillPage(page, {
    lang, title: `${name} · ${SITE}`, desc, metaDesc: `${pick(f.desc)} · ${desc}`, link, image, w: own ? 800 : 1200, h: own ? 1000 : 630, alt: name,
    data: festivalData(f, { lang, link, image, venues: data.venues }),
    body: sheet({ lang, poster, title: name, meta, desc: pick(f.desc), more, url: f.url, kind: 'fsheet' }),
  });
}
