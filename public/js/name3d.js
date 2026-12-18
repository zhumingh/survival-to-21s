// Level 7's two films.
//   Milk     small things end up in the wrong place
//   HerHand  a name goes; something underneath it stays

import * as THREE from './vendor/three.min.js';
import { ball, model, part, tube } from './models3d.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const TEA = new THREE.Color('#ffdcb0'), FOG = new THREE.Color('#c0c8dc'), GOLD = new THREE.Color('#ffb850');
const HER = 14;

export class Milk extends StageFilm {
    constructor(view) {
        super(view, {
            mood: 'teatime', cuts: [0, 3.1, 5.8, 7.8, 9.7],
            captions: [
                { from: 0.5, to: 3.0, text: 'She has started keeping the milk in the wardrobe.', zh: '她开始把牛奶，放进衣柜里。' },
                { from: 3.6, to: 5.7, text: '“Have we met?”', zh: '“我们，见过吗？”' },
                { from: 6.1, to: 7.7, text: 'Everything you knew comes back without a face.', zh: '认识的一切都回来了，却没有了脸。' },
                { from: 8.1, to: 9.7, text: 'Stay.', zh: '别走开。', title: true }
            ]
        });
        this.milk = this.addProp(new THREE.Mesh(model([part(tube(4.6, 4.8, 15, 16), '#ffffff', [0, 0, 0]), part(tube(2.6, 4.6, 5, 14), '#f4f8ff', [0, 10, 0]), part(tube(3, 3, 2.4, 14), '#5a9ae0', [0, 13.4, 0]), part(ball(2, 6), '#e6eefc', [3.6, 3, 2])], 0.85), view.officeMaterial));
        this.milk.visible = false;
    }

    shoot(shot, u, t, now) {
        const { view } = this, lost = smooth(4.2, 7.4, t);
        Sky.hold = t < 5.4 ? 'teatime' : 'fog';
        view.fade = lost * (1 - smooth(8.4, 9.6, t)) * 0.95;
        view.tint.copy(TEA).lerp(FOG, lost);
        Heart.update(this.dt, smooth(7.6, 8.4, t) * 0.45);
        Object.assign(this, view.office.userData.marks.chair);
        this.milk.visible = false;
        [this.shotMilk, this.shotMet, this.shotFog, this.shotRun][shot].call(this, u, now);
    }

    shotMilk(u) {
        const { view, x, z } = this, hx = x + 104, hz = z + 60, look = smooth(1.3, 1.9, u);
        view.placeRider({ x, z, yaw: -0.5, size: HER });
        this.pose({ x: hx, z: hz, yaw: mix(0.1, -1.1, look), phone: true, nod: 0.22 * (1 - look), face: look < 0.5 ? 'unsure' : 'tired' });
        const yaw = mix(0.1, -1.1, look);
        this.milk.visible = true; this.milk.position.set(hx + Math.sin(yaw) * 24, 27, hz + Math.cos(yaw) * 24); this.milk.rotation.set(0, yaw, 0.08);
        this.lamp(TEA, x + 60, 110, z + 120, 100);
        this.camera([x + 76 - u * 8, 56, z + 226 - u * 12], [x + 54, 42, z + 30], 0.9);
    }

    shotMet(u) {
        const { view, x, z } = this, look = smooth(0.1, 0.7, u);
        view.placeRider({ x, z, yaw: mix(-0.5, 0.55, look), size: HER });
        this.pose({ x: x + 62, z: z + 44, yaw: -0.95, nod: 0.14, reach: 0.35 * smooth(1.2, 1.8, u), face: u < 1.0 ? '🙂' : 'unsure' });
        this.lamp(TEA, x + 40, 100, z + 130, 100);
        this.camera([x + 34 - u * 3, 52, z + 188 - u * 8], [x + 28, 42, z + 18], 0.9);
    }

