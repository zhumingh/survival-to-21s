// Level 5 in 3D: the first forest. Same conventions as models3d.js: characters about 1 unit tall facing +z, scenery in game pixels.

import * as THREE from './vendor/three.min.js';
import { FLAT, FRONT, angryEyes, ball, box, hoop, model, part, pill, plate, soft, tube } from './models3d.js';
import { SetBuilder } from './set3d.js';

const cone = (r, h, sides = 10) => new THREE.ConeGeometry(r, h, sides);

export const TOYS = {
    '🍄': () => [
        part(tube(0.24, 0.32, 0.66, 16), '#f6ead2', [0, -0.3, 0]), part(new THREE.SphereGeometry(0.64, 24, 12, 0, Math.PI * 2, 0, 1.7), '#e0281e', [0, 0.02, 0], [0, 0, 0], [1, 0.86, 1]), part(tube(0.6, 0.3, 0.1, 22), '#f2dcc0', [0, 0.0, 0]),
        ...[[0, 0.52, 0.22, 0.13], [0.34, 0.36, 0.34, 0.1], [-0.36, 0.34, 0.32, 0.11], [0.5, 0.14, -0.1, 0.09], [-0.5, 0.18, -0.12, 0.1], [0.12, 0.5, -0.3, 0.1]].map(([x, y, z, r]) => part(ball(r, 10), '#fff6e8', [x, y, z], [0, 0, 0], [1, 0.8, 1])), ...angryEyes(-0.2, 0.22, 0.9, 0.14)
    ],
    '🪲': () => [
        part(ball(0.46, 18), '#1fae8a', [0, -0.04, -0.12], [0, 0, 0], [1, 0.78, 1.2]), part(box(0.03, 0.72, 1.05), '#0c5a48', [0, 0.0, -0.14]), part(ball(0.3, 14), '#12705a', [0, -0.02, 0.4]), part(cone(0.09, 0.5, 8), '#0a3a30', [0, 0.34, 0.56], [0.7, 0, 0]),
        ...[-1, 1].flatMap(side => [part(ball(0.4, 12), '#bff5e6', [side * 0.62, 0.3, -0.2], [0, side * 0.3, side * 0.5], [1.15, 0.06, 0.6]), ...[0.2, -0.1, -0.4].map(z => part(pill(0.035, 0.34), '#0a3a30', [side * 0.44, -0.32, z], [0, 0, side * 0.7]))]), ...angryEyes(0.06, 0.62, 0.85, 0.14)
    ],
    '🐸': () => [
        part(ball(0.52, 18), '#5fc23a', [0, -0.2, 0], [0, 0, 0], [1.06, 0.74, 1]), part(ball(0.42, 14), '#d8f09a', [0, -0.28, 0.16], [0, 0, 0], [0.95, 0.6, 0.9]), part(soft(0.66, 0.05, 0.1, 0.02, 1), '#1f4a12', [0, -0.14, 0.5]),
        ...[-1, 1].flatMap(side => [part(ball(0.2, 14), '#6fd048', [side * 0.26, 0.2, 0.2]), part(ball(0.23, 12), '#4aa52c', [side * 0.5, -0.36, -0.12], [0, 0, 0], [0.7, 0.9, 1.4]), part(soft(0.24, 0.07, 0.34, 0.03, 1), '#6fd048', [side * 0.46, -0.56, 0.3], [0, side * 0.4, 0])]), ...angryEyes(0.24, 0.34, 1, 0.26)
    ],
    '🐍': () => [
        ...[[0.5, -0.5, 0.13], [0.4, -0.28, 0.125], [0.27, -0.08, 0.12]].map(([r, y, t], i) => part(hoop(r, t, 10, 24), i % 2 ? '#f0c419' : '#d8412a', [0, y, 0], FLAT)), part(pill(0.12, 0.42), '#d8412a', [0, 0.18, 0.06], [0.2, 0, 0]), part(hoop(0.12, 0.05, 8, 14), '#f0c419', [0, 0.14, 0.05], [1.4, 0, 0]),
        part(ball(0.25, 16), '#e04a30', [0, 0.5, 0.2], [0, 0, 0], [1, 0.74, 1.3]), part(box(0.035, 0.012, 0.26), '#1d1016', [0, 0.42, 0.62]), ...[-1, 1].map(side => part(box(0.025, 0.012, 0.12), '#1d1016', [side * 0.035, 0.42, 0.78], [0, side * 0.5, 0])), ...angryEyes(0.58, 0.4, 0.75, 0.13)
    ],
    '🐗': () => [
        part(soft(0.8, 0.68, 1.0, 0.3, 3), '#6a4630', [0, -0.08, -0.14]), part(soft(0.2, 0.2, 1.0, 0.07, 1), '#33201a', [0, 0.32, -0.2]), part(soft(0.56, 0.5, 0.4, 0.18, 3), '#7a5238', [0, -0.02, 0.42]), part(tube(0.19, 0.21, 0.22, 16), '#d99a86', [0, -0.12, 0.7], FRONT),
        ...[-1, 1].flatMap(side => [part(ball(0.045, 6), '#4a241c', [side * 0.07, -0.11, 0.82]), part(cone(0.065, 0.34, 8), '#fff6e0', [side * 0.25, -0.1, 0.72], [0.4, 0, -side * 0.35]), part(cone(0.12, 0.26, 4), '#4a3022', [side * 0.28, 0.32, 0.34], [0, 0.78, -side * 0.5]), part(pill(0.1, 0.16), '#33201a', [side * 0.24, -0.5, 0.2]), part(pill(0.1, 0.16), '#33201a', [side * 0.24, -0.5, -0.42])]), ...angryEyes(0.14, 0.6, 0.9, 0.18)
    ],
    // Saber-toothed, crouched, patient
    '🐅': () => [
        part(soft(0.62, 0.5, 1.16, 0.22, 3), '#ff8a1a', [0, -0.1, -0.26]), ...[-0.62, -0.38, -0.14, 0.08].map(z => part(soft(0.645, 0.42, 0.08, 0.03, 1), '#3a1c10', [0, -0.04, z])), part(soft(0.44, 0.2, 0.9, 0.09, 2), '#fff0d8', [0, -0.3, -0.26]),
        part(ball(0.5, 18), '#ff9a2a', [0, 0.2, 0.4], [0, 0, 0], [1.05, 0.95, 0.9]), part(soft(0.42, 0.28, 0.26, 0.12, 3), '#fff0d8', [0, 0.02, 0.74]), part(ball(0.075, 8), '#3a1c10', [0, 0.12, 0.9], [0, 0, 0], [1.3, 0.8, 0.7]),
        ...[-1, 1].flatMap(side => [part(cone(0.055, 0.4, 8), '#fffdf2', [side * 0.12, -0.24, 0.82], [Math.PI, 0, 0]), part(ball(0.13, 10), '#ff8a1a', [side * 0.36, 0.62, 0.34], [0, 0, 0], [1, 1, 0.5]), part(ball(0.07, 8), '#fff0d8', [side * 0.36, 0.62, 0.4], [0, 0, 0], [1, 1, 0.5]), part(box(0.16, 0.035, 0.03), '#3a1c10', [side * 0.35, 0.16, 0.72], [0, side * 0.6, side * 0.3]),
            part(pill(0.11, 0.2), '#ff8a1a', [side * 0.24, -0.42, 0.2], [0.4, 0, 0]), part(pill(0.12, 0.2), '#ff8a1a', [side * 0.26, -0.4, -0.7], [-0.3, 0, 0])]),
        part(pill(0.065, 0.46), '#ff8a1a', [0, 0.14, -1.0], [-0.9, 0, 0]), part(ball(0.1, 8), '#3a1c10', [0, 0.36, -1.18]), ...angryEyes(0.32, 0.8, 1.05, 0.21)
    ],
    '🐺': () => [
        part(soft(0.5, 0.46, 0.94, 0.2, 3), '#56607a', [0, -0.18, -0.22]), part(ball(0.35, 16), '#667090', [0, 0.16, 0.32]), part(soft(0.26, 0.2, 0.42, 0.08, 2), '#c9d0e2', [0, 0.04, 0.66]), part(ball(0.06, 8), '#14141c', [0, 0.12, 0.88]),
        ...[-1, 1].flatMap(side => [part(cone(0.11, 0.3, 4), '#56607a', [side * 0.2, 0.48, 0.26], [0, 0.78, -side * 0.15]), part(pill(0.07, 0.24), '#4a5269', [side * 0.17, -0.5, 0.12]), part(pill(0.07, 0.24), '#4a5269', [side * 0.17, -0.5, -0.52]), part(cone(0.03, 0.1, 5), '#ffffff', [side * 0.07, -0.08, 0.78], [Math.PI, 0, 0])]), part(pill(0.11, 0.34), '#4a5269', [0, -0.02, -0.84], [-0.9, 0, 0]), ...angryEyes(0.24, 0.55, 0.85, 0.15)
    ],
    '🐒': () => [
        part(soft(0.46, 0.5, 0.34, 0.16, 3), '#8a5430', [0, -0.2, 0]), part(ball(0.18, 12), '#e8b98a', [0, -0.2, 0.12], [0, 0, 0], [0.9, 1.1, 0.5]), part(ball(0.31, 18), '#8a5430', [0, 0.3, 0]), part(ball(0.24, 14), '#f0c89a', [0, 0.25, 0.12], [0, 0, 0], [1, 0.95, 0.8]),
        ...[-1, 1].flatMap(side => [part(ball(0.12, 10), '#f0c89a', [side * 0.33, 0.32, 0], [0, 0, 0], [0.6, 1, 0.8]), part(ball(0.05, 8), '#1d1210', [side * 0.1, 0.32, 0.31]), part(pill(0.065, 0.2), '#8a5430', [side * 0.15, -0.54, 0.06])]), part(pill(0.065, 0.4), '#8a5430', [0.36, 0.14, 0.04], [0, 0, -0.5]), part(pill(0.065, 0.34), '#8a5430', [-0.34, -0.14, 0.08], [0.3, 0, -0.4]),
        part(hoop(0.15, 0.055, 8, 14, 2.3), '#ffe03a', [0.52, 0.5, 0.06], [0, 0, 0.6]), part(hoop(0.1, 0.02, 5, 10, Math.PI), '#7a2f22', [0, 0.2, 0.32], [0, 0, Math.PI]), part(hoop(0.2, 0.045, 8, 16, 4.4), '#8a5430', [-0.12, -0.3, -0.36], [0, 1.2, 0])
    ]
};

