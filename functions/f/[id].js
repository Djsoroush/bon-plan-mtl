// Cloudflare Pages Function for shared festival links: https://bonplanmtl.pages.dev/f/<festival id>
// It serves the normal site (which opens that festival's page), but puts the festival's name, dates and
// number of shows into the link preview that WhatsApp, Telegram, Facebook, X, iMessage etc. show.

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MO = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'] };
const dates = (f, lang) => {
  const [a, b] = [f.start, f.end].map((x) => x.split('-').map(Number)), m = MO[lang];
  return lang === 'fr' ? `${a[2]} ${m[a[1] - 1]} au ${b[2]} ${m[b[1] - 1]} ${b[0]}` : `${m[a[1] - 1]} ${a[2]} – ${m[b[1] - 1]} ${b[2]}, ${b[0]}`;
};

export async function onRequest({ request, params, env }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  let f = null, n = 0;
  try {
    const data = await (await env.ASSETS.fetch(new URL('/events.json', url))).json();
    f = (data.festivals || []).find((x) => x.id === params.id);
    if (f) n = (data.events || []).filter((e) => e.festival === f.id).length;
  } catch (e) { /* fall back to the plain site */ }
  if (!f) return page;

  const lang = (request.headers.get('accept-language') || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  const pick = (o) => (o && (o[lang] || o.en)) || '';
  // The festival's own poster (posters/fest-<id>.jpg, 800×1000); the general picture if it has none yet.
  let image = `${url.origin}/og.png`, w = 1200, h = 630;
  try {
    const list = await (await env.ASSETS.fetch(new URL('/posters/list.json', url))).json();
    if (list.includes('fest-' + f.id)) { image = `${url.origin}/posters/fest-${encodeURIComponent(f.id)}.jpg`; w = 800; h = 1000; }
  } catch (e) { /* keep the general picture */ }
  const title = `${pick(f.name)} · Bon Plan MTL`;
  const desc = `${dates(f, lang)} · ${f.where} · ${n} ${lang === 'fr' ? 'spectacles' : 'shows'}`;
  const link = `${url.origin}/f/${encodeURIComponent(f.id)}`;
  const tags = `
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(link)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="${w}">
<meta property="og:image:height" content="${h}">
<meta property="og:image:alt" content="${esc(pick(f.name))}">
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
