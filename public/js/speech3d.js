// Level 5's two films.
//   ThePaper   a speech, written down, folded eight times
//   TheSpeech  who gives it depends on who turned up

import * as THREE from './vendor/three.min.js';
import { box, model, part } from './models3d.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const WARM = new THREE.Color('#ffc890'), PINK = new THREE.Color('#ff7ac0'), COOL = new THREE.Color('#9fb8ff');
const BEAT = 0.52;

class PartyFilm extends StageFilm {
    constructor(view, film) {
        super(view, film);
        this.paper = this.addProp(new THREE.Mesh(model([part(box(13, 18, 0.4), '#ffffff'), ...[0, 1, 2, 3, 4].map(i => part(box(9 - i % 2 * 2, 0.7, 0.5), '#8f98b4', [-(i % 2), 5.5 - i * 2.6, 0]))], 1), view.officeMaterial));
        this.paper.visible = false;
    }

    holdPaper(x, z, yaw, y = 30) {
        this.paper.visible = true;
        this.paper.position.set(x + Math.sin(yaw) * 25, y, z + Math.cos(yaw) * 25);
        this.paper.rotation.set(-0.5, yaw + Math.PI, 0, 'YXZ');
    }

    petals(u, x, z) {
        if (REDUCED_MOTION) return;
        for (let i = 0; i < 40; i++) {
            const p = (u * 0.2 + i * 0.137) % 1;
            this.view.put(this.view.confetti, x + Math.sin(i * 9.1 + u) * 190, 170 * (1 - p), z + 30 + Math.cos(i * 5.7) * 80, u * 2 + i, u * 1.5 + i, 0, 5, 0.4, 4, this.color.set(['#ff9ac0', '#fff3f6', '#ffb37a', '#ffe08a'][i % 4]));
        }
    }
}

export class ThePaper extends PartyFilm {
    constructor(view) {
        super(view, {
            mood: 'garden', cuts: [0, 2.9, 5.5, 7.6, 9.5],
            captions: [
                { from: 0.5, to: 2.8, text: 'You wrote a speech. You rewrote it nine times.', zh: '你写了一份讲稿，改了九遍。' },
                { from: 3.2, to: 5.4, text: '“Please don’t make me cry.”', zh: '“求你了，别把我弄哭。”' },
                { from: 5.8, to: 7.5, text: 'Then Uncle Bob found the microphone.', zh: '然后，鲍勃叔叔拿到了话筒。' },
                { from: 7.9, to: 9.5, text: 'Dance anyway.', zh: '跳就是了。', title: true }
            ]
        });
    }

    shoot(shot, u, t, now) {
        const party = smooth(5.5, 6.2, t);
        Sky.hold = t < 5.5 ? 'garden' : 'party';
        this.view.tempo = t < 5.5 ? 0 : (t - 5.5) / BEAT;
        Heart.update(this.dt, smooth(7.4, 8, t) * 0.5);
        this.view.tint.copy(WARM).lerp(PINK, party);
        Object.assign(this, this.view.office.userData.marks.stage);
        this.paper.visible = false;
        [this.shotPaper, this.shotChild, this.shotBob, this.shotRun][shot].call(this, u, now);
    }

    shotPaper(u) {
        const { x, z } = this;
        this.pose({ x: x - 14, z: z + 92, yaw: 0.35, nod: 0.26, phone: true, roll: REDUCED_MOTION ? 0 : Math.sin(u * 3) * 0.02, face: u % 1.4 < 0.9 ? 'unsure' : 'tired' });
        this.holdPaper(x - 14, z + 92, 0.35);
        this.view.placeKid({ x: x + 120 - u * 12, z: z + 40 + u * 6, yaw: -0.9, run: 0.2 });
        this.lamp(WARM, x + 10, 90, z + 150, 90);
        this.camera([x + 34 - u * 5, 50, z + 222 - u * 12], [x + 10, 40, z + 84], 0.7);
    }

    shotChild(u) {
        const { x, z } = this, near = smooth(0.2, 0.9, u);
        this.pose({ x: x - 30, z: z + 92, yaw: 1.05, nod: 0.02, phone: near < 0.6, reach: near * 0.4, face: near < 0.6 ? 'unsure' : 'moved' });
        if (near < 0.6) this.holdPaper(x - 30, z + 92, 1.05);
        this.view.placeKid({ x: x + 30, z: z + 92, yaw: -1.0, arms: 0.15, roll: 0.05 * near });
        this.lamp(WARM, x, 90, z + 160, 100);
        this.camera([x + 6 - u * 3, 48, z + 224 - u * 8], [x, 40, z + 92], 1.25);
    }

