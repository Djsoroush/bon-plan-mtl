// Homepage (/): sends the list of festivals and coming events in the page itself, so search engines can find
// every event (index.html replaces the list with the real cards). WhatsApp shows link pictures as a small
// square, so it gets a square picture.
import { T, esc, festDates, fresh, langOf, picker, readJson, today } from './_shared.js';

export async function onRequest({ request, env, next }) {
  const res = await next();
  if (res.status !== 200) return res;
  const url = new URL(request.url), lang = langOf(request), pick = picker(lang), now = today();
  const set = (v) => ({ element(el) { el.setAttribute('content', v); } });
  const page = new HTMLRewriter()
    .on('html', { element(el) { el.setAttribute('lang', lang); } })
    .on('title', { element(el) { el.setInnerContent(T[lang].title); } })
    .on('head', { element(el) { el.append(`<link rel="canonical" href="${esc(url.origin)}/">`, { html: true }); } });

  const data = await readJson(env, url, '/events.json');
  if (data) {
    const li = (href, name, rest) => `<li><a href="${href}">${esc(name)}</a> · ${esc(rest)}</li>`;
    const soon = (list) => list.filter((x) => x.end >= now).sort((a, b) => a.start.localeCompare(b.start));
    const items = soon(data.festivals || []).map((f) => li(`/f/${encodeURIComponent(f.id)}`, pick(f.name), `${festDates(f, lang)} · ${f.where}`))
      .concat(soon(data.events || []).map((e) => li(`/e/${encodeURIComponent(e.id)}`, pick(e.title), `${pick(e.when)} · ${e.where} · ${pick(e.price)}`)));
    page.on('#groups', { element(el) { el.setInnerContent(`<ul class="plain">${items.join('')}</ul>`, { html: true }); } });
  }
  if (/WhatsApp/i.test(request.headers.get('user-agent') || '')) {
    page.on('meta[property="og:image"]', set(`${url.origin}/og-square.png`))
      .on('meta[property="og:image:width"]', set('600'))
      .on('meta[property="og:image:height"]', set('600'));
  }
  return fresh(page.transform(res));
}
