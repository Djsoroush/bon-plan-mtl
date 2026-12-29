// The button test: opens the site like a visitor, on a computer and on a phone, and tries every main button.
//
//   npm install --no-save playwright wrangler && npx playwright install chromium
//   node scripts/test_site.js                         # tests the files in this folder
//   node scripts/test_site.js https://…pages.dev      # tests a site that is already online (reads only)
//
// GitHub runs it on every change (.github/workflows/site-test.yml). It stops with an error and names what is broken.
const { spawn } = require('child_process');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..'), PORT = 8791;
let base = process.argv[2] ? process.argv[2].replace(/\/$/, '') : `http://localhost:${PORT}`, server = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const need = (ok, msg) => { if (!ok) throw new Error(msg); };

async function start() {
  if (process.argv[2]) return;
  // Runs the site with its page functions, the same way Cloudflare does.
  server = spawn('npx', ['wrangler', 'pages', 'dev', '.', '--port', String(PORT), '--compatibility-date', '2026-01-01'], { cwd: ROOT, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
  let log = ''; server.stdout.on('data', (d) => { log += d; }); server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(`${base}/events.json`)).ok) return; } catch (e) { /* not ready yet */ }
    await sleep(1000);
  }
  throw new Error(`The local site did not start:\n${log.slice(-1500)}`);
}

