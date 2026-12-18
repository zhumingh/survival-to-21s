// Presentation layer for the game: jokes, emoji sprites, particles, heartbeat, sound effects.
// Loaded before game.js. Holds no game rules; Sfx uses game.js's audioCtx / masterGain at call time.

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = window.matchMedia('(pointer: coarse)').matches;
const pick =list => list[Math.floor(Math.random() * list.length)];

// ===== JOKES =====
const LINES = {
    graze: ['PHEW!', 'NOPE!', 'EXCUSE ME!', 'NOT TODAY!', 'PERSONAL SPACE!', 'SO CLOSE!', 'RUDE!', 'MISSED ME!'],
    bowled: ['DECLINED', 'UNSUBSCRIBED', 'MUTED', 'ARCHIVED', 'LEFT ON READ', 'BLOCKED', 'MARKED AS SPAM'],
    replied: ['REPLIED ✓', 'DONE ✓', 'HANDLED ✓', 'SCHEDULED ✓', 'SUMMARIZED ✓'],
    chatter: {
        email:    ['Per my last email…', 'Just circling back!', 'Gentle reminder :)', 'Thoughts?', 'Kind regards.', 'Bumping this!'],
        call:     ['Got 5 minutes?', 'Can you hear me?', 'You\'re on mute!', 'Is now a good time?'],
        meeting:  ['Quick sync?', 'Let\'s take this offline', 'Could\'ve been an email', 'Next slide please'],
        deadline: ['DUE YESTERDAY!', 'URGENT!!', 'ASAP!!!', 'EOD TODAY!']
    },
    intern: ['I\'ll take that meeting!', 'Happy to help!!', 'Is this paid?', 'Pick me! Pick me!'],
    death: {
        email:    ['Opened an email. It had attachments.', 'Circled back on. Fatally.', 'Best regards were not survived.'],
        call:     ['Answered an unknown number.', 'Was not, in fact, on mute.'],
        meeting:  ['Trapped in a meeting that could have been an email.', 'Said "any questions?" and someone had one.'],
        deadline: ['Met the deadline. At full speed.', 'Said "I\'ll do it tomorrow". It was tomorrow.'],
        replyall: ['Reply-All. No survivors.', 'Asked 400 people to stop replying to all.'],
        boss:     ['Crushed by a weekday.', 'A classic case of the Mondays.']
    }
};

