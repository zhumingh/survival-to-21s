// Home: one room that starts out dark and empty. Every scene brings something back to it, and a little more light.
// What is still missing stands there as a dark shape. Shown behind #homeScreen (lobby.js); `homeAt` is the thing looked at.

import * as THREE from './vendor/three.min.js';
import * as M from './models3d.js';
import { crib, helperBot } from './nursery3d.js';
import { matchBall } from './pitch3d.js';
import { grandPiano } from './shop3d.js';
import { wheelchair } from './ward3d.js';
import { loneDoor } from './memory3d.js';
import { Cinema, clamp, mix } from './cinema3d.js';

const FLOOR = 5000;                        // far above the other sets
const W = 480, D = 300, H = 186;           // the room; open toward the camera
const BACK = -D / 2;
const WARM = new THREE.Color('#ffb35a'), GOLD = new THREE.Color('#ffd76a'), MOON = new THREE.Color('#8fa8ff');
const { part, model, box, soft, ball, tube, hoop, pill } = M;

// ===== THE ROOM ITSELF =====
const shell = () => model([
    ...Array.from({ length: 12 }, (_, i) => part(box(W, 4, D / 12 - 0.7), ['#a8764a', '#9c6b42', '#b08052'][i % 3], [0, -2, BACK + (i + 0.5) * D / 12])),
    part(box(W, H, 5), '#6f7fb4', [0, H / 2, BACK - 2.5]),
    part(box(W, 52, 3), '#e9e0d4', [0, 26, BACK + 1]), part(soft(W, 5, 6, 1.5, 1), '#f7f1e6', [0, 53, BACK + 2]), part(box(W, 9, 5), '#f7f1e6', [0, 4.5, BACK + 2]), part(soft(W, 7, 7, 2, 1), '#f7f1e6', [0, H - 5, BACK + 3]),
    ...Array.from({ length: 11 }, (_, i) => part(box(1.4, 40, 1), '#d3c8b8', [-W / 2 + 40 + i * 40, 29, BACK + 3])),
    ...[-1, 1].flatMap(side => [
        part(box(5, H, D), '#6373a8', [side * (W / 2 + 2.5), H / 2, 0]), part(box(3, 52, D), '#ddd4c8', [side * (W / 2 - 1), 26, 0]), part(soft(6, 5, D, 1.5, 1), '#f7f1e6', [side * (W / 2 - 2), 53, 0]),
        part(box(5, 9, D), '#f7f1e6', [side * (W / 2 - 2), 4.5, 0])
    ])
], 0.8);

