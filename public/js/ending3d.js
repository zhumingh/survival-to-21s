// Getting home at 21 seconds. The same front door every time; who arrives depends on who did the running:
//   self  the player ran           → the child runs out, and you are there for it
//   both  sometimes the AI ran     → the child has a question, and nobody answers it
//   ai    the AI ran nearly all of it → it is right on time, and you are still at your desk
// The film shows, and does not judge: no score, no moral.

import * as THREE from './vendor/three.min.js';
import * as M from './models3d.js';
import { Cinema, R, clamp, mix, smooth } from './cinema3d.js';

const HOME = 3000;       // the house stands far above the office, out of every light and lens
const CHILD = 10.5;      // the child's head radius
const ARRIVED = 66;      // where the runner stops, in front of the step
const OPEN = 1.75;       // when the door starts to open

const FILMS = {
    self: { cuts: [0, 2.3, 4.7, 7.6], captions: [
        { from: 2.7, to: 4.6, text: '“You came running!”', zh: '“你是跑着回来的！”' },
        { from: 5.2, to: 7.6, text: 'You lived every second of it.', zh: '这 21 秒，每一秒都是你活过的。' }
    ] },
    both: { cuts: [0, 2.3, 4.9, 7.8], captions: [
        { from: 3.2, to: 5.9, text: '“Is it you today, or the other one?”', zh: '“今天是你，还是它？”' }
    ] },
    ai: { cuts: [0, 2.3, 4.5, 9], warmEnd: false, captions: [
        { from: 2.7, to: 4.4, text: '“You’re right on time!”', zh: '“你今天真准时！”' },
        { from: 5.1, to: 6.7, text: 'It made it home.', zh: '它到家了。' },
        { from: 7.2, to: 8.8, text: 'You didn’t.', zh: '你没有。' }
    ] }
};
const LIGHTS_OUT = 7; // in the ai ending, when the far window goes dark

const WARM = new THREE.Color('#ffb04a'), COLD = new THREE.Color('#8f9fd0'), WHITE = new THREE.Color('#ffffff');

const sky = () => M.canvasTexture(16, 512, c => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [at, color] of [[0, '#0a1038'], [0.3, '#232a6b'], [0.45, '#5b4a8e'], [0.5, '#c9788a'], [0.53, '#2a2746'], [1, '#14142a']]) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 512);
});

// What can be seen through the door and the window: a lit hall, and a table set for two
const hall = () => M.canvasTexture(256, 420, c => {
    const g = c.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, '#ffd58a'); g.addColorStop(0.75, '#ffb85c'); g.addColorStop(0.76, '#b5713a'); g.addColorStop(1, '#8d5429');
    c.fillStyle = g; c.fillRect(0, 0, 256, 420);
    const rect = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    rect(28, 120, 52, 40, '#8a5a3a'); rect(33, 125, 42, 30, '#fffaf0');
    rect(176, 110, 46, 62, '#8a5a3a'); rect(181, 115, 36, 52, '#cfe3ff');
    rect(170, 262, 80, 10, '#7a4a2a'); rect(178, 272, 8, 60, '#7a4a2a'); rect(236, 272, 8, 60, '#7a4a2a');
    rect(202, 232, 16, 30, '#e8e2d5');
    c.fillStyle = '#fff3cf'; c.beginPath(); c.moveTo(188, 234); c.lineTo(232, 234); c.lineTo(222, 200); c.lineTo(198, 200); c.fill();
});
const kitchen = () => M.canvasTexture(384, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffdf9c'); g.addColorStop(1, '#ffb652');
    c.fillStyle = g; c.fillRect(0, 0, 384, 256);
    c.fillStyle = '#fff6dc'; c.beginPath(); c.moveTo(160, 70); c.lineTo(224, 70); c.lineTo(208, 34); c.lineTo(176, 34); c.fill();
    c.fillRect(190, 0, 4, 36);
    c.fillStyle = '#8a5a3a'; c.fillRect(60, 190, 264, 14);
    for (const x of [120, 264]) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, 188, 34, 8, 0, 0, 7); c.fill(); }
    c.fillStyle = '#d9534a'; c.beginPath(); c.roundRect(170, 150, 44, 38, 8); c.fill(); // a pot, still warm
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
    for (const x of [180, 192, 204]) { c.beginPath(); c.moveTo(x, 142); c.bezierCurveTo(x - 8, 130, x + 8, 122, x, 108); c.stroke(); }
    c.fillStyle = '#e07a5f'; c.fillRect(0, 0, 44, 256); c.fillRect(340, 0, 44, 256); // curtains
});

