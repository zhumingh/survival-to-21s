// Sends the game quickly: everything compressed, and kept by the browser for a year.
//
// index.html asks for its files under /v/<version>/. The version follows the files, so a changed file has a new
// address and nobody ever plays with yesterday's script, not even a module that another module imports.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const compression = require('compression');
const express = require('express');

const ROOT = path.join(__dirname, 'public');
const YEAR = 365 * 24 * 60 * 60 * 1000;

let known = { id: '', until: 0 };
function version() {
  if (Date.now() < known.until) return known.id;
  const hash = crypto.createHash('sha1');
  for (const name of fs.readdirSync(ROOT, { recursive: true }).sort()) {
    const { size, mtimeMs } = fs.statSync(path.join(ROOT, name));
    hash.update(`${name}:${size}:${Math.round(mtimeMs)}\n`);
  }
  known = { id: hash.digest('hex').slice(0, 12), until: Date.now() + 1000 };
  return known.id;
}

const escape = text => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// preview(req): { title, description } for links that deserve their own words, or null
module.exports = function pages(app, preview = () => null) {
  app.use(compression());

  app.get(['/', '/index.html'], (req, res) => {
    const host = req.get('host') || '';
    const origin = process.env.BASE_URL || (/^[\w.:[\]-]+$/.test(host) ? `${req.protocol}://${host}` : '');
    let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
      .replace(/(href|src)="(css|js|fonts)\//g, `$1="/v/${version()}/$2/`)
      .replaceAll('{{ORIGIN}}', escape(origin));
    const words = preview(req);
    if (words) html = html
      .replace(/(<meta property="(?:og|twitter):title" content=")[^"]*/g, (_, start) => start + escape(words.title))
      .replace(/(<meta property="(?:og|twitter):description" content=")[^"]*/g, (_, start) => start + escape(words.description));
    res.set('Cache-Control', 'no-cache').type('html').send(html);
  });

  const forever = express.static(ROOT, { maxAge: YEAR, immutable: true }), checked = express.static(ROOT, { maxAge: 0 });
  app.use('/v/:version', (req, res, next) => (req.params.version === version() ? forever : checked)(req, res, next));
  app.use(checked);
};
