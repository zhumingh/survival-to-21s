// Written by Ken Zhu (zhumingh@gmail.com) with the power of Claude Code

// ===== DOM REFS =====
const gameArea = document.getElementById('gameArea');
const gameCanvas = document.getElementById('gameCanvas');
const gameCtx = gameCanvas.getContext('2d');
const player = document.getElementById('player');
const scoreDisplay = document.getElementById('score');
const highScoreDisplay = document.getElementById('highScore');
const dashIndicator = document.getElementById('dashIndicator');

// ===== COUNTRY DATA =====
const COUNTRIES = [
    ['AF','Afghanistan'],['AL','Albania'],['DZ','Algeria'],['AR','Argentina'],
    ['AU','Australia'],['AT','Austria'],['BE','Belgium'],['BR','Brazil'],
    ['CA','Canada'],['CL','Chile'],['CN','China'],['CO','Colombia'],
    ['HR','Croatia'],['CZ','Czech Republic'],['DK','Denmark'],['EG','Egypt'],
    ['FI','Finland'],['FR','France'],['DE','Germany'],['GR','Greece'],
    ['HK','Hong Kong'],['HU','Hungary'],['IN','India'],['ID','Indonesia'],
    ['IR','Iran'],['IQ','Iraq'],['IE','Ireland'],['IL','Israel'],
    ['IT','Italy'],['JP','Japan'],['JO','Jordan'],['KZ','Kazakhstan'],
    ['KE','Kenya'],['KR','South Korea'],['KW','Kuwait'],['LB','Lebanon'],
    ['MY','Malaysia'],['MX','Mexico'],['MA','Morocco'],['NL','Netherlands'],
    ['NZ','New Zealand'],['NG','Nigeria'],['NO','Norway'],['PK','Pakistan'],
    ['PE','Peru'],['PH','Philippines'],['PL','Poland'],['PT','Portugal'],
    ['QA','Qatar'],['RO','Romania'],['RU','Russia'],['SA','Saudi Arabia'],
    ['RS','Serbia'],['SG','Singapore'],['ZA','South Africa'],['ES','Spain'],
    ['LK','Sri Lanka'],['SE','Sweden'],['CH','Switzerland'],['TW','Taiwan'],
    ['TH','Thailand'],['TR','Turkey'],['UA','Ukraine'],['AE','UAE'],
    ['GB','United Kingdom'],['US','United States'],['VN','Vietnam']
];

const COUNTRY_MAP = Object.fromEntries(COUNTRIES.map(([c, n]) => [c, n]));

function countryFlag(code) {
    if (!code || code.length !== 2) return '';
    const base = 0x1F1E6;
    return String.fromCodePoint(base + code.charCodeAt(0) - 65) +
           String.fromCodePoint(base + code.charCodeAt(1) - 65);
}

function countryName(code) {
    return COUNTRY_MAP[code] || code;
}

// Populate country select
(function () {
    const sel = document.getElementById('authCountry');
    COUNTRIES.forEach(([code, name]) => {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = `${countryFlag(code)} ${name}`;
        sel.appendChild(opt);
    });
})();

// ===== AUTH STATE =====
let currentUser = null;
let authMode = 'login';

async function checkAuth() {
    try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.user) {
            currentUser = { ...data.user, country: data.user.country || '' };
            onLoggedIn();
        } else {
            showAuthScreen();
        }
    } catch {
        showAuthScreen();
    }
}

function showAuthScreen() {
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('gameInstructions').style.display = 'none';
    // Show error if redirected back from a failed Google OAuth attempt
    const params = new URLSearchParams(window.location.search);
    if (params.has('googleError')) {
        const msg = params.get('googleError') === 'not_configured'
            ? 'Google login is not configured on this server.'
            : 'Google sign-in failed. Please try again.';
        document.getElementById('authError').textContent = msg;
        history.replaceState(null, '', '/');
    }
}

let storyShown = false;

function onLoggedIn() {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('loggedInUsername').textContent = currentUser.username;
    const flag = countryFlag(currentUser.country);
    document.getElementById('currentUserDisplay').textContent =
        (flag ? flag + ' ' : '') + currentUser.username;

    if (storyShown) {
        showLobby();
    } else {
        storyShown = true;
        showStory();
    }
}

function showLobby() {
    document.getElementById('gameInstructions').style.display = 'flex';
}

function showStory() {
    const screen  = document.getElementById('storyScreen');
    const paras   = Array.from(document.querySelectorAll('.story-para'));
    const beginBtn = document.getElementById('storyBeginBtn');
    const skipBtn  = document.getElementById('storySkipBtn');

    screen.style.opacity = '0';
    screen.style.display = 'flex';
    requestAnimationFrame(() => requestAnimationFrame(() => {
        screen.style.opacity = '1';
    }));

    const SHOW_MS  = 3400; // how long each paragraph stays visible
    const FADE_MS  = 1300; // matches CSS transition duration
    const timers   = [];
    let   current  = -1;

    function nextPara() {
        // Fade out current
        if (current >= 0) paras[current].classList.remove('visible');
        current++;
        if (current < paras.length) {
            // Fade in next after the outgoing fade finishes
            timers.push(setTimeout(() => {
                paras[current].classList.add('visible');
                timers.push(setTimeout(nextPara, SHOW_MS));
            }, current === 0 ? 0 : FADE_MS));
        } else {
            // All done — show begin button
            timers.push(setTimeout(() => beginBtn.classList.add('visible'), FADE_MS));
        }
    }
    timers.push(setTimeout(nextPara, 400));

    function proceed() {
        timers.forEach(clearTimeout);
        screen.style.opacity = '0';
        skipBtn.removeEventListener('click', proceed);
        beginBtn.removeEventListener('click', proceed);
        document.removeEventListener('keydown', onKey);
        setTimeout(() => {
            screen.style.display = 'none';
            // Reset for next time it might be shown
            paras.forEach(p => p.classList.remove('visible'));
            beginBtn.classList.remove('visible');
            showLobby();
        }, 700);
    }

    function onKey(e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') proceed();
    }

    beginBtn.addEventListener('click', proceed);
    skipBtn.addEventListener('click', proceed);
    document.addEventListener('keydown', onKey);
}

// ===== PASSWORD STRENGTH =====
function getPasswordStrength(pw) {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;
    if (score <= 1) return { level: 0, label: 'Weak', color: '#ff4444' };
    if (score <= 2) return { level: 1, label: 'Fair', color: '#ffaa00' };
    if (score <= 3) return { level: 2, label: 'Good', color: '#00cc66' };
    return { level: 3, label: 'Strong', color: '#00ff88' };
}

function updateStrengthBar() {
    const pw = document.getElementById('authPassword').value;
    const bar = document.getElementById('strengthBar');
    const fill = document.getElementById('strengthFill');
    const label = document.getElementById('strengthLabel');
    if (authMode !== 'register' || !pw) {
        fill.style.width = '0%';
        label.textContent = '';
        return;
    }
    const s = getPasswordStrength(pw);
    const pct = [20, 45, 75, 100][s.level];
    fill.style.width = pct + '%';
    fill.style.background = s.color;
    label.textContent = s.label;
    label.style.color = s.color;
}

document.getElementById('authPassword').addEventListener('input', () => {
    updateStrengthBar();
    if (authMode === 'register') validateConfirmPassword();
});

// ===== SHOW/HIDE PASSWORD =====
document.getElementById('pwToggle').addEventListener('click', () => {
    const pwInput = document.getElementById('authPassword');
    const btn = document.getElementById('pwToggle');
    const showing = pwInput.type === 'text';
    pwInput.type = showing ? 'password' : 'text';
    btn.classList.toggle('showing', !showing);
});

// ===== CONFIRM PASSWORD =====
function validateConfirmPassword() {
    if (authMode !== 'register') return true;
    const pw = document.getElementById('authPassword').value;
    const cpw = document.getElementById('authConfirmPassword').value;
    const hint = document.getElementById('confirmHint');
    const input = document.getElementById('authConfirmPassword');
    if (!cpw) { hint.textContent = ''; hint.className = 'input-hint'; input.classList.remove('input-error', 'input-valid'); return false; }
    if (pw !== cpw) {
        hint.textContent = 'Passwords do not match';
        hint.className = 'input-hint error';
        input.classList.add('input-error');
        input.classList.remove('input-valid');
        return false;
    }
    hint.textContent = 'Passwords match';
    hint.className = 'input-hint success';
    input.classList.remove('input-error');
    input.classList.add('input-valid');
    return true;
}
document.getElementById('authConfirmPassword').addEventListener('input', validateConfirmPassword);

