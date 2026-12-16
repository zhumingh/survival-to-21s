// 3D view of the game (Three.js). Draws the state owned by game.js and fx.js; contains no game rules.
// If WebGL is missing, or the page is opened with ?2d, window.View3D stays unset and game.js draws in 2D.
//
// One world unit = one game pixel. Game (x, y) maps to world (x - W/2, height, y - H/2).
//
// Cost control: every enemy kind is one InstancedMesh (one draw call), the floor is one shader, and shadows and glows
// are soft sprites (no shadow maps). If frames run long, the film pass goes first, then resolution.

import * as THREE from './vendor/three.min.js';
import * as M from './models3d.js';
import { AIR_GLSL, Film, air, buildAtmosphere, updateAtmosphere } from './atmosphere3d.js';
import { Intro } from './intro3d.js';

const CAMERA_TILT = 0.5;   // radians away from straight down
const MENU_TILT   = 1.3;   // the low camera behind the menus, where the windows show
const MENUS       = ['authScreen', 'gameInstructions'];
const MAX_KIND    = 260;   // instances per enemy kind (200 enemies + reply-all rings + flyers)
const COOL = new THREE.Color('#19e68c'), HOT = new THREE.Color('#ff2b3d'), COFFEE = new THREE.Color('#ff9a2e'), MOON = new THREE.Color('#9fc0ff'), WHITE = new THREE.Color('#ffffff'), GOLD = new THREE.Color('#ffc23d');

