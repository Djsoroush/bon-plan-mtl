// Bon Plan MTL poster maker (no AI): a fixed poster template + a library of symbols + rules that pick a scene
// from each event's title and description. Same event -> same poster; no two events get the same poster.
//
// Run:  node scripts/make_posters.js        (needs Node + Playwright; the "Share images" GitHub Action runs it)
//
// For every event it writes, in posters/:
//   <id>.jpg        portrait poster (event page)          <id>-card.svg  drawing for the list card (never cropped)
//   <id>-story.jpg  1080×1920 Instagram story image        list.json      events that have a poster
//   manifest.json   fingerprints (only new/changed events are redrawn)
//   needs-art.json  events with no hand-drawn scene of their own yet (no matching scene, or their scene is
//                   already used by an earlier event). `node scripts/check_posters.js` prints the same list.
//
// To add a symbol: draw it in S below (SVG, 800×650 drawing area) and use it in a scene in SCENES.

const fs = require('fs'), path = require('path'), crypto = require('crypto');
const REPO = path.join(__dirname, '..'), OUT = path.join(REPO, 'posters'), FONTS = path.join(__dirname, 'fonts');
const TEMPLATE_VERSION = '3';
const C = { ink: '#15171C', cream: '#F2EDE4', yellow: '#F2C14E', orange: '#C2410C', teal: '#2E8B8B', teal2: '#267A7A', green: '#1E7B4F', blue: '#1F6FB2', plum: '#8E2C48', purple: '#2B2140', navy: '#1B1E3A', red: '#B3141A', wine: '#5A1424', glass: '#BFE6EE' };
// ---------- seeded randomness (same event -> same poster) ----------
function rng(seed) { let h = crypto.createHash('md5').update(seed).digest(); let i = 0; return () => { const v = h.readUInt32LE(i % 12) / 4294967296; i += 4; if (i >= 12) { h = crypto.createHash('md5').update(h).digest(); i = 0; } return v; }; }
const star = (x, y, r, f) => `<path d="M${x} ${y - r}l${r * .27} ${r * .73} ${r * .73} ${r * .27}-${r * .73} ${r * .27}-${r * .27} ${r * .73}-${r * .27}-${r * .73}-${r * .73}-${r * .27} ${r * .73}-${r * .27}z" fill="${f}"/>`;
function sky(R, color, n = 9, maxY = 560) { let s = ''; for (let i = 0; i < n; i++) { const x = 30 + R() * 740, y = 30 + R() * maxY; s += R() < .45 ? star(x, y, 8 + R() * 12, color) : `<circle cx="${x}" cy="${y}" r="${2 + R() * 2.5}" fill="${color}"/>`; } return s; }

const S = {
  clock: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.yellow}"/><circle cx="${x}" cy="${y}" r="${r * .88}" fill="${C.cream}"/>` +
    Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r1 = r * .72, r2 = r * (i % 3 ? .76 : .64); return `<path d="M${x + Math.sin(a) * r1} ${y - Math.cos(a) * r1}L${x + Math.sin(a) * r2} ${y - Math.cos(a) * r2}" stroke="${C.purple}" stroke-width="${i % 3 ? 10 : 12}" stroke-linecap="round"/>`; }).join('') +
    `<path d="M${x} ${y}V${y - r * .52}" stroke="${C.purple}" stroke-width="16" stroke-linecap="round"/><path d="M${x} ${y}L${x - r * .07} ${y - r * .66}" stroke="${C.orange}" stroke-width="8" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="15" fill="${C.orange}"/>`,
  stairs: (c1, c2) => [0, 1, 2, 3].map(k => `<rect x="${k * 110}" y="${940 - k * 60}" width="${3000 - k * 110}" height="60" fill="${k % 2 ? c2 : c1}"/><rect x="${k * 110}" y="${940 - k * 60}" width="${3000 - k * 110}" height="6" fill="${C.cream}"/>`).join(''),
  pointeShoe: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M14 -42C-10 -30 -24 -10 -34 4S-40 30 -56 40" fill="none" stroke="${C.yellow}" stroke-width="7" stroke-linecap="round"/><path d="M0 -8Q8 2 40 2L196 2Q220 0 228 -14L232 -42Q224 -62 194 -66Q140 -72 100 -56Q70 -42 46 -46Q20 -50 8 -68Q-6 -40 0 -8Z" fill="${C.glass}" fill-opacity=".8" stroke="${C.cream}" stroke-width="6" stroke-linejoin="round"/><path d="M150 -60Q190 -62 214 -46" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>${star(246, -86, 16, '#fff')}</g>`,
  pumpkin: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="62" ry="42" fill="${C.orange}"/><ellipse cx="-26" cy="2" rx="34" ry="40" fill="#D4561F"/><ellipse cx="26" cy="2" rx="34" ry="40" fill="#D4561F"/><ellipse cy="2" rx="22" ry="41" fill="${C.orange}"/><path d="M0 -38q4 -22 20 -26" fill="none" stroke="${C.green}" stroke-width="8" stroke-linecap="round"/></g>`,
  nutcracker: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-46" y="-330" width="92" height="96" rx="8" fill="${C.ink}"/><rect x="-50" y="-246" width="100" height="16" fill="${C.yellow}"/><path d="M0 -330l12 -26h-24z" fill="${C.yellow}"/>
    <rect x="-40" y="-230" width="80" height="80" rx="10" fill="#F0C9A8"/><circle cx="-16" cy="-202" r="6" fill="${C.ink}"/><circle cx="16" cy="-202" r="6" fill="${C.ink}"/><circle cx="-28" cy="-184" r="7" fill="#E79A8A"/><circle cx="28" cy="-184" r="7" fill="#E79A8A"/>
    <path d="M-30 -178q15 -12 30 0q15 -12 30 0q-8 10 -30 6q-22 4 -30 -6z" fill="${C.cream}"/><rect x="-26" y="-164" width="52" height="18" rx="4" fill="${C.cream}"/>
    <rect x="-56" y="-150" width="112" height="140" rx="14" fill="${C.red}"/><rect x="-6" y="-150" width="12" height="140" fill="${C.yellow}"/>
    <circle cx="-22" cy="-120" r="6" fill="${C.yellow}"/><circle cx="22" cy="-120" r="6" fill="${C.yellow}"/><circle cx="-22" cy="-80" r="6" fill="${C.yellow}"/><circle cx="22" cy="-80" r="6" fill="${C.yellow}"/>
    <rect x="-76" y="-146" width="22" height="100" rx="10" fill="${C.red}"/><rect x="54" y="-146" width="22" height="100" rx="10" fill="${C.red}"/><circle cx="-65" cy="-40" r="12" fill="#F0C9A8"/><circle cx="65" cy="-40" r="12" fill="#F0C9A8"/>
    <rect x="-58" y="-30" width="116" height="16" fill="${C.ink}"/><rect x="-46" y="-14" width="38" height="96" fill="${C.cream}"/><rect x="8" y="-14" width="38" height="96" fill="${C.cream}"/>
    <rect x="-52" y="70" width="48" height="22" rx="6" fill="${C.ink}"/><rect x="4" y="70" width="48" height="22" rx="6" fill="${C.ink}"/></g>`,
  tree: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="-10" width="28" height="40" fill="#6B3E26"/><path d="M0 -300L90 -150H50L120 -10H-120L-50 -150H-90Z" fill="${C.green}"/><circle cx="-40" cy="-60" r="9" fill="${C.yellow}"/><circle cx="50" cy="-90" r="9" fill="${C.orange}"/><circle cx="-10" cy="-180" r="8" fill="${C.cream}"/><circle cx="20" cy="-40" r="8" fill="${C.cream}"/>${star(0, -310, 30, C.yellow)}</g>`,
  snow: (R, n, color = C.cream) => Array.from({ length: n }, () => { const x = 20 + R() * 760, y = 20 + R() * 600, r = 6 + R() * 10; return `<g stroke="${color}" stroke-width="3" stroke-linecap="round" opacity=".85"><path d="M${x - r} ${y}h${2 * r}M${x - r * .5} ${y - r * .87}l${r} ${r * 1.73}M${x - r * .5} ${y + r * .87}l${r} ${-r * 1.73}"/></g>`; }).join(''),
  curtains: (col) => `<path d="M0 0H800V60H0Z" fill="${col}"/><path d="M0 0H210Q190 200 120 300Q60 400 120 640H0Z" fill="${col}"/><path d="M800 0H590Q610 200 680 300Q740 400 680 640H800Z" fill="${col}"/><path d="M40 0Q40 300 70 640M120 0Q100 220 90 640M760 0Q760 300 730 640M680 0Q700 220 710 640" stroke="#000" stroke-opacity=".18" stroke-width="10" fill="none"/><path d="M0 60Q400 130 800 60" stroke="${C.yellow}" stroke-width="10" fill="none"/>`,
  jesterHat: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-130 0Q-150 -120 -230 -150Q-120 -170 -60 -80Q-10 -230 40 -250Q50 -150 60 -80Q130 -170 230 -140Q150 -110 130 0Z" fill="${C.red}"/><path d="M-60 -80Q-10 -230 40 -250Q50 -150 60 -80Z" fill="${C.yellow}"/><rect x="-140" y="-10" width="280" height="40" rx="12" fill="${C.yellow}"/><circle cx="-230" cy="-150" r="20" fill="${C.yellow}"/><circle cx="40" cy="-252" r="20" fill="${C.cream}"/><circle cx="230" cy="-140" r="20" fill="${C.yellow}"/></g>`,
  crown: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-80 0L-90 -80L-45 -40L0 -100L45 -40L90 -80L80 0Z" fill="${C.yellow}"/><circle cx="0" cy="-30" r="12" fill="${C.red}"/><circle cx="-45" cy="-22" r="8" fill="${C.teal}"/><circle cx="45" cy="-22" r="8" fill="${C.teal}"/></g>`,
  dagger: (x, y, s = 1, rot = -30) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 -170L14 -20H-14Z" fill="${C.cream}"/><rect x="-40" y="-22" width="80" height="14" rx="6" fill="${C.yellow}"/><rect x="-9" y="-8" width="18" height="60" rx="6" fill="#6B3E26"/></g>`,
  arch: (x, y, w, h, cols) => { let s = `<path d="M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z" fill="${C.cream}"/>`; const ix = x + 16, iw = w - 32; s += `<clipPath id="ac"><path d="M${ix} ${y + h - 16}V${y + w / 2}A${iw / 2} ${iw / 2} 0 0 1 ${ix + iw} ${y + w / 2}V${y + h - 16}Z"/></clipPath><g clip-path="url(#ac)">`; let k = 0; for (let yy = y; yy < y + h; yy += 70) for (let xx = ix; xx < ix + iw; xx += iw / 3) s += `<rect x="${xx}" y="${yy}" width="${iw / 3}" height="70" fill="${cols[(k++) % cols.length]}" stroke="${C.ink}" stroke-width="6"/>`; return s + '</g>'; },
  candles: (x, y, n, s = 1) => Array.from({ length: n }, (_, i) => { const cx = x + (i - (n - 1) / 2) * 70 * s, h = (110 + (i % 2) * 50) * s; return `<rect x="${cx - 16 * s}" y="${y - h}" width="${32 * s}" height="${h}" rx="4" fill="${C.cream}"/><path d="M${cx} ${y - h - 50 * s}q${18 * s} ${26 * s} 0 ${42 * s}q${-18 * s} ${-16 * s} 0 ${-42 * s}z" fill="${C.yellow}"/><circle cx="${cx}" cy="${y - h - 22 * s}" r="${30 * s}" fill="${C.yellow}" opacity=".18"/>`; }).join(''),
  trumpet: (x, y, s = 1, rot = -20) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-200" y="-10" width="250" height="20" rx="8" fill="${C.yellow}"/><path d="M40 -12L160 -70V70L40 12Z" fill="${C.yellow}"/><ellipse cx="160" cy="0" rx="16" ry="70" fill="#D9A43A"/><rect x="-60" y="-50" width="14" height="40" rx="5" fill="${C.yellow}"/><rect x="-30" y="-50" width="14" height="40" rx="5" fill="${C.yellow}"/><rect x="0" y="-50" width="14" height="40" rx="5" fill="${C.yellow}"/><rect x="-220" y="-16" width="24" height="32" rx="8" fill="#D9A43A"/></g>`,
  guitar: (x, y, s = 1, rot = 25) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-16" y="-470" width="32" height="360" fill="#8A5A3B"/>${[-430,-390,-350,-310,-270,-230,-190,-150].map(k=>`<rect x="-16" y="${k}" width="32" height="3" fill="${C.cream}" opacity=".6"/>`).join('')}<path d="M-28 -540H28L22 -462H-22Z" fill="${C.ink}" stroke="${C.cream}" stroke-width="4"/><circle cx="0" cy="-110" r="74" fill="${C.orange}"/><circle cx="0" cy="10" r="100" fill="${C.orange}"/><rect x="-60" y="-60" width="120" height="60" fill="${C.orange}"/><rect x="-46" y="-40" width="92" height="18" rx="4" fill="${C.ink}"/><rect x="-46" y="0" width="92" height="18" rx="4" fill="${C.ink}"/><rect x="-36" y="50" width="72" height="14" rx="4" fill="${C.cream}"/><circle cx="62" cy="62" r="10" fill="${C.cream}"/><circle cx="78" cy="30" r="9" fill="${C.cream}"/><path d="M-8 -520V57M0 -520V57M8 -520V57" stroke="${C.cream}" stroke-width="1.6"/></g>`,
  amp: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-120" y="-200" width="240" height="200" rx="14" fill="${C.ink}" stroke="${C.cream}" stroke-width="6"/><circle cx="0" cy="-90" r="70" fill="#2A2D35"/><circle cx="0" cy="-90" r="24" fill="#3A3E48"/><rect x="-100" y="-190" width="200" height="22" fill="${C.cream}" opacity=".15"/></g>`,
  bolt: (x, y, s = 1, f = C.yellow) => `<path transform="translate(${x} ${y}) scale(${s})" d="M20 -100L-40 10H0L-20 100L50 -20H10Z" fill="${f}"/>`,
  moon: (x, y, r, bg) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.cream}"/><circle cx="${x + r * .45}" cy="${y - r * .25}" r="${r * .85}" fill="${bg}"/>`,
  firework: (x, y, r, col) => Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7; return `<path d="M${x + Math.cos(a) * r * .3} ${y + Math.sin(a) * r * .3}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}" stroke="${col}" stroke-width="7" stroke-linecap="round"/><circle cx="${x + Math.cos(a) * (r + 16)}" cy="${y + Math.sin(a) * (r + 16)}" r="5" fill="${col}"/>`; }).join(''),
  sax: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 -330L10 -330L20 -60Q24 40 -40 60Q-110 70 -120 0L-110 -20Q-60 30 -20 -20Z" fill="${C.yellow}"/><path d="M-130 -30Q-150 -10 -125 10L-95 -15Z" fill="#D9A43A"/><path d="M-10 -330L-40 -380" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/>${[-280, -230, -180, -130, -80].map(k => `<circle cx="16" cy="${k}" r="11" fill="#D9A43A" stroke="${C.ink}" stroke-width="3"/>`).join('')}</g>`,
  neon: (x, y, text, col) => `<g><rect x="${x - 150}" y="${y - 70}" width="300" height="140" rx="28" fill="none" stroke="${col}" stroke-width="10"/><rect x="${x - 150}" y="${y - 70}" width="300" height="140" rx="28" fill="none" stroke="${col}" stroke-width="30" opacity=".2"/><text x="${x}" y="${y + 26}" text-anchor="middle" font-family="Lora" font-style="italic" font-weight="700" font-size="76" fill="${col}">${text}</text></g>`,
  bubble: (x, y, w, h, col, tail = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${col}"/><path d="M${x + w * (tail > 0 ? .25 : .7)} ${y + h - 4}l${-20 * tail} 40l${46 * tail} -40z" fill="${col}"/>`,
  note: (x, y, s = 1, f = C.cream) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><ellipse cx="0" cy="0" rx="22" ry="16" transform="rotate(-20)"/><rect x="16" y="-110" width="8" height="110"/><path d="M24 -110q40 20 30 60q-6 -30 -30 -34z"/></g>`,
  heads: (R, n, y, cols) => Array.from({ length: n }, (_, i) => { const x = 40 + i * (720 / (n - 1)) + (R() - .5) * 20, r = 34 + R() * 10; const c = cols[i % cols.length]; return `<circle cx="${x}" cy="${y - r * 1.2}" r="${r}" fill="${c}"/><rect x="${x - r * 1.3}" y="${y - r * .2}" width="${r * 2.6}" height="${200}" rx="${r}" fill="${c}"/><ellipse cx="${x}" cy="${y - r * 1.1}" rx="${r * .32}" ry="${r * .4}" fill="${C.ink}"/>`; }).join(''),
  skyline: () => fs.readFileSync(REPO + '/index.html', 'utf8').match(/<div class="bg">(<svg.*?<\/svg>)<\/div>/s)[1].replace('<svg ', '<svg x="-500" y="420" width="1800" height="260" '),
  lights: (R, n) => Array.from({ length: n }, () => { const x = 60 + R() * 680, y = 120 + R() * 420, r = 40 + R() * 90, c = [C.yellow, C.teal, C.plum, C.blue, C.orange][Math.floor(R() * 5)]; return `<circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="${c}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="${c}"/>`; }).join(''),
};