// ===== USERNAME VALIDATION =====
document.getElementById('authUsername').addEventListener('input', () => {
    if (authMode !== 'register') return;
    const val = document.getElementById('authUsername').value;
    const hint = document.getElementById('usernameHint');
    const input = document.getElementById('authUsername');
    if (!val) { hint.textContent = ''; hint.className = 'input-hint'; input.classList.remove('input-error', 'input-valid'); return; }
    if (val.length < 2) {
        hint.textContent = 'At least 2 characters';
        hint.className = 'input-hint error';
        input.classList.add('input-error');
        input.classList.remove('input-valid');
    } else if (!/^[a-zA-Z0-9_]+$/.test(val)) {
        hint.textContent = 'Letters, numbers, underscore only';
        hint.className = 'input-hint error';
        input.classList.add('input-error');
        input.classList.remove('input-valid');
    } else {
        hint.textContent = '';
        hint.className = 'input-hint';
        input.classList.remove('input-error');
        input.classList.add('input-valid');
    }
});

// ===== AUTH SUBMIT =====
document.getElementById('authSubmit').addEventListener('click', async () => {
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value;
    const errorEl  = document.getElementById('authError');
    const submitBtn = document.getElementById('authSubmit');

    if (!username || !password) { errorEl.textContent = 'Please fill in all fields'; return; }

    if (authMode === 'register') {
        if (username.length < 2 || username.length > 20) { errorEl.textContent = 'Username must be 2–20 characters'; return; }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) { errorEl.textContent = 'Username: letters, numbers, underscore only'; return; }
        if (password.length < 6) { errorEl.textContent = 'Password must be at least 6 characters'; return; }
        if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) { errorEl.textContent = 'Password needs both letters and numbers'; return; }
        if (!validateConfirmPassword()) { errorEl.textContent = 'Passwords do not match'; return; }
    }

    submitBtn.disabled = true;
    submitBtn.classList.add('loading');
    errorEl.textContent = '';

    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const body = { username, password };
    if (authMode === 'register') {
        body.country = document.getElementById('authCountry').value;
        body.email = document.getElementById('authEmail').value.trim();
    }

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) { errorEl.textContent = data.error; return; }
        currentUser = { username: data.username, country: data.country || '' };
        onLoggedIn();
    } catch {
        errorEl.textContent = 'Connection error. Please try again.';
    } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('loading');
    }
});

// ===== TOGGLE LOGIN / REGISTER =====
function setRegisterFields(show) {
    const fields = ['emailGroup', 'confirmGroup', 'countryGroup'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (show) { el.classList.remove('field-hidden'); el.style.display = ''; }
        else { el.classList.add('field-hidden'); }
    });
    const bar = document.getElementById('strengthBar');
    if (show) { bar.classList.remove('field-hidden'); bar.style.display = ''; }
    else { bar.classList.add('field-hidden'); }
}

// Initialize hidden state
setRegisterFields(false);

document.getElementById('authToggleBtn').addEventListener('click', () => {
    authMode = authMode === 'login' ? 'register' : 'login';
    const isReg = authMode === 'register';
    document.getElementById('authFormTitle').textContent = isReg ? 'Create Account' : 'Sign In';
    document.getElementById('authSubmit').textContent    = isReg ? 'Create Account' : 'Sign In';
    document.getElementById('authToggleBtn').textContent =
        isReg ? 'Already have an account? Sign in' : 'New here? Create an account';
    setRegisterFields(isReg);
    document.getElementById('authError').textContent = '';
    // Clear validation states
    document.getElementById('usernameHint').textContent = '';
    document.getElementById('confirmHint').textContent = '';
    document.getElementById('authUsername').classList.remove('input-error', 'input-valid');
    document.getElementById('authConfirmPassword').classList.remove('input-error', 'input-valid');
    updateStrengthBar();
});

document.getElementById('authUsername').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
        if (authMode === 'register') document.getElementById('authEmail').focus();
        else document.getElementById('authPassword').focus();
    }
});
document.getElementById('authEmail').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('authPassword').focus();
});
document.getElementById('authPassword').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
        if (authMode === 'register') document.getElementById('authConfirmPassword').focus();
        else document.getElementById('authSubmit').click();
    }
});
document.getElementById('authConfirmPassword').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('authSubmit').click();
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    currentUser = null;
    document.getElementById('authUsername').value = '';
    document.getElementById('authPassword').value = '';
    document.getElementById('authError').textContent = '';
    document.getElementById('gameInstructions').style.display = 'none';
    showAuthScreen();
});

// ===== LEADERBOARD =====
let currentLbTab = 'global';

document.getElementById('leaderboardBtn').addEventListener('click', showLeaderboard);
document.getElementById('leaderboardClose').addEventListener('click', () => {
    document.getElementById('leaderboardOverlay').style.display = 'none';
});

document.querySelectorAll('.lb-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.lb-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentLbTab = btn.dataset.tab;
        loadLeaderboardTab(currentLbTab);
    });
});

function showLeaderboard() {
    document.getElementById('leaderboardOverlay').style.display = 'flex';
    loadLeaderboardTab(currentLbTab);
}

function fmtScore(ms) {
    const s  = Math.floor(ms / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${s}.${String(cs).padStart(2, '0')}s`;
}

async function loadLeaderboardTab(tab) {
    const contentEl = document.getElementById('leaderboardContent');
    contentEl.textContent = 'Loading...';

    try {
        const urlMap = { global: '/api/leaderboard', mine: '/api/scores/me', countries: '/api/leaderboard/countries' };
        const res = await fetch(urlMap[tab]);
        if (res.status === 401) { contentEl.textContent = 'Login to see your scores.'; return; }
        const rows = await res.json();

        const empty = { global: 'No scores yet. Be the first!', mine: 'No scores yet. Play a game!', countries: 'No country data yet.' };
        if (!rows.length) { contentEl.textContent = empty[tab]; return; }

        const table = document.createElement('table');
        table.className = 'lb-table';

        if (tab === 'global') {
            table.innerHTML = `<thead><tr><th>#</th><th>Player</th><th>Country</th><th>Time</th><th>Steps</th></tr></thead>`;
            const tbody = document.createElement('tbody');
            rows.forEach((row, i) => {
                const tr = document.createElement('tr');
                if (currentUser && row.username === currentUser.username) tr.className = 'lb-me';
                const flag = row.country ? countryFlag(row.country) : '🏳';
                const name = row.country ? countryName(row.country) : '—';
                tr.innerHTML = `<td>${i + 1}</td><td>${row.username}</td><td>${flag} ${name}</td><td>${fmtScore(row.score_ms)}</td><td>${row.steps}</td>`;
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);

        } else if (tab === 'countries') {
            table.innerHTML = `<thead><tr><th>#</th><th>Country</th><th>Players</th><th>Best</th><th>Avg</th></tr></thead>`;
            const tbody = document.createElement('tbody');
            rows.forEach((row, i) => {
                const tr = document.createElement('tr');
                const flag = countryFlag(row.country);
                const name = countryName(row.country);
                const isMe = currentUser && currentUser.country === row.country;
                if (isMe) tr.className = 'lb-me';
                tr.innerHTML = `<td>${i + 1}</td><td>${flag} ${name}</td><td>${row.players}</td><td>${fmtScore(row.best_ms)}</td><td>${fmtScore(row.avg_ms)}</td>`;
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);

        } else {
            table.innerHTML = `<thead><tr><th>#</th><th>Time</th><th>Steps</th><th>Date</th></tr></thead>`;
            const tbody = document.createElement('tbody');
            rows.forEach((row, i) => {
                const tr = document.createElement('tr');
                const date = new Date(row.played_at).toLocaleDateString();
                tr.innerHTML = `<td>${i + 1}</td><td>${fmtScore(row.score_ms)}</td><td>${row.steps}</td><td>${date}</td>`;
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
        }

        contentEl.innerHTML = '';
        contentEl.appendChild(table);
    } catch {
        contentEl.textContent = 'Failed to load scores.';
    }
}

// ===== GAME STATE =====
let enemies = [];
let rafId = null;
let lastRafTime = 0;
let gameRunning = false;

// The whole simulation runs on currentElapsedMs: it only advances while frames are drawn and
// slows down with the world, so hiding the tab or triggering slow motion never earns free score.
// Every "...At" / "...Until" value below is a point on this clock.
let currentElapsedMs = 0;
let elapsedSeconds = 0;
const MAX_STEP_MS = 50;
let nextSpawnAt, nextHelperAt, nextChatterAt, nextPathAt;

// Helper (decoy, "the intern") — attracted enemies chase it; drawn on canvas
let helperPos = null;  // { x, y, until }

// Per-run stats
let closestCall   = Infinity; // min edge-to-edge px between player and any enemy
let enemiesDodged = 0;        // enemies that came close, then were left DODGE_RADIUS behind
const DODGE_RADIUS = 150;
let milestoneShown = new Set();
let milestoneTimer = null;
const MILESTONES = { 10: 'STILL EMPLOYED!', 21: '21 SECONDS! YOU SURVIVED!', 30: 'UNREASONABLY ALIVE!', 45: 'HR IS CONCERNED', 60: 'ARE YOU OK?' };
const MAX_ENEMIES = 200;

// Dash
let isDashing = false;
let dashUntil = 0;
let dashReadyAt = 0;
let invincibleUntil = 0;
const DASH_DURATION = 180;
const DASH_COOLDOWN = 2000;

// Repel pulse (A+S+D+F simultaneously)
const REPEL_RADIUS        = 120;  // px from player center — repel trigger zone
const REPEL_PUSH_DISTANCE = 190;  // px from player center enemies are pushed to
const REPEL_COOLDOWN      = 4000; // ms between pulses
let repelReadyAt = 0;
const repelKeys = new Set();

// Near-miss combo — grazing enemies fills the coffee meter and refunds dash cooldown
const GRAZE_GAP       = 12;
const COMBO_WINDOW    = 2500;
const GRAZE_DASH_REFUND = 150;
let combo = 0, bestCombo = 0, comboUntil = 0, nerve = 0;

// Coffee rampage — full meter lets the player bowl enemies over
const COFFEE_FULL      = 100;
const RAMPAGE_DURATION = 3500;
let coffee = 0, rampageUntil = 0, bowled = 0;

// Last-chance clutch — once per run (refilled at 21s) a lethal hit becomes slow motion
const CLUTCH_WINDOW = 1100; // real ms to react
const CLUTCH_SPEED  = 0.05;
let clutchReady = true, clutchLeft = 0, clutchKiller = null, clutchSaves = 0;

// Office events and the weekday boss
const EVENT_INTERVAL = 8000;
const WIFI_DURATION  = 1800;
const DAY_LENGTH     = 10000;
const DAYS = [
    ['MON', 'MONDAY HAS ARRIVED'],
    ['TUE', 'TUESDAY. SOMEHOW WORSE.'],
    ['WED', 'WEDNESDAY. STILL NOT FRIDAY.'],
    ['THU', 'THURSDAY. SO CLOSE. SO FAR.']
];
let eventQueue = [], nextEventAt, wifiUntil = 0, nextDayAt, dayIndex = -1, weeksSurvived = 0;

// High score (local)
let highScore = parseInt(localStorage.getItem('dodge_highscore') || '0');
highScoreDisplay.textContent = `Best: ${highScore}s`;

// Player
let playerPath = [];
let playerPos = {
    x: Math.floor(gameArea.clientWidth / 2 - player.clientWidth / 2),
    y: Math.floor(gameArea.clientHeight / 2 - player.clientHeight / 2)
};
player.style.transform = `translate(${playerPos.x}px, ${playerPos.y}px)`;

// Keys
let keys = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };

document.addEventListener('keydown', (event) => {
    if (event.key in keys) keys[event.key] = true;
    // A held Space must not spend the clutch: that has to be a fresh press
    if (event.key === ' ' && !(clutchLeft > 0 && event.repeat)) triggerDash();
    if (event.key.toLowerCase() === 'e') triggerRampage();
    if (['a','s','d','f'].includes(event.key.toLowerCase())) {
        repelKeys.add(event.key.toLowerCase());
        if (gameRunning && repelKeys.size === 4) triggerRepel();
    }
});
document.addEventListener('keyup', (event) => {
    if (event.key in keys) keys[event.key] = false;
    repelKeys.delete(event.key.toLowerCase());
});
// keyup never arrives if focus leaves the window mid-press
window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    repelKeys.clear();
    touchTarget = null;
});

