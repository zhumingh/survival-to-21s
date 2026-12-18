// What the short films share: the clock, captions, camera, the actor, and a small synthesizer.
// A film subclasses Cinema and implements shoot(shot, u, t, now). Presentation only; the game is paused or not yet started.
//
// StageFilm adds what the films of levels 2–5 share: angry extras, a lamp, the assistant, the hand-over to the game camera.
//
// Everything on screen is a function of the film's clock, so a slow device drops frames but never falls behind the music.

import { helperBot } from './nursery3d.js';

export const R = 18; // the player's head radius in films (12 in the game)
export const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (from, to, t) => { const k = clamp((t - from) / (to - from)); return k * k * (3 - 2 * k); };
const $ = id => document.getElementById(id);

export class Cinema {
    // cuts: where each shot starts, ending with the length in seconds; captions: { from, to, text, zh, title }
    constructor(view, { cuts, captions, mood = 'evening', warmEnd = true }) {
        Object.assign(this, { view, cuts, captions, mood, warmEnd, length: cuts.at(-1) });
        this.ground = 0;      // height of the floor the actor stands on
        this.props = [];      // removed from the scene when the film ends
        this.staff = { party: false, empty: -1 };
        this.eye = new view.position.constructor();
        this.target = new view.position.constructor();
    }

    addProp(object) {
        this.props.push(object);
        this.view.scene.add(object);
        return object;
    }

    // Resolves when the film has ended or was skipped
    play() {
        const { view } = this, panel = $('intro');
        Sky.hold = this.mood;
        Sky.now = null; // a cut, not a fade
        view.shakeLeft = 0;
        gameArea.classList.add('cinema');
        panel.className = 'on';
        this.caption = null;
        this.openScore();
        this.score();

        return new Promise(resolve => {
            const started = performance.now();
            const finish = skipped => {
                if (this.done) return;
                this.done = true;
                if (this.keepStill) try { this.still = this.snapshot(); } catch { /* a picture is a nicety */ }
                document.removeEventListener('keydown', onKey, true);
                $('introSkip').removeEventListener('click', skip);
                this.closeScore(skipped);
                // The game's camera takes over from behind the menus
                Object.assign(view, { cine: 1, zoom: 0, playerRadius: R, onStage: false });
                for (const prop of this.props) {
                    view.scene.remove(prop);
                    prop.traverse(({ geometry, material }) => {
                        geometry?.dispose();
                        if (!material || material === view.officeMaterial || material === view.skull.material) return; // shared with the game
                        material.map?.dispose();
                        material.dispose();
                    });
                }
                for (const part of [view.skull, view.face]) { part.rotation.set(0, 0, 0); part.visible = true; }
                view.player.visible = true;
                view.dressPlayer(null);
                view.torch.visible = view.kid.visible = view.pack.visible = false;
                for (const rider of Object.values(view.riders)) rider.visible = false;
                view.fires = view.tempo = null;
                view.fade = 0;
                view.fullHouse = false;
                view.office.visible = view.atmosphere.visible = view.floor.visible = true;
                Sky.hold = null;
                gameArea.classList.remove('cinema');
                $('introShade').style.opacity = 0;
                $('introCaption').textContent = '';
                panel.className = skipped || REDUCED_MOTION || !this.warmEnd ? '' : 'arrive'; // opens into warm light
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
                if (t >= this.length || window.View3D !== view) return finish(false);
                try { this.frame(t); }
                catch (err) { console.warn('Film stopped:', err); return finish(true); } // never stand between the player and the game
                requestAnimationFrame(tick);
            };
            tick();
        });
    }

    // The film's key frame, as a picture: halfway through its last line
    snapshot() {
        const line = this.captions.filter(c => c.text).at(-1), t = line ? Math.min(this.length - 0.05, (line.from + line.to) / 2) : this.length * 0.7;
        this.frame(t);
        const from = this.view.renderer.domElement, scale = Math.min(1, 1600 / from.width);
        const still = Object.assign(document.createElement('canvas'), { width: Math.round(from.width * scale), height: Math.round(from.height * scale) });
        still.getContext('2d').drawImage(from, 0, 0, still.width, still.height); // readable only right after the frame
        return still;
    }

