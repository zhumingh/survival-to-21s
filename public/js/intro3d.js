// The ten-second film between Play and the first run: why the player runs, and where to.
// Staged with the game's own office, models and light. Presentation only: it ends before startGame().
//
// Everything on screen is a function of the film's clock, so a slow device drops frames but never falls behind the music.

import * as THREE from './vendor/three.min.js';
import * as M from './models3d.js';

const LENGTH = 10;
const R = 18; // the player's head radius in the film (12 in the game)
const CUTS = [0, 2.5, 4, 5.9, 7.5, 8.5, LENGTH]; // where each shot starts
const CAPTIONS = [
    { from: 0.35, to: 2.4, text: 'Every lit window is someone who isn’t home yet.', zh: '每一扇亮着的窗，都有一个还没回家的人。' },
    { from: 2.75, to: 4.5, text: '“I left the light on for you.”', zh: '“我给你留了灯。”' },
    { from: 4.85, to: 5.85, text: 'But work never lets go.', zh: '可工作，从不肯放手。' },
    { from: 6.05, to: 7.45, text: 'This isn’t running away.', zh: '这不是逃跑。' },
    { from: 7.55, to: 8.5, text: 'It’s running home.', zh: '是回家。' },
    { from: 8.9, to: LENGTH, text: 'Home is 21 seconds away.', zh: '家，就在 21 秒之外。', title: true }
];

const WARM = new THREE.Color('#ffb04a'), RED = new THREE.Color('#ff2b3d'), DUSK = new THREE.Color('#8f86d8');
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (from, to, t) => { const k = clamp((t - from) / (to - from)); return k * k * (3 - 2 * k); };
const $ = id => document.getElementById(id);