// Touch: follow-finger (mobile moves toward wherever finger is)
let touchTarget = null; // { x, y } in gameArea coords

function setTouchTarget(touch) {
    const r = gameArea.getBoundingClientRect();
    const x = touch.clientX - r.left, y = touch.clientY - r.top;
    touchTarget = window.View3D ? View3D.unproject(x, y) : { x, y };
}

// Second finger (or any new tap during a clutch) = dash, or rampage when the coffee is full
gameArea.addEventListener('touchstart', e => {
    if (e.target.closest('#muteBtn, #backToIndex')) return; // let these receive their click
    e.preventDefault();
    if (clutchLeft > 0) triggerDash();
    else if (e.touches.length > 1) { if (!triggerRampage()) triggerDash(); }
    setTouchTarget(e.touches[0]);
}, { passive: false });

gameArea.addEventListener('touchmove', e => {
    e.preventDefault();
    setTouchTarget(e.touches[0]);
}, { passive: false });

gameArea.addEventListener('touchend',    e => { if (!e.touches.length) touchTarget = null; });
gameArea.addEventListener('touchcancel', () => { touchTarget = null; });

// ===== DASH =====
function triggerDash() {
    if (!gameRunning) return;
    if (clutchLeft > 0) surviveClutch();
    else if (isDashing || currentElapsedMs < dashReadyAt) return;

    isDashing   = true;
    dashUntil   = currentElapsedMs + DASH_DURATION;
    dashReadyAt = currentElapsedMs + DASH_COOLDOWN;
    FX.ring(playerPos.x + 5, playerPos.y + 5, 45, '#00ffff');
    Sfx.dash();
}

// ===== CLUTCH (last-chance slow motion) =====
function startClutch(killer) {
    clutchReady  = false;
    clutchLeft   = CLUTCH_WINDOW;
    clutchKiller = killer;
    gameArea.classList.add('clutch');
    showMilestone(TOUCH ?'TAP!!! TAP!!!' : 'SPACE!!! SPACE!!!', CLUTCH_WINDOW);
    Sfx.clutch();
}

function surviveClutch() {
    clutchLeft = 0;
    clutchSaves++;
    nerve += 250;
    invincibleUntil = currentElapsedMs + 900;
    gameArea.classList.remove('clutch');
    pushEnemies(150, 230);
    FX.ring(playerPos.x + 5, playerPos.y + 5, 230, '#ffffff');
    FX.burst(playerPos.x + 5, playerPos.y + 5, ['#fff', '#ffe34d', '#ff5447'], 40, 0.5);
    FX.shake(8);
    Sfx.fanfare();
    showMilestone('CLUTCH!!! 🫀', 900);
}

// ===== COFFEE RAMPAGE =====
function triggerRampage() {
    if (!gameRunning || clutchLeft > 0 || coffee < COFFEE_FULL) return false;
    coffee = 0;
    rampageUntil    = currentElapsedMs + RAMPAGE_DURATION;
    invincibleUntil = rampageUntil + 500; // never end a rampage inside an enemy
    showMilestone('☕ CAFFEINE RAMPAGE!!!', 1000);
    FX.shake(6);
    Sfx.fanfare();
    return true;
}

function bowlOver(e) {
    const cx = e.x + e.size / 2, cy = e.y + e.size / 2;
    bowled++;
    nerve += 20;
    FX.burst(cx, cy, ['#fff', '#6ea8ff', '#ffd700'], 8, 0.35);
    if (bowled % 2) FX.pop(cx, cy - 10 - Math.random() * 40, pick(LINES.bowled), '#7cff6b', 13);
    FX.fly(e, playerPos.x + 5, playerPos.y + 5);
    Sfx.bowl();
}

// ===== NEAR-MISS COMBO =====
function graze(e) {
    combo = currentElapsedMs < comboUntil ? combo + 1 : 1;
    comboUntil  = currentElapsedMs + COMBO_WINDOW;
    bestCombo   = Math.max(bestCombo, combo);
    nerve      += 10 * combo;
    coffee      = Math.min(COFFEE_FULL, coffee + 14 + 2 * Math.min(combo, 6)); // ~5 near misses per cup
    dashReadyAt -= GRAZE_DASH_REFUND;
    FX.pop(playerPos.x + 5, playerPos.y - 16, combo > 1 ? `${pick(LINES.graze)} ×${combo}` : pick(LINES.graze),
        combo > 9 ? '#ff6ec7' : combo > 4 ? '#ffa53d' : '#ffe34d', 14 + Math.min(combo, 10));
    Sfx.graze(combo);
}

// ===== REPEL PULSE =====
// Throws every enemy within radius out to pushTo px from the player; returns how many moved
function pushEnemies(radius, pushTo) {
    const pcx = playerPos.x + PLAYER_SIZE / 2;
    const pcy = playerPos.y + PLAYER_SIZE / 2;
    let pushed = 0;

    for (const e of enemies) {
        const ecx = e.x + e.size / 2;
        const ecy = e.y + e.size / 2;
        const dx  = ecx - pcx;
        const dy  = ecy - pcy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= radius) {
            let nx, ny;
            if (dist < 0.1) {
                const angle = Math.random() * Math.PI * 2;
                nx = Math.cos(angle);
                ny = Math.sin(angle);
            } else {
                nx = dx / dist;
                ny = dy / dist;
            }
            e.shoved = { x: e.x, y: e.y, at: currentElapsedMs }; // lets the 3D view animate the jump
            e.x = pcx + nx * pushTo - e.size / 2;
            e.y = pcy + ny * pushTo - e.size / 2;
            pushed++;
        }
    }
    return pushed;
}

function triggerRepel() {
    if (clutchLeft > 0 || currentElapsedMs < repelReadyAt) return;
    if (!pushEnemies(REPEL_RADIUS, REPEL_PUSH_DISTANCE)) return; // nobody nearby — don't burn the cooldown

    repelReadyAt = currentElapsedMs + REPEL_COOLDOWN;
    showMilestone('KEYBOARD SMASH!');
    FX.ring(playerPos.x + PLAYER_SIZE / 2, playerPos.y + PLAYER_SIZE / 2, REPEL_PUSH_DISTANCE, '#ff9900');
    FX.pop(playerPos.x, playerPos.y - 20, 'ASDFASDF!!', '#ff9900', 18);
    FX.shake(4);
}

