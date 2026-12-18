// 3D view of the game (Three.js). Draws the state owned by game.js and fx.js; contains no game rules.
// If WebGL is missing, or the page is opened with ?2d, window.View3D stays unset and game.js draws in 2D.
//
// One world unit = one game pixel. Game (x, y) maps to world (x - W/2, height, y - H/2).
//
// Cost control: every enemy kind is one InstancedMesh (one draw call), the floor is one shader, and shadows and glows
// are soft sprites (no shadow maps). If frames run long, the film pass goes first, then resolution.

import * as THREE from './vendor/three.min.js';
import * as M from './models3d.js';
import * as N from './nursery3d.js';
import * as P from './pitch3d.js';
import * as S from './shop3d.js';
import * as F from './forest3d.js';
import * as W from './wedding3d.js';
import * as C from './ward3d.js';
import * as Q from './memory3d.js';
import * as D from './desert3d.js';
import { AIR_GLSL, Film, air, buildAtmosphere, updateAtmosphere } from './atmosphere3d.js';
import { Intro } from './intro3d.js';
import { Ending } from './ending3d.js';
import { FirstSteps, Night } from './night3d.js';
import { Kickoff, LastKick } from './match3d.js';
import { TheShop, TheSong } from './song3d.js';
import { DeepTime, TheFire } from './fire3d.js';
import { ThePaper, TheSpeech } from './speech3d.js';
import { TheGarden, VisitingHours } from './ride3d.js';
import { HerHand, Milk } from './name3d.js';
import { Homecoming, LowBattery } from './carry3d.js';
import { HomeRoom } from './home3d.js';
import { LineUp } from './wardrobe3d.js';
import { MAX_RINGS, floorFor, floorUniforms } from './floor3d.js';

const CAMERA_TILT = 0.5;   // radians away from straight down
const MENU_TILT   = 1.3;   // the low camera behind the menus, where the windows show
const MENUS       = ['authScreen', 'gameInstructions', 'homeScreen'];
const MAX_KIND    = 260;   // instances per enemy kind (200 enemies + reply-all rings + flyers)
const COOL = new THREE.Color('#19e68c'), HOT = new THREE.Color('#ff2b3d'), COFFEE = new THREE.Color('#ff9a2e'), MOON = new THREE.Color('#9fc0ff'), WHITE = new THREE.Color('#ffffff'), GOLD = new THREE.Color('#ffc23d'), CALM = new THREE.Color('#9db8e0');

