// Level 6's two films.
//   VisitingHours  he would like to see the sky
//   TheGarden      the door at the end; and, for a moment, who used to push whom

import * as THREE from './vendor/three.min.js';
import { canvasTexture, child, model, part, quad, soft, tube } from './models3d.js';
import { StageFilm, clamp, mix, smooth } from './cinema3d.js';

const DAY = new THREE.Color('#ffe8c0'), NIGHT = new THREE.Color('#a8d0e8'), RED = new THREE.Color('#ff4a5a'), GOLD = new THREE.Color('#ffc060');
const CHAIR = 11.5; // his size in films

// What is on the other side of the door
const garden = () => canvasTexture(1024, 512, c => {
    const g = c.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, '#5fb0f5'); g.addColorStop(0.65, '#c9ecff'); g.addColorStop(1, '#ffe9bc');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    const blob = (x, y, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    const sun = c.createRadialGradient(690, 120, 10, 690, 120, 190); sun.addColorStop(0, '#fffdf0'); sun.addColorStop(0.2, '#fff3c0'); sun.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = sun; c.fillRect(440, 0, 500, 330);
    for (const [x, y, s] of [[180, 92, 1], [430, 150, 0.7], [900, 70, 0.9]]) for (const [dx, dy, r] of [[0, 0, 46], [44, 8, 36], [-42, 10, 34], [14, -20, 34]]) blob(x + dx * s, y + dy * s, r * s * 1.3, r * s * 0.8, 'rgba(255,255,255,0.85)');
    for (let i = 0; i < 26; i++) blob(i * 42, 318 + Math.sin(i * 2.1) * 12, 44, 40 + i % 3 * 10, ['#4f9a5a', '#5fae62', '#3f8a50'][i % 3]);
    c.fillStyle = '#7cc45c'; c.fillRect(0, 330, 1024, 182); for (let i = 0; i < 9; i++) blob(i * 130, 338, 110, 13, '#8fd46a');
    c.fillStyle = '#ecd9ae'; c.beginPath(); c.moveTo(470, 512); c.bezierCurveTo(500, 430, 600, 420, 560, 336); c.lineTo(580, 336); c.bezierCurveTo(650, 430, 620, 440, 660, 512); c.fill();
    c.fillStyle = '#7a5434'; c.fillRect(246, 210, 24, 160); for (const [x, y, r] of [[258, 170, 78], [196, 206, 52], [318, 202, 56], [250, 112, 52]]) { blob(x, y, r, r * 0.9, '#f5a9c4'); blob(x - r * 0.25, y - r * 0.25, r * 0.55, r * 0.45, '#ffc8da'); } // in blossom
    for (let i = 0; i < 90; i++) blob((i * 97) % 1024, 372 + (i * 53) % 134, 4 + i % 3, 4 + i % 3, ['#ffffff', '#ffe066', '#ff8fb0', '#b48ae8'][i % 4]);
});

export class VisitingHours extends StageFilm {
    constructor(view) {
        super(view, {
            mood: 'ward', cuts: [0, 3.0, 5.7, 7.6, 9.5],
            captions: [
                { from: 0.5, to: 2.9, text: 'He hasn’t seen the sky in three weeks.', zh: '他已经三个星期，没见过天空了。' },
                { from: 3.4, to: 5.6, text: '“Get me out of here. Just for a minute.”', zh: '“带我出去。就一会儿。”' },
                { from: 5.9, to: 7.5, text: 'Visiting hours are over.', zh: '探视时间结束了。' },
                { from: 7.9, to: 9.5, text: 'Push.', zh: '推着他，跑。', title: true }
            ]
        });
    }

    shoot(shot, u, t, now) {
        const alarm = smooth(5.7, 6.2, t);
        Heart.update(this.dt, alarm * 0.6);
        this.view.tint.copy(DAY).lerp(RED, alarm * 0.8).lerp(GOLD, smooth(7.6, 8.8, t));
        this.far = -this.H / 2;
        [this.shotWindow, this.shotAsk, this.shotAlarm, this.shotRun][shot].call(this, u, now);
    }

