// Level 4's two films.
//   TheShop  something you were good at, once
//   TheSong  plays back the notes of this very run: the near misses, with their own timing

import * as THREE from './vendor/three.min.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const LAMP = new THREE.Color('#ffc070'), RAIN = new THREE.Color('#8fa8d8'), PINK = new THREE.Color('#ff9ad0');

export class TheShop extends StageFilm {
    constructor(view) {
        super(view, {
            mood: 'shop', cuts: [0, 2.9, 5.4, 7.7, 9.6],
            captions: [
                { from: 0.6, to: 2.8, text: 'You used to play.', zh: '你以前，是会弹琴的。' },
                { from: 3.3, to: 5.3, text: '“Show me.”', zh: '“弹给我听听。”' },
                { from: 5.9, to: 7.6, text: 'One wrong note, and the whole room wakes up.', zh: '一个错音，整间屋子都醒了。' },
                { from: 8.0, to: 9.6, text: 'Play it badly.', zh: '弹错了也没关系。', title: true }
            ]
        });
    }

    shoot(shot, u, t, now) {
        const awake = smooth(5.95, 6.9, t);
        this.power = 0.13 + 0.87 * awake;
        Sky.hold = t < 5.9 ? 'shop' : 'lamplight';
        Heart.update(this.dt, smooth(7.6, 8.2, t) * 0.5);
        this.view.tint.copy(RAIN).lerp(LAMP, awake);
        Object.assign(this, this.view.office.userData.marks.piano, { awake });
        [this.shotWindow, this.shotKeys, this.shotWake, this.shotRun][shot].call(this, u, now);
    }

    // After hours, among things that used to make sound
    shotWindow(u) {
        const { x, z } = this, walk = smooth(0, 2.6, u), hx = mix(x + 270, x + 96, walk);
        this.pose({ x: hx, z: z + 112, yaw: -Math.PI / 2 - 0.35 * walk, run: walk < 1 ? 0.3 : 0, face: 'tired' });
        this.view.placeKid({ x: hx + 48, z: z + 126, yaw: -Math.PI / 2, run: walk < 1 ? 0.25 : 0 });
        this.lamp(RAIN, hx - 60, 110, z + 130, 90);
        this.camera([mix(x - 250, x - 150, smooth(0, 2.9, u)), 62, z + 236 - u * 8], [mix(x - 20, x + 26, walk), 58, z + 20], 0.7);
    }

    shotKeys(u) {
        const { x, z } = this, sat = smooth(1.2, 1.9, u);
        this.pose({ x, z: z + 62, sit: true, lift: -6, yaw: Math.PI - 1.9 * (1 - sat), nod: 0.12 + 0.16 * sat, typing: sat > 0.9, face: sat < 0.6 ? 'unsure' : '🙂' });
        this.view.placeKid({ x: x + 98, z: z + 30, yaw: -0.75, arms: 0.15 + 0.5 * smooth(0.3, 0.7, u) * (1 - sat) });
        this.lamp(LAMP, x + 30, 104, z + 90, 60);
        this.camera([x + 96 - u * 6, 68, z + 208 - u * 10], [x + 42, 48, z + 44], 1.3);
    }

    shotWake(u) {
        const { view, x, z } = this, hit = u - 0.5;
        this.pose({ x, z: z + 62, sit: true, lift: -6 + (hit > 0 && hit < 0.3 ? 5 : 0), yaw: Math.PI, typing: true, nod: 0.2, turn: hit > 0.5 ? Math.sin(u * 6) * 0.5 : 0, face: '😱' });
        view.placeKid({ x: x + 66, z: z + 70, yaw: Math.PI - 0.6, arms: smooth(0.8, 1.2, u), wave: 1 });
        if (hit > 0 && !REDUCED_MOTION) for (let i = 0; i < 3; i++) { // the note itself, crossing the room
            const p = clamp((hit - i * 0.16) / 1.1);
            if (p > 0 && p < 1) view.billboard(view.discs, x, 60, z + 34, 30 + p * 560, this.color.set('#ffcf8a').multiplyScalar((1 - p) ** 1.5 * 0.34));
        }
        this.toys.forEach((e, i) => {
            const up = smooth(0.8 + e.c * 0.6, 1.2 + e.c * 0.6, u), side = i % 2 ? 1 : -1;
            if (up) this.toy(e, i, x + side * (64 + e.a * 260), mix(-20, 16 + e.b * 60, up), z + 40 + e.c * 110, Math.PI - side * 0.5, 1.1);
        });
        this.lamp(LAMP, x, 120, z + 90, 60 + 120 * this.awake);
        this.camera([x - 20 + u * 14, mix(70, 122, smooth(0.4, 2.2, u)), z + mix(176, 330, smooth(0.4, 2.2, u))], [x, 62, z], 0.6);
    }

