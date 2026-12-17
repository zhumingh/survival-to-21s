// Level 8's two films.
//   LowBattery  everybody got a newer one
//   Homecoming  one ending, whoever ran. It asks a question, and this time you have the answer

import * as THREE from './vendor/three.min.js';
import { DOOR, house, houseDoor, quad } from './models3d.js';
import { air } from './atmosphere3d.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const SUN = new THREE.Color('#ffd890'), BLUE = new THREE.Color('#8fd0ff'), WARM = new THREE.Color('#ffb04a'), NIGHT = new THREE.Color('#9fb8ff');

export class LowBattery extends StageFilm {
    constructor(view) {
        super(view, {
            mood: 'glare', cuts: [0, 3.2, 6.1, 8.2, 10.1],
            captions: [
                { from: 0.5, to: 3.1, text: 'Everybody else got a newer one.', zh: '别人，都换了新的。' },
                { from: 4.0, to: 6.0, text: '“You… came… back?”', zh: '“你……回来……了？”' },
                { from: 6.4, to: 8.1, text: 'It ran for you, all those years.', zh: '那么多年，都是它替你跑。' },
                { from: 8.5, to: 10.1, text: 'Your turn.', zh: '这次，换你带它回家。', title: true }
            ]
        });
        this.addBot();
    }

    shoot(shot, u, t, now) {
        Sky.hold = t < 6 ? 'glare' : 'dust';
        Heart.update(this.dt, smooth(6.6, 8.4, t) * 0.5);
        this.view.tint.copy(SUN).lerp(BLUE, smooth(4, 6, t) * 0.5);
        this.bot.visible = false;
        [this.shotSand, this.shotWake, this.shotLift, this.shotRun][shot].call(this, u, now);
    }

    buried(charge) { // half in the sand, where somebody left it
        const on = charge > 0 && (REDUCED_MOTION || Math.sin(this.t * 11) * Math.sin(this.t * 3.7) > -0.25);
        this.placeBot(0, 40, 0.25, { y: -9, roll: 0.3, size: 1.25, eyes: on ? '#8fd0ff' : '#2a3440' });
    }

    shotSand(u) {
        const walk = u / 3.2, z = -this.H / 2 + 40 + walk * 70;
        this.buried(0);
        this.pose({ x: mix(150, 96, walk), z, yaw: -0.9, run: 0.3, lean: 0.06, face: 'tired' });
        this.lamp(SUN, 40, 120, 130, 70);
        this.camera([-64 + u * 6, 26, 162 - u * 6], [30, 34, 10], 0.8);
    }

    shotWake(u) {
        const near = smooth(0, 0.5, u), on = smooth(0.9, 1.1, u);
        this.buried(on);
        this.pose({ x: 46, z: 46, yaw: -1.15, lift: -13, nod: 0.24, reach: 0.9 * near, face: u < 1.1 ? 'unsure' : 'moved' });
        if (on) this.light(6, 22, 60, 90, '#8fd0ff', 0.35);
        this.lamp(SUN, 30, 90, 120, 80);
        this.camera([28 - u * 4, 34, 152 - u * 8], [18, 26, 42], 0.8);
    }

    shotLift(u) {
        const up = smooth(0, 0.7, u);
        this.pose({ x: 10, z: 46, yaw: 0.1, lift: mix(-13, 0, up), pack: 0.15 + 0.1 * Math.sin(u * 5), nod: 0.14 * (1 - smooth(1.2, 1.5, u)), turn: smooth(1.2, 1.5, u) * Math.sin(u * 7) * 0.4, face: u < 1.2 ? 'moved' : 'resolved' });
        this.toys.forEach((e, i) => { const rise = smooth(0.7 + e.c * 0.7, 1.1 + e.c * 0.7, u), side = i % 2 ? 1 : -1; if (rise) this.toy(e, i, 10 + side * (84 + e.a * 230), mix(-24, 17 + e.b * 46, rise), 40 - e.b * 70 + e.c * 30, -side * 0.5, 1.05); });
        this.lamp(SUN, 10, 100, 130, 110);
        this.camera([30 - u * 6, 42, 196 - u * 10], [10, 37, 44], 0.7);
    }

    shotRun(u, now) {
        const k = clamp(u / 1.15), rise = smooth(0.6, 1.8, u), z = mix(-90, 0, k);
        this.pose({ x: 0, z, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.18 : 0, pack: 0.25, face: k < 0.3 ? '😱' : 'resolved' });
        this.chase(0, z, rise);
        this.lamp(SUN, 0, 110, z + 60, 130);
        this.handOver([36, 40, z + 172], [0, 33, z], rise, now);
    }

    score() {
        this.note('sine', 0.1, this.hz(2), this.hz(2), 6, 0.24, { attack: 1.4 }); [[1.0, 38], [2.2, 41]].forEach(([at, p]) => this.piano(at, p, 0.14, 2.6));
        [[4.1, 880], [4.25, 660], [4.7, 880], [5.2, 1175]].forEach(([at, f]) => this.note('square', at, f, f, 0.09, 0.07, { cutoff: 2600 })); // a start-up sound, remembered badly
        this.pad(4.2, [10, 22, 26, 33], 2.4, 0.09); this.pad(6.1, [5, 17, 24, 33], 2.2, 0.1); [[6.2, 45], [6.7, 48], [7.3, 52]].forEach(([at, p]) => this.piano(at, p, 0.2, 2));
        this.drive(8.2, [[2, 33, 38, 41], [10, 34, 38, 41], [5, 33, 36, 41]]);
    }
}

