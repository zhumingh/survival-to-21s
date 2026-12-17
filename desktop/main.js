// The game as a Mac app: the same server and pages as on the web, on this Mac only.
// No account, no payments, no internet. Everything the player does stays in the app's data folder.

const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const net = require('net');
const path = require('path');

const HOST = '127.0.0.1';
const HOME_PORT = 42121; // always the same: the browser keeps the best score per address
let win = null;

const portIsFree = port => new Promise(resolve => {
    const probe = net.createServer().once('error', () => resolve(0));
    probe.listen(port, HOST, () => { const { port: found } = probe.address(); probe.close(() => resolve(found)); });
});

// Made up on the first start, never leaves this Mac
function identity(file) {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first start */ }
    const random = () => crypto.randomBytes(24).toString('hex');
    const made = { name: 'Player', password: `a1${random()}`, secret: random() };
    fs.writeFileSync(file, JSON.stringify(made), { mode: 0o600 });
    return made;
}

async function startServer(me) {
    const port = await portIsFree(HOME_PORT) || await portIsFree(0);
    // Only these settings; whatever the Mac's environment says about PayPal or Google is not for this app
    for (const name of Object.keys(process.env)) if (/^(PAYPAL|GOOGLE|SELLER|SUPPORT|REFUND|UNLOCK|BASE_URL)/.test(name)) delete process.env[name];
    Object.assign(process.env, { HOST, PORT: String(port), DB_PATH: path.join(app.getPath('userData'), 'game.db'), SESSION_SECRET: me.secret });
    const server = require('./server.js');
    if (!server.listening) await new Promise((resolve, reject) => server.once('listening', resolve).once('error', reject));
    return `http://${HOST}:${port}`;
}

// One player per Mac account, signed in without being asked
async function signIn(origin, me, file) {
    const post = (what, username) => session.defaultSession.fetch(`${origin}/api/auth/${what}`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password: me.password })
    });
    if ((await post('login', me.name)).ok) return;
    for (let n = 1; n < 50; n++) {
        const name = n === 1 ? 'Player' : `Player${n}`;
        const answer = await post('register', name);
        if (answer.ok) { fs.writeFileSync(file, JSON.stringify({ ...me, name }), { mode: 0o600 }); return; }
        if (answer.status !== 409) break;
    }
    throw new Error('The local player could not be created.');
}

function menu() {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
        { label: app.name, submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] },
        { label: 'Edit', submenu: [{ role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
        { label: 'View', submenu: [{ role: 'togglefullscreen' }] },
        { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'zoom' }, { role: 'close' }] },
        { role: 'help', submenu: [{ label: 'Show Saved Data in Finder', click: () => shell.openPath(app.getPath('userData')) }] }
    ]));
}

async function open(origin) {
    win = new BrowserWindow({
        width: 1280, height: 800, minWidth: 900, minHeight: 620, show: false, backgroundColor: '#0b0d17', title: app.name,
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: !app.isPackaged, spellcheck: false }
    });
    win.on('page-title-updated', e => e.preventDefault());
    win.on('closed', () => { win = null; });
    const page = win.webContents;
    page.setWindowOpenHandler(() => ({ action: 'deny' }));
    page.on('will-navigate', (e, url) => { if (new URL(url).origin !== origin) e.preventDefault(); });
    page.on('render-process-gone', (_, { reason, exitCode }) => { console.error('page gone:', reason, exitCode); if (reason !== 'clean-exit' && win) page.reload(); });
    page.on('dom-ready', () => {
        // One player on one Mac: nothing to sign out of, and nobody to compare with but yourself
        page.insertCSS('#logoutBtn, #leaderboardTabs { display: none !important; }');
        page.executeJavaScript(`document.querySelector('.lb-tab[data-tab="mine"]').click(); document.getElementById('leaderboardBtn').textContent = 'My scores'; document.querySelector('#leaderboardBox h2').textContent = 'My scores';`).catch(() => {});
    });
    win.once('ready-to-show', () => win?.show());
    await win.loadURL(origin);
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();
else {
    app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
    app.on('window-all-closed', () => app.quit());
    app.whenReady().then(async () => {
        fs.mkdirSync(app.getPath('userData'), { recursive: true });
        const file = path.join(app.getPath('userData'), 'player.json'), me = identity(file);
        const origin = await startServer(me);
        // Nothing but this Mac, whatever a page asks for
        session.defaultSession.webRequest.onBeforeRequest((request, answer) => {
            const url = new URL(request.url);
            answer({ cancel: !(url.origin === origin || ['data:', 'blob:', 'devtools:'].includes(url.protocol)) });
        });
        session.defaultSession.setPermissionRequestHandler((_, permission, answer) => answer(permission === 'fullscreen'));
        await signIn(origin, me, file);
        menu();
        await open(origin);
    }).catch(err => {
        dialog.showErrorBox('Survival to 21s could not start', String(err?.message || err));
        app.exit(1);
    });
}