    shotRun(u, now) {
        const { x, z } = this, k = clamp(u / 1.15), rise = smooth(0.6, 1.8, u), px = mix(x, 0, k), pz = mix(z + 110, 0, k);
        this.pose({ x: px, z: pz, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.2 : 0, face: k < 0.5 ? '😱' : 'resolved', up: k < 0.5 });
        this.view.placeKid({ x: x + 104, z: z + 62, yaw: 0, arms: 1, wave: 1 });
        this.chase(px, pz, rise);
        this.lamp(LAMP, px, 110, pz + 60, 130);
        this.handOver([x * 0.4 + 34, 38, pz + 168], [px, 33, pz], rise, now);
    }

    score() {
        const { hz } = this;
        this.note('sine', 0.1, hz(2), hz(2), 5, 0.16, { attack: 1.2 });
        this.piano(0.8, 40, 0.1, 2.4); this.piano(1.8, 43, 0.1, 2.4); // half-remembered
        this.piano(3.6, 48, 0.12, 2);
        for (const p of [41, 42]) this.piano(5.9, p, 0.42, 1.9); // the wrong note
        for (let i = 0; i < 14; i++) this.piano(6.45 + i * 0.085, 24 + [0, 3, 5, 7, 10][i % 5] + Math.floor(i / 5) * 12, 0.14, 0.7);
        this.drive(7.7, [[2, 33, 38, 41], [10, 34, 38, 41], [5, 33, 36, 41]]);
    }
}

const LAST = {
    self: 'Full of wrong notes. All of them yours.|满是错音。每一个都是你的。',
    both: 'Half of it was flawless. They hummed the other half.|一半完美无瑕。大家哼着的，是另一半。',
    ai:   'Flawless. Nobody hummed it on the way home.|毫无瑕疵。没有人哼着它回家。'
};

export class TheSong extends StageFilm {
    constructor(view, kind) {
        const [text, zh] = LAST[kind].split('|');
        super(view, {
            mood: kind === 'ai' ? 'shop' : 'lamplight', warmEnd: kind !== 'ai', cuts: [0, 3.2, 6.6, 9.9],
            captions: [
                { from: 0.4, to: 3.0, text: kind === 'ai' ? 'The song, as it was written.' : 'This is what you just played.', zh: kind === 'ai' ? '这首曲子，和谱子上一模一样。' : '这就是你刚才弹的曲子。' },
                { from: 7.0, to: 9.8, text, zh }
            ]
        });
        this.kind = kind;
        this.melody = this.compose();
        if (kind !== 'self') this.addBot();
    }

    // The run's own notes, squeezed into the film but keeping their long and short gaps; a machine keeps none
    compose() {
        const written = theme.song.map((pitch, i) => ({ at: 0.9 + i * 0.36, pitch })), played = songNotes.slice(-18);
        if (this.kind === 'ai' || played.length < 5) return written;
        const gaps = played.slice(1).map((n, i) => clamp((n.at - played[i].at) / 1000, 0.1, 1.6)), total = gaps.reduce((a, b) => a + b, 0), squeeze = Math.min(1, 5.4 / total);
        let at = 0.9;
        return played.map(({ pitch }, i) => ({ pitch, at: at += i ? Math.max(0.09, gaps[i - 1] * squeeze) : 0 }));
    }

    shade(t) { return this.kind === 'ai' ? smooth(this.length - 0.9, this.length - 0.1, t) : 0; }

    shoot(shot, u, t) {
        Object.assign(this, this.view.office.userData.marks.piano);
        this.power = this.kind === 'ai' ? 0.42 : 1;
        this.view.tint.copy(this.kind === 'ai' ? RAIN : LAMP).lerp(PINK, this.kind === 'self' ? 0.25 : 0);
        Heart.update(this.dt, 0.1, this.kind === 'ai');
        this.seatedAt(u, t, shot);
        const { x, z } = this;
        if (shot === 0) this.camera([x + 112 - u * 6, 76, z + 206 - u * 8], [x + 34, 50, z + 40], 1.2);
        else if (shot === 1) this.camera([mix(x - 150, x - 60, smooth(0, 3.4, u)), 96, z + 250], [x, 62, z + 30], 0.6);
        else if (this.kind === 'ai') this.camera([x + 236 - u * 4, 50, z + 300], [x + 92, 46, z + 90], 1);
        else this.camera([x + 78 - u * 4, 60, z + 206 - u * 7], [x + 34, 45, z + 50], 1.3);
    }