// A window with its sill and curtains, where the lamp stands
const WINDOW = { x: 44, y: 106, w: 96, h: 76 };
const windowFrame = () => {
    const { x, y, w, h } = WINDOW, z = BACK + 3;
    return model([
        ...[-1, 1].flatMap(s => [part(soft(6, h + 12, 6, 2, 1), '#f7f1e6', [x + s * (w / 2 + 3), y, z]), part(soft(w + 12, 6, 6, 2, 1), '#f7f1e6', [x, y + s * (h / 2 + 3), z])]),
        part(box(3, h, 3), '#f7f1e6', [x, y, z]), part(box(w, 3, 3), '#f7f1e6', [x, y + 6, z]), part(soft(w + 22, 4, 16, 1.5, 1), '#f7f1e6', [x, y - h / 2 - 5, z + 5]),
        ...[-1, 1].flatMap(s => Array.from({ length: 5 }, (_, i) => part(pill(4.2, h + 12), i % 2 ? '#c9524f' : '#b5433f', [x + s * (w / 2 + 6 + i * 5.2), y - 4, z + 6 + i % 2 * 2]))),
        part(tube(1.6, 1.6, w + 76, 8), '#d9b36a', [x, y + h / 2 + 12, z + 7], [0, 0, Math.PI / 2]), ...[-1, 1].map(s => part(ball(3.4, 10), '#d9b36a', [x + s * (w / 2 + 38), y + h / 2 + 12, z + 7]))
    ], 0.8);
};
const night = () => M.canvasTexture(384, 304, c => {
    const g = c.createLinearGradient(0, 0, 0, 304);
    for (const [at, color] of [[0, '#0b1446'], [0.55, '#3a3f8c'], [0.8, '#c9788a'], [1, '#ffb36b']]) g.addColorStop(at, color);
    c.fillStyle = g; c.fillRect(0, 0, 384, 304);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) { c.globalAlpha = 0.25 + i % 4 * 0.2; c.fillRect(i * 97 % 384, i * 53 % 170, 2, 2); }
    c.globalAlpha = 1;
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(300, 64, 24, 0, 7); c.fill();
    [[0, 196, 90], [84, 220, 70], [150, 184, 84], [230, 214, 80], [306, 192, 80]].forEach(([x, y, w], i) => { // the neighbors
        c.fillStyle = '#1b1c40';
        c.fillRect(x, y, w, 120);
        c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + w / 2, y - 36); c.lineTo(x + w + 8, y); c.fill();
        c.fillStyle = '#ffcf7a';
        if (i !== 1) c.fillRect(x + 18, y + 24, 18, 22);
        if (i % 2 === 0) c.fillRect(x + 50, y + 24, 18, 22);
    });
});

// The room stands under the night sky, open at the top like a doll's house
const stars = () => M.canvasTexture(1024, 1024, c => {
    const g = c.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, '#0a0f36'); g.addColorStop(0.6, '#1c2258'); g.addColorStop(1, '#0c0e26');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 1024);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 420; i++) { c.globalAlpha = 0.12 + (i * 7 % 10) * 0.07; const r = i % 17 ? 1 : 2; c.beginPath(); c.arc((i * 397.7) % 1024, (i * 211.3) % 1024, r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
});

