// Level 2's two films, both in the nursery the level is played in.
//   Night       21 seconds: the office is behind you; the second shift begins
//   FirstSteps  31 seconds later: the baby walks. Who sees it depends on who was there

import * as THREE from './vendor/three.min.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const MOON = new THREE.Color('#9db4ff'), WARM = new THREE.Color('#ffb04a'), BLUE = new THREE.Color('#58a6ff');
const BABY = 9.5; // the baby's head radius when it isn't in the carrier

// What both films need from the nursery
class NurseryFilm extends StageFilm {
    placeBaby(mood, x, y, z, yaw = 0, roll = 0, size = BABY) {
        const { view } = this;
        view.dressPlayer(mood, 'floor');
        view.baby.position.set(x, y, z);
        view.baby.rotation.set(0, yaw, roll);
        view.baby.scale.setScalar(size);
    }
}

// ===== 3 A.M. =====
export class Night extends NurseryFilm {
    constructor(view) {
        super(view, {
            mood: 'small', cuts: [0, 2.9, 5.5, 7.3, 9.2],
            captions: [
                { from: 0.5, to: 2.7, text: 'Some shifts never clock out.', zh: '有一种班，永远不下班。' },
                { from: 3.5, to: 5.4, text: '“Shh. I’ve got you.”', zh: '“嘘，有我在。”' },
                { from: 5.7, to: 7.2, text: 'You are terrified. The baby is delighted.', zh: '你吓得要命，孩子却乐开了花。' },
                { from: 7.95, to: 9.2, text: 'Hold on until morning.', zh: '撑到天亮。', title: true }
            ]
        });
    }

    shoot(shot, u, t, now) {
        const alarm = smooth(5.6, 6.2, t);
        Heart.update(this.dt, alarm * 0.6);
        this.view.tint.copy(MOON).lerp(WARM, smooth(7.2, 8.4, t));
        this.crib = this.view.office.userData.marks.crib;
        [this.shotCry, this.shotLift, this.shotAwake, this.shotRun][shot].call(this, u, now);
    }