    shotBob(u) {
        const { x, z } = this, up = smooth(0.1, 0.4, u), bounce = REDUCED_MOTION ? 0 : Math.abs(Math.sin(u / BEAT * Math.PI)) * 9;
        this.view.put(this.view.kinds['🕺'], x + 26, 38 + bounce, z + 22, 0, Math.sin(u * 5) * 0.5, Math.sin(u * 6) * 0.16, 58 * up);
        this.pose({ x: x - 62, z: z + 74, yaw: 0.5, face: '😱', up: u > 0.4 });
        this.view.placeKid({ x: x - 98, z: z + 60, yaw: 0.4, arms: 1, wave: 1 });
        this.toys.forEach((e, i) => { const rise = smooth(0.5 + e.c * 0.6, 0.9 + e.c * 0.6, u), side = i % 2 ? 1 : -1; if (rise) this.toy(e, i, x + side * (120 + e.a * 190), mix(-20, 18 + e.b * 46, rise) + bounce, z + 20 + e.c * 60, -side * 0.4, 1.05); });
        this.lamp(PINK, x + 10, 110, z + 110, 190);
        this.petals(u, x, z);
        this.camera([x - 6 + u * 8, 48, z + 262 - u * 10], [x - 8, 44, z + 40], 0.7);
    }

    shotRun(u, now) {
        const { view, x, z } = this, k = clamp(u / 1.15), rise = smooth(0.6, 1.8, u), pz = mix(z + 90, 0, k);
        this.pose({ x: mix(x, 0, k), z: pz, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.2 : 0, face: k < 0.4 ? '😱' : 'moved', up: k > 0.6 });
        view.placeKid({ x: x + 17, z: z - 34, yaw: -1.2, arms: 0.6, wave: 1 });
        this.chase(mix(x, 0, k), pz, rise);
        this.lamp(PINK, 0, 110, pz + 60, 140);
        this.handOver([x * 0.4 + 34, 38, pz + 170], [0, 33, pz], rise, now);
    }

    score() {
        const { hz } = this;
        this.pad(0.1, [0, 12, 19, 28], 3, 0.09);
        [[0.5, 48], [1.1, 47], [1.7, 43], [2.3, 45]].forEach(([at, p]) => this.piano(at, p, 0.18, 1.8));
        this.pad(3.0, [5, 17, 21, 28], 2.6, 0.1); [[3.3, 45], [3.9, 48], [4.6, 52]].forEach(([at, p]) => this.piano(at, p, 0.2, 1.8));
        this.note('sawtooth', 5.5, 1900, 2300, 0.5, 0.05, { attack: 0.1, cutoff: 3500 }); // feedback
        for (let i = 0; i < 8; i++) { const at = 5.5 + i * BEAT; this.note('sine', at, 130, 42, 0.2, 0.75); this.note('square', at + BEAT / 2, 5200, 4200, 0.03, 0.05, { cutoff: 9000 }); for (const p of [[24, 28, 31], [21, 24, 28], [17, 21, 24], [19, 23, 26]][(i >> 1) % 4]) this.note('triangle', at + BEAT / 2, hz(p + 12), hz(p + 12), 0.2, 0.15); this.note('triangle', at, hz([0, 0, 9, 9, 5, 5, 7, 7][i]), hz([0, 0, 9, 9, 5, 5, 7, 7][i]), 0.3, 0.34); }
    }
}

const LAST = {
    self: 'You lost your place three times. There wasn’t a dry eye.|你讲错了三次。全场都哭了。',
    both: 'It wrote the first half. They remember when you put the paper down.|前半段是它写的。大家记住的，是你放下稿子的那一刻。',
    ai:   'The speech was perfect. Nobody put down their phone.|致辞很完美。没有人放下手机。'
};

export class TheSpeech extends PartyFilm {
    constructor(view, kind) {
        const [text, zh] = LAST[kind].split('|');
        super(view, { mood: 'lastsong', warmEnd: kind !== 'ai', cuts: [0, 3.0, 6.3, 9.8], captions: [{ from: 0.5, to: 2.9, text: 'Ladies and gentlemen—', zh: '各位来宾——' }, { from: 6.7, to: 9.7, text, zh }] });
        this.kind = kind;
        if (kind !== 'self') this.addBot();
    }

    shade(t) { return this.kind === 'ai' ? smooth(this.length - 0.8, this.length - 0.1, t) : 0; }