const rug = () => model([part(tube(112, 112, 1.2, 56), '#c9524f', [0, 0.6, 0], [0, 0, 0], [1.3, 1, 0.62]), part(tube(98, 98, 1.4, 56), '#f1dfc0', [0, 0.7, 0], [0, 0, 0], [1.3, 1, 0.62]), part(tube(88, 88, 1.6, 56), '#3f6b9a', [0, 0.8, 0], [0, 0, 0], [1.3, 1, 0.62])], 0.9);
const armchair = () => model([
    part(soft(58, 22, 50, 8, 3), '#4f9a86', [0, 20, 0]), part(soft(50, 10, 42, 5, 3), '#65b5a0', [0, 34, 2]), part(soft(56, 54, 15, 8, 3), '#4f9a86', [0, 48, -22], [-0.12, 0, 0]),
    ...[-1, 1].flatMap(s => [part(soft(13, 30, 48, 6, 3), '#458a77', [s * 31, 34, 0]), ...[-18, 18].map(z => part(tube(2.6, 2, 9, 8), '#7a4a2a', [s * 24, 4, z]))]),
    part(soft(24, 22, 7, 4, 2), '#ffcf7a', [-9, 46, -9], [-0.3, 0.2, 0.2])
], 0.6);
// ===== WHAT COMES HOME ===== by level key. at: where it stands; size: scale; eye: from where it is looked at
const lampTable = () => model([
    part(tube(19, 19, 3, 26), '#8a5a38', [0, 47, 0]), part(tube(2.4, 3.4, 46, 10), '#7a4a2a', [0, 24, 0]), part(tube(12, 14, 3, 20), '#7a4a2a', [0, 1.5, 0]),
    part(tube(6, 8, 3, 16), '#d9b36a', [0, 50, 0]), part(ball(6.4, 14), '#5f8fc0', [0, 57, 0], [0, 0, 0], [1, 1.2, 1]), part(tube(1, 1, 10, 8), '#d9b36a', [0, 68, 0]), part(tube(8, 15, 17, 24), '#ffe2ae', [0, 79, 0])
], 0.72);
const photo = () => model([
    part(soft(66, 50, 4, 2, 1), '#d9b36a', [0, 0, 0]), part(box(58, 42, 1), '#fffaf0', [0, 0, 2.2]), part(box(50, 34, 1), '#9fd0c4', [0, 0, 2.6]),
    part(box(50, 10, 1), '#7ab56a', [0, -12, 2.9]), part(hoop(15, 1.2, 6, 24, Math.PI), '#f7a8c0', [0, -8, 3.2]),
    ...[[-13, '#23283c', '#b9b4ae'], [-3, '#fff6e8', '#5b3413'], [7, '#4f6fb0', '#4a3020'], [16, '#c95a86', '#eeeaf0']].flatMap(([x, cloth, hair], i) => [
        part(ball(3.6, 14), hair, [x, 0.9 - i % 2, 3.4], [0, 0, 0], [1, 1, 0.4]), part(ball(3.4, 14), '#ffdc1f', [x, -0.2 - i % 2, 4], [0, 0, 0], [1, 1, 0.4]), part(soft(7, 9, 1.6, 0.8, 1), cloth, [x, -8 - i % 2, 3.6])
    ])
], 0.95);
const hearth = () => model([
    part(box(84, 84, 14), '#a5644c', [0, 42, 0]), ...Array.from({ length: 24 }, (_, i) => part(box(18, 6, 1), ['#b5725a', '#95583f', '#bf7f66'][i % 3], [-32 + i % 4 * 21 + (Math.floor(i / 4) % 2) * 6, 8 + Math.floor(i / 4) * 13, 7.2])),
    part(box(48, 46, 3), '#160d12', [0, 24, 7.6]), part(soft(98, 8, 26, 2, 1), '#8a5a38', [0, 88, 3]), part(soft(92, 5, 34, 1.5, 1), '#6a5a66', [0, 2.5, 8]),
    part(box(50, H - 92, 11), '#9c5d46', [0, 92 + (H - 92) / 2, -1]),
    part(pill(4, 26), '#5a3520', [0, 9, 15], [0, 0.2, Math.PI / 2]), part(pill(4, 24), '#6a4028', [2, 9, 21], [0, -0.3, Math.PI / 2]), part(pill(3.6, 22), '#4a2a1a', [0, 15, 18], [0, 0.5, Math.PI / 2])
], 0.8);
const THINGS = {
    memory:  { make: loneDoor, at: [-192, 0, BACK + 10], shade: [70, 30] },
    shop:    { make: grandPiano, at: [-84, 0, BACK + 72], size: 0.92, shade: [150, 110], high: 60, near: 250 },
    wedding: { make: photo, at: [-74, 136, BACK + 5], size: 0.95, high: 0, near: 130 },
    office:  { make: lampTable, at: [44, 0, BACK + 24], shade: [44, 40], high: 70, near: 170 },
    forest:  { make: hearth, at: [160, 0, BACK + 8], shade: [110, 60], high: 46 },
    nursery: { make: crib, at: [-188, 0, 32], size: 0.74, turn: Math.PI / 2 - 0.15, shade: [112, 60], high: 56 },
    ward:    { make: wheelchair, at: [196, 0, 14], size: 24, turn: -0.95, shade: [70, 66], high: 40 },
    sunday:  { make: matchBall, at: [66, 12, 96], size: 12, turn: 0.4, shade: [26, 22], high: 0, near: 130 },
    desert:  { make: helperBot, at: [104, 0, -64], size: 1.15, turn: 0.1, shade: [38, 32], high: 22, near: 140 }
};