export class Homecoming extends StageFilm {
    constructor(view) {
        super(view, {
            mood: 'stars', cuts: [0, 3.2, 6.4, 9.2, 12.2],
            captions: [
                { from: 4.0, to: 6.3, text: '“Why did you come back for me?”', zh: '“你为什么，要回来找我？”' },
                { from: 7.0, to: 9.1, text: '“Your light was still on.”', zh: '“你的灯，还亮着。”' }
            ]
        });
        this.addBot();
        const home = this.home = this.addProp(new THREE.Group()), solid = g => new THREE.Mesh(g, view.officeMaterial);
        home.position.set(-20, 0, -70);
        const door = solid(houseDoor()); door.position.set(-DOOR.w / 2, 0, -6); door.rotation.y = 1.5;
        const glow = (w, h, x, y, z, color, k) => { const mesh = new THREE.Mesh(quad(w, h, color, { upright: true }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); mesh.material.color.setScalar(k); mesh.position.set(x, y, z); home.add(mesh); };
        home.add(solid(house()), door);
        glow(DOOR.w + 30, DOOR.h + 20, 0, DOOR.h / 2 + 6, -34, '#ffc870', 1.3);
        glow(92, 62, DOOR.w / 2 + 105, 76, -5, '#ffc870', 1.25);
    }

    shoot(shot, u, t) {
        const { view } = this, hx = -20, hz = -70, down = t > 3.2, charge = down ? smooth(3.4, 5.0, t) : 0.2;
        air.uDream.value = 0;
        view.tint.copy(NIGHT).lerp(WARM, smooth(2, 6, t));
        Heart.update(this.dt, 0.15 * (1 - smooth(1, 3, t)));
        this.bot.visible = false;
        // Light on the doorstep
        for (const [x, w, d, k] of [[hx, 140, 220, 0.5], [hx + 130, 170, 130, 0.22]]) view.put(view.glows, x, 1.8, hz + 64, 0, 0, 0, w, 1, d, this.color.copy(WARM).multiplyScalar(k));
        this.light(hx, 48, hz + 30, 190, '#ffb04a', 0.16); this.light(hx + 130, 76, hz + 44, 230, '#ffb04a', 0.13);
        view.put(view.confetti, hx - DOOR.w / 2 - 14, DOOR.h - 3, hz + 9.5, 0, 0, 0, 5, 9, 1, this.color.copy(WARM).multiplyScalar(1.8));
        this.lamp(WARM, hx + 10, 80, hz + 60, 130);
        if (shot === 0) {
            const k = 1 - (1 - clamp(u / 2.8)) ** 1.5, z = mix(170, 10, k);
            this.pose({ x: hx + 6, z, yaw: Math.PI, run: k < 0.98 ? 0.55 - 0.25 * k : 0, lean: 0.1 * (1 - k), pack: 0.2, face: 'tired' });
            this.camera([mix(-120, -96, k), mix(40, 56, k), mix(330, 204, k)], [hx + 18, 62, hz], 0.7);
            return;
        }
        // Side by side on the step, plugged in
        const bot = { x: hx + 26, z: hz + 44 }, lookUp = smooth(6.9, 7.4, t);
        this.placeBot(bot.x, bot.z, shot === 1 ? -0.5 : 0.15, { y: 6, size: 1.2, eyes: charge > 0.95 ? '#a8dcff' : REDUCED_MOTION || Math.sin(t * 13) > 0.2 - charge ? '#6fb0e0' : '#2a3440' });
        this.light(bot.x, 36, bot.z + 20, 90, '#8fd0ff', 0.4 * charge);
        for (let i = 0; i < 9; i++) view.put(view.confetti, bot.x + 14 + i * 5, 7.5 + Math.sin(i * 0.8) * 1.5, bot.z - 8 - i * 2.4, 0, 0.4, 0, 6, 1.2, 1.2, this.color.set('#2a2a34')); // the cable
        this.pose({ x: hx - 22, z: hz + 44, sit: true, lift: -27, yaw: shot === 1 ? 0.75 : 0.35 - 0.2 * lookUp, nod: -0.12 * lookUp * (shot > 2 ? 1 : 0), turn: shot === 2 ? 0.35 : 0, reach: 0.1, face: t < 5 ? '🙂' : 'moved' });
        if (shot === 1) this.camera([hx + 6 - u * 2, 40, hz + 176 - u * 8], [hx + 4, 32, hz + 40], 1.3);
        else if (shot === 2) this.camera([hx - 12 + u * 4, 42, hz + 168 - u * 5], [hx + 2, 34, hz + 40], 1.3);
        else { const k = smooth(0, 3, u); this.camera([mix(hx + 4, hx - 60, k), mix(44, 92, k), mix(hz + 170, hz + 420, k)], [mix(hx + 4, hx + 40, k), mix(38, 110, k), hz], 0.6); }
    }

    score() {
        this.note('sine', 0.1, this.hz(0), this.hz(0), 4, 0.2, { attack: 1 });
        for (let i = 0; i < 6; i++) this.note('sine', 0.3 + i * 0.44, 110, 60, 0.1, 0.22); // steps in the sand
        [[3.5, 660], [3.65, 880], [3.8, 1320]].forEach(([at, f]) => this.note('square', at, f, f, 0.1, 0.06, { cutoff: 3000 })); // and it starts up properly
        [[2.8, [5, 17, 24, 33]], [5.0, [7, 19, 26, 35]], [7.0, [0, 12, 19, 28]], [9.2, [5, 17, 24, 33]], [10.4, [0, 12, 19, 28, 36]]].forEach(([at, chord]) => this.pad(at, chord, 3, 0.12));
        [[4.2, 40], [4.7, 43], [5.2, 48], [5.8, 47], [7.1, 52], [7.7, 55], [8.4, 60], [9.3, 57], [9.8, 55], [10.4, 52], [11.0, 48]].forEach(([at, p]) => this.piano(at, p, 0.23, 2.5));
    }
}
