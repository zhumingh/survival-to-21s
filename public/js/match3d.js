// Level 3's two films.
//   Kickoff   a promise, a patch of grass, and what a child sees there
//   LastKick  the last kick of the game. Who is in goal depends on who turned up

import * as THREE from './vendor/three.min.js';
import { box, model, part, soft } from './models3d.js';
import { matchBall } from './pitch3d.js';
import { air } from './atmosphere3d.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const SUN = new THREE.Color('#ffd27a'), COOL = new THREE.Color('#a8c4ff'), GREEN = new THREE.Color('#9fe08a');
const BALL = 8;

class MatchFilm extends StageFilm {
    constructor(view, film) {
        super(view, film);
        this.ball = this.addProp(new THREE.Mesh(matchBall(), view.officeMaterial));
        this.ball.scale.setScalar(BALL);
        this.phone = this.addProp(new THREE.Mesh(model([part(soft(11, 19, 1.6, 0.7), '#15131c'), part(box(9.4, 16.4, 0.4), '#bcd6ff', [0, 0, -0.9])], 1), view.officeMaterial));
        this.phone.visible = false;
    }

    // In both hands of a player standing at (x, z), screen toward the face
    holdPhone(x, z, yaw) {
        this.phone.visible = true;
        this.phone.position.set(x + Math.sin(yaw) * 25, 27, z + Math.cos(yaw) * 25);
        this.phone.rotation.set(0.5, yaw, 0, 'YXZ');
        this.light(x + Math.sin(yaw) * 18, 36, z + Math.cos(yaw) * 22, 38, '#9fc4ff', 0.35);
    }

    placeBall(x, y, z, spin = 0) {
        this.ball.position.set(x, y, z);
        this.ball.rotation.set(spin, spin * 0.3, 0);
        this.shadow(x, z, BALL * 2.6, Math.max(0, y - BALL));
    }

    // A crowd, from a murmur to a roar
    roar(at, length, volume) {
        for (const [f, k] of [[210, 1], [263, 0.8], [331, 0.7], [418, 0.5]]) for (const d of [0, 4.3]) this.note('sawtooth', at, f + d, f * 1.06 + d, length, volume * k * 0.12, { attack: length * 0.4, cutoff: 900 });
    }
}

export class Kickoff extends MatchFilm {
    constructor(view) {
        super(view, {
            mood: 'noon', cuts: [0, 2.6, 5.1, 7.4, 9.3],
            captions: [
                { from: 0.6, to: 2.5, text: '“You promised.”', zh: '“你答应过我的。”' },
                { from: 2.9, to: 5.0, text: 'To you, it’s a patch of grass.', zh: '在你眼里，这是一块草地。' },
                { from: 5.4, to: 7.4, text: 'To them, it’s the World Cup final.', zh: '在孩子眼里，这是世界杯决赛。' },
                { from: 7.7, to: 9.3, text: 'Show up.', zh: '来了，就好。', title: true }
            ]
        });
    }

    shoot(shot, u, t, now) {
        air.uDream.value = smooth(5.3, 6.9, t);
        Heart.update(this.dt, smooth(7.3, 8, t) * 0.5);
        this.view.tint.copy(GREEN).lerp(SUN, smooth(5.3, 7, t));
        [this.shotPromise, this.shotPhone, this.shotDream, this.shotRun][shot].call(this, u, now);
    }

    shotPromise(u) {
        const { view } = this;
        this.phone.visible = false;
        view.player.visible = false;
        view.placeKid({ x: 0, z: 40, yaw: -0.2, arms: 0, roll: REDUCED_MOTION ? 0 : Math.sin(u * 2) * 0.04 });
        this.placeBall(17, BALL, 56, 0.4);
        this.lamp(SUN, 40, 90, 110, 70);
        this.camera([-40 + u * 5, 26, 128 - u * 7], [4, 25, 40], 0.4);
    }

    // It buzzes. It always buzzes
    shotPhone(u) {
        const away = smooth(1.0, 1.35, u), buzz = u < 0.9 && !REDUCED_MOTION ? Math.sin(u * 180) * 0.4 : 0;
        this.pose({ x: 78 + buzz, z: 62, yaw: mix(-0.35, -1.0, away), nod: 0.3 * (1 - away), phone: away < 0.5, face: away < 0.5 ? 'tired' : '🙂' });
        this.view.placeKid({ x: 0, z: 40, yaw: 1.2, arms: away * 0.9, wave: away });
        this.placeBall(20, BALL, 50, 0.4);
        this.phone.visible = false;
        if (away < 0.5) this.holdPhone(78 + buzz, 62, -0.35);
        this.lamp(SUN, 70, 90, 130, 80);
        this.camera([40 - u * 4, 46, 156 - u * 6], [52, 37, 58], 1.25);
    }

