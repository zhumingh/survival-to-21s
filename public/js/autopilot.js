// The AI that runs for the player while Q is held. It sees what the player sees and obeys the same speeds;
// it is simply never tired, never greedy and never afraid.
//
// Each frame it imagines walking in 16 directions (or standing still) and takes the one that stays clear the longest.

const Autopilot = {
    LOOKAHEAD: [1, 2, 3, 4.5, 6, 8, 10, 13], // 50ms ticks into the future
    WARM_UP: 400,      // ms of holding before it starts answering, so tapping Q is not a weapon
    REPLY_EVERY: 130,  // ms
    REPLY_RANGE: 130,  // px
    way: { x: 0, y: 0 },
    lastRun: 0, since: 0, nextReply: 0,

    // Answers whatever is closest, instantly and politely
    reply(me) {
        const now = currentElapsedMs;
        if (now < this.lastRun || now - this.lastRun > 100) this.since = this.nextReply = now; // just took over
        this.lastRun = now;
        if (now - this.since < this.WARM_UP || now < this.nextReply) return;
        const distance = e => Math.hypot(e.x + e.size / 2 - me.x, e.y + e.size / 2 - me.y) - e.size / 2;
        const e = enemies.filter(e => e.type !== 'boss' && distance(e) < this.REPLY_RANGE).sort((a, b) => distance(a) - distance(b))[0];
        if (!e) return;
        this.nextReply = now + this.REPLY_EVERY;
        enemies.splice(enemies.indexOf(e), 1);
        FX.fly(e, me.x, me.y);
        FX.pop(e.x + e.size / 2, e.y - 10, pick(theme.lines.replied), '#a9c8ff', 12);
        Sfx.reply();
    },

    // Returns the direction to move in; dashes by itself when walking can't avoid a hit
    steer() {
        const W = gameArea.clientWidth, H = gameArea.clientHeight;
        const me = { x: playerPos.x + PLAYER_SIZE / 2, y: playerPos.y + PLAYER_SIZE / 2 };
        this.reply(me);
        const threats = enemies
            .filter(e => Math.hypot(e.x + e.size / 2 - me.x, e.y + e.size / 2 - me.y) < 340)
            .map(e => ({ reach: (e.size + PLAYER_SIZE) / 2, at: this.LOOKAHEAD.map(tick => this.predict(e, me, tick)) }));

        const search = speed => {
            let best = null;
            for (let i = 0; i <= 16; i++) {
                const a = i / 16 * Math.PI * 2, x = i < 16 ? Math.cos(a) : 0, y = i < 16 ? Math.sin(a) : 0;
                let cost = 0.25 * (1 - x * this.way.x - y * this.way.y); // no nervous zigzag
                this.LOOKAHEAD.forEach((tick, n) => {
                    const px = Math.max(5, Math.min(W - 5, me.x + x * speed * tick)), py = Math.max(5, Math.min(H - 5, me.y + y * speed * tick));
                    const trust = 1 / (1 + tick * 0.22);
                    for (const { reach, at } of threats) {
                        const gap = Math.max(Math.abs(px - at[n].x), Math.abs(py - at[n].y)) - reach;
                        if (gap < 3) cost += 400 * trust;
                        else if (gap < 70) cost += 26 / gap * trust;
                    }
                    // Walls and corners are where runs end
                    cost += trust * (Math.max(0, 1 - Math.min(px, W - px) / 110) ** 2 + Math.max(0, 1 - Math.min(py, H - py) / 110) ** 2) * 1.6;
                });
                if (!best || cost < best.cost) best = { x, y, cost };
            }
            return best;
        };

        let best = search(isDashing ? DASH_SPEED : WALK_SPEED);
        if (best.cost > 150 && !isDashing && currentElapsedMs >= dashReadyAt) {
            best = search(DASH_SPEED);
            triggerDash();
        }
        this.way = best;
        return best;
    },

    // Where an enemy's center will be, by the rules of updateEnemies()
    predict(e, me, tick) {
        const x = e.x + e.size / 2, y = e.y + e.size / 2, now = currentElapsedMs;
        const after = at => Math.max(0, tick - Math.max(0, at - now) / 50); // ticks of movement left once it starts
        const moving = after(Math.max(wifiUntil, e.stunnedUntil || 0));
        const far = Math.hypot(me.x - x, me.y - y) || 1, ux = (me.x - x) / far, uy = (me.y - y) / far;
        if (e.type === 'replyall') { const t = Math.min(moving, after(e.launchAt)); return { x: x + e.xSpeed * t, y: y + e.ySpeed * t }; }
        if (e.type === 'boss') { const step = Math.min(far, (3 + dayIndex * 0.7 + weeksSurvived) * moving); return { x: x + ux * step, y: y + uy * step }; }
        if (e.state === 'lock' || e.state === 'charge') {
            const run = 22 * (e.state === 'lock' ? Math.min(12, after(e.stateUntil)) : Math.min(tick, Math.max(0, e.stateUntil - now) / 50));
            return { x: x + Math.cos(e.aim) * run, y: y + Math.sin(e.aim) * run };
        }
        return { x: x + (ux * 2 + e.xSpeed) * moving, y: y + (uy * 2 + e.ySpeed) * moving };
    }
};