// ===== FLOOR: grid, heartbeat wave, shockwaves, light around the player (all in one shader) =====
const MAX_RINGS = 4;
const floorMaterial = new THREE.ShaderMaterial({
    uniforms: {
        ...air, uPlayer: { value: new THREE.Vector2() },
        uBeat: { value: 0 }, uStress: { value: 0 }, uPulse: { value: 0 }, uGlitch: { value: 0 }, uPower: { value: 1 },
        uSkyLow: { value: new THREE.Color() }, uSkyLight: { value: new THREE.Color() },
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
        uniform vec2 uPlayer;
        uniform float uBeat, uStress, uPulse, uGlitch, uPower, uHdr;
        uniform vec3 uTint, uSkyLow, uSkyLight;
        uniform vec4 uRings[${MAX_RINGS}];
        uniform vec3 uRingColors[${MAX_RINGS}];

        ${AIR_GLSL}

        void main() {
            vec2 p = vPos;
            p.x += uGlitch * step(0.7, fract(sin(floor(p.y / 14.0) * 91.7 + floor(uTime * 12.0)) * 4375.5)) * 16.0;
            float pixel = max(fwidth(vPos.x), fwidth(vPos.y));

            // Distance to the arena edge (rounded corners); negative inside
            vec2 q = abs(vPos) - uHalf + 18.0;
            float edge = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - 18.0;
            float inside = 1.0 - smoothstep(-pixel, pixel, edge);
            float d = distance(vPos, uPlayer);

            // Carpet tiles, each laid a quarter turn from the next, so the weave catches the light differently
            vec2 tile = floor(p / 80.0);
            vec2 local = abs(fract(p / 80.0) - 0.5) * 80.0;
            float turned = mod(tile.x + tile.y, 2.0);
            float detail = 1.0 - smoothstep(0.8, 2.4, pixel);
            float weave = sin((turned > 0.5 ? p.x : p.y) * 1.5708) * 0.07 + (noise(p * 0.9) - 0.5) * 0.26;
            float seam = smoothstep(40.0 - 1.4 - pixel, 40.0, max(local.x, local.y));
            float wear = noise(p / 130.0) * 0.6 + noise(p / 47.0) * 0.4;
            vec3 carpet = mix(vec3(0.030, 0.037, 0.082), vec3(0.037, 0.045, 0.096), turned);
            carpet *= (0.78 + 0.44 * wear) * (1.0 + weave * detail) * (1.0 - 0.45 * seam);

            // Night light: a warm middle, dim corners, and the moon
            vec2 c = vPos / (uHalf + 40.0);
            carpet *= 0.62 + 0.75 * exp(-dot(c, c) * 1.3);
            carpet *= (0.45 + 0.55 * uPower) * mix(vec3(1.0), uSkyLight * uSkyLight * 1.25, 0.75);
            float beam = beams(vec3(vPos.x, 0.0, vPos.y), 0.0);
            // Rain on the glass ripples through the light on the floor
            float trickle = 0.0;
            if (beam * uRain > 0.01) trickle = noise(vec2((vPos.x + vPos.y * 0.55) / 7.0, vPos.y / 46.0 - uTime * 1.6)) * noise(vec2((vPos.x + vPos.y * 0.55) / 15.0, vPos.y / 90.0 - uTime * 0.8));
            carpet += uBeam * beam * (0.75 + 0.5 * wear) * (1.0 + uRain * (trickle * 3.2 - 1.0));

            // Polished floor outside, with a soft shadow where the raised carpet ends
            vec2 slab = abs(fract(vPos / 160.0) - 0.5) * 160.0;
            vec3 col = vec3(0.013, 0.015, 0.032) * (0.8 + 0.4 * noise(vPos / 90.0));
            col *= 1.0 - 0.4 * smoothstep(78.6 - pixel, 80.0, max(slab.x, slab.y));
            col *= exp(-max(edge, 0.0) / 340.0) * (1.0 - 0.5 * exp(-max(edge, 0.0) / 22.0));
            // The windows mirrored in the polish, and mist creeping along the ground
            float toWindow = max(vPos.y + uHalf.y + 175.0, 0.0);
            col += uBeam * 0.55 * exp(-toWindow / 150.0) * (0.35 + 0.65 * smoothstep(96.0, 70.0, abs(fract(vPos.x / 190.0) - 0.5) * 190.0));
            if (edge > 0.0) col += (uSkyLow * 0.05 + uBeam * 0.18)
                * noise(vPos / 150.0 + vec2(uTime * 0.07, uTime * 0.03)) * noise(vPos / 64.0 - vec2(uTime * 0.05, 0.0)) * smoothstep(0.0, 160.0, edge) * exp(-max(edge, 0.0) / 700.0);
            col = mix(col, carpet, inside);

            // One ring leaves the player on every heartbeat and lights up the seams it crosses
            float wave = uBeat * 640.0;
            float ring = exp(-pow((d - wave) / 38.0, 2.0)) * (1.0 - uBeat) * (0.22 + uStress);
            float glowLine = (1.0 - smoothstep(0.5, 1.6 + pixel, 40.0 - max(local.x, local.y))) * inside;
            col += uTint * glowLine * (0.035 + 0.07 * uPulse * uStress + ring * 1.2);
            col += uTint * ring * 0.09 * (0.25 + 0.75 * inside);

            // Light pool around the player
            col += uTint * (0.07 * exp(-d * d / 30000.0) + 0.05 * exp(-d * d / 4000.0)) * (0.8 + 0.4 * wear);

            // Shockwaves: a bright front with a soft wake
            for (int i = 0; i < ${MAX_RINGS}; i++) {
                float r = distance(vPos, uRings[i].xy) - uRings[i].z;
                float wake = r < 0.0 ? exp(r / 34.0) : 0.0;
                col += uRingColors[i] * uRings[i].w * (exp(-r * r / 18.0) + 0.22 * wake);
            }

            // LED strip around the arena
            col += mix(uTint, vec3(1.0), 0.35) * exp(-pow(edge / 1.5, 2.0)) * 1.1 * uHdr * uPower;
            col += uTint * (exp(-abs(edge) / 7.0) * 0.22 + exp(-abs(edge) / 36.0) * (0.035 + 0.05 * uPulse * uStress));

            col += (hash(gl_FragCoord.xy) - 0.5) / 400.0; // hides color banding in the dark
            gl_FragColor = vec4(max(col, 0.0), 1.0);
            #include <colorspace_fragment>
        }`
});

// ===== CHARGE WARNING: arrows streaming toward where a deadline will go =====
const beamMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
        varying vec2 vUv;
        varying vec3 vTint;
        void main() {
            vUv = uv;
            vTint = vec3(1.0);
            #ifdef USE_INSTANCING_COLOR
                vTint = instanceColor;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
    fragmentShader: `
        varying vec2 vUv;
        varying vec3 vTint;
        uniform float uTime;
        void main() {
            float side = abs(vUv.y - 0.5) * 2.0;
            float t = fract(vUv.x * 11.0 + side * 0.45 - uTime * 3.5);
            float arrow = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.42, 0.54, t));
            float rail = smoothstep(0.72, 0.86, side) * (1.0 - smoothstep(0.92, 1.0, side));
            float ends = smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
            gl_FragColor = vec4(vTint, (0.16 + 0.75 * arrow * (1.0 - side * 0.35) + 0.5 * rail) * ends);
            #include <colorspace_fragment>
        }`
});

// ===== LIGHT =====
// What shiny surfaces reflect: a dark office with ceiling panels and one cool window
function officeReflections(renderer) {
    const room = new THREE.Scene();
    const panel = (color, strength, size, position) => {
        const mesh = new THREE.Mesh(M.box(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.BackSide }));
        mesh.position.set(...position);
        room.add(mesh);
    };
    panel('#2a3050', 1, [20, 12, 20], [0, 0, 0]);
    for (const x of [-5, 0, 5]) panel('#fff1dc', 9, [2.4, 0.3, 7], [x, 5.4, 1]);
    panel('#7fb2ff', 7, [0.3, 5, 9], [-9.5, 1, -3]);
    panel('#ff9ac2', 3, [0.3, 4, 7], [9.5, 1, 3]);
    const generator = new THREE.PMREMGenerator(renderer);
    const { texture } = generator.fromScene(room, 0.03);
    generator.dispose();
    return texture;
}

// Standard material plus a colored edge light, so characters stand out from the dark floor
const rim = { value: new THREE.Color() };
function characterMaterial(options) {
    const material = new THREE.MeshStandardMaterial({ roughness: 0.36, ...options });
    material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, air, { uRim: rim });
        shader.vertexShader = shader.vertexShader
            .replace('void main() {', 'varying vec3 vAir;\nvoid main() {')
            .replace('#include <project_vertex>', `#include <project_vertex>
                vec4 inAir = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                    inAir = instanceMatrix * inAir;
                #endif
                vAir = (modelMatrix * inAir).xyz;`);
        shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', `uniform vec3 uRim, uBeamDir;\nvarying vec3 vAir;\n${AIR_GLSL}\nvoid main() {`)
            .replace('#include <opaque_fragment>', `
                float edgeLight = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
                outgoingLight += uRim * edgeLight * (0.35 + 0.65 * saturate(normal.y + 0.4));
                // Lit up while passing through the window light
                float facing = saturate(dot(normal, uBeamDir) * 0.7 + 0.3);
                outgoingLight += uBeam * (diffuseColor.rgb * 1.8 + edgeLight * 3.5) * facing * beams(vAir, 0.03);
                #include <opaque_fragment>`);
    };
    return material;
}

