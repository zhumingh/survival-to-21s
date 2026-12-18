// What a player keeps: stars, the things brought home, the levels reached. Guests keep it in this browser;
// signing in puts it together with what the account already has (POST /api/progress), and nothing is lost.
//
// Also Track: anonymous counts of how runs go, so levels can be judged by numbers (npm run report).

const STAR = { there: 1, alone: 2, quest: 4 }; // bits: got there; without AI (or, where there is none, without the last chance); the level's quest

const Progress = {
    KEY: 'survival_progress',
    data: null,
    owner: '', // username, or '' for a guest

    empty() { return { stars: {}, lost: {}, best: 0, won: [], home: [], reached: [], learned: [], days: [] }; },

    open() {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(this.KEY)); } catch { /* blocked or damaged: start over */ }
        this.data = { ...this.empty(), ...saved?.data };
        this.owner = saved?.owner || '';
        this.data.best = Math.max(this.data.best, 1000 * (parseInt(localStorage.getItem('dodge_highscore')) || 0)); // from before there was progress
    },

    save() {
        this.changes = (this.changes || 0) + 1;
        try { localStorage.setItem(this.KEY, JSON.stringify({ owner: this.owner, data: this.data })); } catch { /* private window */ }
        clearTimeout(this.timer);
        if (this.owner) this.timer = setTimeout(() => this.sync(), 800);
    },

    // A guest's progress moves into the account; another account's does not
    async signedIn(username) {
        if (this.owner && this.owner !== username) this.data = this.empty();
        this.owner = username;
        await this.sync();
    },

    signedOut() {
        this.owner = '';
        this.data = this.empty();
        this.save();
        localStorage.removeItem('dodge_highscore');
    },

    async sync() {
        const { changes } = this;
        try {
            const res = await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this.data) });
            if (!res.ok) return;
            const data = await res.json(), sent = this.data;
            if (changes !== this.changes) return this.save(); // something was earned meanwhile: send that, too
            this.data = { ...data, lost: { ...data.lost, ...sent.lost } }; // a lucky streak ended here: believe this device
            if (this.data.look?.id !== sent.look?.id) window.View3D?.setLook(this.data.look?.id); // chosen on another device
            localStorage.setItem(this.KEY, JSON.stringify({ owner: this.owner, data: this.data }));
        } catch { /* offline: the next save tries again */ }
    },

    stars(key) { const bits = this.data.stars[key] || 0; return [1, 2, 4].filter(bit => bits & bit).length; },
    get allStars() { return Object.values(LEVELS).reduce((sum, { key }) => sum + this.stars(key), 0); },

    // Returns only the stars that are new
    earn(key, bits) {
        const had = this.data.stars[key] || 0;
        this.data.stars[key] = had | bits;
        if (bits & ~had) this.save();
        return bits & ~had;
    },

    has(list, item) { return this.data[list].includes(item); },
    add(list, item) { if (this.has(list, item)) return false; this.data[list].push(item); this.save(); return true; },

    // Levels get gentler until they are won once: a little from the start, the first one more, and all of them after every second loss in a row.
    // Nobody is told, and today's run and races are the same for everybody
    ease(key) {
        if (this.has('won', key)) return 1;
        return Math.max(0.5, (key === 'office' ? 0.6 : 0.85) - 0.08 * Math.floor((this.data.lost[key] || 0) / 2));
    },
    // Who the player chose to be (wardrobe.js); the newest choice wins on every device
    setLook(id) { this.data.look = { id, at: Date.now() }; this.save(); },
    lost(key) { this.data.lost[key] = (this.data.lost[key] || 0) + 1; this.save(); },
    won(key) { delete this.data.lost[key]; if (!this.add('won', key)) this.save(); }
};
Progress.open();

const Track = {
    queue: [],
    off: navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true,

    get visitor() {
        try { return localStorage.survival_visitor ||= Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join(''); }
        catch { return ''; }
    },

    // fields: level (key), kind ('story' | 'daily' | 'race'), ms, detail
    event(type, fields = {}) {
        if (this.off || !this.visitor) return;
        this.queue.push({ type, ...fields, at: Date.now() });
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.flush(), 4000);
    },

    flush() {
        if (!this.queue.length) return;
        const now = Date.now(), events = this.queue.splice(0, 50).map(({ at, ...e }) => ({ ...e, ago: now - at }));
        navigator.sendBeacon?.('/api/events', new Blob([JSON.stringify({ visitor: this.visitor, events })], { type: 'application/json' }));
    }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) Track.flush(); });
window.addEventListener('pagehide', () => Track.flush());