    // The whole dark room, and one very small person with a very big voice
    shotCry(u) {
        const { x, z } = this.crib, { view } = this, k = smooth(0, 2.9, u);
        const shake = REDUCED_MOTION ? 0 : Math.sin(u * 46) * 0.035;
        const run = clamp((u - 1.1) / 1.4);
        this.pose({ x: x + mix(330, 4, run), z: z + mix(150, 64, run), yaw: run < 1 ? -Math.PI / 2 - 0.45 : Math.PI, run: run > 0 && run < 1 ? 0.8 : 0, lean: run > 0 && run < 1 ? 0.16 : 0, roll: run < 1 ? Math.sin(u * 9) * 0.07 : 0, face: 'tired' });
        this.placeBaby('cry', x + 8, 35 + BABY * 2.3 + (REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 9)) * 2.5), z + 14, 0, shake);
        // Its voice, in rings
        if (!REDUCED_MOTION) for (let i = 0; i < 4; i++) {
            const p = (u * 0.9 + i / 4) % 1;
            view.billboard(view.discs, x + 8, 58, z + 18, 30 + p * 250, this.color.set('#ff6f9a').multiplyScalar((1 - p) ** 2 * 0.7));
        }
        this.lamp(MOON, x + 60, 120, z + 90, 120);
        this.camera([mix(x - 190, x - 118, k), mix(92, 78, k), mix(z + 330, z + 226, k)], [mix(x + 10, x + 6, k), 66, z], 0.7);
    }

    // Picked up, and suddenly everything is fine
    // The arms close as the baby arrives, and it flies the last bit exactly to where it will sit;
    // held, it stops crying before it starts to laugh
    shotLift(u) {
        const { view } = this, { x, z } = this.crib, up = smooth(0.35, 1.05, u), hold = smooth(0.75, 1.2, u), safe = u >= 1.05;
        const rock = REDUCED_MOTION ? 0 : Math.sin(u * 3.2) * 0.07 * up, yaw = Math.PI - (Math.PI / 2 + 0.1) * smooth(0.95, 1.5, u);
        const mood = up < 0.5 ? 'cry' : u < 1.45 ? 'calm' : 'happy';
        this.pose({ x, z: z + 62, yaw, reach: 1 - hold, hug: hold, nod: 0.2 + 0.06 * hold, roll: rock, face: u < 1.25 ? 'tired' : 'moved', baby: mood });
        if (!safe) { // still on its way up: from the crib to the chest, along a small arc
            view.player.updateMatrixWorld(true);
            const chest = view.baby.getWorldPosition(this.target).clone(), size = view.baby.getWorldScale(this.eye).x, k = up * up * (3 - 2 * up);
            const bx = mix(x + 8, chest.x, k), by = mix(35 + BABY * 2.3, chest.y, k) + Math.sin(up * Math.PI) * 12, bz = mix(z + 14, chest.z, k), turn = mix(0, yaw, k), r = mix(BABY, size, k);
            this.placeBaby(mood, bx, by, bz, turn, 0, r);
            const grip = smooth(0.1, 0.38, u) * (1 - hold); // both hands under its arms, all the way up
            if (grip > 0) for (const hand of view.hands) {
                const { side } = hand.userData, want = view.head.worldToLocal(this.eye.set(bx + Math.cos(turn) * side * r * 1.05, by - r * 0.35, bz - Math.sin(turn) * side * r * 1.05));
                hand.position.lerp(want, grip);
            }
        }
        this.lamp(WARM, x + 60, 92, z + 74, 40 + 50 * up);
        this.camera([x + 136 - u * 8, 58 - u * 2, z + 88 - u * 4], [x + 2, 29, z + 46 + 8 * up], 0.4);
    }

    // Eyes in the dark. The baby has never been happier
    shotAwake(u) {
        const { x, z } = this.crib, hz = z + 104, seen = smooth(0.35, 0.5, u);
        this.pose({ x, z: hz, yaw: Math.sin(u * 5) * 0.25 * seen, nod: -0.05, turn: Math.sin(u * 7) * 0.4 * seen, face: u < 0.4 ? 'moved' : 'startled', baby: 'happy' });
        this.view.baby.position.y += REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 13)) * 0.14 * seen;
        this.toys.forEach((e, i) => {
            const rise = smooth(0.1 + e.c * 0.6, 0.55 + e.c * 0.6, u);
            if (!rise) return;
            const side = i % 2 ? 1 : -1, out = 46 + e.a * 210;
            this.toy(e, i, x + side * out, mix(-20, 15 + e.b * 46, rise), hz + 46 - e.b * 120 - out * 0.12, -side * 0.7, 1.05);
        });
        this.lamp(WARM, x, 96, hz + 60, 130);
        this.camera([x + 26 - u * 12, 46, hz + 158 - u * 12], [x, 31, hz], 0.6);
    }

    shotRun(u, now) {
        const { x, z } = this.crib, k = smooth(0, 1.15, u), rise = smooth(0.55, 1.75, u);
        const px = mix(x, 0, k), pz = mix(z + 104, 0, k);
        this.pose({ x: px, z: pz, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.2 : 0, face: k < 1 ? '😱' : 'resolved', up: k < 0.5, baby: 'happy' });
        this.view.baby.position.y += REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 13)) * 0.14;
        this.chase(px, pz, rise);
        this.lamp(WARM, px, 96, pz + 50, 120);
        this.handOver([x * 0.4 + 36, 40, pz + 165], [px, 33, pz], rise, now);
    }

    score() {
        const { hz } = this, piano = this.piano.bind(this);
        // A cry, twice, dry and close
        for (const at of [0.35, 1.15, 1.95]) {
            this.note('sawtooth', at, 560, 470, 0.62, 0.11, { attack: 0.05, cutoff: 1500 });
            this.note('triangle', at, 1120, 900, 0.62, 0.07, { attack: 0.05, cutoff: 3000 });
        }
        this.note('sine', 0.1, hz(9), hz(9), 3, 0.2, { attack: 0.6 });
        // The lullaby from the first film, on a music box
        [[3.95, 48], [4.25, 52], [4.55, 55], [4.9, 60], [5.25, 55]].forEach(([at, p]) => piano(at, p, 0.2, 1.8));
        [5, 17, 24].forEach(p => this.note('triangle', 3.9, hz(p), hz(p), 2, 0.11, { attack: 0.4, cutoff: 1200 }));
        // Squeaks in the dark, then off we go
        [5.75, 5.95, 6.2, 6.38, 6.55, 6.7, 6.83, 6.95, 7.05].forEach((at, i) => this.note('sine', at, 900 + i % 3 * 240, 1500 + i % 3 * 240, 0.08, 0.14, { cutoff: 5000 }));
        [[12, 36, 40, 43], [5, 33, 36, 41], [7, 35, 38, 43]].forEach(([bass, ...chord], bar) => {
            for (let i = 0; i < 6; i++) {
                const at = 7.3 + bar * 0.6 + i * 0.1;
                this.note('triangle', at, hz(chord[i % 3] + 12), hz(chord[i % 3] + 12), 0.3, 0.2);
                if (i % 3 === 0) { this.note('sine', at, 130, 42, 0.18, 0.6); this.note('triangle', at, hz(bass), hz(bass), 0.3, 0.3); }
            }
        });
    }
}