// ===== PLAYER FACE (a decal over the front of the head) =====
const FACES = {
    '😎': { mouth: 'smirk', shades: true }, '🙂': { mouth: 'smile' }, '😬': { mouth: 'teeth' },
    '😰': { mouth: 'frown', sweat: true, wide: true }, '😱': { mouth: 'scream', wide: true },
    '🫣': { mouth: 'scream', wide: true, sweat: true }, '🤪': { mouth: 'tongue', crazy: true }, '💀': { mouth: 'flat', dead: true },
    // For the intro film
    tired: { mouth: 'flat', lids: true }, moved: { mouth: 'smile', happy: true },
    startled: { mouth: 'teeth', wide: true, look: 13 }, resolved: { mouth: 'smirk', firm: true }
};
const FACE_ANGLE = 1.9; // how far the decal wraps around the head, in radians
function paintFace(ctx, emoji) {
    const face = FACES[emoji], INK = '#2a1a0c';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 512, 512);
    ctx.setTransform(1.65, 0, 0, 1.65, 256, 256); // features are laid out in a ±155 square
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    const line = (...points) => { ctx.strokeStyle = INK; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); };
    const disc = (x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
    const arc = (y, r, from, to) => { ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, y, r, from, to); ctx.stroke(); };

    for (const side of [-1, 1]) {
        const x = side * 46, y = -22;
        if (face.dead) { line([x - 18, y - 18], [x + 18, y + 18]); line([x + 18, y - 18], [x - 18, y + 18]); continue; }
        const blush = ctx.createRadialGradient(side * 86, 26, 0, side * 86, 26, 30);
        blush.addColorStop(0, face.wide ? 'rgba(120,170,255,0.55)' : 'rgba(255,90,70,0.55)');
        blush.addColorStop(1, 'rgba(255,90,70,0)');
        disc(side * 86, 26, 30, 30, blush);
        if (face.shades) continue;
        if (face.happy) { ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y + 12, 25, Math.PI + 0.35, -0.35); ctx.stroke(); continue; }
        const r = face.crazy ? (side < 0 ? 38 : 23) : face.wide ? 35 : 27;
        disc(x, y + 2, r + 3, r * 1.15 + 3, 'rgba(120,70,0,0.35)');
        disc(x, y, r, r * 1.15, '#ffffff');
        const px = x + (face.look ?? (face.crazy ? side * 8 : -side * 3)), pr = r * (face.wide ? 0.42 : 0.62);
        disc(px, y + 2, pr, pr * 1.15, '#21140a');
        disc(px + pr * 0.35, y - pr * 0.4, pr * 0.34, pr * 0.34, '#ffffff');
        disc(px - pr * 0.3, y + pr * 0.5, pr * 0.16, pr * 0.16, 'rgba(255,255,255,0.8)');
        if (face.lids) {
            ctx.fillStyle = '#f0c400';
            ctx.beginPath(); ctx.ellipse(x, y, r + 4, r * 1.15 + 4, 0, Math.PI, 0); ctx.fill();
            line([x - r - 2, y], [x + r + 2, y]);
        }
        else if (face.firm) line([x - 26, y - 36 + side * 11], [x + 26, y - 36 - side * 11]);
        else if (face.wide) line([x - 22, y - 50 - side * 9], [x + 22, y - 50 + side * 9]);
        else if (!face.crazy) line([x - 18, y - 46 + side * 2], [x + 18, y - 46 - side * 2]);
    }
    if (face.shades) {
        line([-128, -46], [128, -46]);
        for (const x of [-94, 12]) {
            const lens = ctx.createLinearGradient(0, -52, 0, 6);
            lens.addColorStop(0, '#3a4a7a'); lens.addColorStop(0.5, '#12141f'); lens.addColorStop(1, '#07080d');
            ctx.fillStyle = lens;
            ctx.beginPath(); ctx.roundRect(x, -54, 82, 58, [12, 12, 28, 28]); ctx.fill();
            ctx.fillStyle = 'rgba(190,225,255,0.75)';
            ctx.beginPath(); ctx.moveTo(x + 14, -44); ctx.lineTo(x + 34, -44); ctx.lineTo(x + 20, -16); ctx.lineTo(x + 10, -24); ctx.fill();
        }
    }
    if (face.mouth === 'smirk') arc(22, 44, 0.35, 2.2);
    if (face.mouth === 'smile') arc(18, 46, 0.4, Math.PI - 0.4);
    if (face.mouth === 'frown') arc(92, 38, Math.PI + 0.5, -0.5);
    if (face.mouth === 'flat')  line([-36, 58], [36, 58]);
    if (face.mouth === 'scream') { disc(0, 64, 29, 44, '#4a1010'); disc(0, 88, 18, 17, '#e0526a'); }
    if (face.mouth === 'tongue') { disc(0, 56, 50, 31, '#4a1010'); disc(10, 78, 23, 30, '#ff5f87'); line([10, 66], [10, 86]); }
    if (face.mouth === 'teeth') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.roundRect(-56, 38, 112, 42, 16); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 6;
        line([-20, 40], [-20, 78]); line([20, 40], [20, 78]); line([-54, 59], [54, 59]);
    }
    if (face.sweat) {
        ctx.fillStyle = '#8fdcff';
        ctx.beginPath(); ctx.moveTo(98, -84); ctx.quadraticCurveTo(122, -44, 98, -40); ctx.quadraticCurveTo(76, -44, 98, -84); ctx.fill();
        disc(94, -54, 4, 6, '#ffffff');
    }
}

