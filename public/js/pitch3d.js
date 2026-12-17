// Level 3 in 3D: a Sunday match. Same conventions as models3d.js: characters about 1 unit tall facing +z, scenery in game pixels.

import * as THREE from './vendor/three.min.js';
import { FLAT, FRONT, angryEyes, ball, box, canvasTexture, hoop, model, part, pill, plate, quad, soft, tube } from './models3d.js';
import { SetBuilder } from './set3d.js';

const BALL_SPOTS = [[0, 0, 1], [0.894, 0, 0.447], [0.276, 0.851, 0.447], [-0.724, 0.526, 0.447], [-0.724, -0.526, 0.447], [0.276, -0.851, 0.447]]
    .flatMap(([x, y, z]) => [[x, y, z], [-x, -y, -z]]);
// A football; `r` is its radius. The front spot is left out where a face goes
const football = (r, face = false, white = '#fbfbf6', dark = '#23242e') => [
    part(ball(r, 24), white),
    ...BALL_SPOTS.slice(face ? 1 : 0).map(([x, y, z]) => {
        const g = new THREE.SphereGeometry(r * 0.36, 8, 6).scale(1, 1, 0.22);
        g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, y, z).normalize())));
        return part(g, dark, [x * r * 0.96, y * r * 0.96, z * r * 0.96]);
    })
];
export const matchBall = () => model(football(1), 0.8);

