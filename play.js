// What brings players back: progress that follows the account, today's run, races against a friend's shadow,
// and the anonymous counts that say which level needs work (npm run report).
//
// The game runs in the browser, so these numbers are the browser's word. They are checked for shape, not for truth.

const crypto = require('crypto');

const LEVELS = ['office', 'nursery', 'sunday', 'shop', 'wedding', 'ward', 'memory', 'desert', 'forest'];
const LOOKS = ['kai', 'mira', 'juno', 'bo']; // public/js/models3d.js
const EVENTS = ['visit', 'start', 'goal', 'end', 'quest', 'home', 'share', 'link', 'signup'];
const DAY = 24 * 60 * 60 * 1000;
const MAX_MS = 10 * 60 * 1000;
const MAX_GHOST = 2000; // numbers: x and y in turn, one pair every 150 ms
const KEEP_EVENTS = 180, KEEP_RACES = 90; // days

const isCount = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const dayOf = time => new Date(time).toISOString().slice(0, 10); // everybody's day ends at midnight UTC
const own = (value, key) => value && typeof value === 'object' && Object.hasOwn(value, key) ? value[key] : undefined;

// ===== PROGRESS =====
// Two devices, or a guest who signs in: put both together. The order never matters and nothing is ever lost
const isLook = look => LOOKS.includes(own(look, 'id')) && isCount(own(look, 'at'), 9e15);
const newestLook = (x, y) => {
  const [p, q] = [x, y].map(look => isLook(look) ? { id: look.id, at: look.at } : undefined);
  if (!p || !q) return p || q;
  return p.at !== q.at ? (p.at > q.at ? p : q) : (p.id < q.id ? p : q);
};

function mergeProgress(a, b) {
  const levels = (name, pick) => Object.fromEntries(LEVELS.map(key => [key, pick(own(own(a, name), key) || 0, own(own(b, name), key) || 0)]).filter(([, value]) => value));
  const number = max => (x, y) => Math.max(isCount(x, max) ? x : 0, isCount(y, max) ? y : 0);
  const list = (name, allowed) => [...new Set([a, b].flatMap(one => Array.isArray(own(one, name)) ? own(one, name) : []))].filter(allowed);
  return {
    stars: levels('stars', (x, y) => (isCount(x, 7) ? x : 0) | (isCount(y, 7) ? y : 0)), // bits, see progress.js
    lost: levels('lost', number(999)),
    best: number(MAX_MS * 10)(own(a, 'best'), own(b, 'best')),
    won: list('won', key => LEVELS.includes(key)),
    home: list('home', key => LEVELS.includes(key)),
    reached: list('reached', key => LEVELS.includes(key) && key !== 'office'),
    learned: list('learned', word => ['move', 'dash', 'graze', 'intro'].includes(word)),
    days: list('days', day => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day)).sort().slice(-400),
    look: newestLook(own(a, 'look'), own(b, 'look')) // who the player chose to be: the latest choice, wherever it was made
  };
}