    // Eyes closed, one kick, and the stands rise out of the trees
    shotDream(u) {
        this.phone.visible = false;
        const { view } = this, kick = clamp((u - 0.35) / 1.2), pull = smooth(0.2, 2.3, u), far = -this.H / 2 - 16;
        view.placeKid({ x: 0, z: 34, yaw: Math.PI, arms: smooth(0.5, 0.9, u), wave: 1, lift: u > 0.8 && !REDUCED_MOTION ? Math.abs(Math.sin(u * 9)) * 10 : 0 });
        this.pose({ x: 46, z: 52, yaw: Math.PI + 0.25, up: u > 1.2, face: '😱' });
        this.placeBall(0, BALL + Math.sin(kick * Math.PI) * 62, mix(16, far - 30, kick), kick * 20);
        this.lamp(SUN, 20, 120, 80, 120);
        this.camera([-34 + u * 8, mix(34, 58, pull), mix(150, 220, pull)], [0, mix(44, 112, pull), far], 0.35);
    }

    shotRun(u, now) {
        const { view } = this, k = clamp(u / 1.15), rise = smooth(0.6, 1.8, u), z = mix(-this.H / 2 + 60, 0, k);
        this.pose({ x: 0, z, yaw: 0, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.2 : 0, face: k < 0.4 ? '😱' : 'resolved', up: k < 0.4 });
        view.placeKid({ x: 40, z: z + 22, yaw: 0.1, run: k < 1 ? 1 : 0, arms: 0.9, wave: 1 });
        this.placeBall(16, BALL + (REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 8)) * 12), z + 44, u * 14);
        this.chase(0, z, rise);
        this.lamp(SUN, 0, 110, z + 60, 130);
        this.handOver([34, 38, z + 170], [12, 33, z], rise, now);
    }

    score() {
        const { hz } = this;
        this.note('sine', 0.1, hz(19), hz(19), 2.6, 0.1, { attack: 0.5 });
        [[0.6, 43], [1.2, 47], [1.9, 50]].forEach(([at, p]) => this.piano(at, p, 0.24, 1.8)); // a skipping tune, not yet skipping
        for (const at of [2.7, 2.95, 3.3]) this.note('square', at, 148, 146, 0.17, 0.2, { cutoff: 420 });
        this.piano(3.9, 47, 0.2, 1.6); this.piano(4.3, 50, 0.2, 1.6);
        this.note('triangle', 5.45, 190, 70, 0.12, 0.9);
        this.roar(5.5, 2.4, 1);
        this.pad(5.5, [7, 19, 26, 31, 35], 2.4, 0.13);
        this.drive(7.4, [[7, 31, 35, 38], [4, 31, 35, 40], [0, 31, 36, 40]]);
    }
}

const LAST = {
    self: 'You dove the wrong way. On purpose.|你扑错了方向。故意的。',
    both: 'You let one in. It saved the rest.|你放进了一个，其余的都被它扑了出去。',
    ai:   'It has never let anyone win.|它从来不会故意输。'
};

export class LastKick extends MatchFilm {
    constructor(view, kind) {
        const [text, zh] = LAST[kind].split('|');
        super(view, {
            mood: 'golden', warmEnd: kind !== 'ai', cuts: [0, 2.6, 5.3, 8.6],
            captions: [{ from: 0.5, to: 2.5, text: 'Last kick of the game.', zh: '最后一脚。' }, { from: 5.8, to: 8.5, text, zh }]
        });
        this.kind = kind;
        if (kind !== 'self') this.addBot();
    }

    shade(t) { return this.kind === 'ai' ? smooth(this.length - 0.8, this.length - 0.1, t) : 0; }

    shoot(shot, u, t) {
        const { kind } = this;
        this.goal = this.view.office.userData.marks.goal.z;
        this.view.tint.copy(kind === 'ai' ? COOL : SUN);
        Heart.update(this.dt, kind === 'self' ? 0.5 * (1 - smooth(4, 6, t)) : 0.1, false);
        this.staff = { party: kind !== 'ai' && t > 4.7, empty: -1 };
        if (this.bot) this.bot.visible = false;
        [this.shotSpot, this.shotKick, this.shotAfter][shot].call(this, u);
    }