// What is on the phone: a child's drawing of the two of them, and one message
const phoneScreen = () => M.canvasTexture(512, 960, c => {
    const rect = (x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    const text = (value, x, y, size, color, weight = 500) => { c.font = `${weight} ${size}px Fredoka, Arial, sans-serif`; c.fillStyle = color; c.fillText(value, x, y); };
    const crayon = (color, width, ...points) => { // three wobbly passes, like a wax crayon
        c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = 0.6;
        for (let pass = 0; pass < 3; pass++) {
            c.lineWidth = width * (0.6 + pass * 0.2);
            c.beginPath();
            points.forEach(([x, y], i) => c.lineTo(x + Math.sin(i * 5 + pass * 2) * 2.5, y + Math.cos(i * 7 + pass * 3) * 2.5));
            c.stroke();
        }
        c.globalAlpha = 1;
    };
    const circle = (x, y, r) => Array.from({ length: 19 }, (_, i) => [x + Math.cos(i / 18 * 6.4) * r, y + Math.sin(i / 18 * 6.4) * r]);

    rect(0, 0, 512, 960, 0, '#1b1524');
    c.textAlign = 'center';
    text('8:47 PM', 256, 70, 34, '#cbbfd6');
    text('Home', 256, 130, 46, '#ffffff', 600);
    rect(36, 170, 440, 440, 34, '#fffaf0');
    // The house, with its window lit
    crayon('#d9534a', 11, [250, 330], [345, 240], [440, 330]);
    crayon('#8a5a3a', 10, [270, 330], [270, 480], [420, 480], [420, 330], [270, 330]);
    c.fillStyle = '#ffd23f'; c.fillRect(316, 360, 58, 54);
    crayon('#f2a51f', 8, [316, 360], [374, 360], [374, 414], [316, 414], [316, 360]);
    for (let i = 0; i < 5; i++) crayon('#ffc93c', 6, [345 + Math.cos(i * 0.7 + 0.2) * 48, 388 + Math.sin(i * 0.7 + 0.2) * 48], [345 + Math.cos(i * 0.7 + 0.2) * 68, 388 + Math.sin(i * 0.7 + 0.2) * 68]);
    // The two of them, holding hands
    for (const [x, y, r] of [[120, 350, 46], [212, 430, 31]]) {
        c.fillStyle = '#ffdc1f'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        crayon('#e0a800', 7, ...circle(x, y, r));
        for (const side of [-1, 1]) crayon('#4a2c14', 7, [x + side * r * 0.35, y - r * 0.2], [x + side * r * 0.35, y - r * 0.08]);
        crayon('#4a2c14', 6, [x - r * 0.4, y + r * 0.25], [x, y + r * 0.5], [x + r * 0.4, y + r * 0.25]);
        for (const a of [-0.3, 0, 0.3]) crayon('#5b3413', 6, [x + a * r, y - r], [x + a * r * 2, y - r * 1.35]);
        crayon('#2d6fd0', 10, [x, y + r], [x, 510]);
        for (const side of [-1, 1]) crayon('#2d6fd0', 9, [x, 510], [x + side * 14, 548]);
    }
    crayon('#2d6fd0', 8, [120, 430], [168, 486], [212, 478]);
    crayon('#5fb85a', 14, [60, 560], [180, 554], [300, 562], [450, 555]);
    crayon('#ff6b8a', 8, [172, 285], [156, 262], [166, 250], [174, 264], [184, 250], [194, 264], [172, 285]);
    // The message
    rect(36, 640, 440, 150, 34, '#3a2f4a');
    c.textAlign = 'left';
    text('I left the light', 66, 702, 42, '#ffffff');
    text('on for you', 66, 756, 42, '#ffffff');
    text('♥', 272, 756, 42, '#ff6b8a');
    rect(186, 915, 140, 10, 5, '#6a5f78');
});

export class Intro {
    constructor(view) {
        this.view = view;
        this.phone = new THREE.Group();
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 28.9), new THREE.MeshBasicMaterial({ map: phoneScreen(), toneMapped: false }));
        screen.position.z = 1.15;
        this.phone.add(new THREE.Mesh(M.model([M.part(M.soft(17, 31, 2, 0.9), '#15131c')]), view.officeMaterial), screen);
        this.phone.visible = false;
        view.scene.add(this.phone);
        const kinds = ['📧', '💬', '🔔', '📞', '📧', '📅', '💬', '⏰'];
        const random = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77); // the same take every time
        this.swarm = Array.from({ length: 64 }, (_, i) => ({ emoji: kinds[i % kinds.length], a: random(), b: random(), c: random(), size: 24 + random() * 16 }));
        this.papers = Array.from({ length: 46 }, () => ({ a: random(), b: random(), c: random() }));
        this.eye = new THREE.Vector3();
        this.target = new THREE.Vector3();
        this.color = new THREE.Color();
    }

    // Resolves when the film has ended or was skipped
    play() {
        const { view } = this, panel = $('intro');
        Sky.resting = 'evening';
        Sky.now = null; // a cut, not a fade
        Heart.reset();
        FX.reset();
        view.glory = view.attention = 0;
        gameArea.classList.add('cinema');
        panel.className = 'on';
        this.caption = null;
        this.startScore();

        return new Promise(resolve => {
            const started = performance.now();
            const finish = skipped => {
                if (this.done) return;
                this.done = true;
                document.removeEventListener('keydown', onKey, true);
                $('introSkip').removeEventListener('click', skip);
                this.endScore(skipped);
                // The game's camera takes over from the film's last position
                Object.assign(view, { cine: 1, zoom: 0, playerRadius: R, onStage: false });
                view.scene.remove(this.phone);
                this.phone.children.forEach(part => part.geometry.dispose());
                this.phone.children[1].material.map.dispose();
                this.phone.children[1].material.dispose();
                view.skull.rotation.set(0, 0, 0);
                view.face.rotation.set(0, 0, 0);
                Sky.resting = 'dusk';
                gameArea.classList.remove('cinema');
                $('introShade').style.opacity = 0;
                $('introCaption').textContent = '';
                panel.className = skipped || REDUCED_MOTION ? '' : 'arrive'; // opens into warm light
                resolve();
            };
            const skip = () => finish(true);
            const onKey = e => {
                if (e.key !== ' ' && e.key !== 'Escape') return;
                e.preventDefault();
                e.stopImmediatePropagation(); // this press belongs to the film, not to the dash
                if (!e.repeat) skip();
            };
            document.addEventListener('keydown', onKey, true);
            $('introSkip').addEventListener('click', skip);

            const tick = () => {
                if (this.done) return;
                const t = (performance.now() - started) / 1000;
                if (t >= LENGTH || window.View3D !== view) return finish(false);
                try { this.frame(t); }
                catch (err) { console.warn('Intro stopped:', err); return finish(true); } // never stand between the player and the game
                requestAnimationFrame(tick);
            };
            tick();
        });
    }

    frame(t) {
        const { view } = this, now = performance.now();
        const dt = Math.min(now - view.lastTime, 50);
        view.adaptQuality(now - view.lastTime);
        view.lastTime = now;
        this.showCaption(t);

        const shot = CUTS.findLastIndex(from => t >= from);
        if (REDUCED_MOTION) t = (CUTS[shot] + CUTS[shot + 1]) / 2 + 0.2; // a still from each shot
        this.t = t;
        this.W = view.W;
        this.H = view.H;
        const seats = view.office.userData.seats;
        this.seatIndex = seats.reduce((best, s, i) => s.turn === 0 && (best < 0 || Math.abs(s.x) < Math.abs(seats[best].x)) ? i : best, -1);
        this.seat = seats[this.seatIndex];

        const alarm = smooth(4.85, 5.3, t) * (1 - smooth(8.5, 8.9, t)), home = smooth(8.4, 9, t);
        this.alarm = alarm;
        Heart.update(dt, alarm * 0.85);
        Sky.resting = t < CUTS[5] ? 'evening' : 'dusk'; // the sky warms as the run begins
        Sky.update(dt);
        view.tint.copy(DUSK).lerp(RED, alarm).lerp(WARM, home);
        view.rimLight(0.7);
        view.lamp.intensity = 0;
        view.clear();
        view.attention = smooth(5.9, 6.6, t);
        view.onStage = true; // in the film the desk may stand in front of the player
        view.boss.visible = false;
        this.phone.visible = false;
        view.skull.visible = view.face.visible = true;
        $('introShade').style.opacity = 1 - smooth(0, 0.7, t);

        [this.shotWindow, this.shotPhone, this.shotFace, this.shotChase, this.shotColleagues, this.shotLeap][shot].call(this, t - CUTS[shot], now);

        view.light(now);
        if (alarm > 0) this.alarmScreens(alarm, t);
        view.drawFloor(now, Heart.stress());
        view.drawStaff(now, t > 7.2, t < CUTS[3] ? this.seatIndex : -1);
        view.drawAir(now, dt);
        this.drawHome(t);
        view.present(dt, Heart.stress());
    }

    // ===== SHOTS (u = seconds into the shot) =====

    // The city, then back over one more desk with the lights still on
    shotWindow(u) {
        const { x, z } = this.seat, k = smooth(0.2, 2.6, u);
        this.camera([mix(x - 10, x + 34, k), mix(158, 90, k), mix(z - 20, z + 190, k)], [mix(x - 30, x, k), mix(140, 80, k), mix(z - 130, z - 70, k)], k);
        this.pose({ x, z: z - 2, sit: true, yaw: Math.PI, typing: true, nod: 0.12 + 0.12 * smooth(1.2, 1.9, u) - 0.1 * smooth(2.1, 2.3, u), face: 'tired' });
        this.deskLamp(0.8);
    }

    shotPhone(u) {
        const { view, seat: { x, z } } = this, buzz = u < 0.5 && !REDUCED_MOTION ? Math.sin(u * 190) * 0.5 * (1 - u * 2) : 0;
        this.pose({ x, z: z - 2, sit: true, yaw: Math.PI, phone: true, face: 'tired' });
        view.skull.visible = view.face.visible = false; // the camera is where the eyes are
        this.placePhone(x + buzz, 60 + smooth(0, 0.5, u) * 2, z - 32, -0.5, 0, 1);
        view.hands.forEach(hand => hand.position.set(hand.userData.side * 0.56, -0.45, 1.5));
        const near = u * 3;
        this.camera([x + 4 - u, 85 - near * 0.5, z + 28 - near], [x, 59, z - 35], 0.3);
        this.deskLamp(0.8);
    }

    // One smile. Then the office notices.
    shotFace(u) {
        const { view, seat: { x, z } } = this, startled = smooth(0.95, 1.1, u), resolved = smooth(1.42, 1.55, u);
        this.pose({
            x, z: z - 2, sit: true, yaw: Math.PI, phone: true, lift: 3 * resolved,
            nod: 0.2 * (1 - startled) - 0.06 * resolved, turn: -0.28 + 0.3 * startled * (1 - resolved),
            face: u < 0.95 ? 'moved' : u < 1.42 ? 'startled' : 'resolved'
        });
        this.placePhone(x, 47, z - 25, -0.75, 0, 0.62);
        const near = u * 4;
        this.camera([x + 58 - near * 0.4, 74 - near * 0.3, z - 63 + near], [x - 3, 52, z], 0.2);
        // The phone warms the face; the alarm arrives from behind
        view.lamp.color.copy(WARM).lerp(RED, startled * 0.55);
        view.lamp.position.set(x + 4, 58, z - 46);
        view.lamp.intensity = 26;
        this.swarm.slice(0, 42).forEach((e, i) => {
            const rise = smooth(0.85 + e.c * 0.5, 1.35 + e.c * 0.5, u);
            if (!rise) return;
            const depth = 46 + e.b * 250, side = (e.a - 0.5) * (130 + depth * 1.3);
            this.enemy(e, i, x + side - depth * 0.55, mix(-30, 34 + (i % 4) * 17 + depth * 0.06, rise), z + depth, Math.PI, 1.05);
        });
    }

    // Down the aisle, straight at us, with everything behind
    shotChase(u) {
        const { view } = this, z = -this.H / 2 + 24 + 330 * u, x = Math.sin(u * 4.2) * 26;
        const lunge = Math.max(0, Math.sin(u * 4.2 - 0.6)) * 10;
        this.pose({ x, z, yaw: Math.cos(u * 4.2) * 0.3, run: 1, lean: 0.24, roll: -Math.cos(u * 4.2) * 0.12, face: u < 0.75 ? '😱' : 'resolved', up: u < 0.6 });
        this.swarm.forEach((e, i) => {
            const behind = 46 + e.b * 270 - lunge, side = (e.a - 0.5) * (90 + behind * 0.9);
            this.enemy(e, i, x * 0.5 + side, 16 + e.c * (24 + behind * 0.28), z - behind, 0, 1.15);
        });
        this.scatter(u, 0, z - 40, 210);
        view.lamp.color.copy(RED);
        view.lamp.position.set(x, 80, z - 50);
        view.lamp.intensity = 120;
        const shake = REDUCED_MOTION ? 0 : 1.1;
        this.camera([x * 0.3 + 34 - u * 40 + Math.sin(u * 47) * shake, 30 + u * 9 + Math.sin(u * 61) * shake, z + 150 - u * 14], [x * 0.75, 41, z], 0.6);
    }

    // Past the colleagues, who get up and cheer
    shotColleagues(u) {
        const { view } = this, z = -this.H / 2 + 52, x = -205 + 385 * u;
        const jump = Math.sin(clamp((u - 0.3) / 0.42) * Math.PI) * 34;
        this.pose({ x, z, yaw: Math.PI / 2 - 0.25, run: jump > 1 ? 0.35 : 1, lean: 0.2, lift: jump, turn: -0.55, face: 'resolved' });
        this.enemy(this.swarm[5], 5, -205 + 385 * 0.51, 17, z + 2, 0.5, 1.15); // a meeting, jumped over
        this.swarm.forEach((e, i) => {
            if (i === 5) return;
            const behind = 52 + e.b * 260;
            this.enemy(e, i, x - behind, 15 + e.c * (20 + behind * 0.3), z + (e.a - 0.5) * 78, Math.PI / 2 - 0.5, 1.1);
        });
        this.scatter(u, x - 60, z + 20, 150);
        view.lamp.color.copy(WARM);
        view.lamp.position.set(x + 30, 90, z + 60);
        view.lamp.intensity = 150;
        this.camera([x + 22 + u * 22, 44 + u * 8, z + 178], [x + 8 + u * 10, 54, z], 0.8);
    }

    // Slow motion, toward the one light that matters; then up, until the whole office is the arena
    shotLeap(u, now) {
        const { view } = this, k = clamp(u / 1.15), rise = smooth(0.55, 1.5, u);
        const z = mix(62, 0, k), lift = Math.sin(k * Math.PI) * 56;
        this.pose({ x: 0, z, yaw: Math.PI, leap: k < 1, lift, lean: 0.22 * (1 - k), face: '🙂' });
        this.swarm.slice(0, 26).forEach((e, i) => {
            const side = i % 2 ? 1 : -1;
            this.enemy(e, i, side * (66 + e.a * 170), 14 + e.c * 46, z + 46 - e.b * 150 - u * 10, Math.PI + side * 0.5, 1 - rise * 0.6, 0.25);
        });
        this.scatter(u * 0.25 + 0.4, 0, z - 20, 190);
        view.lamp.color.copy(WARM);
        view.lamp.position.set(0, 110, z - 80);
        view.lamp.intensity = 190;

        // Where the game's camera will start (see moveCamera)
        const { target, distance } = view.home, far = distance * 0.8, sway = REDUCED_MOTION ? 0 : Math.sin(now / 6500) * 110;
        const from = [-26 + u * 10, 22 + u * 5, z + 148 - u * 14], to = [sway, 105 + Math.cos(1.3) * far, target.z + Math.sin(1.3) * far];
        this.camera(from.map((v, i) => mix(v, to[i], rise)), [mix(0, sway, rise), mix(58 + lift * 0.62, 105, rise), mix(z - 60, target.z, rise)], 1, 1, 1 - rise);
    }

    // ===== STAGE HANDS =====

    // `fit`: how much of the picture must survive on a narrow screen, as a step back from the target
    camera(eye, target, fit = 1, zoom = 1, portrait = 1) {
        const { view } = this, back = 1 + (clamp(1.25 / view.camera.aspect, 1, 1.9) - 1) * fit * zoom * portrait;
        this.target.set(...target);
        this.eye.set(...eye).sub(this.target).multiplyScalar(back).add(this.target);
        view.camera.position.copy(this.eye);
        view.camera.lookAt(this.target);
        view.camera.updateMatrixWorld();
        view.lean = 0;
    }

    pose({ x, z, yaw, face, lift = 0, lean = 0, roll = 0, nod = 0, turn = 0, run = 0, sit, typing, phone, up, leap }) {
        const { view, t } = this, stride = REDUCED_MOTION ? 0.9 : t * 21;
        const hop = run ? Math.abs(Math.sin(stride)) * 6 * run : 0;
        view.me = { x: x + this.W / 2, y: z + this.H / 2 };
        view.setFace(face);
        view.player.position.set(x, (sit ? 60 : R * 2.2) + lift + hop, z);
        view.player.rotation.set(lean, yaw, roll);
        view.player.scale.setScalar(R);
        view.stretch.rotation.y = 0;
        view.stretch.scale.set(1, 1, 1);
        view.head.rotation.set(0, 0, 0);
        for (const part of [view.skull, view.face]) part.rotation.set(nod, turn, 0, 'YXZ');
        for (const shoe of view.shoes) {
            const { side } = shoe.userData, swing = Math.sin(stride + (side > 0 ? Math.PI : 0)) * run;
            if (sit) shoe.position.set(side * 0.4, -2.1, 0.75);
            else if (leap) shoe.position.set(side * 0.36, side > 0 ? -1.75 : -1.95, side > 0 ? 0.75 : -0.95);
            else shoe.position.set(side * 0.36, -2.03 + Math.max(0, swing) * 0.5, swing * 0.85);
            shoe.rotation.set(leap ? -side * 0.7 : -swing * 0.6, 0, 0);
        }
        for (const hand of view.hands) {
            const { side } = hand.userData, swing = Math.sin(stride + (side > 0 ? 0 : Math.PI)) * run;
            if (phone) { hand.position.set(side * 0.34, -0.95, 1.12); hand.rotation.set(-1.9, 0, side * 0.4); }
            else if (typing) { hand.position.set(side * 0.42, -1.08 + (REDUCED_MOTION ? 0 : Math.max(0, Math.sin(t * 17 + side)) * 0.07), 1.05); hand.rotation.set(-1.7, 0, 0); }
            else if (leap) { hand.position.set(side * 1.05, side > 0 ? -0.3 : -1.1, side > 0 ? 0.75 : -0.35); hand.rotation.set(side > 0 ? -2.4 : -0.6, 0, side * 0.5); }
            else if (up) { hand.position.set(side * 1.16, -0.45 + Math.sin(t * 20 + side) * 0.12, 0.1); hand.rotation.set(Math.PI, 0, -side * 0.5); }
            else { hand.position.set(side * 0.86, -1.25 + Math.abs(swing) * 0.25, swing * 0.75); hand.rotation.set(-swing * 1.1 - 0.3, 0, side * 0.35); }
        }
        if (!sit) view.shadow(x, z, R * 3, lift + hop);
    }

    placePhone(x, y, z, pitch, yaw, size) {
        this.phone.visible = true;
        this.phone.position.set(x, y, z);
        this.phone.rotation.set(pitch, yaw, 0);
        this.phone.scale.setScalar(size);
    }

    enemy(e, i, x, y, z, yaw, scale, speed = 1) {
        const t = this.t * speed, s = e.size * scale, wild = e.emoji === '⏰' || e.emoji === '🔔' ? 0.35 : 0.16;
        const bob = REDUCED_MOTION ? 0 : Math.sin(t * 9 + i * 1.9);
        this.view.put(this.view.kinds[e.emoji], x, Math.max(y, y < 0 ? y : s * 0.55) + bob * 4, z, 0, yaw + bob * 0.12, Math.sin(t * 13 + i) * wild * (REDUCED_MOTION ? 0 : 1), s);
        this.view.shadow(x, z, s * 1.1, Math.max(0, y - s * 0.5));
    }

    // Paperwork, thrown into the air by all this
    scatter(u, x, z, spread) {
        this.papers.forEach((p, i) => {
            const t = u * 1.4 + p.c;
            this.view.put(this.view.confetti, x + (p.a - 0.5) * spread * 2, 12 + Math.abs(Math.sin(t * 2.1 + i)) * 118 * (0.4 + p.b * 0.6), z - p.b * spread,
                t * 5 + i, t * 3.4 + i, t * 2, 8, 0.25, 11, this.color.set(i % 5 ? '#aeb4cc' : '#c9a06a'));
        });
    }

    deskLamp(strength) {
        const { view, seat } = this;
        view.lamp.color.copy(WARM);
        view.lamp.position.set(seat.x - 34, 66, seat.z - 44);
        view.lamp.intensity = 40 * strength;
    }

    // Every screen in the office: you have new messages
    alarmScreens(k, t) {
        const { screens, glows } = this.view.office.userData;
        const blink = REDUCED_MOTION ? 1 : 0.8 + 0.2 * Math.sin(t * 12);
        const { r, g, b } = screens.color;
        screens.color.setRGB(mix(r, r * 1.5, k) * blink, mix(g, g * 0.16, k) * blink, mix(b, b * 0.2, k) * blink);
        glows.color.setRGB(1, 1, 1).lerp(RED, k * 0.8);
    }

    // Far across the city, one window comes on
    drawHome(t) {
        const { view } = this, on = smooth(1.45, 1.7, t);
        if (!on) return;
        const anchor = t < CUTS[3] ? this.seat.x - 62 : 0, strength = on * (t >= CUTS[5] ? 1.8 : 1);
        const y = t >= CUTS[5] ? 118 : 108, z = -this.H / 2 - 172, size = t >= CUTS[5] ? 1.5 : 1;
        // Distant things drift with the camera; see uEye in atmosphere3d.js
        const x = anchor - (t < CUTS[3] ? (view.camera.position.x - this.seat.x) * 0.25 : view.camera.position.x * 0.25);
        const flare = 1 + 0.8 * (smooth(1.45, 1.6, t) - smooth(1.6, 2.1, t));
        view.put(view.confetti, x, y, z, 0, 0, 0, 5.5 * size, 7.5 * size, 1, this.color.copy(WARM).multiplyScalar(2.6 * strength));
        view.billboard(view.glows, x, y, z + 3, 64 * size * flare, this.color.copy(WARM).multiplyScalar(0.55 * strength));
        view.billboard(view.glows, x, y, z + 4, 190 * size * flare, this.color.copy(WARM).multiplyScalar(0.16 * strength));
    }

    showCaption(t) {
        const caption = CAPTIONS.find(c => t >= c.from && t < c.to) || null;
        if (caption === this.caption) return;
        this.caption = caption;
        const box = $('introCaption');
        box.textContent = '';
        if (!caption) return;
        box.className = caption.title ? 'title' : '';
        const line = Object.assign(document.createElement('div'), { className: 'line', textContent: caption.text });
        const zh = Object.assign(document.createElement('div'), { className: 'zh', lang: 'zh', textContent: caption.zh });
        box.append(line, zh);
    }

    // ===== SCORE: a lullaby, an alarm, a run, and the same lullaby answered =====
    startScore() {
        ensureCtx();
        const bus = this.bus = audioCtx.createGain(), start = audioCtx.currentTime + 0.05;
        bus.connect(masterGain);
        const note = (type, at, from, to, length, volume, { attack = 0.008, cutoff = 2400 } = {}) => {
            const osc = audioCtx.createOscillator(), filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain(), t = start + at;
            osc.type = type;
            osc.frequency.setValueAtTime(from, t);
            if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length);
            filter.type = 'lowpass';
            filter.frequency.value = cutoff;
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(volume, t + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
            osc.connect(filter); filter.connect(gain); gain.connect(bus);
            osc.start(t);
            osc.stop(t + length + 0.02);
        };
        const C2 = 65.41, hz = semitones => C2 * 2 ** (semitones / 12); // semitones above C2
        const piano = (at, pitch, volume = 0.3, length = 2) => {
            note('triangle', at, hz(pitch), hz(pitch), length, volume);
            note('sine', at, hz(pitch + 12), hz(pitch + 12), length * 0.5, volume * 0.35);
        };

        // The window: A minor, unhurried. One high note when the far light comes on
        piano(0.3, 9, 0.3, 2.6); piano(0.3, 28); piano(0.85, 31); piano(1.5, 40, 0.26); piano(2.05, 36, 0.24);
        // The phone buzzes; the same tune in F major, warmer
        for (const at of [2.5, 2.74]) note('square', at, 148, 146, 0.17, 0.22, { cutoff: 420 });
        piano(2.95, 5, 0.3, 2); piano(2.95, 33); piano(3.35, 36); piano(3.75, 40);
        piano(4.15, 12, 0.3, 1.2); piano(4.15, 43, 0.3, 1.2); piano(4.5, 40, 0.26, 0.9);
        // Notifications, faster and faster, over a rising growl; then one breath of silence
        for (const at of [4.85, 5.08, 5.25, 5.38, 5.48, 5.56, 5.63, 5.69]) note('square', at, 1250 + at * 60, 1200 + at * 60, 0.06, 0.12, { cutoff: 5000 });
        note('sawtooth', 4.85, 49, 98, 0.95, 0.5, { attack: 0.8, cutoff: 500 });
        note('sawtooth', 4.85, 51.9, 104, 0.95, 0.4, { attack: 0.8, cutoff: 500 });
        // The run: Am, F, C, G
        [[9, 33, 36, 40], [5, 29, 33, 36], [12, 31, 36, 40], [7, 31, 35, 38]].forEach(([bass, ...chord], bar) => {
            const at = CUTS[3] + bar * 0.65;
            for (let i = 0; i < 6; i++) {
                const beat = at + i * 0.65 / 6;
                note('triangle', beat, hz(chord[i % 3] + (i > 2 ? 12 : 0)), hz(chord[i % 3] + (i > 2 ? 12 : 0)), 0.3, 0.26);
                if (i % 3 === 0) { note('sine', beat, 130, 42, 0.2, 0.75); note('sawtooth', beat, hz(bass), hz(bass), 0.3, 0.32, { cutoff: 480 }); }
            }
            for (const pitch of chord) note('sawtooth', at, hz(pitch), hz(pitch), 0.7, 0.05, { attack: 0.06, cutoff: 1500 });
        });
        // The leap: C major, wide open, and the lullaby comes home
        for (const pitch of [0, 12, 19, 28, 31]) note('triangle', CUTS[5], hz(pitch), hz(pitch), 3, 0.24, { attack: 0.03 });
        note('sine', CUTS[5], 120, 36, 0.5, 0.8);
        piano(8.75, 40, 0.28); piano(9.1, 43, 0.28); piano(9.5, 48, 0.3, 2.4);
    }

    endScore(skipped) {
        const { bus } = this;
        bus.gain.setTargetAtTime(0, audioCtx.currentTime, skipped ? 0.04 : 0.6);
        setTimeout(() => bus.disconnect(), skipped ? 400 : 4000);
    }
}
