// Level 5 in 3D: the wedding. Same conventions as models3d.js: characters about 1 unit tall facing +z, furniture in game pixels.

import * as THREE from './vendor/three.min.js';
import { FLAT, FRONT, angryEyes, ball, box, hoop, model, part, pill, plate, soft, tube } from './models3d.js';
import { drumKit } from './shop3d.js';
import { SetBuilder } from './set3d.js';

const cone = (r, h, sides = 12) => new THREE.ConeGeometry(r, h, sides);
const lathe = points => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 22);
const PETALS = ['#ff9ac0', '#fff3f6', '#ffb37a', '#ff6f91', '#ffe08a'];

export const TOYS = {
    '🥂': () => [
        part(lathe([[0, -0.1], [0.14, -0.08], [0.27, 0.1], [0.31, 0.42], [0.28, 0.66], [0, 0.66]]), '#ffd98a'), part(hoop(0.285, 0.03, 6, 22), '#fff8e6', [0, 0.67, 0], FLAT),
        part(tube(0.04, 0.05, 0.5, 8), '#e6edf8', [0, -0.34, 0]), part(tube(0.28, 0.3, 0.06, 20), '#e6edf8', [0, -0.6, 0]), ...[[0.1, 0.5, 0.04], [-0.12, 0.56, 0.035], [0.02, 0.74, 0.05], [-0.06, 0.86, 0.035]].map(([x, y, r]) => part(ball(r, 6), '#fffdf2', [x, y, 0.2])),
        ...angryEyes(0.26, 0.25, 0.95, 0.15)
    ],
    '💐': () => [
        part(cone(0.42, 0.86, 14), '#f7efe2', [0, -0.34, 0], [Math.PI, 0, 0]), part(hoop(0.2, 0.06, 6, 16), '#ff6f91', [0, -0.42, 0], FLAT),
        ...[[0, 0.42, 0, 0.27], [0.32, 0.26, 0.06, 0.22], [-0.32, 0.27, 0.05, 0.23], [0.16, 0.2, 0.28, 0.2], [-0.17, 0.18, 0.28, 0.21], [0, 0.22, -0.28, 0.24], [0.26, 0.5, -0.1, 0.17], [-0.25, 0.52, -0.1, 0.18]].map(([x, y, z, r], i) => part(ball(r, 10), PETALS[i % 5], [x, y, z])),
        ...[-0.46, 0.46].map(x => part(ball(0.16, 8), '#4f9a52', [x, 0.04, 0.05], [0, 0, x], [1.5, 0.3, 0.8])), ...angryEyes(0.2, 0.42, 1, 0.18)
    ],
    '🍰': () => [
        ...[[-0.3, '#f7e2b8'], [-0.08, '#ffd0dc'], [0.14, '#f7e2b8']].map(([y, color]) => part(plate([[-0.5, -0.46], [0.5, -0.46], [0, 0.62]], 0.2), color, [0, y, 0], [Math.PI / 2, 0, 0])), part(plate([[-0.54, -0.5], [0.54, -0.5], [0, 0.66]], 0.14), '#fffaf4', [0, 0.3, 0], [Math.PI / 2, 0, 0]),
        part(ball(0.17, 12), '#f0283c', [0, 0.48, -0.16], [0, 0, 0], [1, 1.1, 1]), part(cone(0.1, 0.08, 6), '#4f9a52', [0, 0.67, -0.16]), ...[-0.3, 0, 0.3].map(x => part(ball(0.1, 8), '#fffaf4', [x, 0.2, 0.0], [0, 0, 0], [1, 1.4, 1])), ...angryEyes(-0.02, 0.3, 0.95, 0.16)
    ],
    '🎤': () => [
        part(ball(0.44, 20), '#c9d1e2', [0, 0.36, 0]), ...[0.12, 0.36, 0.6].map(y => part(hoop(Math.sqrt(Math.max(0.02, 0.2 - (y - 0.36) ** 2)) + 0.005, 0.022, 5, 22), '#8b94ac', [0, y, 0], FLAT)), part(hoop(0.45, 0.06, 8, 24), '#39415a', [0, 0.3, 0], FLAT),
        part(tube(0.24, 0.15, 0.86, 16), '#2b3044', [0, -0.46, 0]), part(soft(0.1, 0.18, 0.05, 0.02, 1), '#ff4d5e', [0, -0.28, 0.21]), ...angryEyes(0.4, 0.38, 1.1, 0.2)
    ],
    // Uncle Bob, tie around the head
    '🕺': () => [
        part(ball(0.44, 18), '#fdfdfb', [0, -0.16, 0], [0, 0, 0], [1, 0.94, 0.86]), part(soft(0.72, 0.22, 0.6, 0.1, 2), '#39415a', [0, -0.5, 0]), part(hoop(0.4, 0.04, 6, 22), '#7a4a24', [0, -0.4, 0], FLAT, [1, 0.86, 1]),
        part(ball(0.32, 18), '#f6c49a', [0, 0.42, 0.02]), part(hoop(0.315, 0.055, 6, 22), '#e0263c', [0, 0.54, 0.02], [1.45, 0, 0]), part(plate([[-0.06, 0.1], [0.06, 0.1], [0.1, -0.32], [0, -0.42], [-0.1, -0.32]], 0.04), '#e0263c', [0.33, 0.36, 0.06], [0, 0.6, -0.1]),
        part(soft(0.34, 0.1, 0.08, 0.04, 2), '#6a5a50', [0, 0.28, 0.32]), part(ball(0.08, 8), '#f09a80', [0, 0.38, 0.34]),
        ...[-1, 1].flatMap(side => [part(pill(0.1, 0.34), '#fdfdfb', side > 0 ? [0.44, 0.22, 0] : [-0.46, -0.06, 0.06], [0, 0, side > 0 ? -0.6 : 0.95]), part(ball(0.11, 10), '#f6c49a', side > 0 ? [0.6, 0.5, 0] : [-0.66, -0.2, 0.06]), part(pill(0.1, 0.1), '#39415a', [side * 0.19, -0.64, 0.02]), part(soft(0.2, 0.11, 0.32, 0.05), '#1d1a22', [side * 0.2, -0.75, 0.08])]), ...angryEyes(0.46, 0.28, 0.8, 0.13)
    ],
    // Cork first
    '🍾': () => [
        part(tube(0.34, 0.36, 0.86, 22), '#1f6a44', [0, 0, -0.3], FRONT), part(lathe([[0.36, 0], [0.32, 0.16], [0.16, 0.36], [0.13, 0.56]]), '#1f6a44', [0, 0, 0.12], FRONT), part(tube(0.145, 0.17, 0.34, 14), '#ffd564', [0, 0, 0.62], FRONT), part(ball(0.17, 12), '#e0b483', [0, 0, 0.84], [0, 0, 0], [1, 1, 0.9]), part(hoop(0.15, 0.03, 6, 14), '#e9edf5', [0, 0, 0.76]),
        part(new THREE.CylinderGeometry(0.368, 0.378, 0.46, 22, 1, true), '#fbf3dc', [0, 0, -0.32], FRONT), ...[[0.22, 0.2, 1.02], [-0.2, 0.12, 1.1], [0.05, -0.22, 1.06], [-0.02, 0.3, 1.16]].map(([x, y, z], i) => part(ball(0.06 + i * 0.012, 8), '#fffdf2', [x, y, z])), ...angryEyes(0.3, 0.22, 1.05, 0.19)
    ],
    '💃': () => [
        part(cone(0.42, 0.7, 16), '#e0407a', [0, -0.32, 0]), part(soft(0.34, 0.34, 0.26, 0.12, 3), '#e0407a', [0, 0.04, 0]), part(ball(0.27, 16), '#ffd2a6', [0, 0.42, 0]), part(ball(0.285, 14), '#3a2018', [0, 0.49, -0.06], [0, 0, 0], [1, 0.86, 1]), part(cone(0.15, 0.36, 10), '#ffd43b', [0.04, 0.84, 0], [0, 0, -0.14]), part(ball(0.06, 8), '#ff5a6a', [0.07, 1.02, 0]),
        ...[-1, 1].flatMap(side => [part(pill(0.065, 0.3), '#ffd2a6', [side * 0.2, 0.06, 0.3], [1.4, 0, 0]), part(ball(0.085, 8), '#ffd2a6', [side * 0.2, 0.08, 0.52]), part(ball(0.042, 8), '#241a1a', [side * 0.1, 0.43, 0.25])]), part(ball(0.1, 10), '#7a1c24', [0, 0.31, 0.24], [0, 0, 0], [1, 0.7, 0.4])
    ],
    // The flower girl
    '👧': () => [
        part(cone(0.4, 0.62, 16), '#fffaf4', [0, -0.36, 0]), part(soft(0.36, 0.3, 0.28, 0.12, 3), '#fffaf4', [0, -0.04, 0]), part(hoop(0.19, 0.05, 6, 16), '#ff9ac0', [0, -0.16, 0], FLAT), part(ball(0.3, 18), '#ffd9b5', [0, 0.36, 0]), part(ball(0.315, 16), '#a5602c', [0, 0.43, -0.06], [0, 0, 0], [1, 0.9, 1]),
        ...[-1, 1].flatMap(side => [part(ball(0.13, 10), '#a5602c', [side * 0.34, 0.46, -0.04]), part(ball(0.05, 8), '#241a1a', [side * 0.11, 0.36, 0.28]), part(pill(0.065, 0.2), '#ffd9b5', [side * 0.28, 0.02, 0.1], [0.6, 0, -side * 0.8]), part(ball(0.06, 8), '#ff9a8a', [side * 0.19, 0.27, 0.24], [0, 0, 0], [1, 0.7, 0.4])]),
        ...Array.from({ length: 7 }, (_, i) => part(ball(0.07, 8), PETALS[i % 5], [Math.cos(i * 0.9) * 0.27, 0.66, Math.sin(i * 0.9) * 0.27])), part(tube(0.18, 0.13, 0.18, 14), '#d9a860', [0.42, -0.06, 0.26]), ...[0, 1, 2].map(i => part(ball(0.08, 8), PETALS[i], [0.36 + i * 0.06, 0.06, 0.24 + (i % 2) * 0.07])), part(hoop(0.09, 0.02, 5, 10, Math.PI), '#b0443f', [0, 0.27, 0.27], [0, 0, Math.PI])
    ]
};