export const TOYS = {
    '⚽': () => [...football(0.56, true), ...angryEyes(0.06, 0.5, 1, 0.2), part(soft(0.3, 0.07, 0.06, 0.03, 1), '#1d1726', [0, -0.2, 0.52])],
    '🟨': () => [
        part(soft(0.78, 1.08, 0.1, 0.07, 2), '#ffd21a'), part(soft(0.68, 0.98, 0.12, 0.05, 1), '#ffdf45'),
        part(soft(0.36, 0.08, 0.05, 0.02, 1), '#1d1726', [0, -0.2, 0.07], [0, 0, 0.12]), ...angryEyes(0.12, 0.08, 1.05, 0.18)
    ],
    // A boot, seen from the side
    '👟': () => [
        part(soft(1.16, 0.42, 0.46, 0.18, 3), '#2f7df0', [0.04, -0.22, 0]), part(soft(0.54, 0.62, 0.44, 0.17, 3), '#2f7df0', [-0.25, 0.08, 0]),
        part(ball(0.24, 14), '#ffffff', [0.46, -0.26, 0], [0, 0, 0], [0.9, 0.8, 1]), part(soft(0.46, 0.12, 0.48, 0.05, 1), '#ffffff', [-0.25, 0.4, 0]),
        part(soft(1.2, 0.1, 0.48, 0.04, 1), '#f3f5fa', [0.04, -0.45, 0]),
        ...[-0.4, -0.1, 0.2, 0.46].map(x => part(tube(0.07, 0.05, 0.13, 8), '#ff5a3c', [x, -0.55, 0.12])),
        ...[0, 1, 2].map(i => part(box(0.05, 0.3, 0.47), '#ffffff', [-0.08 + i * 0.13, -0.16, 0], [0, 0, -0.5])),
        ...angryEyes(0.12, 0.22, 0.85, 0.14).map(g => g.translate(-0.24, 0, 0))
    ],
    '🐶': () => [
        part(soft(0.62, 0.52, 0.9, 0.24, 3), '#f0e2cc', [0, -0.18, -0.16]), part(ball(0.28, 12), '#a9672f', [0.12, 0.0, -0.3], [0, 0, 0], [1.2, 0.6, 1.2]),
        ...[-1, 1].flatMap(side => [
            part(pill(0.1, 0.22), '#f0e2cc', [side * 0.2, -0.5, 0.16]), part(pill(0.1, 0.22), '#f0e2cc', [side * 0.2, -0.5, -0.44]),
            part(soft(0.2, 0.46, 0.12, 0.06), '#a9672f', [side * 0.42, 0.28, 0.3], [0, 0, side * 0.35])
        ]),
        part(ball(0.4, 18), '#f7ecd9', [0, 0.28, 0.32]), part(soft(0.36, 0.26, 0.34, 0.12, 3), '#ffffff', [0, 0.14, 0.64]),
        part(ball(0.085, 10), '#1d1726', [0, 0.23, 0.82]), part(soft(0.16, 0.24, 0.05, 0.025, 1), '#ff6f8d', [0.04, -0.05, 0.74], [0.3, 0, 0.1]),
        part(pill(0.065, 0.36), '#f0e2cc', [0, 0.14, -0.68], [-0.7, 0, 0.3]), part(hoop(0.3, 0.045, 6, 20), '#e8344f', [0, -0.02, 0.26], [1.1, 0, 0]),
        ...angryEyes(0.38, 0.64, 0.85, 0.16)
    ],
    // Somebody's father
    '📣': () => [
        part(new THREE.CylinderGeometry(0.56, 0.2, 0.72, 24, 1, true), '#f04438', [0, -0.02, 0.1], FRONT), part(tube(0.53, 0.53, 0.02, 24), '#6b1216', [0, -0.02, 0.4], FRONT), part(tube(0.3, 0.3, 0.02, 20), '#3a080b', [0, -0.02, 0.415], FRONT),
        part(hoop(0.56, 0.07, 8, 28), '#ffffff', [0, -0.02, 0.46]), part(tube(0.2, 0.22, 0.34, 18), '#ffffff', [0, -0.02, -0.4], FRONT), part(ball(0.12, 12), '#ff8a7a', [0, -0.08, 0.41], [0, 0, 0], [1.3, 0.7, 0.4]),
        part(soft(0.16, 0.5, 0.16, 0.06), '#33363f', [0, -0.48, -0.26], [0.2, 0, 0]),
        ...[[-0.7, 0.34, 0.5], [0.74, 0.3, -0.5], [0, -0.72, 0]].map(([x, y, a]) => part(soft(0.07, 0.24, 0.06, 0.03, 1), '#ffe066', [x, y, 0.5], [0, 0, a + (x ? Math.PI / 2 : 0)])),
        ...angryEyes(0.5, 0.4, 1.15, 0.21)
    ],
    // A shot that nobody should stand in front of
    '☄️': () => [
        ...football(0.5, true), ...angryEyes(0.04, 0.45, 1, 0.18),
        ...[[0, 0.12, 0.62, '#ff7a1a', 0], [0.2, -0.14, 0.46, '#ffb52e', 0.2], [-0.22, -0.1, 0.5, '#ff4d1f', -0.2], [0.1, 0.3, 0.4, '#ffd84a', 0.12]].map(([x, y, length, color, a]) =>
            part(new THREE.ConeGeometry(0.26, length * 1.5, 10), color, [x, y, -0.42 - length * 0.5], [-Math.PI / 2, a, 0]))
    ],
    // A six-year-old, at full speed
    '👦': () => [
        part(soft(0.58, 0.5, 0.36, 0.15, 3), '#2fb65a', [0, -0.14, 0]), part(box(0.12, 0.5, 0.37), '#ffffff', [0, -0.14, 0]), part(soft(0.54, 0.22, 0.36, 0.08), '#ffffff', [0, -0.44, 0]),
        part(pill(0.085, 0.16), '#ffcf9f', [-0.14, -0.6, 0.12], [-0.6, 0, 0]), part(pill(0.085, 0.16), '#ffcf9f', [0.14, -0.6, -0.1], [0.6, 0, 0]),
        part(ball(0.32, 18), '#ffd2a6', [0, 0.34, 0]), part(ball(0.335, 16), '#7a3e16', [0, 0.43, -0.06], [0, 0, 0], [1, 0.84, 1]),
        ...[-1, 1].flatMap(side => [part(pill(0.075, 0.26), '#2fb65a', [side * 0.38, 0.0, 0.06], [0, 0, -side * 1.9]), part(ball(0.1, 10), '#ffd2a6', [side * 0.56, 0.14, 0.06]), part(ball(0.05, 8), '#241a1a', [side * 0.12, 0.34, 0.29])]),
        part(ball(0.13, 12), '#5a1414', [0, 0.2, 0.27], [0, 0, 0], [1, 0.8, 0.5])
    ],
    '🐿️': () => [
        part(ball(0.32, 16), '#c46a2c', [0, -0.24, 0.05], [0, 0, 0], [0.9, 1.15, 0.9]), part(ball(0.21, 12), '#f4dcb8', [0, -0.24, 0.22], [0, 0, 0], [0.9, 1.1, 0.6]),
        part(ball(0.27, 16), '#cf7433', [0, 0.24, 0.14]), ...[-1, 1].flatMap(side => [
            part(new THREE.ConeGeometry(0.08, 0.2, 8), '#c46a2c', [side * 0.16, 0.5, 0.1], [0, 0, -side * 0.25]), part(ball(0.06, 8), '#1d1210', [side * 0.13, 0.28, 0.37]),
            part(ball(0.02, 5), '#ffffff', [side * 0.13 + 0.02, 0.31, 0.42]), part(pill(0.06, 0.16), '#c46a2c', [side * 0.2, -0.12, 0.28], [1.1, 0, -side * 0.4]), part(ball(0.12, 8), '#c46a2c', [side * 0.2, -0.56, 0.16], [0, 0, 0], [0.8, 0.6, 1.3])
        ]),
        part(ball(0.04, 8), '#3a1a14', [0, 0.2, 0.41]), part(ball(0.1, 10), '#8a5a22', [0, -0.06, 0.42], [0, 0, 0], [1, 1.2, 1]),
        part(hoop(0.34, 0.17, 10, 14, 3.6), '#d98546', [0, 0.1, -0.36], [0, Math.PI / 2, 1.1])
    ]
};