    shotWindow(u) {
        const { view, far } = this, walk = smooth(0.4, 2.6, u);
        view.placeRider({ x: -10, z: far + 46, yaw: Math.PI - 0.2, size: CHAIR });
        this.pose({ x: mix(170, 62, walk), z: far + mix(120, 78, walk), yaw: -Math.PI / 2 - 0.4, run: walk < 1 ? 0.3 : 0, face: 'unsure' });
        this.lamp(DAY, -10, 120, far + 20, 120);
        this.camera([-96 + u * 10, 64, far + 232 - u * 12], [8, 58, far + 10], 0.7);
    }

    shotAsk(u) {
        const { view, far } = this, look = smooth(0.2, 0.8, u), plea = smooth(0.5, 0.9, u);
        view.placeRider({ x: -18, z: far + 46, yaw: mix(Math.PI - 0.2, 0.75, look), mood: u > 1.7 ? 'joy' : 'calm', size: CHAIR, lift: u > 1.7 && !REDUCED_MOTION ? Math.abs(Math.sin(u * 9)) * 2 : 0 });
        this.pose({ x: 36, z: far + 62, yaw: -0.95, nod: 0.12, reach: plea * 0.5, face: u < 1.6 ? 'unsure' : u < 2.1 ? 'startled' : 'resolved' });
        this.lamp(DAY, 10, 100, far + 130, 110);
        this.camera([22 - u * 4, 48, far + 196 - u * 8], [8, 38, far + 50], 0.9);
    }

    shotAlarm(u) {
        const { view, far } = this, flash = REDUCED_MOTION ? 0.7 : 0.6 + 0.4 * Math.sin(u * 14), turned = smooth(0.1, 0.5, u);
        view.placeRider({ x: 0, z: far + 104, yaw: 0.1, mood: 'joy', size: CHAIR });
        this.pose({ x: -4, z: far + 72, yaw: 0.1, push: true, turn: Math.sin(u * 6) * 0.5 * turned, face: u < 0.8 ? 'startled' : 'resolved' });
        this.toys.forEach((e, i) => { const rise = smooth(0.2 + e.c * 0.7, 0.6 + e.c * 0.7, u), side = i % 2 ? 1 : -1; if (rise) this.toy(e, i, side * (74 + e.a * 220), mix(-20, 17 + e.b * 44, rise), far + 96 - e.b * 60 + e.c * 20, -side * 0.6, 1.05); });
        for (const side of [-1, 1]) this.light(side * 150, 150, far + 10, 260, '#ff3a4a', 0.35 * flash);
        this.lamp(RED, 0, 120, far + 170, 130 * flash);
        this.camera([24 - u * 10, 46, far + 262 - u * 14], [0, 38, far + 90], 0.7);
    }

    shotRun(u, now) {
        const { view, far } = this, k = clamp(u / 1.2), rise = smooth(0.6, 1.8, u), z = mix(far + 72, 0, k), wild = REDUCED_MOTION ? 0 : Math.sin(u * 11) * 0.06 * (1 - k);
        const size = mix(CHAIR, 7.6, rise), gap = mix(32, 25, rise);
        this.pose({ x: 0, z, yaw: wild, run: k < 1 ? 1 : 0, lean: k < 1 ? 0.16 : 0, push: true, face: k < 0.3 ? '😱' : 'resolved' });
        view.placeRider({ x: Math.sin(wild) * gap, z: z + gap, yaw: wild, mood: 'joy', size, lift: REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 17)) * 2 * (1 - k) });
        this.chase(0, z - 10, rise);
        this.lamp(GOLD, 0, 100, z + 90, 130);
        this.handOver([40, 40, z + 190], [4, 34, z + 14], rise, now);
    }

    score() {
        for (let i = 0; i < 5; i++) this.note('sine', 0.4 + i * 1.05, 988, 988, 0.1, 0.07, { cutoff: 4000 });
        this.pad(0.2, [7, 19, 23, 26], 3, 0.08); [[1.0, 43], [2.0, 47]].forEach(([at, p]) => this.piano(at, p, 0.16, 2.2));
        this.pad(3.1, [0, 12, 19, 28], 2.6, 0.1); [[3.5, 48], [4.0, 47], [4.5, 43], [5.0, 50]].forEach(([at, p]) => this.piano(at, p, 0.2, 1.8));
        for (let i = 0; i < 6; i++) this.note('square', 5.75 + i * 0.28, i % 2 ? 660 : 880, i % 2 ? 660 : 880, 0.24, 0.09, { cutoff: 2600 });
        this.drive(7.6, [[7, 31, 35, 38], [4, 31, 35, 40], [0, 31, 36, 40]]);
    }
}