// ===== EMOJI SPRITES (pre-rendered: drawing a bitmap is far cheaper than fillText × 200) =====
const spriteCache = new Map();
function drawEmoji(ctx, emoji, cx, cy, px) {
    const key = emoji + px;
    let sprite = spriteCache.get(key);
    if (!sprite) {
        sprite = document.createElement('canvas');
        sprite.width = sprite.height = px * 3; // 1.5× padding at 2× density
        const c = sprite.getContext('2d');
        c.font = `${px * 2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(emoji, px * 1.5, px * 1.6);
        spriteCache.set(key, sprite);
    }
    ctx.drawImage(sprite, cx - px * 0.75, cy - px * 0.75, px * 1.5, px * 1.5);
}

// ===== PARTICLES, POPUPS, RINGS =====
document.fonts?.load('700 16px Fredoka'); // canvas text doesn't trigger loading by itself

const FX = {
    bits: [], pops: [], rings: [], flyers: [],

    reset() { this.bits = []; this.pops = []; this.rings = []; this.flyers = []; },

    // 3D only: a knocked-out enemy tumbles through the air, away from (fromX, fromY)
    fly(e, fromX, fromY) {
        if (!window.View3D || !e.emoji || this.flyers.length > 60) return;
        const x = e.x + e.size / 2, y = e.y + e.size / 2;
        const a = Math.atan2(y - fromY, x - fromX) + (Math.random() - 0.5) * 0.8;
        const v = 0.25 + Math.random() * 0.35;
        this.flyers.push({ emoji: e.emoji, size: e.size, x, y, h: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: 0.5 + Math.random() * 0.35, life: 1100, max: 1100 });
    },

    burst(x, y, colors, count = 12, speed = 0.25) {
        for (let i = 0; i < count && this.bits.length < 300; i++) {
            const a = Math.random() * Math.PI * 2;
            const v = speed * (0.4 + Math.random());
            this.bits.push({ x, y, h: 10, vh: v * (0.6 + Math.random()), vx:Math.cos(a) * v, vy: Math.sin(a) * v, life: 700, max: 700, color: pick(colors), size: 2 + Math.random() * 4 });
        }
    },

    confetti(x, y) { this.burst(x, y, ['#ffd700', '#ff6ec7', '#00ffcc', '#7cff6b', '#6ea8ff'], 110, 0.6); },

    // say: speech bubble; otherwise a bold floating word
    pop(x, y, text, color = '#ffe34d', size = 15, say = false) {
        if (this.pops.length > 14) this.pops.shift();
        const life = say ? 1500 : 800;
        // Keep words readable: bubbles don't overlap, and a new shout pushes older ones up
        for (const p of this.pops) {
            if (Math.abs(p.x - x) > 130 || Math.abs(p.y - y) > size + 12) continue;
            if (say) return;
            p.y = y - size - 14;
            p.life = Math.min(p.life, 260);
        }
        this.pops.push({ x, y, text, color, size, say, life, max: life });
    },

    ring(x, y, radius, color) { this.rings.push({ x, y, radius, color, life: 350, max: 350 }); },

    shake(strength) {
        if (REDUCED_MOTION) return;
        if (window.View3D) { View3D.shake(strength); return; }
        const s = strength;
        document.getElementById('gameCanvas').animate(
            [[0, 0], [-s, s], [s, -s / 2], [-s / 2, -s], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })),
            { duration: 220 }
        );
    },

    update(dt) {
        // Gravity pulls down the screen in 2D, and down to the floor (with a bounce) in 3D
        for (const b of [...this.bits, ...this.flyers]) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (!window.View3D) { b.vy += 0.0006 * dt; continue; }
            b.h  += b.vh * dt;
            b.vh -= 0.0016 * dt;
            if (b.h < 0) { b.h = 0; b.vh *= -0.45; }
        }
        this.flyers = this.flyers.filter(f => f.life > 0);
        for (const p of this.pops) { p.y -= 0.03 * dt; p.life -= dt; }
        for (const r of this.rings) r.life -= dt;
        this.bits  = this.bits.filter(b => b.life > 0);
        this.pops  = this.pops.filter(p => p.life > 0);
        this.rings = this.rings.filter(r => r.life > 0);
    },

    draw(ctx, width) {
        ctx.save();
        if (!window.View3D) this.drawShapes(ctx);
        this.drawRival(ctx);
        this.drawText(ctx, width);
        ctx.restore();
    },

    // The name over the shadow you are racing; without 3D, the shadow itself as well
    drawRival(ctx) {
        if (!shade || !gameRunning) return;
        const at = window.View3D ? View3D.project(shade.x, shade.y, 42) : { x: shade.x, y: shade.y - 20 };
        if (at.hidden) return;
        if (!window.View3D) { ctx.globalAlpha = 0.4; drawEmoji(ctx, '😎', shade.x, shade.y, 22); }
        ctx.globalAlpha = 0.85;
        ctx.font = '600 13px Fredoka, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(14,10,32,0.8)';
        ctx.strokeText(run.rival.name, at.x, at.y);
        ctx.fillStyle = '#a9ccff';
        ctx.fillText(run.rival.name, at.x, at.y);
    },

    drawShapes(ctx) {
        for (const b of this.bits) {
            ctx.globalAlpha = b.life / b.max;
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.size, b.size);
        }
        ctx.lineWidth = 3;
        for (const r of this.rings) {
            ctx.globalAlpha = (r.life / r.max) * 0.7;
            ctx.strokeStyle = r.color;
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.radius * (1 - r.life / r.max), 0, Math.PI * 2);
            ctx.stroke();
        }
    },

    drawText(ctx, width) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const p of this.pops) {
            ctx.globalAlpha = Math.min(1, p.life / 300);
            ctx.font = `${p.say ? 500 : 700} ${p.say ? p.size + 2 : p.size * 1.15}px Fredoka, Arial, sans-serif`;
            const half = ctx.measureText(p.text).width / 2 + 10;
            const at = window.View3D ? View3D.project(p.x, p.y, 24) : p;
            if (at.hidden) continue; // behind your eyes
            const x = Math.max(half, Math.min(width - half, at.x));
            const y = Math.max(14, at.y);
            if (p.say) {
                const tail = Math.max(x - half + 12, Math.min(x + half - 12, at.x));
                const bubble = (dy, color) => {
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.roundRect(x - half, y - 12 + dy, half * 2, 24, 12);
                    ctx.moveTo(tail - 6, y + 11 + dy); ctx.lineTo(tail + 6, y + 11 + dy); ctx.lineTo(tail, y + 18 + dy);
                    ctx.fill();
                };
                bubble(2, 'rgba(5,6,20,0.4)');
                bubble(0, '#f7f8ff');
                ctx.fillStyle = '#23263f';
                ctx.fillText(p.text, x, y + 1);
                continue;
            }
            // Shouts pop in: overshoot, then settle
            const age = Math.min(1, (p.max - p.life) / 130);
            const scale = REDUCED_MOTION ? 1 : 0.5 + 0.5 * age + 0.3 * Math.sin(age * Math.PI);
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(scale, scale);
            ctx.lineJoin = 'round';
            ctx.lineWidth = 5;
            ctx.strokeStyle = 'rgba(14,10,32,0.9)';
            ctx.strokeText(p.text, 0, 1);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, 0, 0);
            ctx.restore();
        }
    }
};

// ===== HEARTBEAT =====
// danger (0..1) sets the BPM; the same beat drives the thump, the red vignette and the ECG.
const Heart = {
    bpm: 70, peak: 70, phase: 0, pulse: 0, trace: [],

    reset() { this.bpm = this.peak = 70; this.phase = this.pulse = 0; this.trace = []; },

    // quiet: nobody is living this moment (autopilot), so the trace goes flat and nothing thumps
    update(dt, danger, quiet = false) {
        if (quiet) danger = 0;
        this.quiet = quiet;
        const target = 70 + 100 * danger; // 170 max keeps the flash under 3 per second
        this.bpm += (target - this.bpm) * Math.min(1, dt / (target > this.bpm ? 250 : 1400));
        this.peak = Math.max(this.peak, this.bpm);
        this.phase += dt * this.bpm / 60000;
        if (quiet) this.phase = this.pulse = 0;
        if (this.phase >= 1) {
            this.phase %= 1;
            this.pulse = 1;
            Sfx.thump(this.stress());
        }
        this.pulse = Math.max(0, this.pulse - dt / 320);
        this.trace.push(quiet ? 0 : this.wave(this.phase));
        if (this.trace.length > 110) this.trace.shift();
    },

    stress() { return (this.bpm - 70) / 100; },

    // Cartoon ECG: small bump, big spike, small bump
    wave(p) {
        const hump = (at, width, height) => height * Math.exp(-((p - at) ** 2) / width);
        return hump(0.12, 0.0006, 1) - hump(0.18, 0.0005, 0.45) - hump(0.06, 0.0003, 0.2) + hump(0.42, 0.003, 0.25);
    },

    face() {
        const s = this.stress();
        return s < 0.15 ? '😎' : s < 0.35 ? '🙂' : s < 0.55 ? '😬' : s < 0.8 ? '😰' : '😱';
    },

    draw() {
        const s = this.stress();
        document.getElementById('vignette').style.opacity =
            REDUCED_MOTION ? s * 0.5 : Math.min(1, s * (0.35 + this.pulse * 0.65));

        const canvas = document.getElementById('ecg');
        const ctx = canvas.getContext('2d');
        const color = this.quiet ? '#8fa6c8' : s < 0.35 ? '#3dff8f' : s < 0.7 ? '#ffd23d' : '#ff4b4b';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // The trace fades out toward the past and ends in a bright dot
        const point = (v, i) => [i * (canvas.width - 8) / 110, canvas.height * (0.68 - v * 0.55)];
        const fade = ctx.createLinearGradient(0, 0, canvas.width, 0);
        fade.addColorStop(0, color + '00');
        fade.addColorStop(0.5, color);
        ctx.strokeStyle = fade;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        this.trace.forEach((v, i) => ctx.lineTo(...point(v, i)));
        ctx.stroke();
        if (this.trace.length) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(...point(this.trace.at(-1), this.trace.length - 1), 4.5, 0, Math.PI * 2);
            ctx.fill();
        }

        const label = document.getElementById('bpm');
        label.textContent = this.quiet ? '♥ —' : `♥ ${Math.round(this.bpm)}`;
        label.style.color = color;
    }
};

// ===== SOUND EFFECTS (all synthesized, all routed through masterGain so mute works) =====
const Sfx = {
    tone(type, from, to, duration, volume, delay = 0) {
        if (!audioCtx || musicMuted) return;
        const t = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + duration);
        g.gain.setValueAtTime(volume, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + duration + 0.02);
    },
    thump(stress) { // lub-dub
        const v = 0.5 + stress * 1.6;
        this.tone('triangle', 120, 45, 0.13, v);
        this.tone('triangle', 95, 40, 0.15, v * 0.7, 0.14);
    },
    giggle(combo) { // three quick rising chirps, higher with every near miss
        const f = 620 * Math.pow(1.04, Math.min(combo, 14));
        [0, 0.08, 0.15].forEach((at, i) => this.tone('sine', f * (1 + i * 0.12), f * (1.35 + i * 0.12), 0.07, 0.22, at));
    },
    note(pitch) { // level 4: a struck string, in tune with the film's lullaby
        const f = 65.41 * 2 ** (pitch / 12);
        this.tone('triangle', f, f, 0.9, 0.42);
        this.tone('sine', f * 2, f * 2, 0.5, 0.16);
    },
    graze(combo) {
        const step = Math.min(combo, 12);
        const key = theme.key;
        if (key === 'nursery') return this.giggle(combo);
        if (key === 'sunday') { this.tone('triangle', 190, 70, 0.09, 0.8); this.tone('square', 660 + 40 * step, 880 + 40 * step, 0.08, 0.1, 0.05); return; } // a touch of the ball
        if (key === 'wedding') { for (const f of [1760, 2637]) this.tone('sine', f * (1 + step * 0.02), f * (1 + step * 0.02), 0.35, 0.12); return; } // two glasses
        if (key === 'ward') { [0, 0.11, 0.22].forEach((at, i) => this.tone('triangle', 170 + step * 5 - i * 12, 120, 0.09, 0.55, at)); return; } // he laughs: ha, ha, ha
        if (key === 'memory') { this.note([52, 55, 59, 60, 64, 67][combo % 6]); return; }
        if (key === 'desert') { this.tone('square', 520 + step * 40, 780 + step * 40, 0.06, 0.1); this.tone('square', 1040 + step * 40, 1040 + step * 40, 0.05, 0.07, 0.08); return; } // a small machine, waking
        if (key === 'forest') { this.tone('triangle', 110, 70, 0.22, 0.9); this.tone('sine', 520 + 30 * step, 780 + 30 * step, 0.16, 0.14, 0.04); return; } // a drum, and breath
        const f = 420 * Math.pow(1.06, Math.min(combo, 16));
        this.tone('square', f, f * 1.5, 0.07, 0.16);
    },
    thunder(delay) { // a crack, then a long roll; the later it comes, the duller it is
        if (!audioCtx || musicMuted || !Ambience.noise) return;
        const t = audioCtx.currentTime + delay;
        const source = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
        source.buffer = Ambience.noise;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900 - delay * 600, t);
        filter.frequency.exponentialRampToValueAtTime(60, t + 2.6);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(1.5, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
        source.connect(filter); filter.connect(g); g.connect(masterGain);
        source.start(t);
        source.stop(t + 2.9);
    },
    dash()    { this.tone('sine', 300, 1100, 0.12, 0.3); },
    bowl()  { this.tone('sawtooth', 500, 90, 0.14, 0.35); },
    warn()    { this.tone('square', 880, 860, 0.09, 0.2); this.tone('square', 880, 860, 0.09, 0.2, 0.14); },
    reply()   { this.tone('sine', 880, 1320, 0.06, 0.07); },
    lock()    { this.tone('square', 1300, 1250, 0.05, 0.08); },
    clutch()  { this.tone('sawtooth', 900, 60, 0.5, 0.6); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.18, 0.28, i * 0.1)); },
    flatline() { this.tone('sine', 990, 985, 1.3, 0.35); }
};