export class Ending extends Cinema {
    constructor(view, kind) {
        super(view, FILMS[kind]);
        this.kind = kind;
        this.color = new THREE.Color();
        const set = this.set = this.addProp(new THREE.Group());
        set.position.y = HOME;
        const solid = geometry => new THREE.Mesh(geometry, view.officeMaterial);
        const glowing = (w, h, map, x, y, z, strength) => {
            const mesh = new THREE.Mesh(M.quad(w, h, '#ffffff', { upright: true }), new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false }));
            mesh.material.color.setScalar(strength);
            mesh.position.set(x, y, z);
            set.add(mesh);
            return mesh;
        };
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1900, 24, 24), new THREE.MeshBasicMaterial({ map: sky(), side: THREE.BackSide, toneMapped: false }));
        const lawn = solid(M.model([M.part(new THREE.CylinderGeometry(1890, 1890, 4, 40), '#27406a', [0, -2, 0])], 1));
        this.door = new THREE.Group();
        this.door.add(solid(M.houseDoor()));
        this.door.position.set(-M.DOOR.w / 2, 0, -6);
        set.add(dome, lawn, solid(M.house()), solid(M.street()), this.door);
        this.hall = glowing(M.DOOR.w + 30, M.DOOR.h + 20, hall(), 0, M.DOOR.h / 2 + 6, -34, 1.25);
        glowing(92, 62, kitchen(), M.DOOR.w / 2 + 105, 76, -5, 1.2);

        this.child = new THREE.Group();
        const material = view.skull.material;
        this.arms = [-1, 1].map(side => Object.assign(new THREE.Mesh(M.childArm(), material), { userData: { side } }));
        this.child.add(new THREE.Mesh(M.child(), material), ...this.arms);
        this.child.scale.setScalar(CHILD);
        this.child.rotation.order = 'YXZ';
        this.child.traverse(o => { o.renderOrder = 11; });
        set.add(this.child);

        // Nobody else is left in the office either
        if (kind !== 'ai') return;
        const { seats, deskLights } = view.office.userData, mine = seats.filter(s => s.turn === 0).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
        for (const seat of seats) seat.rank = seat === mine ? 99 : -1;
        for (const { mesh, perDesk } of deskLights) {
            const { color } = mesh.geometry.attributes;
            for (let i = 0; i < color.count; i++) if (Math.floor(i / perDesk) !== mine.desk) color.setXYZ(i, 0, 0, 0);
            color.needsUpdate = true;
        }
    }

    shade(t) { return this.kind === 'self' ? 0 : smooth(this.length - 0.8, this.length - 0.1, t); }

    shoot(shot, u, t) {
        const { view, kind } = this, away = kind === 'ai' && shot === 2; // back at the office
        this.ground = away ? 0 : HOME;
        this.set.visible = !away;
        view.attention = 0;
        view.tint.copy(away ? COLD : WARM);
        Heart.update(this.dt, kind === 'self' ? 0.25 * (1 - smooth(4, 6, t)) : 0, kind === 'ai');
        this.staff = { party: false, empty: this.seatIndex };
        if (away) return this.shotDesk(u, t);

        const open = smooth(OPEN, OPEN + 0.7, t);
        this.door.rotation.y = open * 1.9;
        this.hall.visible = open > 0.01;
        view.lamp.color.copy(WARM);
        view.lamp.position.set(8, HOME + 62, 34);
        view.lamp.intensity = 30 + 150 * open;
        [this.shotStreet, this.shotDoor, this.shotFaces][shot].call(this, u, t);
        this.lights(open);
    }

    // The runner comes up the path. From behind you can't tell who it is
    shotStreet(u) {
        const k = clamp(u / 1.5), stopped = k === 1;
        const z = this.kind === 'ai' ? mix(250, ARRIVED, k) : mix(250, ARRIVED, 1 - (1 - k) ** 1.5);
        this.pose({ x: 0, z, yaw: Math.PI, run: stopped ? 0 : this.kind === 'ai' ? 0.55 : 1 - 0.6 * k, lean: stopped ? 0 : 0.18 * (1 - k), face: '🙂' });
        this.poseChild({ z: -14, visible: u > 1.6 });
        this.camera([mix(-70, -46, smooth(0, 2.3, u)), mix(44, 54, u / 2.3), mix(390, 236, smooth(0, 2.2, u))], [14, 64, 0], 0.7);
    }

    shotDoor(u, t) {
        const { kind } = this;
        this.pose({ x: 0, z: ARRIVED, yaw: Math.PI, reach: kind === 'self' ? smooth(0.3, 0.9, u) : 0, lean: kind === 'self' ? 0.14 * smooth(0.3, 1, u) : 0, face: '🙂' });
        if (kind === 'self') {
            const k = smooth(0.5, 1.45, u);
            this.poseChild({ z: mix(-10, ARRIVED - 25, k), lift: Math.sin(k * Math.PI) * 16 + 8 * k, arms: smooth(0.2, 0.6, u), wave: t });
        } else if (kind === 'both') {
            const k = smooth(0.2, 1.1, u);
            this.poseChild({ z: mix(-10, 16, k), lift: Math.abs(Math.sin(k * Math.PI * 2)) * 4, tilt: 0.34 * smooth(1.15, 1.6, u) });
        } else this.poseChild({ z: mix(-10, 14, smooth(0.1, 0.8, u)), lift: Math.abs(Math.sin(u * 6)) * 9, arms: 0.8, wave: t });
        this.camera([-104 + u * 4, 58, 160 - u * 5], [2, 37, 34], 0.35);
    }

    shotFaces(u) {
        if (this.kind === 'self') {
            const sway = REDUCED_MOTION ? 0 : Math.sin(u * 2.4) * 0.05;
            this.pose({ x: 0, z: ARRIVED, yaw: Math.PI, hug: true, nod: 0.3, turn: -0.32, roll: sway, lean: 0.1, face: 'moved' });
            this.poseChild({ x: -8, z: ARRIVED - 23, lift: 1, arms: 1, wave: 0, roll: sway, yaw: -0.2 });
            this.camera([42 + u * 2, 47, 6 - u * 2], [-5, 34, ARRIVED - 8], 0.4);
        } else {
            // It thinks about it. So do you
            const unsure = smooth(1, 1.15, u);
            this.pose({ x: 0, z: ARRIVED, yaw: Math.PI, nod: 0.16 + 0.14 * smooth(1.9, 2.4, u), turn: -0.2 + 0.1 * unsure, face: u < 1.05 ? '🙂' : 'unsure' });
            this.poseChild({ x: 0, z: 16, tilt: 0.34 });
            this.camera([36 - u * 2, 46, 4 + u * 4], [-2, 38, ARRIVED], 0.3);
        }
    }

    // Every other desk is dark. The far window is the one from the first film
    shotDesk(u, t) {
        const { view } = this, { x, z } = this.seat, k = smooth(0, 4.4, u), out = smooth(LIGHTS_OUT, LIGHTS_OUT + 0.12, t);
        this.pose({ x, z: z - 2, sit: true, yaw: Math.PI, typing: t < LIGHTS_OUT - 0.5, nod: 0.2 - 0.26 * smooth(LIGHTS_OUT - 0.5, LIGHTS_OUT, t) + 0.3 * smooth(LIGHTS_OUT + 0.5, LIGHTS_OUT + 1.2, t), face: 'tired' });
        view.lamp.color.copy(WARM);
        view.lamp.position.set(x - 34, 66, z - 44);
        view.lamp.intensity = 30;
        this.camera([mix(x + 20, x + 46, k), mix(84, 112, k), mix(z + 150, z + 290, k)], [x, mix(82, 78, k), z - 70], 0.6);
        const strength = 1 - out, hx = x - 62 - (view.camera.position.x - x) * 0.25, hz = -this.H / 2 - 172;
        view.put(view.confetti, hx, 108, hz, 0, 0, 0, 5.5, 7.5, 1, this.color.copy(WARM).multiplyScalar(0.02 + 2.6 * strength));
        if (strength < 0.02) return;
        view.billboard(view.glows, hx, 108, hz + 3, 70, this.color.copy(WARM).multiplyScalar(0.55 * strength));
        view.billboard(view.glows, hx, 108, hz + 4, 200, this.color.copy(WARM).multiplyScalar(0.18 * strength));
    }

    poseChild({ x = 0, z, lift = 0, arms = 0, wave = 0, tilt = 0, roll = 0, yaw = 0, visible = true }) {
        this.child.visible = visible;
        if (!visible) return;
        const step = z < 38 ? 6 : 0; // standing on the doorstep
        this.child.position.set(x, step + CHILD * 2.12 + lift, z);
        this.child.rotation.set(0, yaw, tilt + roll);
        for (const arm of this.arms) {
            const { side } = arm.userData, flap = REDUCED_MOTION ? 0 : Math.sin(wave * 16) * 0.14 * arms;
            arm.position.set(side * 0.5, -1.08, 0.06);
            arm.rotation.set(0.55 * arms, 0, -side * (mix(2.75, 0.75, arms) + flap));
        }
        this.shadow(x, z, CHILD * 2.8, lift);
    }

    // Light spilling out of the door and the window
    lights(open) {
        const { view } = this, at = M.DOOR.w / 2 + 105, strong = view.useFilm ? 1 : 1.2;
        const pool = (x, z, w, d, k) => view.put(view.glows, x, HOME + 7.5, z, 0, 0, 0, w, 1, d, this.color.copy(WARM).multiplyScalar(k * strong));
        pool(0, 62, 130, 210, 0.5 * open);
        pool(at, 60, 170, 130, 0.22);
        view.billboard(view.glows, at, HOME + 76, 44, 230, this.color.copy(WARM).multiplyScalar(0.13));
        if (open > 0.02) view.billboard(view.glows, 0, HOME + 48, 30, 180, this.color.copy(WARM).multiplyScalar(0.16 * open));
        view.put(view.confetti, -M.DOOR.w / 2 - 14, HOME + M.DOOR.h - 3, 9.5, 0, 0, 0, 5, 9, 1, this.color.copy(WARM).multiplyScalar(1.8)); // porch light
        for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8]) if (i % 3) // the neighbors are home, too
            view.put(view.confetti, (i - 4) * 190 + (i % 2 ? 24 : -20), HOME + 46, 518, 0, 0, 0, 18, 22, 2, this.color.copy(WARM).multiplyScalar(1.2));
        if (this.kind !== 'self' || this.t < 4 || REDUCED_MOTION) return;
        for (let i = 0; i < 16; i++) { // dust, gold in the light
            const p = (this.t * 0.16 + i * 0.137) % 1;
            view.billboard(view.glows, Math.sin(i * 9.7) * 70, HOME + 12 + p * 100, 30 + Math.cos(i * 5.3) * 50, 4 + i % 3 * 2, this.color.copy(WARM).multiplyScalar(Math.sin(p * Math.PI) * 0.9));
        }
    }

    score() {
        const { kind } = this, piano = this.piano.bind(this), hz = this.hz;
        const pad = (at, pitches, length, volume = 0.1) => pitches.forEach(p => this.note('triangle', at, hz(p), hz(p), length, volume, { attack: 0.5, cutoff: 1200 }));
        // Footsteps, then the latch
        for (let i = 0; i < 7; i++) this.note('sine', 0.15 + i * (kind === 'ai' ? 0.21 : 0.17 + i * 0.012), 170, 70, 0.07, 0.3);
        this.note('square', OPEN, 900, 500, 0.03, 0.1);
        pad(0.1, [9, 16, 24], 2.6);

        if (kind === 'self') { // the lullaby from the first film, at last with its ending
            pad(1.9, [5, 17, 21, 24], 3); pad(4.6, [0, 12, 19, 28], 3.6, 0.14);
            [[2.0, 33], [2.35, 36], [2.7, 40], [3.1, 43], [3.6, 45], [4.0, 43], [4.7, 40], [5.1, 36], [5.6, 43], [6.2, 48]].forEach(([at, p]) => piano(at, p, 0.3, 2.4));
        } else if (kind === 'both') { // the same tune, stopping one note short
            pad(1.9, [5, 17, 21, 24], 2.6); pad(4.4, [7, 19, 24, 26], 3.4, 0.1);
            [[2.0, 33], [2.35, 36], [2.7, 40], [3.2, 43], [3.9, 40], [4.6, 38]].forEach(([at, p]) => piano(at, p, 0.28, 2.6));
        } else { // note-perfect, and nobody is playing
            for (let i = 0; i < 11; i++) this.note('sine', 1.9 + i * 0.23, hz([33, 36, 40, 43][i % 4] + 12), hz([33, 36, 40, 43][i % 4] + 12), 0.5, 0.12);
            this.note('sawtooth', 4.5, 49, 49, 4.2, 0.22, { attack: 0.4, cutoff: 190 }); // the office hum
            piano(5.1, 33, 0.16, 2); piano(5.9, 36, 0.14, 2);
            this.note('square', LIGHTS_OUT, 240, 90, 0.03, 0.25, { cutoff: 900 }); // a switch
            piano(7.25, 9, 0.3, 2.2);
        }
    }
}