    frame(t) {
        const { view, cuts } = this, now = performance.now();
        const dt = Math.min(now - view.lastTime, 50);
        view.adaptQuality(now - view.lastTime);
        view.lastTime = now;
        this.showCaption(t);
        const shot = cuts.findLastIndex(from => t >= from);
        $('introShade').style.opacity = Math.max(1 - smooth(0, 0.7, t), this.shade?.(t) ?? 0);
        if (REDUCED_MOTION) t = (cuts[shot] + cuts[shot + 1]) / 2 + 0.2; // a still from each shot
        Object.assign(this, { t, dt, W: view.W, H: view.H });
        const seats = view.office.userData.seats;
        this.seatIndex = seats.reduce((best, s, i) => s.turn === 0 && (best < 0 || Math.abs(s.x) < Math.abs(seats[best].x)) ? i : best, -1);
        this.seat = seats[this.seatIndex];

        Sky.update(dt);
        view.lamp.intensity = 0;
        view.clear();
        view.onStage = true; // in films the desk may stand in front of the player
        view.boss.visible = false;
        view.skull.visible = view.face.visible = view.player.visible = true;
        view.eyeRig.visible = false;
        view.eye = 0; // after a film, the eyes open again from above
        view.lens();
        view.kid.visible = view.torch.visible = view.pack.visible = false;
        for (const rider of Object.values(view.riders)) rider.visible = false;
        if (this.power !== undefined) Sky.power = this.power;
        this.shoot(shot, t - cuts[shot], t, now);
        view.rimLight(0.7);
        view.light(now);
        this.dress?.(t, now);
        view.drawFloor(now, Heart.stress());
        view.drawStaff(now, this.staff.party, this.staff.empty);
        view.drawAir(now, dt);
        view.present(dt, Heart.stress());
    }

    // ===== STAGE HANDS =====

    // `fit`: how much of the picture must survive on a narrow screen, as a step back from the target
    camera(eye, target, fit = 1) {
        const { view } = this, back = 1 + (clamp(1.25 / view.camera.aspect, 1, 1.9) - 1) * fit;
        this.target.set(...target);
        this.eye.set(...eye).sub(this.target).multiplyScalar(back).add(this.target);
        this.eye.y += this.ground;
        this.target.y += this.ground;
        view.camera.position.copy(this.eye);
        view.camera.lookAt(this.target);
        view.camera.updateMatrixWorld();
        view.lean = 0;
    }