    shoot(shot, u, t) {
        Object.assign(this, this.view.office.userData.marks.stage);
        const { view, kind, x, z } = this;
        Sky.hold = kind === 'ai' ? 'lastsong' : t < 6 ? 'lastsong' : 'garden';
        view.tempo = kind === 'ai' ? t / BEAT : t / BEAT / 2;
        view.tint.copy(kind === 'ai' ? COOL : WARM);
        Heart.update(this.dt, kind === 'self' ? 0.35 * (1 - smooth(4, 6, t)) : 0.05, kind === 'ai');
        this.staff = { party: kind !== 'ai' && shot === 2, empty: -1 };
        this.paper.visible = false;
        if (this.bot) this.bot.visible = false;
        if (kind === 'ai') return this.perfect(shot, u, t);

        const dropped = smooth(3.6, 4.2, t), mx = x - 22, mz = z + 8;
        if (shot < 2) {
            this.pose({ x: mx, z: mz, yaw: 0.2, nod: 0.24 * (1 - dropped), phone: dropped < 0.2, reach: dropped * 0.7, roll: REDUCED_MOTION ? 0 : Math.sin(t * 2.1) * 0.03, face: t < 1.2 ? 'resolved' : dropped < 0.5 ? (t % 1.2 < 0.6 ? 'unsure' : 'startled') : 'moved' });
            if (dropped < 1) { this.holdPaper(mx, mz, 0.2, 30); if (dropped > 0) { this.paper.position.y = mix(30, 2, dropped); this.paper.position.x += Math.sin(dropped * 9) * 7; this.paper.rotation.set(-1.5 * dropped, 2.9 + dropped * 3, 0, 'YXZ'); } }
            if (kind === 'both') this.placeBot(x - 70, z + 10, 0.3, { size: 1.25 });
            view.placeKid({ x: x + 62, z: z + 26, yaw: -0.75, arms: 0.1 + 0.2 * dropped, mood: 'smile', roll: 0.04 });
            this.lamp(WARM, x + 10, 110, z + 130, 150);
            if (shot === 0) this.camera([x + 26 - u * 5, 52, z + 208 - u * 12], [x + 4, 45, z + 10], 0.8);
            else this.camera([x - 78 + u * 10, 46, z + 150 - u * 8], [x + 10, 41, z + 14], 0.9);
            return;
        }
        // Never mind the rest of the speech
        const sway = REDUCED_MOTION ? 0 : Math.sin(u * 2.2) * 0.07, cx = x, cz = z + 70;
        this.pose({ x: cx - 15, z: cz, yaw: 1.15, hug: true, nod: 0.12, roll: sway, lean: 0.06, face: 'moved' });
        view.placeKid({ x: cx + 20, z: cz + 2, yaw: -1.0, arms: 0.62, roll: sway });
        if (kind === 'both') this.placeBot(x - 92, z + 30, 0.7, { size: 1.25 });
        this.petals(u, x, z);
        this.lamp(WARM, x, 110, z + 160, 170);
        this.camera([x + 40 - u * 8, 48, z + 216 - u * 6], [x, 40, cz], 0.9);
    }

    // Word for word, pause for pause
    perfect(shot, u, t) {
        const { view, x, z } = this;
        view.fullHouse = true; // everybody is here. In a way
        this.placeBot(x - 12, z + 6, 0, { size: 1.7 });
        view.placeKid({ x: x + 66, z: z + 22, yaw: shot === 2 ? 0.5 : -0.6, arms: 0, mood: 'flat' });
        this.pose({ x: x + 104, z: z + 34, yaw: shot === 2 ? 0.1 : -0.7, face: 'unsure', nod: 0.1 + 0.14 * smooth(6.8, 7.6, t) });
        this.lamp(COOL, x + 10, 110, z + 120, 120);
        // Every guest, lit from below
        for (const seat of view.office.userData.seats) if (seat.person) this.light(seat.x + Math.sin(seat.turn) * 14, 42, seat.z + Math.cos(seat.turn) * 14, 34, '#a8c8ff', 0.75 * smooth(0.6, 2.4, t));
        if (shot === 0) this.camera([x + 24 - u * 5, 54, z + 214 - u * 12], [x + 4, 44, z + 8], 0.8);
        else if (shot === 1) this.camera([mix(x - 40, x - 120, u / 3.3), 74, z + 250], [mix(x - 120, x - 200, u / 3.3), 40, z - 60], 0.6);
        else this.camera([x + 84 - u * 3, 50, z + 178 + u * 5], [x + 60, 40, z + 22], 0.8);
    }

    score() {
        const { kind } = this, tune = [40, 43, 48, 47, 45, 43, 48, 52];
        if (kind === 'ai') { tune.concat(tune).forEach((p, i) => { this.note('sine', 0.6 + i * BEAT, this.hz(p + 12), this.hz(p + 12), 0.4, 0.16); }); return; }
        this.pad(0.2, [5, 17, 24, 28], 3.2, 0.09);
        [[0.8, 40], [1.35, 43], [2.1, 48], [3.5, 47], [4.4, 45], [5.0, 43], [5.5, 47]].forEach(([at, p]) => this.piano(at, p, 0.22, 2)); // it stops, and finds its way
        [[6.3, [0, 12, 19, 28]], [7.6, [9, 21, 24, 28]], [8.9, [5, 17, 24, 33]]].forEach(([at, chord]) => this.pad(at, chord, 2.4, 0.13));
        [[6.4, 52], [6.95, 55], [7.6, 60], [8.2, 59], [8.7, 57], [9.2, 60]].forEach(([at, p]) => this.piano(at, p, 0.24, 2.2));
    }
}