// ===== VIEW =====
class View {
    constructor(canvas) {
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        this.renderer.toneMapping = THREE.NeutralToneMapping;
        this.renderer.toneMappingExposure = 1;
        this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        this.slowFrames = 0;
        this.frames = 0;
        this.zoom = 0;      // 0 = whole arena, 1 = close-up of the player
        this.shakeLeft = 0;
        this.shakeSize = 0;
        this.lastTime = 0;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#04040c');
        this.scene.environment = officeReflections(this.renderer);
        this.scene.environmentIntensity = 0.5;
        this.camera = new THREE.PerspectiveCamera(38, 1, 10, 6000);
        this.cine = 1;      // 1 = low camera behind the menus, 0 = playing
        this.film = new Film(this.renderer);
        this.useFilm = this.film.supported;
        this.home = { target: new THREE.Vector3(), distance: 1000 };
        this.raycaster = new THREE.Raycaster();
        this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

        this.hemi = new THREE.HemisphereLight('#cfdcff', '#4a2f5e', 0.65);
        this.sun = new THREE.DirectionalLight('#fff0d9', 1.75);
        this.sun.position.set(-300, 700, 400);
        this.scene.add(this.hemi, this.sun);
        this.lamp = new THREE.PointLight('#19e68c', 0, 420, 1.2);
        this.scene.add(this.lamp);

        this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), floorMaterial);
        this.floor.renderOrder = 1; // after everything standing on it, so hidden floor is never shaded
        this.scene.add(this.floor);

        this.enemyMaterial = characterMaterial({ vertexColors: true });
        this.kinds = {};
        for (const [emoji, parts] of Object.entries(M.MODELS))
            this.kinds[emoji] = this.instanced(M.model(parts()), this.enemyMaterial, MAX_KIND);
        this.officeMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.5 });

        // Soft sprites lying on the floor: shadows, rings marking the true hitboxes, dust
        this.dot = M.softDot();
        const sprite = (map, order, max, options) => {
            const mesh = this.instanced(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
                new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, ...options }), max);
            mesh.renderOrder = order;
            return mesh;
        };
        const glowing = { blending: THREE.AdditiveBlending };
        this.shadows = sprite(this.dot, 1, MAX_KIND * 2, { color: '#000000', opacity: 0.85 });
        this.discs   = sprite(M.thinRing(), 2, MAX_KIND, glowing);
        this.glows   = sprite(this.dot, 3, 120, glowing);
        this.beams   = this.instanced(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2), beamMaterial, 16);
        this.beams.renderOrder = 3;
        this.confetti = this.instanced(M.box(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 300);
        this.ghosts = this.instanced(M.ball(1, 16), new THREE.MeshBasicMaterial(
            { transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }), 16);
        this.puffs = []; // dust kicked up by running and landing
        this.motes = Array.from({ length: 46 }, () => ({ x: Math.random() - 0.5, z: Math.random() - 0.5, h: Math.random(), seed: Math.random() * 100 }));

        this.staffMaterial = characterMaterial({ vertexColors: true, color: '#a3a9c4' }); // duller than the enemies
        this.staff = M.COWORKERS.map(look => this.instanced(M.coworker(look), this.staffMaterial, 12));

        this.batches = [...Object.values(this.kinds), this.shadows, this.discs, this.glows, this.beams, this.confetti, this.ghosts, ...this.staff];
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
        this.parade = Object.keys(M.MODELS).filter(emoji => emoji !== '🙋' && emoji !== '📨').flatMap(emoji => [0, 1, 2].map(() =>
            ({ type: emoji === '📞' ? 'call' : emoji === '📅' ? 'meeting' : 'email', emoji, size: emoji === '📅' ? 24 : 12 })));
        this.parade.sort(() => Math.random() - 0.5);
        const behindMenu = () => {
            if (window.View3D !== this) return;
            requestAnimationFrame(behindMenu);
            const menu = !gameRunning && MENUS.some(id => document.getElementById(id).style.display !== 'none');
            if (menu !== this.idle) {
                this.idle = menu;
                gameArea.classList.toggle('idle', menu);
                if (menu) { this.zoom = 0; Sky.resting = 'dusk'; }
            }
            if (menu) { Sky.update(16); this.render(); }
        };
        requestAnimationFrame(behindMenu);
    }

    // Behind the menus: the office chases the player around the room, forever
    playIdle(now) {
        const lap = now / 2600;
        const at = a => ({ x: this.W / 2 + Math.cos(a) * this.W * 0.39, y: this.H / 2 + Math.sin(a) * this.H * 0.37 });
        this.me = at(lap);
        this.motion = this.facing = { x: -Math.sin(lap), y: Math.cos(lap) };
        this.parade.forEach((e, i) => {
            const p = at(lap - 0.55 - i * 0.17);
            e.x = p.x - e.size / 2 + Math.sin(i * 7) * 16;
            e.y = p.y - e.size / 2 + Math.cos(i * 11) * 16;
        });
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
        this.faceTexture = M.canvasTexture(512, 512);
        const material = characterMaterial({ vertexColors: true, roughness: 0.32 });
        this.player = new THREE.Group();   // position, lean
        this.player.rotation.order = 'YXZ';
        this.stretch = new THREE.Group();  // turned to the direction of travel, then scaled
        this.head = new THREE.Group();     // turned back, tilted toward the camera
        const skull = this.skull = new THREE.Mesh(M.playerHead(), material);
        const face = this.face = new THREE.Mesh(
            new THREE.SphereGeometry(1.012, 28, 28, (Math.PI - FACE_ANGLE) / 2, FACE_ANGLE, (Math.PI - FACE_ANGLE) / 2, FACE_ANGLE),
            characterMaterial({ map: this.faceTexture, roughness: 0.3 }));
        this.hands = [-1, 1].map(side => Object.assign(new THREE.Mesh(M.playerHand(), material), { userData: { side } }));
        this.shoes = [-1, 1].map(side => Object.assign(new THREE.Mesh(M.playerShoe(), material), { userData: { side } }));
        this.head.add(skull, new THREE.Mesh(M.playerBody(), material), face, ...this.hands);
        this.stretch.add(this.head);
        this.player.add(this.stretch, ...this.shoes);

        // Never hidden behind a crowd: drawn last (hence "transparent"), over a cleared depth buffer
        this.player.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 11; } });
        skull.renderOrder = 10;
        face.renderOrder = 12;
        skull.onBeforeRender = renderer => { if (!this.onStage) renderer.clearDepth(); };
        this.scene.add(this.player);
    }

    buildBoss() {
        this.bossTexture = M.canvasTexture(512, 512);
        const trim = characterMaterial({ vertexColors: true });
        const paper = characterMaterial({ color: '#f5f1e6', roughness: 0.5 });
        const front = characterMaterial({ map: this.bossTexture, roughness: 0.5 });
        this.boss = new THREE.Group();
        this.bossBody = new THREE.Group();
        this.bossBody.add(new THREE.Mesh(M.soft(70, 70, 18, 5, 3), [paper, paper, paper, paper, front, paper]), new THREE.Mesh(M.bossTrim(), trim));
        this.bossLimbs = [-1, 1].flatMap(side => [
            Object.assign(new THREE.Mesh(M.bossLeg(), trim), { userData: { side, leg: true } }),
            Object.assign(new THREE.Mesh(M.bossArm(), trim), { userData: { side } })
        ]);
        this.boss.add(this.bossBody, ...this.bossLimbs);
        this.boss.visible = false;
        this.scene.add(this.boss);
    }

    paintBoss(day, stunned) {
        const key = day + stunned;
        if (this.bossKey === key) return;
        this.bossKey = key;
        const c = this.bossTexture.image.getContext('2d');
        c.setTransform(2, 0, 0, 2, 0, 0); // laid out on a 256 square
        c.fillStyle = '#fbf7ec'; c.fillRect(0, 0, 256, 256);
        c.fillStyle = '#e4dcc8'; // the days you have left
        for (let i = 0; i < 21; i++) { c.beginPath(); c.roundRect(22 + i % 7 * 31, 100 + Math.floor(i / 7) * 50, 24, 36, 5); c.fill(); }
        const red = c.createLinearGradient(0, 0, 0, 86);
        red.addColorStop(0, '#f2444c'); red.addColorStop(1, '#c01c30');
        c.fillStyle = red; c.fillRect(0, 0, 256, 84);
        c.fillStyle = 'rgba(70,0,10,0.3)'; c.fillRect(0, 84, 256, 5);
        c.font = '700 70px Fredoka, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = 'rgba(80,0,12,0.5)'; c.fillText(day, 128, 52);
        c.fillStyle = '#ffffff'; c.fillText(day, 128, 48);
        c.strokeStyle = c.fillStyle = '#1a0c0c'; c.lineWidth = 13; c.lineCap = 'round';
        const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
        const disc = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
        for (const side of [-1, 1]) {
            const x = 128 + side * 46;
            if (stunned) { line(x - 16, 126, x + 16, 158); line(x + 16, 126, x - 16, 158); continue; }
            disc(x, 148, 25, '#1a0c0c'); disc(x, 148, 21, '#ffffff');
            disc(x - side * 5, 150, 11, '#c01c30'); disc(x - side * 5, 150, 5, '#1a0c0c');
            line(x - side * 30, 136, x + side * 26, 110);
        }
        if (stunned) { c.beginPath(); c.arc(128, 208, 18, 0, 7); c.stroke(); }
        else {
            c.fillStyle = '#3a0a12'; c.beginPath(); c.roundRect(84, 190, 88, 36, 14); c.fill();
            c.fillStyle = '#ffffff';
            for (let i = 0; i < 5; i++) { c.beginPath(); c.roundRect(90 + i * 15.6, 194, 13, i % 4 ? 11 : 17, 3); c.roundRect(90 + i * 15.6, 213, 13, 9, 3); c.fill(); }
        }
        this.bossTexture.needsUpdate = true;
    }

    buildOffice() {
        if (this.office) {
            this.scene.remove(this.office);
            for (const { geometry, material } of this.office.children) {
                geometry.dispose();
                if (material === this.officeMaterial) continue;
                if (material.map !== this.dot) material.map.dispose();
                material.dispose();
            }
        }
        this.office = M.buildOffice(this.W, this.H, this.dot, this.officeMaterial);
        this.scene.add(this.office);
        if (this.atmosphere) {
            this.scene.remove(this.atmosphere);
            for (const { geometry } of this.atmosphere.children) geometry.dispose();
        }
        this.atmosphere = buildAtmosphere(this.W, this.H);
        this.scene.add(this.atmosphere);
    }

    setResolution() {
        this.renderer.setPixelRatio(this.pixelRatio);
        this.renderer.setSize(this.W, this.H, false);
        this.film.sceneTarget.samples = this.pixelRatio >= 2 ? 2 : 4; // sharp screens need less smoothing
        this.film.setSize(Math.round(this.W * this.pixelRatio), Math.round(this.H * this.pixelRatio));
    }

    resize() {
        this.W = gameArea.clientWidth;
        this.H = gameArea.clientHeight;
        this.setResolution();
        this.camera.aspect = this.W / this.H;
        this.floor.scale.set(this.W + 2400, 1, this.H + 2400);
        air.uHalf.value.set(this.W / 2, this.H / 2);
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

    // Looks at (x, height, z); tilt is measured from straight down
    aim(x, z, distance, tilt = CAMERA_TILT, height = 0) {
        this.camera.position.set(x, height + Math.cos(tilt) * distance, z + Math.sin(tilt) * distance);
        this.camera.lookAt(x, height, z);
        this.lean = (tilt - Math.PI / 2) * 0.67; // leans models back so their faces point at the camera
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

    reset() { this.shakeLeft = 0; this.deadFor = 0; this.puffs = []; }

    // The film before the first run; resolves when it is over or skipped
    playIntro() { return new Intro(this).play(); }

    // After death the game loop stops; keep drawing just long enough for the close-up, then rest
    playDeathScene() {
        this.deadFor = 0;
        const frame = () => {
            if (gameRunning || this.deadFor > 2200) return;
            FX.update(16);
            Sky.update(16);
            this.render();
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    // A shadow shrinks and slides away from its owner as the owner leaves the ground
    shadow(x, z, size, height = 0) {
        const s = size * (1 + height / 160) * Math.max(0.25, 1 - height / 260);
        this.put(this.shadows, x + 3 + height * 0.35, 0.5, z - 1 - height * 0.4, 0, 0, 0, s * 1.2, 1, s * 0.95);
    }

    puff(x, z, size, spread = 8) {
        if (REDUCED_MOTION || this.puffs.length > 50) return;
        this.puffs.push({ x: x + (Math.random() - 0.5) * spread, z: z + (Math.random() - 0.5) * spread, size, life: 420 });
    }

    // Turned to face the camera
    billboard(mesh, x, y, z, size, color) {
        this.euler.set(Math.PI / 2, 0, 0);
        this.matrix.compose(this.position.set(x, y, z), this.rotation.setFromEuler(this.euler).premultiply(this.camera.quaternion), this.size.setScalar(size));
        if (mesh.count >= mesh.instanceMatrix.count) return;
        mesh.setMatrixAt(mesh.count, this.matrix);
        mesh.setColorAt(mesh.count++, color);
    }

    // Dust puffs, and motes drifting through the light
    drawAir(now, dt) {
        for (const p of this.puffs) {
            p.life -= dt;
            const k = Math.max(0, p.life / 420), s = p.size * (1.7 - k);
            this.billboard(this.glows, p.x, 5 + (1 - k) * 12, p.z, s, this.color.set('#8fa0d8').multiplyScalar(k * 0.3));
        }
        this.puffs = this.puffs.filter(p => p.life > 0);
        if (REDUCED_MOTION) return;
        for (const m of this.motes) {
            const t = now / 1000 + m.seed, s = 3 + (m.seed % 3);
            this.billboard(this.glows, m.x * this.W + Math.sin(t * 0.21) * 60, 30 + m.h * 110, m.z * this.H + Math.cos(t * 0.17) * 50, s,
                this.color.set('#9fb4ff').multiplyScalar(0.16 + 0.14 * Math.sin(t * 0.9)));
        }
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

        this.me = { x: playerPos.x + 5, y: playerPos.y + 5 };
        this.motion = wobble;
        this.facing = heading;
        if (this.idle) this.playIdle(REDUCED_MOTION ? 0 : now);

        const stress = this.idle ? 0 : Heart.stress();
        const rampaging = currentElapsedMs < rampageUntil;
        this.tint.copy(COOL).lerp(HOT, Math.min(1, stress * 1.1));
        // Sunrise outshines the alarm: you made it
        this.glory = (this.glory || 0) + ((gameRunning && Sky.mood() === 'dawn' ? 1 : 0) - (this.glory || 0)) * Math.min(1, dt / 400);
        this.tint.lerp(GOLD, this.glory * 0.8);
        if (rampaging) this.tint.copy(COFFEE);
        this.rimLight(0.7);
        beamMaterial.uniforms.uTime.value = REDUCED_MOTION ? 0 : now / 1000 % 1000;

        this.moveCamera(dt);
        this.light(now);
        this.drawFloor(now, stress);
        this.clear();
        this.drawEnemies(now);
        this.drawEffects();
        this.drawPlayer(now, rampaging);
        this.drawAir(now, dt);
        const party = gameRunning && Sky.mood() === 'dawn', watching = party || rampaging || stress > 0.6 || clutchLeft > 0 || (!gameRunning && !this.idle);
        this.attention = (this.attention || 0) + ((watching ? 1 : 0) - (this.attention || 0)) * 0.08;
        this.drawStaff(now, party);
        this.present(dt, stress);
    }

    rimLight(strength) { rim.value.copy(this.tint).lerp(MOON, 0.55).multiplyScalar(strength); }

    clear() { for (const m of this.batches) m.count = 0; }

    // Uploads what was placed and puts it on screen
    present(dt, stress) {
        for (const m of this.batches) {
            m.instanceMatrix.needsUpdate = true;
            if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
        if (!this.useFilm) { this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.camera); return; }
        const u = this.film.finish.uniforms, focus = this.project(this.me.x, this.me.y, 20);
        u.uFocus.value.set(focus.x / this.W, 1 - focus.y / this.H);
        u.uKick.value = this.shakeLeft > 0 ? this.shakeSize / 10 * this.shakeLeft / 260 : 0;
        this.drain = (this.drain || 0) + ((clutchLeft > 0 ? 1 : 0) - (this.drain || 0)) * Math.min(1, dt / 90);
        u.uDrain.value = this.drain;
        u.uShade.value.copy(floorMaterial.uniforms.uSkyLow.value).lerp(this.tint, 0.4 * stress);
        u.uSeed.value = REDUCED_MOTION ? 0 : this.lastTime % 1000;
        this.film.render(this.scene, this.camera);
    }

    // Sky, lamps and screens for this moment of the run
    light(now) {
        const sky = Sky.now, { power, lightning } = Sky;
        const flicker = power < 0.9 ? 0.6 + 0.4 * Math.sin(now / 23) * Math.sin(now / 61) : 1;
        air.uHdr.value = this.useFilm ? 1.9 : 1;
        updateAtmosphere(Sky, this.camera, REDUCED_MOTION ? 40 : now / 1000 % 3600);
        this.atmosphere.userData.slices.visible = this.useFilm;
        this.sun.color.setRGB(...sky.light);
        this.sun.intensity = sky.lightPower * (0.55 + 0.45 * power) + lightning * 1.1;
        this.hemi.color.setRGB(...sky.light).lerp(WHITE, 0.4);
        this.hemi.intensity = sky.ambient * (0.6 + 0.4 * power) + lightning * 0.8;
        this.scene.background.setRGB(...sky.low).multiplyScalar(0.035);
        this.officeMaterial.color.setScalar(0.3 + 0.7 * power);
        const { screens, glows } = this.office.userData;
        screens.color.setScalar((0.06 + 0.94 * power) * flicker * (this.useFilm ? 1.35 : 1));
        glows.opacity = 0.45 * power * flicker;
        glows.color.copy(WHITE);
        floorMaterial.uniforms.uPower.value = power;
        floorMaterial.uniforms.uSkyLow.value.setRGB(...sky.low);
        floorMaterial.uniforms.uSkyLight.value.setRGB(...sky.light);
    }

    // Coworkers type away, turn around when it gets loud, and celebrate what is worth celebrating
    drawStaff(now, party, emptySeat = -1) {
        this.office.userData.seats.forEach(({ x, z, turn }, i) => {
            if (i === emptySeat) return;
            const t = REDUCED_MOTION ? i : now / 1000 + i * 1.7;
            const hop = party ? Math.abs(Math.sin(t * 5)) * 13 : 0;
            const turnBack = Math.max(0, Math.min(1, this.attention * 1.5 - (i % 5) * 0.12)); // not all at once
            const typing = (1 - turnBack) * Math.sin(t * 9) * 0.6;
            this.put(this.staff[i % this.staff.length], x, hop + typing, z, 0, turn + Math.PI * (1 - turnBack) + Math.sin(t * 0.7) * 0.12, Math.sin(t * (party ? 5 : 1.1)) * (party ? 0.12 : 0.03), 1);
        });
    }

    moveCamera(dt) {
        const px = this.me.x - this.W / 2, pz = this.me.y - this.H / 2;
        if (!gameRunning) this.deadFor += dt;
        const closeUp = !REDUCED_MOTION && (clutchLeft > 0 || !gameRunning) && !this.idle;
        this.zoom += ((closeUp ? 1 : 0) - this.zoom) * Math.min(1, dt / (closeUp ? 130 : 90));
        this.cine += ((this.idle ? 1 : 0) - this.cine) * (REDUCED_MOTION ? 1 : Math.min(1, dt / (this.idle ? 600 : 260)));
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
        // Behind the menus the camera sits low and sways; during a run it leans in a little with every heartbeat
        const { cine } = this, sway = REDUCED_MOTION ? 0 : Math.sin(this.lastTime / 6500) * 110 * cine;
        const beat = REDUCED_MOTION || this.idle ? 0 : 0.007 * Heart.pulse * Heart.stress();
        const distance = (this.home.distance + (close - this.home.distance) * z) * (1 - 0.2 * cine) * (1 - beat);
        const tilt = CAMERA_TILT + (MENU_TILT - CAMERA_TILT) * cine + 0.42 * z * (1 - cine);
        this.aim(x + sway, zz, distance, tilt, 105 * cine + 12 * z);
    }

    drawFloor(now, stress) {
        const u = floorMaterial.uniforms;
        u.uPlayer.value.set(this.me.x - this.W / 2, this.me.y - this.H / 2);
        u.uBeat.value = Heart.phase;
        u.uPulse.value = REDUCED_MOTION ? 0 : Heart.pulse;
        u.uStress.value = REDUCED_MOTION ? stress * 0.3 : stress;
        u.uTint.value.copy(this.tint);
        u.uGlitch.value = currentElapsedMs < wifiUntil && !REDUCED_MOTION ? 1 : 0;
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

        for (const e of this.idle ? this.parade : enemies) {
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
            let rx = this.lean, ry = 0, rz = 0, sx = s, sy = s;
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
            this.shadow(x, z, s * 1.25, Math.max(0, y - s * 0.62));
            this.put(this.discs, x, 1, z, 0, 0, 0, e.size * 1.5, 1, e.size * 1.5, this.color.set(buffering ? '#2f5cb8' : hot ? '#ff4a2a' : '#8a3f66'));
            if (e.state === 'charge') this.put(this.glows, x, 2, z, 0, 0, 0, s * 2.6, 1, s * 2.6, this.color.set('#8a1c0c'));
            if (e.state === 'lock') {
                const final = e.stateUntil - currentElapsedMs <= 250;
                this.put(this.beams, x, 1, z, 0, -e.aim, 0, 264, 1, final ? 24 : 13, this.color.set(final ? '#ff3030' : '#a02a30'));
            }
        }
        if (helperPos && !this.idle) {
            const hop = Math.abs(Math.sin(now / 130)) * 12;
            this.put(this.kinds['🙋'], helperPos.x + 10 - this.W / 2, 26 + hop, helperPos.y + 10 - this.H / 2, this.lean * 0.7, 0, Math.sin(now / 130) * 0.15, 38);
            this.shadow(helperPos.x + 10 - this.W / 2, helperPos.y + 16 - this.H / 2, 42, hop);
        }
    }

    drawBoss(e, x, z, now) {
        const stunned = currentElapsedMs < (e.stunnedUntil || 0);
        this.paintBoss(DAYS[dayIndex][0], stunned);
        const still = stunned || currentElapsedMs < wifiUntil;
        const step = still ? 0 : now / 170;
        const fall = Math.max(0, 1 - (now - e.born) / 450); // drops in from above
        const stomp = Math.abs(Math.sin(step));
        if (fall === 0 && !e.landed) { // hits the carpet
            e.landed = true;
            FX.ring(e.x + e.size / 2, e.y + e.size / 2, 190, '#ff3040');
            FX.shake(9);
            for (let i = 0; i < 14; i++) this.puff(x, z, 34, 110);
        }
        this.boss.visible = true;
        this.boss.position.set(x, 22 + stomp * 8 + fall * fall * 700, z);
        this.boss.rotation.set(this.lean * 0.75, 0, stunned ? Math.sin(now / 60) * 0.25 : Math.sin(step) * 0.14);
        this.bossBody.position.y = 34;
        this.bossBody.scale.set(1.06 - stomp * 0.1, 0.94 + stomp * 0.1, 1);
        for (const limb of this.bossLimbs) {
            const { side, leg } = limb.userData, swing = Math.sin(step) * side;
            if (leg) limb.position.set(side * 17, -8 + Math.max(0, swing) * 9, 2);
            else { limb.position.set(side * 42, 30 + swing * 6, 6); limb.rotation.set(-0.5 + swing * 0.6, 0, side * 0.55); }
        }
        this.shadow(x, z + 6, 120, fall * fall * 400 + stomp * 8);
        this.put(this.discs, x, 1, z, 0, 0, 0, e.size * 1.3, 1, e.size * 1.3, this.color.set('#ff3040'));
    }

    drawEffects() {
        for (const b of FX.bits) {
            const k = b.life / b.max;
            this.put(this.confetti, b.x - this.W / 2, 2 + b.h, b.y - this.H / 2, b.life / 90, b.life / 130, 0, b.size * 1.3 * k, b.size * 0.5 * k, b.size * 1.3 * k, this.color.set(b.color));
        }
        for (const f of FX.flyers) {
            const s = (f.size + 9) * 1.15 * Math.min(1, f.life / 250);
            const spin = (f.max - f.life) / 90;
            this.shadow(f.x - this.W / 2, f.y - this.H / 2, s, f.h);
            this.put(this.kinds[f.emoji], f.x - this.W / 2, 14 + f.h, f.y - this.H / 2, spin, spin * 0.7, spin * 0.4, s);
        }
    }

    setFace(face) {
        if (this.paintedFace === face) return;
        this.paintedFace = face;
        paintFace(this.faceTexture.image.getContext('2d'), face);
        this.faceTexture.needsUpdate = true;
    }

    drawPlayer(now, rampaging) {
        this.setFace(this.idle ? '😬' : playerFace);
        const { motion, facing } = this, alive = gameRunning || this.idle;
        const x = this.me.x - this.W / 2, z = this.me.y - this.H / 2;
        const radius = rampaging ? 24 : 12;
        this.playerRadius = (this.playerRadius || 12) + (radius - (this.playerRadius || 12)) * 0.2;
        const r = this.playerRadius;
        const speed = Math.min(1.5, Math.hypot(motion.x, motion.y));
        const run = now / 55;
        const hop = alive ? Math.abs(Math.sin(run)) * 5 * speed : 0;

        // Knocked off their feet: up, around, and flat on the back
        const fallen = alive ? 0 : Math.min(1, this.deadFor / 650);
        const toss = Math.sin(fallen * Math.PI) * 55;

        this.player.position.set(x, r * (0.3 + 1.93 * Math.cos(this.lean)) + hop + toss, z - r * 0.35);
        this.shadow(x, z + r * 0.5, r * 3.4, hop + toss);
        if (alive && speed > 0.45 && now - (this.lastPuff || 0) > 45) { this.lastPuff = now; this.puff(x, z + r, 15); }
        this.player.scale.setScalar(r);
        const lean = REDUCED_MOTION ? 0 : 0.26;
        this.player.rotation.set(motion.y * lean - fallen * Math.PI * 2, 0, -motion.x * lean);

        const yaw = Math.atan2(motion.x, motion.y);
        const stretch = REDUCED_MOTION ? 0 : Math.min(0.28, speed * 0.16);
        this.stretch.rotation.y = yaw;
        this.stretch.scale.set(1 - stretch * 0.4, 1 - stretch * 0.4, 1 + stretch);
        this.head.rotation.set(0, -yaw, 0);
        this.head.rotateX(this.lean);
        this.head.rotateY(motion.x * 0.18);
        const stride = side => Math.sin(run + (side > 0 ? Math.PI : 0)) * speed;
        for (const shoe of this.shoes) {
            const { side } = shoe.userData, swing = stride(side);
            shoe.position.set(side * 0.36 + facing.x * swing * 0.5, -1.93 * Math.cos(this.lean) - 0.1 + Math.max(0, swing) * 0.35, -1.93 * Math.sin(this.lean) - 0.12 + facing.y * swing * 0.5);
            shoe.rotation.set(-swing * 0.4, speed > 0.2 ? Math.max(-1.2, Math.min(1.2, motion.x)) : side * 0.25, 0);
        }
        // Arms pump while running, wave in a rampage, and go up in a panic
        const up = rampaging || clutchLeft > 0 || !alive;
        for (const hand of this.hands) {
            const { side } = hand.userData, swing = stride(-side);
            hand.position.set(side * (up ? 1.16 : 0.84), up ? -0.45 + Math.sin(now / 50 + side) * 0.12 : -1.42 + Math.abs(swing) * 0.2, 0.1 + swing * 0.5);
            hand.rotation.set(up ? Math.PI : -swing * 0.6, 0, side * (up ? -0.5 : 0.35));
        }

        const safe = currentElapsedMs < invincibleUntil || isDashing;
        this.lamp.color.copy(this.tint);
        this.lamp.position.set(x, 130, z - 30);
        this.lamp.intensity = 170 + Heart.pulse * 200 * Heart.stress();
        if (rampaging) this.put(this.glows, x, 2, z, 0, 0, 0, 150 + Heart.pulse * 30, 1, 150 + Heart.pulse * 30, this.color.set('#9a4a08'));
        this.put(this.discs, x, 1.2, z, 0, 0, 0, safe ? 58 : 17, 1, safe ? 58 : 17, this.color.set(safe ? '#36d6ff' : '#ffffff'));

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

    // The film pass is the first thing to go, then sharpness: drop them when frames stay over ~45fps budget for a second
    adaptQuality(frameMs) {
        if (frameMs > 250) return; // paused or hidden, not slow
        this.frames++;
        if (frameMs > 22) this.slowFrames++;
        if (this.frames < 60) return;
        if (this.slowFrames > 30 && this.useFilm) this.useFilm = false;
        else if (this.slowFrames > 30 && this.pixelRatio > 1) {
            this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
            this.setResolution();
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