    shotSpot(u) {
        const g = this.goal, sway = REDUCED_MOTION ? 0 : Math.sin(u * 4) * 16, run = smooth(1.9, 2.6, u);
        this.view.placeKid({ x: -4, z: mix(g + 176, g + 150, run), yaw: Math.PI, run: run > 0 && run < 1 ? 1 : 0, arms: 0.15 });
        this.placeBall(0, BALL, g + 128);
        if (this.kind === 'ai') { this.view.player.visible = false; this.placeBot(sway * 0.6, g + 12, 0, { size: 1.5 }); }
        else this.pose({ x: sway, z: g + 12, yaw: 0, reach: 1, lift: REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 8)) * 3, face: 'resolved' });
        this.lamp(SUN, 0, 100, g + 180, 110);
        this.camera([-46 + u * 5, 42, g + 262 - u * 14], [0, 34, g + 40], 0.5);
    }

    // Slow motion. One of them knows exactly where it is going
    shotKick(u) {
        const g = this.goal, fly = smooth(0.15, 1.9, u), saved = this.kind === 'ai', stop = saved ? Math.min(fly, 0.84) : fly, dive = smooth(0.35, 1.5, u);
        const bx = mix(0, 64, stop), bz = mix(g + 128, g - 22, stop);
        this.placeBall(bx, BALL + Math.sin(stop * 1.9) * 40, bz, stop * 16);
        this.view.placeKid({ x: -6, z: g + 146, yaw: Math.PI, arms: 0.5 + 0.5 * (1 - stop), pitch: -0.1 });
        if (saved) { this.view.player.visible = false; this.placeBot(mix(0, 60, smooth(0.3, 0.8, u)), g + 4, 0, { size: 1.5, y: 12 * smooth(0.3, 0.8, u), eyes: '#bfe0ff' }); }
        else this.pose({ x: mix(0, -66, dive), z: g + 10, yaw: 0, roll: 1.35 * dive, lift: Math.sin(dive * Math.PI) * 20 - 22 * smooth(0.7, 1, dive), up: true, face: dive > 0.5 ? 'startled' : 'resolved' });
        this.lamp(SUN, 30, 100, g + 120, 130);
        this.camera([mix(-92, -70, u / 2.7), 34, g + 148 - u * 8], [mix(2, 6, fly), 36, g + 8], 0.7);
    }

    shotAfter(u) {
        const { view, kind } = this, g = this.goal, jump = REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 7));
        if (kind === 'ai') { // everyone did everything right
            this.placeBot(44, g + 34, -0.25, { size: 1.5 });
            this.placeBall(38, 42, g + 60, 1);
            view.placeKid({ x: -14, z: g + 92, yaw: 0.3, arms: 0, mood: u > 0.5 ? 'flat' : 'smile', pitch: 0.14 * smooth(0.4, 1.2, u) });
            this.pose({ x: -112, z: g + 36, yaw: 0.5, nod: 0.34, phone: true, face: 'tired' });
            this.holdPhone(-112, g + 36, 0.5);
            this.lamp(COOL, 0, 90, g + 150, 70);
            this.camera([10 - u * 5, 36, g + 214 + u * 5], [-28, 31, g + 60], 1.4);
            return;
        }
        view.placeKid({ x: 20, z: g + 92, yaw: 0.15, arms: 1, wave: 1, lift: jump * 15 });
        // Flat on the grass, and winking
        this.pose({ x: -56, z: g + 46, yaw: 0.35, roll: 1.2, lift: -20, face: 'moved', up: true });
        this.placeBall(64, BALL, g - 24, 2);
        if (this.bot) { this.placeBot(98, g + 20, -0.5, { size: 1.3 }); }
        if (!REDUCED_MOTION) for (let i = 0; i < 34; i++) { // paper, thrown from everywhere
            const p = (u * 0.34 + i * 0.137) % 1;
            view.put(view.confetti, Math.sin(i * 9.1) * 170, 150 * (1 - p), g + 50 + Math.cos(i * 5.7) * 70, u * 4 + i, u * 3 + i, 0, 5, 0.3, 7, this.color.set(['#e23744', '#ffffff', '#ffd43b', '#2f7de0'][i % 4]));
        }
        this.lamp(SUN, 10, 100, g + 160, 130);
        this.camera([-16 + u * 5, 34, g + 206 - u * 9], [-12, 30, g + 60], 1.2);
    }

    score() {
        const { kind } = this, [win, lose] = [[43, 47, 50, 55, 54, 50, 47, 43, 55, 59], [43, 46, 50, 43]];
        this.note('sine', 0.1, this.hz(7), this.hz(7), 2.6, 0.2, { attack: 0.8 });
        for (let i = 0; i < 6; i++) this.note('sine', 0.4 + i * 0.36, 95, 42, 0.16, 0.45); // a heart, small and fast
        this.note('triangle', 2.75, 190, 70, 0.12, 0.9);
        if (kind === 'ai') {
            this.note('sine', 3.9, 420, 160, 0.14, 0.5); // saved
            this.note('sine', 4.1, 1200, 1600, 0.12, 0.1);
            lose.forEach((p, i) => this.piano(5.5 + i * 0.6, p, 0.18, 2));
            return;
        }
        this.roar(4.3, 3.6, 1.3);
        this.pad(4.5, [7, 19, 26, 31, 35], 3.8, 0.15);
        win.forEach((p, i) => this.piano(4.7 + i * 0.3, p, 0.24, 1.2));
    }
}