// One shoulder bare, a bone for a pin. You, four hundred thousand years ago
export const hide = () => model([
    part(soft(1.3, 1.05, 0.86, 0.36, 4), '#b5702f', [0, -1.28, -0.12]), part(soft(0.6, 0.4, 0.8, 0.16, 2), '#ffdc1f', [-0.42, -0.9, -0.08]), part(soft(1.5, 0.22, 0.94, 0.09, 2), '#7a4a24', [0.04, -1.0, -0.1], [0, 0, 0.5]),
    ...[[0.2, -1.2, 0.3], [-0.24, -1.5, 0.3], [0.42, -1.5, 0.22], [-0.46, -1.34, 0.2], [0.06, -1.62, 0.28]].map(([x, y, z]) => part(ball(0.11, 8), '#5a3216', [x, y, z], [0, 0, 0], [1.2, 0.9, 0.4])), part(pill(0.045, 0.24), '#fff6e0', [0.36, -0.84, 0.28], [0, 0, 1.2]),
    part(soft(1.12, 0.42, 0.8, 0.14, 2), '#96592a', [0, -1.76, -0.1]), ...Array.from({ length: 7 }, (_, i) => part(cone(0.13, 0.3, 4), '#96592a', [-0.45 + i * 0.15, -2.0, 0.2], [Math.PI, 0, 0]))
], 0.85);
export const wildHead = () => model([
    part(ball(1, 36), '#ffdc1f'), ...Array.from({ length: 15 }, (_, i) => { const a = i / 15 * Math.PI * 2, r = 0.2 + (i % 3) * 0.24; return part(cone(0.17, 0.62, 6), i % 2 ? '#4a2a14' : '#5f381c', [Math.sin(a) * r, 1.0 - r * 0.24, Math.cos(a) * r - 0.2], [Math.cos(a) * r * 1.1 - 0.25, 0, -Math.sin(a) * r * 1.3]); })
], 0.8);
// Carried in the right hand; the flame is drawn by the view
export const torch = () => model([part(tube(0.085, 0.06, 1.35, 8), '#7a4a24', [0, 0.2, 0]), part(ball(0.19, 10), '#33201a', [0, 0.92, 0], [0, 0, 0], [1, 1.2, 1]), ...[0.74, 0.84].map(y => part(hoop(0.13, 0.035, 5, 12), '#c9a06a', [0, y, 0], FLAT))], 0.8);
export const KID = { shirt: '#b5702f', size: 16.5 }; // grown

