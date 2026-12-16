// 3D view of the game (Three.js). Draws the state owned by game.js and fx.js; contains no game rules.
// If WebGL is missing, or the page is opened with ?2d, window.View3D stays unset and game.js draws in 2D.
//
// One world unit = one game pixel. Game (x, y) maps to world (x - W/2, height, y - H/2).
//
// Cost control: every enemy kind is one InstancedMesh (one draw call), the floor effects are one shader,
// there are no shadow maps or post-processing passes, and resolution drops if frames run long.

import * as THREE from './vendor/three.min.js';

const CAMERA_TILT = 0.5;   // radians away from straight down
const FACE_UP     = -0.72; // leans models back so their faces point at the camera
const MAX_KIND    = 260;   // instances per enemy kind (200 enemies + reply-all rings + flyers)
const COOL = new THREE.Color('#19e68c'), HOT = new THREE.Color('#ff2b3d'), COFFEE = new THREE.Color('#ff9a2e');

// ===== MODELS (low-poly, built from primitives, merged with baked vertex colors) =====
function part(geometry, color, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(...position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
        new THREE.Vector3(...scale)
    ));
    const c = new THREE.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
}
const box    = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball   = (r, detail = 12) => new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7));
const tube   = (r1, r2, h, sides = 16) => new THREE.CylinderGeometry(r1, r2, h, sides);
const FRONT  = [Math.PI / 2, 0, 0]; // turns a cylinder to face the player

// Everything in this office is angry
function angryEyes(y, z, s = 1, gap = 0.2) {
    return [-1, 1].flatMap(side => [
        part(ball(0.13 * s, 10), '#ffffff', [side * gap, y, z]),
        part(ball(0.065 * s, 8), '#111111', [side * gap * 0.85, y - 0.01, z + 0.1 * s]),
        part(box(0.3 * s, 0.07 * s, 0.07 * s), '#1a1a1a', [side * gap, y + 0.15 * s, z + 0.07 * s], [0, 0, side * 0.45])
    ]);
}

const MODELS = {
    '📧': () => [
        part(box(1.2, 0.84, 0.2), '#f4f7ff'),
        part(box(0.74, 0.06, 0.05), '#7c93c9', [-0.29, 0.17, 0.11], [0, 0, -0.62]),
        part(box(0.74, 0.06, 0.05), '#7c93c9', [0.29, 0.17, 0.11], [0, 0, 0.62]),
        part(ball(0.2), '#ff3b3b', [0.58, 0.42, 0.1]),
        ...angryEyes(-0.1, 0.13)
    ],
    '💬': () => [
        part(ball(0.6, 18), '#4aa8ff', [0, 0.08, 0], [0, 0, 0], [1.05, 0.8, 0.6]),
        part(new THREE.ConeGeometry(0.2, 0.45, 8), '#4aa8ff', [-0.32, -0.48, 0], [0, 0, 2.7]),
        ...angryEyes(0.12, 0.34)
    ],
    '🔔': () => [
        part(new THREE.LatheGeometry([[0, 0.55], [0.2, 0.5], [0.34, 0.25], [0.4, -0.15], [0.6, -0.4], [0.6, -0.48], [0, -0.48]]
            .map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 18), '#ffc629'),
        part(ball(0.15), '#b87a00', [0, -0.55, 0]),
        part(new THREE.TorusGeometry(0.11, 0.04, 6, 12), '#b87a00', [0, 0.62, 0]),
        ...angryEyes(0.02, 0.36)
    ],
    '📞': () => [
        part(box(1.15, 0.28, 0.3), '#2fd072', [0, 0.18, 0]),
        part(box(0.36, 0.46, 0.4), '#24ad5d', [-0.45, -0.08, 0.02]),
        part(box(0.36, 0.46, 0.4), '#24ad5d', [0.45, -0.08, 0.02]),
        ...angryEyes(0.2, 0.18, 0.9, 0.17)
    ],
    '📅': () => [
        part(box(1, 0.98, 0.24), '#f7f3e8'),
        part(box(1.02, 0.28, 0.27), '#e23636', [0, 0.36, 0]),
        part(tube(0.05, 0.05, 0.26, 8), '#cfd3dc', [-0.28, 0.53, 0.06]),
        part(tube(0.05, 0.05, 0.26, 8), '#cfd3dc', [0.28, 0.53, 0.06]),
        ...angryEyes(0, 0.15, 1.05),
        part(box(0.36, 0.06, 0.05), '#1a1a1a', [0, -0.27, 0.13])
    ],
    '⏰': () => [
        part(tube(0.5, 0.5, 0.28, 22), '#ff3030', [0, 0, 0], FRONT),
        part(tube(0.4, 0.4, 0.04, 22), '#fff6ea', [0, 0, 0.15], FRONT),
        part(ball(0.2), '#ffb52e', [-0.36, 0.46, 0]),
        part(ball(0.2), '#ffb52e', [0.36, 0.46, 0]),
        part(box(0.1, 0.3, 0.12), '#8f1616', [-0.3, -0.5, 0], [0, 0, -0.5]),
        part(box(0.1, 0.3, 0.12), '#8f1616', [0.3, -0.5, 0], [0, 0, 0.5]),
        ...angryEyes(0.06, 0.18, 0.95, 0.17),
        part(box(0.3, 0.05, 0.04), '#1a1a1a', [0, -0.2, 0.18])
    ],
    // Reply-all: a paper plane, nose along +z
    '📨': () => [
        part(new THREE.ConeGeometry(0.62, 1.3, 4), '#ffd9a8', [0, 0, 0], [Math.PI / 2, Math.PI / 4, 0], [1, 0.3, 1]),
        part(box(0.05, 0.34, 1), '#ff8a3d', [0, -0.12, -0.1])
    ],
    // The intern
    '🙋': () => [
        part(new THREE.CapsuleGeometry(0.26, 0.4, 4, 12), '#5b8cff', [0, -0.2, 0]),
        part(ball(0.28, 14), '#ffcf9e', [0, 0.42, 0]),
        part(ball(0.29, 12), '#5a3418', [0, 0.5, -0.06], [0, 0, 0], [1, 0.8, 1]),
        part(tube(0.07, 0.07, 0.6, 8), '#ffcf9e', [0.4, 0.35, 0], [0, 0, -0.35]),
        part(ball(0.05, 8), '#111111', [-0.1, 0.42, 0.26]),
        part(ball(0.05, 8), '#111111', [0.1, 0.42, 0.26])
    ]
};