// ===== PLAYER =====

// Speeds in px per 50ms tick
const WALK_SPEED    = 16;
const RAMPAGE_SPEED = 22;
const DASH_SPEED    = 35;
const KICK_BOOST    = 1.45; // short burst when setting off or changing direction
const KICK_DURATION = 110;

let heading = { x: 0, y: -1 };  // last direction moved: a dash from standstill goes this way
let wasMoving = false;
let kickUntil = 0;
let wobble = { x: 0, y: 0, vx: 0, vy: 0 }; // spring that stretches and tilts the face
let playerFace = '😎';
let trail = [];                 // recent { x, y, at }, drawn as afterimages

function movePlayer(dt = 50) {
    const kick = currentElapsedMs < kickUntil ? KICK_BOOST : 1;
    const step = (isDashing ? DASH_SPEED : (currentElapsedMs < rampageUntil ? RAMPAGE_SPEED : WALK_SPEED) * kick) * (dt / 50);
    let dx = 0, dy = 0;

    if (touchTarget) {
        // Follow-finger: move toward touch point
        const cx  = playerPos.x + 5;
        const cy  = playerPos.y + 5;
        const tdx = touchTarget.x - cx;
        const tdy = touchTarget.y - cy;
        const d   = Math.sqrt(tdx * tdx + tdy * tdy);
        const reach = Math.min(step, d); // land on the finger instead of jittering around it
        if (d > 2) { dx = (tdx / d) * reach; dy = (tdy / d) * reach; }
    } else {
        if (keys.ArrowUp)    dy -= step;
        if (keys.ArrowDown)  dy += step;
        if (keys.ArrowLeft)  dx -= step;
        if (keys.ArrowRight) dx += step;
        if (dx !== 0 && dy !== 0) { dx /= Math.sqrt(2); dy /= Math.sqrt(2); }
    }
    if (isDashing && !dx && !dy) { dx = heading.x * step; dy = heading.y * step; }

    const moved = Math.hypot(dx, dy);
    if (moved > 0) {
        const dir = { x: dx / moved, y: dy / moved };
        if (!wasMoving || dir.x * heading.x + dir.y * heading.y < 0.5) { // set off, or turned 60°+
            kickUntil = currentElapsedMs + KICK_DURATION;
            FX.burst(playerPos.x + 5 - dir.x * 10, playerPos.y + 5 - dir.y * 10, ['#777', '#aaa'], 4, 0.08);
        }
        heading = dir;
    }
    wasMoving = moved > 0;
    animatePlayer(dt, moved / (dt / 50) / WALK_SPEED);

    playerPos.x = Math.max(0, Math.min(gameArea.clientWidth - player.clientWidth, playerPos.x + dx));
    playerPos.y = Math.max(0, Math.min(gameArea.clientHeight - player.clientHeight, playerPos.y + dy));
    player.style.transform = `translate(${playerPos.x}px, ${playerPos.y}px)`;
    // One path point per 50ms of play, so "steps" doesn't depend on the monitor's refresh rate
    if (currentElapsedMs >= nextPathAt) {
        nextPathAt = currentElapsedMs + 50;
        playerPath.push({ x: playerPos.x, y: playerPos.y });
    }
}

// Jelly physics: stretch along the direction of travel, lean into it, overshoot when stopping.
// speed is relative to walking (0 = still, 1 = walking, ~2 = dashing). Looks only, no effect on the hitbox.
function animatePlayer(dt, speed) {
    const s = dt / 1000;
    const pull = Math.min(speed, 1.8);
    for (const axis of ['x', 'y']) {
        const v = 'v' + axis;
        wobble[v] += ((heading[axis] * pull - wobble[axis]) * 600 - wobble[v] * 22) * s;
        wobble[axis] += wobble[v] * s;
    }
    const stretch = Math.min(0.5, Math.hypot(wobble.x, wobble.y) * 0.24);
    const angle = Math.atan2(wobble.y, wobble.x);
    document.getElementById('playerFace').style.transform = REDUCED_MOTION ? '' :
        `translate(-50%, -50%) rotate(${angle}rad) scale(${1 + stretch}, ${1 - stretch * 0.6}) rotate(${wobble.x * 0.28 - angle}rad)`;

    trail.push({ x: playerPos.x + 5, y: playerPos.y + 5, at: currentElapsedMs });
    trail = trail.filter(t => currentElapsedMs - t.at < 160);
}

function drawTrail() {
    if (REDUCED_MOTION) return;
    const strength = isDashing ? 0.55 : 0.22;
    const size = currentElapsedMs < rampageUntil ? 40 : 22;
    let last = { x: playerPos.x + 5, y: playerPos.y + 5 };
    for (let i = trail.length - 1; i >= 0; i--) {
        const t = trail[i];
        if (Math.hypot(t.x - last.x, t.y - last.y) < 12) continue; // even spacing, nothing while standing
        gameCtx.globalAlpha = strength * (1 - (currentElapsedMs - t.at) / 160);
        drawEmoji(gameCtx, playerFace, t.x, t.y, size);
        last = t;
    }
    gameCtx.globalAlpha = 1;
}

// ===== ENEMIES =====
// type: email | call | meeting (drift toward the player), deadline (telegraphed charge),
//       replyall (straight-line ring), boss (the weekday)
const ENEMY_LOOK = { email: ['📧', '💬', '🔔'], call: ['📞'], meeting: ['📅'], deadline: ['⏰'], replyall: ['📨'] };
const SAFE_SPAWN_DISTANCE = 140;

function createEnemy() {
    if (enemies.length >= MAX_ENEMIES) return;

    const centerX = gameArea.clientWidth / 2;
    const centerY = gameArea.clientHeight / 2;
    const minDist = Math.max(gameArea.clientWidth, gameArea.clientHeight) / 4;

    // Re-roll spots on top of the player (unfair) or already out of range (camping a corner was free)
    let ex, ey;
    for (let attempt = 0; attempt < 8; attempt++) {
        const angle = Math.random() * 2 * Math.PI;
        const dist  = minDist + Math.random() * minDist;
        ex = Math.max(0, Math.min(gameArea.clientWidth - 10,  centerX + Math.cos(angle) * dist));
        ey = Math.max(0, Math.min(gameArea.clientHeight - 10, centerY + Math.sin(angle) * dist));
        const toPlayer = Math.hypot(ex - playerPos.x, ey - playerPos.y);
        if (toPlayer > SAFE_SPAWN_DISTANCE && toPlayer < minDist * 2) break;
        if (attempt === 7) return;
    }

    const sz   = Math.random();
    const size = sz < 0.8 ? 10 : sz < 0.9 ? 20 : 30;
    const type = size === 10 ? 'email' : size === 20 ? 'call' : 'meeting';

    enemies.push({ type, emoji: pick(ENEMY_LOOK[type]), x: ex, y: ey, size, xSpeed: (Math.random() - 0.5) * 6, ySpeed: (Math.random() - 0.5) * 6 });
}

// Difficulty ramp: one more deadline every 5 seconds, promoted from an email the player can see coming
function promoteDeadline() {
    const quota = Math.min(Math.floor(elapsedSeconds / 5), 12);
    if (enemies.filter(e => e.type === 'deadline').length >= quota) return;
    const e = pick(enemies.filter(e => e.type === 'email' && Math.hypot(e.x - playerPos.x, e.y - playerPos.y) > 200));
    if (!e) return;
    Object.assign(e, { type: 'deadline', emoji: '⏰', size: 14, state: 'wander', stateUntil: currentElapsedMs + 600 });
    FX.pop(e.x, e.y - 16, pick(LINES.chatter.deadline), '#ff5447', 14);
}

// wander → lock (stands still, shows its line) → charge (straight line) → wander
function moveDeadline(e, pcx, pcy, dtScale) {
    const now = currentElapsedMs;
    const dx = pcx - (e.x + e.size / 2), dy = pcy - (e.y + e.size / 2);
    if (e.state === 'lock') {
        if (e.stateUntil - now > 250) e.aim = Math.atan2(dy, dx); // stops tracking before it fires
        if (now >= e.stateUntil) { e.state = 'charge'; e.stateUntil = now + 600; }
    } else if (e.state === 'charge') {
        e.x += Math.cos(e.aim) * 22 * dtScale;
        e.y += Math.sin(e.aim) * 22 * dtScale;
        if (now >= e.stateUntil) { e.state = 'wander'; e.stateUntil = now + 1200 + Math.random() * 1200; }
    } else {
        drift(e, dx, dy, dtScale);
        if (now >= e.stateUntil && Math.hypot(dx, dy) < 420) {
            e.state = 'lock';
            e.stateUntil = now + 700;
            e.aim = Math.atan2(dy, dx);
            Sfx.lock();
        }
    }
}

