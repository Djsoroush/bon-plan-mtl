// Makes the link-preview picture for every event (shown by WhatsApp, Telegram, Facebook, X, iMessage…
// when someone shares https://bonplanmtl.pages.dev/e/<event id>).
//
// Run:  node scripts/make_share_images.js        (from the repo folder; needs Node + Playwright)
//
// For each event it writes og/<id>.jpg (English) and og/<id>-fr.jpg (French), 1200×630.
// og/manifest.json remembers a short fingerprint of each event, so only new or changed events
// are redrawn. functions/e/[id].js reads the manifest to pick the right picture.
// A GitHub Action (.github/workflows/share-images.yml) runs this automatically when events.json changes.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'og');
const FONTS = path.join(__dirname, 'fonts');
const TEMPLATE_VERSION = '7'; // bump to redraw every picture after a design change

// Re-use the site's own artwork and labels from index.html, so the pictures always match the site.
const site = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ART = Function('return ' + site.match(/var ART = (\{[\s\S]*?\n  \});/)[1])();
const MON = Function('return ' + site.match(/var MON = (\{[^\n]*\});/)[1])();
const tagObjs = site.match(/tags: \{[^}]*\}/g).map((s) => Function('return {' + s + '}')().tags);
const TAGS = { en: tagObjs[0], fr: tagObjs[1] };
// The site's Montreal skyline, in one light grey, drawn along the line above the logo.
const SKY = site.match(/<div class="bg">(<svg[\s\S]*?<\/svg>)<\/div>/)[1]
  .replace(/<svg [^>]*>/, '<svg class="sky" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax meet">')
  .replace(/fill="#[0-9A-Fa-f]{6}"/g, 'fill="#C9CDD4"').replace(/stroke="#[0-9A-Fa-f]{6}"/g, 'stroke="#C9CDD4"');

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'events.json'), 'utf8'));
const manifestFile = path.join(OUT, 'manifest.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pick = (o, lang) => (o && (o[lang] || o.en)) || '';

function fingerprint(e) {
  const own = path.join(ROOT, 'posters', e.id + '-card.svg');
  const f = [TEMPLATE_VERSION, fs.existsSync(own) ? fs.readFileSync(own, 'utf8').length : 0, e.title, e.when, e.where, e.price, e.tag, e.start, e.end, e.recurring, e.category, e.lang];
  return crypto.createHash('sha1').update(JSON.stringify(f)).digest('hex').slice(0, 10);
}

function artSvg(cat) {
  const a = ART[cat] || ART.shows;
  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet"><rect width="400" height="240" fill="${a.bg}"/>` +
    `<path d="${a.p}" fill="${a.pf}"/><circle cx="${a.c1[0]}" cy="${a.c1[1]}" r="${a.c1[2]}" fill="${a.c1[3]}"/>` +
    `<circle cx="${a.c2[0]}" cy="${a.c2[1]}" r="${a.c2[2]}" fill="${a.c2[3]}"/><rect y="${a.b[0]}" width="400" height="${a.b[1]}" fill="${a.b[2]}"/></svg>`;
}

const LOGO = '<svg viewBox="8 26 84 48" class="logo"><path d="M14 30h72v12a8 8 0 0 0 0 16v12H14V58a8 8 0 0 0 0-16z" fill="#C2410C"/><path d="M50 36c-7 0-12 5-12 11 0 8 12 19 12 19s12-11 12-19c0-6-5-11-12-11z" fill="#FFFFFF"/><circle cx="50" cy="47" r="4.5" fill="#C2410C"/></svg>';
const GOOD = { free: 1, best: 1, promo: 1, value: 1 };

// The event's own drawing (posters/<id>-card.svg) when it has one; it fills the panel without cropping.
function cardArt(e) {
  const f = path.join(ROOT, 'posters', e.id + '-card.svg');
  return fs.existsSync(f) ? `<img class="own" src="file://${f}">` : '';
}

function page(e, lang) {
  const a = ART[e.category] || ART.shows;
  const under = a.b[0] + a.b[1] >= 240 ? a.b[2] : a.bg; // colour below the artwork
  const d = new Date(e.start + 'T12:00:00');
  const d2 = new Date(e.end + 'T12:00:00');
  const md = (x) => (lang === 'fr' ? x.getDate() + ' ' + MON.fr[x.getMonth()] : MON.en[x.getMonth()] + ' ' + x.getDate());
  const dateBox = e.recurring ? '' : e.end && e.end !== e.start
    ? `<div class="date range"><b>${md(d)} →</b><span>${md(d2)}</span></div>`
    : `<div class="date"><b>${MON[lang][d.getMonth()]}</b><span>${d.getDate()}</span></div>`;
  const tag = e.tag || (e.min === 0 ? 'free' : null);
  const tagColor = tag === 'soldout' ? '#C62828' : GOOD[tag] ? '#1E7B4F' : '#C2410C';
  const chip = tag ? `<div class="chip" style="background:${tagColor}">${esc(TAGS[lang][tag] || '')}</div>` : '';
  const price = esc(pick(e.price, lang)).replace(/(sold out|complets?|full)/gi, '<span class="sold">$1</span>');
  const font = (f) => 'file://' + path.join(FONTS, f);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Lora;src:url("${font('Lora-Variable.ttf')}");font-weight:400 700}
@font-face{font-family:Inter;src:url("${font('Inter-Medium.otf')}");font-weight:500}
@font-face{font-family:Inter;src:url("${font('Inter-Bold.otf')}");font-weight:700}
@font-face{font-family:Inter;src:url("${font('Inter-ExtraBold.otf')}");font-weight:800}
*{box-sizing:border-box}html,body{margin:0}
.og{width:1200px;height:630px;display:flex;background:#FFFFFF;color:#15171C;font-family:Inter,sans-serif;overflow:hidden}
.art{width:470px;height:630px;flex-shrink:0;position:relative;overflow:hidden;background:linear-gradient(${a.bg} 50%, ${under} 50%)}
.art svg{position:absolute;left:50%;top:50%;width:640px;height:384px;transform:translate(-50%,-38%)}
.art img.own{position:absolute;inset:0;width:470px;height:630px}
.date{position:absolute;left:40px;top:40px;background:#fff;border-radius:18px;min-width:130px;padding:14px 16px;text-align:center}
.date b{display:block;font:800 26px Inter;color:#C2410C;letter-spacing:2px}.date span{font:800 64px Inter;line-height:1}
.date.range b{font-size:22px;letter-spacing:1px}.date.range span{display:block;font-size:40px;margin-top:6px;white-space:nowrap}
.info{flex:1;padding:56px 56px 48px;display:flex;flex-direction:column;min-width:0}
.chip{align-self:flex-start;font:800 22px Inter;color:#fff;border-radius:12px;padding:8px 16px;text-transform:uppercase;letter-spacing:.5px;margin-bottom:22px}
h1{margin:0;font-family:Lora,serif;font-weight:700;font-size:58px;line-height:1.08}
.meta{margin-top:18px;font:500 28px Inter;color:#4A505A;line-height:1.3}
.price{margin-top:14px;font:800 32px Inter;line-height:1.25}.sold{color:#C62828}
.skyline{margin-top:auto;padding-top:16px}.skyline .sky{display:block;width:100%;height:auto;aspect-ratio:1600/260}
.foot{border-top:3px solid #C9CDD4;padding-top:16px;display:flex;align-items:center;gap:14px;font:700 28px Inter}
.foot .logo{width:78px;height:44px}.foot small{font:500 22px Inter;color:#8A8F99;margin-left:auto}
</style></head><body><div class="og">
<div class="art">${cardArt(e) || artSvg(e.category)}${dateBox}</div>
<div class="info">${chip}<h1>${esc(pick(e.title, lang))}</h1>
<div class="meta">${esc(pick(e.when, lang))} · ${esc(e.where)}</div><div class="price">${price}</div>
<div class="skyline">${SKY}</div><div class="foot">${LOGO}Bon Plan MTL<small>bonplanmtl.pages.dev</small></div></div></div>
</body></html>`;
}

// Square picture for WhatsApp, which shows link pictures as a small square thumbnail:
// just the drawing, the date and a small Bon Plan MTL badge (WhatsApp prints the title and price as text).
function square(e, lang) {
  const html = page(e, lang);
  const css = `
.og{width:600px!important;height:600px!important;display:block!important;position:relative}
.info{display:none!important}
.art{width:600px!important;height:600px!important}
.art img.own{width:600px!important;height:600px!important}
.art svg{width:880px!important;height:528px!important;transform:translate(-50%,-50%)!important}
.date{left:26px!important;top:26px!important;transform:scale(.9);transform-origin:0 0}
.badge{position:absolute;left:24px;bottom:24px;background:#fff;border-radius:14px;padding:10px 16px;display:flex;align-items:center;gap:10px;font:700 26px Inter;color:#15171C;box-shadow:0 2px 10px rgba(0,0,0,.2)}
.badge .logo{width:54px;height:30px}`;
  return html.replace('</style>', css + '</style>').replace('<div class="info">', `<div class="badge">${LOGO}Bon Plan MTL</div><div class="info">`);
}
const files = (id) => [id + '.jpg', id + '-fr.jpg', id + '-sq.jpg', id + '-fr-sq.jpg'];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const keepFrom = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  const todo = data.events.filter((e) => !(e.end && e.end < keepFrom)).filter((e) => manifest[e.id] !== fingerprint(e) ||
    files(e.id).some((f) => !fs.existsSync(path.join(OUT, f))));
  const browser = todo.length ? await chromium.launch() : null;
  const tab = browser && await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const e of todo) {
    for (const lang of ['en', 'fr']) {
      const tmp = path.join(OUT, '.tmp.html');
      fs.writeFileSync(tmp, page(e, lang));
      await tab.goto('file://' + tmp);
      await tab.evaluate(async () => {
        await document.fonts.ready;
        // Shrink the title (then the date/price lines) until everything fits on the card.
        const info = document.querySelector('.info'), h = document.querySelector('h1');
        const m = document.querySelector('.meta'), p = document.querySelector('.price');
        let s = 58; while (info.scrollHeight > info.clientHeight && s > 34) { s -= 2; h.style.fontSize = s + 'px'; }
        let t = 28; while (info.scrollHeight > info.clientHeight && t > 20) { t -= 1; m.style.fontSize = t + 'px'; p.style.fontSize = (t + 4) + 'px'; }
      });
      await tab.screenshot({ path: path.join(OUT, e.id + (lang === 'fr' ? '-fr' : '') + '.jpg'), type: 'jpeg', quality: 78 });
      fs.writeFileSync(tmp, square(e, lang));
      await tab.goto('file://' + tmp);
      await tab.evaluate(() => document.fonts.ready);
      await tab.locator('.og').screenshot({ path: path.join(OUT, e.id + (lang === 'fr' ? '-fr' : '') + '-sq.jpg'), type: 'jpeg', quality: 80 });
      fs.unlinkSync(tmp);
    }
    manifest[e.id] = fingerprint(e);
  }
  if (browser) await browser.close();
  // Remove pictures of events that ended more than 60 days ago (their links then show the general picture).
  const cutoff = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  for (const e of data.events) {
    if (e.end && e.end < cutoff && manifest[e.id]) {
      for (const f of files(e.id)) fs.rmSync(path.join(OUT, f), { force: true });
      delete manifest[e.id];
    }
  }
  const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
  fs.writeFileSync(manifestFile, JSON.stringify(sorted, null, 1) + '\n');
  console.log(`Share images: made ${todo.length * 4} picture(s) for ${todo.length} event(s).`);
})().catch((err) => { console.error(err); process.exit(1); });