    shotFog(u) {
        const { view, x, z } = this;
        view.placeRider({ x, z, yaw: 0.2, size: HER });
        this.pose({ x: x + 44, z: z + 66, yaw: Math.sin(u * 4) * 0.5, turn: Math.sin(u * 6) * 0.4, face: 'startled' });
        this.toys.forEach((e, i) => { // they do not jump out. They are simply there
            const here = smooth(0.1 + e.c * 1.0, 0.7 + e.c * 1.0, u), side = i % 2 ? 1 : -1;
            if (here) this.toy(e, i, x + 20 + side * (86 + e.a * 230), 22 + e.b * 60, z + 60 - e.b * 70 + e.c * 60, -side * 0.5 * here, 1.1 * here);
        });
        this.lamp(FOG, x + 30, 110, z + 160, 110);
        this.camera([x + 24 - u * 6, 50, z + 256 - u * 12], [x + 18, 40, z + 40], 0.7);
    }

    shotRun(u, now) {
        const { view, x, z } = this, k = clamp(u / 1.15), rise = smooth(0.6, 1.8, u), px = mix(x + 44, 0, k), pz = mix(z + 66, 0, k);
        view.placeRider({ x, z, yaw: 0.15, size: mix(HER, 13.5, rise) });
        this.pose({ x: px, z: pz, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.2 : 0, face: 'resolved' });
        this.chase(px, pz, rise);
        this.lamp(GOLD, px, 110, pz + 60, 130);
        this.handOver([x * 0.4 + 36, 40, pz + 172], [px, 33, pz], rise, now);
    }

    score() {
        this.pad(0.2, [4, 16, 23, 31], 3, 0.09); [[0.8, 43], [1.4, 47], [2.0, 52]].forEach(([at, p]) => this.piano(at, p, 0.17, 2.4)); // a tune she taught you
        this.pad(3.1, [0, 12, 19, 31], 3, 0.08); [[3.6, 43], [4.2, 47]].forEach(([at, p]) => this.piano(at, p, 0.15, 2.6)); // without its last note
        this.note('sine', 5.8, this.hz(3), this.hz(2), 2.4, 0.26, { attack: 0.8 }); [[6.1, 59], [6.6, 54], [7.1, 58]].forEach(([at, p]) => this.note('sine', at, this.hz(p), this.hz(p) * 0.97, 1.4, 0.07, { attack: 0.3 }));
        this.drive(7.8, [[4, 31, 35, 40], [0, 31, 36, 40], [7, 31, 35, 38]]);
    }
}

const LAST = {
    self: 'She forgot your name. Her hand didn’t.|名字，她忘了。手，还认得。',
    both: 'It told her your name. You told her again.|它告诉了她你的名字。你又说了一遍。',
    ai:   'It remembers everything. She asked it: who are you?|它什么都记得。她问它：你是谁？'
};

export class HerHand extends StageFilm {
    constructor(view, kind) {
        const [text, zh] = LAST[kind].split('|');
        super(view, { mood: 'fog', warmEnd: kind !== 'ai', cuts: [0, 3.0, 6.3, 9.9], captions: [{ from: 0.5, to: 2.9, text: kind === 'ai' ? '“Good evening, Margaret. It is Tuesday.”' : '“I’m sorry. Who are you?”', zh: kind === 'ai' ? '“晚上好，玛格丽特。今天是星期二。”' : '“不好意思……你是谁？”' }, { from: 6.7, to: 9.8, text, zh }] });
        this.kind = kind;
        if (kind !== 'self') this.addBot();
    }

    shade(t) { return this.kind === 'ai' ? smooth(this.length - 0.9, this.length - 0.1, t) : 0; }