export const tuxedo = () => model([
    part(soft(1.3, 1.05, 0.86, 0.36, 4), '#23283c', [0, -1.28, -0.12]), part(plate([[-0.3, 0.32], [0, -0.52], [0.3, 0.32]], 0.1), '#ffffff', [0, -1.06, 0.3]), ...[-1, 1].flatMap(side => [part(plate([[0, 0.14], [side * 0.2, 0.08], [side * 0.2, -0.1], [0, -0.06]].sort((a, b) => side * (Math.atan2(a[1], a[0] - side * 0.1) - Math.atan2(b[1], b[0] - side * 0.1))), 0.08), '#1a1e2e', [side * 0.02, -0.9, 0.4]), part(plate(side > 0 ? [[0.02, -0.5], [0.34, 0.3], [0.2, 0.32]] : [[-0.02, -0.5], [-0.2, 0.32], [-0.34, 0.3]], 0.08), '#39405c', [0, -1.06, 0.34])]),
    part(soft(0.12, 0.13, 0.12, 0.05), '#1a1e2e', [0, -0.9, 0.42]), ...[0, 1, 2, 3].map(i => part(ball(0.06, 8), i ? '#ff6f91' : '#ffe08a', [0.42 + (i ? Math.cos(i * 2.1) * 0.07 : 0), -1.1 + (i ? Math.sin(i * 2.1) * 0.07 : 0), 0.34])), part(soft(0.95, 0.4, 0.7, 0.16), '#1a1e2e', [0, -1.76, -0.1])
], 0.85);
export const KID = { shirt: '#fff6e8', size: 16.5 };
export const GUESTS = [{ shirt: '#5a6fc0', hair: '#4a3020', skin: '#f0bd92' }, { shirt: '#c95a86', hair: '#c9c4bc', skin: '#ffd7b0' }, { shirt: '#4f9a86', hair: '#241c1c', skin: '#b97a50' }, { shirt: '#e0a050', hair: '#a5652f', skin: '#ffdcc0' }];