const LAST = {
    self: 'He used to push you like this.|他曾经，也这样推着你。',
    both: 'It pushed the chair. You held his hand.|它推着轮椅。你握着他的手。',
    ai:   'It logged every heartbeat. It never held his hand.|它记下了每一次心跳。没有握过他的手。'
};

export class TheGarden extends StageFilm {
    constructor(view, kind) {
        const [text, zh] = LAST[kind].split('|');
        super(view, { mood: 'discharge', warmEnd: kind !== 'ai', cuts: [0, 3.2, 6.6, 10], captions: [{ from: 0.6, to: 3.0, text: '“There. Look at that.”', zh: '“看。你看看。”' }, { from: kind === 'self' ? 3.8 : 6.9, to: kind === 'self' ? 6.5 : 9.9, text, zh }, ...(kind === 'self' ? [{ from: 7.2, to: 9.9, text: '“Faster,” you used to say.', zh: '那时候，你总是喊：“再快点。”' }] : [])] });
        this.kind = kind;
        this.outside = this.addProp(new THREE.Group());
        const glass = this.glass = new THREE.MeshBasicMaterial({ map: garden(), vertexColors: true, toneMapped: false }), picture = (w, h) => new THREE.Mesh(quad(w, h, '#ffffff', { upright: true }), glass);
        this.door = picture(236, 150); this.door.position.set(0, 82, 1);
        this.casing = new THREE.Mesh(model([part(soft(258, 12, 16, 3), '#f2f6f8', [0, 162, 0]), part(soft(258, 8, 16, 2), '#c9d4dc', [0, 4, 0]), ...[-124, 0, 124].map(x => part(soft(x ? 12 : 7, 160, 16, 3), '#f2f6f8', [x, 80, 0])), ...[-14, 14].map(x => part(tube(2, 2, 36, 8), '#8f9aa8', [x, 72, 10]))], 0.95), view.officeMaterial);
        // For the memory: a field to the horizon, and no hospital at all
        this.far2 = new THREE.Group();
        for (const n of [-2, -1, 0, 1]) { const sky = picture(1150, 560); sky.position.set(n * 1149 + 300, 178, -330); this.far2.add(sky); }
        const lawn = new THREE.Mesh(quad(4600, 1500, '#5fae46'), view.officeMaterial); lawn.position.set(0, 0.5, 300); this.far2.add(lawn);
        this.outside.add(this.door, this.casing, this.far2);
        if (kind !== 'self') this.addBot();
        else { // forty years ago, the same way round
            const wagon = model([part(soft(30, 13, 44, 4), '#d8482e', [0, 15, 0]), part(soft(25, 4, 38, 1.5), '#8a2418', [0, 21, 0]), ...[-1, 1].flatMap(x => [-14, 14].flatMap(z => [part(tube(7, 7, 4, 18), '#23283a', [x * 16, 7, z], [0, 0, Math.PI / 2]), part(tube(3, 3, 4.6, 12), '#f2ead8', [x * 16, 7, z], [0, 0, Math.PI / 2])])), part(tube(1.5, 1.5, 34, 8), '#c9ccd6', [0, 34, -26], [0.5, 0, 0]), part(tube(1.8, 1.8, 20, 8), '#23283a', [0, 48, -34], [0, 0, Math.PI / 2])]);
            this.then = this.addProp(new THREE.Group());
            this.wagon = new THREE.Mesh(wagon, view.officeMaterial);
            this.little = new THREE.Mesh(child('#5f6f8f'), view.skull.material); this.little.scale.setScalar(10.5);
            this.young = new THREE.Mesh(child('#b9624a'), view.skull.material); this.young.scale.setScalar(17);
            this.then.add(this.wagon, this.little, this.young);
            this.then.visible = false;
        }
    }

