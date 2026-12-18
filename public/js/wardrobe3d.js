// The four people one can be, side by side on a small stage (wardrobe.js puts the cards under them).
// A renderer of its own, made when the wardrobe opens and given back when it closes, so the game's view is never touched.
// They breathe and blink; the one pointed at turns to you, the one chosen steps forward with a hop and a wave, and the others look at them.

import * as THREE from './vendor/three.min.js';
import * as M from './models3d.js';

const SPACING = 3.3;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function glowTexture(inner, outer) {
    return M.canvasTexture(256, 256, c => {
        const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, inner); g.addColorStop(0.55, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    });
}

export class LineUp {
    // paint(ctx, face, look): the game's face painter; faceAngle: how far the face wraps around the head
    constructor(canvas, paint, faceAngle, reducedMotion) {
        this.canvas = canvas;
        this.still = reducedMotion;
        const renderer = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NeutralToneMapping;
        renderer.toneMappingExposure = 1.05;
        const scene = this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(28, 2, 0.5, 100);
        scene.add(new THREE.HemisphereLight('#d9e2ff', '#3b2a3d', 1.25));
        const key = new THREE.DirectionalLight('#fff0db', 2.3); key.position.set(4, 7, 8); scene.add(key);
        const rim = new THREE.DirectionalLight('#9db8ff', 2.0); rim.position.set(-5, 4, -6); scene.add(rim);
        this.disposables = [];
        const keep = x => (this.disposables.push(x), x);

        // The stage: a soft pool of light, a spot and a shadow under each of them
        const floorMat = keep(new THREE.MeshBasicMaterial({ map: keep(glowTexture('rgba(120,140,255,0.32)', 'rgba(60,70,160,0.12)')), transparent: true, depthWrite: false }));
        const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(18, 7)), floorMat);
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor);
        const spotTex = keep(glowTexture('rgba(255,236,200,0.95)', 'rgba(255,200,140,0.25)')), shadowTex = keep(glowTexture('rgba(0,0,0,0.6)', 'rgba(0,0,0,0.25)'));
        const disc = keep(new THREE.PlaneGeometry(1, 1));

        const material = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }));
        const faceGeometry = keep(new THREE.SphereGeometry(1.012, 28, 28, (Math.PI - faceAngle) / 2, faceAngle, (Math.PI - faceAngle) / 2, faceAngle));
        const shoe = keep(M.playerShoe());
        this.figures = M.LOOKS.map((look, i) => {
            const faces = Object.fromEntries([['smile', '🙂'], ['blink', 'tired'], ['joy', 'moved']].map(([name, face]) => {
                const texture = keep(M.canvasTexture(512, 512));
                paint(texture.image.getContext('2d'), face, look);
                texture.needsUpdate = true;
                return [name, texture];
            }));
            const root = new THREE.Group(), head = new THREE.Group();
            const faceMat = keep(new THREE.MeshStandardMaterial({ map: faces.smile, transparent: true, roughness: 0.35 }));
            head.add(new THREE.Mesh(keep(M.playerHead(0, [], look)), material), new THREE.Mesh(faceGeometry, faceMat));
            const body = new THREE.Mesh(keep(M.playerBody(look)), material);
            const handGeometry = keep(M.playerHand('#2d4a8f', '#ffffff', look.skin));
            const hands = [-1, 1].map(side => Object.assign(new THREE.Mesh(handGeometry, material), { userData: { side } }));
            const shoes = [-1, 1].map(side => Object.assign(new THREE.Mesh(shoe, material), { userData: { side } }));
            const torso = new THREE.Group();
            torso.add(head, body, ...hands);
            root.add(torso, ...shoes);
            root.rotation.order = 'YXZ';
            const spot = new THREE.Mesh(disc, keep(new THREE.MeshBasicMaterial({ map: spotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.2 })));
            spot.rotation.x = -Math.PI / 2;
            spot.scale.setScalar(3.4);
            const shadow = new THREE.Mesh(disc, keep(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })));
            shadow.rotation.x = -Math.PI / 2;
            shadow.scale.set(2.2, 1.5, 1);
            scene.add(root, spot, shadow);
            const x = (i - (M.LOOKS.length - 1) / 2) * SPACING;
            return { look, root, torso, head, hands, shoes, spot, shadow, faceMat, faces, x, z: 0, yaw: 0, glow: 0.2, blinkAt: 1 + i * 1.3, phase: i * 1.7 };
        });
        this.chosen = 0;
        this.pointed = -1;
        this.chosenAt = -10;
        this.started = performance.now();
        this.resize();
        this.loop = () => { if (!this.renderer) return; this.frame = requestAnimationFrame(this.loop); this.draw(performance.now()); };
        this.frame = requestAnimationFrame(this.loop);
    }

    choose(i) { if (i !== this.chosen) { this.chosen = i; this.chosenAt = (performance.now() - this.started) / 1000; } }
    point(i) { this.pointed = i; }

    // Which of them is under this point of the canvas (CSS pixels), or -1
    pick(x, y) {
        const { width, height } = this.canvas.getBoundingClientRect(), at = new THREE.Vector3();
        let best = -1, bestD = Infinity;
        this.figures.forEach((f, i) => {
            at.set(f.x, 1.6, f.z).project(this.camera);
            const d = Math.abs((at.x + 1) / 2 * width - x);
            if (d < bestD) { bestD = d; best = i; }
        });
        return bestD < width / this.figures.length * 0.6 ? best : -1;
    }

    resize() {
        const { width, height } = this.canvas.getBoundingClientRect();
        if (!width || !height) return;
        if (width === this.width && height === this.height) return;
        Object.assign(this, { width, height });
        this.renderer.setSize(width, height, false);
        const aspect = width / height, half = Math.tan(this.camera.fov / 2 * Math.PI / 180);
        // Far enough back that all four and a little air fit across, and they stand tall enough
        const across = (SPACING * (this.figures.length - 1) + 4.6) / 2 / (half * aspect), tall = 2.6 / half;
        const distance = Math.max(across, tall, 9);
        this.camera.aspect = aspect;
        this.camera.position.set(0, 1.9 + distance * 0.13, distance);
        this.camera.lookAt(0, 1.55, 0);
        this.camera.updateProjectionMatrix();
    }

    draw(now) {
        this.resize();
        const t = (now - this.started) / 1000, still = this.still, dt = Math.min(0.05, (now - (this.last || now)) / 1000);
        this.last = now;
        const ease = k => 1 - Math.exp(-dt * k);
        const chosen = this.figures[this.chosen];
        for (const [i, f] of this.figures.entries()) {
            const isChosen = i === this.chosen, pointed = i === this.pointed, since = t - this.chosenAt;
            // Where they stand and where they look
            f.z += ((isChosen ? 1.1 : 0) - f.z) * ease(7);
            const lookAt = isChosen || pointed ? 0 : Math.atan2(chosen.x - f.x, 3.5) * 0.55;
            f.yaw += (lookAt - f.yaw) * ease(6);
            const hop = isChosen && !still ? Math.max(0, Math.sin(Math.min(1, since / 0.42) * Math.PI)) * 0.55 : 0;
            const breathe = still ? 0 : Math.sin(t * 2.1 + f.phase);
            f.root.position.set(f.x, 2.18 + hop, f.z);
            f.root.rotation.set(0, f.yaw, 0);
            f.torso.scale.set(1 - breathe * 0.008, 1 + breathe * 0.014, 1);
            f.head.rotation.set(-0.08 + (still ? 0 : Math.sin(t * 0.9 + f.phase) * 0.04), (still ? 0 : Math.sin(t * 0.6 + f.phase) * 0.08), (pointed && !isChosen ? 0.1 : 0) + (still ? 0 : Math.sin(t * 0.7 + f.phase) * 0.03));
            // The chosen one waves for a moment; the others keep their hands by their sides
            const wave = isChosen && !still ? smooth(0, 0.25, since) * (1 - smooth(1.4, 1.9, since)) : 0;
            for (const hand of f.hands) {
                const { side } = hand.userData, up = side > 0 ? wave : 0;
                hand.position.set(side * (0.84 + up * 0.36), -1.42 + up * 1.3, 0.1 + up * 0.15);
                hand.rotation.set(up * Math.PI * 0.95, 0, side * (0.35 - up * 0.6) + up * Math.sin(t * 14) * 0.35);
            }
            for (const shoe of f.shoes) shoe.position.set(shoe.userData.side * 0.36, -2.03, -0.12);
            // Light on whoever is chosen; a little on whoever is pointed at
            f.glow += ((isChosen ? 1 : pointed ? 0.55 : 0.18) - f.glow) * ease(6);
            f.spot.material.opacity = f.glow * 0.85;
            f.spot.position.set(f.x, 0.012, f.z);
            f.shadow.position.set(f.x, 0.02, f.z);
            f.shadow.material.opacity = 0.75 - hop * 0.6;
            // Faces: a smile, a blink now and then, joy when chosen
            if (t > f.blinkAt + 0.13) f.blinkAt = t + 2.2 + ((i * 7.3 + Math.floor(t)) % 3.1);
            const blinking = !still && t > f.blinkAt && t < f.blinkAt + 0.13;
            const map = isChosen && since < 2.4 ? f.faces.joy : blinking ? f.faces.blink : f.faces.smile;
            f.faceMat.map = map;
        }
        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        cancelAnimationFrame(this.frame);
        for (const x of this.disposables) x.dispose?.();
        this.renderer.dispose();
        this.renderer.forceContextLoss();
        this.renderer = null;
    }
}