// ===== BOSS: the cake =====
export const cake = () => model([
    part(tube(47, 48, 46, 32), '#fffaf4', [0, 0, 0]), part(tube(35, 36, 38, 30), '#ffe3ea', [0, 41, 0]), part(tube(23, 24, 30, 26), '#fffaf4', [0, 74, 0]), part(tube(54, 56, 5, 32), '#e9edf5', [0, -25, 0]),
    ...[[47, 22, 16, '#ff9ac0'], [35, 59, 13, '#fffaf4'], [23, 88, 9, '#ff9ac0']].flatMap(([r, y, n, color]) => Array.from({ length: n }, (_, i) => part(ball(5, 8), color, [Math.cos(i / n * 6.283) * r, y, Math.sin(i / n * 6.283) * r], [0, 0, 0], [1, 0.9, 1]))),
    ...[-1, 1].flatMap(side => [part(soft(7, 13, 6, 2.5), side > 0 ? '#23283c' : '#ffffff', [side * 5, 97, 0]), part(ball(4.6, 10), '#f6c49a', [side * 5, 107, 0])]), part(cone(6, 13, 12), '#ffffff', [-5, 104, -4])
], 0.8);
export const cakeArm = () => model([part(pill(5, 20), '#ffd0dc', [0, 0, 0]), part(ball(9, 12), '#fffaf4', [0, -16, 0])], 0.85);
export const cakeLeg = () => model([part(pill(5.5, 8), '#ffd0dc', [0, 4, 0]), part(soft(17, 11, 25, 5, 3), '#23283c', [0, -7, 4])], 0.85);