// The player's kit, and the child's
export const kit = () => model([
    part(soft(1.3, 1.05, 0.86, 0.36, 4), '#e23744', [0, -1.28, -0.12]), ...[-0.34, 0.34].map(x => part(soft(0.16, 1.0, 0.89, 0.05, 1), '#ffffff', [x, -1.27, -0.12])),
    part(soft(0.5, 0.14, 0.4, 0.06, 1), '#ffffff', [0, -0.86, 0.12]), part(soft(0.2, 0.22, 0.04, 0.02, 1), '#ffd43b', [0.12, -1.16, 0.32]),
    part(soft(1.1, 0.44, 0.78, 0.16), '#ffffff', [0, -1.78, -0.1])
], 0.85);
export const KID = { shirt: '#e23744', size: 11.5 };

// ===== BOSS: the phone =====
export const phone = () => model([
    part(soft(62, 106, 11, 8, 4), '#23252f', [0, 12, 0]), part(soft(64, 108, 7, 8, 4), '#8e96aa', [0, 12, -1]), part(soft(16, 4, 2, 1.5, 1), '#0a0b10', [0, 58, 6]), part(ball(2, 8), '#ff5a5a', [14, 58, 6]),
    ...[-1, 1].flatMap(side => [0, 1].map(i => part(hoop(10 + i * 7, 1.8, 6, 12, 1.3), '#ffd43b', [side * (34 + i * 2), 48, 0], [0, 0, side > 0 ? -0.65 : Math.PI - 0.65])))
], 0.8);
export const phoneArm = () => model([part(pill(4.5, 22), '#23252f', [0, 0, 0]), part(ball(8, 12), '#ffffff', [0, -17, 0])], 0.85);
export const phoneLeg = () => model([part(pill(5, 12), '#23252f', [0, 3, 0]), part(soft(17, 11, 25, 5, 3), '#3a3d4a', [0, -8, 4])], 0.85);
export function paintPhone(c, stage, stunned) {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, stunned ? '#3a4050' : '#5a1020'); g.addColorStop(1, '#14060c');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    const disc = (x, y, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff';
    c.font = '700 48px Fredoka, Arial, sans-serif'; c.fillText(stage, 128, 34, 244);
    c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 11;
    const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    for (const side of [-1, 1]) {
        const x = 128 + side * 54;
        if (stunned) { line(x - 20, 84, x + 20, 112); line(x + 20, 84, x - 20, 112); continue; }
        disc(x, 100, 34, 20, '#ffffff'); disc(x - side * 6, 102, 14, 10, '#c01c30'); disc(x - side * 6, 102, 6, 5, '#14060c');
        c.strokeStyle = '#ff5a6a'; line(x - side * 40, 88, x + side * 34, 70); c.strokeStyle = '#ffffff';
    }
    c.fillStyle = '#ffffff'; c.font = '600 26px Fredoka, Arial, sans-serif'; c.fillText('THE OFFICE', 128, 152);
    disc(62, 208, 42, 27, '#ff3b4e'); disc(194, 208, 42, 27, '#2fd167');
    c.lineWidth = 8; line(44, 208, 80, 208); line(194, 196, 194, 220); line(176, 208, 212, 208);
}