// ---------- more symbols ----------
const g = (x, y, s, rot, inner) => `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''} scale(${s})">${inner}</g>`;
Object.assign(S, {
  organ: (x, y, w, h, col = C.yellow) => { const n = 11, pw = w / n; let s = `<rect x="${x - 20}" y="${y}" width="${w + 40}" height="60" rx="6" fill="#6B3E26"/>`; for (let i = 0; i < n; i++) { const t = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2), ph = h * (1 - .55 * t), px = x + i * pw; s += `<rect x="${px + 4}" y="${y - ph}" width="${pw - 8}" height="${ph}" rx="${(pw - 8) / 2}" fill="${col}"/><rect x="${px + 4}" y="${y - ph}" width="${(pw - 8) / 3}" height="${ph}" rx="4" fill="#fff" opacity=".25"/><path d="M${px + 10} ${y - 40}h${pw - 20}l-${(pw - 20) / 2} 14z" fill="${C.ink}" opacity=".7"/>`; } return s; },
  chalet: (x, y, s = 1, roof = C.red, wall = '#8A5A3B') => g(x, y, s, 0, `<rect x="-90" y="-120" width="180" height="120" fill="${wall}"/><path d="M-115 -115L0 -200L115 -115Z" fill="${roof}"/><path d="M-115 -115L0 -200L115 -115L100 -108L0 -182L-100 -108Z" fill="${C.cream}"/><rect x="-60" y="-90" width="120" height="50" rx="4" fill="${C.yellow}"/><rect x="-60" y="-90" width="120" height="10" fill="#6B3E26"/><rect x="-100" y="-40" width="200" height="14" fill="#6B3E26"/>`),
  stringLights: (x0, x1, y, sag, cols) => { let s = `<path d="M${x0} ${y}Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}" fill="none" stroke="${C.ink}" stroke-width="3"/>`; const n = 12; for (let i = 1; i < n; i++) { const t = i / n, xx = x0 + (x1 - x0) * t, yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y; const c = cols[i % cols.length]; s += `<circle cx="${xx}" cy="${yy + 12}" r="22" fill="${c}" opacity=".22"/><ellipse cx="${xx}" cy="${yy + 12}" rx="8" ry="11" fill="${c}"/>`; } return s; },
  gift: (x, y, w, col, rib = C.yellow) => `<rect x="${x - w / 2}" y="${y - w}" width="${w}" height="${w}" rx="6" fill="${col}"/><rect x="${x - w / 2 - 6}" y="${y - w}" width="${w + 12}" height="${w * .22}" rx="4" fill="${col}"/><rect x="${x - w * .08}" y="${y - w}" width="${w * .16}" height="${w}" fill="${rib}"/><path d="M${x} ${y - w}c-${w * .3} -${w * .35} -${w * .45} 0 0 0c${w * .45} 0 ${w * .3} -${w * .35} 0 0z" fill="none" stroke="${rib}" stroke-width="${w * .08}"/>`,
  carousel: (x, y, s = 1) => g(x, y, s, 0, `<path d="M-170 -260L0 -360L170 -260Z" fill="${C.red}"/>${[-170, -113, -56, 0, 56, 113].map((k, i) => i % 2 ? `<path d="M${k} -260L0 -360L${k + 57} -260Z" fill="${C.cream}"/>` : '').join('')}<rect x="-175" y="-262" width="350" height="26" fill="${C.yellow}"/>${[-130, -45, 45, 130].map((k) => `<rect x="${k - 4}" y="-236" width="8" height="210" fill="${C.yellow}"/><rect x="${k - 30}" y="${-150 + (k % 3) * 10}" width="60" height="34" rx="16" fill="${C.cream}"/><rect x="${k + 14}" y="${-170 + (k % 3) * 10}" width="16" height="30" rx="6" fill="${C.cream}"/>`).join('')}<rect x="-190" y="-30" width="380" height="30" rx="8" fill="${C.red}"/>${star(0, -380, 26, C.yellow)}`),
  violin: (x, y, s = 1, rot = 20, col = '#B5652A') => g(x, y, s, rot, `<ellipse cx="0" cy="40" rx="70" ry="80" fill="${col}"/><ellipse cx="0" cy="-70" rx="58" ry="62" fill="${col}"/><rect x="-36" y="-30" width="72" height="50" fill="${col}"/><path d="M-30 -20q-14 0 -14 14M30 -20q14 0 14 14" stroke="${C.ink}" stroke-width="6" fill="none"/><rect x="-10" y="-330" width="20" height="290" rx="6" fill="${C.ink}"/><circle cx="0" cy="-342" r="18" fill="#7A3E17"/><rect x="-30" y="60" width="60" height="10" rx="3" fill="${C.ink}"/><path d="M-4 -330V70M4 -330V70" stroke="${C.cream}" stroke-width="1.5"/><path d="M-26 0c-6 12 6 26 0 40M26 0c6 12 -6 26 0 40" stroke="${C.ink}" stroke-width="5" fill="none"/>`),
  bow: (x, y, s = 1, rot = -30) => g(x, y, s, rot, `<rect x="-260" y="-4" width="520" height="8" rx="4" fill="#6B3E26"/><path d="M-250 8H250" stroke="${C.cream}" stroke-width="3"/>`),
  piano: (x, y, w, h, n = 14) => { const kw = w / n; let s = `<rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="10" fill="${C.ink}"/>`; for (let i = 0; i < n; i++) s += `<rect x="${x + i * kw + 2}" y="${y}" width="${kw - 4}" height="${h}" rx="4" fill="${C.cream}"/>`; for (let i = 0; i < n - 1; i++) if (![2, 6, 9, 13].includes(i % 7 === 6 ? 13 : i % 7 === 2 ? 2 : -1) && i % 7 !== 2 && i % 7 !== 6) s += `<rect x="${x + (i + 1) * kw - kw * .3}" y="${y}" width="${kw * .6}" height="${h * .6}" rx="3" fill="${C.ink}"/>`; return s; },
  mic: (x, y, s = 1, col = '#C9CDD4') => g(x, y, s, 0, `<rect x="-6" y="-60" width="12" height="260" fill="${C.ink}"/><ellipse cx="0" cy="200" rx="70" ry="14" fill="${C.ink}"/><rect x="-46" y="-170" width="92" height="130" rx="46" fill="${col}"/>${[-150, -130, -110, -90, -70].map((k) => `<path d="M-40 ${k}H40" stroke="${C.ink}" stroke-width="4" opacity=".5"/>`).join('')}<rect x="-54" y="-104" width="108" height="16" rx="6" fill="${C.ink}"/>`),
  screen: (x, y, w, h, inner = '') => `<rect x="${x - 14}" y="${y - 14}" width="${w + 28}" height="${h + 28}" rx="8" fill="${C.ink}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#DDE6EA"/><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`,
  mountains: (y, cols, x0 = -400, x1 = 1200) => { let s = ''; const peaks = [[x0, 220], [x0 + 260, 300], [x0 + 520, 190], [x0 + 780, 330], [x0 + 1040, 240], [x0 + 1300, 310], [x1, 230]]; peaks.forEach(([px, ph], i) => { const c = cols[i % cols.length]; s += `<path d="M${px - 260} ${y}L${px} ${y - ph}L${px + 260} ${y}Z" fill="${c}"/><path d="M${px - 60} ${y - ph + 70}L${px} ${y - ph}L${px + 60} ${y - ph + 70}L${px + 25} ${y - ph + 55}L${px} ${y - ph + 75}L${px - 25} ${y - ph + 55}Z" fill="${C.cream}"/>`; }); return s; },
  rose: (x, y, s = 1, col = C.red, rot = 0) => g(x, y, s, rot, `<path d="M0 0V180" stroke="${C.green}" stroke-width="10"/><path d="M0 90q50 -30 70 10q-50 20 -70 -10zM0 130q-50 -30 -70 10q50 20 70 -10z" fill="${C.green}"/><circle r="48" fill="${col}"/><path d="M-30 -10q30 -40 60 0q-30 30 -60 0z" fill="#000" opacity=".15"/><path d="M-18 -26q18 -16 36 0" stroke="#000" stroke-opacity=".2" stroke-width="6" fill="none"/><path d="M-40 10q40 40 80 0" stroke="#000" stroke-opacity=".15" stroke-width="6" fill="none"/>`),
  plane: (x, y, s = 1, rot = -12, col = C.cream) => g(x, y, s, rot, `<rect x="-160" y="-22" width="320" height="44" rx="22" fill="${col}"/><path d="M-30 -10L-90 -120H-50L50 -10Z" fill="${col}"/><path d="M-30 10L-90 120H-50L50 10Z" fill="${col}" opacity=".8"/><path d="M-150 -14L-185 -80H-160L-110 -14Z" fill="${C.red}"/>${[-90, -60, -30, 0, 30, 60, 90].map((k) => `<circle cx="${k}" cy="-4" r="6" fill="${C.blue}"/>`).join('')}<path d="M160 0q-10 -22 -40 -22v44q30 0 40 -22z" fill="${C.blue}"/>`),
  houses: (R, y, cols, x0 = -100, x1 = 900) => { let s = '', x = x0; while (x < x1) { const w = 90 + R() * 40, h = 90 + R() * 70, c = cols[Math.floor(R() * cols.length)]; s += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><path d="M${x - 8} ${y - h}L${x + w / 2} ${y - h - 50}L${x + w + 8} ${y - h}Z" fill="${C.ink}"/><rect x="${x + w * .2}" y="${y - h * .7}" width="${w * .22}" height="${w * .22}" fill="${C.cream}"/><rect x="${x + w * .58}" y="${y - h * .7}" width="${w * .22}" height="${w * .22}" fill="${C.cream}"/><rect x="${x + w * .38}" y="${y - h * .35}" width="${w * .24}" height="${h * .35}" fill="${C.ink}"/>`; x += w + 14; } return s; },
  waves: (y, col, col2) => `<path d="M-1000 ${y}${Array.from({ length: 40 }, (_, i) => `q25 -22 50 0t50 0`).join('')}V${y + 400}H-1000Z" fill="${col}"/><path d="M-1000 ${y + 30}${Array.from({ length: 40 }, () => `q25 -18 50 0t50 0`).join('')}V${y + 400}H-1000Z" fill="${col2}"/>`,
  brickRoad: (y) => { let s = `<path d="M330 ${y - 330}C300 ${y - 250} 520 ${y - 180} 420 ${y - 90}C340 ${y - 20} 120 ${y} 60 ${y + 20}H560C620 ${y} 560 ${y - 60} 500 ${y - 100}C440 ${y - 150} 360 ${y - 240} 370 ${y - 330}Z" fill="${C.yellow}"/>`; for (let i = 0; i < 9; i++) s += `<path d="M${120 + i * 50} ${y + 20 - i * 2}L${150 + i * 40} ${y - 30 - i * 30}" stroke="#D9A43A" stroke-width="4"/>`; return s; },
  emeraldCity: (x, y, s = 1) => g(x, y, s, 0, [[-120, 150], [-70, 230], [-20, 300], [30, 260], [80, 200], [125, 140]].map(([px, h]) => `<rect x="${px - 22}" y="${-h}" width="44" height="${h}" fill="${C.green}"/><path d="M${px - 26} ${-h}L${px} ${-h - 70}L${px + 26} ${-h}Z" fill="#2FA36B"/><rect x="${px - 6}" y="${-h + 30}" width="12" height="20" fill="${C.yellow}" opacity=".8"/>`).join('')),
  tornado: (x, y, s = 1) => g(x, y, s, 0, Array.from({ length: 7 }, (_, i) => `<ellipse cx="${i * 8}" cy="${-i * 40}" rx="${20 + i * 18}" ry="${8 + i * 3}" fill="none" stroke="${C.cream}" stroke-width="8" opacity="${.5 + i * .07}"/>`).join('')),
  rooftops: (R, y, col, x0 = -400, x1 = 1200) => { let s = '', x = x0; while (x < x1) { const w = 80 + R() * 90, h = 60 + R() * 140; s += `<rect x="${x}" y="${y - h}" width="${w}" height="${h + 300}" fill="${col}"/><path d="M${x - 10} ${y - h}L${x + w / 2} ${y - h - 40 - R() * 50}L${x + w + 10} ${y - h}Z" fill="${col}"/>${R() < .5 ? `<rect x="${x + w * .7}" y="${y - h - 60}" width="16" height="50" fill="${col}"/>` : ''}${R() < .6 ? `<rect x="${x + w * .3}" y="${y - h + 30}" width="16" height="22" fill="${C.yellow}" opacity=".85"/>` : ''}`; x += w - 4; } return s; },
  spot: (x, y, w, h, col = C.cream) => `<path d="M${x - 20} ${y}L${x + 20} ${y}L${x + w / 2} ${y + h}L${x - w / 2} ${y + h}Z" fill="${col}" opacity=".16"/>`,
  teapot: (x, y, s = 1, col = C.teal) => g(x, y, s, 0, `<ellipse cx="0" cy="-80" rx="120" ry="90" fill="${col}"/><rect x="-80" y="-20" width="160" height="22" rx="8" fill="${col}"/><path d="M110 -100q70 -40 70 -100" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M-110 -120q-70 0 -60 60q10 40 50 30" stroke="${col}" stroke-width="18" fill="none"/><ellipse cx="0" cy="-168" rx="60" ry="16" fill="${C.cream}"/><circle cx="0" cy="-190" r="14" fill="${C.cream}"/><path d="M-60 -80h120" stroke="${C.cream}" stroke-width="8" opacity=".6"/>`),
  teacup: (x, y, s = 1, col = C.cream, rot = 0) => g(x, y, s, rot, `<ellipse cx="0" cy="10" rx="90" ry="16" fill="${col}" opacity=".9"/><path d="M-60 -70h120q-6 70 -60 76q-54 -6 -60 -76z" fill="${col}"/><path d="M60 -50q40 0 30 30q-8 20 -36 14" stroke="${col}" stroke-width="12" fill="none"/><rect x="-60" y="-70" width="120" height="10" fill="${C.plum}"/>`),
  drum: (x, y, s = 1) => g(x, y, s, 0, `<rect x="-120" y="-130" width="240" height="140" fill="${C.red}"/><ellipse cx="0" cy="-130" rx="120" ry="34" fill="${C.cream}"/><ellipse cx="0" cy="10" rx="120" ry="34" fill="${C.red}"/>${[-90, -45, 0, 45, 90].map((k, i) => `<path d="M${k} -112L${k + (i % 2 ? -40 : 40)} 20" stroke="${C.yellow}" stroke-width="7"/>`).join('')}<rect x="-122" y="-120" width="244" height="14" fill="${C.yellow}"/><rect x="-122" y="-8" width="244" height="14" fill="${C.yellow}"/><g transform="rotate(-30)"><rect x="-10" y="-330" width="12" height="170" rx="6" fill="#8A5A3B"/><circle cx="-4" cy="-334" r="14" fill="${C.cream}"/></g><g transform="rotate(30)"><rect x="-2" y="-330" width="12" height="170" rx="6" fill="#8A5A3B"/><circle cx="4" cy="-334" r="14" fill="${C.cream}"/></g>`),
  planet: (x, y, r, col = C.yellow) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><circle cx="${x - r * .35}" cy="${y - r * .2}" r="${r * .14}" fill="#000" opacity=".12"/><circle cx="${x + r * .3}" cy="${y + r * .35}" r="${r * .1}" fill="#000" opacity=".12"/><circle cx="${x + r * .4}" cy="${y - r * .4}" r="${r * .07}" fill="#000" opacity=".12"/>`,
  book: (x, y, s = 1) => g(x, y, s, 0, `<path d="M0 -10Q-90 -50 -200 -30V110Q-90 90 0 130Z" fill="${C.cream}"/><path d="M0 -10Q90 -50 200 -30V110Q90 90 0 130Z" fill="#E4DCCB"/><path d="M0 -10V130" stroke="#8A5A3B" stroke-width="5"/>${[0, 25, 50, 75].map((k) => `<path d="M-170 ${k - 4}Q-90 ${k - 20} -30 ${k + 6}M30 ${k + 6}Q90 ${k - 20} 170 ${k - 4}" stroke="#8A8F99" stroke-width="5" fill="none"/>`).join('')}`),
  lantern: (x, y, s = 1) => g(x, y, s, 0, `<circle cx="0" cy="-60" r="110" fill="${C.yellow}" opacity=".15"/><path d="M-30 -170q30 -40 60 0" stroke="${C.ink}" stroke-width="8" fill="none"/><path d="M-50 -150H50L40 -130H-40Z" fill="${C.ink}"/><rect x="-40" y="-130" width="80" height="120" rx="8" fill="${C.yellow}"/><path d="M0 -105q16 22 0 44q-16 -22 0 -44z" fill="${C.orange}"/><rect x="-40" y="-130" width="80" height="120" rx="8" fill="none" stroke="${C.ink}" stroke-width="8"/><path d="M-50 -10H50L40 6H-40Z" fill="${C.ink}"/>`),
  pines: (R, y, col, n = 9, x0 = -200, x1 = 1000) => Array.from({ length: n }, (_, i) => { const x = x0 + (x1 - x0) * (i + R() * .6) / n, h = 140 + R() * 160; return `<path d="M${x} ${y - h}L${x + h * .32} ${y}H${x - h * .32}Z" fill="${col}"/>`; }).join(''),
  ink: (R, n, col = C.ink) => Array.from({ length: n }, () => { const x = 60 + R() * 680, y = 60 + R() * 520, r = 20 + R() * 70; return `<path d="M${x - r} ${y}C${x - r} ${y - r} ${x + r * .4} ${y - r * 1.2} ${x + r} ${y - r * .3}S${x + r * .6} ${y + r} ${x} ${y + r * .8}S${x - r * 1.1} ${y + r * .4} ${x - r} ${y}Z" fill="${col}" opacity="${.75 + R() * .25}"/>`; }).join(''),
  dancer: (x, y, s = 1, col = C.ink, flip = 1) => g(x, y, s, 0, `<g transform="scale(${flip} 1)"><circle cx="10" cy="-250" r="26" fill="${col}"/><path d="M8 -220C-10 -160 0 -110 -10 -60" stroke="${col}" stroke-width="30" stroke-linecap="round" fill="none"/><path d="M0 -200C60 -230 110 -260 150 -300M0 -200C-60 -190 -110 -210 -150 -250" stroke="${col}" stroke-width="16" stroke-linecap="round" fill="none"/><path d="M-10 -60L-40 60M-10 -60C40 -40 90 -60 140 -40" stroke="${col}" stroke-width="20" stroke-linecap="round" fill="none"/></g>`),
  chandelier: (x, y, s = 1) => g(x, y, s, 0, `<path d="M0 -200V-60" stroke="${C.yellow}" stroke-width="6"/><path d="M-180 0Q0 80 180 0" stroke="${C.yellow}" stroke-width="10" fill="none"/><path d="M-110 -30Q0 30 110 -30" stroke="${C.yellow}" stroke-width="8" fill="none"/><circle cx="0" cy="-60" r="18" fill="${C.yellow}"/>${[-180, -110, -40, 40, 110, 180].map((k, i) => `<rect x="${k - 8}" y="${(i % 5 ? 0 : -6) - 60}" width="16" height="50" rx="4" fill="${C.cream}"/><path d="M${k} ${-80}q10 14 0 26q-10 -12 0 -26z" fill="${C.yellow}"/><path d="M${k} ${(Math.abs(k) > 100 ? 10 : 30)}l10 24l-10 24l-10 -24z" fill="#DDE6EA"/>`).join('')}`),
  card: (x, y, s = 1, rot = 0, suit = 'heart') => g(x, y, s, rot, `<rect x="-70" y="-100" width="140" height="200" rx="14" fill="#fff" stroke="${C.ink}" stroke-width="4"/>${suit === 'heart' ? `<path d="M0 30C-70 -20 -40 -70 0 -40C40 -70 70 -20 0 30Z" fill="${C.red}"/>` : `<path d="M0 -50C-70 0 -40 50 0 20C40 50 70 0 0 -50ZM-12 20L-20 50H20L12 20Z" fill="${C.ink}"/>`}<text x="-52" y="-66" font-family="Georgia,serif" font-weight="700" font-size="30" fill="${suit === 'heart' ? C.red : C.ink}">${suit === 'heart' ? 'Q' : 'K'}</text>`),
  watch: (x, y, r) => `<path d="M${x} ${y - r - 30}a24 24 0 1 1 0.1 0" fill="none" stroke="${C.yellow}" stroke-width="12"/><path d="M${x} ${y - r - 6}c-120 -40 -200 30 -260 -20" stroke="${C.yellow}" stroke-width="6" fill="none" stroke-dasharray="14 8"/>` + S.clock(x, y, r),
  qmark: (x, y, size, col, rot = 0) => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${size}" fill="${col}">?</text>`,
  beer: (x, y, s = 1) => g(x, y, s, 0, `<path d="M-50 -150H50L40 0H-40Z" fill="${C.yellow}"/><path d="M-56 -170q20 -30 56 -10q36 -20 56 10v20H-56Z" fill="${C.cream}"/><path d="M50 -120q40 0 36 40q-4 34 -40 30" stroke="${C.cream}" stroke-width="12" fill="none"/>`),
  cocktail: (x, y, s = 1, col = '#FF7AA8') => g(x, y, s, 0, `<path d="M-80 -160H80L0 -60Z" fill="${col}"/><path d="M-80 -160H80" stroke="${C.cream}" stroke-width="6"/><path d="M0 -60V20M-40 20H40" stroke="${C.cream}" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="-170" r="16" fill="${C.green}"/><path d="M20 -190L70 -120" stroke="${C.cream}" stroke-width="4"/>`),
  mug: (x, y, s = 1, col = C.red) => g(x, y, s, 0, `<path d="M-14 -150q-14 -26 0 -44M14 -150q14 -26 0 -44" stroke="${C.cream}" stroke-width="7" fill="none" opacity=".7" stroke-linecap="round"/><rect x="-60" y="-130" width="120" height="130" rx="18" fill="${col}"/><path d="M60 -100q46 0 46 36t-46 36" stroke="${col}" stroke-width="16" fill="none"/><path d="M-60 -100h120" stroke="${C.cream}" stroke-width="10"/>`),
  chapel: (x, y, s = 1, wall = C.cream) => g(x, y, s, 0, `<rect x="-130" y="-170" width="260" height="170" fill="${wall}"/><path d="M-150 -165L0 -260L150 -165Z" fill="${C.ink}"/><rect x="-36" y="-360" width="72" height="140" fill="${wall}"/><path d="M-46 -355L0 -440L46 -355Z" fill="${C.ink}"/><path d="M0 -500V-440M-18 -480H18" stroke="${C.yellow}" stroke-width="8"/><path d="M-30 0V-80a30 30 0 0 1 60 0V0Z" fill="${C.ink}"/><circle cx="0" cy="-300" r="18" fill="${C.yellow}"/><rect x="-100" y="-120" width="34" height="50" rx="17" fill="${C.yellow}"/><rect x="66" y="-120" width="34" height="50" rx="17" fill="${C.yellow}"/>`),
  flames: (R, y, x0 = -400, x1 = 1200) => { let s = '', x = x0; while (x < x1) { const h = 120 + R() * 200, w = 70 + R() * 50; s += `<path d="M${x} ${y}C${x - 10} ${y - h * .5} ${x + w * .5} ${y - h * .6} ${x + w * .4} ${y - h}C${x + w * .9} ${y - h * .6} ${x + w * 1.1} ${y - h * .4} ${x + w} ${y}Z" fill="${C.orange}"/><path d="M${x + w * .2} ${y}C${x + w * .15} ${y - h * .3} ${x + w * .5} ${y - h * .35} ${x + w * .5} ${y - h * .6}C${x + w * .8} ${y - h * .35} ${x + w * .85} ${y - h * .2} ${x + w * .8} ${y}Z" fill="${C.yellow}"/>`; x += w * .8; } return s; },
  moss: (R, y, x0 = -400, x1 = 1200) => { let s = '', x = x0; while (x < x1) { const r = 60 + R() * 90; s += `<ellipse cx="${x}" cy="${y}" rx="${r * 1.3}" ry="${r}" fill="${['#3F7D3A', '#4E9445', '#2F6B33'][Math.floor(R() * 3)]}"/>`; x += r * 1.4; } return s; },
  soundWaves: (x, y, col, n = 6) => Array.from({ length: n }, (_, i) => `<circle cx="${x}" cy="${y}" r="${40 + i * 45}" fill="none" stroke="${col}" stroke-width="8" opacity="${1 - i * .14}"/>`).join(''),
  masks: (x, y, s = 1) => g(x, y, s, 0, `<g transform="rotate(-14)"><path d="M-170 -120Q-100 -150 -30 -120Q-20 -20 -100 30Q-180 -20 -170 -120Z" fill="${C.yellow}"/><path d="M-140 -90q14 -10 28 0M-80 -90q14 -10 28 0" stroke="${C.ink}" stroke-width="8" fill="none"/><path d="M-135 -40q35 40 70 0" stroke="${C.ink}" stroke-width="8" fill="${C.ink}"/></g><g transform="rotate(14)"><path d="M30 -120Q100 -150 170 -120Q180 -20 100 30Q20 -20 30 -120Z" fill="${C.cream}"/><path d="M60 -80q14 10 28 0M120 -80q14 10 28 0" stroke="${C.ink}" stroke-width="8" fill="none"/><path d="M70 -20q35 -36 70 0" stroke="${C.ink}" stroke-width="8" fill="none"/></g>`),
  discoBall: (x, y, r) => { let s = `<path d="M${x} 0V${y - r}" stroke="${C.cream}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r}" fill="#9AA3AF"/>`; for (let i = -r; i < r; i += 26) for (let j = -r; j < r; j += 26) if (i * i + j * j < r * r * .85) s += `<rect x="${x + i}" y="${y + j}" width="22" height="22" fill="${(i + j) % 52 ? '#DDE6EA' : C.cream}" opacity=".9"/>`; return s + Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5; return `<path d="M${x} ${y}L${x + Math.cos(a) * r * 3} ${y + Math.sin(a) * r * 3}" stroke="${C.cream}" stroke-width="3" opacity=".25"/>`; }).join(''); },
  confetti: (R, n, cols) => Array.from({ length: n }, () => { const x = R() * 800, y = R() * 560; return `<rect x="${x}" y="${y}" width="16" height="8" rx="3" fill="${cols[Math.floor(R() * cols.length)]}" transform="rotate(${R() * 180} ${x} ${y})"/>`; }).join(''),
  staff: (y, col) => [0, 1, 2, 3, 4].map((k) => `<path d="M-400 ${y + k * 22}H1200" stroke="${col}" stroke-width="4" opacity=".6"/>`).join(''),
  facade: (x, y, s = 1, col = C.cream) => g(x, y, s, 0, `<rect x="-200" y="-260" width="400" height="260" fill="${col}"/><rect x="-200" y="-470" width="120" height="210" fill="${col}"/><rect x="80" y="-470" width="120" height="210" fill="${col}"/><path d="M-200 -470h120l-60 -40zM80 -470h120l-60 -40z" fill="${C.ink}"/><path d="M-50 0V-120a50 50 0 0 1 100 0V0Z" fill="${C.ink}"/><path d="M-140 -200v-60a30 30 0 0 1 60 0v60zM80 -200v-60a30 30 0 0 1 60 0v60zM-140 -380v-50a30 30 0 0 1 60 0v50zM80 -380v-50a30 30 0 0 1 60 0v50z" fill="${C.blue}"/><circle cx="0" cy="-200" r="44" fill="${C.blue}" stroke="${C.ink}" stroke-width="6"/>`),
  arches: (y, n, col, inner) => Array.from({ length: n }, (_, i) => { const x = -120 + i * 220; return `<path d="M${x} ${y}V${y - 300}a100 100 0 0 1 200 0V${y}h20V${y - 300}" fill="none" stroke="${col}" stroke-width="40"/><path d="M${x + 20} ${y}V${y - 300}a80 80 0 0 1 160 0V${y}Z" fill="${inner}"/>`; }).join(''),
  swirl: (x, y, s = 1, col = C.cream) => g(x, y, s, 0, `<path d="M-200 0C-120 -60 -40 40 40 -20S180 -60 220 -10" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".8"/><path d="M-160 50C-80 0 0 80 80 30S200 10 240 50" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".5"/>`),
  bigNotes: (R, n, cols) => Array.from({ length: n }, () => S.note(60 + R() * 680, 120 + R() * 420, .7 + R() * .6, cols[Math.floor(R() * cols.length)])).join(''),
});
S.brickRoad = () => { let s = `<path d="M150 660C250 580 560 540 450 450C400 405 440 365 452 330H478C470 365 445 400 490 450C620 560 380 610 650 660Z" fill="${C.yellow}"/>`;
  [[600, 280], [545, 200], [490, 120], [440, 80], [400, 60], [360, 46]].forEach(([y, w], i) => { s += `<path d="M${400 - w * 1.05} ${y + 40}Q${400} ${y + 30 - i * 2} ${400 + w * 1.05} ${y + 40}" stroke="#D9A43A" stroke-width="${5 - i * .5}" fill="none"/>`; });
  return s; };