// ===== BOSS =====
export const rex = () => model([
    part(ball(40, 22), '#4f9a3c', [0, 2, -20], [0.5, 0, 0], [0.92, 1.05, 1.2]), part(ball(30, 18), '#d9e08a', [0, -2, 2], [0.5, 0, 0], [0.82, 1.1, 0.8]), part(soft(62, 34, 56, 12, 4), '#5aa845', [0, 58, 26]), part(soft(60, 16, 52, 8, 3), '#4f9a3c', [0, 34, 25]), part(soft(52, 6, 44, 2, 1), '#7a1c24', [0, 42.5, 24]),
    ...Array.from({ length: 6 }, (_, i) => [part(cone(4, 11, 5), '#fffdf0', [-24 + i * 9.6, 40, 51], [Math.PI, 0, 0]), part(cone(3.4, 9, 5), '#fffdf0', [-21 + i * 8.6, 45, 48])]).flat(), ...[-1, 1].flatMap(side => [...[0, 1, 2].map(i => part(cone(3.6, 10, 5), '#fffdf0', [side * 28, 40, 12 + i * 13], [Math.PI, 0, 0])), part(ball(3, 8), '#1f3a16', [side * 12, 68, 53])]),
    ...[[70, 4, 15], [60, -16, 14], [42, -36, 16], [20, -50, 14], [0, -58, 12]].map(([y, z, s]) => part(cone(s * 0.5, s, 4), '#2f6a2a', [0, y + 8, z], [-0.5 - (70 - y) * 0.012, 0.78, 0])), part(tube(6, 24, 74, 12), '#4f9a3c', [0, -14, -70], [-1.9, 0, 0]),
    ...[-1, 1].flatMap(side => [part(ball(12, 14), '#ffe35a', [side * 20, 78, 34]), part(ball(5, 10), '#1a0c08', [side * 19, 78, 45], [0, 0, 0], [0.5, 1.3, 0.6]), part(soft(25, 7, 12, 3), '#2f6a2a', [side * 20, 88, 38], [0.1, 0, side * 0.42])])
], 0.75);
export const rexArm = () => model([part(pill(4.5, 9), '#4f9a3c', [0, 6, 0]), part(ball(5, 10), '#5aa845', [0, -2, 2]), ...[-3, 3].map(x => part(cone(2, 8, 5), '#fffdf0', [x, -7, 4], [Math.PI, 0, 0]))], 0.85);
export const rexLeg = () => model([part(ball(16, 12), '#4f9a3c', [0, 10, -8], [0, 0, 0], [0.8, 1.2, 1.1]), part(pill(7, 10), '#4f9a3c', [0, -2, 0]), part(soft(22, 10, 30, 4, 2), '#5aa845', [0, -9, 6]), ...[-7, 0, 7].map(x => part(cone(3, 9, 5), '#fffdf0', [x, -11, 23], FRONT))], 0.85);