function drift(e, dx, dy, dtScale) {
    const d    = Math.hypot(dx, dy) || 1;
    const pull = currentElapsedMs < rampageUntil ? -4 : 2; // everyone flees a caffeinated player
    e.x += (dx / d * pull + e.xSpeed) * (Math.random() * 0.5 + 0.75) * dtScale;
    e.y += (dy / d * pull + e.ySpeed) * (Math.random() * 0.5 + 0.75) * dtScale;
}

const PLAYER_SIZE   = 10;

// Returns danger 0..1, which drives the heartbeat
function updateEnemies(dt = 50) {
    const px       = playerPos.x;
    const py       = playerPos.y;
    const pcx      = px + PLAYER_SIZE / 2;
    const pcy      = py + PLAYER_SIZE / 2;
    const now      = currentElapsedMs;
    const maxDim   = Math.max(gameArea.clientWidth, gameArea.clientHeight);
    const dtScale  = dt / 50;
    const rampaging  = now < rampageUntil;
    const invincible = isDashing || clutchLeft > 0 || now < invincibleUntil;
    const buffering  = now < wifiUntil;
    let danger  = 0;
    let nearest = Infinity;

    enemies = enemies.filter(enemyObj => {
        if (!gameRunning) return true; // already dead this tick: leave the scene as it was

        const centerDist = Math.hypot(pcx - enemyObj.x - enemyObj.size / 2, pcy - enemyObj.y - enemyObj.size / 2);
        const isBoss   = enemyObj.type === 'boss';
        const isBullet = enemyObj.type === 'replyall';
        if (centerDist < DODGE_RADIUS / 2) enemyObj.threatened = true;
        else if (centerDist > DODGE_RADIUS && enemyObj.threatened) { enemyObj.threatened = false; enemiesDodged++; }

        // Cull if drifted too far (or, for a reply-all, once it has flown through)
        if (isBullet ? now > enemyObj.expiresAt : !isBoss && centerDist > maxDim / 2) return false;

        const gap = Math.max(0, centerDist - (enemyObj.size + PLAYER_SIZE) / 2);
        if (gap < closestCall) closestCall = gap;
        if (gap < nearest) nearest = gap;
        if (gap < 150) danger += (1 - gap / 150) ** 2 * (isBoss ? 2 : 1);
        if (enemyObj.state === 'lock') danger += 0.4;

        if (gap > 50) enemyObj.grazed = false;
        else if (gap < GRAZE_GAP && !enemyObj.grazed && !rampaging && clutchLeft <= 0) {
            enemyObj.grazed = true;
            graze(enemyObj);
        }

        // Target: helper decoy if attracted, otherwise player
        let targetX = px, targetY = py;
        if (enemyObj.attractedToHelper && helperPos) {
            targetX = helperPos.x;
            targetY = helperPos.y;
        }

        if (buffering || now < (enemyObj.stunnedUntil || 0)) {
            // frozen in place
        } else if (isBullet) {
            if (now > enemyObj.launchAt) { enemyObj.x += enemyObj.xSpeed * dtScale; enemyObj.y += enemyObj.ySpeed * dtScale; }
        } else if (isBoss) {
            const speed = 3 + dayIndex * 0.7 + weeksSurvived;
            enemyObj.x += (pcx - enemyObj.x - enemyObj.size / 2) / (centerDist || 1) * speed * dtScale;
            enemyObj.y += (pcy - enemyObj.y - enemyObj.size / 2) / (centerDist || 1) * speed * dtScale;
        } else if (enemyObj.type === 'deadline') {
            moveDeadline(enemyObj, pcx, pcy, dtScale);
        } else {
            drift(enemyObj, targetX - enemyObj.x, targetY - enemyObj.y, dtScale);
        }

        // Bounce off walls (a reply-all ring may start and end outside the arena)
        if (isBullet) { /* no walls */ }
        else if (enemyObj.x <= 0 || enemyObj.x >= gameArea.clientWidth - enemyObj.size) {
            enemyObj.xSpeed = -enemyObj.xSpeed;
            enemyObj.x = Math.max(0, Math.min(gameArea.clientWidth - enemyObj.size, enemyObj.x));
        }
        if (!isBullet && (enemyObj.y <= 0 || enemyObj.y >= gameArea.clientHeight - enemyObj.size)) {
            enemyObj.ySpeed = -enemyObj.ySpeed;
            enemyObj.y = Math.max(0, Math.min(gameArea.clientHeight - enemyObj.size, enemyObj.y));
        }

        // A caffeinated player is drawn bigger, so reach further too
        if (rampaging && gap < 14 && now >= (enemyObj.stunnedUntil || 0)) {
            if (!isBoss) { bowlOver(enemyObj); return false; }
            enemyObj.stunnedUntil = now + 1200;
            FX.pop(pcx, pcy - 24, `NOT TODAY, ${DAYS[dayIndex][0]}!`, '#7cff6b', 20);
            FX.shake(8);
        }

        // AABB collision (dash, clutch and rampage are invincible)
        if (!invincible && clutchLeft <= 0 && now >= (enemyObj.stunnedUntil || 0) &&
            !(px + PLAYER_SIZE < enemyObj.x || px > enemyObj.x + enemyObj.size ||
              py + PLAYER_SIZE < enemyObj.y || py > enemyObj.y + enemyObj.size)) {
            if (clutchReady) startClutch(enemyObj);
            else endGame(enemyObj);
        }
        return true;
    });

    player.classList.toggle('near-miss', nearest < GRAZE_GAP);
    return clutchLeft > 0 ? 1 : Math.min(1, danger / 2.2 + Math.min(0.25, elapsedSeconds / 80));
}

// ===== OFFICE EVENTS =====
function runEvents() {
    const now = currentElapsedMs;

    if (now >= nextEventAt) {
        nextEventAt = now + EVENT_INTERVAL;
        if ((eventQueue.shift() || pick(['replyall', 'wifi'])) === 'replyall') startReplyAll();
        else {
            wifiUntil = now + WIFI_DURATION;
            showMilestone('📶 WI-FI DOWN — EVERYONE IS BUFFERING', WIFI_DURATION);
            Sfx.warn();
        }
    }

    if (now >= nextDayAt) startNextDay();
}

// A ring of emails closes in on the player, with one gap to escape through
function startReplyAll() {
    const RADIUS = 230, COUNT = 22, GAP = 1.9; // gap in radians
    const cx = playerPos.x + PLAYER_SIZE / 2, cy = playerPos.y + PLAYER_SIZE / 2;
    const gapStart = Math.random() * Math.PI * 2;
    for (let i = 0; i < COUNT; i++) {
        const a = gapStart + GAP + (Math.PI * 2 - GAP) * i / (COUNT - 1);
        enemies.push({
            type: 'replyall', emoji: '📨', size: 10,
            x: cx + Math.cos(a) * RADIUS - 5, y: cy + Math.sin(a) * RADIUS - 5,
            xSpeed: -Math.cos(a) * 4, ySpeed: -Math.sin(a) * 4,
            launchAt: currentElapsedMs + 900, expiresAt: currentElapsedMs + 5500
        });
    }
    showMilestone('⚠ SOMEONE HIT REPLY-ALL ⚠', 1200);
    Sfx.warn();
}

// Mon → Thu: the boss speeds up. Friday: everything explodes, short weekend, then Monday again, faster.
function startNextDay() {
    dayIndex++;
    if (dayIndex === DAYS.length) {
        enemies.forEach(e => {
            FX.burst(e.x, e.y, ['#ffd700', '#ff6ec7', '#00ffcc'], 4, 0.4);
            FX.fly(e, playerPos.x, playerPos.y);
        });
        enemies = [];
        FX.confetti(playerPos.x, playerPos.y);
        weeksSurvived++;
        dayIndex  = -1;
        nextDayAt = currentElapsedMs + 8000;
        clutchReady = true;
        showMilestone('🎉 IT\'S FRIDAY!!! 🎉', 2000);
        Sfx.fanfare();
        return;
    }
    nextDayAt = currentElapsedMs + DAY_LENGTH;
    if (!enemies.some(e => e.type === 'boss')) {
        const size = 64;
        enemies.push({
            type: 'boss', size, xSpeed: 0, ySpeed: 0,
            x: playerPos.x < gameArea.clientWidth  / 2 ? gameArea.clientWidth  - size : 0,
            y: playerPos.y < gameArea.clientHeight / 2 ? gameArea.clientHeight - size : 0
        });
    }
    showMilestone(DAYS[dayIndex][1], 1400);
    FX.shake(10);
    Sfx.warn();
}

// Now and then, someone nearby has something to say
function chatter() {
    const e = pick(enemies.filter(e => LINES.chatter[e.type] && Math.hypot(e.x - playerPos.x, e.y - playerPos.y) < 350));
    if (e) FX.pop(e.x, e.y - 18, pick(LINES.chatter[e.type]), '', 11, true);
}

// ===== HELPER DECOY =====
function createHelper() {
    helperPos = {
        x: Math.random() * (gameArea.clientWidth  - 20),
        y: Math.random() * (gameArea.clientHeight - 20),
        until: currentElapsedMs + 3000
    };
    enemies.forEach(e => { e.attractedToHelper = Math.random() < 0.3; });
    FX.pop(helperPos.x + 10, helperPos.y - 16, pick(LINES.intern), '', 12, true);
}

