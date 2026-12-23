// /sitemap.xml: the list of pages for search engines, made from events.json, so it is always up to date.
// Past events are left out (their pages still work).
import { readJson, today } from './_shared.js';

export async function onRequest({ request, env }) {
  const url = new URL(request.url), data = await readJson(env, url, '/events.json');
  if (!data) return new Response('Try again later', { status: 503 });
  const now = today(), ids = (list, dir) => (list || []).filter((x) => x.end >= now).map((x) => `${url.origin}/${dir}/${encodeURIComponent(x.id)}`);
  const pages = [`${url.origin}/`, ...ids(data.festivals, 'f'), ...ids(data.events, 'e')];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `<url><loc>${p}</loc></url>`).join('\n')}
</urlset>
`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
