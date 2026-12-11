// Bon Plan MTL — icon posters (free, no AI).
// Used when an event has no hand-drawn scene of its own (or its scene is already taken by another event).
// The script reads the event's English title and description, finds matching drawings in the free
// game-icons.net library (CC BY 3.0, credited in posters/CREDITS.md and on the site) and places them in the
// same poster template, colours and decorations as the hand-drawn posters. A pattern seeded by the event's
// id (spotlight, moon, rays or rings + stars/snow/confetti) makes every poster different, and no two events
// ever get the same main drawing.
//
// The library is downloaded by the GitHub Action into .icons/ (pinned version). Locally:
//   git clone --depth 1 https://github.com/game-icons/icons .icons     (or set ICONS_DIR)

const fs = require('fs'), path = require('path');

const ICONS_DIR = process.env.ICONS_DIR || path.join(__dirname, '..', '.icons');
const AUTHOR = { lorc: 'Lorc', delapouite: 'Delapouite', 'john-colburn': 'John Colburn', felbrigg: 'Felbrigg', 'john-redman': 'John Redman',
  'carl-olsen': 'Carl Olsen', sbed: 'Sbed', priorblue: 'PriorBlue', willdabeast: 'Willdabeast', 'viscious-speed': 'Viscious Speed',
  'lord-berandas': 'Lord Berandas', irongamer: 'Irongamer', 'heavenly-dog': 'HeavenlyDog', lucasms: 'Lucas', faithtoken: 'Faithtoken',
  skoll: 'Skoll', andymeneely: 'Andy Meneely', cathelineau: 'Cathelineau', 'darkzaitzev': 'DarkZaitzev', 'guard13007': 'Guard13007',
  'pierre-leducq': 'Pierre Leducq', caro_asercion: 'Caro Asercion', 'caro-asercion': 'Caro Asercion', zajkonur: 'Zajkonur', catsu: 'Catsu',
  'aussiesim': 'Aussiesim', 'sparker': 'Sparker', 'starseeker': 'Starseeker', 'quoting': 'Quoting', 'rihlsul': 'Rihlsul', 'kier-heyl': 'Kier Heyl' };
const author = (dir) => AUTHOR[dir] || dir.replace(/(^|-)(\w)/g, (_, s, c) => (s ? ' ' : '') + c.toUpperCase());