module.exports = function play(app, db, requireAuth) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS progress (user_id INTEGER PRIMARY KEY REFERENCES users(id), data TEXT NOT NULL, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS daily (
      day TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), ms INTEGER NOT NULL, ghost TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 1,
      at DATETIME DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (day, user_id)
    );
    CREATE INDEX IF NOT EXISTS daily_rank ON daily(day, ms);
    CREATE TABLE IF NOT EXISTS races (id TEXT PRIMARY KEY, name TEXT NOT NULL, level TEXT NOT NULL, rule TEXT NOT NULL, seed INTEGER NOT NULL, ease REAL NOT NULL, ms INTEGER NOT NULL, ghost TEXT NOT NULL, at INTEGER NOT NULL);
    -- visitor: a random number made up by the browser. No name, no address, no account
    CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, visitor TEXT NOT NULL, at INTEGER NOT NULL, type TEXT NOT NULL, level TEXT, kind TEXT, ms INTEGER, detail TEXT);
    CREATE INDEX IF NOT EXISTS events_by_time ON events(at);
  `);
  const sql = {
    progress:  db.prepare('SELECT data FROM progress WHERE user_id = ?'),
    save:      db.prepare('INSERT INTO progress (user_id, data) VALUES (?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP'),
    reach:     db.prepare('INSERT OR IGNORE INTO reached (user_id, level) VALUES (?, ?)'),
    run:       db.prepare(`INSERT INTO daily (day, user_id, ms, ghost) VALUES (?, ?, ?, ?) ON CONFLICT (day, user_id) DO UPDATE SET tries = tries + 1,
                 ghost = CASE WHEN excluded.ms > ms THEN excluded.ghost ELSE ghost END, at = CASE WHEN excluded.ms > ms THEN CURRENT_TIMESTAMP ELSE at END, ms = MAX(ms, excluded.ms)`),
    mine:      db.prepare('SELECT ms, tries FROM daily WHERE day = ? AND user_id = ?'),
    better:    db.prepare('SELECT COUNT(*) AS n FROM daily WHERE day = ? AND ms > ?'),
    players:   db.prepare('SELECT COUNT(*) AS n FROM daily WHERE day = ?'),
    top:       db.prepare('SELECT u.username, u.country, d.ms FROM daily d JOIN users u ON u.id = d.user_id WHERE d.day = ? ORDER BY d.ms DESC, d.at LIMIT 10'),
    ahead:     db.prepare('SELECT u.username, d.ms, d.ghost FROM daily d JOIN users u ON u.id = d.user_id WHERE d.day = ? AND d.ms > ? AND d.user_id != ? ORDER BY d.ms LIMIT 1'),
    middle:    db.prepare('SELECT u.username, d.ms, d.ghost FROM daily d JOIN users u ON u.id = d.user_id WHERE d.day = ? ORDER BY d.ms LIMIT 1 OFFSET ?'),
    addRace:   db.prepare('INSERT INTO races (id, name, level, rule, seed, ease, ms, ghost, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    race:      db.prepare('SELECT * FROM races WHERE id = ?'),
    event:     db.prepare('INSERT INTO events (visitor, at, type, level, kind, ms, detail) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    oldEvents: db.prepare('DELETE FROM events WHERE at < ?'),
    oldRaces:  db.prepare('DELETE FROM races WHERE at < ?')
  };
  const tidy = () => { sql.oldEvents.run(Date.now() - KEEP_EVENTS * DAY); sql.oldRaces.run(Date.now() - KEEP_RACES * DAY); };
  tidy();
  setInterval(tidy, DAY).unref();

  // No more than `max` calls per address and minute. Counts are forgotten with the minute
  const limit = max => {
    let minute = 0, counts = new Map();
    return (req, res, next) => {
      const now = Math.floor(Date.now() / 60000), n = (now === minute && counts.get(req.ip) || 0) + 1;
      if (now !== minute) { minute = now; counts = new Map(); }
      counts.set(req.ip, n);
      if (n > max) return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
      next();
    };
  };
  const bad = (res, error) => res.status(400).json({ error });
  const isGhost = ghost => Array.isArray(ghost) && ghost.length <= MAX_GHOST && ghost.length % 2 === 0 && ghost.every(n => isCount(n, 1000));

  app.post('/api/progress', requireAuth, (req, res) => {
    const saved = sql.progress.get(req.session.userId);
    const data = mergeProgress(saved && JSON.parse(saved.data), req.body);
    sql.save.run(req.session.userId, JSON.stringify(data));
    for (const level of data.reached) sql.reach.run(req.session.userId, level);
    res.json(data);
  });

  // ===== TODAY'S RUN =====
  // The same 21 seconds for everybody. rival: whoever is just ahead of you, to run beside
  function today(day, userId) {
    const mine = userId && sql.mine.get(day, userId), { n: players } = sql.players.get(day);
    const rival = mine ? sql.ahead.get(day, mine.ms, userId) : players && sql.middle.get(day, Math.floor(players / 2));
    return {
      day, players, top: sql.top.all(day),
      me: mine ? { ...mine, rank: sql.better.get(day, mine.ms).n + 1 } : null,
      rival: rival ? { name: rival.username, ms: rival.ms, ghost: JSON.parse(rival.ghost) } : null
    };
  }
  app.get('/api/daily', (req, res) => { res.set('Cache-Control', 'no-store').json(today(dayOf(Date.now()), req.session.userId)); });

  app.post('/api/daily', limit(40), (req, res) => {
    const { day, ms, ghost } = req.body || {}, now = Date.now();
    if (day !== dayOf(now) && day !== dayOf(now - 15 * 60 * 1000)) return bad(res, 'That day is over.'); // a run may end after midnight
    if (!isCount(ms, MAX_MS) || !isGhost(ghost)) return bad(res, 'Invalid run.');
    if (req.session.userId) sql.run.run(day, req.session.userId, ms, JSON.stringify(ghost));
    const state = today(day, req.session.userId);
    res.json({ ...state, would: req.session.userId ? null : sql.better.get(day, ms).n + 1 }); // a guest's place, if they signed in
  });

  // ===== RACES: a link that lets a friend run beside your shadow =====
  app.post('/api/races', limit(12), (req, res) => {
    const { level, rule = '', seed, ease, ms, ghost } = req.body || {};
    if (!LEVELS.includes(level) || !/^[a-z]{0,12}$/.test(rule) || !isCount(seed, 2 ** 32 - 1) || !(ease >= 0.3 && ease <= 1) || !isCount(ms, MAX_MS) || !isGhost(ghost)) return bad(res, 'Invalid run.');
    const id = crypto.randomBytes(6).toString('base64url');
    sql.addRace.run(id, req.session.username || '', level, rule, seed, ease, ms, JSON.stringify(ghost), Date.now());
    res.json({ id });
  });
  const raceOf = id => typeof id === 'string' && /^[\w-]{8}$/.test(id) ? sql.race.get(id) : undefined;
  app.get('/api/races/:id', (req, res) => {
    const race = raceOf(req.params.id);
    if (!race) return res.status(404).json({ error: 'This race is over.' });
    res.json({ id: race.id, name: race.name, level: race.level, rule: race.rule, seed: race.seed, ease: race.ease, ms: race.ms, ghost: JSON.parse(race.ghost) });
  });

  // ===== COUNTING =====
  app.post('/api/events', limit(60), (req, res) => {
    const { visitor, events } = req.body || {};
    if (typeof visitor !== 'string' || !/^[a-z0-9]{8,24}$/.test(visitor) || !Array.isArray(events) || events.length > 60) return bad(res, 'Invalid events.');
    const now = Date.now();
    for (const e of events) {
      if (!EVENTS.includes(own(e, 'type'))) continue;
      const word = name => typeof e[name] === 'string' && /^[\w:.-]{1,24}$/.test(e[name]) ? e[name] : null;
      sql.event.run(visitor, now - (isCount(e.ago, DAY) ? e.ago : 0), e.type, word('level'), word('kind'), isCount(e.ms, MAX_MS * 10) ? e.ms : null, word('detail'));
    }
    res.status(204).end();
  });

  // Words for the preview of a race link in a chat
  return function preview(req) {
    const race = raceOf(req.query.race);
    if (!race) return null;
    const who = race.name || 'A friend', seconds = (race.ms / 1000).toFixed(1);
    return { title: `${who} held on for ${seconds}s. Can you?`, description: 'Run beside their shadow. One minute, no sign-in.' };
  };
};
module.exports.mergeProgress = mergeProgress;