    shade(t) { return this.kind === 'ai' ? smooth(this.length - 0.8, this.length - 0.1, t) : 0; }

    shoot(shot, u, t) {
        const { view, kind } = this, far = this.far = -this.H / 2;
        Sky.hold = kind === 'ai' ? 'nightshift' : 'discharge';
        view.tint.copy(kind === 'ai' ? NIGHT : GOLD);
        Heart.update(this.dt, 0.05, kind === 'ai');
        this.staff = { party: kind !== 'ai' && shot > 0, empty: -1 };
        if (this.bot) this.bot.visible = false;
        if (this.then) this.then.visible = false;
        this.outside.position.set(0, 0, far - 22);
        this.door.visible = this.casing.visible = !(kind === 'self' && shot === 1);
        this.far2.visible = !this.door.visible;
        view.office.visible = view.atmosphere.visible = view.floor.visible = this.door.visible;
        this.glass.color.setScalar(kind === 'ai' ? 0.28 : 1.12);
        if (kind !== 'ai') view.put(view.glows, 0, 1.7, far + 70, 0, 0, 0, 330, 1, 260, this.color.copy(GOLD).multiplyScalar(0.5));
        if (kind === 'self' && shot === 1) return this.before(u);
        const sway = REDUCED_MOTION ? 0 : Math.sin(t * 1.6) * 0.03, roll = smooth(0, 2.2, t);
        if (kind === 'ai') return this.logged(shot, u, t);

        const cz = mix(far + 130, far + 70, roll);
        view.placeRider({ x: 10, z: cz, yaw: shot === 2 ? 0.55 : Math.PI + 0.5, mood: t > 1 ? 'joy' : 'calm', size: CHAIR, lift: shot === 2 && !REDUCED_MOTION ? Math.abs(Math.sin(u * 4)) * 1.2 : 0 });
        if (kind === 'both') { this.placeBot(shot === 2 ? -22 : 24, shot === 2 ? cz - 30 : cz + 38, shot === 2 ? 0.5 : Math.PI + 0.4, { size: 1.25 }); this.pose({ x: 52, z: cz + (shot === 2 ? 14 : 6), yaw: shot === 2 ? -0.7 : Math.PI + 0.3, reach: 0.55, nod: 0.06, roll: sway, face: 'moved' }); }
        else this.pose({ x: shot === 2 ? -30 : 24, z: shot === 2 ? cz + 6 : cz + 34, yaw: shot === 2 ? 0.85 : Math.PI + 0.45, push: shot < 2, hug: shot === 2, nod: 0.08, roll: sway, face: 'moved' });
        this.lamp(GOLD, 0, 130, far + 30, 200);
        for (let i = 0; i < 12 && !REDUCED_MOTION; i++) { const p = (t * 0.1 + i * 0.137) % 1; this.light(Math.sin(i * 9.7) * 150, 24 + p * 130, far + 80 + Math.cos(i * 5.3) * 50, 4 + i % 3 * 2, '#ffd890', Math.sin(p * Math.PI) * 0.8); }
        if (shot === 2) this.camera([10 - u * 3, 48, cz + 148 - u * 7], [4, 37, cz], 0.9);
        else this.camera([mix(-120, -84, t / 6.6), 58, far + 226 - t * 6], [16, 52, far + 40], 0.75);
    }