// ===== FIRST STEPS =====
const STEPS = {
    self: { cuts: [0, 2.7, 7.4], captions: [
        { from: 0.6, to: 2.5, text: 'And then, one morning—', zh: '然后，有一天清晨——' },
        { from: 4.6, to: 7.4, text: 'First steps. You were there.', zh: '人生的第一步。你在场。' }
    ] },
    both: { cuts: [0, 2.7, 7.4], captions: [
        { from: 0.6, to: 2.5, text: 'And then, one morning—', zh: '然后，有一天清晨——' },
        { from: 4.6, to: 7.4, text: 'First steps. You caught the second half.', zh: '人生的第一步。你赶上了后半段。' }
    ] },
    ai: { cuts: [0, 2.7, 6.2, 9], warmEnd: false, captions: [
        { from: 0.6, to: 2.5, text: 'And then, one morning—', zh: '然后，有一天清晨——' },
        { from: 3.4, to: 5.9, text: 'First steps.', zh: '人生的第一步。' },
        { from: 6.7, to: 8.8, text: 'It has the recording.', zh: '它录下来了。' }
    ] }
};

export class FirstSteps extends NurseryFilm {
    constructor(view, kind) {
        super(view, { ...STEPS[kind], mood: 'dawn' });
        this.kind = kind;
        if (kind === 'ai') this.addBot();
    }

    shade(t) { return this.kind === 'ai' ? smooth(8.2, 8.9, t) : 0; }

    shoot(shot, u, t) {
        Heart.update(this.dt, 0, this.kind === 'ai');
        this.view.tint.copy(WARM);
        [this.shotStand, this.kind === 'ai' ? this.shotPast : this.shotWalk, this.shotLate][shot].call(this, u, t);
    }

    // Up on two feet, for the very first time
    shotStand(u) {
        const up = smooth(0.4, 1.2, u), wobble = REDUCED_MOTION ? 0 : Math.sin(u * 7) * 0.13 * up * (1 - smooth(1.9, 2.5, u) * 0.6);
        this.pose({ x: this.kind === 'both' ? 320 : 96, z: 0, yaw: -Math.PI / 2, lift: -12, reach: 1, face: 'moved' });
        if (this.kind === 'ai') this.view.player.visible = false;
        this.placeBaby('happy', -70, 12 + (BABY * 2.36 - 12) * up, 0, 0.75, wobble);
        this.shadow(-70, 0, 26);
        this.lamp(WARM, -40, 70, 60, 60);
        this.camera([-34 - u * 4, 20, 92 - u * 5], [-68, 21, 0], 0.3);
    }

    baby(u, from, to, span) {
        const k = clamp(u / span), x = mix(from, to, k - Math.sin(k * Math.PI * 8) * 0.012);
        const step = REDUCED_MOTION || k === 1 ? 0 : Math.sin(u * 9);
        this.placeBaby('happy', x, BABY * 2.36 + Math.abs(step) * 2, 0, Math.PI / 2 - 0.5, step * 0.17);
        this.shadow(x, 0, 26);
        return k;
    }