S.ink = (R, n, col = C.ink) => Array.from({ length: n }, () => { const x = 60 + R() * 680, y = 40 + R() * 300, w = 60 + R() * 160, t = 10 + R() * 16; return `<path d="M${x} ${y}q${w / 2} ${-20 - R() * 30} ${w} ${R() * 20}" stroke="${col}" stroke-width="${t}" stroke-linecap="round" fill="none" opacity="${.65 + R() * .3}"/>`; }).join('');
S.piano = (x, y, w, h, n = 14) => { const kw = w / n; let s = `<rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="10" fill="${C.ink}"/>`; for (let i = 0; i < n; i++) s += `<rect x="${x + i * kw + 2}" y="${y}" width="${kw - 4}" height="${h}" rx="4" fill="${C.cream}"/>`; for (let i = 0; i < n - 1; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) s += `<rect x="${x + (i + 1) * kw - kw * .3}" y="${y}" width="${kw * .6}" height="${h * .6}" rx="3" fill="${C.ink}"/>`; return s; };

// ---------- festival symbols (Jazz Fest, Igloofest) ----------
S.doubleBass = (x, y, s = 1, rot = -8, col = '#A0522D') => g(x, y, s, rot, `<path d="M0 -150C70 -150 92 -110 86 -64C82 -36 60 -26 62 0C64 26 110 40 112 100C116 176 64 214 0 214C-64 214 -116 176 -112 100C-110 40 -64 26 -62 0C-60 -26 -82 -36 -86 -64C-92 -110 -70 -150 0 -150Z" fill="${col}"/>` +
  `<path d="M0 -136C58 -136 76 -104 72 -66C68 -40 48 -28 50 0C52 30 96 44 98 100C100 166 56 198 0 198" fill="none" stroke="#7A3E17" stroke-width="6" opacity=".55"/>` +
  `<path d="M-40 10q-14 30 0 60q14 30 0 60M40 10q14 30 0 60q-14 30 0 60" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>` +
  `<rect x="-40" y="96" width="80" height="14" rx="4" fill="${C.ink}"/><path d="M-12 -150L-14 -420H14L12 -150Z" fill="${C.ink}"/>` +
  `<circle cx="0" cy="-440" r="22" fill="#7A3E17"/><circle cx="0" cy="-440" r="9" fill="${C.ink}"/>` +
  [-28, -10, 10, 28].map((k) => `<rect x="${k > 0 ? 14 : -26}" y="${-420 + Math.abs(k) * 1.2}" width="12" height="8" rx="3" fill="${C.cream}"/>`).join('') +
  [-9, -3, 3, 9].map((k) => `<path d="M${k} -416L${k * 2.6} 100" stroke="${C.cream}" stroke-width="2" opacity=".85"/>`).join('') +
  `<path d="M-18 -140L18 -140L18 -128L-18 -128Z" fill="${C.cream}" opacity=".9"/><path d="M0 214V250" stroke="${C.cream}" stroke-width="6"/>`);
S.truss = (x0, x1, top, y) => { const cross = (ax, ay, w, h, n, horiz) => { let s = ''; for (let i = 0; i < n; i++) s += horiz ? `<path d="M${ax + i * w / n} ${ay}l${w / n} ${h}M${ax + i * w / n} ${ay + h}l${w / n} ${-h}" stroke="#8E95A3" stroke-width="3"/>` : `<path d="M${ax} ${ay + i * h / n}l${w} ${h / n}M${ax + w} ${ay + i * h / n}l${-w} ${h / n}" stroke="#8E95A3" stroke-width="3"/>`; return s; };
  return `<rect x="${x0}" y="${top}" width="30" height="${y - top}" fill="none" stroke="#B9BFCA" stroke-width="5"/>${cross(x0, top, 30, y - top, 14)}` +
    `<rect x="${x1 - 30}" y="${top}" width="30" height="${y - top}" fill="none" stroke="#B9BFCA" stroke-width="5"/>${cross(x1 - 30, top, 30, y - top, 14)}` +
    `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="30" fill="none" stroke="#B9BFCA" stroke-width="5"/>${cross(x0, top, x1 - x0, 30, 22, true)}`; };
S.beam = (x, y, x1, x2, yb, col) => `<path d="M${x - 10} ${y}L${x1} ${yb}H${x2}L${x + 10} ${y}Z" fill="${col}" opacity=".22"/><rect x="${x - 16}" y="${y - 22}" width="32" height="26" rx="6" fill="${C.ink}"/><circle cx="${x}" cy="${y + 2}" r="9" fill="${col}"/>`;
S.crowd = (R, n, y, cols, hats) => Array.from({ length: n }, (_, i) => { const x = -10 + i * (820 / (n - 1)) + (R() - .5) * 24, r = 30 + R() * 12, c = cols[i % cols.length];
  let s = `<rect x="${x - r * 1.25}" y="${y - r * .5}" width="${r * 2.5}" height="${r * 3}" rx="${r}" fill="${c}"/><circle cx="${x}" cy="${y - r * 1.25}" r="${r}" fill="${c}"/>`;
  if (R() < .28) s += `<path d="M${x + r * .9} ${y - r * .6}L${x + r * 1.6} ${y - r * 3.1}" stroke="${c}" stroke-width="${r * .5}" stroke-linecap="round"/>`;
  if (hats) { const hc = hats[Math.floor(R() * hats.length)]; s += `<path d="M${x - r * 1.02} ${y - r * 1.35}A${r * 1.02} ${r * 1.1} 0 0 1 ${x + r * 1.02} ${y - r * 1.35}Z" fill="${hc}"/><rect x="${x - r * 1.08}" y="${y - r * 1.5}" width="${r * 2.16}" height="${r * .4}" rx="${r * .15}" fill="${C.cream}"/><circle cx="${x}" cy="${y - r * 2.5}" r="${r * .3}" fill="${C.cream}"/>`; }
  return s; }).join('');
S.igloo = (x, y, s = 1) => g(x, y, s, 0, `<path d="M-230 0A230 210 0 0 1 230 0Z" fill="${C.cream}"/>` +
  [40, 85, 130, 172].map((h) => { const w = 230 * Math.sqrt(1 - (h / 210) ** 2); return `<path d="M${-w} ${-h}H${w}" stroke="#BFD3E0" stroke-width="5"/>`; }).join('') +
  [[-150, 0, 40], [-60, 0, 40], [30, 0, 40], [120, 0, 40], [-105, -40, 45], [-15, -40, 45], [75, -40, 45], [165, -40, 45], [-130, -85, 45], [-40, -85, 45], [50, -85, 45], [140, -85, 45], [-80, -130, 42], [10, -130, 42], [95, -130, 42], [-30, -172, 38], [55, -172, 38]].map(([bx, by, bh]) => `<path d="M${bx} ${by}V${by - bh}" stroke="#BFD3E0" stroke-width="5"/>`).join('') +
  `<path d="M-90 0V-70A90 80 0 0 1 90 -70V0Z" fill="#DCE8F0"/><path d="M-60 0V-58A60 56 0 0 1 60 -58V0Z" fill="${C.navy}"/>`);
S.djDeck = (x, y, s = 1) => g(x, y, s, 0, `<rect x="-170" y="-70" width="340" height="70" rx="10" fill="${C.ink}"/><rect x="-170" y="-82" width="340" height="16" rx="6" fill="#3A3F70"/>` +
  [-95, 95].map((k) => `<circle cx="${k}" cy="-74" r="54" fill="#2A2D35"/><circle cx="${k}" cy="-74" r="20" fill="${C.orange}"/><circle cx="${k}" cy="-74" r="5" fill="${C.cream}"/>`).join('') +
  `<rect x="-22" y="-104" width="44" height="40" rx="6" fill="#3A3F70"/>${[-12, 0, 12].map((k) => `<rect x="${k - 3}" y="-98" width="6" height="${16 + Math.abs(k)}" rx="3" fill="${C.yellow}"/>`).join('')}` +
  `<path d="M-160 -34H160" stroke="#FF7AA8" stroke-width="4"/>`);
S.lasers = (x, y, cols, n = 9) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (.08 + .84 * i / (n - 1)), c = cols[i % cols.length]; return `<path d="M${x} ${y}L${x - Math.cos(a) * 1200} ${y - Math.sin(a) * 1200}" stroke="${c}" stroke-width="6" opacity=".7" stroke-linecap="round"/>`; }).join('');

// ---------- festival symbols (Francos, Montréal en Lumière) ----------
S.ferrisWheel = (x, y, r, s = 1, cols = [C.red, C.yellow, C.teal, C.orange, '#FF7AA8', C.cream]) => g(x, y, s, 0,
  `<path d="M-${r * .62} ${r * 1.18}L0 0L${r * .62} ${r * 1.18}" stroke="#C9CDD4" stroke-width="16" fill="none" stroke-linejoin="round"/><rect x="-${r * .8}" y="${r * 1.14}" width="${r * 1.6}" height="16" rx="6" fill="#9AA3AF"/>` +
  `<circle r="${r * 1.12}" fill="${C.yellow}" opacity=".08"/><circle r="${r}" fill="none" stroke="#DDE6EA" stroke-width="10"/><circle r="${r * .86}" fill="none" stroke="#C9CDD4" stroke-width="4"/>` +
  Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}" stroke="#C9CDD4" stroke-width="4"/>`; }).join('') +
  Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 18; return `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="6" fill="${cols[i % cols.length]}"/>`; }).join('') +
  Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .26, gx = Math.cos(a) * r, gy = Math.sin(a) * r, c = cols[i % cols.length]; return `<path d="M${gx} ${gy}V${gy + 18}" stroke="#9AA3AF" stroke-width="4"/><path d="M${gx - 24} ${gy + 18}H${gx + 24}V${gy + 46}Q${gx + 24} ${gy + 56} ${gx + 14} ${gy + 56}H${gx - 14}Q${gx - 24} ${gy + 56} ${gx - 24} ${gy + 46}Z" fill="${c}"/><rect x="${gx - 16}" y="${gy + 24}" width="32" height="12" rx="3" fill="${C.cream}" opacity=".85"/>`; }).join('') +
  `<circle r="${r * .14}" fill="${C.yellow}"/><circle r="${r * .06}" fill="${C.ink}"/>`);
S.lightArch = (x, y, w, h, col) => { const d = `M${x - w / 2} ${y}V${y - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2}V${y}`;
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="40" opacity=".18"/><path d="${d}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="4" opacity=".6" stroke-dasharray="2 16" stroke-linecap="round"/>`; };
S.zipline = (x0, y0, x1, y1, t = .45, col = C.red) => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
  return `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${C.cream}" stroke-width="4" opacity=".8"/><circle cx="${x}" cy="${y}" r="9" fill="#9AA3AF"/><path d="M${x} ${y}L${x} ${y + 34}" stroke="${C.ink}" stroke-width="4"/>` +
    `<circle cx="${x}" cy="${y + 46}" r="14" fill="${C.ink}"/><path d="M${x - 14} ${y + 46}a14 14 0 0 1 28 0Z" fill="${col}"/><circle cx="${x}" cy="${y + 30}" r="6" fill="${C.cream}"/><path d="M${x} ${y + 58}V${y + 100}M${x} ${y + 100}l-16 34M${x} ${y + 100}l20 30M${x} ${y + 66}l-22 -28M${x} ${y + 66}l22 -28" stroke="${C.ink}" stroke-width="10" stroke-linecap="round"/><path d="M${x - 10} ${y + 62}h28" stroke="${col}" stroke-width="8" stroke-linecap="round"/>`; };
S.bunting = (x0, x1, y, sag, cols) => { let s = `<path d="M${x0} ${y}Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}" fill="none" stroke="${C.cream}" stroke-width="3"/>`; const n = 14;
  for (let i = 1; i < n; i++) { const t = i / n, xx = x0 + (x1 - x0) * t, yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y; s += `<path d="M${xx - 18} ${yy}H${xx + 18}L${xx} ${yy + 38}Z" fill="${cols[i % cols.length]}"/>`; } return s; };
S.setSun = (x, y, r, col = C.yellow, bg = C.plum) => `<circle cx="${x}" cy="${y}" r="${r * 1.35}" fill="${col}" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` +
  [.25, .45, .62, .78].map((k, i) => `<rect x="${x - r}" y="${y + r * k - r * .3}" width="${r * 2}" height="${6 + i * 4}" fill="${bg}"/>`).join('');
S.accordion = (x, y, s = 1, rot = 0, col = C.red) => g(x, y, s, rot, `<rect x="-110" y="-90" width="60" height="180" rx="10" fill="${col}"/><rect x="50" y="-90" width="60" height="180" rx="10" fill="${col}"/>` +
  [-100, -80, -60].map((k) => [-60, -30, 0, 30, 60].map((j) => `<circle cx="${k + 20}" cy="${j}" r="7" fill="${C.cream}"/>`).join('')).join('') +
  `<rect x="58" y="-80" width="24" height="160" rx="4" fill="${C.cream}"/>${[-60, -30, 0, 30, 60].map((j) => `<rect x="70" y="${j - 6}" width="12" height="12" fill="${C.ink}"/>`).join('')}` +
  `<path d="M-50 -84${Array.from({ length: 5 }, () => 'l10 168l10 -168').join('')}V84${Array.from({ length: 5 }, () => 'l-10 -168l-10 168').join('')}Z" fill="${C.ink}"/>` +
  Array.from({ length: 10 }, (_, i) => `<path d="M${-50 + i * 10 + 5} -80V80" stroke="${C.cream}" stroke-width="3" opacity=".55"/>`).join('') +
  `<path d="M-50 -84H50M-50 84H50" stroke="${C.yellow}" stroke-width="8"/>`);
S.folkGuitar = (x, y, s = 1, rot = -20, col = '#D9A43A') => g(x, y, s, rot, `<rect x="-14" y="-400" width="28" height="280" fill="#6B3E26"/>${[-370, -340, -310, -280, -250, -220, -190, -160].map((k) => `<rect x="-14" y="${k}" width="28" height="3" fill="${C.cream}" opacity=".6"/>`).join('')}` +
  `<path d="M-24 -470H24L20 -396H-20Z" fill="#6B3E26"/>${[-455, -435, -415].map((k) => `<circle cx="-30" cy="${k}" r="7" fill="${C.cream}"/><circle cx="30" cy="${k}" r="7" fill="${C.cream}"/>`).join('')}` +
  `<path d="M0 -150C60 -150 78 -110 70 -70C64 -40 54 -30 60 0C70 40 110 60 104 120C98 180 50 200 0 200C-50 200 -98 180 -104 120C-110 60 -70 40 -60 0C-54 -30 -64 -40 -70 -70C-78 -110 -60 -150 0 -150Z" fill="${col}"/>` +
  `<circle cy="10" r="38" fill="${C.ink}"/><circle cy="10" r="46" fill="none" stroke="#7A3E17" stroke-width="6"/><rect x="-40" y="110" width="80" height="14" rx="4" fill="#6B3E26"/><path d="M-6 -460V116M-2 -460V116M2 -460V116M6 -460V116" stroke="${C.cream}" stroke-width="1.5"/>`);