    // The same corridor, a long time ago
    before(u) {
        const { far, view } = this, run = u * 46, z = far + 60 + run, bump = REDUCED_MOTION ? 0 : Math.abs(Math.sin(u * 12)) * 2.4;
        view.player.visible = false;
        // A field, and nobody in a hurry to be anywhere
        for (let i = 0; i < 70; i++) view.put(view.confetti, ((i * 97) % 41 - 20) * 17, 3 + i % 3 * 1.5, far - 60 + ((i * 53) % 29) * 11, 0, i, 0, 4, 4, 4, this.color.set(['#ffffff', '#ffe066', '#ff8fb0', '#b48ae8'][i % 4]));
        this.then.visible = true;
        this.then.position.set(-20, 0, z);
        this.then.rotation.y = 0.12;
        this.wagon.position.y = bump * 0.4;
        this.little.position.set(0, 42 + bump, 2); this.little.rotation.set(-0.08, 0, Math.sin(u * 7) * 0.1);
        this.young.position.set(0, 36 + bump * 0.8, -50); this.young.rotation.set(0.14, 0, Math.sin(u * 9) * 0.05);
        this.shadow(-20, z, 60); this.shadow(-20, z - 50, 46);
        this.lamp(GOLD, 20, 110, z + 110, 210);
        this.camera([134 - u * 12, 50, z + 124 - u * 6], [-16, 40, z - 20], 0.9);
    }

    logged(shot, u, t) {
        const { view, far } = this, z = far + 84;
        view.placeRider({ x: 4, z, yaw: shot === 2 ? 0.3 : Math.PI + 0.5, size: CHAIR });
        this.placeBot(shot === 2 ? -42 : 22, shot === 2 ? z - 4 : z + 40, shot === 2 ? 0.8 : Math.PI + 0.4, { size: 1.35, rec: true });
        this.pose({ x: 190, z: far + 60, yaw: -0.4, nod: 0.32, phone: true, face: 'tired' });
        this.light(180, 36, far + 86, 40, '#9fc4ff', 0.6);
        // His heart, drawn very accurately
        for (let i = 0; i < 110; i++) { const p = i / 109, beat = ((p * 3 - t * 0.9) % 1 + 1) % 1; view.put(view.confetti, -70 + p * 200, 88 + Heart.wave(beat) * 17, far + 22, 0, 0, 0, 2.6, 2.2, 1, this.color.set('#5affb0').multiplyScalar(0.5 + 1.3 * smooth(0.8, 1, 1 - ((p - t * 0.3) % 1 + 1) % 1))); }
        this.lamp(NIGHT, 20, 110, far + 150, 90);
        if (shot === 2) this.camera([18 + u * 2, 46, z + 168 + u * 5], [24, 42, z - 10], 0.8);
        else this.camera([mix(-110, -70, t / 6.6), 60, far + 240 - t * 5], [30, 54, far + 40], 0.75);
    }

    score() {
        const { kind } = this;
        if (kind === 'ai') { for (let i = 0; i < 11; i++) this.note('sine', 0.4 + i * 0.88, 988, 988, 0.09, 0.1, { cutoff: 4000 }); this.note('sine', 0.2, this.hz(4), this.hz(4), 9, 0.14, { attack: 1.5 }); [[6.8, 40], [7.8, 43], [8.8, 40]].forEach(([at, p]) => this.piano(at, p, 0.12, 2.4)); return; }
        [[0.2, [7, 19, 26, 31]], [3.2, [0, 12, 24, 31]], [5.0, [4, 16, 23, 31]], [6.7, [5, 17, 24, 33]], [8.4, [0, 12, 19, 28, 36]]].forEach(([at, chord]) => this.pad(at, chord, 3, 0.12));
        [[0.8, 43], [1.5, 47], [2.2, 50], [3.3, 52], [3.7, 55], [4.1, 60], [4.6, 59], [5.2, 55], [5.8, 52], [6.8, 53], [7.4, 52], [8.0, 48], [8.6, 52], [9.2, 55]].forEach(([at, p]) => this.piano(at, p, 0.22, 2));
    }
}