// ===== THE CLEARING =====
const moss = '#3f7a3a', bark = '#4a3626', stone = '#6f7a82';
const giant = () => model([
    part(new THREE.LatheGeometry([[74, 0], [52, 14], [40, 38], [34, 90], [32, 190], [36, 330]].map(([x, y]) => new THREE.Vector2(x, y)), 14), bark, [0, 0, 0]),
    ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + 0.3; return part(cone(15, 84, 6), i % 2 ? bark : '#3c2b1e', [Math.cos(a) * 58, 11, Math.sin(a) * 46], [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]); }),
    ...Array.from({ length: 12 }, (_, i) => part(ball(13, 8), i % 3 ? moss : '#4f9148', [Math.cos(i * 2.4) * (36 + i % 3 * 5), 16 + i * 14, Math.sin(i * 2.4) * 30], [0, -i * 2.4, 0], [0.45, 1, 1.2])),
    ...[[34, 70, 14], [-36, 104, 10], [38, 136, 8]].map(([x, y, z]) => part(tube(17, 12, 5, 12), '#c98a4b', [x, y, z], [0, 0, 0], [1, 1, 0.8])), ...[[-20, 250], [16, 270], [30, 240]].map(([x, l]) => part(tube(1.6, 1.2, l, 5), '#3f7a3a', [x, 330 - l / 2, 34]))
], 0.5);
// One arching leaf, narrowing to its tip
const frond = (a, length, color, lift = 0.6) => Array.from({ length: 5 }, (_, i) => {
    const t = (i + 0.5) / 5, r = length * t, y = length * lift * Math.sin(t * 2.5), slope = Math.atan(lift * 2.5 * Math.cos(t * 2.5));
    const g = part(ball(1, 8), color, [0, 0, 0], [0, 0, slope], [length * 0.16, 0.9, length * 0.15 * (1.15 - t * 0.95)]);
    return g.applyMatrix4(new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * r, y + 3, Math.sin(a) * r));
});
const fern = () => model(Array.from({ length: 9 }, (_, i) => frond(i * 0.7 + (i % 2) * 0.15, 46 + i % 3 * 10, ['#3f9a4a', '#2f7f3e', '#56b35a'][i % 3])).flat(), 0.45);
const boulder = () => model([part(new THREE.SphereGeometry(40, 8, 6), stone, [0, 20, 0], [0.2, 0.5, 0.1], [1.15, 0.8, 0.9]), part(new THREE.SphereGeometry(22, 7, 5), '#7f8a92', [40, 10, 12], [0, 1, 0.3], [1, 0.8, 1]), part(ball(30, 10), moss, [-6, 40, -2], [0, 0, 0.1], [1.1, 0.34, 0.9]), ...frond(0.6, 26, '#3f9a4a'), ...frond(2.2, 24, '#56b35a')], 0.45);
// A standing stone, with somebody's hands on it
const handStone = () => model([
    part(soft(64, 104, 24, 9, 2), '#7f8a92', [0, 48, 0], [0, 0, 0.05]), part(soft(30, 60, 20, 8, 2), stone, [48, 26, -6], [0, 0.2, -0.16]), part(ball(26, 10), moss, [-4, 98, 0], [0, 0, 0], [1.1, 0.26, 0.5]),
    ...[[-14, 62, '#c9452a', 0.2], [13, 44, '#e08a3a', -0.25], [-10, 30, '#c9452a', 0.05], [16, 76, '#f2e6cf', 0.1]].flatMap(([x, y, color, turn], n) => { const s = n === 2 ? 0.62 : 1; return [part(ball(5.6 * s, 10), color, [x, y, 12.4], [0, 0, 0], [1, 1.1, 0.14]), ...[-0.62, -0.28, 0.04, 0.34, 1.1].map((a, i) => part(pill(1.5 * s, 6 * s), color, [x - Math.sin(a + turn) * 9 * s, y + Math.cos(a + turn) * (i === 4 ? 8 : 10) * s, 12.4], [0, 0, a + turn], [1, 1, 0.35]))]; })
], 0.55);
const ribs = () => model([
    part(soft(128, 8, 9, 3), '#e8dcc4', [0, 34, 0], [0, 0, 0.06]), ...Array.from({ length: 7 }, (_, i) => [-1, 1].map(side => part(hoop(26 + Math.sin(i * 0.5) * 7, 2.7, 7, 12, 1.9), '#f0e6d0', [-48 + i * 16, 12, 0], [side > 0 ? 0 : Math.PI, Math.PI / 2, 0]))).flat(),
    part(ball(20, 14), '#f0e6d0', [80, 24, 0], [0, 0, 0], [1.1, 0.9, 0.9]), ...[-1, 1].flatMap(side => [part(ball(5, 8), '#2a2018', [92, 27, side * 10]), part(hoop(30, 3.2, 8, 14, 1.7), '#fff8e8', [98, 34, side * 12], [0, side * -0.3, -1.9])]), ...frond(1.2, 34, '#3f9a4a')
], 0.5);
const log = () => model([part(tube(17, 20, 120, 14), bark, [0, 17, 0], [0, 0.2, Math.PI / 2]), part(tube(13, 13, 2, 14), '#c9a06a', [59, 17, -12], [0, 0.2, Math.PI / 2]), part(ball(22, 10), moss, [-20, 32, 4], [0, 0, 0], [1.7, 0.35, 0.9]), ...[-30, -8, 22].map((x, i) => part(tube(9 - i, 5, 4, 12), '#d98a4a', [x, 26, 18], [0.3, 0, 0], [1, 1, 0.7])), ...frond(0.9, 30, '#56b35a')], 0.45);
const glowcaps = color => [[0, 0, 24, 13], [17, 8, 16, 9], [-15, 10, 19, 10], [6, 20, 11, 7], [-24, -8, 13, 8]].map(([x, z, h, r]) => ({ stalk: part(tube(r * 0.2, r * 0.3, h, 8), '#dff5ee', [x, h / 2, z]), cap: part(new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, 1.6), color, [x, h - 2, z], [0, 0, 0], [1, 0.75, 1]) }));
const firePit = () => model([...Array.from({ length: 9 }, (_, i) => part(new THREE.SphereGeometry(6.5, 7, 5), i % 2 ? stone : '#5a646c', [Math.cos(i * 0.7) * 21, 4, Math.sin(i * 0.7) * 21])), ...[0, 1.05, 2.1].map(a => part(tube(3.4, 3.4, 34, 8), '#33201a', [0, 8, 0], [0.25, a, Math.PI / 2])), part(tube(17, 17, 2, 14), '#1a1210', [0, 1.4, 0])], 0.6);