export class HomeRoom extends Cinema {
    constructor(view) {
        super(view, { cuts: [0, 1], captions: [] });
        this.ground = FLOOR;
        this.lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.5 });
        this.walls = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.3 });
        this.dark = new THREE.MeshStandardMaterial({ color: '#2b3566', roughness: 1, envMapIntensity: 0.15, transparent: true, opacity: 0.62 });
        this.color = new THREE.Color();
        const set = this.set = new THREE.Group();
        set.position.y = FLOOR;
        const add = (geometry, material, x = 0, y = 0, z = 0, turn = 0) => {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(x, y, z);
            mesh.rotation.y = turn;
            set.add(mesh);
            return mesh;
        };
        add(shell(), this.walls);
        add(windowFrame(), this.walls);
        this.sky = add(M.quad(WINDOW.w, WINDOW.h, '#ffffff', { upright: true }), new THREE.MeshBasicMaterial({ map: night(), toneMapped: false }), WINDOW.x, WINDOW.y, BACK + 1.4);
        add(M.quad(2600, 2600, '#ffffff', { upright: true }), new THREE.MeshBasicMaterial({ map: stars(), toneMapped: false }), 0, 500, BACK - 420);
        add(rug(), this.walls, 8, 0, 62);
        add(armchair(), this.lit, -62, 0, 60, 0.55);
        this.things = Object.entries(THINGS).map(([key, thing]) => {
            const mesh = add(thing.make(), this.dark, ...thing.at, thing.turn || 0);
            mesh.scale.setScalar(thing.size || 1);
            return { key, ...thing, mesh, shown: -1, level: +Object.keys(LEVELS).find(n => LEVELS[n].key === key) };
        });

        this.child = new THREE.Group();
        const material = view.skull.material;
        this.arms = [-1, 1].map(side => Object.assign(new THREE.Mesh(M.childArm(), material), { userData: { side } }));
        this.child.add(new THREE.Mesh(M.child(), material), ...this.arms);
        this.child.scale.setScalar(10.5);
        this.child.traverse(o => { o.renderOrder = 11; });
        set.add(this.child);
        set.visible = false;
        view.scene.add(set);
        this.from = null;
    }

    enter() {
        const { view } = this;
        this.open = true;
        this.set.visible = true;
        view.office.visible = view.atmosphere.visible = view.floor.visible = view.boss.visible = false;
        view.kid.visible = view.torch.visible = view.pack.visible = false;
        for (const rider of Object.values(view.riders)) rider.visible = false;
        view.onStage = true;
        for (const thing of this.things) { // what this run brought is put down in front of you
            const got = Progress.has('home', thing.key);
            thing.shown = !got ? -1 : brought.includes(thing.level) ? 0 : 1;
            thing.mesh.material = got ? this.lit : this.dark;
        }
        brought = [];
        this.began = performance.now();
        this.from = null;
        this.light = null;
    }

    leave() {
        const { view } = this;
        this.open = false;
        this.set.visible = false;
        view.office.visible = view.atmosphere.visible = view.floor.visible = true;
        view.onStage = false;
        for (const p of [view.skull, view.face]) p.rotation.set(0, 0, 0);
        Object.assign(view, { cine: 1, zoom: 0 });
    }

    render(now) {
        const { view, things } = this;
        if (!this.open) this.enter();
        const dt = Math.min(now - view.lastTime, 50), t = REDUCED_MOTION ? 0 : now / 1000;
        view.adaptQuality(now - view.lastTime);
        view.lastTime = now;
        Object.assign(this, { t, dt, W: view.W, H: view.H });
        view.clear();
        view.tint.copy(WARM);
        view.rimLight(0.55);

        const home = things.filter(thing => thing.shown >= 0), full = home.length / things.length, fire = this.is('forest'), lamp = this.is('office');
        const looked = things.find(thing => thing.level === homeAt);
        // Light: moonlight in an empty room; warmer and brighter with everything that comes back
        this.light = mix(this.light ?? full, full, Math.min(1, dt / 500));
        const flicker = fire ? 1 + 0.06 * Math.sin(t * 11) + 0.04 * Math.sin(t * 23) : 1;
        view.hemi.color.copy(MOON).lerp(WARM, 0.2 + this.light * 0.55).lerp(new THREE.Color('#ffffff'), 0.35);
        view.hemi.intensity = mix(0.42, 1.15, this.light);
        view.sun.color.copy(MOON).lerp(new THREE.Color('#ffe2bd'), this.light);
        view.sun.intensity = mix(0.55, 1.35, this.light);
        view.scene.background.set('#0a0b1c');
        this.sky.material.color.setScalar(1.15);
        view.lamp.color.copy(WARM);
        const at = looked || (fire ? things.find(thing => thing.key === 'forest') : things.find(thing => thing.key === 'office'));
        const [lx, ly, lz] = at.at;
        view.lamp.position.set(lx, FLOOR + ly + (at.high ?? 50) + 46, lz + 62);
        view.lamp.intensity = (looked ? (looked.shown >= 0 ? 190 : 60) : fire || lamp ? 260 : 20) * flicker;

        for (const thing of things) this.place(thing, now, t);
        if (fire) {
            const { at: [x, , z] } = things.find(thing => thing.key === 'forest');
            view.flame(x, FLOOR + 15, z + 22, 34, now);
            this.pool(x, z + 74, 230, 150, 0.5 * flicker);
        }
        if (lamp) {
            const { at: [x, , z] } = things.find(thing => thing.key === 'office');
            view.billboard(view.glows, x, FLOOR + 79, z + 16, 130, this.color.copy(WARM).multiplyScalar(0.5));
            this.pool(x, z + 34, 150, 100, 0.34);
        }
        if (this.is('desert')) this.eyes(things.find(thing => thing.key === 'desert'), t);
        // Moonlight on the floor, under the window
        view.put(view.glows, WINDOW.x, FLOOR + 2.4, BACK + 96, 0, 0, 0, 150, 1, 130, this.color.copy(MOON).multiplyScalar(0.3 * (1 - this.light * 0.7)));

        this.family(looked, home.length, t);
        this.watch(looked, t, dt);
        view.present(dt, 0);
    }

    is(key) { return this.things.some(thing => thing.key === key && thing.shown > 0.4); }

    pool(x, z, w, d, k) { this.view.put(this.view.glows, x, FLOOR + 2.2, z, 0, 0, 0, w, 1, d, this.color.copy(WARM).multiplyScalar(k)); }

    place(thing, now, t) {
        const { mesh, at: [x, y, z], size = 1, shade } = thing, waited = (now - this.began) / 1000 - 0.7;
        let k = 1, lift = 0;
        if (thing.shown >= 0 && thing.shown < 1) { // put down with a bounce, one after another
            thing.shown = REDUCED_MOTION ? 1 : clamp(waited / 0.6);
            k = thing.shown <= 0 ? 0.001 : 1 + 0.25 * Math.sin(thing.shown * Math.PI) * (1 - thing.shown) - (1 - thing.shown) ** 3;
            lift = (1 - thing.shown) ** 2 * 70;
            if (thing.shown === 1) { this.sparkAt = now; this.sparkOn = thing; }
        }
        mesh.scale.setScalar(size * k);
        mesh.position.y = y + lift;
        if (shade) this.view.put(this.view.shadows, x, FLOOR + 1.8, z + 2, 0, thing.turn || 0, 0, shade[0] * 1.15 * k, 1, shade[1] * 1.2 * k);
        // Three stars: it shines a little
        const proud = thing.shown === 1 && Progress.stars(thing.key) === 3, fresh = this.sparkOn === thing ? Math.max(0, 1 - (now - this.sparkAt) / 1600) : 0;
        if (REDUCED_MOTION || !proud && !fresh) return;
        for (let i = 0; i < (fresh ? 16 : 5); i++) {
            const p = (t * 0.22 + i * 0.37) % 1, reach = (shade ? shade[0] * 0.5 : 34) * (0.6 + i * 0.29 % 0.5);
            this.view.billboard(this.view.glows, x + Math.cos(i * 2.4 + t * 0.2) * reach, FLOOR + y + p * 2 * (thing.high || 18) + 6, z + 14 + Math.sin(i * 2.4) * 14, 5 + i % 3 * 2, this.color.copy(GOLD).multiplyScalar(Math.sin(p * Math.PI) * (0.9 + fresh)));
        }
    }

    eyes({ at: [x, , z], size, turn }, t) {
        const blink = t % 4.3 < 0.12 ? 0.1 : 1;
        for (const side of [-1, 1]) this.view.put(this.view.confetti, x + side * 4 * size + Math.sin(turn) * 13 * size, FLOOR + 22 * size, z + Math.cos(turn) * 13 * size, 0, turn, 0, 2.8 * size, 4.8 * size * blink, 1, this.color.set('#8fd0ff').multiplyScalar(1.8));
        this.view.billboard(this.view.glows, x, FLOOR + 22 * size, z + 18, 46, this.color.set('#5fb0ff').multiplyScalar(0.28));
    }

    // You, on the rug, turning to whatever is being looked at; and from the second scene on, somebody small beside you
    family(looked, count, t) {
        const me = { x: 6, z: 74 }, turn = looked ? Math.atan2(looked.at[0] - me.x, looked.at[2] - me.z) : 0, sway = Math.sin(t * 1.1) * 0.03;
        const yaw = looked ? clamp(turn, -2.2, 2.2) * 0.8 : 0.1;
        this.yaw = mix(this.yaw ?? yaw, yaw, Math.min(1, this.dt / 220));
        this.pose({ x: me.x, z: me.z, yaw: this.yaw, roll: sway, face: !count ? 'tired' : looked?.shown < 0 ? 'unsure' : count === 9 ? 'moved' : '🙂' });
        this.child.visible = Progress.has('home', 'nursery');
        if (!this.child.visible) return;
        const hop = this.sparkOn && performance.now() - this.sparkAt < 1600 && !REDUCED_MOTION ? Math.abs(Math.sin(t * 9)) * 9 : 0;
        this.child.position.set(me.x + 46, 10.5 * 2.12 + 1.6 + hop, me.z + 12);
        this.child.rotation.set(0, looked ? clamp(Math.atan2(looked.at[0] - me.x - 46, looked.at[2] - me.z - 12), -2.2, 2.2) * 0.85 : -0.25, -sway);
        const arms = hop ? 1 : 0.1;
        for (const arm of this.arms) { const { side } = arm.userData; arm.position.set(side * 0.5, -1.08, 0.06); arm.rotation.set(0.5 * arms, 0, -side * (2.75 - 2 * arms)); }
        this.shadow(me.x + 46, me.z + 12, 30, hop);
    }

    // The whole room, or a few steps toward one thing
    watch(looked, t, dt) {
        const { view } = this, narrow = view.camera.aspect < 1;
        let eye = [Math.sin(t * 0.16) * 26, 138, narrow ? 560 : 470], target = [0, narrow ? 34 : 38, -30];
        if (looked) {
            const [x, y, z] = looked.at, high = y + (looked.high ?? 50), near = looked.near || 210;
            target = [x * 0.97, high - near * 0.2, z]; // above the words at the bottom
            eye = [x * 0.72 + Math.sin(t * 0.3) * 8, high + near * 0.26, z + near];
        }
        const ease = this.from ? 1 - Math.exp(-dt / 320) : 1;
        this.from = { eye: eye.map((v, i) => mix(this.from?.eye[i] ?? v, v, ease)), target: target.map((v, i) => mix(this.from?.target[i] ?? v, v, ease)) };
        this.camera(this.from.eye, this.from.target, looked ? 0.35 : 0.9);
    }
}