    shoot(shot, u, t) {
        const { view, kind } = this, known = kind === 'ai' ? 0 : smooth(4.4, 6.4, t);
        Object.assign(this, view.office.userData.marks.chair);
        Sky.hold = known > 0.1 ? 'remembered' : 'fog';
        view.fade = 0.95 * (1 - known);
        view.tint.copy(FOG).lerp(GOLD, known);
        Heart.update(this.dt, 0.05, kind === 'ai');
        if (this.bot) this.bot.visible = false;
        const { x, z } = this;
        if (kind === 'ai') {
            view.placeRider({ x, z, yaw: shot === 2 ? 0.75 : 0.5, size: HER, roll: -0.03 * smooth(6.6, 7.4, t) });
            this.placeBot(x + 66, z + 46, -0.95, { size: 1.4 });
            for (let i = 0; i < 14; i++) { const p = (t * 0.24 + i / 14) % 1; this.light(x + 30 + Math.sin(i * 2.4) * 46, 46 + p * 76, z + 10 + Math.cos(i * 3.1) * 20, 9, '#9fd0ff', Math.sin(p * Math.PI) * 0.8); } // everything there is to know about her
            this.pose({ x: x + 190, z: z + 20, yaw: -1.0, face: 'unsure', nod: 0.12 });
            this.lamp(FOG, x + 60, 100, z + 120, 90);
            if (shot === 2) this.camera([x + 66 + u * 3, 50, z + 206 + u * 6], [x + 66, 42, z + 16], 1);
            else this.camera([x + 24 - t * 2, 52, z + 196 - t * 5], [x + 34, 42, z + 18], 0.9);
            return;
        }
        // She looks at the hand before she looks at you
        const reach = smooth(3.2, 4.2, t), sway = REDUCED_MOTION ? 0 : Math.sin(t * 1.5) * 0.02 * known;
        view.placeRider({ x, z, yaw: mix(0.2, 0.9, smooth(0.2, 1, t)), mood: t > 4.3 ? 'hold' : 'calm', size: HER, roll: sway });
        this.pose({ x: x + 47, z: z + 29, yaw: -1.35, lift: 0, lean: 0.1 * reach, reach: 0, hug: smooth(0.2, 0.65, reach), nod: 0.02, roll: -sway, face: t < 3.4 ? 'unsure' : t < 4.8 ? '🙂' : 'moved' });
        if (kind === 'both') this.placeBot(x + 108, z + 18, -0.8, { size: 1.2 });
        this.lamp(known > 0.5 ? GOLD : TEA, x + 34, 96, z + 110, 80 + 110 * known);
        if (known > 0) for (let i = 0; i < 12 && !REDUCED_MOTION; i++) { const p = (t * 0.14 + i * 0.137) % 1; this.light(x + 26 + Math.sin(i * 9.7) * 80, 20 + p * 110, z + 40 + Math.cos(i * 5.3) * 40, 4 + i % 3 * 2, '#ffd890', Math.sin(p * Math.PI) * 0.8 * known); }
        if (shot === 1) this.camera([x + 40 - u * 2, 46, z + 138 - u * 5], [x + 28, 36, z + 26], 0.8);
        else this.camera([x + 30 - (shot ? u * 3 : u * 2), 50, z + (shot ? 190 - u * 6 : 178 - u * 5)], [x + 30, 40, z + 22], 0.95);
    }

    score() {
        if (this.kind === 'ai') { this.note('sine', 0.1, this.hz(4), this.hz(4), 9.6, 0.14, { attack: 1.5 }); [43, 47, 52, 55, 43, 47, 52, 55, 43, 47, 52, 55].forEach((p, i) => this.note('sine', 0.5 + i * 0.5, this.hz(p + 12), this.hz(p + 12), 0.4, 0.08)); [[7.0, 43], [7.7, 47]].forEach(([at, p]) => this.piano(at, p, 0.13, 2.8)); return; }
        this.pad(0.2, [4, 16, 23], 3.4, 0.08); [[0.8, 43], [1.5, 47]].forEach(([at, p]) => this.piano(at, p, 0.15, 2.6));
        this.pad(3.6, [0, 12, 19, 28], 3, 0.1); [[3.8, 43], [4.4, 47], [5.0, 52]].forEach(([at, p]) => this.piano(at, p, 0.21, 2.4)); // and there is the last note
        [[6.3, [7, 19, 26, 35]], [8.0, [4, 16, 23, 31, 40]]].forEach(([at, chord]) => this.pad(at, chord, 3, 0.13)); [[6.4, 55], [6.9, 59], [7.5, 62], [8.1, 59], [8.8, 64]].forEach(([at, p]) => this.piano(at, p, 0.22, 2.4));
    }
}