    shotWalk(u) {
        const late = this.kind === 'both', arrive = late ? smooth(0.2, 1.3, u) : 1, hero = mix(230, 58, arrive);
        const k = this.baby(u, -70, 34, 2.9), hug = smooth(0.9, 1, k) * smooth(2.6, 3.05, u); // the arms close as the last step lands
        this.pose({
            x: hero, z: 0, yaw: -Math.PI / 2 + 0.35, run: arrive < 1 ? 0.9 : 0, lean: arrive < 1 ? 0.2 : 0.1 + 0.05 * hug, lift: -12 * arrive, reach: 1 - hug, hug,
            nod: 0.2, roll: REDUCED_MOTION ? 0 : Math.sin(u * 2.6) * 0.06 * hug, face: late && u < 1.5 ? 'startled' : 'moved'
        });
        this.placeBabyAgain();
        this.lamp(WARM, 10, 90, 60, 90);
        this.camera([4 + u * 5, 40 - u, 176 - u * 11], [mix(0, 26, smooth(1, 4, u)), 34, 0], 0.75);
    }

    // pose() dresses the player and clears the baby: put it back where it was
    placeBabyAgain() {
        const { position, rotation } = this.view.baby;
        this.placeBaby('happy', position.x, position.y, position.z, rotation.y, rotation.z);
    }

    // It walks toward whoever is always there
    shotPast(u, t) {
        this.view.player.visible = false;
        this.placeBot(60, 0, -1.1, { rec: true });
        this.baby(u, -70, 32, 2.9);
        this.lamp(BLUE, 52, 40, 30, 46);
        this.camera([-4 + u * 5, 34, 158 - u * 10], [mix(-8, 24, smooth(0.5, 3, u)), 26, 0], 0.7);
    }

    // And somebody comes in with the laundry
    shotLate(u, t) {
        const seen = smooth(0.5, 0.65, u);
        this.pose({ x: -20, z: -120, yaw: 0.35, nod: 0.1 + 0.16 * smooth(1.3, 2, u), face: seen ? 'unsure' : 'tired' });
        this.baby(9, -70, 32, 1);
        this.view.baby.rotation.y = 1.9;
        this.placeBot(60, 0, -1.1, { rec: true });
        this.lamp(BLUE, 52, 40, 30, 40);
        this.camera([96 - u * 3, 30, 92 - u * 3], [6, 31, -48], 0.45);
    }

    score() {
        const { hz, kind } = this, pad = (at, pitches, length, volume = 0.11) => pitches.forEach(p => this.note('triangle', at, hz(p), hz(p), length, volume, { attack: 0.5, cutoff: 1300 }));
        pad(0.1, [5, 17, 24], 3);
        [[0.5, 48], [1.1, 52], [1.7, 55]].forEach(([at, p]) => this.piano(at, p, 0.2, 2));
        if (kind === 'ai') {
            for (let i = 0; i < 12; i++) this.note('sine', 2.8 + i * 0.25, hz([45, 48, 52, 55][i % 4] + 12), hz([45, 48, 52, 55][i % 4] + 12), 0.45, 0.09);
            this.note('sine', 5.75, 1200, 1200, 0.09, 0.14); this.note('sine', 5.9, 1600, 1600, 0.14, 0.14); // saved
            this.note('triangle', 6.2, hz(9), hz(9), 2.8, 0.2, { attack: 0.3, cutoff: 700 });
            this.piano(6.8, 33, 0.16, 2.2);
            return;
        }
        // One note per step, and then the chord that was always coming
        [52, 53, 55, 57, 59, 60].forEach((p, i) => this.piano(2.9 + i * 0.46, p, 0.22, 1.6));
        pad(2.7, [7, 19, 23, 26], 3); pad(5.55, [0, 12, 19, 28, 36], 3, 0.15);
        [[5.6, 60], [6.0, 64], [6.5, 67]].forEach(([at, p]) => this.piano(at, p, 0.22, 2.2));
    }
}
