// Cloudflare Pages Function for shared event links: https://bonplanmtl.pages.dev/e/<event id>
// It serves the normal site, but puts that event's title, date, place and price into the
// link preview that WhatsApp, Facebook, X, LinkedIn, iMessage etc. show when the link is pasted.

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function onRequest({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  let ev = null;
  try {
    const data = await (await env.ASSETS.fetch(new URL('/events.json', url))).json();
    ev = (data.events || []).find((e) => e.id === params.id);
  } catch (e) { /* fall back to the plain site */ }
  if (!ev) return page;

  const lang = (request.headers.get('accept-language') || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  // The event's own preview picture (made by scripts/make_share_images.js); the general one if it has none.
  // WhatsApp shows link pictures as a small square, so it gets a square version.
  const square = /WhatsApp/i.test(request.headers.get('user-agent') || '');
  let image = `${url.origin}/${square ? 'og-square.png' : 'og.png'}`;
  try {
    const shots = await (await env.ASSETS.fetch(new URL('/og/manifest.json', url))).json();
    if (shots[ev.id]) image = `${url.origin}/og/${encodeURIComponent(ev.id)}${lang === 'fr' ? '-fr' : ''}${square ? '-sq' : ''}.jpg?v=${shots[ev.id]}`;
  } catch (e) { /* keep the general picture */ }
  const pick = (o) => (o && (o[lang] || o.en)) || '';
  const title = `${pick(ev.title)} · Bon Plan MTL`;
  const desc = `${pick(ev.when)} · ${ev.where} · ${pick(ev.price)}`;
  const link = `${url.origin}/e/${encodeURIComponent(ev.id)}`;
  const tags = `
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(link)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="${square ? 600 : 1200}">
<meta property="og:image:height" content="${square ? 600 : 630}">
<meta property="og:image:alt" content="${esc(pick(ev.title))}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<link rel="canonical" href="${esc(link)}">`;

  const skip = { element(el) { el.remove(); } };
  return new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('meta[property="og:title"]', skip)
    .on('meta[property="og:description"]', skip)
    .on('meta[property="og:url"]', skip)
    .on('meta[property="og:image"]', skip)
    .on('meta[property="og:image:width"]', skip)
    .on('meta[property="og:image:height"]', skip)
    .on('head', { element(el) { el.append(tags, { html: true }); } })
    .transform(page);
}