// ===== SCENERY =====
const GOAL = { w: 190, h: 78, d: 46 };
function goal() {
    const { w, h, d } = GOAL, net = [];
    for (let x = -w / 2; x <= w / 2; x += 12) net.push(part(box(0.7, h, 0.7), '#dfe6ee', [x, h / 2, -d]), part(box(0.7, 0.7, d), '#dfe6ee', [x, h, -d / 2]));
    for (let y = 0; y <= h; y += 12) net.push(part(box(w, 0.7, 0.7), '#dfe6ee', [0, y, -d]), ...[-1, 1].map(s => part(box(0.7, 0.7, d), '#dfe6ee', [s * w / 2, y, -d / 2])));
    return model([...net, ...[-1, 1].flatMap(s => [part(tube(3.4, 3.4, h, 14), '#ffffff', [s * w / 2, h / 2, 0]), part(tube(1.8, 1.8, Math.hypot(h, d), 8), '#c9d2de', [s * w / 2, h / 2, -d / 2], [Math.atan2(d, h), 0, 0])]), part(tube(3.4, 3.4, w + 7, 14), '#ffffff', [0, h, 0], [0, 0, Math.PI / 2])], 0.85);
}
const flag = () => model([part(tube(1.5, 1.5, 62, 8), '#ffd43b', [0, 31, 0]), part(plate([[0, -8], [26, 0], [0, 8]], 1), '#ff4d5e', [1, 53, 0], [0, 0.4, 0])], 0.7);
const bench = () => model([
    part(soft(110, 5, 22, 2), '#c98a4b', [0, 24, 0]), part(soft(110, 16, 4, 2), '#c98a4b', [0, 42, -11], [-0.15, 0, 0]), ...[-44, 44].flatMap(x => [part(soft(5, 24, 20, 1.5, 1), '#4a5166', [x, 12, 0]), part(soft(4, 30, 4, 1.5, 1), '#4a5166', [x, 34, -10])]),
    part(soft(22, 17, 15, 4), '#2f7de0', [-34, 35, 0]), part(soft(14, 6, 10, 3), '#ffffff', [-34, 45, 0]), part(tube(4, 4, 15, 12), '#6fd0ff', [-12, 34, 2]), part(ball(3, 8), '#ffffff', [-12, 43, 2]),
    ...[18, 27, 36].map((x, i) => part(ball(5, 10), '#ff9326', [x, 30, i % 2 * 5 - 2]))
], 0.5);
const ballBag = () => model([part(ball(24, 14), '#3a4a7a', [0, 19, 0], [0, 0, 0], [1.15, 0.85, 1]), ...football(11).map(g => g.translate(8, 38, 6)), ...football(11).map(g => g.translate(-12, 36, -4)), ...football(11).map(g => g.translate(38, 11, 16))], 0.5);
const cones = () => model([...[[-20, 0, '#ff7a1a'], [4, 14, '#ff7a1a'], [26, -6, '#ffd43b']].flatMap(([x, z, color]) => [part(new THREE.ConeGeometry(9, 26, 14), color, [x, 14, z]), part(tube(6, 7, 5, 14), '#ffffff', [x, 13, z]), part(soft(22, 2.5, 22, 1, 1), color, [x, 1.2, z])])], 0.6);
// The goalposts this all started with
const sweaters = () => model([['#4f8f7a', -14, 0.3], ['#d9a441', 18, -0.5]].flatMap(([color, x, turn]) => [part(soft(34, 9, 26, 4), color, [x, 4.5, 0], [0, turn, 0]), part(soft(12, 7, 24, 3), color, [x + 18, 4, 6], [0, turn + 0.8, 0])]), 0.6);
const tree = () => model([part(tube(5, 8, 60, 10), '#6a4a30', [0, 30, 0]), ...[[0, 92, 0, 36], [-24, 74, 8, 25], [25, 78, -6, 27], [6, 112, 4, 24]].map(([x, y, z, r], i) => part(ball(r, 12), ['#3f9a4a', '#4aae55', '#358a42', '#58bd62'][i], [x, y, z]))], 0.45);
const balloons = () => model(['#ff5a6a', '#ffd43b', '#4da3ff', '#ffffff'].flatMap((color, i) => [part(ball(11, 14), color, [(i - 1.5) * 13, 78 + (i % 2) * 14, (i % 3) * 5], [0, 0, 0], [1, 1.2, 1]), part(box(0.6, 66, 0.6), '#e8ecf4', [(i - 1.5) * 6.5, 36, (i % 3) * 2], [0, 0, (1.5 - i) * 0.1])]).concat(part(soft(14, 12, 14, 3), '#e23744', [0, 6, 0])), 0.7);

const STEP = { rows: 3, rise: 17, depth: 34 };
const terrace = width => () => model(Array.from({ length: STEP.rows }, (_, i) => [
    part(soft(width, STEP.rise * (i + 1), STEP.depth, 1.5, 1), i % 2 ? '#8792b0' : '#9aa5c2', [0, STEP.rise * (i + 1) / 2, -i * STEP.depth]),
    part(soft(width - 8, 4, 12, 1.5, 1), ['#e23744', '#f5f7fb', '#2f6fd8'][i], [0, STEP.rise * (i + 1) + 5, -i * STEP.depth - 2])
]).flat(), 0.6);