    // hands: [near, far] reach, each 0 … 1, instead of `reach` for both; open: 0 … 1, the near palm turns up, empty;
    // hug: true, or 0 … 1 to close the arms around somebody gradually
    pose({ x, z, yaw, face, lift = 0, lean = 0, roll = 0, nod = 0, turn = 0, run = 0, sit, typing, phone, up, leap, reach = 0, hands, open = 0, hug, baby, torch, pack, push }) {
        const { view, t } = this, stride = REDUCED_MOTION ? 0.9 : t * 21;
        const hop = run ? Math.abs(Math.sin(stride)) * 6 * run : 0;
        view.me = { x: x + this.W / 2, y: z + this.H / 2 };
        view.setFace(face);
        view.dressPlayer(baby || null);
        view.player.position.set(x, this.ground + (sit ? 60 : R * 2.2) + lift + hop, z);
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
            else if (hug === true || hug >= 1) { hand.position.set(side * 0.5, -1.05, 1.25); hand.rotation.set(-1.7, 0, side * 0.7); }
            else if (typing) { hand.position.set(side * 0.42, -1.08 + (REDUCED_MOTION ? 0 : Math.max(0, Math.sin(t * 17 + side)) * 0.07), 1.05); hand.rotation.set(-1.7, 0, 0); }
            else if (leap) { hand.position.set(side * 1.05, side > 0 ? -0.3 : -1.1, side > 0 ? 0.75 : -0.35); hand.rotation.set(side > 0 ? -2.4 : -0.6, 0, side * 0.5); }
            else if (up) { hand.position.set(side * 1.16, -0.45 + Math.sin(t * 20 + side) * 0.12, 0.1); hand.rotation.set(Math.PI, 0, -side * 0.5); }
            else {
                const r = hands ? hands[side < 0 ? 0 : 1] : reach, palm = hands && side < 0 ? open : 0;
                hand.position.set(side * mix(0.86, 1.05, r), mix(-1.25, -0.82, r) + Math.abs(swing) * 0.25, swing * 0.75 + r * (hands ? 1.15 : 0.75));
                hand.rotation.set(-swing * 1.1 - 0.3 - r * 1.2 - palm * 0.5, palm * side * 0.6, side * 0.35);
                if (hug > 0) { // closing around somebody
                    const k = hug * hug * (3 - 2 * hug);
                    hand.position.lerp(this.target.set(side * 0.5, -1.05, 1.25), k);
                    hand.rotation.set(mix(hand.rotation.x, -1.7, k), hand.rotation.y * (1 - k), mix(hand.rotation.z, side * 0.7, k));
                }
            }
        }
        if (torch) view.carryTorch(performance.now(), true);
        if (pack !== undefined) view.carryPack(pack);
        if (push) for (const hand of view.hands) { hand.position.set(hand.userData.side * 0.62, -1.05, 1.05); hand.rotation.set(-1.3, 0, 0); }
        if (!sit) this.shadow(x, z, R * 3, lift + hop);
    }

    shadow(x, z, size, height = 0) {
        const s = size * Math.max(0.25, 1 - height / 260);
        this.view.put(this.view.shadows, x + height * 0.35, this.ground + 0.6, z - height * 0.4, 0, 0, 0, s * 1.2, 1, s);
    }

    showCaption(t) {
        const caption = this.captions.find(c => t >= c.from && t < c.to) || null;
        if (caption === this.caption) return;
        this.caption = caption;
        const box = $('introCaption');
        box.textContent = '';
        if (!caption) return;
        box.className = (caption.title ? 'title' : '') + (caption.high ? ' high' : '');
        const line = Object.assign(document.createElement('div'), { className: 'line', textContent: caption.text });
        const zh = Object.assign(document.createElement('div'), { className: 'zh', lang: 'zh', textContent: caption.zh });
        box.append(line, zh);
    }

    // ===== SOUND: score() writes notes, at = seconds into the film =====
    openScore() {
        ensureCtx();
        this.bus = audioCtx.createGain();
        this.bus.connect(masterGain);
        this.scoreStart = audioCtx.currentTime + 0.05;
    }

    note(type, at, from, to, length, volume, { attack = 0.008, cutoff = 2400 } = {}) {
        const osc = audioCtx.createOscillator(), filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain(), t = this.scoreStart + at;
        osc.type = type;
        osc.frequency.setValueAtTime(from, t);
        if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length);
        filter.type = 'lowpass';
        filter.frequency.value = cutoff;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(volume, t + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        osc.connect(filter); filter.connect(gain); gain.connect(this.bus);
        osc.start(t);
        osc.stop(t + length + 0.02);
    }

    hz(semitones) { return 65.41 * 2 ** (semitones / 12); } // semitones above C2

    piano(at, pitch, volume = 0.3, length = 2) {
        this.note('triangle', at, this.hz(pitch), this.hz(pitch), length, volume);
        this.note('sine', at, this.hz(pitch + 12), this.hz(pitch + 12), length * 0.5, volume * 0.35);
    }

    closeScore(skipped) {
        const { bus } = this;
        bus.gain.setTargetAtTime(0, audioCtx.currentTime, skipped ? 0.04 : 0.6);
        setTimeout(() => bus.disconnect(), skipped ? 400 : 4000);
    }
}

export class StageFilm extends Cinema {
    constructor(view, film, emojis = Object.keys(view.set.toys)) {
        super(view, film);
        const random = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(41); // the same take every time
        emojis = emojis.filter(emoji => emoji !== theme.helper);
        this.toys = Array.from({ length: 46 }, (_, i) => ({ emoji: emojis[i % emojis.length], a: random(), b: random(), c: random(), size: 24 + random() * 14 }));
        this.color = new view.color.constructor();
    }

    play() {
        this.view.glory = this.view.attention = 0;
        return super.play();
    }

