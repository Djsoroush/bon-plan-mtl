// Cloudflare Pages Function for a shared plan: https://bonplanmtl.pages.dev/plan?ids=<event id>,<event id>…
// (My plan → "Share my plan"). The link holds only the list of events. Same idea as functions/e/[id].js: the normal site, with
// the plan's events in the page and in the link preview. Search engines are asked not to list it.
import { SITE, esc, fillPage, langOf, picker, readJson } from './_shared.js';

const W = {
  en: { title: 'A plan shared with you', n: (n) => (n === 1 ? '1 event in Montreal' : `${n} events in Montreal`) },
  fr: { title: 'Un plan partagé avec vous', n: (n) => (n === 1 ? '1 événement à Montréal' : `${n} événements à Montréal`) },
};

export async function onRequest({ request, env }) {
  const url = new URL(request.url), data = await readJson(env, url, '/events.json');
  const ids = [...new Set((url.searchParams.get('ids') || '').split(',').filter(Boolean))].slice(0, 60);
  const events = ids.map((id) => ((data && data.events) || []).find((e) => e.id === id)).filter(Boolean).sort((a, b) => a.start.localeCompare(b.start));
  if (!events.length) return Response.redirect(`${url.origin}/`, 302);

  const lang = langOf(request), pick = picker(lang), square = /WhatsApp/i.test(request.headers.get('user-agent') || '');
  const names = events.slice(0, 3).map((e) => pick(e.title)).join(', ') + (events.length > 3 ? '…' : '');
  const link = `${url.origin}/plan?ids=${events.map((e) => encodeURIComponent(e.id)).join(',')}`;
  const page = fillPage(await env.ASSETS.fetch(new URL('/', url)), {
    lang, title: `${W[lang].title} · ${SITE}`, desc: `${W[lang].n(events.length)}: ${names}`, link,
    image: `${url.origin}/${square ? 'og-square.png' : 'og.png'}`, w: square ? 600 : 1200, h: square ? 600 : 630, alt: SITE,
    body: `<div class="sheet-bg"><div class="sheet"><div class="sbody"><h1>${esc(W[lang].title)}</h1><ul class="plain">${events.map((e) => `<li><a href="/e/${encodeURIComponent(e.id)}">${esc(pick(e.title))}</a> · ${esc(pick(e.when))}</li>`).join('')}</ul></div></div></div>`,
  });
  page.headers.set('x-robots-tag', 'noindex');
  return page;
}
