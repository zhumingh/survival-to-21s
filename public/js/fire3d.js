// Level 5's two films, and the end of the story.
//   DeepTime  before offices, before music, before words, someone was already running
//   TheFire   the torch is handed on; and the fires in the dark turn out to be the windows from the very first shot

import * as THREE from './vendor/three.min.js';
import { torch } from './forest3d.js';
import { air } from './atmosphere3d.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const FIRE = new THREE.Color('#ff9a3c'), NIGHT = new THREE.Color('#5fb8a8'), GOLD = new THREE.Color('#ffd27a');

export class DeepTime extends StageFilm {
    constructor(view) {
        super(view, {
            mood: 'jungle', cuts: [0, 3.4, 6.2, 8.4, 10.3],
            captions: [
                { from: 0.6, to: 3.3, text: 'Before offices. Before music. Before words.', zh: '在办公室之前，在音乐之前，在语言之前——' },
                { from: 3.8, to: 6.1, text: 'Someone was already running.', zh: '就已经有人在奔跑。' },
                { from: 6.5, to: 8.3, text: 'No signal out here.', zh: '这里，没有信号。' },
                { from: 8.7, to: 10.3, text: 'Carry the fire.', zh: '带着火种，跑下去。', title: true }
            ]
        });
        this.addBot();
    }

    shoot(shot, u, t, now) {
        const { view } = this;
        view.fires = 0;
        this.fire = view.office.userData.seats.reduce((a, b) => (a.lights < b.lights ? a : b));
        Heart.update(this.dt, smooth(6.6, 8.6, t) * 0.5);
        view.tint.copy(NIGHT).lerp(FIRE, smooth(3.6, 4.6, t));
        this.bot.visible = false;
        [this.shotCanopy, this.shotFire, this.shotSignal, this.shotRun][shot].call(this, u, now);
    }

    // Down through the leaves, and through a few hundred thousand years
    shotCanopy(u) {
        const k = smooth(0, 3.4, u), far = -this.H / 2;
        this.view.player.visible = false;
        this.lamp(NIGHT, 0, 160, far + 120, 90);
        this.camera([-70 + u * 22, mix(330, 64, k), far + mix(360, 250, k)], [0, mix(270, 78, k), far - 120], 0.35);
    }

    shotFire(u) {
        const { view, fire: { x, z } } = this, lit = smooth(1.1, 1.5, u), turn = smooth(1.5, 2.1, u);
        view.fires = 0.15;
        this.pose({ x: x + 6, z: z + 56, yaw: Math.PI - (Math.PI - 0.5) * turn, reach: 1 - lit, lean: 0.2 * (1 - lit), torch: lit > 0.1, face: turn > 0.5 ? 'resolved' : '🙂' });
        this.lamp(FIRE, x, 60, z + 60, 130 + (REDUCED_MOTION ? 0 : 30 * Math.sin(u * 17)));
        this.camera([x + 74 - u * 6, 44, z + 176 - u * 12], [x, 37, z + 34], 0.5);
    }

    // It fell into the moss a long time before it was made
    shotSignal(u) {
        const { view, fire: { x, z } } = this, looks = smooth(0.2, 0.45, u), off = smooth(1.0, 1.2, u);
        view.fires = 0.15;
        this.pose({ x, z: z + 70, yaw: mix(0.5, 0.95, looks) - off * 0.9, nod: 0.24 * (1 - off), torch: true, face: off ? 'resolved' : 'unsure' });
        this.placeBot(x + 62, z + 98, -0.5, { y: -7, roll: -0.42, size: 1.1, eyes: off ? '#39414f' : u % 0.5 < 0.28 ? '#ff6a5a' : '#39414f' });
        this.toys.forEach((e, i) => { // what the torchlight finds
            const up = smooth(0.9 + e.c * 0.7, 1.25 + e.c * 0.7, u), side = i % 2 ? 1 : -1;
            if (up) this.toy(e, i, x + side * (70 + e.a * 230), mix(-20, 16 + e.b * 24, up), z + 56 - e.b * 60 + e.c * 30, -side * 0.5, 1.05);
        });
        this.lamp(FIRE, x + 20, 70, z + 110, 150);
        this.camera([x + 24 - u * 6, 42, z + 214 - u * 8], [x + 24, 33, z + 70], 1.2);
    }

    shotRun(u, now) {
        const { x, z } = this.fire, k = clamp(u / 1.2), rise = smooth(0.6, 1.8, u), px = mix(x, 0, k), pz = mix(z + 70, 0, k);
        this.view.fires = 0.15;
        this.pose({ x: px, z: pz, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.2 : 0, torch: true, face: k < 0.35 ? '😱' : 'resolved' });
        this.chase(px, pz, rise);
        this.lamp(FIRE, px + 20, 80, pz + 40, 190);
        this.handOver([x * 0.4 + 36, 38, pz + 172], [px, 33, pz], rise, now);
    }