// ===== FLOOR: grid, heartbeat wave, shockwaves, light around the player (all in one shader) =====
const MAX_RINGS = 4;
const floorMaterial = new THREE.ShaderMaterial({
    uniforms: {
        uHalf: { value: new THREE.Vector2() }, uPlayer: { value: new THREE.Vector2() },
        uBeat: { value: 0 }, uStress: { value: 0 }, uPulse: { value: 0 }, uGlitch: { value: 0 }, uTime: { value: 0 },
        uTint: { value: new THREE.Color() },
        uRings: { value: Array.from({ length: MAX_RINGS }, () => new THREE.Vector4()) }, // x, z, radius, strength
        uRingColors: { value: Array.from({ length: MAX_RINGS }, () => new THREE.Color()) }
    },
    vertexShader: `
        varying vec2 vPos;
        void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vPos = world.xz;
            gl_Position = projectionMatrix * viewMatrix * world;
        }`,
    fragmentShader: `
        varying vec2 vPos;
        uniform vec2 uHalf, uPlayer;
        uniform float uBeat, uStress, uPulse, uGlitch, uTime;
        uniform vec3 uTint;
        uniform vec4 uRings[${MAX_RINGS}];
        uniform vec3 uRingColors[${MAX_RINGS}];

        float grid(vec2 p, float cell, float width) {
            vec2 q = abs(fract(p / cell - 0.5) - 0.5) * cell;
            vec2 aa = fwidth(p) * 1.2;
            vec2 line = 1.0 - smoothstep(vec2(width), vec2(width) + aa, q);
            return max(line.x, line.y);
        }

        void main() {
            vec2 p = vPos;
            p.x += uGlitch * step(0.7, fract(sin(floor(p.y / 14.0) * 91.7 + floor(uTime * 12.0)) * 4375.5)) * 16.0;
            vec2 outside = max(abs(vPos) - uHalf, 0.0);
            float out_ = length(outside);
            float inside = step(out_, 0.0);
            float d = distance(vPos, uPlayer);

            // Carpet tiles
            vec2 tile = floor(p / 80.0);
            float checker = mod(tile.x + tile.y, 2.0);
            vec3 col = mix(vec3(0.010, 0.011, 0.028), vec3(0.015, 0.017, 0.040), checker);

            // One ring leaves the player on every heartbeat
            float wave = uBeat * 620.0;
            float ring = exp(-pow((d - wave) / 34.0, 2.0)) * (1.0 - uBeat) * (0.25 + uStress);
            float lines = grid(p, 80.0, 0.7);
            col += uTint * lines * (0.07 + 0.10 * uPulse * uStress + ring * 1.1);
            col += uTint * ring * 0.10;

            // Light pool around the player
            col += uTint * 0.11 * exp(-d * d / 26000.0);

            // Shockwaves
            for (int i = 0; i < ${MAX_RINGS}; i++) {
                float r = distance(vPos, uRings[i].xy) - uRings[i].z;
                col += uRingColors[i] * uRings[i].w * (exp(-r * r / 60.0) + 0.25 * exp(-r * r / 1400.0));
            }

            // Arena edge
            float edge = min(uHalf.x - abs(vPos.x), uHalf.y - abs(vPos.y));
            col += inside * uTint * exp(-edge / 5.0) * 0.9;
            col *= mix(0.35 * exp(-out_ / 420.0), 1.0, inside);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
        }`
});