// ===== MILESTONE FLASH =====
function showMilestone(text, duration = 700) {
    const el = document.getElementById('milestone');
    if (!el) return;
    clearTimeout(milestoneTimer);
    el.textContent = text;
    el.style.opacity = '1';
    milestoneTimer = setTimeout(() => { el.style.opacity = '0'; }, duration);
}

// ===== PATH DRAWING =====
function drawPlayerPath() {
    if (playerPath.length < 2) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'path-canvas';
    canvas.width = gameArea.clientWidth;
    canvas.height = gameArea.clientHeight;
    Object.assign(canvas.style, { position: 'absolute', top: '0', left: '0', zIndex: '999', pointerEvents: 'none' });
    gameArea.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = 'rgba(0, 255, 0, 1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playerPath[0].x, playerPath[0].y);
    for (let i = 1; i < playerPath.length - 1; i++) {
        const cp = { x: (playerPath[i].x + playerPath[i + 1].x) / 2, y: (playerPath[i].y + playerPath[i + 1].y) / 2 };
        ctx.bezierCurveTo(playerPath[i].x, playerPath[i].y, cp.x, cp.y, playerPath[i + 1].x, playerPath[i + 1].y);
    }
    ctx.lineTo(playerPath[playerPath.length - 1].x, playerPath[playerPath.length - 1].y);
    ctx.stroke();
}

// Draws a scaled, fitted path trace inside the game-over panel
function drawPathInPanel(containerEl) {
    if (playerPath.length < 2) return;

    // Bounding box of the actual path
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of playerPath) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
    }

    const PAD   = 22;
    const CW    = 370;
    const CH    = 120;
    const pathW = (maxX - minX) || 1;
    const pathH = (maxY - minY) || 1;
    const scale = Math.min((CW - PAD * 2) / pathW, (CH - PAD * 2) / pathH);
    const offX  = PAD + ((CW - PAD * 2) - pathW * scale) / 2;
    const offY  = PAD + ((CH - PAD * 2) - pathH * scale) / 2;

    const tx = x => offX + (x - minX) * scale;
    const ty = y => offY + (y - minY) * scale;

    const canvas  = document.createElement('canvas');
    canvas.width  = CW;
    canvas.height = CH;
    canvas.style.cssText = 'width:100%;border-radius:10px;display:block;';

    const ctx = canvas.getContext('2d');

    // Dark background
    ctx.fillStyle = '#06060f';
    ctx.fillRect(0, 0, CW, CH);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CW; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y <= CH; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    // Glowing path
    ctx.save();
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur  = 7;
    ctx.strokeStyle = 'rgba(0,255,136,0.9)';
    ctx.lineWidth   = 2;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(tx(playerPath[0].x), ty(playerPath[0].y));
    for (let i = 1; i < playerPath.length - 1; i++) {
        const cpx = (playerPath[i].x + playerPath[i + 1].x) / 2;
        const cpy = (playerPath[i].y + playerPath[i + 1].y) / 2;
        ctx.bezierCurveTo(tx(playerPath[i].x), ty(playerPath[i].y), tx(cpx), ty(cpy), tx(playerPath[i + 1].x), ty(playerPath[i + 1].y));
    }
    ctx.lineTo(tx(playerPath[playerPath.length - 1].x), ty(playerPath[playerPath.length - 1].y));
    ctx.stroke();
    ctx.restore();

    // Start marker — green dot
    ctx.save();
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur  = 10;
    ctx.fillStyle   = '#00ff88';
    ctx.beginPath();
    ctx.arc(tx(playerPath[0].x), ty(playerPath[0].y), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Death marker — red dot
    ctx.save();
    ctx.shadowColor = '#FF4136';
    ctx.shadowBlur  = 12;
    ctx.fillStyle   = '#FF4136';
    ctx.beginPath();
    ctx.arc(tx(playerPath[playerPath.length - 1].x), ty(playerPath[playerPath.length - 1].y), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    containerEl.appendChild(canvas);
}

// ===== CANVAS RENDER =====
function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    gameCanvas.width  = gameArea.clientWidth * dpr;
    gameCanvas.height = gameArea.clientHeight * dpr;
    gameCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    window.View3D?.resize();
}
window.addEventListener('resize', resizeCanvas);

function drawBoss(e) {
    const { x, y, size } = e;
    gameCtx.fillStyle = '#f5f1e6';
    gameCtx.beginPath();
    gameCtx.roundRect(x, y, size, size, 8);
    gameCtx.fill();
    gameCtx.fillStyle = '#d92b2b';
    gameCtx.fillRect(x, y + 4, size, 18);
    gameCtx.fillStyle = '#fff';
    gameCtx.font = '900 14px Arial, sans-serif';
    gameCtx.textAlign = 'center';
    gameCtx.textBaseline = 'middle';
    gameCtx.fillText(DAYS[dayIndex][0], x + size / 2, y + 14);
    drawEmoji(gameCtx, currentElapsedMs < (e.stunnedUntil || 0) ? '😵' : '😡', x + size / 2, y + 43, 32);
}

function drawFrame() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
    if (window.View3D) { // the 3D scene is underneath; this canvas only carries the text
        View3D.render();
        FX.draw(gameCtx, gameArea.clientWidth);
        return;
    }

    if (helperPos) drawEmoji(gameCtx, '🙋', helperPos.x + 10, helperPos.y + 10, 26);

    // Deadline charge lines: a thin line while tracking, solid once the aim is final
    for (const e of enemies) {
        if (e.state !== 'lock') continue;
        const cx = e.x + e.size / 2, cy = e.y + e.size / 2;
        const final = e.stateUntil - currentElapsedMs <= 250;
        gameCtx.strokeStyle = final ? 'rgba(255,60,60,0.85)' : 'rgba(255,60,60,0.35)';
        gameCtx.lineWidth = final ? 4 : 2;
        gameCtx.beginPath();
        gameCtx.moveTo(cx, cy);
        gameCtx.lineTo(cx + Math.cos(e.aim) * 264, cy + Math.sin(e.aim) * 264);
        gameCtx.stroke();
    }

    // Enemies: the emoji is a little larger than the hitbox, so close calls go the player's way
    gameCtx.globalAlpha = currentElapsedMs < wifiUntil ? 0.4 : 1;
    for (const e of enemies) {
        if (e.type === 'boss') drawBoss(e);
        else drawEmoji(gameCtx, e.emoji, e.x + e.size / 2, e.y + e.size / 2, e.size + 8);
    }
    gameCtx.globalAlpha = 1;

    if (gameRunning) drawTrail();
    FX.draw(gameCtx, gameArea.clientWidth);
}

function setFace(face) {
    if (face === playerFace) return;
    playerFace = face;
    document.getElementById('playerFace').textContent = face;
}

function drawHud() {
    const rampaging = currentElapsedMs < rampageUntil;
    setFace(rampaging ? '🤪' : clutchLeft > 0 ? '🫣' : Heart.face());
    player.classList.toggle('dashing', isDashing);
    player.classList.toggle('rampage', rampaging);
    player.classList.toggle('protected', !rampaging && currentElapsedMs < invincibleUntil);

    const dashLeft = Math.max(0, dashReadyAt - currentElapsedMs);
    dashIndicator.style.width = `${100 * (1 - dashLeft / DASH_COOLDOWN)}%`;

    const full = coffee >= COFFEE_FULL;
    const level = rampaging ? (rampageUntil - currentElapsedMs) / RAMPAGE_DURATION : coffee / COFFEE_FULL;
    document.getElementById('coffeeIndicator').style.width = `${100 * level}%`;
    document.getElementById('coffeeHint').textContent =
        !full ? '☕' : TOUCH ?'☕ 2 FINGERS = RAMPAGE!' : '☕ PRESS E!';
    document.getElementById('coffeeHud').classList.toggle('full', full);
    document.getElementById('clutchIcon').style.opacity = clutchReady ? 1 : 0.2;
    Heart.draw();
}