(async () => {
  const failed = [];
  let browser, passed = 0;
  try {
    await start();
    const data = await (await fetch(`${base}/events.json`)).json();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
    const coming = data.events.filter((e) => e.end >= today);
    browser = await chromium.launch();

    for (const [name, opts] of [['computer', { viewport: { width: 1280, height: 850 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
      const ctx = await browser.newContext({ ...opts, locale: 'en-CA', timezoneId: 'America/Toronto', geolocation: { latitude: 45.5081, longitude: -73.5669 }, permissions: ['geolocation'] });
      // Only this site is tested: fonts and official sites are not loaded. Phones' own share sheet can't open here, so the site's menu is used.
      await ctx.route((u) => u.origin !== new URL(base).origin, (r) => r.abort());
      await ctx.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
      const page = await ctx.newPage();
      let errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const open = async (p = '/') => { await page.goto(base + p, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('.card', { state: 'attached', timeout: 15000 }).catch(() => { throw new Error(`the events list does not load${errors[0] ? ` (${errors[0]})` : ''}`); }); };
      const press = (sel) => page.locator(sel).first().click({ timeout: 5000 });
      const count = (sel) => page.locator(sel).count();
      const shown = async () => parseInt(await page.locator('#showing').innerText(), 10);
      // A new visitor: nothing saved, no choices made.
      const fresh = async (p = '/') => { await page.goto(base + p, { waitUntil: 'domcontentloaded' }); await page.evaluate(() => localStorage.clear()); await open(p); };
      const test = async (what, fn) => {
        errors = [];
        try { await fn(); need(!errors.length, `error on the page: ${errors[0]}`); passed++; console.log(`  ok  ${what} (${name})`); }
        catch (e) { failed.push(`${what} (${name}): ${e.message.split('\n')[0]}`); console.log(`FAIL  ${what} (${name}): ${e.message.split('\n')[0]}`); }
      };

      await test('The home page shows the events', async () => {
        await fresh(); need(await shown() > 10, 'too few events are shown');
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); need(wide <= 0, `the page is ${wide}px too wide`);
      });
      if (failed.length && name === 'computer') break; // without the home page, every other test would fail too
      await test('Search', async () => {
        await fresh(); const all = await shown();
        await page.fill('#q', 'opera'); const n = await shown(); need(n > 0 && n < all, `"opera" shows ${n} of ${all} events`);
        await page.fill('#q', 'zzzzz'); need(await shown() === 0, 'a word that does not exist still shows events');
      });
      await test('Categories', async () => {
        await fresh();
        for (const c of ['free', 'shows', 'music', 'nights', 'all']) { await press(`[data-fid="chip-${c}"]`); need(await page.locator(`[data-fid="chip-${c}"]`).getAttribute('aria-pressed') === 'true', `"${c}" can't be chosen`); }
      });
      await test('Every filter opens', async () => {
        await fresh();
        const keys = await page.locator('.fb[data-k]').evaluateAll((els) => els.map((x) => x.getAttribute('data-k')).filter((k) => k !== 'near')); need(keys.length >= 5, 'filters are missing');
        for (const k of keys) { await press(`.fb[data-k="${k}"]`); need(await page.locator(`.fb[data-k="${k}"]`).getAttribute('aria-expanded') === 'true', `the "${k}" filter does not open`); await page.keyboard.press('Escape'); }
      });
      await test('Near me', async () => { await fresh(); await press('.fb[data-k="near"]'); await page.waitForSelector('.dist', { timeout: 8000 }); });
      await test('My price', async () => {
        const e = coming.find((x) => x.rates && x.rates.young && !x.festival); if (!e) return;
        await fresh(); await press('[data-you="young"]');
        need((await page.locator(`#ev-${e.id} .mine`).innerText()).includes(e.rates.young.en.split(' (')[0]), `${e.id} does not show its 18–34 price`);
        await open(); need(await page.locator('[data-you="young"]').getAttribute('aria-pressed') === 'true', 'the choice is not remembered');
        await press('[data-you="young"]'); need(await count('.mine') === 0, 'the regular prices do not come back');
      });
      await test('♡, My plan and Share my plan', async () => {
        await fresh(); const hearts = name === 'phone' ? '.card .psave' : '.card .save';
        await page.locator(hearts).nth(0).click(); await page.locator(hearts).nth(1).click();
        await page.fill('#q', 'opera'); await page.mouse.wheel(0, 400); await sleep(300); // a search must not hide saved events
        const mine = name === 'phone' ? '#planFab' : '#planTop'; const box = await page.locator(mine).boundingBox(); need(box && box.height < 60 && box.width < 260, 'the My plan button looks wrong');
        await press(mine); need(await shown() === 2, 'My plan does not show the 2 saved events');
        await press(mine); need(await page.inputValue('#q') === 'opera', 'the search does not come back after My plan'); await press(mine);
        await press('#planbar .calb[aria-haspopup]'); need(await count('.smenu a[href^="/cal/plan"]') === 1, '"Add all to my calendar" does not open'); await page.keyboard.press('Escape');
        await press('[data-act="share-plan"]');
        const link = decodeURIComponent((await page.locator('.smenu a[href*="facebook"]').getAttribute('href')).split('u=')[1]);
        // The friend: another person, with nothing saved.
        await page.evaluate(() => localStorage.clear()); await open(link.replace(new URL(link).origin, ''));
        await page.waitForSelector('.psheet .psrow'); need(await count('.psrow') === 2, 'the friend does not see the 2 events');
        await press('.psrow a'); await page.waitForSelector('.sheet .off'); await press('.sheet .x'); await page.waitForSelector('.psheet');
        await press('.psall'); need((await page.evaluate(() => JSON.parse(localStorage.getItem('bpm-saved')))).length === 2, '"Save all" does not save');
        await press('.sheet .x'); need(await count('.sheet') === 0 && new URL(page.url()).pathname === '/' && !page.url().includes('ids='), 'the shared plan does not close');
      });
      await test('An event opens, shares and closes', async () => {
        await fresh(); await press(name === 'phone' ? '.card .stretch' : '.card h4 a'); await page.waitForSelector('.sheet .off');
        need(/^https:/.test(await page.locator('.sheet .off').getAttribute('href')), 'no official link');
        await press('.sheet .acts .share'); need(await count('.smenu a') >= 5, 'the Share menu does not open'); await page.keyboard.press('Escape');
        await press('.sheet .x'); need(await count('.sheet') === 0, 'the event does not close');
      });
      await test('Add to calendar, on every coming event', async () => {
        await fresh(); const broken = [];
        for (const e of coming.filter((x) => x.recurring !== 'any')) {
          const links = await page.evaluate(async (id) => {
            history.pushState({}, '', `/e/${id}`); dispatchEvent(new PopStateEvent('popstate'));
            const b = document.querySelector('.sheet .calb'); if (b) b.click();
            const a = [...document.querySelectorAll('.smenu a')].map((x) => x.href); document.querySelectorAll('.smenu').forEach((x) => x.remove()); return a;
          }, e.id);
          if (links.length !== 2 || !/dates=\d{8}/.test(links[1])) broken.push(e.id);
        }
        need(!broken.length, `the menu does not open on ${broken.length} events: ${broken.slice(0, 5).join(', ')}`);
      });
      await test('Festivals', async () => {
        for (const f of data.festivals.filter((x) => x.end >= today)) {
          await open(); await press(`#fe-${f.id}`); await page.waitForSelector('.fsheet .fsrow');
          need(await count('.fsrow') === data.events.filter((e) => e.festival === f.id).length, `${f.id} does not list all its shows`); await press('.sheet .x');
        }
      });
      await test('Calendar view', async () => {
        await fresh(); await press('#vt button:nth-child(2)'); await page.waitForSelector('#calv .cv-seg');
        need(await count('#calv img') > 3, 'the month has no posters'); await press('#calv .cv-seg button:nth-child(2)'); need(await count('#calv button') > 5, 'the week does not open');
      });
      await test('Sale reminders', async () => {
        await fresh(); const sales = data.sales.filter((s) => s.remind); need(await count('[data-sale]') === sales.length, 'a reminder button is missing');
        for (const s of sales) {
          await page.locator(`[data-sale="${s.id}"]`).scrollIntoViewIfNeeded(); await sleep(250); // scrolling closes the menu
          await press(`[data-sale="${s.id}"]`); need(await count('.smenu a') === 2, `the reminder for ${s.id} does not open`); const [ics, g] = await page.locator('.smenu a').evaluateAll((a) => a.map((x) => x.href)); await page.keyboard.press('Escape');
          const file = await (await fetch(ics)).text(), day = /dates=(\d{8})/.exec(g)[1]; need(file.includes(`DTSTART;VALUE=DATE:${day}`), `${s.id}: the two calendar links have different dates`);
        }
      });
      await test('French and night mode', async () => {
        await fresh(); await press('[data-lang="fr"]'); need((await page.locator('h1').first().innerText()).startsWith('Gratuit'), 'the page is not in French');
        need(!/undefined|NaN|\[object/.test(await page.locator('body').innerText()), 'a French text is missing');
        const dark = () => page.locator('html').getAttribute('data-theme'); const a = await dark(); await press('#mode'); need(await dark() !== a, 'night mode does not change');
      });
      await ctx.close();
    }

    console.log('Pages and files');
    const bad = [];
    const get = async (p, type) => { const r = await fetch(base + p); if (!r.ok || !(r.headers.get('content-type') || '').includes(type)) bad.push(`${p} (${r.status})`); return r; };
    for (const e of coming) { await get(`/e/${e.id}`, 'html'); if (e.recurring !== 'any') await get(`/cal/${e.id}`, 'calendar'); }
    for (const f of data.festivals) await get(`/f/${f.id}`, 'html');
    await get('/sitemap.xml', 'xml');
    if ((await fetch(`${base}/e/this-does-not-exist`)).status !== 404) bad.push('a wrong address should say "not found"');
    if (bad.length) failed.push(`Pages: ${bad.length} do not open: ${bad.slice(0, 5).join(', ')}`); else passed++;
  } catch (e) {
    failed.push(e.message);
  } finally {
    if (browser) await browser.close();
    if (server) { try { process.kill(-server.pid); } catch (e) { /* already stopped */ } }
  }
  if (failed.length) {
    console.log(`\n${failed.length} broken:`);
    for (const f of failed) console.log(process.env.GITHUB_ACTIONS ? `::error title=Button test::${f}` : ` - ${f}`);
    process.exit(1);
  }
  console.log(`\nAll ${passed} checks passed.`);
})();