    seatedAt(u, t, shot) {
        const { view, kind, x, z } = this, last = this.melody.findLast(n => n.at <= t), hit = last ? Math.max(0, 1 - (t - last.at) * 4) : 0, sway = REDUCED_MOTION ? 0 : Math.sin(t * 1.9) * 0.07;
        // Every note goes up as a light
        if (!REDUCED_MOTION) for (const { at, pitch } of this.melody) {
            const age = t - at;
            if (age < 0 || age > 3) continue;
            const key = x - 50 + (pitch - 36) / 16 * 100;
            this.light(key + Math.sin(age * 2 + pitch) * 10, 44 + age * 46, z + 26 - age * 8, 15 + age * 9, kind === 'ai' ? '#9fc4ff' : ['#ffd27a', '#ff9ac4', '#9fe0c0', '#ffb070'][pitch % 4], (1 - age / 3) * 1.1);
        }
        if (kind !== 'ai' || shot < 2) this.toys.slice(0, 22).forEach((e, i) => { // for once, they listen
            const row = i % 2, n = (i >> 1) - 5;
            this.toy(e, i, x + n * 46 + row * 22, 15, z + 168 + row * 44 + Math.abs(n) * -9, Math.PI + n * 0.07, 0.95);
        });
        if (kind === 'ai') {
            this.placeBot(x, z + 64, Math.PI, { y: 28, size: 1.35 });
            const leave = smooth(6.6, 9.4, t);
            this.pose({ x: x + 96 + leave * 34, z: z + 118 + leave * 24, yaw: mix(-2.2, 0.9, smooth(7.6, 8.4, t)), run: leave > 0.35 && leave < 1 ? 0.25 : 0, nod: 0.16, face: 'unsure' });
            view.placeKid({ mood: 'flat', x: x + 142 + leave * 36, z: z + 112 + leave * 24, yaw: mix(-2.0, 1.0, smooth(7.3, 8.1, t)), arms: 0, run: leave > 0.3 && leave < 1 ? 0.2 : 0 });
            this.lamp(RAIN, x + 40, 110, z + 130, 70);
            return;
        }
        const done = shot === 2 ? smooth(0.1, 0.7, u) : 0; // the last chord, and turn around
        this.pose({ x: x - (kind === 'both' ? 18 : 0), z: z + 62, sit: true, lift: -6 + hit * 2, yaw: Math.PI - 0.1 - 2.3 * done, typing: done < 0.3, nod: 0.1 + hit * 0.14, roll: sway, face: shot ? 'moved' : '🙂' });
        if (kind === 'both') this.placeBot(x + 21, z + 60, Math.PI, { y: 28, size: 0.85 });
        view.placeKid({ x: x + 92, z: z + 34, yaw: -0.95 + 0.65 * done, arms: 0.15 + hit * 0.2 + 0.8 * done, wave: done, roll: sway, lift: hit * 3 + (REDUCED_MOTION ? 0 : done * Math.abs(Math.sin(u * 8)) * 8) });
        this.lamp(LAMP, x + 30, 112, z + 96, 90 + hit * 60);
    }

    score() {
        const { kind } = this, bass = [0, 9, 5, 7];
        if (kind === 'ai') for (const { at, pitch } of this.melody) { this.note('sine', at, this.hz(pitch), this.hz(pitch), 0.34, 0.26); this.note('sine', at, this.hz(pitch - 12), this.hz(pitch - 12), 0.34, 0.12); }
        else {
            for (const { at, pitch } of this.melody) this.piano(at, pitch, 0.3 + Math.sin(at * 9) * 0.06, 1.9);
            bass.forEach((p, i) => { this.piano(0.9 + i * 1.45, p + 12, 0.2, 2); this.pad(0.9 + i * 1.45, [p + 24, p + 31], 1.7, 0.05); });
            this.pad(6.8, [0, 12, 19, 28, 36], 3.2, 0.13);
        }
    }
}