// ===== RAF GAME LOOP =====
function gameLoop(timestamp) {
    if (!gameRunning) return;
    const realDt = lastRafTime ? Math.min(timestamp - lastRafTime, MAX_STEP_MS) : 16;
    lastRafTime = timestamp;

    if (clutchLeft > 0) {
        clutchLeft -= realDt;
        if (clutchLeft <= 0) { endGame(clutchKiller); return; }
    }
    const dt = clutchLeft > 0 ? realDt * CLUTCH_SPEED : realDt;

    currentElapsedMs += dt;
    elapsedSeconds   = Math.floor(currentElapsedMs / 1000);
    isDashing        = currentElapsedMs < dashUntil;
    const cs = Math.floor((currentElapsedMs % 1000) / 10);
    scoreDisplay.textContent = `Progress: ${elapsedSeconds}.${String(cs).padStart(2, '0')}s`;

    if (MILESTONES[elapsedSeconds] && !milestoneShown.has(elapsedSeconds)) {
        milestoneShown.add(elapsedSeconds);
        showMilestone(MILESTONES[elapsedSeconds], 1400);
        if (elapsedSeconds === 21) { // the goal in the game's title deserves a party
            clutchReady = true;
            FX.confetti(playerPos.x, playerPos.y);
            Sfx.fanfare();
        }
    }

    if (currentElapsedMs >= nextSpawnAt)   { nextSpawnAt   = currentElapsedMs + 100;  createEnemy(); promoteDeadline(); }
    if (currentElapsedMs >= nextChatterAt) { nextChatterAt = currentElapsedMs + 1500; chatter(); }
    if (currentElapsedMs >= nextHelperAt)  { nextHelperAt  = currentElapsedMs + 5000; createHelper(); }
    if (helperPos && currentElapsedMs >= helperPos.until) helperPos = null;
    runEvents();

    movePlayer(dt);
    const danger = updateEnemies(dt);
    FX.update(dt);
    drawFrame();
    if (!gameRunning) return; // died this tick: keep the final scene on screen

    Heart.update(realDt, danger);
    drawHud();
    rafId = requestAnimationFrame(gameLoop);
}

// ===== END GAME =====
function endGame(killer) {
    if (!gameRunning) return;
    gameRunning = false;

    cancelAnimationFrame(rafId);
    clearTimeout(milestoneTimer);
    document.getElementById('milestone').style.opacity = '0';
    clutchLeft = 0;
    gameArea.classList.remove('clutch');
    player.className = 'player';
    setFace('💀');
    window.View3D?.playDeathScene();
    document.getElementById('vignette').style.opacity = '0';
    FX.shake(12);
    pauseMusic();
    Sfx.flatline();
    playGameOverSound();

    const finalMs   = Math.round(currentElapsedMs);
    const finalSecs = finalMs / 1000;
    playerPath.push({ x: playerPos.x, y: playerPos.y });

    const causeOfDeath = pick(LINES.death[killer.type]);
    const shortOfBest  = highScore - finalSecs;
    const shortOfGoal  = 21 - finalSecs;
    const hook = highScore === 0 || shortOfBest <= -1 ? '🏆 NEW PERSONAL BEST!'
        : shortOfBest > 0 && shortOfBest < 3 ? `Only ${shortOfBest.toFixed(1)}s off your best. ONE more go.`
        : shortOfGoal > 0 ? `${shortOfGoal.toFixed(1)}s short of 21. You can take them.`
        : 'You beat 21! Can you make it to Friday?';

    // Update local high score
    if (Math.floor(finalSecs) > highScore) {
        highScore = Math.floor(finalSecs);
        localStorage.setItem('dodge_highscore', highScore);
        highScoreDisplay.textContent = `Best: ${highScore}s`;
    }

    // Submit score to server
    if (currentUser) {
        fetch('/api/scores', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scoreMs: finalMs, steps: playerPath.length })
        }).catch(console.error);
    }

    // ── Star rating ──────────────────────────────────────────────────
    let stars, rank, rankColor;
    if (finalSecs >= 21)      { stars = 5; rank = 'LEGENDARY';    rankColor = '#FF6EC7'; }
    else if (finalSecs >= 15) { stars = 4; rank = 'IMPRESSIVE';   rankColor = '#FFD700'; }
    else if (finalSecs >= 10) { stars = 3; rank = 'NOT BAD';      rankColor = '#00CFFF'; }
    else if (finalSecs >= 5)  { stars = 2; rank = 'KEEP GOING';   rankColor = '#aaa'; }
    else                      { stars = 1; rank = 'JUST STARTED'; rankColor = '#777'; }

    // ── Badges ───────────────────────────────────────────────────────
    const badgeHTML = [
        ...[...milestoneShown].map(s => `${s}s SURVIVED`),
        clutchSaves && `🫀 CLUTCH ×${clutchSaves}`,
        bowled && `☕ ${bowled} BOWLED OVER`,
        weeksSurvived && `🎉 SAW FRIDAY ×${weeksSurvived}`
    ].filter(Boolean)
        .map((text, i) => `<span class="go-badge" style="animation-delay:${0.5 + i * 0.12}s">${text}</span>`)
        .join('');

    // ── Overlay ──────────────────────────────────────────────────────
    const overlay = document.createElement('div');
    overlay.className = 'go-overlay';
    overlay.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.75);z-index:1000;';
    document.body.appendChild(overlay);

    // ── Panel ────────────────────────────────────────────────────────
    const panel = document.createElement('div');
    panel.className = 'go-panel';
    panel.innerHTML = `
        <div class="go-title">GAME OVER</div>
        <div class="go-cause"><b>Cause of death:</b> ${causeOfDeath}</div>
        <div class="go-player">
            <span class="go-player-flag">${currentUser ? (countryFlag(currentUser.country) || '🎮') : '🎮'}</span>
            <span class="go-player-name">${currentUser ? currentUser.username : 'Guest'}</span>
        </div>
        <div class="go-time" id="goTimeCounter">0.00s</div>
        <div class="go-stars" id="goStars"></div>
        <div class="go-rank" id="goRank" style="color:${rankColor};animation-delay:0.9s">${rank}</div>
        <div class="go-hook">${hook}</div>
        <div class="go-restart" id="goRestart" style="visibility:hidden">${TOUCH ? 'Tap' : 'Press Enter / Space'} to restart</div>
        <div id="goPathCanvas" style="margin-bottom:4px;"></div>
        <div style="color:rgba(255,255,255,0.2);font-size:10px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:14px;">Your route this round</div>
        <div class="go-stats">
            <div class="go-stat" style="animation-delay:1.0s">
                <div class="go-stat-label">Peak heart rate</div>
                <div class="go-stat-value">♥ ${Math.round(Heart.peak)}</div>
            </div>
            <div class="go-stat" style="animation-delay:1.05s">
                <div class="go-stat-label">Best ever</div>
                <div class="go-stat-value">${highScore}s</div>
            </div>
            <div class="go-stat" style="animation-delay:1.1s">
                <div class="go-stat-label">Best combo</div>
                <div class="go-stat-value">×${bestCombo}</div>
            </div>
            <div class="go-stat" style="animation-delay:1.15s">
                <div class="go-stat-label">Enemies dodged</div>
                <div class="go-stat-value">${enemiesDodged}</div>
            </div>
            <div class="go-stat" style="animation-delay:1.2s">
                <div class="go-stat-label">Closest call</div>
                <div class="go-stat-value">${closestCall < 1 ? '&lt;1' : Math.round(closestCall)}px</div>
            </div>
            <div class="go-stat" style="animation-delay:1.25s">
                <div class="go-stat-label">Nerve points</div>
                <div class="go-stat-value">${nerve.toLocaleString()}</div>
            </div>
        </div>
        <div class="go-badges">${badgeHTML}</div>
        ${currentUser ? '<div class="go-saved" style="animation-delay:1.5s">Score saved to leaderboard!</div>' : ''}
    `;
    document.body.appendChild(panel);

    if (!window.View3D) drawPlayerPath();
    drawPathInPanel(document.getElementById('goPathCanvas'));

    // Animated time counter (counts up from 0 to final time over 1.3s)
    const timeEl     = document.getElementById('goTimeCounter');
    const countStart = performance.now();
    const countDur   = 1300;
    (function tick(now) {
        const p  = Math.min((now - countStart) / countDur, 1);
        const ms = Math.round(finalMs * p);
        const s  = Math.floor(ms / 1000);
        const cs = Math.floor((ms % 1000) / 10);
        timeEl.textContent = `${s}.${String(cs).padStart(2, '0')}s`;
        if (p < 1) requestAnimationFrame(tick);
    })(performance.now());

    // Stars pop in one by one
    const starsEl = document.getElementById('goStars');
    for (let i = 0; i < 5; i++) {
        const star = document.createElement('span');
        star.className = 'go-star';
        star.textContent = i < stars ? '★' : '☆';
        star.style.color = i < stars ? '#FFD700' : 'rgba(255,255,255,0.15)';
        star.style.animationDelay = (1.0 + i * 0.12) + 's';
        starsEl.appendChild(star);
    }

    // Leaderboard button
    const lbBtn = document.createElement('button');
    lbBtn.className   = 'go-lb-btn';
    lbBtn.textContent = 'View Leaderboard';
    lbBtn.addEventListener('click', showLeaderboard);
    panel.appendChild(lbBtn);

    // Restart almost at once ("one more go"), but not on a key still held from the run
    setTimeout(() => {
        document.getElementById('goRestart').style.visibility = 'visible';

        function restart(e) {
            if (e.type === 'keydown' && (e.repeat || (e.key !== 'Enter' && e.key !== ' '))) return;
            if (e.target.closest?.('button, #leaderboardOverlay')) return;
            if (document.getElementById('leaderboardOverlay').style.display === 'flex') return;
            e.preventDefault();
            document.body.removeChild(overlay);
            document.body.removeChild(panel);
            document.removeEventListener('keydown', restart);
            document.removeEventListener('touchstart', restart);
            startGame();
        }
        document.addEventListener('keydown', restart);
        document.addEventListener('touchstart', restart, { passive: false });
    }, 800);
}

