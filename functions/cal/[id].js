// Cloudflare Pages Function: "Add to calendar" files (.ics) for iPhone, Mac, Outlook and most calendar apps.
//   /cal/<event id>?lang=en          one event
//   /cal/plan?ids=a,b,c&lang=fr      several events (My plan → "Add all to my calendar")
//   /cal/sale-<sale id>?lang=en      a reminder just before a sale, or on its last day while it is on (Sale dates → "Remind me")
// One date with a start time → that time, for 2 hours. Several days or no time → all day, across its dates.
// Weekly events → every week until the end date. (index.html builds Google Calendar links the same way.)

const pad = (n) => String(n).padStart(2, '0');
const parse = (s) => { const p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); };
const ymd = (d) => d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);

// Start times as hours (19.5 = 7:30 p.m.): the optional "times" list, or read from the English "when" text.
function firstHour(e) {
  if (Array.isArray(e.times) && e.times.length) { const m = /^(\d{1,2})(?::(\d{2}))?/.exec(e.times[0]); if (m) return +m[1] + (m[2] ? +m[2] / 60 : 0); }
  for (const seg of String((e.when && e.when.en) || '').split('·')) {
    const m = /(\d{1,2})(?::(\d{2}))?\s*(a\.m\.|p\.m\.)/.exec(seg);
    if (m) return (+m[1] % 12) + (m[3] === 'p.m.' ? 12 : 0) + (m[2] ? +m[2] / 60 : 0);
  }
  return null;
}
const text = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Lines longer than 75 bytes are folded, as the calendar format requires.
function fold(line) {
  const enc = new TextEncoder(); let out = '', cur = '', n = 0;
  for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out += cur + '\r\n '; cur = ''; n = 1; } cur += ch; n += b; }
  return out + cur;
}

function vevent(e, origin, lang, today) {
  const L = (o) => (o && (o[lang] || o.en)) || '';
  let start = parse(e.start), end = parse(e.end || e.start), rr = null;
  const w = /^weekly:(\d)$/.exec(e.recurring || '');
  if (w) { let d = start < today ? today : start; while (d.getUTCDay() !== +w[1]) d = addDays(d, 1); rr = `RRULE:FREQ=WEEKLY;UNTIL=${ymd(end)}T235959Z`; start = d; end = d; }
  const hr = firstHour(e), lines = ['BEGIN:VEVENT', `UID:${e.id}@bonplanmtl.pages.dev`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`];
  if (start.getTime() === end.getTime() && hr !== null && e.recurring !== 'any') {
    const mins = Math.round(hr * 60), endMins = mins + 120, endDay = addDays(start, Math.floor(endMins / 1440)), em = endMins % 1440;
    lines.push(`DTSTART;TZID=America/Toronto:${ymd(start)}T${pad(Math.floor(mins / 60))}${pad(mins % 60)}00`);
    lines.push(`DTEND;TZID=America/Toronto:${ymd(endDay)}T${pad(Math.floor(em / 60))}${pad(em % 60)}00`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${ymd(start)}`, `DTEND;VALUE=DATE:${ymd(addDays(end, 1))}`);
  }
  if (rr) lines.push(rr);
  const link = `${origin}/e/${encodeURIComponent(e.id)}`;
  lines.push(`SUMMARY:${text(L(e.title))}`, `LOCATION:${text(e.where + ', Montréal')}`,
    `DESCRIPTION:${text(`${L(e.when)}\n${L(e.desc)}\n${L(e.price)}\n\nBon Plan MTL: ${link}\n${lang === 'fr' ? 'Site officiel' : 'Official site'}: ${e.url}`)}`,
    `URL:${link}`, 'END:VEVENT');
  return lines.map(fold).join('\r\n');
}

// A sale reminder: all day, with an alert at 9 a.m. index.html (saleSpec) uses the same dates.
const SALE = {
  en: { name: (s) => `${s}: sales in Montreal`, last: (s) => `${s}: last day of the sale`, text: 'Check the deals on Bon Plan MTL. The date is approximate: sales usually start around now.', lastText: 'Check the deals on Bon Plan MTL before the sale ends.' },
  fr: { name: (s) => `${s} : soldes à Montréal`, last: (s) => `${s} : dernier jour des soldes`, text: 'Consultez les rabais sur Bon Plan MTL. La date est approximative : les soldes commencent habituellement vers ce moment.', lastText: 'Consultez les rabais sur Bon Plan MTL avant la fin des soldes.' },
};
function saleEvent(s, origin, lang, today) {
  const y = today.getUTCFullYear(), on = (md, year) => parse(`${year}-${md}`), L = (o) => (o && (o[lang] || o.en)) || '', W = SALE[lang];
  const last = !!s.last && today >= on(s.remind, y) && today <= on(s.last, y);
  const day = last ? on(s.last, y) : on(s.remind, today < on(s.remind, y) ? y : y + 1);
  const title = (last ? W.last : W.name)(L(s.name));
  return ['BEGIN:VEVENT', `UID:sale-${s.id}-${ymd(day)}@bonplanmtl.pages.dev`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${ymd(day)}`, `DTEND;VALUE=DATE:${ymd(addDays(day, 1))}`, `SUMMARY:${text(title)}`,
    `DESCRIPTION:${text(`${L(s.note)}\n${last ? W.lastText : W.text}\n${origin}/#codes`)}`, `URL:${origin}/#codes`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(title)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT'].map(fold).join('\r\n');
}

const TZ = ['BEGIN:VTIMEZONE', 'TZID:America/Toronto', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD', 'END:VTIMEZONE'];

export async function onRequest({ request, params, env }) {
  const url = new URL(request.url), lang = url.searchParams.get('lang') === 'fr' ? 'fr' : 'en';
  let data;
  try { data = await (await env.ASSETS.fetch(new URL('/events.json', url))).json(); } catch (e) { return new Response('Not found', { status: 404 }); }
  const id = String(params.id || '').replace(/\.ics$/, '');
  const ids = id === 'plan' ? (url.searchParams.get('ids') || '').split(',').filter(Boolean).slice(0, 200) : [id];
  // Open-ended "any night" places (a jazz club, a bar) have no date to add, so they are left out.
  const events = ids.map((x) => (data.events || []).find((e) => e.id === x)).filter((e) => e && e.recurring !== 'any');
  const sale = id.startsWith('sale-') ? (data.sales || []).find((s) => s.remind && `sale-${s.id}` === id) : null;
  if (!events.length && !sale) return new Response('Not found', { status: 404 });
  // Today in Montreal (in UTC it is already tomorrow every evening, which made weekly events start a week late).
  const today = parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));
  const name = id === 'plan' ? (lang === 'fr' ? 'Mon plan · Bon Plan MTL' : 'My plan · Bon Plan MTL') : 'Bon Plan MTL';
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bon Plan MTL//Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', fold(`X-WR-CALNAME:${text(name)}`)]
    .concat(TZ, sale ? saleEvent(sale, url.origin, lang, today) : events.map((e) => vevent(e, url.origin, lang, today)), ['END:VCALENDAR']).join('\r\n') + '\r\n';
  const file = id === 'plan' ? 'bonplanmtl-my-plan.ics' : `bonplanmtl-${id}.ics`;
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${file}"`, 'Cache-Control': 'no-store' } });
}