    toy(e, i, x, y, z, yaw, scale = 1) {
        const bob = REDUCED_MOTION ? 0 : Math.sin(this.t * 8 + i * 1.9), s = e.size * scale;
        this.view.put(this.view.kinds[e.emoji], x, y + bob * 3, z, 0, yaw + bob * 0.12, Math.sin(this.t * 11 + i) * (REDUCED_MOTION ? 0 : 0.14), s);
        this.shadow(x, z, s * 1.1, Math.max(0, y - s * 0.5));
    }

    // Everything comes after the runner, who is at (x, z) and heading for the camera
    chase(x, z, rise = 0) {
        this.toys.forEach((e, i) => {
            const behind = 54 + e.b * 250;
            this.toy(e, i, x + (e.a - 0.5) * (110 + behind * 1.1), 15 + e.c * (14 + behind * 0.2) * (1 - rise * 0.6), Math.max(z - behind, -this.H / 2 - 30), 0, 1.1 * (1 - rise * 0.6));
        });
    }

    lamp(color, x, y, z, strength) {
        this.view.lamp.color.copy(color);
        this.view.lamp.position.set(x, y, z);
        this.view.lamp.intensity = strength;
    }

    light(x, y, z, size, color, k = 1) { this.view.billboard(this.view.glows, x, y, z, size, this.color.set(color).multiplyScalar(k)); }

    // The assistant, close up: the same one that stands in the corner of the nursery
    addBot() {
        this.bot = this.addProp(new this.view.player.constructor());
        this.bot.add(new this.view.floor.constructor(helperBot(), this.view.officeMaterial));
    }

    placeBot(x, z, yaw, { y = 0, size = 1, roll = 0, eyes = '#8fc4ff', rec = false } = {}) {
        const { view, t } = this, blink = REDUCED_MOTION ? 1 : 0.75 + 0.25 * Math.sin(t * 5), flash = REDUCED_MOTION || t % 1 < 0.6;
        this.bot.visible = true;
        this.bot.position.set(x, y, z);
        this.bot.rotation.set(0, yaw, roll, 'YXZ');
        this.bot.scale.setScalar(size);
        this.bot.updateMatrixWorld();
        this.shadow(x, z, 40 * size, y);
        const at = (dx, dy, dz) => this.bot.localToWorld(this.target.clone().set(dx, dy, dz));
        for (const side of [-1, 1]) { // two friendly eyes
            const e = at(side * 4, 23, 13);
            view.put(view.confetti, e.x, e.y, e.z, 0, yaw, roll, 2.6 * size, 4.4 * size, 0.8, this.color.set(eyes).multiplyScalar(1.7 * blink));
        }
        const face = at(0, 23, 15);
        this.light(face.x, face.y, face.z, 62 * size, eyes, 0.3 * blink);
        if (!rec) return;
        const dot = at(8, 35, 4);
        view.put(view.confetti, dot.x, dot.y, dot.z, 0, 0, 0, 2.4 * size, 2.4 * size, 2.4 * size, this.color.set('#ff3040').multiplyScalar(flash ? 2 : 0.2));
    }

    // Where the game's camera starts (see moveCamera), so the film can hand over without a cut
    handOver(from, target, rise, now) {
        const { home } = this.view, far = home.distance * 0.8, sway = REDUCED_MOTION ? 0 : Math.sin(now / 6500) * 110;
        const to = [sway, 105 + Math.cos(1.3) * far, home.target.z + Math.sin(1.3) * far], at = [sway, 105, home.target.z];
        this.camera(from.map((v, i) => mix(v, to[i], rise)), target.map((v, i) => mix(v, at[i], rise)), 1 - rise);
    }

    pad(at, pitches, length, volume = 0.11) { for (const p of pitches) this.note('triangle', at, this.hz(p), this.hz(p), length, volume, { attack: 0.5, cutoff: 1300 }); }

    // Six quick beats to the bar, to run to
    drive(at, bars, beat = 0.1) {
        bars.forEach(([bass, ...chord], bar) => {
            for (let i = 0; i < 6; i++) {
                const t = at + (bar * 6 + i) * beat;
                this.note('triangle', t, this.hz(chord[i % 3] + 12), this.hz(chord[i % 3] + 12), 0.3, 0.2);
                if (i % 3 === 0) { this.note('sine', t, 130, 42, 0.18, 0.6); this.note('triangle', t, this.hz(bass), this.hz(bass), 0.3, 0.3); }
            }
        });
    }
}