// ===== START GAME =====
function startGame() {
    // Remove path-trace canvas from previous game-over (not the game canvas)
    const pathCanvas = gameArea.querySelector('canvas.path-canvas');
    if (pathCanvas) gameArea.removeChild(pathCanvas);

    resizeCanvas();

    playerPos = {
        x: gameArea.clientWidth / 2 - player.clientWidth / 2,
        y: gameArea.clientHeight / 2 - player.clientHeight / 2
    };
    player.style.transform = `translate(${playerPos.x}px, ${playerPos.y}px)`;
    player.className = 'player';

    playerPath = [{ x: playerPos.x, y: playerPos.y }];
    enemies = [];
    elapsedSeconds   = 0;
    currentElapsedMs = 0;
    isDashing        = false;
    dashUntil = dashReadyAt = repelReadyAt = invincibleUntil = 0;
    repelKeys.clear();
    heading   = { x: 0, y: -1 };
    wobble    = { x: 0, y: 0, vx: 0, vy: 0 };
    trail     = [];
    wasMoving = false;
    kickUntil = 0;
    closestCall      = Infinity;
    enemiesDodged    = 0;
    milestoneShown   = new Set();
    helperPos        = null;
    combo = bestCombo = comboUntil = nerve = 0;
    coffee = rampageUntil = bowled = 0;
    clutchReady = true;
    clutchLeft = clutchSaves = 0;
    nextSpawnAt = 100; nextPathAt = 50; nextHelperAt = 5000; nextChatterAt = 1500;
    eventQueue = ['wifi', 'replyall']; // a breather first: most runs used to end around 6-9s
    nextEventAt = 7000;
    nextDayAt   = 27000; // between two office events, shortly after the 21s party
    wifiUntil = weeksSurvived = 0;
    dayIndex  = -1;
    FX.reset();
    Heart.reset();
    window.View3D?.reset();
    gameRunning = true;

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    for (let i = 0; i < (isMobile ? 10 : 40); i++) createEnemy();

    lastRafTime   = 0;
    rafId = requestAnimationFrame(gameLoop);
    playMusic();
}

// ===== MUSIC (Web Audio API) =====
let audioCtx = null;
let masterGain = null;
let bgNodes = [];
let musicMuted = false;
let arpeggioTimer = null;

function ensureCtx() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = musicMuted ? 0 : 0.22;
        masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
}

function stopBgNodes() {
    clearTimeout(arpeggioTimer);
    bgNodes.forEach(n => { try { n.stop(); } catch(_) {} });
    bgNodes = [];
}

// Soft sine pluck — one note at a time
function pluckNote(freq, vol, when) {
    const osc = audioCtx.createOscillator();
    const g   = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, when + 1.6);
    osc.connect(g); g.connect(masterGain);
    osc.start(when); osc.stop(when + 1.7);
    bgNodes.push(osc, g);
}

function playMusic() {
    ensureCtx();
    stopBgNodes();
    if (musicMuted) return;

    const now = audioCtx.currentTime;

    // --- deep sub-bass breath (very soft) ---
    const sub = audioCtx.createOscillator();
    const subG = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.value = 55; // A1
    subG.gain.setValueAtTime(0, now);
    subG.gain.linearRampToValueAtTime(0.06, now + 3);
    sub.connect(subG); subG.connect(masterGain);
    sub.start(now);
    bgNodes.push(sub, subG);

    // --- slow breathing LFO on sub ---
    const breathLfo = audioCtx.createOscillator();
    const breathG   = audioCtx.createGain();
    breathLfo.frequency.value = 0.12;
    breathG.gain.value = 0.03;
    breathLfo.connect(breathG); breathG.connect(subG.gain);
    breathLfo.start(now);
    bgNodes.push(breathLfo, breathG);

    // --- warm pad (Am chord: A3, C4, E4) slowly fading in ---
    const padNotes = [220, 261.63, 329.63, 440];
    padNotes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const f   = audioCtx.createBiquadFilter();
        const g   = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq + (i % 2 === 0 ? 0.5 : -0.5); // subtle chorus detune
        f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 1;
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.04 - i * 0.006, now + 4 + i);
        osc.connect(f); f.connect(g); g.connect(masterGain);
        osc.start(now);
        bgNodes.push(osc, f, g);
    });

    // --- pentatonic arpeggio: Am pentatonic A3 C4 D4 E4 G4 ---
    const arpScale = [220, 261.63, 293.66, 329.63, 392.00, 440, 523.25, 587.33];
    let arpIdx = 0;
    const playArp = () => {
        if (!audioCtx || musicMuted) return;
        const t = audioCtx.currentTime;
        pluckNote(arpScale[arpIdx % arpScale.length], 0.055, t);
        // every 4th note add a soft octave below for depth
        if (arpIdx % 4 === 0) pluckNote(arpScale[arpIdx % arpScale.length] / 2, 0.03, t + 0.01);
        arpIdx++;
        arpeggioTimer = setTimeout(playArp, 480 - 260 * Heart.stress()); // races along with the heart
    };
    // stagger start so pad fades in first
    arpeggioTimer = setTimeout(playArp, 2000);
}

function pauseMusic() {
    stopBgNodes();
}

function playGameOverSound() {
    if (musicMuted) return;
    ensureCtx();
    const now = audioCtx.currentTime;
    const out  = audioCtx.destination;

    // Warm reverb-like tail: convolver simulation via two delayed echoes
    function warmNote(freq, startTime, duration, peakVol, pitchDrop) {
        const osc  = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator(); // slight detune for warmth
        const filt = audioCtx.createBiquadFilter();
        const g    = audioCtx.createGain();

        osc.type  = 'triangle';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        osc2.frequency.setValueAtTime(freq * 1.004, startTime); // subtle chorus
        if (pitchDrop) {
            osc.frequency.linearRampToValueAtTime(freq * pitchDrop, startTime + duration);
            osc2.frequency.linearRampToValueAtTime(freq * 1.004 * pitchDrop, startTime + duration);
        }

        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(1800, startTime);
        filt.frequency.linearRampToValueAtTime(600, startTime + duration * 0.6);

        g.gain.setValueAtTime(0, startTime);
        g.gain.linearRampToValueAtTime(peakVol, startTime + 0.06);
        g.gain.setValueAtTime(peakVol, startTime + duration * 0.3);
        g.gain.exponentialRampToValueAtTime(0.001, startTime + duration + 0.5);

        osc.connect(filt);  osc2.connect(filt);
        filt.connect(g);    g.connect(out);

        osc.start(startTime);  osc.stop(startTime + duration + 0.6);
        osc2.start(startTime); osc2.stop(startTime + duration + 0.6);
    }

    // Bittersweet descending melody: C5 → Bb4 → Ab4 → G4
    // Sounds musical and warm, but the minor descent feels gently disappointing
    const melody = [
        { freq: 523.25, t: 0.0,  dur: 0.55, vol: 0.10, drop: 0.99 },
        { freq: 466.16, t: 0.42, dur: 0.55, vol: 0.10, drop: 0.98 },
        { freq: 415.30, t: 0.84, dur: 0.55, vol: 0.09, drop: 0.97 },
        { freq: 392.00, t: 1.28, dur: 1.20, vol: 0.09, drop: 0.94 }, // long final note droops
    ];
    melody.forEach(n => warmNote(n.freq, now + n.t, n.dur, n.vol, n.drop));

    // Soft harmony pad underneath (Am-ish chord: A3 + E4)
    [[220, 0.1, 2.4], [329.63, 0.08, 2.0]].forEach(([freq, vol, dur]) => {
        const osc = audioCtx.createOscillator();
        const g   = audioCtx.createGain();
        osc.type  = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, now + 0.1);
        g.gain.linearRampToValueAtTime(vol, now + 0.5);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(g); g.connect(out);
        osc.start(now + 0.1); osc.stop(now + dur + 0.1);
    });

    // Gentle soft thud at the start (muffled kick feel)
    const kick = audioCtx.createOscillator();
    const kickG = audioCtx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(120, now);
    kick.frequency.exponentialRampToValueAtTime(40, now + 0.18);
    kickG.gain.setValueAtTime(0.18, now);
    kickG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    kick.connect(kickG); kickG.connect(out);
    kick.start(now); kick.stop(now + 0.25);
}


document.getElementById('muteBtn').addEventListener('click', () => {
    musicMuted = !musicMuted;
    document.getElementById('muteBtn').classList.toggle('muted', musicMuted);
    if (masterGain) {
        masterGain.gain.setTargetAtTime(musicMuted ? 0 : 0.22,audioCtx.currentTime, 0.1);
    }
    if (!musicMuted && gameRunning) playMusic();
});

// ===== EVENT LISTENERS =====
document.getElementById('backToIndex').addEventListener('click', () => {
    if (confirm('Are you sure you want to leave the game?')) window.location.href = 'index.html';
});

document.getElementById('startButton').addEventListener('click', () => {
    document.getElementById('gameInstructions').style.display = 'none';
    startGame();
});

// ===== INIT =====
checkAuth();
