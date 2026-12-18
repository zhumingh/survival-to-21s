// Collects exactly what goes into the app: never .env, never game.db.

const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..'), stage = path.join(__dirname, 'app');
const own = require('./package.json');

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage);
for (const name of ['server.js', 'pages.js', 'payments.js', 'play.js', 'sessions.js', 'public']) fs.cpSync(path.join(root, name), path.join(stage, name), { recursive: true, filter: from => path.basename(from) !== '.DS_Store' });
fs.copyFileSync(path.join(__dirname, 'main.js'), path.join(stage, 'main.js'));

// The very packages the web version was tested with
const done = new Set(), dependencies = {};
const add = (name, from) => {
    let dir = from;
    while (!fs.existsSync(path.join(dir, 'node_modules', name, 'package.json'))) { if (dir === root) throw new Error(`${name} is missing: npm install in ${root}`); dir = path.dirname(dir); }
    const source = path.join(dir, 'node_modules', name);
    if (done.has(source)) return;
    done.add(source);
    fs.cpSync(source, path.join(stage, path.relative(root, source)), { recursive: true, filter: file => !path.relative(source, file).split(path.sep).includes('node_modules') });
    const info = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
    if (from === root) dependencies[name] = info.version;
    for (const next of Object.keys(info.dependencies || {})) add(next, source);
};
for (const name of ['express', 'express-session', 'bcryptjs', 'compression']) add(name, root);

// Electron has SQLite built in, with the same calls as better-sqlite3. So there is no machine code to
// compile, and one app runs on both Apple and Intel Macs
const sqlite = path.join(stage, 'node_modules', 'better-sqlite3');
fs.mkdirSync(sqlite, { recursive: true });
fs.writeFileSync(path.join(sqlite, 'package.json'), JSON.stringify({ name: 'better-sqlite3', version: '0.0.0', main: 'index.js' }));
fs.writeFileSync(path.join(sqlite, 'index.js'), "module.exports = require('node:sqlite').DatabaseSync;\n");
dependencies['better-sqlite3'] = '0.0.0';

fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: own.name, productName: own.productName, version: own.version, description: 'Dodge, dash, survive.', author: 'Ken Zhu', main: 'main.js', dependencies }, null, 2));
console.log(`staged ${done.size} packages`);