// ---------- Dec 2026 symbols (circus tent, Spanish fan, deco city, rose window, Irish dancers, crafts, skating) ----------
S.bigTop = (x, y, s = 1) => { const n = 10, w = 520; let roof = '', wall = '';
  for (let i = 0; i < n; i++) { const a = -w / 2 + i * w / n, b = a + w / n; roof += `<path d="M${a} -190L0 -400L${b} -190Z" fill="${i % 2 ? C.cream : C.red}"/>`; wall += `<rect x="${a}" y="-190" width="${w / n}" height="190" fill="${i % 2 ? C.red : C.cream}"/>`; }
  return g(x, y, s, 0, wall + roof + `<path d="M${-w / 2 - 20} -190Q${-w / 4} -150 0 -190T${w / 2 + 20} -190" fill="none" stroke="${C.yellow}" stroke-width="16" stroke-linecap="round"/>` +
    [-w / 2, -w / 4, 0, w / 4, w / 2].map((k) => `<circle cx="${k}" cy="-176" r="10" fill="${C.yellow}"/>`).join('') +
    `<path d="M-70 0V-110Q0 -150 70 -110V0Z" fill="${C.ink}"/><path d="M-70 -110Q-30 -60 -70 0ZM70 -110Q30 -60 70 0Z" fill="${C.red}"/><path d="M0 -400V-460" stroke="${C.cream}" stroke-width="6"/><path d="M0 -460l56 16l-56 16z" fill="${C.yellow}"/>`); };
S.hoop = (x, y, r, top = 0) => `<path d="M${x} ${top}V${y - r}" stroke="${C.cream}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.yellow}" stroke-width="12"/><circle cx="${x}" cy="${y - r}" r="8" fill="${C.cream}"/>`;
S.fan = (x, y, s = 1, rot = 0, col = C.red) => { const n = 12, r = 200;
  let full = `<path d="M0 0L${Math.cos(Math.PI * 1.1) * r} ${Math.sin(Math.PI * 1.1) * r}A${r} ${r} 0 0 1 ${Math.cos(Math.PI * 1.9) * r} ${Math.sin(Math.PI * 1.9) * r}Z" fill="${col}"/>`;
  for (let i = 0; i < n; i++) { const a = Math.PI * (1.1 + .8 * (i + .5) / n); full += `<path d="M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}" stroke="#000" stroke-opacity=".22" stroke-width="5"/>`; }
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (1.1 + .8 * i / 24); full += `<circle cx="${Math.cos(a) * (r + 6)}" cy="${Math.sin(a) * (r + 6)}" r="9" fill="${C.cream}"/>`; }
  full += `<path d="M${Math.cos(Math.PI * 1.25) * 120} ${Math.sin(Math.PI * 1.25) * 120}A120 120 0 0 1 ${Math.cos(Math.PI * 1.75) * 120} ${Math.sin(Math.PI * 1.75) * 120}" fill="none" stroke="${C.yellow}" stroke-width="12"/>`;
  return g(x, y, s, rot, full + `<rect x="-10" y="-6" width="20" height="70" rx="6" fill="#6B3E26"/><circle r="14" fill="${C.yellow}"/>`); };
S.castanets = (x, y, s = 1) => g(x, y, s, 0, `<path d="M-30 -60q30 -30 60 0" stroke="${C.red}" stroke-width="6" fill="none"/><ellipse cx="-26" cy="0" rx="44" ry="54" fill="#7A3E17" transform="rotate(-14 -26 0)"/><ellipse cx="30" cy="4" rx="44" ry="54" fill="#A0522D" transform="rotate(14 30 4)"/><ellipse cx="30" cy="4" rx="16" ry="20" fill="#000" opacity=".15"/>`);
S.sun = (x, y, r, col = C.yellow) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<path d="M${x + Math.cos(a) * r * 1.2} ${y + Math.sin(a) * r * 1.2}L${x + Math.cos(a) * r * (i % 2 ? 1.45 : 1.65)} ${y + Math.sin(a) * r * (i % 2 ? 1.45 : 1.65)}" stroke="${col}" stroke-width="12" stroke-linecap="round"/>`; }).join('');
S.tiles = (y, c1, c2) => { let s = `<rect x="-400" y="${y}" width="1600" height="100" fill="${c1}"/>`; for (let i = -8; i < 24; i++) s += `<path d="M${i * 60} ${y}L${i * 60 + 30} ${y + 25}L${i * 60} ${y + 50}L${i * 60 - 30} ${y + 25}Z" fill="${c2}"/>`; return s; };
S.decoCity = (R, y, cols) => { let s = '', x = -420; while (x < 1220) { const w = 70 + R() * 70, h = 170 + R() * 260, c = cols[Math.floor(R() * cols.length)];
  s += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x + w * .15}" y="${y - h - 40}" width="${w * .7}" height="40" fill="${c}"/><rect x="${x + w * .32}" y="${y - h - 80}" width="${w * .36}" height="40" fill="${c}"/><path d="M${x + w / 2} ${y - h - 80}V${y - h - 130}" stroke="${c}" stroke-width="6"/>`;
  for (let yy = y - h + 20; yy < y - 30; yy += 34) for (let xx = x + 12; xx < x + w - 16; xx += 22) if (R() < .45) s += `<rect x="${xx}" y="${yy}" width="10" height="16" fill="${C.yellow}" opacity=".8"/>`;
  x += w + 6; } return s; };
S.filmReel = (x, y, r, col = C.cream) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><circle cx="${x}" cy="${y}" r="${r * .86}" fill="${C.ink}"/>` + Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return `<circle cx="${x + Math.cos(a) * r * .52}" cy="${y + Math.sin(a) * r * .52}" r="${r * .2}" fill="${col}"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="${r * .16}" fill="${col}"/><circle cx="${x}" cy="${y}" r="${r * .06}" fill="${C.ink}"/>`;
S.filmStrip = (pts, col = C.ink) => { const d = 'M' + pts.map((p) => p.join(' ')).join('L'); let s = `<path d="${d}" stroke="${col}" stroke-width="70" fill="none" stroke-linejoin="round"/>`;
  s += `<path d="${d}" stroke="${C.cream}" stroke-width="8" fill="none" stroke-dasharray="10 14" transform="translate(0 -24)"/><path d="${d}" stroke="${C.cream}" stroke-width="8" fill="none" stroke-dasharray="10 14" transform="translate(0 24)"/>`;
  return s + `<path d="${d}" stroke="#DDE6EA" stroke-width="26" fill="none" stroke-dasharray="44 12" opacity=".55"/>`; };
S.searchlight = (x, y, rot, col = C.cream) => `<path d="M${x} ${y}L${x - 40} ${y - 900}H${x + 40}Z" fill="${col}" opacity=".13" transform="rotate(${rot} ${x} ${y})"/>`;
S.roseWindow = (x, y, r) => { const cols = [C.blue, C.red, C.yellow, C.teal, C.plum, C.orange]; let s = `<circle cx="${x}" cy="${y}" r="${r + 22}" fill="#C9BFAE"/><circle cx="${x}" cy="${y}" r="${r}" fill="${C.ink}"/>`;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, px = x + Math.cos(a) * r * .7, py = y + Math.sin(a) * r * .7; s += `<circle cx="${px}" cy="${py}" r="${r * .18}" fill="${cols[i % cols.length]}"/>`; }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; s += `<ellipse cx="${x + Math.cos(a) * r * .3}" cy="${y + Math.sin(a) * r * .3}" rx="${r * .18}" ry="${r * .1}" fill="${cols[(i + 2) % cols.length]}" transform="rotate(${a * 180 / Math.PI} ${x + Math.cos(a) * r * .3} ${y + Math.sin(a) * r * .3})"/>`; }
  return s + `<circle cx="${x}" cy="${y}" r="${r * .14}" fill="${C.yellow}"/>`; };
S.gothicWall = (y, col, inner) => `<rect x="-400" y="0" width="1600" height="${y}" fill="${col}"/><path d="M130 ${y}V260Q130 80 400 20Q670 80 670 260V${y}Z" fill="${inner}"/>` +
  [-260, 940].map((cx) => `<path d="M${cx - 70} ${y}V240Q${cx - 70} 140 ${cx} 110Q${cx + 70} 140 ${cx + 70} 240V${y}Z" fill="${inner}"/>`).join('');
S.irishDancer = (x, y, s = 1, col = C.ink, dress = C.green, kick = 1) => g(x, y, s, 0, `<g transform="scale(${kick} 1)">` +
  `<path d="M-8 -150L-12 -8" stroke="${col}" stroke-width="16" stroke-linecap="round"/><ellipse cx="-4" cy="-4" rx="20" ry="9" fill="${C.ink}"/>` +
    `<path d="M-30 -320H30L58 -150H-58Z" fill="${dress}"/><path d="M-58 -150H58L54 -166H-54Z" fill="${C.yellow}"/><circle cx="0" cy="-260" r="16" fill="${C.yellow}"/><circle cx="-26" cy="-200" r="9" fill="${C.cream}"/><circle cx="26" cy="-200" r="9" fill="${C.cream}"/>` +
  `<path d="M-30 -312L-36 -170M30 -312L36 -170" stroke="${col}" stroke-width="13" stroke-linecap="round"/>` +
  `<path d="M14 -160L74 -214L112 -186" stroke="${col}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="118" cy="-182" rx="20" ry="9" fill="${C.ink}" transform="rotate(30 118 -182)"/>` +
  `<rect x="-11" y="-346" width="22" height="30" fill="${col}"/><circle cx="0" cy="-372" r="28" fill="${col}"/><path d="M-28 -380q-14 30 -6 60M28 -380q14 30 6 60" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/></g>`);
S.bodhran = (x, y, s = 1, rot = -10) => g(x, y, s, rot, `<circle r="110" fill="#8A5A3B"/><circle r="96" fill="${C.cream}"/><circle r="96" fill="none" stroke="${C.ink}" stroke-width="3" opacity=".25"/><path d="M-40 -20q40 -50 80 0q-40 50 -80 0z" fill="${C.green}" opacity=".85"/><circle r="12" fill="${C.green}"/><g transform="rotate(40)"><rect x="-8" y="-200" width="16" height="170" rx="8" fill="#6B3E26"/><circle cy="-200" r="14" fill="#6B3E26"/><circle cy="-30" r="14" fill="#6B3E26"/></g>`);
S.stageBoards = (y, c1, c2) => `<rect x="-400" y="${y}" width="1600" height="100" fill="${c1}"/>` + Array.from({ length: 30 }, (_, i) => `<path d="M${-400 + i * 60} ${y}V${y + 100}" stroke="${c2}" stroke-width="4"/>`).join('') + `<rect x="-400" y="${y}" width="1600" height="8" fill="${C.yellow}" opacity=".6"/>`;
S.vase = (x, y, s = 1, col = C.teal, band = C.cream) => g(x, y, s, 0, `<path d="M-30 -230H30V-200Q90 -150 80 -70Q70 0 0 0Q-70 0 -80 -70Q-90 -150 -30 -200Z" fill="${col}"/><rect x="-40" y="-244" width="80" height="18" rx="8" fill="${col}"/><path d="M-82 -100H82" stroke="${band}" stroke-width="12"/><path d="M-70 -70l20 -14l20 14l20 -14l20 14l20 -14l20 14l20 -14" stroke="${band}" stroke-width="6" fill="none"/>`);
S.jug = (x, y, s = 1, col = C.orange) => g(x, y, s, 0, `<ellipse cx="0" cy="-60" rx="70" ry="62" fill="${col}"/><rect x="-26" y="-150" width="52" height="50" fill="${col}"/><path d="M-30 -150h60l10 -12h-80z" fill="${col}"/><path d="M60 -110q50 0 40 50q-6 26 -36 30" stroke="${col}" stroke-width="16" fill="none"/><path d="M-68 -60h136" stroke="${C.cream}" stroke-width="8" stroke-dasharray="16 10"/>`);
S.bowl = (x, y, s = 1, col = C.yellow) => g(x, y, s, 0, `<path d="M-90 -60H90Q86 0 0 0Q-86 0 -90 -60Z" fill="${col}"/><ellipse cx="0" cy="-60" rx="90" ry="14" fill="#000" opacity=".15"/><path d="M-60 -36h120" stroke="${C.cream}" stroke-width="6"/>`);
S.yarn = (x, y, r, col = C.plum) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` + [-.5, -.15, .2, .55].map((k) => `<path d="M${x - r * .9} ${y + k * r}Q${x} ${y + k * r - r * .5} ${x + r * .9} ${y + k * r}" stroke="#fff" stroke-opacity=".35" stroke-width="5" fill="none"/>`).join('') + `<path d="M${x + r * .7} ${y + r * .7}q40 30 10 60q-20 20 20 40" stroke="${col}" stroke-width="6" fill="none"/><path d="M${x - r * .8} ${y - r * 1.1}L${x + r * .2} ${y - r * .3}M${x - r * .5} ${y - r * 1.25}L${x + r * .4} ${y - r * .2}" stroke="#C9CDD4" stroke-width="6" stroke-linecap="round"/>`;
S.quilt = (x, y, w, h, cols) => { let s = `<path d="M${x - 20} ${y}H${x + w + 20}" stroke="#6B3E26" stroke-width="10" stroke-linecap="round"/>`; const n = 4, m = Math.round(n * h / w), cw = w / n, ch = h / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const cx = x + i * cw, cy = y + j * ch, a = cols[(i + j) % cols.length], b = cols[(i + j + 2) % cols.length]; s += `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="${a}"/><path d="M${cx} ${cy + ch}L${cx + cw} ${cy}V${cy + ch}Z" fill="${b}"/>`; }
  return s + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${C.cream}" stroke-width="6" stroke-dasharray="10 8"/>`; };
S.craftTable = (x0, x1, y, col = '#8A5A3B') => `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="22" rx="4" fill="${col}"/><rect x="${x0}" y="${y + 22}" width="${x1 - x0}" height="70" fill="${C.cream}"/><path d="M${x0} ${y + 22}${Array.from({ length: Math.ceil((x1 - x0) / 40) }, () => 'q20 26 40 0').join('')}" fill="${C.red}"/>`;
S.skate = (x, y, s = 1, rot = 0, col = C.cream) => g(x, y, s, rot, `<path d="M-60 -200H10Q20 -120 30 -90Q110 -80 120 -40Q124 -14 100 -10H-70Q-74 -110 -60 -200Z" fill="${col}"/><path d="M-62 -60H118" stroke="${C.ink}" stroke-width="8" opacity=".25"/>` + [-180, -155, -130, -105].map((k) => `<path d="M-30 ${k}l40 10" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`).join('') +
  `<rect x="-50" y="-10" width="12" height="30" fill="#9AA3AF"/><rect x="80" y="-10" width="12" height="30" fill="#9AA3AF"/><path d="M-90 20H120Q140 20 140 6" stroke="#C9CDD4" stroke-width="10" fill="none" stroke-linecap="round"/>`);