// ===== PLAYER FACE (drawn on a canvas, wrapped on a ball) =====
const FACES = {
    '😎': { mouth: 'smirk', shades: true }, '🙂': { mouth: 'smile' }, '😬': { mouth: 'teeth' },
    '😰': { mouth: 'frown', sweat: true, wide: true }, '😱': { mouth: 'scream', wide: true },
    '🫣': { mouth: 'scream', wide: true, sweat: true }, '🤪': { mouth: 'tongue', crazy: true }, '💀': { mouth: 'flat', dead: true }
};
function paintFace(ctx, emoji) {
    const face = FACES[emoji];
    const w = 1024, h = 512, cx = w / 4, cy = h / 2; // u = 0.25 is the side facing the camera
    ctx.fillStyle = face.dead ? '#cfd3d8' : face.crazy ? '#ffb347' : '#ffd02e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ctx.fillStyle = '#23160a';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const line = (...points) => { ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(cx + x, cy + y)); ctx.stroke(); };
    const disc = (x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx + x, cy + y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };

    for (const side of [-1, 1]) {
        const x = side * 48, y = -34;
        if (face.dead) { line([x - 18, y - 18], [x + 18, y + 18]); line([x + 18, y - 18], [x - 18, y + 18]); continue; }
        if (face.shades) continue;
        const r = face.crazy ? (side < 0 ? 38 : 22) : face.wide ? 35 : 25;
        disc(x, y, r, r * 1.15, '#ffffff');
        disc(x + (face.crazy ? side * 8 : 0), y, r * 0.42, r * 0.5, '#16100a');
        if (face.wide) { ctx.strokeStyle = '#23160a'; line([x - 24, y - 50 - side * 8], [x + 24, y - 50 + side * 8]); }
    }
    if (face.shades) {
        ctx.fillStyle = '#101018';
        ctx.beginPath(); ctx.roundRect(cx - 96, cy - 62, 84, 54, 16); ctx.roundRect(cx + 12, cy - 62, 84, 54, 16); ctx.fill();
        ctx.fillRect(cx - 120, cy - 60, 240, 12);
        ctx.fillStyle = 'rgba(120,200,255,0.65)';
        ctx.fillRect(cx - 80, cy - 52, 26, 10); ctx.fillRect(cx + 28, cy - 52, 26, 10);
    }
    const arc = (y, r, from, to) => { ctx.beginPath(); ctx.arc(cx, cy + y, r, from, to); ctx.stroke(); };
    if (face.mouth === 'smirk') arc(18, 46, 0.35, 2.2);
    if (face.mouth === 'smile') arc(14, 48, 0.4, Math.PI - 0.4);
    if (face.mouth === 'frown') arc(88, 40, Math.PI + 0.5, -0.5);
    if (face.mouth === 'flat')  line([-36, 58], [36, 58]);
    if (face.mouth === 'scream') disc(0, 62, 27, 42, '#4a1010');
    if (face.mouth === 'tongue') { disc(0, 52, 50, 30, '#4a1010'); disc(10, 72, 22, 30, '#ff5f87'); }
    if (face.mouth === 'teeth') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.roundRect(cx - 56, cy + 34, 112, 42, 14); ctx.fill(); ctx.stroke();
        line([-20, 36], [-20, 74]); line([20, 36], [20, 74]); line([-54, 55], [54, 55]);
    }
    if (face.sweat) disc(104, -60, 14, 24, '#7fd4ff');
}

