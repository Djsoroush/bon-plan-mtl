// Free poster check (no AI, no browser): lists events that still need their own hand-drawn poster art.
// Run: node scripts/check_posters.js         → prints the list and exits 0
//      node scripts/check_posters.js --json  → prints the list as JSON
// An event needs art when no scene in make_posters.js matches it, or when the scene that matches is already
// used by an earlier event (two events must never share a poster drawing).
const fs = require('fs'), path = require('path');
const { needsArt, activeEvents } = require('./make_posters');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'events.json'), 'utf8'));
const need = needsArt(activeEvents(data));
if (process.argv.includes('--json')) console.log(JSON.stringify(need, null, 1));
else if (!need.length) console.log('OK: every event has its own poster art.');
else { console.log(`${need.length} event(s) need their own poster art:`); need.forEach((n) => console.log(`- ${n.id}: ${n.title} (${n.category}) — ${n.reason}`)); }
