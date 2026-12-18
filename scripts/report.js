// How the game is doing, from its own anonymous counts: npm run report [days, default 30]
// Read a level like King does: how often it is passed, and how often it is the last thing somebody plays.

const path = require('path');
try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch { /* no .env */ }
const db = new (require('better-sqlite3'))(process.env.DB_PATH || path.join(__dirname, '..', 'game.db'), { readonly: true });
const days = Number(process.argv[2]) || 30, DAY = 86400000, since = Date.now() - days * DAY;
const events = db.prepare('SELECT * FROM events WHERE at >= ? ORDER BY visitor, at, id').all(since);
const LEVELS = ['office', 'nursery', 'sunday', 'shop', 'wedding', 'ward', 'memory', 'desert', 'forest'];
const percent = (n, of) => of ? `${Math.round(100 * n / of)}%` : '–';
const median = list => list.length ? [...list].sort((a, b) => a - b)[list.length >> 1] : 0;

const visitors = Map.groupBy(events, e => e.visitor), dayOf = at => Math.floor(at / DAY);
const starts = events.filter(e => e.type === 'start');
console.log(`\nLast ${days} days: ${visitors.size} visitors, ${starts.length} runs\n`);
if (!events.length) process.exit();

// ===== LEVELS =====
// attempts: starts; passed: goals per attempt; gave up: players whose last attempt, at least an hour ago, was here and lost
const rows = {};
for (const key of LEVELS) {
  const here = events.filter(e => e.level === key && e.kind === 'story'), tries = here.filter(e => e.type === 'start').length;
  if (!tries) continue;
  const goals = here.filter(e => e.type === 'goal'), ends = here.filter(e => e.type === 'end');
  let players = 0, quit = 0;
  const first = []; // attempts until the first goal
  for (const list of visitors.values()) {
    const mine = list.filter(e => e.kind === 'story' && e.level === key && (e.type === 'start' || e.type === 'goal'));
    if (!mine.length) continue;
    players++;
    const goal = mine.findIndex(e => e.type === 'goal');
    if (goal >= 0) first.push(mine.slice(0, goal).filter(e => e.type === 'start').length);
    const last = list.findLast(e => e.type === 'start' || e.type === 'end' || e.type === 'goal');
    if (last.level === key && last.type !== 'goal' && Date.now() - last.at > 3600000) quit++;
  }
  const causes = Object.entries(Object.groupBy(ends, e => e.detail || '?')).sort((a, b) => b[1].length - a[1].length)[0];
  rows[key] = {
    players, attempts: tries, passed: percent(goals.length, tries), 'with AI': percent(goals.filter(e => e.detail !== 'self').length, goals.length),
    'tries to pass': median(first) || '–', 'ends at': `${(median(ends.map(e => e.ms)) / 1000).toFixed(1)}s`, 'killed by': causes ? `${causes[0]} ${percent(causes[1].length, ends.length)}` : '–', 'gave up here': percent(quit, players)
  };
}
console.table(rows);

// ===== COMING BACK =====
// Only visitors whose whole day n has already passed
const firstDay = new Map([...visitors].map(([id, list]) => [id, dayOf(list[0].at)])), today = dayOf(Date.now());
const back = n => {
  const old = [...visitors].filter(([id]) => firstDay.get(id) + n < today), came = old.filter(([id, list]) => list.some(e => dayOf(e.at) === firstDay.get(id) + n));
  return `${percent(came.length, old.length)} (${came.length} of ${old.length})`;
};
const office = [...visitors.values()].filter(list => list.some(e => e.type === 'start' && e.level === 'office' && e.kind === 'story'));
const passedOffice = office.filter(list => { const goal = list.findIndex(e => e.type === 'goal' && e.level === 'office' && e.kind === 'story'); return goal >= 0 && list.slice(0, goal).filter(e => e.type === 'start' && e.level === 'office').length <= 5; });
const sessions = [...visitors.values()].flatMap(list => list.reduce((all, e) => { if (!all.length || e.at - all.at(-1).at(-1).at > 1800000) all.push([]); all.at(-1).push(e); return all; }, [])).map(s => s.filter(e => e.type === 'start').length);
const did = type => [...visitors.values()].filter(list => list.some(e => e.type === type)).length, kind = name => [...visitors.values()].filter(list => list.some(e => e.type === 'start' && e.kind === name)).length;
console.table({
  'Passed level 1 within 5 tries': { now: percent(passedOffice.length, office.length), goal: 'more than 50%' },
  'Runs per visit (average)': { now: (sessions.reduce((a, b) => a + b, 0) / sessions.length).toFixed(1), goal: '8' },
  'Back the next day': { now: back(1), goal: '25%, then 40%' },
  'Back after a week': { now: back(7), goal: '' },
  'Played today’s run': { now: percent(kind('daily'), visitors.size), goal: '' },
  'Came through a race link': { now: percent(kind('race'), visitors.size), goal: '' },
  'Made a race link': { now: percent(did('link'), visitors.size), goal: '' },
  'Saved a picture': { now: percent(did('share'), visitors.size), goal: '' },
  'Made an account': { now: percent(did('signup'), visitors.size), goal: '' }
});
if (visitors.size < 200) console.log('Fewer than 200 visitors: treat every percentage as a hint, not a fact.\n');