// ---------- the library ----------
let INDEX = null; // name -> { file, dir }
function index() {
  if (INDEX) return INDEX;
  INDEX = new Map();
  if (!fs.existsSync(ICONS_DIR)) throw new Error(`Icon library not found in ${ICONS_DIR}. Run: git clone --depth 1 https://github.com/game-icons/icons ${ICONS_DIR}`);
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory() && f.name !== '.git') walk(p); else if (f.name.endsWith('.svg')) { const name = f.name.slice(0, -4), dir = path.basename(path.dirname(p)); if (!INDEX.has(name) || dir === 'delapouite' || dir === 'lorc') INDEX.set(name, { file: p, dir }); } } };
  walk(ICONS_DIR);
  return INDEX;
}
// The drawing inside a 512×512 icon, without its black square and with no colour of its own.
function iconBody(name) {
  const it = index().get(name);
  return fs.readFileSync(it.file, 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
    .replace(/<path d="M0 0h512v512H0z"[^>]*\/>/, '').replace(/\s(fill|fill-opacity|stroke)="[^"]*"/g, '');
}
// One icon of size `s` whose bottom-left corner is at (x, y).
const icon = (name, x, y, s, fill, opacity = 1) => `<g transform="translate(${x} ${y - s}) scale(${s / 512})" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}>${iconBody(name)}</g>`;

// ---------- words -> icons ----------
const strip = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const stem = (w) => w.replace(/(ings?|es|s|ed|e)$/, '') || w;
// Never use drawings of weapons, injuries, death, drugs or other dark game themes on a culture poster.
const BLOCK = /skull|blood|bleed|death|dead|kill|sword|gun|pistol|rifle|revolver|ak47|bullet|knife|dagger|axe|bomb|grenade|explosion|corpse|bone|wound|poison|evil|demon|devil|zombie|tortur|noose|gallows|coffin|grave|tomb|curse|tentacle|crack|broken|shot|injur|gore|drug|syringe|pill|cigar|smok|nuclear|radioactive|biohazard|trap|shackle|prison|execution|guillotine|spear|halberd|arrow|bow-|crossbow|missile|tank|cannon|war|battle|fight|punch|claw|fang|vampire|ghost|monster|beast|alien|kraken|spider|snake|worm|vomit|fart|poop|toilet|naked|bikini|lips|kiss|heart-organ|internal-organ|brain|eye|stomach|lung|liver|kidney|meat|cleaver|chain|whip|mask-shot|hood|executioner|witch|occult|pentagram|tarot|djinn/;
// Common words that should never pick a drawing by themselves.
const STOP = new Set(('a an the and or of in on at to for from with by as is are be it its this that these those your our you we they their his her new live '
  + 'show shows night nights day days great best big small grand top first last one two three four five all more most very only just also '
  + 'edition season tour presents present presented experience essential essentials express brilliance special evening afternoon morning '
  + 'year years event events ticket tickets free entry price prices montreal mtl quebec canada city old port place des arts maison '
  + 'until every each about plus minus rental rentals extra full part parts set sets sat sun mon tue wed thu fri jan feb mar apr may jun jul '
  + 'aug sep oct nov dec premiere osm duceppe salle centre center hall theatre theater room club bar house home way side open close time times '
  + 'other another some any much many back front good well bring make made take come go play run runs hour hours minute minutes min round '
  + 'outdoor indoor public family families kid kids child children adult adults people person world national international local official').split(' ').map(stem));
// Event words -> the drawings that tell them best (tried before the library's own names).
const SYN = {
  skat: ['ice-skate', 'snowflake-2', 'snowman'], rink: ['ice-skate'], ice: ['ice-skate', 'snowflake-1'], igloo: ['igloo', 'speaker', 'snowflake-2'],
  winter: ['snowflake-2', 'snowman'], snow: ['snowman', 'snowflake-1'], christma: ['pine-tree', 'present', 'snowman'], noel: ['pine-tree', 'present'], holiday: ['present', 'pine-tree'],
  dj: ['speaker', 'headphones'], electronic: ['speaker', 'headphones'], techno: ['speaker', 'headphones'], rave: ['speaker'], party: ['party-flags', 'party-popper'], festival: ['party-flags', 'firework-rocket'],
  concert: ['musical-notes', 'microphone'], music: ['musical-notes'], song: ['microphone', 'musical-notes'], singer: ['microphone'], sing: ['microphone', 'musical-notes'],
  orchestra: ['violin', 'grand-piano', 'musical-score'], symphon: ['violin', 'musical-score', 'grand-piano'], philharmon: ['violin', 'musical-score'], classical: ['violin', 'musical-score'],
  debussy: ['grand-piano', 'musical-score'], lalo: ['violin'], mozart: ['grand-piano'], beethoven: ['grand-piano'], bach: ['pipe-organ'], recital: ['grand-piano'],
  violin: ['violin'], violon: ['violin'], piano: ['grand-piano', 'piano-keys'], organ: ['pipe-organ'], guitar: ['guitar'], jazz: ['saxophone', 'trumpet'], blue: ['saxophone', 'guitar'],
  choir: ['musical-score', 'microphone'], choral: ['musical-score', 'candles'], chorale: ['musical-score'], mass: ['church', 'candles'], messe: ['church', 'candles'], midnight: ['candles', 'church'], minuit: ['candles', 'church'],
  church: ['church', 'candles'], cathedral: ['church'], basilica: ['church'], chapel: ['church', 'candles'], candle: ['candles'], baroque: ['harp', 'violin'],
  film: ['film-projector', 'film-strip', 'clapperboard'], movie: ['film-projector', 'clapperboard'], cinema: ['film-projector', 'clapperboard'], metropoli: ['modern-city', 'film-projector'], screen: ['film-projector'],
  theatre: ['theater-curtains', 'carnival-mask'], drama: ['carnival-mask'], comedy: ['carnival-mask'], musical: ['theater-curtains', 'microphone'], play: ['theater-curtains'],
  cirque: ['juggler', 'juggling-clubs', 'acrobatic'], circus: ['juggler', 'juggling-clubs', 'acrobatic'], acrobat: ['acrobatic'], juggl: ['juggling-clubs'], soleil: ['sun'],
  riverdanc: ['harp', 'shamrock', 'high-heel'], irish: ['shamrock', 'harp'], celtic: ['harp', 'shamrock'], tap: ['high-heel'], step: ['high-heel'],
  danc: ['ballerina-shoes', 'high-heel'], ballet: ['ballerina-shoes'], opera: ['carnival-mask', 'theater-curtains'],
  craft: ['painted-pottery', 'porcelain-vase', 'shop'], artisan: ['painted-pottery', 'shop'], metier: ['painted-pottery'], market: ['shop', 'shopping-bag'], fair: ['shop', 'party-flags'], salon: ['shop'],
  art: ['palette', 'paint-brush'], paint: ['palette', 'paint-brush'], museum: ['palette'], exhibit: ['palette'], book: ['book-cover', 'bookshelf'], poetry: ['quill-ink'], read: ['book-cover'],
  beer: ['beer-stein'], wine: ['wine-glass', 'wine-bottle'], cocktail: ['martini'], tea: ['teapot'], coffee: ['coffee-cup'], food: ['hot-meal'],
  firework: ['firework-rocket'], light: ['lantern', 'candle-light'], lantern: ['paper-lantern'], star: ['falling-star'], moon: ['moon'],
  trivia: ['light-bulb'], quiz: ['light-bulb'], game: ['dice-six-faces-five'], magic: ['magic-hat'], comic: ['carnival-mask'], laugh: ['carnival-mask'],
};
// When the words find nothing more, each category has its own set of drawings.
const POOL = {
  free: ['party-flags', 'balloons', 'firework-rocket', 'sun', 'present', 'paper-lantern', 'ticket'],
  music: ['musical-notes', 'microphone', 'guitar', 'saxophone', 'grand-piano', 'violin', 'drum', 'trumpet', 'speaker', 'headphones'],
  shows: ['theater-curtains', 'carnival-mask', 'ticket', 'juggler', 'magic-hat', 'clapperboard'],
  nights: ['martini', 'moon', 'speaker', 'party-hat', 'glass-celebration', 'wine-glass', 'beer-stein', 'paper-lantern'],
};
function iconsFor(e) {
  const idx = index(), out = [];
  const add = (n) => { if (idx.has(n) && !BLOCK.test(n) && !out.includes(n)) out.push(n); };
  const words = (s) => strip(s || '').split(/[^a-z0-9]+/).filter((w) => w.length > 1).map(stem).filter((w) => !STOP.has(w));
  const all = [...words(e.title && e.title.en), ...words(e.desc && e.desc.en)];
  const syn = (w) => Object.keys(SYN).filter((k) => stem(k) === w || (k.length >= 5 && w.startsWith(stem(k)))).flatMap((k) => SYN[k]);
  for (const w of all) syn(w).forEach(add);
  // then the library's own names: a word that is a whole part of an icon's name (shorter names first)
  const names = [...idx.keys()].filter((n) => !BLOCK.test(n)).sort((a, b) => a.split('-').length - b.split('-').length || a.length - b.length);
  for (const w of words(e.title && e.title.en)) if (w.length > 2) names.filter((n) => n.split('-').map(stem).includes(w)).slice(0, 2).forEach(add);
  for (const w of words(e.desc && e.desc.en)) if (w.length > 3) names.filter((n) => n.split('-').map(stem).includes(w)).slice(0, 1).forEach(add);
  (POOL[e.category] || POOL.music).forEach(add);
  return out;
}

// ---------- the poster drawing ----------
const WINTER = /skat|rink|ice\b|igloo|snow|winter|hiver|patin|neige/i;
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function makeScene(e, base, ic, h, { S, C, sky }) {
  const winter = WINTER.test([e.title.en, e.desc && e.desc.en].join(' '));
  const pal = base.pal;
  const floorCol = winter ? C.cream : (base.floor ? base.floor[1] : pal[0].band);
  const motif = h % 4;
  return {
    id: `icons:${ic.hero}+${ic.comp.join('+')}`, cat: e.category, icons: ic, pal, mirror: true,
    stars: base.stars || (winter || e.category === 'nights' ? C.yellow : null), snow: winter || base.snow, sides: null, floor: [600, floorCol],
    draw: (R, palIndex = 0) => {
      const bg = pal[palIndex % pal.length].bg, dark = lum(bg) < 0.45;
      const heroCol = dark ? (h % 3 === 0 ? C.yellow : C.cream) : C.ink;
      const accents = [C.yellow, C.orange, C.teal, C.cream, '#FF7AA8', C.glass].filter((c) => Math.abs(lum(c) - lum(bg)) > 0.22 && c !== heroCol);
      const acc = (k) => accents[(h + k) % accents.length] || C.cream;
      const hx = 400 + (R() - .5) * 90, hs = 330 + R() * 30;
      let s = '';
      // background motif (same family as the hand-drawn posters)
      if (motif === 0) s += S.spot(hx, 0, 520, 600, C.cream);
      else if (motif === 1) s += S.moon(130 + R() * 540, 110, 60 + R() * 20, bg);
      else if (motif === 2) s += Array.from({ length: 12 }, (_, i) => `<path d="M${hx} 420L${hx + Math.cos(i * Math.PI / 6) * 900} ${420 + Math.sin(i * Math.PI / 6) * 900}" stroke="${C.cream}" stroke-width="44" opacity=".05"/>`).join('');
      else s += [300, 230, 160].map((r, i) => `<circle cx="${hx}" cy="410" r="${r}" fill="${C.cream}" opacity="${.05 + i * .03}"/>`).join('');
      s += sky(R, base.stars || C.yellow, 8, 300);
      if (winter || base.snow) s += S.snow(R, 14);
      if (e.category === 'free') s += S.confetti(R, 18, [C.orange, C.cream, C.yellow, C.teal]);
      s += `<rect x="-400" y="600" width="1600" height="60" fill="${floorCol}"/>`;
      // main drawing with a soft shadow, standing on the floor; two smaller drawings around it
      const [c1, c2] = ic.comp;
      if (c1) s += icon(c1, 30 + R() * 30, 600 - (R() < .5 ? 0 : 170), 150, acc(1));
      if (c2) s += icon(c2, 620 - R() * 30, 600 - (R() < .5 ? 0 : 200), 140, acc(2));
      s += icon(ic.hero, hx - hs / 2 + 14, 614, hs, '#000', .22) + icon(ic.hero, hx - hs / 2, 600, hs, heroCol);
      return s;
    },
  };
}

// Objects the hand-drawn posters already show as their main drawing: an icon poster picks something else first.
const DRAWN = ['violin', 'grand-piano', 'candles', 'pipe-organ', 'theater-curtains', 'carnival-mask', 'ballerina-shoes', 'pine-tree', 'present', 'martini',
  'moon', 'guitar', 'saxophone', 'trumpet', 'microphone', 'drum', 'teapot', 'book-cover', 'lantern', 'shop'];

module.exports = { DRAWN, iconsFor, makeScene, index, author, ICONS_DIR };