// ===== VIEW =====
class View {
    constructor(canvas) {
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        this.slowFrames = 0;
        this.frames = 0;
        this.zoom = 0;      // 0 = whole arena, 1 = close-up of the player
        this.shakeLeft = 0;
        this.shakeSize = 0;
        this.lastTime = 0;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#04040c');
        this.camera = new THREE.PerspectiveCamera(38, 1, 10, 6000);
        this.home = { target: new THREE.Vector3(), distance: 1000 };
        this.raycaster = new THREE.Raycaster();
        this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

        this.scene.add(new THREE.HemisphereLight('#dfe8ff', '#33264d', 1.9));
        const sun = new THREE.DirectionalLight('#ffffff', 2.2);
        sun.position.set(-300, 700, 400);
        this.scene.add(sun);
        this.lamp = new THREE.PointLight('#19e68c', 0, 420, 1.2);
        this.scene.add(this.lamp);

        this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), floorMaterial);
        this.scene.add(this.floor);

        this.enemyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
        this.kinds = {};
        for (const [emoji, parts] of Object.entries(MODELS))
            this.kinds[emoji] = this.instanced(THREE.mergeGeometries(parts()), this.enemyMaterial, MAX_KIND);

        const flat = (geometry, opacity) => new THREE.InstancedMesh(geometry.rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }), 1);
        // Discs on the floor mark the true hitboxes; beams show where a deadline will charge
        const disc = flat(new THREE.CircleGeometry(0.5, 20), 0.55);
        this.discs = this.instanced(disc.geometry, disc.material, MAX_KIND);
        const beam = flat(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), 0.85);
        this.beams = this.instanced(beam.geometry, beam.material, 16);
        this.confetti = this.instanced(box(1, 1, 1), new THREE.MeshBasicMaterial(), 300);
        this.ghosts = this.instanced(ball(1, 12), new THREE.MeshBasicMaterial(
            { transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }), 16);

        this.buildPlayer();
        this.buildBoss();
        this.matrix = new THREE.Matrix4();
        this.position = new THREE.Vector3();
        this.rotation = new THREE.Quaternion();
        this.euler = new THREE.Euler();
        this.size = new THREE.Vector3();
        this.color = new THREE.Color();
        this.tint = new THREE.Color();
        this.resize();
    }

    instanced(geometry, material, max) {
        const mesh = new THREE.InstancedMesh(geometry, material, max);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.count = 0;
        this.scene.add(mesh);
        return mesh;
    }

    buildPlayer() {
        this.faceCanvas = document.createElement('canvas');
        this.faceCanvas.width = 1024;
        this.faceCanvas.height = 512;
        this.faceTexture = new THREE.CanvasTexture(this.faceCanvas);
        this.faceTexture.colorSpace = THREE.SRGBColorSpace;
        this.faceTexture.anisotropy = 4;

        const solid = color => new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
        this.player = new THREE.Group();   // position, lean
        this.stretch = new THREE.Group();  // turned to the direction of travel, then scaled
        this.head = new THREE.Group();     // turned back, tilted toward the camera
        this.head.add(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshStandardMaterial({ map: this.faceTexture, roughness: 0.35 })));
        const tie = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.85, 4), solid('#e0243f'));
        tie.position.set(0, -0.95, 0.62);
        tie.rotation.x = 0.35;
        tie.scale.z = 0.4;
        this.head.add(tie);
        this.stretch.add(this.head);
        this.feet = [-1, 1].map(side => {
            const foot = new THREE.Mesh(ball(0.34), solid('#3b2a63'));
            foot.scale.set(0.8, 0.6, 1.25);
            foot.userData.side = side;
            this.player.add(foot);
            return foot;
        });
        this.player.add(this.stretch);

        // Never hidden behind a crowd: drawn last (hence "transparent"), over a cleared depth buffer
        const skull = this.head.children[0];
        this.player.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 11; } });
        skull.renderOrder = 10;
        skull.onBeforeRender = renderer => renderer.clearDepth();
        this.scene.add(this.player);
    }

    buildBoss() {
        this.bossCanvas = document.createElement('canvas');
        this.bossCanvas.width = this.bossCanvas.height = 256;
        this.bossTexture = new THREE.CanvasTexture(this.bossCanvas);
        this.bossTexture.colorSpace = THREE.SRGBColorSpace;
        const paper = new THREE.MeshStandardMaterial({ color: '#f5f1e6', roughness: 0.6 });
        const front = new THREE.MeshStandardMaterial({ map: this.bossTexture, roughness: 0.6 });
        const dark = new THREE.MeshStandardMaterial({ color: '#7a1020', roughness: 0.5 });
        this.boss = new THREE.Group();
        this.bossBody = new THREE.Mesh(box(66, 66, 22), [paper, paper, dark, dark, front, paper]);
        this.bossLimbs = [-1, 1].flatMap(side => {
            const leg = new THREE.Mesh(box(13, 22, 13), dark);
            const arm = new THREE.Mesh(box(11, 34, 11), dark);
            leg.userData = { side, leg: true };
            arm.userData = { side };
            return [leg, arm];
        });
        this.boss.add(this.bossBody, ...this.bossLimbs);
        this.boss.visible = false;
        this.scene.add(this.boss);
    }

    paintBoss(day, stunned) {
        const key = day + stunned;
        if (this.bossKey === key) return;
        this.bossKey = key;
        const c = this.bossCanvas.getContext('2d');
        c.fillStyle = '#f5f1e6'; c.fillRect(0, 0, 256, 256);
        c.fillStyle = '#d92b2b'; c.fillRect(0, 0, 256, 82);
        c.fillStyle = '#ffffff'; c.font = '900 68px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(day, 128, 44);
        c.strokeStyle = c.fillStyle = '#1a0c0c'; c.lineWidth = 13; c.lineCap = 'round';
        const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
        for (const side of [-1, 1]) {
            const x = 128 + side * 48;
            if (stunned) { line(x - 16, 124, x + 16, 156); line(x + 16, 124, x - 16, 156); continue; }
            c.beginPath(); c.arc(x, 146, 17, 0, 7); c.fill();
            line(x - side * 28, 126, x + side * 24, 104);
        }
        c.beginPath();
        if (stunned) c.arc(128, 206, 20, 0, 7); else c.arc(128, 236, 40, Math.PI + 0.35, -0.35);
        c.stroke();
        this.bossTexture.needsUpdate = true;
    }

    // Desks with glowing monitors outside the left, right and far edges: one merged mesh
    buildOffice() {
        if (this.office) { this.scene.remove(this.office); this.office.geometry.dispose(); }
        const parts = [];
        const screens = ['#1d6fff', '#12b886', '#8b5cf6', '#e8590c'];
        const desk = (x, z, turn, i) => {
            const at = (dx, y, dz) => [x + dx * Math.cos(turn) + dz * Math.sin(turn), y, z - dx * Math.sin(turn) + dz * Math.cos(turn)];
            const r = [0, turn, 0];
            parts.push(
                part(box(120, 6, 56), '#2c2a4a', at(0, 34, 0), r),
                part(box(6, 34, 50), '#1c1a33', at(-54, 17, 0), r),
                part(box(6, 34, 50), '#1c1a33', at(54, 17, 0), r),
                part(box(50, 32, 4), '#0c0c18', at(0, 58, -12), r),
                part(box(45, 27, 1), screens[i % 4], at(0, 58, -9), r),
                part(box(128, 60, 4), '#232142', at(0, 40, -34), r),
                part(tube(5, 4, 9, 10), '#f1f3f5', at(38, 41, 8), r)
            );
        };
        let i = 0;
        for (let x = -this.W / 2 + 80; x <= this.W / 2 - 60; x += 170) desk(x, -this.H / 2 - 75, 0, i++);
        for (let z = -this.H / 2 + 90; z <= this.H / 2 - 60; z += 170) {
            desk(-this.W / 2 - 75, z, Math.PI / 2, i++);
            desk(this.W / 2 + 75, z, -Math.PI / 2, i++);
        }
        this.office = new THREE.Mesh(THREE.mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
        this.scene.add(this.office);
    }

    resize() {
        this.W = gameArea.clientWidth;
        this.H = gameArea.clientHeight;
        this.renderer.setPixelRatio(this.pixelRatio);
        this.renderer.setSize(this.W, this.H, false);
        this.camera.aspect = this.W / this.H;
        this.floor.scale.set(this.W + 2400, 1, this.H + 2400);
        floorMaterial.uniforms.uHalf.value.set(this.W / 2, this.H / 2);
        this.fitArena();
        this.buildOffice();
    }

    // Nearest camera distance at which the whole arena is on screen, centered vertically
    fitArena() {
        const corner = new THREE.Vector3();
        let near = 100, far = 6000, targetZ = 0;
        for (let i = 0; i < 24; i++) {
            const distance = (near + far) / 2;
            let x, top, bottom;
            for (let j = 0; j < 6; j++) {
                this.aim(0, targetZ, distance);
                x = corner.set(this.W / 2, 0, this.H / 2).project(this.camera).x;
                bottom = corner.y;
                top = corner.set(this.W / 2, 0, -this.H / 2).project(this.camera).y;
                targetZ -= (top + bottom) / 2 * distance * 0.35;
            }
            if (x < 0.985 && top - bottom < 1.9) far = distance; else near = distance;
        }
        this.home.target.set(0, 0, targetZ);
        this.home.distance = far;
    }

    aim(x, z, distance) {
        this.camera.position.set(x, Math.cos(CAMERA_TILT) * distance, z + Math.sin(CAMERA_TILT) * distance);
        this.camera.lookAt(x, 0, z);
        this.camera.updateProjectionMatrix();
        this.camera.updateMatrixWorld();
    }

    // Game position (plus height) → CSS pixels, for the text layer
    project(x, y, height = 0) {
        const v = new THREE.Vector3(x - this.W / 2, height, y - this.H / 2).project(this.camera);
        return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H };
    }

    // CSS pixels → game position on the floor, for touch
    unproject(x, y) {
        this.raycaster.setFromCamera(new THREE.Vector2(x / this.W * 2 - 1, 1 - y / this.H * 2), this.camera);
        const hit = this.raycaster.ray.intersectPlane(this.ground, new THREE.Vector3());
        return hit ? { x: hit.x + this.W / 2, y: hit.z + this.H / 2 } : null;
    }

    shake(strength) { this.shakeLeft = 260; this.shakeSize = strength; }

    reset() { this.zoom = 0; this.shakeLeft = 0; this.deadFor = 0; }

    // After death the game loop stops; keep drawing just long enough for the close-up, then rest
    playDeathScene() {
        this.deadFor = 0;
        const frame = () => {
            if (gameRunning || this.deadFor > 2200) return;
            FX.update(16);
            this.render();
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    put(mesh, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx, color) {
        if (mesh.count >= mesh.instanceMatrix.count) return;
        this.matrix.compose(this.position.set(x, y, z), this.rotation.setFromEuler(this.euler.set(rx, ry, rz)), this.size.set(sx, sy, sz));
        mesh.setMatrixAt(mesh.count, this.matrix);
        if (color) mesh.setColorAt(mesh.count, color);
        mesh.count++;
    }

    render() {
        const now = performance.now();
        const dt = Math.min(now - this.lastTime, 50);
        this.adaptQuality(now - this.lastTime);
        this.lastTime = now;

        const stress = Heart.stress();
        const rampaging = currentElapsedMs < rampageUntil;
        this.tint.copy(COOL).lerp(HOT, Math.min(1, stress * 1.1));
        if (rampaging) this.tint.copy(COFFEE);

        this.moveCamera(dt);
        this.drawFloor(now, stress);
        const meshes = [...Object.values(this.kinds), this.discs, this.beams, this.confetti, this.ghosts];
        for (const m of meshes) m.count = 0;
        this.drawEnemies(now);
        this.drawEffects();
        this.drawPlayer(now, rampaging);
        for (const m of meshes) {
            m.instanceMatrix.needsUpdate = true;
            if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
        this.renderer.render(this.scene, this.camera);
    }

    moveCamera(dt) {
        const px = playerPos.x + 5 - this.W / 2, pz = playerPos.y + 5 - this.H / 2;
        if (!gameRunning) this.deadFor += dt;
        const closeUp = !REDUCED_MOTION && (clutchLeft > 0 || !gameRunning);
        this.zoom += ((closeUp ? 1 : 0) - this.zoom) * Math.min(1, dt / (closeUp ? 130 : 90));
        const z = this.zoom, drift = REDUCED_MOTION ? 0 : 0.04;
        let x = px * (drift + (1 - drift) * z);
        let zz = this.home.target.z + pz * drift + (pz - this.home.target.z - pz * drift) * z;
        if (this.shakeLeft > 0) {
            this.shakeLeft -= dt;
            const s = this.shakeSize * 1.4 * Math.max(0, this.shakeLeft / 260);
            x += (Math.random() - 0.5) * 2 * s;
            zz += (Math.random() - 0.5) * 2 * s;
        }
        const close = Math.min(330, this.home.distance * 0.6);
        this.aim(x, zz, this.home.distance + (close - this.home.distance) * z);
    }

    drawFloor(now, stress) {
        const u = floorMaterial.uniforms;
        u.uPlayer.value.set(playerPos.x + 5 - this.W / 2, playerPos.y + 5 - this.H / 2);
        u.uBeat.value = Heart.phase;
        u.uPulse.value = REDUCED_MOTION ? 0 : Heart.pulse;
        u.uStress.value = REDUCED_MOTION ? stress * 0.3 : stress;
        u.uTint.value.copy(this.tint);
        u.uGlitch.value = currentElapsedMs < wifiUntil && !REDUCED_MOTION ? 1 : 0;
        u.uTime.value = now / 1000 % 1000;
        for (let i = 0; i < MAX_RINGS; i++) {
            const r = FX.rings[FX.rings.length - 1 - i];
            if (!r) { u.uRings.value[i].w = 0; continue; }
            const age = 1 - r.life / r.max;
            u.uRings.value[i].set(r.x - this.W / 2, r.y - this.H / 2, r.radius * age, (1 - age) * 0.9);
            u.uRingColors.value[i].set(r.color);
        }
    }

    drawEnemies(now) {
        const buffering = currentElapsedMs < wifiUntil;
        this.enemyMaterial.color.set(buffering ? '#6f8fd0' : '#ffffff');
        const t = buffering ? 0 : now / 1000;
        this.boss.visible = false;

        for (const e of enemies) {
            let x = e.x + e.size / 2 - this.W / 2, z = e.y + e.size / 2 - this.H / 2, lift = 0;
            if (e.born === undefined) { e.born = now; e.seed = Math.random() * 10; }
            // Shoved enemies fly to where the rules already put them
            if (e.shoved) {
                const k = (currentElapsedMs - e.shoved.at) / 240;
                if (k >= 1) e.shoved = null;
                else {
                    const ease = 1 - (1 - k) ** 3;
                    x += (e.shoved.x - e.x) * (1 - ease);
                    z += (e.shoved.y - e.y) * (1 - ease);
                    lift = Math.sin(k * Math.PI) * 60;
                }
            }
            if (e.type === 'boss') { this.drawBoss(e, x, z, now); continue; }

            const grow = Math.min(1, (now - e.born) / 220);
            const s = (e.size + 9) * 1.15 * grow * (1 + 0.35 * Math.sin(grow * Math.PI));
            const p = t * 6 + e.seed;
            let rx = FACE_UP, ry = 0, rz = 0, sx = s, sy = s;
            let y = s * 0.62 + lift;

            if (e.type === 'replyall') { ry = Math.atan2(e.xSpeed, e.ySpeed); rx = 0; rz = Math.sin(p * 2) * 0.25; }
            else if (e.type === 'deadline') {
                if (e.state === 'lock') { rz = Math.sin(now / 14) * 0.35; y += Math.abs(Math.sin(now / 45)) * 7; }
                else if (e.state === 'charge') { rz = -now / 60 * (Math.cos(e.aim) < 0 ? -1 : 1); sx = sy = s * 1.15; }
                else rz = Math.sin(p) * 0.15;
            }
            else if (e.emoji === '🔔') rz = Math.sin(p * 2.2) * 0.45;
            else if (e.emoji === '💬') { const b = Math.abs(Math.sin(p)); y += b * 7; sy = s * (0.85 + b * 0.25); sx = s * (1.1 - b * 0.15); }
            else if (e.type === 'call') { if (Math.sin(p * 0.5) > 0) rz = Math.sin(now / 18 + e.seed) * 0.3; } // vibrates in bursts
            else if (e.type === 'meeting') { rz = Math.sin(p * 0.8) * 0.16; y += Math.abs(Math.sin(p * 0.8)) * 4; }
            else { ry = Math.sin(p * 0.7) * 0.5; y += Math.sin(p) * 2; }

            this.put(this.kinds[e.emoji], x, y, z, rx, ry, rz, sx, sy, s);
            const hot = e.type === 'deadline' || e.type === 'replyall';
            this.put(this.discs, x, 0.6, z, 0, 0, 0, e.size * 1.5, 1, e.size * 1.5, this.color.set(buffering ? '#24488f' : hot ? '#ff3b1f' : '#7a2f52'));
            if (e.state === 'lock') {
                const final = e.stateUntil - currentElapsedMs <= 250;
                this.put(this.beams, x, 1, z, 0, -e.aim, 0, 264, 1, final ? 16 : 4, this.color.set(final ? '#ff2020' : '#8a1a1a'));
            }
        }
        if (helperPos) {
            const hop = Math.abs(Math.sin(now / 130)) * 12;
            this.put(this.kinds['🙋'], helperPos.x + 10 - this.W / 2, 22 + hop, helperPos.y + 10 - this.H / 2, FACE_UP * 0.7, 0, Math.sin(now / 130) * 0.15, 38);
        }
    }

    drawBoss(e, x, z, now) {
        const stunned = currentElapsedMs < (e.stunnedUntil || 0);
        this.paintBoss(DAYS[dayIndex][0], stunned);
        const still = stunned || currentElapsedMs < wifiUntil;
        const step = still ? 0 : now / 170;
        const fall = Math.max(0, 1 - (now - e.born) / 450); // drops in from above
        const stomp = Math.abs(Math.sin(step));
        this.boss.visible = true;
        this.boss.position.set(x, 24 + stomp * 8 + fall * fall * 700, z);
        this.boss.rotation.set(FACE_UP * 0.75, 0, stunned ? Math.sin(now / 60) * 0.25 : Math.sin(step) * 0.14);
        this.bossBody.position.y = 34;
        this.bossBody.scale.set(1.06 - stomp * 0.1, 0.94 + stomp * 0.1, 1);
        for (const limb of this.bossLimbs) {
            const { side, leg } = limb.userData, swing = Math.sin(step) * side;
            if (leg) limb.position.set(side * 17, -8 + Math.max(0, swing) * 9, 0);
            else { limb.position.set(side * 40, 38 + swing * 6, 4); limb.rotation.set(-0.6 + swing * 0.5, 0, side * 0.6); }
        }
        this.put(this.discs, x, 0.6, z, 0, 0, 0, e.size * 1.3, 1, e.size * 1.3, this.color.set('#ff2020'));
    }

    drawEffects() {
        for (const b of FX.bits) {
            const k = b.life / b.max;
            this.put(this.confetti, b.x - this.W / 2, 2 + b.h, b.y - this.H / 2, b.life / 90, b.life / 130, 0, b.size * 1.3 * k, b.size * 0.5 * k, b.size * 1.3 * k, this.color.set(b.color));
        }
        for (const f of FX.flyers) {
            const s = (f.size + 9) * 1.15 * Math.min(1, f.life / 250);
            const spin = (f.max - f.life) / 90;
            this.put(this.kinds[f.emoji], f.x - this.W / 2, 14 + f.h, f.y - this.H / 2, spin, spin * 0.7, spin * 0.4, s);
        }
    }

    drawPlayer(now, rampaging) {
        if (this.paintedFace !== playerFace) {
            this.paintedFace = playerFace;
            paintFace(this.faceCanvas.getContext('2d'), playerFace);
            this.faceTexture.needsUpdate = true;
        }
        const x = playerPos.x + 5 - this.W / 2, z = playerPos.y + 5 - this.H / 2;
        const radius = rampaging ? 27 : 13;
        this.playerRadius = (this.playerRadius || 13) + (radius - (this.playerRadius || 13)) * 0.2;
        const r = this.playerRadius;
        const speed = Math.min(1.5, Math.hypot(wobble.x, wobble.y));
        const run = now / 55;
        const hop = gameRunning ? Math.abs(Math.sin(run)) * 5 * speed : 0;

        // Knocked off their feet: up, around, and flat on the back
        const fallen = gameRunning ? 0 : Math.min(1, this.deadFor / 650);
        const toss = Math.sin(fallen * Math.PI) * 55;

        this.player.position.set(x, r * 1.15 + hop + toss, z);
        this.player.scale.setScalar(r);
        const lean = REDUCED_MOTION ? 0 : 0.26;
        this.player.rotation.set(wobble.y * lean - fallen * Math.PI * 2, 0, -wobble.x * lean);

        const yaw = Math.atan2(wobble.x, wobble.y);
        const stretch = REDUCED_MOTION ? 0 : Math.min(0.5, speed * 0.24);
        this.stretch.rotation.y = yaw;
        this.stretch.scale.set(1 - stretch * 0.4, 1 - stretch * 0.4, 1 + stretch);
        this.head.rotation.set(0, -yaw, 0);
        this.head.rotateX(FACE_UP);
        this.head.rotateY(wobble.x * 0.18);
        for (const foot of this.feet) {
            const side = foot.userData.side, swing = Math.sin(run + (side > 0 ? Math.PI : 0)) * speed;
            foot.position.set(side * 0.42 + heading.x * swing * 0.4, -0.95 + Math.max(0, swing) * 0.25, 0.1 + heading.y * swing * 0.4);
        }

        const safe = currentElapsedMs < invincibleUntil || isDashing;
        this.lamp.color.copy(this.tint);
        this.lamp.position.set(x, 130, z - 30);
        this.lamp.intensity = 300 + Heart.pulse * 300 * Heart.stress();
        this.put(this.discs, x, 0.8, z, 0, 0, 0, safe ? 46 : 17, 1, safe ? 46 : 17, this.color.set(safe ? '#1e8fa8' : '#d8fff0'));

        if (REDUCED_MOTION || !gameRunning) return;
        let last = { x: playerPos.x + 5, y: playerPos.y + 5 };
        for (let i = trail.length - 1; i >= 0; i--) {
            const g = trail[i];
            if (Math.hypot(g.x - last.x, g.y - last.y) < 12) continue;
            const k = 1 - (currentElapsedMs - g.at) / 160;
            this.put(this.ghosts, g.x - this.W / 2, r, g.y - this.H / 2, 0, 0, 0, r * k, r * k, r * k, this.color.set(isDashing ? '#00ffff' : '#ffd02e'));
            last = g;
        }
    }

    // Sharpness is the first thing to go: lower it when frames stay over ~45fps budget for a second
    adaptQuality(frameMs) {
        if (frameMs > 250) return; // paused or hidden, not slow
        this.frames++;
        if (frameMs > 22) this.slowFrames++;
        if (this.frames < 60) return;
        if (this.slowFrames > 30 && this.pixelRatio > 1) {
            this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
            this.renderer.setPixelRatio(this.pixelRatio);
        }
        this.frames = this.slowFrames = 0;
    }
}

if (!new URLSearchParams(location.search).has('2d')) {
    const canvas = document.createElement('canvas');
    canvas.id = 'view3d';
    try {
        const view = new View(canvas);
        gameArea.prepend(canvas);
        gameArea.classList.add('is-3d');
        window.View3D = view;
        // A lost GPU context can't be drawn to: carry on in 2D
        canvas.addEventListener('webglcontextlost', () => {
            window.View3D = null;
            gameArea.classList.remove('is-3d');
            canvas.remove();
        });
    } catch (err) {
        console.warn('3D view unavailable, using 2D:', err.message);
    }
}