// ===== WHAT EACH LEVEL IS MADE OF =====
// By theme.key. build: the set; toys: models by emoji; body, cuffs, head: the player; staff: people around; kid: the child as it is by then;
// rider: somebody who matters, sitting (father in the wheelchair, mother in her chair); pack: the robot in the player's arms;
// boss: { body, arm, leg, paint, face: { w, h, y, z }, part? }; Enter, Goal: films
const SETS = {
    office: { build: M.buildOffice, toys: M.MODELS, body: M.playerBody, staff: M.COWORKERS, Goal: Ending },
    nursery: { build: N.buildNursery, toys: N.TOYS, body: N.pajamas, cuffs: ['#7fa8d9', '#d9e8fa'], staff: M.COWORKERS, Enter: Night, Goal: FirstSteps,
        boss: { body: N.diaper, arm: N.chubbyArm, leg: N.chubbyLeg, paint: 'paintDiaper', face: { w: 64, h: 64, y: 4, z: 18.8 } } },
    sunday: { build: P.build, toys: P.TOYS, body: P.kit, cuffs: ['#e23744', '#ffffff'], staff: P.FANS, kid: P.KID, Enter: Kickoff, Goal: LastKick,
        boss: { body: P.phone, arm: P.phoneArm, leg: P.phoneLeg, paint: P.paintPhone, face: { w: 54, h: 92, y: 10, z: 6.2 } } },
    shop: { build: S.build, toys: S.TOYS, body: S.cardigan, cuffs: ['#3f6b62', '#f4ead6'], head: () => M.playerHead(0.4), staff: M.COWORKERS, kid: S.KID, Enter: TheShop, Goal: TheSong,
        boss: { body: S.metronome, arm: S.metronomeArm, leg: S.metronomeLeg, paint: 'paintScowl', face: { w: 62, h: 62, y: -2, z: 23, tilt: -0.14 }, part: S.pendulum } },
    wedding: { build: W.build, toys: W.TOYS, body: W.tuxedo, cuffs: ['#23283c', '#ffffff'], head: () => M.playerHead(0.6), staff: W.GUESTS, company: true, kid: W.KID, Enter: ThePaper, Goal: TheSpeech,
        boss: { body: W.cake, arm: W.cakeArm, leg: W.cakeLeg, paint: 'paintCake', face: { w: 62, h: 50, y: 2, z: 49 }, armAt: [56, 10, 8] } },
    ward: { build: C.build, toys: C.TOYS, body: C.hoodie, cuffs: ['#5f6f8f', '#546383'], head: () => M.playerHead(0.65), staff: W.GUESTS, company: true, rider: { chair: C.wheelchair, joy: () => C.father('joy'), calm: () => C.father('calm') }, Enter: VisitingHours, Goal: TheGarden,
        boss: { body: C.bill, arm: C.billArm, leg: C.billLeg, paint: C.paintBill, face: { w: 70, h: 106, y: 12, z: 2.6 } } },
    memory: { build: Q.build, toys: Q.TOYS, body: Q.body, cuffs: ['#3f6b62', '#f4ead6'], head: () => M.playerHead(0.82), staff: M.COWORKERS, rider: { joy: () => Q.mother('joy'), calm: () => Q.mother('calm'), hold: () => Q.mother('hold') }, Enter: Milk, Goal: HerHand,
        boss: { body: Q.clock, arm: Q.clockArm, leg: Q.clockLeg, paint: 'paintClock', face: { w: 46, h: 46, y: 66, z: 21 }, part: Q.clockBob, partAt: [0, 24, 18] } },
    desert: { build: D.build, toys: D.TOYS, body: D.poncho, cuffs: ['#d0703a', '#f2d49a'], head: D.dustyHead, staff: M.COWORKERS, pack: true, Enter: LowBattery, Goal: Homecoming,
        boss: { body: D.magnet, arm: D.magnetArm, leg: D.magnetLeg, paint: 'paintMagnet', face: { w: 60, h: 60, y: 28, z: 15.5 }, armAt: [54, 22, 4] } },
    forest: { build: F.build, toys: F.TOYS, body: F.hide, cuffs: ['#7a4a24', '#c9a06a'], head: F.wildHead, staff: F.ANCESTORS, company: true, kid: F.KID, torch: true, Enter: DeepTime, Goal: TheFire,
        boss: { body: F.rex, arm: F.rexArm, leg: F.rexLeg, paint: 'paintNothing', face: { w: 1, h: 1, y: 0, z: -20 }, armAt: [20, 14, 26] } }
};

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
    '😴': { mouth: 'smile', happy: true }, '🫣': { mouth: 'scream', wide: true, sweat: true }, '🤪': { mouth: 'tongue', crazy: true }, '💀': { mouth: 'flat', dead: true },
    // For the intro film
    tired: { mouth: 'flat', lids: true }, moved: { mouth: 'smile', happy: true },
    startled: { mouth: 'teeth', wide: true, look: 13 }, resolved: { mouth: 'smirk', firm: true }, unsure: { mouth: 'flat', look: -11, worried: true }
};
const FACE_ANGLE = 1.9; // how far the decal wraps around the head, in radians
function paintFace(ctx, emoji, look = M.LOOK) {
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
        if (face.happy) { ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x, y + (emoji === '😴' ? -6 : 12), 25, emoji === '😴' ? 0.35 : Math.PI + 0.35, emoji === '😴' ? Math.PI - 0.35 : -0.35); ctx.stroke(); continue; }
        const r = face.crazy ? (side < 0 ? 38 : 23) : face.wide ? 35 : 27;
        disc(x, y + 2, r + 3, r * 1.15 + 3, 'rgba(120,70,0,0.35)');
        disc(x, y, r, r * 1.15, '#ffffff');
        const px = x + (face.look ?? (face.crazy ? side * 8 : -side * 3)), pr = r * (face.wide ? 0.42 : 0.62);
        disc(px, y + 2, pr, pr * 1.15, '#21140a');
        disc(px + pr * 0.35, y - pr * 0.4, pr * 0.34, pr * 0.34, '#ffffff');
        disc(px - pr * 0.3, y + pr * 0.5, pr * 0.16, pr * 0.16, 'rgba(255,255,255,0.8)');
        if (face.lids) {
            ctx.fillStyle = '#' + new THREE.Color(look.skin).multiplyScalar(0.86).getHexString();
            ctx.beginPath(); ctx.ellipse(x, y, r + 4, r * 1.15 + 4, 0, Math.PI, 0); ctx.fill();
            line([x - r - 2, y], [x + r + 2, y]);
        }
        else if (face.firm) line([x - 26, y - 36 + side * 11], [x + 26, y - 36 - side * 11]);
        else if (face.wide || face.worried) line([x - 22, y - 50 - side * 9], [x + 22, y - 50 + side * 9]);
        else if (!face.crazy) line([x - 18, y - 46 + side * 2], [x + 18, y - 46 - side * 2]);
    }
    if (look.freckles && !face.dead) for (const side of [-1, 1]) for (const [x, y] of [[62, 22], [80, 8], [96, 26], [76, 34], [108, 12]]) disc(side * x, y, 4.5, 'rgba(150,70,30,0.45)');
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

        this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), floorFor(1));
        this.floor.renderOrder = 1; // after everything standing on it, so hidden floor is never shaded
        this.scene.add(this.floor);

        this.enemyMaterial = characterMaterial({ vertexColors: true });
        this.kinds = {}; // built when their level first appears (dressSet)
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
        this.glows   = sprite(this.dot, 3, 170, glowing);
        this.beams   = this.instanced(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2), beamMaterial, 16);
        this.beams.renderOrder = 3;
        this.confetti = this.instanced(M.box(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), 300);
        this.ghosts = this.instanced(M.ball(1, 16), new THREE.MeshBasicMaterial(
            { transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }), 16);
        this.puffs = []; // dust kicked up by running and landing
        this.motes = Array.from({ length: 46 }, () => ({ x: Math.random() - 0.5, z: Math.random() - 0.5, h: Math.random(), seed: Math.random() * 100 }));

        this.staffMaterial = characterMaterial({ vertexColors: true, color: '#a3a9c4' }); // duller than the enemies
        this.staffSets = {};

        // Somebody else's earlier run, beside yours
        this.shade = new THREE.Mesh(M.model([M.part(M.ball(1, 20), '#ffffff', [0, 0, 0]), M.part(M.soft(1.1, 0.95, 0.8, 0.3, 3), '#ffffff', [0, -1.3, 0]), ...[-1, 1].flatMap(x => [M.part(M.ball(0.24, 10), '#ffffff', [x * 0.84, -1.3, 0.1]), M.part(M.ball(0.3, 10), '#ffffff', [x * 0.36, -1.95, 0.1])])]),
            characterMaterial({ color: '#7fb4ff', emissive: '#3a6fe8', transparent: true, opacity: 0.66 }));
        this.shade.renderOrder = 8;
        this.shade.visible = false;
        this.scene.add(this.shade);

        this.props = [this.shadows, this.discs, this.glows, this.beams, this.confetti, this.ghosts];
        this.buildPlayer();
        this.buildEyes();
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
            const home = menu && document.getElementById('homeScreen').style.display !== 'none';
            if (home) { this.lens(); (this.homeRoom ??= new HomeRoom(this)).render(performance.now()); }
            else if (this.homeRoom?.open) this.homeRoom.leave();
            if (menu && !home) { Sky.update(16); this.render(); }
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
        M.setLook(Progress.data.look?.id);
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
        this.suit = new THREE.Mesh(M.playerBody(), material); // geometry follows the level
        this.outfits = { head: { office: skull.geometry }, body: { office: this.suit.geometry }, hand: {} };
        this.torch = new THREE.Mesh(F.torch(), material);
        this.torch.visible = false;
        this.babies = Object.fromEntries(['happy', 'calm', 'cry'].map(mood => [mood, new THREE.Mesh(N.baby(mood), material)]));
        this.baby = new THREE.Group(); // in the carrier, or wherever a film puts it
        this.baby.rotation.order = 'YXZ';
        this.baby.add(...Object.values(this.babies));
        this.head.add(skull, this.suit, face, ...this.hands, this.baby, this.torch);
        this.stretch.add(this.head);
        this.player.add(this.stretch, ...this.shoes);

        // Never hidden behind a crowd: drawn last (hence "transparent"), over a cleared depth buffer
        this.player.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.renderOrder = 11; } });
        skull.renderOrder = 10;
        face.renderOrder = 12;
        skull.onBeforeRender = renderer => { if (!this.onStage) renderer.clearDepth(); };
        this.scene.add(this.player);

        // The child, older on every level. Arms separate, so they can be thrown up
        this.kid = new THREE.Group();
        this.kid.rotation.order = 'YXZ';
        this.kidBody = new THREE.Mesh(M.child(), material);
        this.kidArms = [-1, 1].map(side => Object.assign(new THREE.Mesh(M.childArm(), material), { userData: { side } }));
        this.kid.add(this.kidBody, ...this.kidArms);
        this.kid.traverse(o => { o.renderOrder = 9; });
        this.kid.visible = false;
        this.scene.add(this.kid);
        this.kidAt = { x: 0, z: 0, yaw: 0 };
        this.riders = {}; // by theme.key, built when first needed

        this.pack = new THREE.Group();
        this.packEyes = new THREE.Mesh(THREE.mergeGeometries([-4, 4].map(x => M.part(M.box(3, 5, 1), '#ffffff', [x, 23, 12.4]))), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }));
        this.pack.add(new THREE.Mesh(N.helperBot(), material), this.packEyes);
        this.pack.scale.setScalar(0.036);
        this.pack.position.set(0, -2.02, 0.98);
        this.pack.traverse(o => { o.renderOrder = 11; });
        this.packEyes.renderOrder = 12;
        this.pack.visible = false;
        this.head.add(this.pack);
    }

    // Through your own eyes: your hands, and whatever this level puts in them. Fixed to the camera,
    // drawn last over a cleared depth buffer so they never sink into a wall or an enemy
    buildEyes() {
        const material = this.skull.material;
        this.eye = 0;                  // 0 = camera above, 1 = through the player's eyes
        this.eyeYaw = 0;               // the yaw shown, a little behind eyeYaw (game.js)
        this.eyeRig = new THREE.Group();
        this.eyeRig.visible = false;
        const mesh = (geometry, order = 31) => Object.assign(new THREE.Mesh(geometry, material), { renderOrder: order, frustumCulled: false });
        this.eyeHands = [-1, 1].map(side => Object.assign(mesh(this.hands[0].geometry, side < 0 ? 30 : 31), { userData: { side } }));
        this.eyeHands[0].onBeforeRender = renderer => renderer.clearDepth();
        this.eyeTorch = mesh(this.torch.geometry);
        this.eyeBaby = mesh(this.babies.happy.geometry);
        this.eyePack = new THREE.Group();
        this.eyePack.add(mesh(this.pack.children[0].geometry), Object.assign(new THREE.Mesh(this.packEyes.geometry, this.packEyes.material), { renderOrder: 32, frustumCulled: false }));
        this.eyeRig.add(...this.eyeHands, this.eyeTorch, this.eyeBaby, this.eyePack);
        this.camera.add(this.eyeRig);
        this.scene.add(this.camera);
        this.eyeAt = new THREE.Vector3();
        this.eyeTurn = new THREE.Quaternion();
        this.eyeEuler = new THREE.Euler(0, 0, 0, 'YXZ');
        this.eyeFrom = new THREE.Vector3();
        this.eyeFromTurn = new THREE.Quaternion();
    }

    // The wardrobe's stage (wardrobe3d.js), on a canvas of its own
    lineUp(canvas) { return new LineUp(canvas, paintFace, FACE_ANGLE, REDUCED_MOTION); }

    // The clothes of this level, on the look the player chose
    dressOutfit() {
        const set = SETS[theme.key], { key } = theme;
        this.suit.geometry = this.outfits.body[key] ??= set.body();
        this.skull.geometry = this.outfits.head[key] ??= set.head ? set.head() : this.outfits.head.office;
        for (const hand of this.hands) hand.geometry = this.outfits.hand[key] ??= M.playerHand(...(set.cuffs || []));
    }

    // Another look (wardrobe.js): the player and the family are built again in its skin and hair
    setLook(id) {
        const look = M.LOOKS.find(l => l.id === id) || M.LOOKS[0];
        if (M.LOOK.id === look.id) return;
        M.setLook(look.id);
        const old = new Set([...Object.values(this.outfits).flatMap(Object.values), ...Object.values(this.babies).map(b => b.geometry), ...Object.values(this.kidFaces || {})]);
        this.outfits = { head: { office: M.playerHead() }, body: { office: M.playerBody() }, hand: {} };
        if (this.set) this.dressOutfit(); else { this.skull.geometry = this.outfits.head.office; this.suit.geometry = this.outfits.body.office; }
        for (const [mood, mesh] of Object.entries(this.babies)) mesh.geometry = N.baby(mood);
        if (this.kidLook) {
            const { shirt } = this.kidLook;
            this.kidFaces = { smile: M.child(shirt), flat: M.child(shirt, 'flat') };
            this.kidBody.geometry = this.kidFaces.smile;
            for (const arm of this.kidArms) { old.add(arm.geometry); arm.geometry = M.childArm(shirt); }
        }
        for (const group of Object.values(this.riders)) { this.scene.remove(group); group.traverse(o => o.isMesh && old.add(o.geometry)); }
        this.riders = {};
        if (this.homeRoom) { if (this.homeRoom.open) this.homeRoom.leave(); this.scene.remove(this.homeRoom.set); this.homeRoom = null; }
        this.paintedFace = null;
        for (const g of old) g.dispose();
    }

    // Field of view (degrees) and near plane; films and the Home room use the defaults
    lens(fov = 38, near = 10) {
        if (Math.abs(this.camera.fov - fov) < 0.01 && this.camera.near === near) return;
        this.camera.fov = fov;
        this.camera.near = near;
        this.camera.updateProjectionMatrix();
    }

    // Everything that differs between levels and isn't part of the set itself
    dressSet() {
        const set = this.set = SETS[theme.key], { key } = theme;
        for (const [emoji, parts] of Object.entries(set.toys)) this.kinds[emoji] ??= this.instanced(M.model(parts()), this.enemyMaterial, MAX_KIND);
        this.staff = this.staffSets[key] ??= set.staff.map(look => this.instanced(M.coworker(look), this.staffMaterial, 26));
        this.staffMaterial.color.set(set.company ? '#e9e2e6' : '#a3a9c4'); // company may be seen; coworkers stay in the background
        this.batches = [...Object.values(this.kinds), ...this.props, ...Object.values(this.staffSets).flat()];
        this.dressOutfit();
        this.floor.material = floorFor(theme.room);
        air.uRoom.value = theme.room;
        air.uDream.value = key === 'sunday' ? 1 : 0;
        if (set.kid && this.kidLook !== set.kid) {
            this.kidLook = set.kid;
            this.kidFaces = { smile: M.child(set.kid.shirt), flat: M.child(set.kid.shirt, 'flat') };
            for (const arm of this.kidArms) arm.geometry = M.childArm(set.kid.shirt);
        }
        this.kid.visible = false;
        this.kidAt = { x: 40, z: 40, yaw: 0 };
        if (set.rider && !this.riders[key]) {
            const group = this.riders[key] = new THREE.Group();
            for (const [name, make] of Object.entries(set.rider)) group.add(Object.assign(new THREE.Mesh(make(), this.suit.material), { name, renderOrder: 11 }));
            this.scene.add(group);
        }
        for (const group of Object.values(this.riders)) group.visible = false;
        this.pack.visible = false;
        this.riderYaw = 0;
        this.fade = 0;
    }

    // Father or mother. x, z: where the chair stands; mood: 'joy' or 'calm'; size: their unit, about a head's radius
    placeRider({ x, z, yaw = 0, mood = 'calm', size = 13, lift = 0, tilt = 0, roll = 0 }) {
        const group = this.riders[theme.key];
        group.visible = true;
        for (const mesh of group.children) mesh.visible = mesh.name === 'chair' || mesh.name === mood;
        group.position.set(x, lift, z);
        group.rotation.set(tilt, yaw, roll);
        group.scale.setScalar(size);
        this.shadow(x, z, size * 4.2, lift);
    }

    drawRider(now, dt) {
        if (!this.set.rider) return;
        const laugh = REDUCED_MOTION ? 0 : Math.max(0, 1 - (COMBO_WINDOW - (comboUntil - currentElapsedMs)) / 900), x = this.me.x - this.W / 2, z = this.me.y - this.H / 2;
        if (theme.key === 'memory') { // she stays in her chair, and looks up when something comes back to her
            const { chair } = this.office.userData.marks, knows = laugh > 0 || (gameRunning && weeksSurvived > 0);
            this.placeRider({ ...chair, yaw: autopilot ? -0.6 : Math.atan2(x - chair.x, z - chair.z) * 0.6, mood: knows && !autopilot ? 'joy' : 'calm', size: 13.5, lift: laugh * Math.abs(Math.sin(now / 120)) * 3 });
            return;
        }
        const turn = Math.atan2(this.facing.x, this.facing.y), rolling = Math.min(1, Math.hypot(this.motion.x, this.motion.y));
        this.riderYaw += Math.atan2(Math.sin(turn - this.riderYaw), Math.cos(turn - this.riderYaw)) * Math.min(1, dt / 70);
        const gap = gameRunning ? 25 : 25 + Math.min(60, this.deadFor / 14); // when you drop, it rolls on a little, and he looks back
        this.placeRider({ x: x + Math.sin(this.riderYaw) * gap, z: z + Math.cos(this.riderYaw) * gap, yaw: gameRunning ? this.riderYaw : this.riderYaw + Math.min(2.6, this.deadFor / 260), mood: gameRunning && !autopilot && (laugh > 0 || rolling > 0.5 && Math.sin(now / 1700) > 0.2) ? 'joy' : 'calm',
            size: 7.6, tilt: this.lean * 0.5, lift: laugh * 5 + Math.abs(Math.sin(now / 45)) * 0.8 * rolling, roll: -this.motion.x * 0.06 });
    }

    // The robot, carried the way you once carried somebody else. charge: 0 … 1
    carryPack(charge, shown = true) {
        this.pack.visible = shown;
        if (!shown) return;
        const t = REDUCED_MOTION ? 0 : performance.now() / 1000, flicker = charge > 0.98 ? 1 : 0.12 + 0.88 * charge * (0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 3.1));
        this.packEyes.material.color.set('#8fd0ff').multiplyScalar(0.1 + 1.7 * flicker);
        for (const hand of this.hands) { const { side } = hand.userData; hand.position.set(side * 0.66, -1.42, 1.12); hand.rotation.set(-1.5, 0, side * 0.6); }
    }

    // x, z: feet; arms 0 (down) … 1 (up); reach: 0 … 1, both hands out in front, close together; run: 0 … 1
    placeKid({ x, z, yaw = 0, y = 0, lift = 0, arms = 0, reach = 0, wave = 0, roll = 0, pitch = 0, run = 0, mood = 'smile', size = this.set.kid.size }) {
        const t = REDUCED_MOTION ? 0 : performance.now() / 1000, hop = run * Math.abs(Math.sin(t * 17)) * size * 0.42;
        this.kid.visible = true;
        this.kidBody.geometry = this.kidFaces[mood];
        this.kid.scale.setScalar(size);
        this.kid.position.set(x, y + size * 2.12 + lift + hop, z);
        this.kid.rotation.set(pitch + run * 0.16, yaw, roll + run * Math.sin(t * 17) * 0.1);
        for (const arm of this.kidArms) {
            const { side } = arm.userData, flap = wave * Math.sin(t * 15) * 0.16;
            arm.position.set(side * 0.5, -1.08, 0.06);
            const rx = 0.5 * arms + run * Math.sin(t * 17) * side * 0.9, rz = -side * (2.75 - 2.0 * arms + flap);
            arm.rotation.set(rx + (1.3 - rx) * reach, 0, rz + (side * 0.3 - rz) * reach);
        }
        if (y < 100) this.shadow(x, z, size * 2.7, lift + hop);
    }

    // Level 3: plays beside you, and sits down to wait when it isn't you playing. Level 4: listens by the piano
    drawKid(now, dt) {
        if (!this.set.kid || theme.key === 'forest') { this.kid.visible = false; return; }
        const me = { x: this.me.x - this.W / 2, z: this.me.y - this.H / 2 }, at = this.kidAt, laugh = Math.max(0, 1 - (COMBO_WINDOW - (comboUntil - currentElapsedMs)) / 800);
        if (theme.key === 'wedding') { // dancing with somebody who looks very happy
            const { stage } = this.office.userData.marks, spin = REDUCED_MOTION ? 0.4 : now / 900, step = REDUCED_MOTION ? 0 : Math.abs(Math.sin(now / 260 * Math.PI / 2)), away = this.calm > 0.5;
            const cx = stage.x, cz = stage.z - 34;
            this.placeKid({ x: cx + Math.cos(spin) * 17, z: cz + Math.sin(spin) * 10, mood: away ? 'flat' : 'smile', yaw: away ? Math.atan2(me.x - cx, me.z - cz) : Math.atan2(-Math.cos(spin), -Math.sin(spin)), arms: Math.max(0.35, laugh), wave: laugh, lift: step * 4 + laugh * 6 });
            this.put(this.staff[1], cx - Math.cos(spin) * 17, step * 4 - 8, cz - Math.sin(spin) * 10, 0, Math.atan2(Math.cos(spin), Math.sin(spin)), 0, 1);
            return;
        }
        if (theme.key === 'shop') {
            const { piano } = this.office.userData.marks, beat = REDUCED_MOTION ? 0 : Math.abs(Math.sin(now / 260));
            this.placeKid({ x: piano.x + 104, z: piano.z + 62, mood: this.calm > 0.5 ? 'flat' : 'smile', yaw: this.calm > 0.5 ? Math.PI - 0.4 : Math.atan2(me.x - piano.x - 104, me.z - piano.z - 62), arms: laugh, wave: laugh, lift: (1 - this.calm) * beat * (1.5 + 9 * laugh) });
            return;
        }
        const waiting = autopilot || !gameRunning, goal = waiting ? { x: Math.sign(me.x || 1) * (this.W / 2 + 22), z: Math.max(-this.H / 2 + 30, Math.min(this.H / 2 - 30, at.z)) }
            : { x: me.x - this.facing.x * 44 + this.facing.y * 26, z: me.z - this.facing.y * 44 - this.facing.x * 26 + 6 };
        const dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz), step = Math.min(far, Math.max(0, far - 8) * dt / 170);
        if (far > 1) { at.x += dx / far * step; at.z += dz / far * step; }
        const run = Math.min(1, step / dt * 5), turn = run > 0.1 ? Math.atan2(dx, dz) : waiting ? Math.atan2(me.x - at.x, me.z - at.z) : 0;
        at.yaw += Math.atan2(Math.sin(turn - at.yaw), Math.cos(turn - at.yaw)) * Math.min(1, dt / 90);
        this.placeKid({ x: at.x, z: at.z, yaw: at.yaw, run, mood: waiting ? 'flat' : 'smile', pitch: this.lean * 0.5 * Math.cos(at.yaw), arms: waiting ? 0 : Math.max(0.35 * run, laugh), wave: laugh, size: this.set.kid.size * 0.82, lift: waiting && run < 0.1 ? -5 : laugh * Math.abs(Math.sin(now / 90)) * 9 });
    }

    // What the player wears, and where the baby is: 'carrier', 'floor' or null
    dressPlayer(mood, where = mood && 'carrier') {
        this.baby.visible = !!mood;
        if (!mood) return;
        for (const [name, mesh] of Object.entries(this.babies)) mesh.visible = name === mood;
        const parent = where === 'carrier' ? this.head : this.scene;
        if (this.baby.parent !== parent) parent.add(this.baby);
        if (where !== 'carrier') return;
        this.baby.position.set(0, -1.2, 0.98);
        this.baby.rotation.set(0, 0, 0);
        this.baby.scale.setScalar(0.44);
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
        this.bossSkins = { office: { parts: [...this.bossBody.children], leg: M.bossLeg(), arm: M.bossArm() } };
        this.bossTrim = trim;
        this.boss.add(this.bossBody, ...this.bossLimbs);
        this.boss.visible = false;
        this.scene.add(this.boss);
    }

    bossSkin() {
        const { key } = theme;
        if (this.bossSkins[key]) return this.bossSkins[key];
        const { body, arm, leg, face, part, partAt = [0, -24, 30], armAt } = SETS[key].boss;
        const front = new THREE.Mesh(new THREE.PlaneGeometry(face.w, face.h), characterMaterial({ map: this.bossTexture, transparent: true, depthWrite: false, roughness: 0.5 }));
        front.position.set(0, face.y, face.z);
        front.rotation.x = face.tilt || 0;
        front.renderOrder = 5;
        const parts = [new THREE.Mesh(body(), this.bossTrim), front], swing = part && new THREE.Mesh(part(), this.bossTrim);
        if (swing) { swing.position.set(...partAt); parts.push(swing); }
        this.bossBody.add(...parts);
        return this.bossSkins[key] = { parts, swing, arm: arm(), leg: leg(), armAt };
    }

    paintBoss(day, stunned) {
        const key = day + stunned + theme.key;
        if (this.bossKey === key) return;
        this.bossKey = key;
        const c = this.bossTexture.image.getContext('2d');
        c.setTransform(2, 0, 0, 2, 0, 0); // laid out on a 256 square
        const paint = SETS[theme.key].boss?.paint;
        if (paint) {
            c.clearRect(0, 0, 256, 256);
            if (typeof paint === 'string') this[paint](c, day, stunned); else paint(c, day, stunned);
            this.bossTexture.needsUpdate = true;
            return;
        }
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

    paintNothing() {}

    paintCake(c, stage, stunned) { this.paintDiaper(c, stage, stunned, { label: '#e0407a', ink: '#4a2030', iris: '#e0407a' }); }

    paintMagnet(c, stage, stunned) { this.paintDiaper(c, stage, stunned, { label: '#ffffff', halo: '#5a1410', ink: '#2a0c0a', iris: '#3a6ae0' }); }

    // A dial that has lost its hands, and is not angry, only empty
    paintClock(c, stage, stunned) {
        c.font = '700 46px Fredoka, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#8f7f86'; c.fillText(stage, 128, 196, 200);
        c.strokeStyle = '#5a4a52'; c.lineCap = 'round'; c.lineWidth = 11;
        for (const side of [-1, 1]) { c.beginPath(); if (stunned) c.arc(128 + side * 44, 104, 17, 0, 7); else { c.ellipse(128 + side * 44, 104, 20, 27, 0, 0, 7); c.fillStyle = '#5a4a52'; c.fill(); } c.stroke(); }
        c.beginPath(); c.ellipse(128, 156, 12, 9, 0, 0, 7); c.stroke();
    }

    paintScowl(c, stage, stunned) { this.paintDiaper(c, stage, stunned, { label: '#7a2f12', ink: '#2a140a', iris: '#c01c30' }); }

    paintDiaper(c, stage, stunned, { label = '#e2447a', halo = '#ffffff', ink = '#3a2a1a', iris = '#7a9a1e' } = {}) {
        c.lineCap = c.lineJoin = 'round';
        c.font = '700 54px Fredoka, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.strokeStyle = halo; c.lineWidth = 12; c.strokeText(stage, 128, 48, 236);
        c.fillStyle = label; c.fillText(stage, 128, 48, 236);
        const disc = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
        const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
        c.strokeStyle = ink; c.lineWidth = 12;
        for (const side of [-1, 1]) {
            const x = 128 + side * 46;
            if (stunned) { line(x - 16, 106, x + 16, 138); line(x + 16, 106, x - 16, 138); continue; }
            disc(x, 124, 27, ink); disc(x, 124, 22, '#ffffff');
            disc(x - side * 5, 127, 11, iris); disc(x - side * 5, 127, 5, '#1a1408');
            line(x - side * 30, 112, x + side * 26, 86);
        }
        c.beginPath();
        if (stunned) c.arc(128, 190, 16, 0, 7); else [0, 1, 2, 3, 4, 5, 6].forEach(i => c.lineTo(80 + i * 16, 186 + (i % 2 ? -9 : 9)));
        c.stroke();
    }

    // The set for the current level
    buildOffice() {
        if (this.office) {
            this.scene.remove(this.office);
            for (const { geometry, material } of this.office.children) {
                geometry.dispose();
                if (material === this.officeMaterial) continue;
                if (material.map !== this.dot) material.map?.dispose();
                material.dispose();
            }
        }
        this.dressSet();
        this.office = this.set.build(this.W, this.H, this.dot, this.officeMaterial);
        this.scene.add(this.office);
        if (this.atmosphere) {
            this.scene.remove(this.atmosphere);
            for (const { geometry } of this.atmosphere.children) geometry.dispose();
        }
        this.atmosphere = buildAtmosphere(this.W, this.H, theme.room);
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
    // Through the eyes, what is at your own feet shows high in the middle, and what is behind you not at all
    project(x, y, height = 0) {
        const v = new THREE.Vector3(x - this.W / 2, height, y - this.H / 2);
        if (this.eye > 0.5) {
            if (Math.hypot(v.x - this.camera.position.x, v.z - this.camera.position.z) < 45) return { x: this.W / 2, y: this.H * 0.3, mine: true };
            if (v.clone().applyMatrix4(this.camera.matrixWorldInverse).z > -20) return { x: -1e4, y: -1e4, hidden: true };
        }
        v.project(this.camera);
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

    // The goal of a level is reached; `kind` is a key of theme.endings. Plays its film
    // and resolves with its key frame and captions, for the moment after (ceremony.js)
    async playGoal(kind) {
        const film = new this.set.Goal(this, kind);
        film.keepStill = true;
        await film.play();
        return { still: film.still, captions: film.captions };
    }

    // Opens the level that `level` already says it is
    playEnter() { this.buildOffice(); return new this.set.Enter(this).play(); }

    // After death the game loop stops; keep drawing just long enough for the close-up, then rest
    playDeathScene() {
        this.deadFor = 0;
        const frame = () => {
            if (gameRunning || this.deadFor > 2200 || this.idle || this.homeRoom?.open) return;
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
        this.glory = (this.glory || 0) + ((gameRunning && weeksSurvived > 0 && dayIndex < 0 ? 1 : 0) - (this.glory || 0)) * Math.min(1, dt / 400);
        this.tint.lerp(GOLD, this.glory * 0.8);
        this.calm = (this.calm || 0) + ((gameRunning && autopilot ? 1 : 0) - (this.calm || 0)) * Math.min(1, dt / 250);
        this.tint.lerp(CALM, this.calm * 0.85);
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
        this.drawShade(now);
        this.drawKid(now, dt);
        this.drawRider(now, dt);
        this.drawAir(now, dt);
        const party = gameRunning && weeksSurvived > 0 && dayIndex < 0, watching = party || rampaging || stress > 0.6 || clutchLeft > 0 || (!gameRunning && !this.idle);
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
        // The quiet house loses its color, and every near miss brings some back
        if (theme.fades && gameRunning && !Sky.hold) {
            const remembering = comboUntil - currentElapsedMs > COMBO_WINDOW - 500 || weeksSurvived > 0;
            this.fade = Math.max(0, Math.min(1, (this.fade || 0) + (remembering ? -dt / 900 : dt / 9000)));
        }
        u.uDrain.value = Math.max(this.drain, (this.fade || 0) * 0.94);
        u.uShade.value.copy(floorUniforms.uSkyLow.value).lerp(this.tint, 0.4 * stress);
        u.uSeed.value = REDUCED_MOTION ? 0 : this.lastTime % 1000;
        this.film.render(this.scene, this.camera);
    }

    // Sky, lamps and screens for this moment of the run
    light(now) {
        const sky = Sky.now, { power, lightning } = Sky;
        const flicker = power < 0.9 ? 0.6 + 0.4 * Math.sin(now / 23) * Math.sin(now / 61) : 1;
        air.uHdr.value = this.useFilm ? 1.9 : 1;
        updateAtmosphere(Sky, this.camera, REDUCED_MOTION ? 40 : now / 1000 % 3600);
        this.atmosphere.userData.slices.visible = this.useFilm && !['sunday', 'desert'].includes(theme.key);
        this.sun.color.setRGB(...sky.light);
        this.sun.intensity = sky.lightPower * (0.55 + 0.45 * power) + lightning * 1.1;
        this.hemi.color.setRGB(...sky.light).lerp(WHITE, 0.4);
        this.hemi.intensity = sky.ambient * (0.6 + 0.4 * power) + lightning * 0.8;
        this.scene.background.setRGB(...sky.low).multiplyScalar(0.035);
        this.officeMaterial.color.setScalar(0.3 + 0.7 * power);
        const { screens, glows, imagined, lamps } = this.office.userData;
        if (imagined) imagined.scale.y = Math.max(0.001, air.uDream.value);
        for (const lamp of lamps || []) lamp.color.setScalar(0.22 + Math.min(1.1, power * 1.1));
        screens.color.setScalar((0.06 + 0.94 * power) * flicker * (this.useFilm ? 1.35 : 1) * (this.office.userData.photoLight || 1));
        glows.opacity = 0.45 * power * flicker;
        glows.color.copy(WHITE);
        floorUniforms.uPower.value = power;
        floorUniforms.uSkyLow.value.setRGB(...sky.low);
        floorUniforms.uSkyLight.value.setRGB(...sky.light);
    }

    // Time handed to the AI is paid for by what is around: coworkers are gone and their desks go dark,
    // or (level 2) snapshots of the baby's firsts turn back into undeveloped film, one by one
    seatTaken(i) {
        const { seats, deskLights } = this.office.userData, seat = seats[i];
        const gone = !this.fullHouse && seat.rank < Math.floor((aiMs - levelAiMs) / 21000 * seats.length * 1.2 + 0.2);
        const here = aiMs === 0 || this.fullHouse ? 1 : seat.here + ((gone ? 0 : 1) - seat.here) * 0.06;
        if (Math.abs(here - seat.here) < 0.001) return seat.here;
        seat.here = here;
        for (const { mesh, full, perDesk, dark = 0 } of deskLights) {
            const { color } = mesh.geometry.attributes, from = seat.desk * perDesk * 3;
            for (let n = from; n < from + perDesk * 3; n++) color.array[n] = full[n] * Math.max(dark, here * 1.05 - 0.05);
            color.needsUpdate = true;
        }
        return here;
    }

    // People: coworkers type away and turn around when it gets loud; fans watch and do the wave;
    // ancestors sit by their fires, which the time held on lights one after another
    drawStaff(now, party, emptySeat = -1) {
        const person = (i, ...place) => this.put(this.staff[i % this.staff.length], ...place);
        this.office.userData.seats.forEach((seat, i) => {
            const { x, z, y = 0, turn, photo, lamp, fire, watch } = seat;
            if (fire) return this.drawFire(seat, i, now, person);
            const here = this.seatTaken(i);
            if (i === emptySeat || here < 0.02 || photo || lamp) return;
            if (theme.key === 'sunday' && air.uDream.value < 0.9) return; // nobody in the stands until somebody imagines them
            const t = REDUCED_MOTION ? i : now / 1000 + i * 1.7;
            const wave = watch && !REDUCED_MOTION ? Math.max(0, Math.sin(x * 0.011 - now / 620)) ** 14 * 15 : 0;
            const hop = party || (watch && comboUntil - currentElapsedMs > COMBO_WINDOW - 700) ? Math.abs(Math.sin(t * 5)) * 13 : wave;
            const turnBack = watch ? 1 : Math.max(0, Math.min(1, this.attention * 1.5 - (i % 5) * 0.12)); // not all at once
            const typing = (1 - turnBack) * Math.sin(t * 9) * 0.6;
            person(i, x, y + hop + typing, z, 0, turn + Math.PI * (1 - turnBack) + Math.sin(t * 0.7) * 0.12, Math.sin(t * (party ? 5 : 1.1)) * (party ? 0.12 : 0.03), here);
        });
    }

    drawFire(seat, i, now, person) {
        const progress = this.fires ?? (gameRunning ? levelMs() / theme.goal : 1);
        seat.lit = (seat.lit || 0) + ((progress >= seat.lights ? 1 : 0) - (seat.lit || 0)) * 0.05;
        if (seat.lit < 0.02) return;
        this.flame(seat.x, 9, seat.z, 30 * seat.lit, now + i * 377);
        this.put(this.glows, seat.x, 1.7, seat.z + 8, 0, 0, 0, 250 * seat.lit, 1, 190 * seat.lit, this.color.set('#ff7a2a').multiplyScalar(0.55 * seat.lit));
        seat.people.forEach(({ dx, dz, turn }, n) => person(i * 2 + n, seat.x + dx, -22 + Math.sin(now / 900 + i + n) * 0.6, seat.z + dz, 0, turn, 0, seat.lit));
    }

    // Fire, as a stack of soft lights that never sit still
    flame(x, y, z, size, now) {
        const t = REDUCED_MOTION ? 0 : now / 1000;
        for (const [k, color, height] of [[1.15, '#8a3406', 0.12], [0.8, '#e86a10', 0.22], [0.56, '#ff9a24', 0.5], [0.34, '#ffb83a', 0.68], [0.42, '#ffe39a', 0.2]]) {
            const flick = 1 + 0.14 * Math.sin(t * 13 + k * 9) + 0.08 * Math.sin(t * 29 + k * 4);
            this.billboard(this.glows, x + Math.sin(t * 7 + k * 5) * size * 0.07, y + size * height * flick, z, size * k * flick, this.color.set(color).multiplyScalar(this.useFilm ? 1.15 : 0.9));
        }
    }

    moveCamera(dt) {
        const px = this.me.x - this.W / 2, pz = this.me.y - this.H / 2;
        if (!gameRunning) this.deadFor += dt;
        const want = eyeView && gameRunning && !this.idle ? 1 : 0;
        this.eye = REDUCED_MOTION ? want : this.eye + Math.sign(want - this.eye) * Math.min(Math.abs(want - this.eye), dt / (want ? 420 : 300)); // eased in lookThroughEyes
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
        this.lookThroughEyes(dt);
    }

    // Dives from above into the player's head and back out: position and turn blend, the lens widens
    lookThroughEyes(dt) {
        const k = this.eye * this.eye * (3 - 2 * this.eye);
        this.eyeRig.visible = k > 0.55;
        this.player.visible = k < 0.5;
        if (k === 0) { this.lens(); return; }
        const now = this.lastTime, run = now / 55, speed = Math.min(1.5, Math.hypot(this.motion.x, this.motion.y)), still = REDUCED_MOTION;
        const turn = Math.atan2(Math.sin(eyeYaw - this.eyeYaw), Math.cos(eyeYaw - this.eyeYaw));
        this.eyeYaw += turn * Math.min(1, dt / 45);
        const yaw = this.eyeYaw, fx = Math.sin(yaw), fz = -Math.cos(yaw);
        const side = this.motion.x * Math.cos(yaw) + this.motion.y * Math.sin(yaw); // stepping aside
        const bob = still ? 0 : Math.abs(Math.sin(run)) * 1.7 * speed, sway = still ? 0 : Math.sin(run) * 0.9 * speed;
        const kick = still ? 0 : (isDashing ? 1 : 0) + (currentElapsedMs < rampageUntil ? 0.35 : 0);
        this.eyeKick = (this.eyeKick || 0) + (kick - (this.eyeKick || 0)) * Math.min(1, dt / 70);
        const x = this.me.x - this.W / 2 + Math.cos(yaw) * sway - fx * 3, z = this.me.y - this.H / 2 + Math.sin(yaw) * sway - fz * 3;
        this.eyeAt.set(x, (theme.cart ? 36 : 27) + bob, z); // behind the chair you stand over his head
        const roll = still ? 0 : Math.max(-0.09, Math.min(0.09, -turn * 0.25 - side * 0.035));
        this.eyeRoll = (this.eyeRoll || 0) + (roll - (this.eyeRoll || 0)) * Math.min(1, dt / 120);
        const pitch = (theme.cart ? -0.27 : -0.2) - (clutchLeft > 0 ? 0.08 : 0) + (still ? 0 : Math.sin(run * 2) * 0.006 * speed);
        this.eyeTurn.setFromEuler(this.eyeEuler.set(pitch, -yaw, this.eyeRoll));
        if (this.shakeLeft > 0) this.eyeAt.y += (Math.random() - 0.5) * this.shakeSize * 0.5 * this.shakeLeft / 260;
        // Wide enough to see what comes from the side, without stretching the edges on a narrow screen
        const across = 2 * Math.atan(Math.tan(52 * Math.PI / 180) / this.camera.aspect) * 180 / Math.PI;
        const fov = Math.max(58, Math.min(92, across)) + this.eyeKick * 9 - (clutchLeft > 0 ? 6 : 0);
        this.eyeFrom.copy(this.camera.position);
        this.eyeFromTurn.copy(this.camera.quaternion);
        this.camera.position.lerpVectors(this.eyeFrom, this.eyeAt, k);
        this.camera.quaternion.slerpQuaternions(this.eyeFromTurn, this.eyeTurn, k);
        this.lens(38 + (fov - 38) * k, k > 0.8 ? 1.5 : 10);
        this.lean *= 1 - k;
        this.camera.updateMatrixWorld();
        this.moveHands(now, speed, run);
    }

    // Camera space: x right, y up, -z ahead. Hands at about half the size they have on the player, so they frame the view
    moveHands(now, speed, run) {
        const key = theme.key, still = REDUCED_MOTION, rampaging = currentElapsedMs < rampageUntil, panic = clutchLeft > 0;
        const up = rampaging || panic, carrying = key === 'nursery' || key === 'desert', torch = !!this.set.torch, kick = this.eyeKick;
        const narrow = Math.max(0.5, Math.min(1, this.camera.aspect / 1.5)); // an upright phone: closer together, a little smaller
        this.eyeRig.scale.setScalar(0.72 + 0.28 * narrow);
        for (const hand of this.eyeHands) {
            hand.geometry = this.hands[0].geometry;
            hand.scale.setScalar(6.2);
            const { side } = hand.userData, swing = still ? 0 : Math.sin(run + (side > 0 ? Math.PI : 0)) * speed;
            if (up) { // hands up: in a rampage they wave, in the last chance they shake
                const shake = still ? 0 : Math.sin(now / (panic ? 30 : 70) + side) * (panic ? 0.35 : 0.9);
                hand.position.set(side * 10.5 + shake, -3.2 + Math.abs(shake) * 0.3, -15);
                hand.rotation.set(0.45, 0, side * -0.3 + shake * 0.05);
            } else if (torch && side > 0) { // held high enough to see by
                hand.position.set(8 + swing * 0.2, -6.6 + Math.abs(swing) * 0.35, -14);
                hand.rotation.set(-1.25, 0, -0.25);
            } else if (theme.cart) { // both hands on the handles, the chair in front
                hand.position.set(side * 4.6, -8.2 + (still ? 0 : Math.sin(run * 2) * 0.08 * speed), -17);
                hand.rotation.set(-1.45, 0, side * 0.15);
            } else if (carrying) { // holding on from underneath
                hand.position.set(side * 4.4, -8.9 + (still ? 0 : Math.sin(run * 2) * 0.12 * speed), -13);
                hand.rotation.set(-1.2, 0, side * 0.9);
            } else { // pumping, reaching ahead on a dash
                hand.position.set(side * (8 - kick * 1.2), -8 + Math.max(0, swing) * 1.1 + kick * 1.6, -13.5 - swing * 1.8 - kick * 2.2);
                hand.rotation.set(-0.55 - swing * 0.45 - kick * 0.5, 0, side * 0.3);
            }
            hand.position.x *= narrow;
        }
        this.eyeTorch.visible = torch && !up;
        this.eyeFlame = null;
        if (this.eyeTorch.visible) {
            const hand = this.eyeHands[1].position;
            this.eyeTorch.position.set(hand.x + 0.15, hand.y + 1.2, hand.z - 0.3);
            this.eyeTorch.rotation.set(0.25, 0, -0.14);
            this.eyeTorch.scale.setScalar(6.2);
            this.camera.updateMatrixWorld(true);
            this.eyeFlame = this.eyeTorch.localToWorld(new THREE.Vector3(0, 1.06, 0)); // lit in drawPlayer, after the frame is cleared
        }
        // The baby faces you and looks up; the robot's eyes show its charge
        this.eyeBaby.visible = key === 'nursery';
        if (this.eyeBaby.visible) {
            const giggle = still ? 0 : Math.max(0, 1 - (COMBO_WINDOW - (comboUntil - currentElapsedMs)) / 700);
            this.eyeBaby.geometry = this.babies[autopilot ? 'calm' : 'happy'].geometry;
            this.eyeBaby.position.set(0, -8.3 + Math.abs(Math.sin(now / 60)) * 0.5 * giggle, -14.5);
            this.eyeBaby.rotation.set(-0.8, 0, autopilot || still ? 0 : Math.sin(now / 110) * (0.05 + 0.2 * giggle));
            this.eyeBaby.scale.setScalar(3.3);
        }
        this.eyePack.visible = key === 'desert';
        if (this.eyePack.visible) {
            this.eyePack.position.set(0, -10.2, -13.5);
            this.eyePack.rotation.set(-0.5, 0, 0);
            this.eyePack.scale.setScalar(0.23);
        }
    }

    // A small map of what is around you, ahead pointing up, and a red glow on the side something is close on.
    // Drawn on the text layer; only while looking through the eyes
    drawEyeHud(ctx) {
        const k = this.eye;
        if (k < 0.05 || !gameRunning) return;
        const yaw = this.eyeYaw, fx = Math.sin(yaw), fy = -Math.cos(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
        const px = playerPos.x + 5, py = playerPos.y + 5, half = Math.atan(Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect);
        const R = this.W < 600 ? 50 : 64, RANGE = 340, cx = this.W - R - 16, cy = 60 + R, s = R / RANGE;
        const local = (x, y) => { const dx = x - px, dy = y - py; return { a: dx * rx + dy * ry, b: dx * fx + dy * fy }; };
        ctx.save();
        ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(13, 15, 36, 0.8)';
        ctx.strokeStyle = 'rgba(150, 170, 255, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, R / 2, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(150, 170, 255, 0.12)'; ctx.stroke();
        const cone = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        cone.addColorStop(0, 'rgba(160, 200, 255, 0.28)'); cone.addColorStop(1, 'rgba(160, 200, 255, 0.04)');
        ctx.fillStyle = cone;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, -Math.PI / 2 - half, -Math.PI / 2 + half); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        // The walls of the room
        ctx.strokeStyle = 'rgba(200, 210, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        [[0, 0], [this.W, 0], [this.W, this.H], [0, this.H], [0, 0]].forEach(([x, y], i) => { const p = local(x, y); ctx[i ? 'lineTo' : 'moveTo'](cx + p.a * s, cy - p.b * s); });
        ctx.stroke();
        const blink = REDUCED_MOTION || Math.floor(this.lastTime / 170) % 2 === 0;
        const edges = { left: 0, right: 0, back: 0 };
        for (const e of enemies) {
            const p = local(e.x + e.size / 2, e.y + e.size / 2), d = Math.hypot(p.a, p.b), gap = d - (e.size + 10) / 2;
            const hot = e.type === 'deadline' && e.state !== 'wander', color = e.type === 'boss' ? '#ff3040' : hot ? (e.state === 'lock' && !blink ? '#ffffff' : '#ff4a2a') : e.type === 'deadline' ? '#ff7a5a' : e.type === 'replyall' ? '#ffb347' : '#ff9ec4';
            ctx.fillStyle = color;
            const size = Math.max(2.2, e.size * s * 0.75);
            if (e.type === 'boss') { ctx.fillRect(cx + p.a * s - size, cy - p.b * s - size, size * 2, size * 2); }
            else { ctx.beginPath(); ctx.arc(cx + p.a * s, cy - p.b * s, size, 0, Math.PI * 2); ctx.fill(); }
            if (e.state === 'lock') { // where it will charge
                const ax = Math.cos(e.aim), ay = Math.sin(e.aim);
                ctx.strokeStyle = color; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(cx + p.a * s, cy - p.b * s); ctx.lineTo(cx + (p.a + (ax * rx + ay * ry) * 264) * s, cy - (p.b + (ax * fx + ay * fy) * 264) * s); ctx.stroke();
            }
            const angle = Math.atan2(p.a, p.b), threat = Math.max(0, 1 - Math.max(0, gap) / 150) ** 2 * (e.type === 'boss' || hot ? 1.4 : 1);
            if (Math.abs(angle) < half * 0.92 || threat <= 0) continue; // in sight: no need to warn
            const where = Math.abs(angle) > 2.3 ? 'back' : angle < 0 ? 'left' : 'right';
            edges[where] = Math.max(edges[where], Math.min(1, threat));
        }
        if (helperPos) { const p = local(helperPos.x + 10, helperPos.y + 10); ctx.fillStyle = '#7cff6b'; ctx.beginPath(); ctx.arc(cx + p.a * s, cy - p.b * s, 3, 0, Math.PI * 2); ctx.fill(); }
        if (shade) { const p = local(shade.x, shade.y); ctx.fillStyle = '#7fb4ff'; ctx.beginPath(); ctx.arc(cx + p.a * s, cy - p.b * s, 3.5, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = k;
        ctx.fillStyle = '#ffffff'; // you, pointing ahead
        ctx.beginPath(); ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 4.5, cy + 4.5); ctx.lineTo(cx, cy + 2); ctx.lineTo(cx - 4.5, cy + 4.5); ctx.closePath(); ctx.fill();
        // Close behind or beside you: the edge of the picture glows on that side
        const glow = (x0, y0, x1, y1, amount) => {
            if (amount < 0.03) return;
            const g = ctx.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0, `rgba(255, 40, 50, ${0.55 * amount})`); g.addColorStop(1, 'rgba(255, 40, 50, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || this.W, Math.abs(y1 - y0) || this.H);
        };
        const depth = Math.min(140, this.W * 0.12);
        glow(0, 0, depth, 0, edges.left);
        glow(this.W, 0, this.W - depth, 0, edges.right);
        glow(0, this.H, 0, this.H - depth, edges.back);
        ctx.restore();
    }

    drawFloor(now, stress) {
        const u = floorUniforms;
        u.uPlayer.value.set(this.me.x - this.W / 2, this.me.y - this.H / 2);
        u.uBeat.value = Heart.phase;
        u.uPulse.value = REDUCED_MOTION ? 0 : Heart.pulse;
        u.uStress.value = REDUCED_MOTION ? stress * 0.3 : stress;
        u.uTint.value.copy(this.tint);
        const beat = REDUCED_MOTION ? 0 : this.tempo ?? (theme.beatMs && gameRunning ? levelMs() / theme.beatMs : 0); // a film sets its own
        u.uTempo.value.set(beat % 1, Math.floor(beat));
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

            const move = theme.moves[e.emoji];
            if (e.type === 'replyall') { ry = Math.atan2(e.xSpeed, e.ySpeed); rx = 0; rz = Math.sin(p * 2) * 0.25; }
            else if (move === 'drive') { // faces where it goes: crouches or winds up backwards, then strikes
                const back = e.state === 'lock' ? 9 + Math.sin(now / 16) * 3 : 0;
                ry = e.state === 'wander' ? Math.atan2(e.xSpeed, e.ySpeed) : Math.atan2(Math.cos(e.aim), Math.sin(e.aim));
                x -= Math.sin(ry) * back; z -= Math.cos(ry) * back;
                rx = this.lean * 0.4; rz = Math.sin(now / 40) * 0.06; y = s * 0.6 + (e.state === 'charge' ? Math.abs(Math.sin(now / 35)) * 4 : 0);
                sx = sy = s * (e.state === 'charge' ? 1.2 : 1.1);
            }
            else if (e.type === 'deadline') {
                if (e.state === 'lock') { rz = Math.sin(now / 14) * 0.35; y += Math.abs(Math.sin(now / 45)) * 7; }
                else if (e.state === 'charge') {
                    if (move === 'roll') { ry = Math.atan2(Math.cos(e.aim), Math.sin(e.aim)); rx = 0; rz = now / 45; } // flames trail behind
                    else rz = -now / 60 * (Math.cos(e.aim) < 0 ? -1 : 1);
                    sx = sy = s * 1.15;
                }
                else rz = Math.sin(p) * 0.15;
            }
            else if (move === 'swing') rz = Math.sin(p * 2.2) * 0.45;
            else if (move === 'bounce') { const b = Math.abs(Math.sin(p)); y += b * 7; sy = s * (0.85 + b * 0.25); sx = s * (1.1 - b * 0.15); }
            else if (move === 'leap') { const b = Math.max(0, Math.sin(p * 0.7)); y += b * 17; sy = s * (0.82 + b * 0.36); sx = s * (1.12 - b * 0.2); }
            else if (move === 'beat') { const b = Math.abs(Math.sin(now / 1000 * Math.PI * 1.1 + (e.seed > 5 ? 0.25 : 0))) ** 0.6; y += b * 9; sy = s * (0.8 + b * 0.26); sx = s * (1.14 - b * 0.18); rz = (e.seed % 2 - 1) * 0.2; } // all on the beat
            else if (move === 'drift') { ry = Math.sin(p * 0.35) * 0.7; y += 5 + Math.sin(p * 0.5) * 5; rz = Math.sin(p * 0.3) * 0.12; } // as if it had forgotten where it was going
            else if (move === 'whirl') { ry = Math.sin(p * 2.2) * 0.9; x += Math.sin(p * 1.3) * 6; sy = s * (1 + 0.12 * Math.sin(p * 3)); sx = s * (1 - 0.1 * Math.sin(p * 3)); }
            else if (move === 'shake') rz = Math.sin(now / 33 + e.seed) * 0.5 * Math.max(0, Math.sin(p * 0.6));
            else if (move === 'flip') { ry = Math.sin(p * 0.5) > 0.55 ? (p * 2.4) % (Math.PI * 2) : 0; y += Math.sin(p) * 3; }
            else if (move === 'stomp') { const b = Math.abs(Math.sin(p * 0.9)); y += b * 8; rz = (Math.cos(p * 0.9) > 0 ? 1 : -1) * b * 0.3; }
            else if (move === 'gallop') { y += Math.abs(Math.sin(p * 1.5)) * 8; rx += Math.cos(p * 3) * 0.16; ry = Math.sin(p * 0.4) * 0.6; }
            else if (move === 'fly') { y += 13 + Math.sin(p * 1.2) * 6; rz = Math.sin(now / 21 + e.seed) * 0.16; ry = Math.sin(p * 0.5) * 0.5; }
            else if (move === 'slither') { ry = Math.sin(p) * 0.7; x += Math.sin(p) * 5; sy = s * (1 + 0.1 * Math.sin(p * 2)); }
            else if (move === 'blare') { const b = Math.max(0, Math.sin(p * 0.5)) ** 4; sx = sy = s * (1 + 0.22 * b); rz = Math.sin(now / 24) * 0.12 * b; }
            else if (move === 'waddle') { rz = Math.sin(p * 1.3) * 0.3; ry = Math.sin(p * 0.65) * 0.4; y += Math.abs(Math.sin(p * 1.3)) * 4; }
            else if (move === 'buzz') { if (Math.sin(p * 0.5) > 0) rz = Math.sin(now / 18 + e.seed) * 0.3; } // vibrates in bursts
            else if (move === 'sway') { rz = Math.sin(p * 0.8) * 0.16; y += Math.abs(Math.sin(p * 0.8)) * 4; }
            else { ry = Math.sin(p * 0.7) * 0.5; y += Math.sin(p) * 2; }

            this.put(this.kinds[e.emoji], x, y, z, rx, ry, rz, sx, sy, s);
            const hot = e.type === 'deadline' || e.type === 'replyall';
            this.shadow(x, z, s * 1.25, Math.max(0, y - s * 0.62));
            this.put(this.discs, x, 1, z, 0, 0, 0, e.size * 1.5, 1, e.size * 1.5, this.color.set(buffering ? '#2f5cb8' : hot ? '#ff4a2a' : '#8a3f66'));
            if (e.state === 'charge' && (e.emoji === '☄️' || e.emoji === '🛰️')) this.flame(x, 6, z, s * 1.1, now);
            if (e.state === 'charge') this.put(this.glows, x, 2, z, 0, 0, 0, s * 2.6, 1, s * 2.6, this.color.set('#8a1c0c'));
            if (e.state === 'lock') {
                const final = e.stateUntil - currentElapsedMs <= 250;
                this.put(this.beams, x, 1, z, 0, -e.aim, 0, 264, 1, final ? 24 : 13, this.color.set(final ? '#ff3030' : '#a02a30'));
            }
        }
        if (helperPos && !this.idle) {
            const hop = Math.abs(Math.sin(now / 130)) * 12;
            this.put(this.kinds[theme.helper], helperPos.x + 10 - this.W / 2, 26 + hop, helperPos.y + 10 - this.H / 2, this.lean * 0.7, 0, Math.sin(now / 130) * 0.15, 38);
            this.shadow(helperPos.x + 10 - this.W / 2, helperPos.y + 16 - this.H / 2, 42, hop);
        }
    }

    drawBoss(e, x, z, now) {
        const stunned = currentElapsedMs < (e.stunnedUntil || 0), still0 = stunned || currentElapsedMs < wifiUntil || REDUCED_MOTION;
        const skin = this.bossSkin();
        this.paintBoss(theme.days[dayIndex]?.[0] ?? '', stunned);
        for (const [owner, { parts }] of Object.entries(this.bossSkins)) for (const part of parts) part.visible = owner === theme.key;
        if (skin.swing) skin.swing.rotation.z = still0 ? 0 : Math.sin(now / 1000 * Math.PI * (1 + dayIndex)) * 0.55;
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
            limb.geometry = skin[limb.userData.leg ? 'leg' : 'arm'];
            const { side, leg } = limb.userData, swing = Math.sin(step) * side;
            if (leg) limb.position.set(side * 17, -8 + Math.max(0, swing) * 9, 2);
            else if (skin.armAt) { limb.position.set(side * skin.armAt[0], skin.armAt[1] + swing * 3, skin.armAt[2]); limb.rotation.set(-0.9 + swing * 0.4, 0, side * 0.2); }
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

    // The rival, faint and blue, where that earlier run was at this moment
    drawShade(now) {
        const at = gameRunning ? shade : null; // game.js
        this.shade.visible = !!at;
        if (!at) { this.shadeWas = null; return; }
        const x = at.x - this.W / 2, z = at.y - this.H / 2, was = this.shadeWas || { x, z }, speed = Math.min(1, Math.hypot(x - was.x, z - was.z) / 3), hop = REDUCED_MOTION ? 0 : Math.abs(Math.sin(now / 55)) * 5 * speed;
        this.shadeWas = { x, z };
        this.shade.position.set(x, 12 * (0.3 + 1.93 * Math.cos(this.lean)) + hop, z - 4);
        this.shade.rotation.set(this.lean, 0, (was.x - x) * 0.03);
        this.shade.scale.setScalar(12);
        this.put(this.discs, x, 1.1, z, 0, 0, 0, 20, 1, 20, this.color.set('#4f8fff'));
        this.put(this.glows, x, 1.8, z, 0, 0, 0, 70, 1, 70, this.color.set('#1f4fb0'));
    }

    // In the right hand, wherever that is right now
    carryTorch(now, lit) {
        this.torch.visible = lit;
        if (!lit) return;
        const hand = this.hands[1];
        hand.position.set(1.12, -0.62, 0.35);
        hand.rotation.set(Math.PI, 0, -0.35);
        this.torch.position.set(1.16, -0.42, 0.4);
        this.torch.rotation.set(0.12, 0, -0.16);
        this.player.updateMatrixWorld(true);
        const tip = this.torch.localToWorld(new THREE.Vector3(0, 1.06, 0)), size = this.player.scale.x;
        this.flame(tip.x, tip.y - size * 0.12, tip.z, size * 1.5, now);
    }

    drawPlayer(now, rampaging) {
        this.setFace(this.idle ? '😬' : playerFace);
        const { motion, facing } = this, alive = gameRunning || this.idle;
        this.dressPlayer(theme.key !== 'nursery' ? null : autopilot && gameRunning ? 'calm' : 'happy', alive ? 'carrier' : 'floor');
        if (theme.key === 'nursery') {
            const giggle = REDUCED_MOTION ? 0 : Math.max(0, 1 - (COMBO_WINDOW - (comboUntil - currentElapsedMs)) / 700);
            if (alive) {
                this.baby.position.y += Math.abs(Math.sin(now / 60)) * 0.16 * giggle;
                this.baby.rotation.z = autopilot ? 0 : Math.sin(now / 110) * (0.06 + 0.22 * giggle);
            } else { // the parent is out cold; the baby is fine, and still laughing
                const k = Math.min(1, this.deadFor / 500), clap = Math.abs(Math.sin(now / 130)) * 4 * k;
                this.baby.position.set(this.me.x - this.W / 2 + 30 * k, 15 + Math.sin(k * Math.PI) * 18 + clap, this.me.y - this.H / 2 + 8 * k);
                this.baby.rotation.set(this.lean * 0.6, 0, Math.sin(now / 200) * 0.12);
                this.baby.scale.setScalar(7);
                this.shadow(this.me.x - this.W / 2 + 30 * k, this.me.y - this.H / 2 + 10, 22, clap);
            }
        }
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

        this.carryTorch(now, !!this.set.torch && alive);
        if (this.eyeRig.visible && this.eyeFlame) this.flame(this.eyeFlame.x, this.eyeFlame.y - 0.8, this.eyeFlame.z, 9, now);
        this.carryPack(rampaging ? 1 : coffee / COFFEE_FULL, !!this.set.pack);
        if (theme.cart && alive && !up) for (const hand of this.hands) { // on the handles
            const { side } = hand.userData, s = Math.sin(this.riderYaw), k = Math.cos(this.riderYaw);
            hand.position.set(side * 0.62 * k + s * 0.95, -1.12, -side * 0.62 * s + k * 0.95);
            hand.rotation.set(-1.3 * k, 0, 1.3 * s);
        }
        const safe = currentElapsedMs < invincibleUntil || isDashing;
        this.lamp.color.copy(this.tint);
        this.lamp.position.set(x, 130, z - 30);
        this.lamp.intensity = 170 + Heart.pulse * 200 * Heart.stress();
        if (this.set.torch) { this.lamp.color.lerp(COFFEE, 0.75); this.lamp.intensity += 210 + 40 * Math.sin(now / 70); }
        if (rampaging) this.put(this.glows, x, 2, z, 0, 0, 0, 150 + Heart.pulse * 30, 1, 150 + Heart.pulse * 30, this.color.set('#9a4a08'));
        if (this.eye < 0.5) this.put(this.discs, x, 1.2, z, 0, 0, 0, safe ? 58 : 17, 1, safe ? 58 : 17, this.color.set(safe ? '#36d6ff' : '#ffffff'));

        if (REDUCED_MOTION || !gameRunning || this.eye > 0.3) return;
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