const SIGNS = [['GO! GO! GO!', '#ffd43b', '#1d2a4a'], ['ORANGE SLICES ½ TIME', '#ff9326', '#ffffff'], ['HOME 1 – 0 WORK', '#e23744', '#ffffff'], ['5 MORE MINUTES', '#2f7de0', '#ffffff'], ['PHONES → POCKET', '#f5f7fb', '#e23744'], ['BEST TEAM EVER ♥', '#2fb65a', '#ffffff']];
const signTexture = () => canvasTexture(512, 128 * SIGNS.length, c => SIGNS.forEach(([text, back, ink], i) => {
    c.fillStyle = back; c.fillRect(0, i * 128, 512, 128);
    c.strokeStyle = ink; c.lineWidth = 6; c.globalAlpha = 0.5; c.strokeRect(10, i * 128 + 10, 492, 108); c.globalAlpha = 1;
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 54px Fredoka, Arial, sans-serif';
    [...text].reduce((x, letter, n) => { // painted by hand, letter by letter
        const w = c.measureText(letter).width;
        c.save(); c.translate(x + w / 2, i * 128 + 66 + Math.sin(n * 2.3) * 5); c.rotate(Math.sin(n * 3.7) * 0.09); c.fillText(letter, 0, 0); c.restore();
        return x + w;
    }, Math.max(16, 256 - c.measureText(text).width / 2));
}));

// Everyone who came. They leave, one by one, if you let the AI play
export const FANS = [{ shirt: '#e23744', hair: '#3a2418', skin: '#f0bd92' }, { shirt: '#ffffff', hair: '#c98a3c', skin: '#ffd7b0' }, { shirt: '#2f6fd8', hair: '#1c1c26', skin: '#a9693f' }, { shirt: '#ffd43b', hair: '#8a8a94', skin: '#ffdcc0' }];

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2;
    set.thing(goal, 0, far - 16, 0, [230, 90]);
    set.marks.goal = { x: 0, z: far - 16, ...GOAL };
    const room = W / 2 - GOAL.w / 2 - 26, wide = Math.max(60, Math.min(room + 60, 520)), middle = GOAL.w / 2 + 34 + wide / 2;
    const stands = new SetBuilder(dot, material);
    for (const side of [-1, 1]) {
        stands.put(stands.solid, terrace(wide)(), side * middle, 0, far - 72);
        for (let row = 0; row < STEP.rows; row++) for (let n = 0, count = Math.floor(wide / 56); n < count; n++)
            set.seat({ x: side * middle + ((n + 0.5) / count - 0.5) * wide + Math.sin(n * 5 + row) * 6, y: STEP.rise * (row + 1) - 20, z: far - 72 - row * STEP.depth, turn: 0, person: true, watch: true });
        set.thing(flag, side * (W / 2 + 3), far - 3, 0, [26, 20]);
        set.thing(flag, side * (W / 2 + 3), H / 2 + 3, 0, [26, 20]);
    }
    const sides = [bench, cones, balloons, ballBag, tree, sweaters], down = Math.max(1, Math.floor((H - 40) / 190));
    for (let n = 0; n < down; n++) for (const side of [-1, 1])
        set.thing(sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length], side * (W / 2 + 96), (n - (down - 1) / 2) * 190 + 10, -side * Math.PI / 2, [130, 80]);
    set.marks.bench = { x: -(W / 2 + 96), z: -(down - 1) / 2 * 190 + 10 };
    // Hand-painted boards along the far line
    const boards = Math.max(2, Math.floor((W - GOAL.w - 60) / 150));
    for (let i = 0; i < boards; i++) {
        const half = i < boards / 2 ? -1 : 1, n = half < 0 ? i : i - Math.ceil(boards / 2), x = half * (GOAL.w / 2 + 88 + n * 150), g = new THREE.PlaneGeometry(136, 32).toNonIndexed(), uv = g.attributes.uv, cell = SIGNS.length - 1 - i % SIGNS.length;
        for (let k = 0; k < uv.count; k++) uv.setY(k, (cell + uv.getY(k)) / SIGNS.length);
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.8), 3));
        set.put(set.pictures, g.rotateX(-0.16), x, 19, far - 35);
        set.put(set.solid, model([part(soft(140, 36, 3, 1.5, 1), '#5a6380', [0, 0, -2.6], [-0.16, 0, 0])]), x, 19, far - 35);
    }
    const group = set.finish({ map: signTexture(), rest: { photoLight: 0.75 } });
    // The stands are their own mesh: they only exist when somebody imagines them
    const imagined = new THREE.Mesh(THREE.mergeGeometries(stands.solid), material);
    group.add(imagined);
    group.userData.imagined = imagined;
    return group;
}