// ===== THE GARDEN =====
const table = () => model([
    part(lathe([[0, 37], [40, 37], [43, 34], [44, 14], [48, 1]]), '#fffaf4'), part(hoop(42, 1.4, 6, 30), '#ffd0dc', [0, 34, 0], FLAT),
    ...[0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.257 + 0.3, x = Math.cos(a) * 27, z = Math.sin(a) * 27; return [part(tube(8, 8, 1, 18), '#e6ecf8', [x, 38, z]), part(tube(5, 5, 1.2, 16), '#ffffff', [x, 38.6, z]), part(lathe([[0, 0], [2.6, 0], [0.7, 1], [0.6, 6], [2.6, 9], [2.8, 14], [0, 14]]), '#ffe0a0', [Math.cos(a + 0.45) * 22, 38, Math.sin(a + 0.45) * 22])]; }),
    part(tube(6, 5, 9, 14), '#bfe0d8', [0, 42, 0]), ...Array.from({ length: 8 }, (_, i) => part(ball(5.4, 8), PETALS[i % 5], [Math.cos(i * 2.4) * 6, 50 + i % 3 * 4, Math.sin(i * 2.4) * 6]))
], 0.6);
const chair = () => model([part(soft(24, 4, 22, 2), '#f7efe2', [0, 23, 0]), part(soft(24, 32, 3, 1.5), '#f7efe2', [0, 42, 11], [0.1, 0, 0]), ...[-10, 10].flatMap(x => [-8, 9].map(z => part(tube(1.5, 1.2, 23, 6), '#f7efe2', [x, 11.5, z]))), part(ball(4, 8), '#ff9ac0', [0, 52, 14], [0, 0, 0], [1.6, 0.8, 0.6])], 0.55);
// Where it all started this morning
export const arch = () => model([
    part(hoop(58, 3, 8, 30, Math.PI), '#d9b483', [0, 74, 0]), ...[-58, 58].map(x => part(tube(3, 3, 74, 10), '#d9b483', [x, 37, 0])),
    ...Array.from({ length: 96 }, (_, i) => { const t = i / 95, a = (1 - t) * Math.PI, side = i % 3 - 1; const [x, y] = t < 0.18 ? [-58, 74 * t / 0.18] : t > 0.82 ? [58, 74 * (1 - t) / 0.18] : [Math.cos((1 - (t - 0.18) / 0.64) * Math.PI) * 58, 74 + Math.sin((1 - (t - 0.18) / 0.64) * Math.PI) * 58]; return part(ball(3.4 + (i * 7 % 5) * 0.7, 8), i % 5 === 1 || i % 7 === 3 ? '#5aa060' : PETALS[(i * 3) % 5], [x + Math.sin(i * 2.3) * 5, y + Math.cos(i * 1.7) * 5, side * 4.5 + 2], [i, i, 0], [1.15, 0.85, 1]); })
], 0.75);
export const micStand = () => model([part(tube(13, 14, 3, 20), '#2b3044', [0, 1.5, 0]), part(tube(1.3, 1.3, 62, 8), '#8b94ac', [0, 33, 0]), part(tube(2.6, 1.8, 11, 12), '#2b3044', [0, 68, 2], [0.5, 0, 0]), part(ball(4, 12), '#c9d1e2', [0, 73, 5])], 0.75);
const speakers = () => model([...[[0, 27, 52], [0, 76, 42]].flatMap(([x, y, s]) => [part(soft(s, s * 0.94, 34, 3), '#23283c', [x, y, 0]), part(tube(s * 0.33, s * 0.33, 2, 24), '#39405c', [x, y - 2, 17], FRONT), part(tube(s * 0.16, s * 0.16, 3, 18), '#8b94ac', [x, y - 2, 17.4], FRONT)]), part(soft(20, 12, 16, 3), '#ffd564', [36, 7, 6])], 0.55);
const gifts = () => model([...[[0, 15, 0, 34, 28, 30, '#8fb8e8', '#ffffff'], [26, 10, 14, 22, 18, 22, '#ff9ac0', '#fff3c0'], [-4, 38, 2, 22, 17, 20, '#ffe08a', '#e0407a'], [-30, 9, 10, 20, 16, 20, '#a8dcc0', '#e0407a']].flatMap(([x, y, z, w, h, d, color, ribbon]) => [part(soft(w, h, d, 2), color, [x, y, z]), part(soft(w + 0.8, h + 0.8, 4, 1, 1), ribbon, [x, y, z]), part(soft(4, h + 0.8, d + 0.8, 1, 1), ribbon, [x, y, z]), ...[-1, 1].map(s => part(ball(3.6, 8), ribbon, [x + s * 4, y + h / 2 + 2, z], [0, 0, s * 0.5], [1.3, 0.8, 0.6]))])], 0.6);
const barrel = () => model([part(lathe([[0, 46], [20, 46], [25, 34], [26, 23], [25, 12], [20, 0]]), '#8a5a30'), ...[10, 36].map(y => part(hoop(24, 1.7, 6, 26), '#5a5f70', [0, y, 0], FLAT)), part(tube(7, 5, 13, 12), '#c9d1e2', [0, 53, 0]), ...[0, 1, 2].map(i => part(tube(2.2, 3, 19, 8), '#1f6a44', [Math.cos(i * 2.1) * 4, 63, Math.sin(i * 2.1) * 4], [Math.sin(i * 2) * 0.3, 0, Math.cos(i * 2) * 0.3])), ...plantPot()], 0.55);
function plantPot() { return Array.from({ length: 5 }, (_, i) => part(ball(6, 8), PETALS[i % 5], [34 + Math.cos(i * 1.3) * 8, 14 + i % 2 * 6, 8 + Math.sin(i * 1.3) * 8])).concat(part(tube(10, 8, 12, 12), '#e8e2d5', [34, 6, 8])); }

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2;
    set.thing(arch, 0, far - 46, 0, [150, 50]);
    set.thing(micStand, 0, far - 22, 0, [36, 30]);
    set.marks.stage = { x: 0, z: far - 24 };
    const dinner = (x, z, i, seats) => {
        set.thing(table, x, z, i, [120, 110]);
        for (const a of seats) {
            const cx = x + Math.cos(a) * 62, cz = z + Math.sin(a) * 62, turn = Math.atan2(x - cx, z - cz);
            set.put(set.solid, set.made.chair ??= chair(), cx, 0, cz, turn + Math.PI);
            set.seat({ x: cx, y: -3, z: cz, turn: Math.atan2(-cx, -cz * 0.6), person: true, watch: true });
        }
        set.put(set.lit, part(ball(3.4, 8), '#ffd9a0'), x, 63, z); // candles burn on, whoever is watching
        set.glow(x, 39, z, 120, '#ffb45e', 0.55); set.glow(x, 1.6, z + 20, 240, '#ff9a50', 0.5);
    };
    const row = Math.max(0, Math.floor((W / 2 - 110) / 176));
    for (let n = 0; n < row; n++) for (const side of [-1, 1]) {
        const x = side * (182 + n * 176);
        if (n === 1) { set.thing(side < 0 ? drumKit : speakers, x, far - 92, 0, [170, 90]); if (side < 0) set.thing(speakers, x - 96, far - 100, 0.2, [80, 60]); } else dinner(x, far - 92, n + side, [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.1, Math.PI * 1.9]);
    }
    const down = Math.max(1, Math.floor((H - 40) / 200)), extras = [gifts, barrel];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const z = (n - (down - 1) / 2) * 200 + 20;
        if ((n + (side > 0 ? 1 : 0)) % 2) set.thing(extras[n % 2], side * (W / 2 + 80), z, -side * 0.9, [110, 80]);
        else dinner(side * (W / 2 + 112), z, n, [side > 0 ? Math.PI * 0.8 : Math.PI * 0.2, side > 0 ? Math.PI * 1.25 : -Math.PI * 0.25]);
    }
    return set.finish();
}
