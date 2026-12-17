// Keeps sign-ins in the database, so a restart or a deploy doesn't sign everybody out.

const { Store } = require('express-session');
const WEEK = 7 * 24 * 60 * 60 * 1000;

module.exports = class DbSessions extends Store {
  constructor(db) {
    super();
    db.exec('CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL)');
    this.sql = {
      get: db.prepare('SELECT data FROM sessions WHERE sid = ? AND expires > ?'),
      set: db.prepare('INSERT INTO sessions (sid, data, expires) VALUES (?, ?, ?) ON CONFLICT (sid) DO UPDATE SET data = excluded.data, expires = excluded.expires'),
      del: db.prepare('DELETE FROM sessions WHERE sid = ?'),
      old: db.prepare('DELETE FROM sessions WHERE expires <= ?')
    };
    this.sql.old.run(Date.now());
    setInterval(() => this.sql.old.run(Date.now()), 60 * 60 * 1000).unref();
  }

  run(callback, work) {
    let result;
    try { result = work(); } catch (err) { return callback?.(err); }
    callback?.(null, result);
  }

  get(sid, callback) { this.run(callback, () => { const row = this.sql.get.get(sid, Date.now()); return row ? JSON.parse(row.data) : null; }); }
  set(sid, session, callback) { this.run(callback, () => { this.sql.set.run(sid, JSON.stringify(session), Date.now() + (session.cookie?.originalMaxAge || WEEK)); }); }
  touch(sid, session, callback) { this.set(sid, session, callback); }
  destroy(sid, callback) { this.run(callback, () => { this.sql.del.run(sid); }); }
};