S.skater = (x, y, s = 1, col = C.ink, scarf = C.red, flip = 1) => g(x, y, s, 0, `<g transform="scale(${flip} 1)"><path d="M0 -170L-40 -10" stroke="${col}" stroke-width="22" stroke-linecap="round"/><path d="M0 -170L70 -80L110 -110" stroke="${col}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
  `<path d="M-62 -2H-10M90 -122l40 -12" stroke="#C9CDD4" stroke-width="7" stroke-linecap="round"/><path d="M10 -300Q-10 -230 0 -170" stroke="${col}" stroke-width="44" stroke-linecap="round" fill="none"/><path d="M10 -280L-80 -230M14 -280L100 -310" stroke="${col}" stroke-width="15" stroke-linecap="round"/>` +
  `<circle cx="22" cy="-350" r="27" fill="${col}"/><path d="M-4 -362a26 26 0 0 1 52 0Z" fill="${scarf}"/><circle cx="22" cy="-392" r="10" fill="${C.cream}"/><path d="M0 -318h40M8 -318l-40 30" stroke="${scarf}" stroke-width="14" stroke-linecap="round"/></g>`);

// Savanna, travellers, jellyfish, leaping dancers, waltz
S.acacia = (x, y, s = 1, col = '#2A1E12') => g(x, y, s, 0, `<path d="M0 0Q-6 -90 -4 -130L-80 -220M-4 -130L70 -215M-2 -110L10 -230" stroke="${col}" stroke-width="16" stroke-linecap="round" fill="none"/><path d="M-170 -210Q-150 -262 -70 -258Q-20 -300 50 -268Q140 -272 160 -210Q80 -222 0 -212Q-90 -222 -170 -210Z" fill="${col}"/>`);
S.hut = (x, y, s = 1, wall = '#B5652A') => g(x, y, s, 0, `<rect x="-70" y="-90" width="140" height="90" fill="${wall}"/><path d="M-70 -58l14 -14l14 14l14 -14l14 14l14 -14l14 14l14 -14l14 14l14 -14l14 14" stroke="${C.cream}" stroke-width="5" fill="none"/><path d="M-22 0V-50a22 22 0 0 1 44 0V0Z" fill="#2A1E12"/><path d="M-104 -78Q-40 -130 0 -190Q40 -130 104 -78Z" fill="#D9A43A"/><path d="M-60 -84L-14 -160M0 -84V-176M60 -84L14 -160" stroke="#8A5A3B" stroke-width="5" stroke-linecap="round"/>`);
S.bicycle = (x, y, s = 1, col = C.red) => g(x, y, s, 0, [-78, 78].map((k) => `<circle cx="${k}" cy="-52" r="48" fill="none" stroke="${C.ink}" stroke-width="9"/><path d="M${k - 46} -52h92M${k} -98v92M${k - 32} -84l64 64M${k + 32} -84l-64 64" stroke="${C.ink}" stroke-width="2"/>`).join('') +
  `<path d="M-78 -52L-40 -124H50L-8 -52ZM-8 -52L-46 -138M78 -52L46 -146" stroke="${col}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" fill="none"/><path d="M-66 -142h40" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="M46 -146l-8 -18h30" stroke="${C.ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="-8" cy="-52" r="12" fill="${C.ink}"/><path d="M-110 -116h54" stroke="${C.ink}" stroke-width="7"/>`);
S.traveller = (x, y, s = 1, skin = '#F0C9A8', hair = '#6B3E26', flip = 1, up = false) => g(x, y, s, 0, `<g transform="scale(${flip} 1)"><rect x="-32" y="-150" width="28" height="142" fill="${C.ink}"/><rect x="4" y="-150" width="28" height="142" fill="${C.ink}"/><rect x="-38" y="-14" width="36" height="14" rx="6" fill="#6B3E26"/><rect x="2" y="-14" width="36" height="14" rx="6" fill="#6B3E26"/>` +
  `<path d="${up ? 'M34 -268L84 -340' : 'M36 -262L52 -160'}" stroke="${skin}" stroke-width="18" stroke-linecap="round"/><path d="${up ? 'M34 -268L62 -308' : 'M36 -262L45 -214'}" stroke="#fff" stroke-width="28" stroke-linecap="round"/><path d="M-36 -262L-56 -160" stroke="${skin}" stroke-width="18" stroke-linecap="round"/><path d="M-36 -262L-46 -212" stroke="#fff" stroke-width="28" stroke-linecap="round"/>` +
  `<rect x="-13" y="-304" width="26" height="36" fill="${skin}"/><rect x="-40" y="-280" width="80" height="136" rx="16" fill="#fff"/><path d="M-9 -280h18l-5 16l9 66l-13 18l-13 -18l9 -66z" fill="${C.ink}"/><rect x="-38" y="-154" width="76" height="11" fill="#6B3E26"/><circle cx="0" cy="-332" r="35" fill="${skin}"/><path d="M-37 -330Q-40 -376 4 -374Q40 -370 37 -332Q22 -352 -10 -350Q-30 -350 -37 -330Z" fill="${hair}"/>` +
  `<g transform="translate(-58 -150)"><path d="M-14 0v-12h28v12" stroke="${C.ink}" stroke-width="6" fill="none"/><rect x="-44" width="88" height="64" rx="8" fill="${C.teal}"/><path d="M-24 0v64M24 0v64" stroke="${C.yellow}" stroke-width="7"/></g></g>`);
S.leaper = (x, y, s = 1, col = C.cream, flip = 1, rot = 0) => g(x, y, s, rot, `<g transform="scale(${flip} 1)"><path d="M0 -20Q70 -38 168 -60M0 -20Q-70 -24 -120 26L-166 -14" stroke="${col}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M0 -20Q16 -70 6 -124" stroke="${col}" stroke-width="36" stroke-linecap="round" fill="none"/><path d="M6 -128Q60 -160 104 -214M2 -128Q-50 -140 -112 -182" stroke="${col}" stroke-width="15" stroke-linecap="round" fill="none"/><circle cx="18" cy="-176" r="25" fill="${col}"/></g>`);
S.smoke = (R, y, col, n = 12, x0 = -120, x1 = 920) => Array.from({ length: n }, (_, i) => `<circle cx="${x0 + (x1 - x0) * (i + R() * .5) / n}" cy="${y - R() * 22}" r="${48 + R() * 34}" fill="${col}"/>`).join('');
S.jellyfish = (x, y, s = 1, col = '#FF7AA8', col2 = C.plum, rot = 0) => g(x, y, s, rot, [-120, -84, -46, 46, 84, 120].map((k, i) => `<path d="M${k} 0C${k * 1.3 + 34} 90 ${k * .8 - 40} 170 ${k * 1.1} ${250 + (i % 3) * 34}" stroke="${i % 2 ? col : C.cream}" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>`).join('') +
  [-26, 4, 32].map((k, i) => `<path d="M${k} 0q34 40 0 80t0 80t0 ${60 + i * 14}" stroke="${col2}" stroke-width="20" stroke-linecap="round" fill="none"/>`).join('') +
  `<path d="M-160 0Q-166 -180 0 -186Q166 -180 160 0Q140 26 120 0Q100 26 80 0Q60 26 40 0Q20 26 0 0Q-20 26 -40 0Q-60 26 -80 0Q-100 26 -120 0Q-140 26 -160 0Z" fill="${col}"/><path d="M-84 -18Q-84 -128 0 -132Q84 -128 84 -18Q40 -38 0 -18Q-40 -38 -84 -18Z" fill="${col2}" opacity=".75"/><path d="M-124 -70Q-112 -134 -62 -156" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".6"/>`);
S.bubbles = (R, n, col = C.glass) => Array.from({ length: n }, () => `<circle cx="${20 + R() * 760}" cy="${20 + R() * 560}" r="${4 + R() * 9}" fill="none" stroke="${col}" stroke-width="3" opacity=".6"/>`).join('');
S.waltzCouple = (x, y, s = 1, dress = C.cream, flip = 1, trim = C.yellow) => g(x, y, s, 0, `<g transform="scale(${flip} 1)"><path d="M44 -170L34 -8M66 -170L84 -8" stroke="${C.ink}" stroke-width="24" stroke-linecap="round"/><path d="M30 -290Q58 -306 86 -288L84 -160L102 -96L68 -150H36Z" fill="${C.ink}"/><circle cx="46" cy="-338" r="26" fill="#F0C9A8"/><path d="M22 -346Q26 -372 52 -368Q78 -362 72 -326Q60 -348 22 -346Z" fill="${C.ink}"/><path d="M34 -292l14 0l-6 44z" fill="#fff"/>` +
  `<path d="M-34 -200Q-44 -130 -150 -14Q-60 14 46 -6Q20 -120 -2 -200Z" fill="${dress}"/><path d="M-150 -14Q-60 14 46 -6L42 -24Q-50 -6 -134 -32Z" fill="${trim}"/><path d="M-32 -276Q-16 -262 2 -276L0 -196H-36Z" fill="${dress}"/><rect x="-37" y="-206" width="38" height="12" fill="${trim}"/><rect x="-23" y="-300" width="15" height="32" fill="#E0B08C"/><circle cx="-18" cy="-322" r="24" fill="#E0B08C"/><path d="M-40 -312Q-48 -352 -14 -350Q4 -346 2 -334Q-20 -334 -28 -304Z" fill="#6B3E26"/><circle cx="-44" cy="-340" r="13" fill="#6B3E26"/>` +
  `<path d="M-28 -266Q10 -246 52 -286" stroke="#E0B08C" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M64 -276Q36 -220 -18 -226" stroke="${C.ink}" stroke-width="18" stroke-linecap="round" fill="none"/><circle cx="-20" cy="-226" r="9" fill="#F0C9A8"/></g>`);
S.ballWindow = (x, y, w, h, glass = C.navy) => `<path d="M${x - w / 2 - 14} ${y}V${y - h + w / 2}a${w / 2 + 14} ${w / 2 + 14} 0 0 1 ${w + 28} 0V${y}Z" fill="${C.yellow}"/><path d="M${x - w / 2} ${y - 10}V${y - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y - 10}Z" fill="${glass}"/>`;
S.windowBars = (x, y, w, h) => `<path d="M${x} ${y - 10}V${y - h}M${x - w / 2} ${y - h + w / 2}H${x + w / 2}M${x - w / 2} ${y - h * .36}H${x + w / 2}" stroke="${C.yellow}" stroke-width="7"/>`;

// Hockey sweater on a clothesline, butterfly + chrysalis, singing tree, magic door, gospel brunch
S.hockeySweater = (x, y, s = 1, col = C.red, band = C.cream, trim = C.yellow) => g(x, y, s, 0, `<path d="M-58 0Q0 34 58 0L112 18L226 150L162 200L114 138V270H-114V138L-162 200L-226 150L-112 18Z" fill="${col}"/>` +
  `<rect x="-114" y="186" width="228" height="52" fill="${band}"/><rect x="-114" y="202" width="228" height="20" fill="${trim}"/>` +
  [1, -1].map((f) => `<g transform="scale(${f} 1)"><path d="M172 88L202 122L147 180L126 154Z" fill="${band}"/><path d="M182 99L192 111L140 171L133 163Z" fill="${trim}"/></g>`).join('') +
  `<path d="M-114 138V60M114 138V60" stroke="#000" stroke-opacity=".2" stroke-width="5"/><path d="M-58 0Q0 34 58 0L44 -10Q0 14 -44 -10Z" fill="${band}"/><path d="M-30 12L0 62L30 12Q0 24 -30 12Z" fill="${C.ink}"/><path d="M-20 24L12 40M20 24L-12 40" stroke="${band}" stroke-width="5" stroke-linecap="round"/>${star(0, 122, 46, band)}`);
S.clothespin = (x, y, s = 1) => g(x, y, s, 0, `<rect x="-8" y="-24" width="16" height="50" rx="5" fill="#D9A43A"/><path d="M0 -24V10" stroke="#8A5A3B" stroke-width="3"/><rect x="-11" y="-6" width="22" height="7" rx="3" fill="#9AA3AF"/>`);
S.hockeyStick = (x, y, s = 1, rot = 0, flip = 1) => g(x, y, s, rot, `<g transform="scale(${flip} 1)"><path d="M0 -380V-10Q0 8 18 8H92" stroke="#D9A43A" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M0 -380V-320" stroke="${C.ink}" stroke-width="20" stroke-linecap="round"/><path d="M44 8H92" stroke="${C.ink}" stroke-width="20" stroke-linecap="round"/><path d="M0 -190V-150" stroke="${C.red}" stroke-width="18"/></g>`);
S.puck = (x, y, s = 1) => g(x, y, s, 0, `<path d="M-34 -18V0A34 11 0 0 0 34 0V-18Z" fill="${C.ink}"/><ellipse cy="-18" rx="34" ry="11" fill="#3A3E48"/>`);
S.hockeyNet = (x, y, s = 1) => g(x, y, s, 0, `<path d="M-100 0V-120H100V0Z" fill="${C.navy}" opacity=".45"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M${-80 + i * 20} -120V0" stroke="${C.cream}" stroke-width="3" opacity=".7"/>`).join('') + [-96, -72, -48, -24].map((k) => `<path d="M-100 ${k}H100" stroke="${C.cream}" stroke-width="3" opacity=".7"/>`).join('') + `<path d="M-100 0V-112Q-100 -122 -90 -122H90Q100 -122 100 -112V0" fill="none" stroke="${C.red}" stroke-width="13" stroke-linecap="round"/>`);
S.butterflyWings = (x, y, s = 1, c1 = C.orange, c2 = C.yellow, edge = C.ink) => g(x, y, s, 0, [1, -1].map((f) => `<g transform="scale(${f} 1)"><path d="M0 20C110 10 240 90 200 190C160 260 40 190 0 80Z" fill="${edge}"/><path d="M14 34C104 34 204 98 178 176C146 224 52 168 14 78Z" fill="${c2}"/><path d="M60 70Q120 80 140 140Q90 150 60 70Z" fill="${c1}"/>` +
  `<path d="M0 -20C50 -190 250 -250 300 -140C330 -40 170 50 0 40Z" fill="${edge}"/><path d="M20 -22C70 -160 230 -208 270 -132C290 -56 150 18 20 20Z" fill="${c1}"/><path d="M64 -32C100 -110 180 -150 210 -120C214 -70 140 -22 64 -32Z" fill="${c2}"/><path d="M20 -8L262 -128M20 4L262 -78" stroke="${edge}" stroke-width="6"/>` +
  [[283, -146, 8], [290, -116, 7], [284, -86, 7], [262, -56, 7], [189, 190, 7], [196, 162, 7], [164, 212, 7]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${C.cream}"/>`).join('') + '</g>').join(''));
S.butterfly = (x, y, s = 1, c1 = C.orange, c2 = C.yellow, rot = 0) => g(x, y, s, rot, S.butterflyWings(0, 0, 1, c1, c2) + `<path d="M-6 -60Q-20 -130 -60 -150M6 -60Q20 -130 60 -150" stroke="${C.cream}" stroke-width="9" stroke-linecap="round" fill="none"/><rect x="-16" y="-70" width="32" height="200" rx="16" fill="${C.cream}"/>`);
S.chrysalis = (x, y, s = 1, col = '#2FA36B') => g(x, y, s, 0, `<path d="M0 -40V4" stroke="${C.cream}" stroke-width="5"/><path d="M0 0C44 10 54 60 44 104C36 146 16 176 0 194C-16 176 -36 146 -44 104C-54 60 -44 10 0 0Z" fill="${col}"/><path d="M0 0C44 10 54 60 44 104C36 146 16 176 0 194Z" fill="#000" opacity=".14"/><path d="M-49 70Q0 90 49 70" stroke="${C.yellow}" stroke-width="8" fill="none"/><path d="M-42 112Q0 130 42 112M-32 146Q0 160 32 146" stroke="${C.cream}" stroke-width="4" fill="none" opacity=".6"/>${[-28, 0, 28].map((k) => `<circle cx="${k}" cy="${50 - Math.abs(k) * .2}" r="5" fill="${C.yellow}"/>`).join('')}`);
S.leaf = (x, y, s = 1, rot = 0, col = C.green) => g(x, y, s, rot, `<path d="M0 0Q26 -34 0 -80Q-26 -34 0 0Z" fill="${col}"/><path d="M0 0V-62" stroke="#000" stroke-opacity=".2" stroke-width="4"/>`);
S.songbird = (x, y, s = 1, col = C.orange, wing = C.yellow, flip = 1) => g(x, y, s, 0, `<g transform="scale(${flip} 1)"><path d="M-10 34V62M12 34V62" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M-50 6L-128 34L-118 2L-60 -24Z" fill="${wing}"/><path d="M-70 -6Q-40 -50 4 -50Q6 -96 46 -96Q84 -94 82 -50Q78 40 4 42Q-50 40 -70 -6Z" fill="${col}"/><path d="M78 -48Q76 34 6 40Q50 10 44 -30Z" fill="${C.cream}"/><path d="M-46 -8Q-10 -40 26 -18Q6 26 -56 18Z" fill="${wing}"/><path d="M76 -80L120 -94L84 -62Z" fill="${C.ink}"/><path d="M80 -62L112 -46L76 -48Z" fill="${C.ink}"/><circle cx="54" cy="-70" r="7" fill="${C.ink}"/></g>`);
S.singingTree = (x, y, s = 1) => g(x, y, s, 0, `<path d="M0 -300Q-20 -370 -130 -400M0 -320Q30 -380 150 -390M0 -300Q-70 -320 -190 -300M0 -290Q80 -320 210 -290" stroke="#6B3E26" stroke-width="20" stroke-linecap="round" fill="none"/>` +
  [[-190, -330, 78, '#1E7B4F'], [200, -330, 78, '#1E7B4F'], [-110, -440, 92, '#2FA36B'], [110, -440, 92, '#1E7B4F'], [0, -490, 100, '#2FA36B'], [0, -390, 84, '#1E7B4F'], [-230, -290, 44, '#2FA36B'], [160, -380, 52, '#2FA36B'], [-30, -430, 46, '#4E9445']].map(([a, b, r, c]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${c}"/>`).join('') +
  S.doubleBass(0, 0, 1, 0, '#B5652A'));
S.magicDoor = (x, y, w, h, inner = '', frame = C.yellow) => { const r = w / 2, d = (p) => `M${x - r - p} ${y}V${y - h + r}A${r + p} ${r + p} 0 0 1 ${x + r + p} ${y - h + r}V${y}Z`;
  return `<path d="${d(70)}" fill="${C.yellow}" opacity=".08"/><path d="${d(44)}" fill="${C.yellow}" opacity=".12"/><path d="${d(20)}" fill="${frame}"/><clipPath id="md"><path d="${d(0)}"/></clipPath><g clip-path="url(#md)">${inner}</g>`; };
S.fatherXmas = (x, y, s = 1) => g(x, y, s, 0, `<rect x="-46" y="-50" width="40" height="50" rx="6" fill="${C.ink}"/><rect x="6" y="-50" width="40" height="50" rx="6" fill="${C.ink}"/><path d="M60 -226L128 -300" stroke="${C.red}" stroke-width="38" stroke-linecap="round"/><path d="M120 -291L134 -306" stroke="${C.cream}" stroke-width="42"/><circle cx="146" cy="-320" r="19" fill="${C.green}"/>` +
  `<path d="M-60 -226L-98 -130" stroke="${C.red}" stroke-width="38" stroke-linecap="round"/><path d="M-92 -144L-99 -127" stroke="${C.cream}" stroke-width="42"/><circle cx="-106" cy="-106" r="19" fill="${C.green}"/>` +
  `<path d="M-56 -250H56Q84 -150 92 -40H-92Q-84 -150 -56 -250Z" fill="${C.red}"/><rect x="-98" y="-54" width="196" height="26" rx="13" fill="${C.cream}"/><rect x="-11" y="-250" width="22" height="196" fill="${C.cream}"/><path d="M-80 -144H80L84 -116H-84Z" fill="${C.ink}"/><rect x="-20" y="-150" width="40" height="40" rx="6" fill="none" stroke="${C.yellow}" stroke-width="9"/>` +
  `<circle cy="-290" r="46" fill="#F0C9A8"/><path d="M-50 -296Q-66 -190 0 -170Q66 -190 50 -296Q30 -272 0 -274Q-30 -272 -50 -296Z" fill="${C.cream}"/><path d="M-34 -266Q-16 -284 0 -270Q16 -284 34 -266Q14 -252 0 -262Q-14 -252 -34 -266Z" fill="#fff"/><circle cx="-17" cy="-298" r="5" fill="${C.ink}"/><circle cx="17" cy="-298" r="5" fill="${C.ink}"/><circle cy="-284" r="8" fill="#E79A8A"/>` +
  `<path d="M-48 -318Q-34 -400 30 -404Q80 -396 84 -336Q60 -366 46 -318Z" fill="${C.red}"/><rect x="-56" y="-330" width="112" height="26" rx="13" fill="${C.cream}"/><circle cx="84" cy="-330" r="16" fill="${C.cream}"/>`);
S.child = (x, y, s = 1, coat = C.teal, hat = C.orange, up = 1) => g(x, y, s, 0, `<rect x="-26" y="-34" width="22" height="34" rx="5" fill="${C.ink}"/><rect x="4" y="-34" width="22" height="34" rx="5" fill="${C.ink}"/><path d="M${30 * up} -108L${62 * up} -158" stroke="${coat}" stroke-width="20" stroke-linecap="round"/><circle cx="${67 * up}" cy="-167" r="11" fill="${hat}"/><path d="M${-30 * up} -108L${-48 * up} -60" stroke="${coat}" stroke-width="20" stroke-linecap="round"/><path d="M-34 -122H34L46 -26H-46Z" fill="${coat}"/><circle cy="-150" r="33" fill="#6B3E26"/><path d="M-35 -154A35 37 0 0 1 35 -154Z" fill="${hat}"/><rect x="-38" y="-162" width="76" height="15" rx="7" fill="${C.cream}"/><circle cy="-196" r="12" fill="${C.cream}"/><rect x="-32" y="-126" width="64" height="14" rx="7" fill="${hat}"/>`);
S.sunburst = (x, y, r, n, col, op = .16) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, b = a + Math.PI / n; return `<path d="M${x} ${y}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}L${x + Math.cos(b) * r} ${y + Math.sin(b) * r}Z" fill="${col}" opacity="${op}"/>`; }).join('');
S.choirSinger = (x, y, s = 1, robe = C.plum, stole = C.yellow, skin = '#7A4A2E', hair = C.ink, style = 0) => g(x, y, s, 0, [1, -1].map((f) => `<g transform="scale(${f} 1)"><path d="M86 -304L96 -330" stroke="${skin}" stroke-width="18" stroke-linecap="round"/><circle cx="99" cy="-340" r="14" fill="${skin}"/><path d="M30 -236L72 -312L108 -296L92 -206L52 -150Z" fill="${robe}"/></g>`).join('') +
  `<path d="M-46 -240Q0 -262 46 -240L84 0H-84Z" fill="${robe}"/><path d="M-40 -243L-8 -150L-12 -40H-38L-34 -150L-54 -226ZM40 -243L8 -150L12 -40H38L34 -150L54 -226Z" fill="${stole}"/>` +
  (style === 1 ? `<circle cy="-316" r="54" fill="${hair}"/>` : style === 2 ? `<path d="M-42 -310Q-46 -364 0 -364Q46 -364 42 -310L46 -262H-46Z" fill="${hair}"/>` : '') + `<rect x="-13" y="-272" width="26" height="34" fill="${skin}"/><path d="M-22 -247Q0 -222 22 -247Z" fill="${C.cream}"/><circle cy="-300" r="36" fill="${skin}"/>` + (style === 1 ? '' : `<path d="M-37 -304Q-38 -344 0 -344Q38 -344 37 -304Q20 -324 0 -322Q-20 -324 -37 -304Z" fill="${hair}"/>`) +
  `<path d="M-20 -304q7 -8 14 0M6 -304q7 -8 14 0" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cy="-282" rx="9" ry="11" fill="${C.ink}"/>`);
S.pancakes = (x, y, s = 1) => g(x, y, s, 0, `<ellipse cy="-6" rx="130" ry="16" fill="${C.teal}"/>` + [0, 1, 2, 3].map((i) => `<rect x="${-92 + (i % 2) * 6}" y="${-36 - i * 25}" width="180" height="26" rx="13" fill="${i % 2 ? '#D9A43A' : '#C98A3A'}"/>`).join('') + `<path d="M-84 -122Q0 -144 86 -122Q92 -104 78 -100Q70 -96 70 -70Q62 -52 54 -70V-92Q20 -100 0 -92V-52Q-9 -34 -18 -52V-92Q-40 -98 -52 -92V-80Q-62 -64 -70 -80V-100Q-92 -104 -84 -122Z" fill="#7A3E17"/><rect x="-22" y="-146" width="44" height="26" rx="5" fill="${C.yellow}"/>`);
S.juice = (x, y, s = 1) => g(x, y, s, 0, `<path d="M14 -150L34 -200" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/><path d="M-40 -140H40L32 0H-32Z" fill="${C.glass}" opacity=".6"/><path d="M-37 -112H37L31 -5H-31Z" fill="#F08A2C"/><circle cx="-38" cy="-138" r="27" fill="#F08A2C"/><circle cx="-38" cy="-138" r="20" fill="${C.yellow}"/><path d="M-38 -158V-118M-58 -138H-18" stroke="#F08A2C" stroke-width="4"/>`);

// ---------- scenes: rules from title/description -> drawing ----------
// Each scene: k = regex tested on title (EN+FR) + description; pal = background/band pairs (variants);
// floor = [y, colour] extended under the drawing on cards; stars/snow = decorations for card edges;
// sides = colour that fills the card's left/right edges; mirror = can be flipped for variety.
const P = (bg, band) => ({ bg, band });
const SCENES = [
  { id: 'hockeysweater', k: /hockey sweater|chandail de hockey/i, pal: [P('#1F4E79', '#163A5B')], snow: true, floor: [600, C.glass],
    draw: (R) => S.snow(R, 18) + S.pines(R, 510, '#173C5E', 9, -300, 1100) + `<path d="M-400 70Q400 130 1200 70" stroke="${C.cream}" stroke-width="5" fill="none"/>` + S.hockeySweater(400, 104, 1.18) + S.clothespin(292, 100) + S.clothespin(508, 100) +
      `<rect x="-400" y="500" width="1600" height="160" fill="${C.glass}"/><rect x="-400" y="478" width="1600" height="34" fill="${C.cream}"/><rect x="-400" y="506" width="1600" height="8" fill="${C.yellow}"/><path d="M250 636q150 -24 300 -6M30 560q60 -12 130 -4" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>` +
      S.hockeyNet(665, 590, .95) + S.violin(150, 505, .88, -14, '#A0522D') + S.hockeyStick(60, 560, .86, 52) + S.skater(420, 616, .42, C.ink, C.red) + S.puck(535, 622, .7) + S.note(75, 170, .8, C.yellow) + S.note(700, 210, .8, C.cream) },
  { id: 'voiceofnature', k: /voice of nature/i, pal: [P(C.teal2, '#17504F')], floor: [530, '#1F5A3A'],
    draw: (R) => `<circle cx="400" cy="250" r="236" fill="${C.yellow}" opacity=".16"/><circle cx="400" cy="250" r="190" fill="${C.yellow}"/>` + S.mountains(530, ['#1D6163', '#195356', '#216B6C']) + `<rect x="-400" y="526" width="1600" height="140" fill="#1F5A3A"/><path d="M560 526Q500 546 600 566T560 660H800Q790 576 700 560T620 526Z" fill="${C.glass}"/>` +
      S.singingTree(330, 416, .62) + [[190, -14], [232, 10], [440, -10], [478, 14], [520, 4]].map(([x, r], i) => S.leaf(x, 574, .5, r, i % 2 ? '#2FA36B' : '#4E9445')).join('') +
      `<path d="M900 330Q740 300 590 330" stroke="#6B3E26" stroke-width="18" stroke-linecap="round" fill="none"/>` + S.leaf(740, 312, .6, 20, '#2FA36B') + S.leaf(770, 320, .6, 150, '#2FA36B') + S.songbird(650, 262, .95, C.orange, C.red, -1) +
      S.note(530, 130, .7, C.ink) + S.note(625, 110, .8, C.cream) + S.note(720, 130, .65, C.cream) + S.leaf(90, 330, .5, 60, C.orange) + S.leaf(130, 430, .5, 110, C.yellow) },
  { id: 'chrysalide', k: /chrysalide/i, pal: [P('#3A1F4D', '#2A1538')], stars: C.yellow, floor: [600, '#2A1538'],
    draw: (R) => sky(R, C.yellow, 8, 420) + S.spot(400, 0, 640, 610, '#FF7AA8') + `<path d="M-400 40Q-60 20 100 52T330 40" stroke="#6B3E26" stroke-width="20" stroke-linecap="round" fill="none"/>` + S.leaf(170, 52, .7, 165, '#2FA36B') + S.leaf(215, 56, .7, 30, '#2FA36B') + S.leaf(325, 40, .7, 80, C.green) + S.chrysalis(72, 82, .88) +
      `<rect x="-400" y="600" width="1600" height="60" fill="#2A1538"/><ellipse cx="400" cy="604" rx="230" ry="16" fill="#FF7AA8" opacity=".35"/>` + S.butterflyWings(400, 338, .9, C.orange, C.yellow, C.ink) +
      `<path d="M386 256Q368 172 318 150M414 256Q432 172 482 150" stroke="${C.cream}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="316" cy="148" r="11" fill="${C.yellow}"/><circle cx="484" cy="148" r="11" fill="${C.yellow}"/>` + S.mic(400, 408, .96, C.cream) +
      S.butterfly(690, 105, .2, C.teal, C.glass, 18) + S.butterfly(120, 520, .17, '#FF7AA8', C.cream, -16) + S.note(660, 560, .8, C.yellow) },
  { id: 'twoworlds', k: /nicolas no[eë]l/i, pal: [P('#1B2A5C', '#141F45')], snow: true, floor: [600, C.cream],
    draw: (R) => S.snow(R, 18) + S.pines(R, 604, '#24386F', 9, -300, 1100) + S.magicDoor(400, 600, 330, 540, `<rect x="200" y="0" width="400" height="640" fill="${C.orange}"/>` + S.sunburst(400, 330, 520, 16, C.yellow, .35) + S.planet(300, 190, 26, C.teal) + S.planet(500, 150, 18, C.cream) + star(400, 110, 22, C.cream) + star(325, 290, 13, C.yellow) + star(520, 250, 14, C.cream) +
        `<ellipse cx="290" cy="620" rx="190" ry="110" fill="${C.plum}"/><ellipse cx="530" cy="630" rx="190" ry="130" fill="#A83A5A"/>`) +
      `<rect x="-400" y="596" width="1600" height="70" fill="${C.cream}"/><path d="M235 596H565L640 660H160Z" fill="${C.yellow}" opacity=".5"/>` + S.fatherXmas(400, 618, 1) + S.child(130, 624, .95, C.teal, C.orange, 1) + S.child(680, 624, .85, C.yellow, C.red, -1) + star(70, 110, 18, C.yellow) + star(700, 90, 22, C.yellow) },
  { id: 'gospelbrunch', k: /gospel brunch|brunch gospel/i, pal: [P('#B5461A', '#6B2410')], floor: [600, C.cream],
    draw: (R) => S.sunburst(400, 300, 1500, 24, C.yellow, .22) + `<circle cx="400" cy="250" r="180" fill="${C.yellow}"/>` + S.choirSinger(190, 530, 1.05, C.teal, C.cream, '#8A5A3B', C.ink, 2) + S.choirSinger(610, 530, 1.05, C.teal, C.cream, '#5C3522', C.ink, 0) + S.choirSinger(400, 530, 1.2, C.plum, C.yellow, '#7A4A2E', C.ink, 1) +
      S.note(60, 150, .9, C.cream) + S.note(300, 90, .7, C.ink) + S.note(715, 120, .9, C.cream) + `<rect x="-400" y="530" width="1600" height="130" fill="${C.cream}"/><rect x="-400" y="530" width="1600" height="10" fill="#C9BFAE"/>` +
      S.pancakes(400, 622, .95) + S.mug(180, 618, .85, C.blue) + S.juice(610, 620, .85) },
  { id: 'bookofmormon', k: /book of mormon/i, pal: [P(C.orange, '#5A2016')], floor: [590, '#8A5A3B'],
    draw: (R) => S.setSun(430, 330, 190, C.yellow, C.orange) + `<path d="M-400 520Q-100 440 200 500T800 480T1200 500V660H-400Z" fill="#7A2E1E"/>` + S.acacia(645, 520, .86) + S.acacia(112, 500, .6, '#4A2418') +
      S.hut(160, 560, .9) + `<rect x="-400" y="550" width="1600" height="110" fill="#B5652A"/><rect x="-400" y="590" width="1600" height="70" fill="#8A5A3B"/>` +
      S.traveller(335, 612, .98, '#F0C9A8', '#6B3E26') + S.traveller(470, 612, .86, '#E0B08C', C.ink, -1, true) + S.bicycle(678, 615, .86, C.blue) },
  { id: 'gauthierdance', k: /gauthier dance/i, pal: [P('#1F1A3D', '#16122D')], stars: C.cream, floor: [600, '#4A3F78'],
    draw: (R) => sky(R, C.cream, 7, 200) + S.spot(400, 0, 760, 620, '#FF7AA8') + S.firework(130, 150, 88, C.yellow) + S.firework(675, 160, 88, '#FF7AA8') + S.firework(290, 66, 36, C.teal) + S.firework(540, 62, 34, C.orange) +
      S.smoke(R, 600, '#3A2E5A') + S.leaper(400, 390, 1.1, C.cream) + S.leaper(165, 548, .64, C.orange, -1, -6) + S.leaper(635, 548, .64, C.yellow, 1, 6) +
      S.smoke(R, 655, '#4A3F78', 11) + `<rect x="-400" y="620" width="1600" height="40" fill="#4A3F78"/>` },
  { id: 'deepstaria', k: /deepstaria/i, pal: [P('#0C2A35', '#081E27')], floor: [605, '#123B4A'],
    draw: (R) => S.spot(400, -40, 900, 700, C.glass) + S.bubbles(R, 20) + S.jellyfish(400, 250, 1.12, '#FF7AA8', C.plum) + S.jellyfish(120, 150, .36, C.teal, C.teal2, -12) + S.jellyfish(690, 130, .3, C.yellow, C.orange, 14) +
      `<path d="M-400 605Q-200 575 0 600T400 600T800 596T1200 605V660H-400Z" fill="#123B4A"/>` + S.dancer(190, 548, .95, C.cream, -1) + S.dancer(610, 548, .95, C.cream) },
  { id: 'viennawaltz', k: /salute to vienna|hommage à vienne/i, pal: [P('#1F49A6', '#173A85')], floor: [560, C.cream],
    draw: (R) => [130, 400, 670].map((x, i) => S.ballWindow(x, 560, 170, 430) + [S.firework(x, 240, 44, '#FF7AA8'), S.firework(x, 270, 50, C.yellow), S.firework(x, 240, 44, C.teal)][i] + S.windowBars(x, 560, 170, 430)).join('') +
      S.chandelier(400, 120, .8) + `<rect x="-400" y="560" width="1600" height="100" fill="${C.cream}"/><rect x="-400" y="552" width="1600" height="12" fill="${C.yellow}"/>` + Array.from({ length: 14 }, (_, i) => `<path d="M${-370 + i * 120} 610l60 -24l60 24l-60 24z" fill="#C9BFAE"/>`).join('') +
      S.waltzCouple(250, 622, 1.02, C.red) + S.waltzCouple(580, 622, 1.02, C.teal, -1) + S.note(125, 96, .6, C.cream) + S.note(665, 96, .6, C.cream) },
  { id: 'cirquemusic', k: /cirque du soleil/i, pal: [P(C.navy, '#121429'), P('#2B2140', '#211833')], stars: C.yellow, floor: [600, C.wine],
    draw: (R) => sky(R, C.yellow, 10, 260) + S.spot(400, 0, 640, 600, C.cream) + S.bigTop(400, 600, 1.05) + S.hoop(640, 200, 56) + S.hoop(160, 150, 40) +
      `<ellipse cx="400" cy="630" rx="700" ry="50" fill="${C.wine}"/><rect x="-400" y="600" width="1600" height="60" fill="${C.wine}"/><ellipse cx="400" cy="606" rx="560" ry="18" fill="${C.yellow}" opacity=".5"/>` +
      S.violin(150, 560, .72, -18) + S.trumpet(600, 520, .55, -24) + S.note(250, 300, .8, C.cream) + S.note(560, 110, .7, C.yellow) },
  { id: 'iberian', k: /lalo|ibéri|iberian/i, pal: [P('#7A2E1E', '#5A2016'), P(C.wine, '#3E0D18')], floor: [580, '#B5652A'],
    draw: (R) => S.sun(160, 140, 58) + S.tiles(580, '#B5652A', '#D98A4A') + S.fan(560, 330, .95, 12, C.red) + S.violin(300, 500, 1, -14, '#A0522D') + S.bow(330, 360, .6, 40) +
      S.castanets(640, 540, .9) + S.rose(470, 470, .55, C.red, 30) + S.note(700, 160, .8, C.cream) + S.note(110, 380, .7, C.yellow) },
  { id: 'metropolis', k: /metropolis/i, pal: [P('#1A2233', '#121827')], stars: C.cream, floor: [600, C.ink],
    draw: (R) => sky(R, C.cream, 7, 160) + S.searchlight(200, 600, -24, C.yellow) + S.searchlight(620, 600, 20, C.cream) +
      S.decoCity(R, 600, ['#3A4560', '#46546E', '#2C354B']) + `<rect x="-400" y="300" width="1600" height="14" fill="#5B6B86"/><rect x="-400" y="600" width="1600" height="60" fill="${C.ink}"/>` +
      S.filmStrip([[-60, 470], [880, 430]]) + S.filmReel(580, 480, 110) + S.violin(200, 560, .75, -22) + S.note(420, 150, .8, C.yellow) },
  { id: 'midnightmass', k: /messe de minuit|midnight mass/i, pal: [P(C.navy, '#121429')], stars: C.yellow, floor: [600, '#3B2A1A'],
    draw: (R) => sky(R, C.yellow, 12, 300) + S.gothicWall(600, '#4A4338', '#24263F') + star(400, 70, 26, C.yellow) + S.roseWindow(400, 220, 120) +
      `<rect x="-400" y="600" width="1600" height="60" fill="#3B2A1A"/>` + S.candles(400, 600, 5, .8) + S.violin(205, 520, .72, -16) + S.violin(595, 520, .72, 16, '#A0522D') + S.note(300, 380, .7, C.cream) + S.note(510, 400, .7, C.yellow) },
  { id: 'riverdance', k: /riverdance/i, pal: [P('#173F33', '#102E25'), P(C.navy, '#121429')], stars: C.yellow, floor: [590, '#6B3E26'], mirror: true,
    draw: (R) => sky(R, C.yellow, 6, 140) + S.spot(400, 0, 700, 590, C.cream) + S.stageBoards(590, '#8A5A3B', '#6B3E26') +
      S.bodhran(110, 220, .55, -12) + [[150, C.green], [300, C.teal], [450, C.green], [600, C.teal]].map(([x, d]) => S.irishDancer(x, 590, .85, C.ink, d, 1)).join('') + S.note(700, 160, .8, C.cream) + S.note(560, 110, .6, C.yellow) },
  { id: 'craftfair', k: /métiers d.art|craft fair/i, pal: [P(C.plum, '#6E2238'), P('#14323A', '#0E262C')], snow: true, floor: [600, C.cream], mirror: true,
    draw: (R) => S.snow(R, 14) + S.stringLights(-50, 850, 40, 30, [C.yellow, C.cream, C.orange]) + S.waves(420, '#2F6F9C', '#25597D') +
      S.quilt(80, 140, 200, 250, [C.yellow, C.teal, C.orange, C.cream]) + S.quilt(520, 160, 160, 200, [C.red, C.cream, C.blue, C.yellow]) +
      S.craftTable(-60, 860, 500) + S.vase(170, 500, .85, C.teal) + S.jug(350, 500, .9, C.orange) + S.bowl(500, 500, .8, C.yellow) + S.vase(640, 500, .6, C.blue, C.yellow) + S.yarn(740, 470, 30, C.red) +
      `<rect x="-400" y="592" width="1600" height="70" fill="${C.cream}"/>` },
  { id: 'outdoorrink', k: /esplanade tranquille/i, pal: [P('#173A5E', '#102A45')], snow: true, floor: [600, C.glass],
    draw: (R) => S.snow(R, 18) + S.stringLights(-50, 850, 60, 40, [C.yellow, C.red, C.teal, C.cream]) + `<g transform="translate(0 -150)">${S.skyline()}</g>` +
      `<rect x="-400" y="520" width="1600" height="140" fill="${C.glass}"/><rect x="-400" y="508" width="1600" height="16" fill="${C.cream}"/><rect x="-400" y="520" width="1600" height="6" fill="${C.red}"/>` +
      `<path d="M60 600q120 -30 260 -10M420 620q140 -20 300 0" stroke="#fff" stroke-width="5" fill="none" opacity=".7"/>` +
      S.skater(270, 600, .8, C.ink, C.red) + S.skater(520, 610, .7, C.navy, C.yellow, -1) + S.skate(680, 300, .55, 10, C.cream) + `<path d="M660 196L690 102L716 196" stroke="${C.cream}" stroke-width="5" fill="none"/>` },
  { id: 'cinderella', k: /cinderella|cendrillon/i, pal: [P(C.purple, '#211833')], stars: C.yellow, floor: [590, C.teal],
    draw: (R) => sky(R, C.yellow, 10, 300) + S.clock(560, 190, 150) + `<g transform="translate(0 -350)">${S.stairs(C.teal, C.teal2)}</g>` + S.pumpkin(680, 372, .9) + S.pointeShoe(160, 530) + `<path d="M470 330C440 400 420 450 400 470" fill="none" stroke="${C.yellow}" stroke-width="4" stroke-dasharray="2 16" stroke-linecap="round"/>` },
  { id: 'nutcracker', k: /nutcracker|casse-noisette/i, pal: [P('#14323A', '#0E262C')], snow: true, floor: [610, C.cream],
    draw: (R) => S.snow(R, 22) + S.tree(600, 600, 1.25) + S.nutcracker(250, 540, 1.25) + `<rect y="610" width="800" height="40" fill="${C.cream}"/>` },
  { id: 'rigoletto', k: /rigoletto/i, pal: [P(C.wine, '#3E0D18')], sides: C.red, floor: [640, '#3E0D18'],
    draw: () => S.curtains(C.red) + `<circle cx="400" cy="300" r="190" fill="${C.yellow}" opacity=".18"/>` + S.jesterHat(400, 420, 1.15) + S.crown(400, 150, .9) + S.dagger(560, 560, .9, 35) },
  { id: 'alice', k: /alice|wonderland|merveilles/i, pal: [P('#1F49A6', '#173A85')], stars: C.yellow, floor: [560, C.cream],
    draw: (R) => sky(R, C.yellow, 6, 200) + Array.from({ length: 9 }, (_, i) => `<rect x="${-100 + i * 120}" y="560" width="60" height="100" fill="${C.ink}"/>`).join('') + `<rect x="-400" y="560" width="1600" height="6" fill="${C.ink}"/>` + S.watch(400, 270, 150) + S.card(150, 200, .9, -20, 'heart') + S.card(660, 420, .8, 18, 'spade') + S.teacup(200, 540, .9, C.cream, -8) + S.teacup(610, 200, .6, C.yellow, 12) },
  { id: 'oz', k: /\boz\b|magicien d.oz/i, pal: [P('#1B5E4A', '#124536')], floor: [560, '#2FA36B'],
    draw: (R) => `<rect x="-400" y="560" width="1600" height="100" fill="#2FA36B"/>` + S.emeraldCity(560, 300, 1) + S.brickRoad() + S.tornado(170, 280, 1.1) + sky(R, C.yellow, 5, 160) },
  { id: 'petitprince', k: /petit prince|little prince/i, pal: [P(C.navy, '#121429')], stars: C.yellow,
    draw: (R) => sky(R, C.yellow, 16, 600) + S.planet(400, 470, 170, C.yellow) + S.rose(470, 270, .9, C.red, 8) + `<path d="M80 120L260 200" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>` + star(262, 202, 16, C.cream) + S.planet(660, 140, 40, C.teal) + S.planet(130, 380, 26, C.orange) },
  { id: 'rosenkavalier', k: /rosenkavalier/i, pal: [P('#3A2E5A', '#2A2142')], stars: C.cream,
    draw: (R) => S.chandelier(400, 210, 1.2) + S.rose(400, 380, 1.3, '#C9CDD4', -20) + S.bigNotes(R, 5, [C.yellow, C.cream]) },
  { id: 'chatterley', k: /chatterley/i, pal: [P('#2F5D3A', '#234A2D')], floor: [600, '#1F3F27'],
    draw: (R) => `<circle cx="600" cy="150" r="80" fill="${C.yellow}" opacity=".85"/>` + S.pines(R, 610, '#1F3F27', 9, -100, 900) + S.chalet(420, 600, .9, C.plum, C.cream) + S.rose(200, 430, .8, C.plum, -10) + Array.from({ length: 10 }, () => `<ellipse cx="${R() * 800}" cy="${R() * 450}" rx="14" ry="7" fill="${C.orange}" transform="rotate(${R() * 180})"/>`).join('') },
  { id: 'storyteller', k: /pellerin|conteur|storyteller/i, pal: [P(C.navy, '#121429')], stars: C.yellow, floor: [600, '#2B2F55'],
    draw: (R) => S.moon(620, 140, 70, C.navy) + sky(R, C.yellow, 8, 300) + S.pines(R, 600, '#2B2F55', 8, -100, 900) + S.book(400, 470, 1.2) + S.lantern(170, 560, 1.1) },
  { id: 'inkdance', k: /chouinard|michaux|contemporary dance|danse contemporaine/i, pal: [P(C.cream, C.ink)], mirror: true,
    draw: (R) => S.ink(R, 9) + S.dancer(300, 560, 1.2, C.ink) + S.dancer(560, 560, .95, C.orange, -1) },
  { id: 'rooftops', k: /heredis/i, pal: [P('#1A2233', '#121827')], stars: C.cream, floor: [600, '#0D121C'], mirror: true,
    draw: (R) => S.moon(560, 150, 90, '#1A2233') + S.spot(200, 0, 300, 600, C.yellow) + S.spot(640, 0, 260, 600, C.cream) + S.rooftops(R, 600, '#0D121C') + sky(R, C.cream, 6, 220) },
  { id: 'comefromaway', k: /come from away/i, pal: [P('#7FB7D6', '#2C5E7A')], floor: [560, '#2C5E7A'],
    draw: (R) => S.plane(260, 150, .8, -10) + S.plane(600, 260, .55, -14) + S.plane(150, 330, .4, -8) + S.houses(R, 520, [C.red, C.yellow, C.teal, C.blue, C.plum]) + S.waves(540, '#2C5E7A', '#1F4A62') },
  { id: 'tea', k: /christmas tea|\btea\b|\bthé\b/i, pal: [P(C.plum, '#6E2238')], snow: true, floor: [600, '#6E2238'],
    draw: (R) => S.snow(R, 18) + S.teapot(360, 520, 1.3, C.teal) + S.teacup(620, 590, 1, C.cream, 6) + S.teacup(130, 600, .8, C.yellow, -6) + `<rect x="-400" y="600" width="1600" height="60" fill="#6E2238"/>` },
  { id: 'drum', k: /parapapam/i, pal: [P('#1F6FB2', '#17528A')], stars: C.yellow,
    draw: (R) => S.confetti(R, 40, [C.yellow, C.cream, C.orange, C.teal]) + S.drum(400, 520, 1.3) + star(150, 150, 40, C.yellow) + star(660, 120, 30, C.cream) + S.bigNotes(R, 3, [C.cream]) },
  { id: 'holidayshow', k: /québec issime|quebec issime|décembre signé/i, pal: [P(C.wine, '#3E0D18')], sides: C.red, snow: true, floor: [600, '#3E0D18'],
    draw: (R) => S.curtains(C.red) + S.spot(400, 0, 500, 620, C.yellow) + S.snow(R, 16) + S.dancer(330, 600, .9, C.cream) + S.dancer(480, 600, .9, C.yellow, -1) + `<rect x="-400" y="600" width="1600" height="60" fill="#3E0D18"/>` },
  { id: 'filmconcert', k: /in concert|ciné-concert|film concert/i, pal: [P('#20263A', '#151A29')], stars: C.yellow, floor: [610, C.ink],
    draw: (R) => S.screen(150, 60, 500, 260, S.mountains(260, ['#5B6B86', '#46546E', '#6E7F9C'], 0, 500) + `<circle cx="380" cy="70" r="30" fill="${C.yellow}"/>`) + S.violin(200, 560, .8, -25) + S.violin(600, 560, .8, 25) + S.bigNotes(R, 3, [C.yellow]) + `<rect x="-400" y="610" width="1600" height="50" fill="${C.ink}"/>` },
  { id: 'jazztrio', k: /taurey|jazz trio|trio jazz/i, pal: [P('#14323A', '#0E262C')], snow: true, floor: [600, C.ink],
    draw: (R) => S.snow(R, 18) + S.piano(120, 470, 560, 120, 14) + S.violin(620, 400, 1.05, 14, '#7A3E17') + S.bigNotes(R, 4, [C.yellow, C.cream]) },
  { id: 'symphholiday', k: /charlie brown/i, pal: [P('#1F49A6', '#173A85')], snow: true, floor: [610, C.cream],
    draw: (R) => S.snow(R, 24) + S.violin(250, 470, 1, -18) + S.bow(420, 300, .7, 30) + S.gift(560, 600, 120, C.red) + S.gift(660, 600, 80, C.green, C.cream) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.cream}"/>` },
  { id: 'trad', k: /vent du nord|\btrad\b|folklore/i, pal: [P('#7A2E1E', '#5A2016')], snow: true, floor: [600, C.cream],
    draw: (R) => S.swirl(400, 150, 1.4) + S.swirl(400, 260, 1.1) + S.snow(R, 14) + S.violin(400, 470, 1.1, 0) + S.bow(400, 420, .8, -40) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.cream}"/>` },
  { id: 'bigband', k: /big band/i, pal: [P(C.ink, '#0B0C0F')], stars: C.yellow, floor: [610, '#0B0C0F'],
    draw: (R) => S.spot(400, 0, 520, 620, C.yellow) + S.trumpet(170, 330, .9, -35) + `<g transform="translate(800 0) scale(-1 1)">${S.trumpet(170, 330, .9, -35)}</g>` + S.mic(400, 400, 1.1) + sky(R, C.yellow, 8, 240) },
  { id: 'swing', k: /swing|holly cole/i, pal: [P('#123B4A', '#0C2A35')], snow: true, floor: [610, C.ink],
    draw: (R) => S.snow(R, 16) + S.piano(80, 500, 420, 100, 10) + S.mic(600, 390, 1.1, C.yellow) + S.bigNotes(R, 3, [C.cream, C.yellow]) },
  { id: 'duet', k: /wainwright|winter harmonies/i, pal: [P('#4A3B6B', '#372B52')], snow: true, floor: [600, C.ink],
    draw: (R) => S.snow(R, 18) + S.mic(260, 380, 1) + S.mic(540, 380, 1, C.yellow) + S.bigNotes(R, 2, [C.cream]) + `<path d="M310 200q90 -60 180 0" stroke="${C.cream}" stroke-width="6" fill="none" stroke-dasharray="4 14" stroke-linecap="round"/>` },
  { id: 'tenor', k: /bocelli|tenor|ténor/i, pal: [P('#3A0F1C', '#280A13')], floor: [600, '#280A13'],
    draw: (R) => S.spot(400, 0, 560, 620, C.cream) + S.mic(400, 380, 1.1, C.yellow) + S.rose(170, 540, .7, C.red, -40) + S.rose(630, 550, .7, C.red, 40) + S.rose(520, 590, .5, C.plum, 70) + `<rect x="-400" y="600" width="1600" height="60" fill="#280A13"/>` },
  { id: 'orchholiday', k: /holiday melodies|airs de fêtes|holiday concert|concert des fêtes/i, pal: [P(C.green, '#165C3B')], snow: true, floor: [610, C.cream],
    draw: (R) => S.snow(R, 18) + `<path d="M-400 40Q400 140 1200 40" stroke="${C.cream}" stroke-width="5" fill="none"/>` + [120, 260, 400, 540, 680].map((x, i) => `<path d="M${x} ${60 + i % 2 * 30}v40" stroke="${C.cream}" stroke-width="3"/><circle cx="${x}" cy="${120 + i % 2 * 30}" r="26" fill="${[C.red, C.yellow, C.cream][i % 3]}"/>`).join('') + S.violin(270, 520, 1, -20) + S.trumpet(560, 420, .9, -20) + `<rect x="-400" y="610" width="1600" height="50" fill="${C.cream}"/>` },
  { id: 'crypt', k: /crypt|crypte/i, pal: [P('#2A2622', '#1C1916')], floor: [620, '#1C1916'],
    draw: (R) => S.arches(620, 5, '#6B5A48', '#3A332C') + S.candles(400, 620, 5, 1.1) + star(400, 120, 30, C.yellow) },
  { id: 'messiah', k: /messiah|messie/i, pal: [P('#14323A', '#0E262C')], stars: C.yellow, floor: [640, '#0E262C'],
    draw: (R) => sky(R, C.yellow, 6, 200) + S.arch(250, 90, 300, 460, [C.blue, C.yellow, C.plum, C.teal, C.orange]) + S.candles(400, 640, 5, 1) + S.trumpet(140, 260, .8, -25) + `<g transform="translate(800 0) scale(-1 1)">${S.trumpet(140, 260, .8, -25)}</g>` },
  { id: 'oratorio', k: /oratorio|oratorio de noël/i, pal: [P('#3B2A1A', '#2A1E12')], stars: C.yellow, floor: [600, '#2A1E12'],
    draw: (R) => S.organ(160, 520, 480, 380, C.yellow) + S.candles(400, 600, 7, .8) + star(400, 70, 36, C.cream) + sky(R, C.yellow, 5, 120) },
  { id: 'basilica', k: /basilica|basilique/i, pal: [P('#1F3A6B', '#162B52')], stars: C.yellow, snow: true, floor: [610, C.cream],
    draw: (R) => sky(R, C.yellow, 8, 160) + S.facade(400, 610, 1.05) + S.snow(R, 10) + S.bigNotes(R, 2, [C.yellow]) + `<rect x="-400" y="610" width="1600" height="50" fill="${C.cream}"/>` },
  { id: 'organ', k: /organ|orgue|latry/i, pal: [P('#2B2140', '#211833')], stars: C.yellow, floor: [600, '#3B2A1A'],
    draw: (R) => S.organ(90, 600, 620, 520, '#D9A43A') + S.bigNotes(R, 3, [C.cream]) },
  { id: 'bach', k: /\bbach\b/i, pal: [P('#4A2E1E', '#362116')], stars: C.yellow,
    draw: (R) => S.staff(200, C.cream) + S.staff(420, C.cream) + [140, 260, 380, 500, 620].map((x, i) => S.note(x, 260 + (i % 3) * 22, .9, i % 2 ? C.yellow : C.cream)).join('') + [180, 330, 480, 630].map((x, i) => S.note(x, 480 - (i % 2) * 22, .8, C.cream)).join('') + S.candles(400, 640, 3, .8) },
  { id: 'singalong', k: /sing-along|chant collectif|choir! choir/i, pal: [P(C.blue, '#17528A')], floor: [660, '#17528A'],
    draw: (R) => S.bubble(60, 80, 300, 110, C.yellow) + S.bubble(420, 60, 320, 120, C.cream, -1) + S.bubble(220, 230, 360, 110, C.orange) + S.note(150, 420, 1.1) + S.note(620, 400, 1.3, C.yellow) + S.note(420, 470, .9) + S.heads(R, 7, 640, [C.ink, C.plum, C.teal, C.orange]) },
  { id: 'chapel', k: /chapel|chapelle|choralies|choral/i, pal: [P('#1F3A6B', '#162B52')], snow: true, floor: [600, C.cream],
    draw: (R) => S.snow(R, 22) + S.chapel(330, 600, 1) + S.mug(620, 600, .9) + S.bigNotes(R, 2, [C.yellow]) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.cream}"/>` },
  { id: 'metal', k: /metal|métal/i, pal: [P('#1A0E0E', '#100808')], floor: [610, '#100808'],
    draw: (R) => S.flames(R, 620) + S.guitar(400, 520, .95, -18) + S.bolt(140, 180, 1.3, C.yellow) + S.bolt(670, 200, 1, C.cream) },
  { id: 'rock', k: /\brock\b|indie|punk|band\b/i, pal: [P(C.ink, '#0B0C0F')], floor: [640, '#0B0C0F'],
    draw: () => `<path d="M400 0L120 640H680Z" fill="${C.yellow}" opacity=".10"/><path d="M150 0L20 640H300Z" fill="${C.orange}" opacity=".12"/><path d="M650 0L500 640H780Z" fill="${C.teal}" opacity=".12"/>` + S.amp(620, 640, 1.05) + S.guitar(330, 530, .95, 24) + S.bolt(150, 200, 1.2) + S.bolt(690, 200, .8, C.orange) },
  { id: 'jazzclub', k: /jazz club|dièse onze|basement jazz/i, pal: [P(C.navy, '#121429')], stars: C.yellow,
    draw: (R) => sky(R, C.yellow, 6, 250) + S.moon(640, 140, 70, C.navy) + S.neon(250, 170, 'jazz', '#FF7AA8') + S.sax(470, 560, 1.15) + S.note(170, 470, 1, C.teal) + S.note(680, 430, .9, C.cream) },
  { id: 'jazz57', k: /jazz|5 à 7|after-work/i, pal: [P('#123B4A', '#0C2A35'), P(C.plum, '#6E2238')], stars: C.yellow, floor: [620, C.ink],
    draw: (R) => sky(R, C.yellow, 5, 200) + S.violin(260, 470, 1.35, -12, '#7A3E17') + S.cocktail(560, 600, 1.1) + S.cocktail(670, 610, .8, C.yellow) + S.bigNotes(R, 2, [C.cream]) },
  { id: 'newyear', k: /new year|nouvel an|réveillon|grand minuit/i, pal: [P(C.navy, '#121429')], stars: C.yellow, floor: [655, C.green],
    draw: () => S.firework(220, 180, 110, C.yellow) + S.firework(560, 140, 90, C.orange) + S.firework(640, 360, 70, C.teal) + S.firework(160, 400, 60, '#FF7AA8') + S.skyline() },
  { id: 'soundart', k: /sound-art|sound art|art sonore|mossbed/i, pal: [P('#1F3A2E', '#152A21')], floor: [560, '#2F6B33'],
    draw: (R) => S.soundWaves(400, 320, C.yellow, 6) + S.moss(R, 600) + sky(R, C.cream, 5, 150) },
  { id: 'santa', k: /santa|père noël|pere noel/i, pal: [P(C.red, '#8A0F14')], snow: true, floor: [600, C.cream],
    draw: (R) => S.snow(R, 18) + S.carousel(400, 600, 1.15) + S.gift(110, 600, 110, C.green, C.cream) + S.gift(690, 600, 120, C.blue) + S.gift(620, 600, 70, C.yellow, C.red) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.cream}"/>` },
  { id: 'lights', k: /light|lumière|lumino|illumin/i, pal: [P(C.navy, '#121429')], snow: true, floor: [600, C.cream],
    draw: (R) => S.lights(R, 9) + S.snow(R, 10) + `<rect y="600" width="800" height="50" fill="${C.cream}"/>` },
  { id: 'canal', k: /atwater|canal/i, pal: [P('#173A5E', '#102A45')], snow: true, floor: [560, '#2F6F9C'],
    draw: (R) => S.snow(R, 14) + S.stringLights(-50, 850, 70, 40, [C.yellow, C.red, C.teal, C.cream]) + S.chalet(230, 520, .9) + S.chalet(560, 520, .9, C.green, '#A0703F') + `<rect x="-400" y="520" width="1600" height="16" fill="${C.cream}"/>` + S.waves(560, '#2F6F9C', '#25597D') },
  { id: 'parkxmas', k: /in the park|dans le parc|parc la fontaine/i, pal: [P('#14323A', '#0E262C')], snow: true, floor: [600, C.cream],
    draw: (R) => S.snow(R, 16) + S.pines(R, 600, '#1F6B4A', 7, -100, 900) + S.stringLights(-50, 850, 60, 50, [C.yellow, C.orange, C.cream]) + S.chalet(400, 600, 1, C.orange) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.cream}"/>` },
  { id: 'market', k: /market|marché|village/i, pal: [P('#2B2140', '#211833'), P('#14323A', '#0E262C')], snow: true, floor: [600, C.cream], mirror: true,
    draw: (R) => S.snow(R, 16) + S.stringLights(-50, 850, 80, 40, [C.yellow, C.red, C.teal, C.cream]) + S.chalet(170, 600, .9) + S.chalet(420, 600, .9, C.green, '#A0703F') + S.tree(660, 600, .9) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.cream}"/>` },
  { id: 'trivia', k: /trivia|quiz/i, pal: [P('#1F6FB2', '#17528A'), P(C.plum, '#6E2238')], mirror: true, floor: [620, C.ink],
    draw: (R) => S.qmark(220, 330, 300, C.yellow, -12) + S.qmark(560, 300, 220, C.cream, 10) + S.qmark(400, 160, 120, C.orange) + S.beer(160, 620, 1) + S.beer(660, 620, .9) + S.bubble(300, 420, 220, 80, C.cream) },
  // ---- festivals: one drawing for the whole festival. `fest` = the festival's id in events.json; the festival's poster
  // and every show of that festival use it (different colours per show). k never matches other events. ----
  { id: 'jazzfest', fest: 'jazzfest-2027', k: /$^/, pal: [P(C.navy, '#121429'), P('#2B2140', '#211833'), P('#123B4A', '#0C2A35')], stars: C.yellow, floor: [600, C.ink],
    draw: (R) => sky(R, C.yellow, 9, 150) + S.stringLights(-40, 840, 30, 34, [C.yellow, C.orange, C.teal, C.cream, '#FF7AA8']) +
      S.beam(210, 140, 40, 380, 600, C.yellow) + S.beam(590, 140, 420, 760, 600, '#FF7AA8') + S.beam(400, 140, 260, 540, 600, C.cream) +
      S.truss(70, 730, 110, 600) + `<rect x="70" y="520" width="660" height="80" fill="#2A2D35"/><rect x="70" y="520" width="660" height="10" fill="${C.orange}"/>` +
      S.doubleBass(270, 455, .78, -8) + S.sax(500, 505, .95) + S.trumpet(640, 330, .55, -28) + S.note(560, 220, .9, C.cream) + S.note(150, 250, .8, C.teal) +
      S.crowd(R, 9, 642, [C.ink, '#2A2D35', '#1F2330']) },
  { id: 'igloofest', fest: 'igloofest-2027', k: /$^/, pal: [P('#1F1A3D', '#16122D'), P(C.navy, '#121429')], snow: true, floor: [600, '#DCE8F0'],
    draw: (R) => S.lasers(400, 330, ['#FF7AA8', C.teal, C.yellow, '#7FD4FF'], 9) + S.snow(R, 18) + S.igloo(400, 520, 1.05) + S.djDeck(400, 560, .8) +
      `<rect x="-400" y="580" width="1600" height="80" fill="#DCE8F0"/>` + S.crowd(R, 9, 640, ['#2B2F55', '#3A2E5A', '#4A3F78'], [C.red, C.teal, C.yellow, C.orange, '#FF7AA8']) },
  { id: 'francos', fest: 'francos-2027', k: /$^/, pal: [P(C.plum, '#6E2238'), P('#7A2E1E', '#5A2016'), P('#3A2E5A', '#2A2142')], stars: C.yellow, floor: [600, C.ink], mirror: true,
    draw: (R) => sky(R, C.yellow, 6, 120) + S.setSun(400, 330, 170, C.yellow, 'rgba(0,0,0,.22)') + S.bunting(-40, 840, 30, 40, [C.blue, C.cream, C.yellow, C.cream]) +
      S.bubble(24, 250, 124, 64, C.cream) + S.note(84, 302, .36, C.plum) + S.bubble(570, 120, 160, 74, C.yellow, -1) + S.note(640, 182, .42, C.ink) + S.bubble(600, 250, 110, 56, C.teal) +
      `<rect x="40" y="510" width="720" height="90" fill="#2A2D35"/><rect x="40" y="510" width="720" height="10" fill="${C.yellow}"/>` + S.spot(400, 0, 300, 520, C.cream) +
      S.folkGuitar(200, 400, .62, -16) + S.mic(400, 340, .95, C.yellow) + S.accordion(610, 430, .62, 8, C.blue) +
      S.crowd(R, 9, 642, [C.ink, '#2A2D35', '#1F2330']) },
  { id: 'enlumiere', fest: 'enlumiere-2027', k: /$^/, pal: [P(C.navy, '#121429'), P('#1F1A3D', '#16122D'), P('#14323A', '#0E262C')], snow: true, floor: [600, C.cream],
    draw: (R) => S.snow(R, 18) + S.zipline(-20, 30, 820, 140, .85, C.orange) + S.ferrisWheel(250, 300, 190, .95) +
      S.lightArch(560, 600, 300, 380, '#FF7AA8') + S.lightArch(560, 600, 230, 310, C.yellow) + S.lightArch(560, 600, 160, 240, '#7FD4FF') +
      `<rect x="-400" y="590" width="1600" height="70" fill="${C.cream}"/><ellipse cx="560" cy="596" rx="190" ry="10" fill="${C.yellow}" opacity=".4"/>` +
      S.crowd(R, 9, 650, ['#2B2F55', '#3A2E5A', '#1F2330'], [C.orange, C.teal, C.cream, C.red]) },
  // ---- general genres (used when nothing more specific matches) ----
  { id: 'ballet', k: /ballet/i, pal: [P(C.purple, '#211833'), P('#3A2E5A', '#2A2142')], stars: C.yellow, floor: [600, C.teal], mirror: true,
    draw: (R) => sky(R, C.yellow, 10, 400) + S.spot(400, 0, 460, 620, C.cream) + S.pointeShoe(260, 590, 1.4) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.teal}"/>` },
  { id: 'opera', k: /opera|opéra/i, pal: [P(C.wine, '#3E0D18'), P('#3A2E5A', '#2A2142')], sides: C.red, floor: [620, '#3E0D18'],
    draw: () => S.curtains(C.red) + S.chandelier(400, 200, 1) + S.masks(400, 470, 1) },
  { id: 'theatre', k: /theatre|théâtre|comedy|comédie|musical|play\b|pièce|spectacle|show/i, pal: [P(C.wine, '#3E0D18'), P(C.plum, '#6E2238'), P('#2B2140', '#211833')], sides: C.red, floor: [620, '#3E0D18'],
    draw: () => S.curtains(C.red) + S.spot(400, 60, 420, 560, C.yellow) + S.masks(400, 460, 1.1) },
  { id: 'orchestra', k: /orchestra|orchestre|symphon|concert|quartet|quatuor|piano|recital/i, pal: [P('#14323A', '#0E262C'), P('#1F49A6', '#173A85'), P(C.plum, '#6E2238')], stars: C.yellow, mirror: true,
    draw: (R) => sky(R, C.yellow, 6, 200) + S.violin(300, 470, 1.15, -18) + S.bow(470, 300, .7, 32) + S.bigNotes(R, 4, [C.cream, C.yellow]) },
  { id: 'dance', k: /dance party|dj\b|club|disco|danse/i, pal: [P('#2B2140', '#211833'), P(C.navy, '#121429')], floor: [620, C.ink],
    draw: (R) => S.discoBall(400, 220, 110) + S.confetti(R, 30, [C.yellow, '#FF7AA8', C.teal, C.cream]) + S.heads(R, 7, 660, [C.ink, C.plum, C.teal]) },
  // ---- category fallbacks (the event goes to needs-art.json) ----
  { id: 'free', cat: 'free', k: /$^/, pal: [P(C.yellow, '#B7791F'), P(C.teal, C.teal2), P(C.green, '#165C3B')], floor: [600, C.green], mirror: true, fallback: true,
    draw: (R) => S.confetti(R, 30, [C.orange, C.cream, C.plum, C.blue]) + star(400, 280, 120, C.cream) + `<rect x="-400" y="600" width="1600" height="60" fill="${C.green}"/>` },
  { id: 'shows', cat: 'shows', k: /$^/, pal: [P(C.wine, '#3E0D18'), P(C.plum, '#6E2238')], sides: C.red, floor: [620, '#3E0D18'], fallback: true,
    draw: () => S.curtains(C.red) + S.spot(400, 60, 420, 560, C.yellow) + S.masks(400, 460, 1.1) },
  { id: 'music', cat: 'music', k: /$^/, pal: [P('#14323A', '#0E262C'), P('#1F49A6', '#173A85')], stars: C.yellow, mirror: true, fallback: true,
    draw: (R) => sky(R, C.yellow, 6, 200) + S.bigNotes(R, 7, [C.cream, C.yellow, C.teal]) + S.staff(420, C.cream) },
  { id: 'nights', cat: 'nights', k: /$^/, pal: [P(C.navy, '#121429'), P('#2B2140', '#211833')], stars: C.yellow, floor: [600, '#2B2F55'], mirror: true, fallback: true,
    draw: (R) => S.moon(620, 140, 70, C.navy) + sky(R, C.yellow, 8, 300) + S.rooftops(R, 600, '#2B2F55') + S.cocktail(400, 560, 1.2) },
];
const text = (e) => [e.title.en, e.title.fr, e.desc.en, e.desc.fr].join(' ');
const festScene = (e) => { const f = e.festival || e.festivalId; return f ? SCENES.find((s) => s.fest === f) : null; };
const sceneFor = (e) => festScene(e) || SCENES.find((s) => !s.fallback && !s.fest && s.k.test(text(e))) || SCENES.find((s) => s.cat === e.category) || SCENES.find((s) => s.cat === 'music');

// ---------- variants: every event gets its own combination (scene + colours + mirror) ----------
// Events that still need their own hand-drawn art: no scene matches them (category fallback), or the scene that
// matches is already used by an earlier event (they get a colour variant of it until new art is drawn).
function needsArt(events) {
  const taken = {}, out = [];
  const order = [...events].sort((a, b) => (a.added || '').localeCompare(b.added || '') || a.id.localeCompare(b.id));
  for (const e of order) {
    const sc = sceneFor(e), item = { id: e.id, title: e.title.en, category: e.category, scene: sc.id };
    if (e.festival && !e.isFest && festScene(e)) continue; // a festival's shows share the festival's own drawing (by design)
    if (e.isFest && !festScene(e)) { out.push({ ...item, reason: `festival "${e.festivalId}" has no drawing yet: add a scene with fest: '${e.festivalId}'` }); continue; }
    if (sc.fallback) out.push({ ...item, reason: 'no matching scene' });
    else if (taken[sc.id]) out.push({ ...item, reason: `shares the "${sc.id}" scene with ${taken[sc.id]}` });
    else taken[sc.id] = e.id;
  }
  return out;
}
function variants(sc) { const out = []; sc.pal.forEach((_, i) => { out.push({ pal: i, flip: false }); if (sc.mirror) out.push({ pal: i, flip: true }); }); return out; }
function assignVariants(events) {
  const used = new Set(), out = {};
  const order = [...events].sort((a, b) => (a.added || '').localeCompare(b.added || '') || a.id.localeCompare(b.id));
  for (const e of order) {
    const sc = sceneFor(e), vs = variants(sc), start = parseInt(crypto.createHash('md5').update(e.id).digest('hex').slice(0, 6), 16) % vs.length;
    let pick = null; for (let i = 0; i < vs.length; i++) { const v = vs[(start + i) % vs.length]; if (!used.has(sc.id + v.pal + v.flip)) { pick = v; break; } }
    pick = pick || vs[start]; used.add(sc.id + pick.pal + pick.flip); // a shared scene still gets its own stars/snow/confetti from the event's name
    out[e.id] = { sc, v: pick };
  }
  return out;
}

// ---------- drawings ----------
function art(e, a) { const R = rng(e.id), body = a.sc.draw(R); return a.v.flip ? `<g transform="translate(800 0) scale(-1 1)">${body}</g>` : body; }
function wideSky(R, color, n = 40) { let s = ''; for (let i = 0; i < n; i++) { const x = -1400 + R() * 3600, y = -500 + R() * 1000; if (x > 0 && x < 800 && y > 0) continue; s += R() < .4 ? star(x, y, 10 + R() * 12, color) : `<circle cx="${x}" cy="${y}" r="${3 + R() * 3}" fill="${color}"/>`; } return s; }
// Card drawing: the whole scene fitted into any card shape; background, floor and decorations extend to the edges.
function cardSvg(e, a) {
  const sc = a.sc, pal = sc.pal[a.v.pal], R2 = rng(e.id + '-card');
  let ext = `<rect x="-3000" y="-3000" width="6800" height="6650" fill="${pal.bg}"/>`;
  if (sc.stars) ext += wideSky(R2, sc.stars);
  if (sc.snow) ext += [[-800, 0], [800, 0], [-800, -600], [0, -600], [800, -600]].map(([dx, dy]) => `<g transform="translate(${dx} ${dy})">${S.snow(R2, 20)}</g>`).join('');
  if (sc.sides) ext += `<rect x="-3000" y="-3000" width="3000" height="6650" fill="${sc.sides}"/><rect x="800" y="-3000" width="3000" height="6650" fill="${sc.sides}"/><rect x="-3000" y="-3000" width="6800" height="3060" fill="${sc.sides}"/>`;
  if (sc.floor) ext += `<rect x="-3000" y="${sc.floor[0]}" width="6800" height="3000" fill="${sc.floor[1]}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 650" preserveAspectRatio="xMidYMid meet">${ext}${art(e, a)}</svg>`;
}

// ---------- poster + story templates ----------
const GOOD = { free: 1, best: 1, promo: 1, value: 1 };
const TAG = { en: { free: 'Free', best: 'Best deal', promo: 'Promotion', value: 'Great value', popular: 'Popular', unique: 'Unique', selling: 'Selling fast', onenight: 'One night only', soldout: 'Sold out' },
  fr: { free: 'Gratuit', best: 'Meilleure offre', promo: 'Promotion', value: 'Bon rapport qualité-prix', popular: 'Populaire', unique: 'Unique', selling: 'Part vite', onenight: 'Un seul soir', soldout: 'Complet' } };
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LOGO = '<svg viewBox="8 26 84 48" class="logo"><path d="M14 30h72v12a8 8 0 0 0 0 16v12H14V58a8 8 0 0 0 0-16z" fill="#C2410C"/><path d="M50 36c-7 0-12 5-12 11 0 8 12 19 12 19s12-11 12-19c0-6-5-11-12-11z" fill="#FFFFFF"/><circle cx="50" cy="47" r="4.5" fill="#C2410C"/></svg>';
const font = (f) => 'file://' + path.join(FONTS, f);
// Layout: the logo line (logo · Bon Plan MTL · address) is always at the same distance from the bottom.
// Above it, the text sits in the same places on every poster (title · other-language title · date & place ·
// deal & price). When an event has a lot of text, the text block grows upward into the picture — only as much
// as needed — instead of squeezing the letters.
const CSS = `@font-face{font-family:Lora;src:url("${font('Lora-Variable.ttf')}");font-weight:400 700}
@font-face{font-family:Inter;src:url("${font('Inter-Medium.otf')}");font-weight:500}@font-face{font-family:Inter;src:url("${font('Inter-Bold.otf')}");font-weight:700}@font-face{font-family:Inter;src:url("${font('Inter-ExtraBold.otf')}");font-weight:800}
*{box-sizing:border-box}body{margin:0}.p{position:relative;overflow:hidden;font-family:Inter;color:${C.cream}}.p>.art{position:absolute;left:0;top:0;overflow:hidden}
.band{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;padding:var(--top) var(--pad) var(--foot)}
.t{font-family:Lora,serif;font-weight:700;line-height:1.04;display:flex;align-items:flex-end}
.t span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fr,.info{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fr{font-family:Lora,serif;font-style:italic;font-weight:500;color:${C.yellow}}
.info{font-weight:500;opacity:.9}
.row{display:flex;flex-wrap:wrap;column-gap:.6em;row-gap:.25em;align-items:center}.row .price{font-weight:800}
.chip{flex-shrink:0;font-weight:800;color:#fff;border-radius:.45em;padding:.25em .55em;text-transform:uppercase;font-size:.78em}.sold{color:#FF6B6B}
.brand{position:absolute;left:var(--pad);right:var(--pad);bottom:var(--bb);display:flex;align-items:center;gap:12px;font-weight:700;opacity:.92;border-top:2px solid rgba(242,237,228,.22);padding-top:var(--bt)}.brand small{margin-left:auto;font-weight:500;opacity:.8}
.poster{--pad:52px;--top:26px;--foot:56px;--bb:6px;--bt:12px;width:800px;height:1000px}.poster .art{width:800px;height:650px}.poster .band{min-height:350px}
.poster .t{min-height:138px;font-size:64px}.poster .fr{min-height:40px;margin-top:6px;font-size:28px;line-height:40px}
.poster .info{min-height:34px;margin-top:4px;font-size:23px;line-height:34px}.poster .row{min-height:40px;margin-top:6px;font-size:24px;line-height:1.3}
.poster .brand{height:44px;font-size:19px}.poster .logo{width:50px;height:28px}.poster .brand small{display:none}
.story{--pad:72px;--top:50px;--foot:160px;--bb:18px;--bt:22px;width:1080px;height:1920px}.story .art{width:1080px;height:1250px}.story .band{min-height:670px}
.story .t{min-height:236px;font-size:104px}.story .fr{min-height:62px;margin-top:12px;font-size:44px;line-height:62px}
.story .info{min-height:52px;margin-top:18px;font-size:36px;line-height:52px}.story .row{min-height:62px;margin-top:18px;font-size:38px;line-height:1.3}
.story .brand{height:96px;font-size:32px}.story .logo{width:80px;height:46px}.story .brand small{font-size:28px}`;
function textBand(e, pal, lang, showLink) {
  const L = (o) => (o && (o[lang] || o.en)) || '';
  const other = lang === 'fr' ? e.title.en : e.title.fr;
  const sub = other && other !== L(e.title) ? esc(other) : '';
  const tag = e.tag || (e.min === 0 ? 'free' : null);
  const tc = tag === 'soldout' ? '#C62828' : GOOD[tag] ? C.green : C.orange;
  const price = esc(L(e.price)).replace(/(sold out|complets?|full)/gi, '<span class="sold">$1</span>');
  return `<div class="band" style="background:${pal.band}">
  <div class="t"><span>${esc(L(e.title))}</span></div>
  <div class="fr">${sub}</div>
  <div class="info">${esc(L(e.when))} · ${esc(e.where)}</div>
  <div class="row">${tag ? `<span class="chip" style="background:${tc}">${esc(TAG[lang][tag] || '')}</span>` : ''}<span class="price">${price}</span></div>
  <div class="brand">${LOGO}Bon Plan MTL${showLink ? `<small>bonplanmtl.pages.dev/e/${esc(e.id)}</small>` : ''}</div></div>`;
}
// Only very long titles (more than 3 lines) get slightly smaller letters; everything else keeps its size.
const FIT = () => {
  const t = document.querySelector('.t'), ts = t.querySelector('span');
  let f = parseFloat(getComputedStyle(t).fontSize); const min = f * .78;
  const lines = () => Math.round(ts.scrollHeight / (f * 1.04));
  while (lines() > 3 && f > min) { f -= 1; t.style.fontSize = f + 'px'; }
};
const head = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>`;
const posterHtml = (e, a) => { const pal = a.sc.pal[a.v.pal]; return `${head}<div class="p poster" style="background:${pal.bg}"><div class="art"><svg viewBox="0 0 800 650" width="800" height="650"><rect x="-10" y="-10" width="820" height="680" fill="${pal.bg}"/>${art(e, a)}</svg></div>${textBand(e, pal, 'en', false)}</div></body></html>`; };
// Story: the drawing sits at the bottom of its area (on its floor); the sky/background fills the space above.
const storyHtml = (e, a) => { const pal = a.sc.pal[a.v.pal]; const svg = cardSvg(e, a).replace('preserveAspectRatio="xMidYMid meet"', 'preserveAspectRatio="xMidYMax meet" width="1080" height="1250"'); return `${head}<div class="p story" style="background:${pal.band}"><div class="art">${svg}</div>${textBand(e, pal, 'en', true)}</div></body></html>`; };

// ---------- run ----------
const activeEvents = (data) => { const keepFrom = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10); return data.events.filter((e) => !(e.end && e.end < keepFrom)); };
// Each festival also gets a poster of its own (posters/fest-<festival id>.jpg) for its festival page and shared links.
const MO = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'] };
function festDates(f, lang) {
  const [a, b] = [f.start, f.end].map((x) => x.split('-').map(Number)), m = MO[lang];
  if (lang === 'fr') return a[1] === b[1] ? `${a[2]} au ${b[2]} ${m[b[1] - 1]}` : `${a[2]} ${m[a[1] - 1]} au ${b[2]} ${m[b[1] - 1]}`;
  return a[1] === b[1] ? `${m[a[1] - 1]} ${a[2]}–${b[2]}` : `${m[a[1] - 1]} ${a[2]} – ${m[b[1] - 1]} ${b[2]}`;
}
const festivalItems = (data) => { const keepFrom = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  return (data.festivals || []).filter((f) => !(f.end < keepFrom)).map((f) => { const n = data.events.filter((e) => e.festival === f.id).length;
    return { id: 'fest-' + f.id, festivalId: f.id, isFest: true, category: 'music', title: f.name, desc: f.desc, where: f.where, start: f.start, end: f.end, added: f.added,
      when: { en: festDates(f, 'en'), fr: festDates(f, 'fr') }, price: { en: `${n} shows`, fr: `${n} spectacles` }, tag: null, min: null }; }); };
const posterItems = (data) => activeEvents(data).concat(festivalItems(data));
function fingerprint(e, a) {
  const f = [TEMPLATE_VERSION, a.sc.id, a.v, e.title, e.when, e.where, e.price, e.tag, e.min, e.desc, fs.statSync(__filename).size];
  return crypto.createHash('sha1').update(JSON.stringify(f)).digest('hex').slice(0, 10);
}
if (require.main === module) (async () => {
  const { chromium } = require('playwright');
  const data = JSON.parse(fs.readFileSync(path.join(REPO, 'events.json'), 'utf8'));
  fs.mkdirSync(OUT, { recursive: true });
  const manFile = path.join(OUT, 'manifest.json');
  const manifest = fs.existsSync(manFile) ? JSON.parse(fs.readFileSync(manFile, 'utf8')) : {};
  const events = posterItems(data);
  const A = assignVariants(events);
  const files = (id) => [id + '.jpg', id + '-card.svg', id + '-story.jpg'];
  const todo = events.filter((e) => manifest[e.id] !== fingerprint(e, A[e.id]) || files(e.id).some((f) => !fs.existsSync(path.join(OUT, f))));
  let browser = null, tab = null;
  for (const e of todo) {
    const a = A[e.id];
    fs.writeFileSync(path.join(OUT, e.id + '-card.svg'), cardSvg(e, a));
    if (!browser) { browser = await chromium.launch(); tab = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); }
    const tmp = path.join(OUT, '.tmp.html');
    for (const [html, file, sel] of [[posterHtml(e, a), e.id + '.jpg', '.poster'], [storyHtml(e, a), e.id + '-story.jpg', '.story']]) {
      fs.writeFileSync(tmp, html); await tab.goto('file://' + tmp);
      await tab.evaluate(async (fit) => { await document.fonts.ready; (0, eval)('(' + fit + ')')(); }, FIT.toString());
      await tab.locator(sel).screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 84 });
    }
    fs.unlinkSync(tmp);
    manifest[e.id] = fingerprint(e, A[e.id]);
  }
  if (browser) await browser.close();
  // Tidy up: pictures of events that ended long ago are removed (their pages fall back to the category picture).
  for (const id of Object.keys(manifest)) if (!events.find((e) => e.id === id)) { files(id).forEach((f) => fs.rmSync(path.join(OUT, f), { force: true })); delete manifest[id]; }
  const ids = Object.keys(manifest).sort();
  fs.writeFileSync(manFile, JSON.stringify(Object.fromEntries(ids.map((k) => [k, manifest[k]])), null, 1) + '\n');
  fs.writeFileSync(path.join(OUT, 'list.json'), JSON.stringify(ids) + '\n');
  // Colours of each poster's text band and background, so the event page can fill around the poster.
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(Object.fromEntries(ids.map((id) => { const x = A[id]; const pal = x ? x.sc.pal[x.v.pal] : { bg: C.ink, band: C.ink }; return [id, { bg: pal.bg, band: pal.band }]; }))) + '\n');
  const need = needsArt(events);
  fs.writeFileSync(path.join(OUT, 'needs-art.json'), JSON.stringify(need, null, 1) + '\n');
  console.log(`Posters: drew ${todo.length} event(s); ${ids.length} events have posters; ${need.length} still need their own art.`);
})().catch((err) => { console.error(err); process.exit(1); });
module.exports = { SCENES, sceneFor, needsArt, activeEvents, posterItems, assignVariants, posterHtml, storyHtml, cardSvg };