    score() {
        const { hz } = this;
        this.note('sine', 0.1, hz(-3), hz(-3), 6.4, 0.4, { attack: 2 });
        [[0.8, 33], [1.5, 36], [2.4, 31]].forEach(([at, p]) => this.note('triangle', at, hz(p), hz(p) * 0.985, 1.5, 0.16, { attack: 0.2, cutoff: 900 })); // breath in a hollow bone
        for (let i = 0; i < 12; i++) this.note('triangle', 3.5 + i * 0.4, i % 3 ? 95 : 78, 42, 0.22, i % 3 ? 0.35 : 0.65);
        [[4.0, 40], [4.6, 43], [5.3, 45]].forEach(([at, p]) => this.note('triangle', at, hz(p), hz(p), 1.3, 0.16, { attack: 0.12, cutoff: 1200 }));
        for (const at of [6.4, 6.9]) this.note('square', at, 620, 300, 0.1, 0.1); // searching… searching…
        this.drive(8.4, [[9, 33, 36, 40], [7, 31, 35, 38], [9, 33, 36, 40]]);
    }
}

export class TheFire extends StageFilm {
    constructor(view, kind) {
        super(view, {
            mood: 'embers', cuts: [0, 3.2, 6.4, 10.4, 13.4],
            captions: [
                kind === 'ai' ? { from: 0.5, to: 3.1, text: 'No signal. No autopilot. This one was all you.', zh: '没有信号，没有自动驾驶。这一程，全是你自己。' } : { from: 0.5, to: 3.1, text: 'You carried it this far.', zh: '你把火，带到了这里。' },
                { from: 4.0, to: 6.3, text: 'Now it’s theirs.', zh: '现在，它是孩子们的了。' },
                { from: 7.2, to: 10.3, text: 'Every light is someone who kept running.', zh: '每一点光，都是一个没有停下的人。' },
                { from: 10.9, to: 13.4, text: 'And so did you.', zh: '你也是。', title: true, high: true }
            ]
        });
        this.handed = this.addProp(new THREE.Mesh(torch(), view.skull.material));
        this.handed.renderOrder = 11;
        this.at = new THREE.Vector3();
    }

    shoot(shot, u, t, now) {
        const { view } = this;
        view.fires = 1;
        Sky.hold = t < 5 ? 'embers' : 'evening'; // the light of the first film's first shot
        air.uDream.value = smooth(7.0, 10.2, t);
        Heart.update(this.dt, 0.3 * (1 - smooth(2, 6, t)));
        view.tint.copy(FIRE).lerp(GOLD, smooth(5, 8, t));
        this.handed.visible = shot > 0;
        [this.shotArrive, this.shotHand, this.shotLights, this.shotLights][shot].call(this, shot === 3 ? u + 4 : u, now);
    }

    torchAt(x, y, z, size, roll = 0, now = 0) {
        this.handed.position.set(x, y, z);
        this.handed.scale.setScalar(size);
        this.handed.rotation.set(0, 0, roll);
        this.handed.updateMatrixWorld();
        const tip = this.handed.localToWorld(this.at.set(0, 1.06, 0));
        this.view.flame(tip.x, tip.y - size * 0.12, tip.z, size * 1.5, now);
    }

    // Two of them, now. One is getting slower
    shotArrive(u) {
        const k = 1 - (1 - clamp(u / 2.4)) ** 1.6, z = mix(-this.H / 2 + 90, 20, k), tired = smooth(0.8, 2.2, u);
        this.pose({ x: -26, z, yaw: 0.08, run: k < 0.98 ? 1 - 0.6 * tired : 0, lean: 0.2 * (1 - k * 0.6), torch: true, face: u < 1.6 ? 'resolved' : 'tired' });
        this.view.placeKid({ x: 34, z: z + 14 * tired, yaw: -0.1, run: k < 0.98 ? 1 : 0, arms: 0.2 });
        this.lamp(FIRE, -4, 84, z + 50, 190);
        this.camera([26 - u * 8, 42, z + 196 - u * 10], [4, 36, z], 1);
    }

