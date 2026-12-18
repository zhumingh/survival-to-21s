// Runs that can be repeated and compared: today's run, and races against a friend's shadow.
//
// Every run has a seed. The same seed brings the same enemies to the same places at the same moments (they still
// follow the player, so no two runs look alike). A shadow is the path of an earlier run, as parts of the arena's size.

// One small random generator per question, so the 40th enemy is the same whatever was asked before
function seeded(seed, what, index) {
    let a = (seed ^ Math.imul(what + 1, 0x9E3779B1) ^ Math.imul(index + 1, 0x85EBCA6B)) >>> 0;
    const next = () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    next();
    return next;
}

// A rule changes a level for one day. `theme`: what it replaces in the level; the rest is read by game.js
const RULES = {
    espresso: { icon: '☕', name: 'Double espresso', text: 'Near misses fill your coffee twice as fast.', zh: '双倍浓缩：擦身而过，咖啡加倍', coffee: 2 },
    rush:     { icon: '⏰', name: 'Everything is due', text: 'Twice the charges. Watch the red lines.', zh: '全部到期：冲刺的敌人翻倍', pace: { deadlineEvery: 3500, firstDeadlines: 2 }, crowd: 0.8 },
    heavy:    { icon: '🧱', name: 'Heavy legs', text: 'You gather speed slowly and turn wide.', zh: '双腿灌铅：起步慢，转弯大', theme: { cart: true }, crowd: 0.8 },
    dance:    { icon: '💃', name: 'Everybody dances', text: 'All move on the beat. Set off on it and fly.', zh: '全员起舞：踩着拍子出发会更快', theme: { beatMs: 520 } },
    rings:    { icon: '📨', name: 'Reply-all day', text: 'A ring every four seconds. Find the gap.', zh: '全体回复日：每四秒一个包围圈', theme: { events: [[4, 'ring'], [8, 'ring'], [12, 'ring'], [16, 'ring'], [20, 'ring']] }, crowd: 0.75 },
    nerves:   { icon: '🫀', name: 'No second chance', text: 'One touch and it is over. Fewer of them, though.', zh: '没有第二次机会：一碰就结束', clutch: false, crowd: 0.7 },
    giants:   { icon: '🐘', name: 'Big day', text: 'They are all large. They are not all slow.', zh: '大日子：个个都是大块头', sizes: [0.15, 0.5], crowd: 0.62 }
};
// What every run of 21 seconds shares, whichever scene it borrows
const SHORT = { goal: 21000, week: { from: 12, each: 2 }, events: [[6, 'freeze'], [10, 'ring']], offline: 'Not today' };

const Daily = {
    state: null, // from the server: { day, players, top, me, rival }

    async load() {
        try { this.state = await (await fetch('/api/daily')).json(); } catch { this.state = null; }
        return this.state;
    },

    get day() { return this.state?.day || new Date().toISOString().slice(0, 10); },

    // 9 scenes and 7 rules: 63 days until a day comes back. Open to everybody, also in scenes not reached yet
    plan(day = this.day) {
        const n = Math.round(Date.parse(day) / 86400000), rules = Object.keys(RULES), level = n * 4 % 9 + 1;
        let rule = rules[n * 3 % 7];
        if (LEVELS[level].beatMs && rule === 'dance' || LEVELS[level].cart && rule === 'heavy') rule = 'espresso'; // it already does that
        return { kind: 'daily', day, level, rule, seed: Math.imul(n, 2654435761) >>> 0, ease: 1 };
    },

    async finish(day, ms, ghost) {
        const had = this.state?.me?.ms || 0;
        try {
            const res = await fetch('/api/daily', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day, ms, ghost }) });
            if (!res.ok) return null;
            this.state = await res.json();
            return { ...this.state, better: ms > had };
        } catch { return null; }
    }
};

// Where somebody was, every 150 ms: x and y in thousandths of the arena
const SHADOW_STEP = 150;
const Shadow = {
    path: [],
    record(ms, x, y) {
        const n = Math.floor(ms / SHADOW_STEP);
        if (n >= 1000) return;
        while (this.path.length < (n + 1) * 2) this.path.push(Math.round(1000 * Math.max(0, Math.min(1, x))), Math.round(1000 * Math.max(0, Math.min(1, y))));
    },
    // Between two points; null once that run is over
    at(ghost, ms) {
        const t = ms / SHADOW_STEP, n = Math.floor(t) * 2, k = t % 1;
        if (n + 1 >= ghost.length) return null;
        const next = n + 3 < ghost.length ? n + 2 : n;
        return { x: (ghost[n] + (ghost[next] - ghost[n]) * k) / 1000, y: (ghost[n + 1] + (ghost[next + 1] - ghost[n + 1]) * k) / 1000 };
    }
};

const Race = {
    open: null, // the race this page was opened for

    async load() {
        const id = new URLSearchParams(location.search).get('race');
        if (!id) return null;
        try {
            const res = await fetch(`/api/races/${encodeURIComponent(id)}`);
            if (!res.ok) return null;
            const race = await res.json(), level = +Object.keys(LEVELS).find(n => LEVELS[n].key === race.level);
            return this.open = { kind: 'race', id, level, rule: race.rule in RULES ? race.rule : '', seed: race.seed, ease: race.ease, rival: { name: race.name || 'Your friend', ms: race.ms, ghost: race.ghost } };
        } catch { return null; }
    },

    // Puts this run on the server; resolves to the link, or null
    async create({ level, rule, seed, ease }, ms, ghost) {
        try {
            const res = await fetch('/api/races', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ level: LEVELS[level].key, rule: rule || '', seed, ease, ms, ghost }) });
            return res.ok ? `${location.origin}/?race=${(await res.json()).id}` : null;
        } catch { return null; }
    }
};