// Those who sat here before. Each fire is lit by the time you hold on
export const ANCESTORS = [{ shirt: '#c98a4a', hair: '#4a2c1a', skin: '#eab084' }, { shirt: '#a5703c', hair: '#7a4a26', skin: '#d99a68' }, { shirt: '#d9a862', hair: '#c4beb4', skin: '#f2c49c' }, { shirt: '#8f6238', hair: '#3a241a', skin: '#c98a5c' }];

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2 - 96;
    const caps = (x, z, turn, color) => {
        for (const { stalk, cap } of glowcaps(color)) { set.put(set.solid, model([stalk.clone()]), x, 0, z, turn); set.put(set.lit, cap, x, 0, z, turn); }
        set.glow(x, 1.6, z + 6, 170, color, 0.75);
    };
    const across = Math.max(1, Math.floor((W - 40) / 176)), middle = (across - 1) / 2;
    const row = [handStone, giant, fern, boulder, giant, ribs, fern];
    for (let n = 0; n < across; n++) {
        const x = (n - middle) * 176, make = row[Math.round(Math.abs(n - middle) * 2) % row.length];
        set.thing(make, x, far - (make === giant ? 30 : 0), make === giant ? n : Math.sin(n * 4) * 0.2, [190, 130]);
        if (n % 2 === 0) caps(x + 78, far + 22, n, n % 4 ? '#5affc0' : '#58c8ff'); else set.thing(fern, x + 84, far + 6, n, [110, 90]);
    }
    set.marks.stone = { x: (Math.round(middle) - middle) * 176, z: far };
    const down = Math.max(1, Math.floor((H - 40) / 170)), sides = [boulder, log, fern, ribs, log, boulder];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const z = (n - (down - 1) / 2) * 170 + 60;
        set.thing(sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length], side * (W / 2 + 112), z, -side * Math.PI / 2 + Math.sin(n * 3 + side) * 0.3, [150, 100]);
        caps(side * (W / 2 + 58), z + 70, n + side, side > 0 ? '#5affc0' : '#b48aff');
    }
    // Fires along the far side and in the corners, two people to a fire
    const fires = Math.max(2, Math.min(8, Math.round(W / 190)));
    for (let i = 0; i < fires; i++) {
        const x = ((i + 0.5) / fires - 0.5) * (W - 20), z = -H / 2 - 42;
        set.thing(firePit, x, z, i, [70, 60]);
        set.seat({ x, z, fire: true, people: [{ dx: -34, dz: -6, turn: 1.2 }, { dx: 33, dz: -10, turn: -1.1 }] });
    }
    set.seats.forEach((seat, i) => { seat.order = Math.abs(i - (fires - 1) / 2) * 2 + (i > fires / 2 ? 0.5 : 0); });
    [...set.seats].sort((a, b) => a.order - b.order).forEach((seat, i) => { seat.lights = (i + 0.35) / fires; }); // from the middle outward
    return set.finish();
}