    // The handover, unhurried. They step toward each other; small hands come up before the torch arrives;
    // for a moment both hold it, and it dips as the weight changes hands; the flame trails every move and
    // flares when it is theirs; the old hand stays open a while before it comes down
    shotHand(u, now) {
        const { view, dt } = this;
        const step = smooth(0.2, 1.0, u), offer = smooth(0.4, 1.3, u), ready = smooth(0.75, 1.35, u), hold = smooth(1.2, 1.5, u);
        const weight = smooth(1.45, 1.9, u), release = smooth(1.95, 2.25, u), lower = smooth(2.4, 3.15, u), lift = smooth(2.05, 2.8, u);
        this.pose({ x: mix(-38, -23, step), z: 0, yaw: Math.PI / 2 - 0.25, run: u > 0.2 && u < 1.0 ? 0.12 : 0, hands: [offer * (1 - lower * 0.85), 0.12], open: release * (1 - lower),
            nod: 0.08 + 0.06 * offer - 0.05 * lift, lean: 0.13 * offer * (1 - lower), face: u < 1.6 ? '🙂' : 'moved' });
        const turn = u > 2.4 ? smooth(2.4, 3.2, u) * 1.2 : 0;
        view.placeKid({ x: mix(36, 20, step), z: 0, yaw: -Math.PI / 2 + 0.3 + turn, arms: 0.3, reach: ready * (1 - lift), lift: lift * 1.5 });
        const mine = view.kidArms[1]; // the hand on our side takes it, and holds it up
        mine.rotation.x += (0.35 - mine.rotation.x) * lift;
        mine.rotation.z += (-0.72 - mine.rotation.z) * lift;
        // Where the hands are, in the world: the torch is in the giver's, then in the child's
        view.player.updateMatrixWorld(true);
        view.kid.updateMatrixWorld(true);
        const giver = view.hands[0].localToWorld(this.at.set(0, 0, 0)).clone();
        const child = mine.localToWorld(this.at.set(0, 0.78, 0)).clone();
        const grip = giver.lerp(child, weight);
        grip.y -= Math.sin(weight * Math.PI) * 1.6; // the weight, changing hands
        // The flame leans away from where the torch is going
        const last = this.torchWas || grip, vx = dt ? (grip.x - last.x) / dt * 16 : 0, vy = dt ? (grip.y - last.y) / dt * 16 : 0;
        this.torchWas = grip.clone();
        this.flameLean = mix(this.flameLean || 0, clamp(vx * -0.06, -0.35, 0.35), 0.2);
        this.handed.position.copy(grip);
        this.handed.scale.setScalar(15);
        this.handed.rotation.set(0, 0, mix(-0.18, 0.1, weight) + this.flameLean * 0.4);
        this.handed.updateMatrixWorld();
        const tip = this.handed.localToWorld(this.at.set(0, 1.06, 0)), flare = 1 + 0.3 * Math.sin(weight * Math.PI);
        view.flame(tip.x - vx * 0.5, tip.y - 1.8 - vy * 0.3, tip.z, 15 * 1.5 * flare, now);
        this.lamp(FIRE, grip.x, 66, 40, 170 * (0.9 + 0.25 * flare));
        this.camera([4 - u * 3, 46, 150 - u * 8], [mix(-8, 4, weight), 37, 0], 1.3);
    }

    // The young one runs on. Out there, one by one, the fires become windows
    shotLights(u, now) {
        const k = clamp(u / 4.4), kz = mix(-30, -this.H / 2 - 40, k), kx = mix(30, 70, k), up = smooth(0.4, 6.6, u);
        this.pose({ x: -36, z: mix(12, -70, smooth(1.2, 3.6, u)), yaw: Math.PI + 0.1, run: u > 1.2 && u < 3.6 ? 0.25 : 0, nod: -0.06, face: 'moved', up: u > 1.4 && u < 2.6 });
        if (k < 1) {
            this.view.placeKid({ x: kx, z: kz, yaw: Math.PI - 0.15, run: 1, arms: 0.4 });
            this.torchAt(kx + 14, 46, kz - 4, 16, -0.1, now);
        } else this.handed.visible = false;
        this.lamp(FIRE, mix(0, kx, k), 70, mix(30, kz, k) + 30, 150);
        this.camera([mix(-64, -20, up), mix(52, 118, up), mix(170, 330, up)], [mix(-10, 0, up), mix(58, 104, up), -this.H / 2 - 100], 0.4);
    }

    score() {
        const { hz } = this;
        for (let i = 0; i < 9; i++) this.note('triangle', 0.2 + i * (0.28 + i * 0.012), i % 3 ? 95 : 78, 42, 0.2, 0.5 - i * 0.035); // the drum slows down
        this.pad(2.6, [9, 21, 28], 3.4, 0.12);
        this.note('sine', 4.85, 160, 95, 0.7, 0.07, { attack: 0.08 }); // the flame, as it changes hands
        [[3.4, 40], [4.1, 43], [4.8, 48], [5.6, 47]].forEach(([at, p]) => this.piano(at, p, 0.22, 2.2));
        // The whole lullaby at last, over four wide chords
        [[6.5, [5, 17, 24, 33]], [8.3, [0, 19, 28, 36]], [10.0, [7, 19, 26, 35]], [11.0, [0, 12, 19, 28, 36]]].forEach(([at, chord]) => this.pad(at, chord, 3.2, 0.12));
        [[6.6, 45], [7.1, 48], [7.6, 52], [8.1, 55], [8.7, 52], [9.2, 48], [9.7, 50], [10.2, 47], [11.0, 48], [11.5, 52], [12.0, 55], [12.5, 60]].forEach(([at, p]) => this.piano(at, p, 0.25, 2.6));
        this.note('sine', 11.0, hz(-12), hz(-12), 2.6, 0.3, { attack: 0.3 });
    }
}
