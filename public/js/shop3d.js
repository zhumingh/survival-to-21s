// Level 4 in 3D: the music shop. Same conventions as models3d.js: characters about 1 unit tall facing +z, furniture in game pixels.

import * as THREE from './vendor/three.min.js';
import { FLAT, FRONT, angryEyes, ball, box, hoop, model, part, pill, plate, quad, soft, tube } from './models3d.js';
import { SetBuilder } from './set3d.js';

const BRASS = '#f2b632', GOLD = '#ffd564', VARNISH = '#b4511f', EBONY = '#1d1a22', IVORY = '#fbf7ea';
// A flat figure-of-eight body, as violins and guitars have
const waisted = (color, top, bottom, depth) => [
    part(ball(top, 18), color, [0, top * 0.95, 0], [0, 0, 0], [1, 0.95, depth / top]), part(ball(bottom, 18), color, [0, -bottom * 0.8, 0], [0, 0, 0], [1, 0.95, depth / bottom]),
    part(soft(top * 1.35, top * 1.1, depth * 1.7, depth * 0.6, 2), color, [0, 0.02, 0])
];

export const TOYS = {
    '🎵': () => [
        part(ball(0.44, 18), '#6a5cff', [-0.12, -0.34, 0], [0, 0, 0.35], [1.14, 0.86, 0.8]), part(soft(0.13, 1.02, 0.15, 0.05, 1), '#5548e0', [0.3, 0.2, 0]),
        part(plate([[0, 0.32], [0, -0.06], [0.28, -0.34], [0.38, -0.1], [0.22, 0.12]], 0.15), '#5548e0', [0.3, 0.38, 0]), ...angryEyes(-0.26, 0.28, 0.95, 0.17).map(g => g.translate(-0.12, 0, 0))
    ],
    '🪇': () => [
        part(ball(0.42, 18), '#ff5a3c', [0, 0.26, 0], [0, 0, 0], [1, 1.12, 1]), part(hoop(0.4, 0.05, 6, 24), '#ffe066', [0, 0.36, 0], FLAT), part(hoop(0.42, 0.05, 6, 24), '#2fc4b2', [0, 0.14, 0], FLAT),
        part(tube(0.085, 0.1, 0.62, 12), '#e8b878', [0, -0.46, 0]), part(ball(0.13, 10), '#c98f4a', [0, -0.78, 0]), ...angryEyes(0.26, 0.36, 1, 0.18)
    ],
    '🥁': () => [
        part(tube(0.56, 0.56, 0.6, 28), '#e0263c', [0, -0.1, 0]), part(tube(0.55, 0.55, 0.06, 28), IVORY, [0, 0.22, 0]), ...[0.2, -0.4].map(y => part(hoop(0.57, 0.055, 8, 30), '#e9edf5', [0, y, 0], FLAT)),
        ...Array.from({ length: 8 }, (_, i) => part(box(0.04, 0.56, 0.04), GOLD, [Math.sin(i * 0.785 + 0.39) * 0.585, -0.1, Math.cos(i * 0.785 + 0.39) * 0.585])),
        ...[-1, 1].flatMap(side => [part(tube(0.035, 0.045, 0.8, 8), '#e8c08a', [side * 0.2, 0.42, 0.04], [0.3, 0, side * 0.9]), part(ball(0.07, 8), '#e8c08a', [side * -0.12, 0.66, 0.14])]), ...angryEyes(-0.04, 0.53, 1, 0.21)
    ],
    '🎺': () => [
        part(new THREE.LatheGeometry([[0.07, -0.5], [0.08, -0.1], [0.12, 0.16], [0.24, 0.32], [0.46, 0.42], [0.5, 0.43]].map(([x, y]) => new THREE.Vector2(x, y)), 24), BRASS, [0, 0.02, 0.22], FRONT),
        part(tube(0.45, 0.45, 0.02, 24), '#8a5208', [0, 0.02, 0.6], FRONT), part(tube(0.2, 0.2, 0.02, 18), '#4a2a04', [0, 0.02, 0.615], FRONT), part(hoop(0.48, 0.04, 6, 26), GOLD, [0, 0.02, 0.65]),
        part(hoop(0.2, 0.065, 8, 18), BRASS, [0, -0.2, -0.2], [0, Math.PI / 2, 0], [1.7, 1, 1]), part(tube(0.05, 0.05, 0.5, 8), BRASS, [0, 0.02, -0.5], FRONT), part(tube(0.11, 0.06, 0.1, 12), '#f5f7fb', [0, 0.02, -0.76], FRONT),
        ...[-0.14, 0, 0.14].flatMap(z => [part(tube(0.06, 0.06, 0.42, 10), GOLD, [0, -0.12, z - 0.18]), part(tube(0.075, 0.075, 0.05, 10), IVORY, [0, 0.14, z - 0.18])]), ...angryEyes(0.42, 0.42, 1.05, 0.2)
    ],
    '🎻': () => [
        ...waisted('#f0692a', 0.34, 0.43, 0.15), part(soft(0.13, 0.66, 0.1, 0.03, 1), EBONY, [0, 0.72, 0.06]), part(ball(0.12, 10), VARNISH, [0, 1.06, 0.03]), ...[-1, 1].flatMap(side => [part(tube(0.028, 0.028, 0.17, 6), EBONY, [side * 0.12, 0.94, 0.04], [0, 0, Math.PI / 2]), part(hoop(0.07, 0.018, 5, 10, 4), EBONY, [side * 0.2, -0.28, 0.15])]),
        part(soft(0.24, 0.04, 0.07, 0.015, 1), '#e8c08a', [0, -0.26, 0.18]), part(soft(0.12, 0.24, 0.05, 0.02, 1), EBONY, [0, -0.56, 0.15]), ...[-0.04, -0.013, 0.013, 0.04].map(x => part(box(0.009, 1.3, 0.01), '#f5f0e0', [x, 0.28, 0.17])),
        part(tube(0.022, 0.022, 1.5, 6), '#7a4420', [0.46, 0.1, 0.16], [0, 0, -0.35]), part(box(0.012, 1.4, 0.03), IVORY, [0.5, 0.1, 0.16], [0, 0, -0.35]), ...angryEyes(0.2, 0.2, 0.95, 0.16)
    ],
    '🎸': () => [
        part(plate([[-0.46, -0.5], [0.4, -0.54], [0.5, -0.2], [0.3, 0.02], [0.48, 0.34], [0.2, 0.24], [-0.16, 0.24], [-0.5, 0.46], [-0.36, 0.02], [-0.54, -0.22]].reverse().reverse(), 0.2), '#ff2f5e', [0, -0.2, 0]), part(ball(0.4, 16), '#ff2f5e', [0, -0.44, 0], [0, 0, 0], [1.22, 0.8, 0.32]),
        part(plate([[-0.28, -0.4], [0.26, -0.4], [0.24, 0.04], [-0.2, 0.04]], 0.23), IVORY, [0, -0.24, 0]), part(soft(0.13, 0.86, 0.12, 0.03, 1), '#e8b878', [0, 0.46, 0.04]), part(plate([[-0.1, -0.1], [0.12, -0.12], [0.2, 0.22], [-0.06, 0.16]], 0.1), EBONY, [0, 0.96, 0.03]),
        ...[-0.5, -0.34].map(y => part(soft(0.26, 0.07, 0.05, 0.02, 1), EBONY, [0, y, 0.13])), ...[[0.36, -0.5], [0.36, -0.36]].map(([x, y]) => part(tube(0.045, 0.045, 0.06, 8), GOLD, [x, y, 0.12], FRONT)), ...angryEyes(-0.1, 0.15, 1.05, 0.19)
    ],
    '🎹': () => [part(soft(0.62, 0.36, 1.1, 0.07), IVORY, [0, -0.1, 0]), part(soft(0.3, 0.26, 0.66, 0.06), EBONY, [0.24, 0.16, -0.2]), ...angryEyes(-0.04, 0.53, 0.85, 0.15)],
    // The shop cat
    '🐈': () => [
        part(ball(0.34, 16), '#4a4654', [0, -0.26, -0.04], [0, 0, 0], [0.95, 1.1, 1.05]), part(ball(0.2, 12), '#f4f1ea', [0, -0.24, 0.2], [0, 0, 0], [0.9, 1.15, 0.6]), part(ball(0.31, 18), '#4a4654', [0, 0.28, 0.1]),
        ...[-1, 1].flatMap(side => [part(new THREE.ConeGeometry(0.11, 0.22, 4), '#4a4654', [side * 0.19, 0.56, 0.08], [0, 0.78, -side * 0.2]), part(ball(0.065, 10), '#c8f060', [side * 0.12, 0.32, 0.36], [0, 0, 0], [1, 1.1, 0.6]), part(box(0.022, 0.1, 0.02), '#16141c', [side * 0.12, 0.32, 0.405]),
            part(ball(0.1, 10), '#f4f1ea', [side * 0.15, -0.58, 0.22], [0, 0, 0], [1, 0.7, 1.3]), ...[0, 1].map(i => part(box(0.24, 0.008, 0.008), '#e8e8f0', [side * 0.26, 0.2 - i * 0.05, 0.36], [0, 0, side * (0.1 - i * 0.2)]))]),
        part(ball(0.035, 8), '#ff9ab0', [0, 0.23, 0.41]), part(hoop(0.3, 0.065, 8, 14, 2.6), '#4a4654', [0.2, -0.2, -0.42], [0, 1.2, 0.4])
    ]
};

// What the player wears now: a cardigan. And the hair has gone gray
export const cardigan = () => model([
    part(soft(1.3, 1.05, 0.86, 0.36, 4), '#3f6b62', [0, -1.28, -0.12]), part(plate([[-0.26, 0.3], [0, -0.5], [0.26, 0.3]], 0.1), '#f4ead6', [0, -1.06, 0.3]), ...[-1.36, -1.52].map(y => part(ball(0.045, 8), '#e8c08a', [0.05, y, 0.34])),
    ...[-1, 1].map(side => part(soft(0.3, 0.26, 0.05, 0.04, 1), '#34594f', [side * 0.38, -1.5, 0.31])), part(soft(0.95, 0.4, 0.7, 0.16), '#5a4a3c', [0, -1.76, -0.1])
], 0.85);
export const KID = { shirt: '#7a5cff', size: 14.5 }; // fifteen, and taller every week

// ===== BOSS: the metronome =====
const pyramid = (top, bottom, h, wide, deep) => { const g = new THREE.CylinderGeometry(top, bottom, h, 4).rotateY(Math.PI / 4).scale(wide, 1, deep).toNonIndexed(); g.computeVertexNormals(); return g; };
export const metronome = () => model([
    part(pyramid(17, 54, 116, 1, 0.62), '#8a4a22', [0, 22, 0]), part(pyramid(14, 44, 98, 0.94, 0.62), '#f0d4a0', [0, 23, 4.4]),
    part(soft(88, 11, 54, 4), '#6a3517', [0, -36, 0]), part(ball(8, 12), GOLD, [0, 84, 0]), ...[-1, 1].map(side => part(tube(5, 5, 8, 12), GOLD, [side * 42, -14, 0], [0, 0, Math.PI / 2]))
], 0.75);
export const pendulum = () => model([part(soft(3.4, 104, 3, 1, 1), '#e9edf5', [0, 46, 0]), part(plate([[-9, -8], [9, -8], [12, 9], [-12, 9]], 6), GOLD, [0, 70, 0])], 0.9);
export const metronomeArm = () => model([part(pill(4.5, 22), '#6a3517', [0, 0, 0]), part(ball(8.5, 12), IVORY, [0, -17, 0])], 0.85);
export const metronomeLeg = () => model([part(pill(5, 12), '#6a3517', [0, 3, 0]), part(soft(17, 11, 25, 5, 3), EBONY, [0, -8, 4])], 0.85);

// ===== FURNITURE =====
export const PIANO = { key: 34, stool: 62 }; // keyboard height, and how far in front of the piano the player sits
export const grandPiano = () => model([
    part(plate([[-70, 22], [-70, -34], [-34, -62], [4, -58], [26, -34], [70, -22], [70, 22]].reverse().map(([x, y]) => [x, y]), 17), EBONY, [0, 41, -6], [Math.PI / 2, 0, 0]),
    part(plate([[-70, 16], [-70, -34], [-34, -62], [4, -58], [26, -34], [70, -22], [70, 16]].reverse(), 2.5), '#2a2631', [-6, 88, -24], [Math.PI / 2, 0.0, 0.62]), part(box(1.6, 52, 1.6), '#3a3542', [34, 70, -20], [0, 0, 0.3]),
    part(soft(138, 5, 26, 1.5), EBONY, [0, 35, 25]), part(soft(126, 3, 17, 1, 1), IVORY, [0, 38.4, 27]), ...Array.from({ length: 27 }, (_, i) => [1, 2, 4, 5, 6].includes(i % 7) ? part(box(2.6, 3, 10), EBONY, [-58.5 + i * 4.5, 40.6, 23.5]) : null).filter(Boolean),
    part(soft(138, 14, 4, 1.5), EBONY, [0, 46, 15]), part(soft(56, 24, 2, 1), '#2a2631', [0, 62, 10], [-0.25, 0, 0]), part(box(22, 18, 0.6), '#fffdf4', [-12, 62, 12], [-0.25, 0, 0]), part(box(22, 18, 0.6), '#fffdf4', [12, 62, 12], [-0.25, 0, 0.03]),
    ...[[-58, 14], [58, 14], [-14, -50]].flatMap(([x, z]) => [part(tube(4.5, 3, 33, 10), EBONY, [x, 17, z]), part(ball(3.4, 8), GOLD, [x, 3, z])]), part(soft(16, 18, 4, 1), GOLD, [0, 10, 8]),
    part(soft(46, 7, 22, 3), '#8a2030', [0, 25, 60]), ...[-18, 18].flatMap(x => [52, 68].map(z => part(tube(2, 1.6, 22, 8), EBONY, [x, 11, z])))
], 0.55);
export const drumKit = () => model([
    part(tube(27, 27, 30, 28), '#e0263c', [0, 27, 0], FRONT), part(tube(25, 25, 1.4, 28), IVORY, [0, 27, 15.6], FRONT), part(hoop(27, 2, 8, 30), '#e9edf5', [0, 27, 15]), part(hoop(9, 1.6, 6, 20), '#e0263c', [0, 27, 16.6]),
    ...[[-19, 62, 15], [19, 62, 15]].flatMap(([x, y, r]) => [part(tube(r, r, 17, 22), '#e0263c', [x, y, -2], [0.35, 0, 0]), part(tube(r - 0.6, r - 0.6, 1, 22), IVORY, [x, y + 8.4, 1.2], [0.35, 0, 0])]),
    part(tube(19, 19, 28, 22), '#e0263c', [47, 24, 10]), part(tube(18, 18, 1, 22), IVORY, [47, 38.6, 10]), part(tube(16, 16, 11, 22), '#e9edf5', [-46, 38, 12]), part(tube(15, 15, 1, 22), IVORY, [-46, 44, 12]),
    ...[[-58, 84, -8, 0.25], [56, 92, -10, -0.3]].flatMap(([x, y, z, a]) => [part(tube(23, 23, 1.2, 28), BRASS, [x, y, z], [0.25, 0, a]), part(ball(4, 10), GOLD, [x, y + 1, z], [0, 0, 0], [1, 0.6, 1]), part(tube(1.1, 1.1, y, 6), '#aab3c4', [x, y / 2, z])]), part(tube(1.4, 1.4, 34, 6), '#aab3c4', [-46, 17, 12])
], 0.55);
const guitar = color => [...waisted(color, 14, 19, 5), part(ball(5, 12), EBONY, [0, 1, 4], [0, 0, 0], [1, 1, 0.3]), part(soft(5.4, 50, 3, 1, 1), '#5a3218', [0, 44, 2]), part(soft(9, 13, 2.6, 1, 1), EBONY, [0, 74, 1]), part(soft(14, 2.4, 2, 0.8, 1), EBONY, [0, -17, 5]), ...[-1.5, 0, 1.5].map(x => part(box(0.3, 88, 0.3), '#f5f0e0', [x, 26, 5]))];
const guitarRack = () => model([
    part(soft(128, 4, 26, 2), '#6a3517', [0, 6, 0]), ...[-60, 60].map(x => part(soft(4, 66, 4, 1.5, 1), '#6a3517', [x, 34, -8])), part(soft(124, 4, 5, 1.5, 1), '#6a3517', [0, 66, -8]),
    ...[['#d98a3c', -43], ['#b4511f', -14.5], ['#2f6f8f', 14.5], ['#e8c070', 43]].flatMap(([color, x]) => guitar(color).map(g => g.applyMatrix4(new THREE.Matrix4().makeRotationX(-0.13).setPosition(x, 31, 3))))
], 0.55);
const cello = () => model([
    ...[[-26, 1, 0], [34, 0.78, 0.2]].flatMap(([x, s, turn]) => [...waisted(x < 0 ? '#9c4318' : '#c4682a', 20, 27, 9), part(soft(6, 62, 5, 1.5, 1), EBONY, [0, 46, 5]), part(ball(5, 10), '#9c4318', [0, 80, 3]), part(soft(18, 2.5, 5, 1, 1), '#e8c08a', [0, -14, 11]), part(soft(7, 20, 3, 1, 1), EBONY, [0, -32, 10]), part(tube(0.9, 0.9, 16, 6), '#e9edf5', [0, -54, 0]),
        ...[-2.4, -0.8, 0.8, 2.4].map(a => part(box(0.4, 94, 0.4), '#f5f0e0', [a, 16, 11])), ...[-1, 1].map(side => part(hoop(4.4, 1, 5, 10, 4), EBONY, [side * 11, -12, 9.4]))]
        .map(g => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, 60 * s, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.14, turn, 0.04)), new THREE.Vector3(s, s, s))))),
    part(soft(84, 4, 34, 2), '#4a2a18', [4, 2, -2])
], 0.55);
const harp = () => model([
    part(tube(3.6, 4.4, 118, 12), GOLD, [38, 59, 0]), part(soft(12, 106, 17, 4), '#c4682a', [-8, 50, 0], [0, 0, 0.5]), part(hoop(34, 4, 8, 20, 2.3), GOLD, [8, 104, 0], [0, 0, 0.5]), part(soft(56, 9, 26, 3), '#8a4a22', [14, 4.5, 0]), part(ball(6, 12), GOLD, [38, 121, 0]),
    ...Array.from({ length: 13 }, (_, i) => part(box(0.5, 94 - i * 5.2, 0.5), i % 7 ? '#f5f0e0' : '#e0263c', [31 - i * 4.1, 62 + i * 1.7, 0]))
], 0.6);
const counter = () => model([
    part(soft(126, 42, 40, 3), '#6a3517', [0, 21, 0]), part(soft(134, 5, 46, 2), '#a5622c', [0, 44, 0]), ...[-42, 0, 42].map(x => part(soft(34, 28, 2, 1.5, 1), '#8a4a22', [x, 22, 20.4])),
    part(soft(30, 18, 24, 3), '#b98a2c', [38, 55, -2]), part(soft(26, 12, 4, 2), GOLD, [38, 68, -8], [-0.35, 0, 0]), ...[0, 1, 2, 3, 4, 5].map(i => part(ball(2, 8), IVORY, [30 + i % 3 * 8, 62 + Math.floor(i / 3) * 3, 8 - Math.floor(i / 3) * 5])),
    part(soft(28, 9, 28, 2), '#5a2f18', [-32, 51, 0]), part(tube(12, 12, 1.4, 24), EBONY, [-32, 56, 0]), part(tube(3, 3, 1.8, 14), '#e0263c', [-32, 56.4, 0]), // a gramophone
    part(new THREE.LatheGeometry([[2, 0], [3, 14], [7, 26], [17, 36], [23, 39]].map(([x, y]) => new THREE.Vector2(x, y)), 20), BRASS, [-46, 58, -8], [0.7, 0, -0.25]), part(new THREE.LatheGeometry([[23, 39], [16, 35], [6, 24], [0, 18]].map(([x, y]) => new THREE.Vector2(x, y)), 20), '#7a4a08', [-46, 58, -8], [0.7, 0, -0.25])
], 0.5);
const upright = () => model([
    part(soft(118, 88, 30, 3), '#7a3d1c', [0, 46, -8]), part(soft(124, 5, 38, 2), '#8f4c24', [0, 92, -6]), part(soft(118, 6, 26, 2), '#7a3d1c', [0, 40, 16]), part(soft(108, 3, 15, 1, 1), IVORY, [0, 44, 18]), ...Array.from({ length: 23 }, (_, i) => [1, 2, 4, 5, 6].includes(i % 7) ? part(box(2.4, 2.6, 8), EBONY, [-49.5 + i * 4.5, 46, 15]) : null).filter(Boolean),
    ...[-54, 54].map(x => part(soft(6, 40, 8, 2), '#5f2e14', [x, 20, 24])), part(soft(40, 24, 2, 1), '#8f4c24', [0, 66, 9], [-0.15, 0, 0]), ...[-40, 40].map(x => part(tube(2.2, 2.6, 12, 8), GOLD, [x, 100, 0])), ...[-40, 40].map(x => part(tube(1.8, 1.8, 10, 8), IVORY, [x, 110, 0]))
], 0.5);
const amps = () => model([
    ...[[0, 25, 0, 54], [2, 74, 0.08, 44]].flatMap(([x, y, turn, s]) => [part(soft(s, s * 0.9, 28, 3), '#26232c', [x, y, 0], [0, turn, 0]), part(soft(s - 8, s * 0.62, 2, 1.5, 1), '#8a7a5c', [x, y - 3, 14], [0, turn, 0]), part(soft(s - 8, 5, 2, 1, 1), GOLD, [x, y + s * 0.37, 14], [0, turn, 0]), ...[0, 1, 2, 3].map(i => part(tube(1.5, 1.5, 2, 8), EBONY, [x - 12 + i * 8, y + s * 0.37, 15.6], FRONT))]),
    part(hoop(13, 1.6, 6, 20), '#e0263c', [34, 4, 24], FLAT), part(hoop(9, 1.6, 6, 20), '#e0263c', [36, 6, 26], [1.4, 0.2, 0])
], 0.5);
const crates = () => model([
    ...[[-24, 0, 0], [26, 0.12, 6]].flatMap(([x, turn, z]) => [part(soft(42, 30, 36, 2), '#b98650', [x, 15, z], [0, turn, 0]), ...Array.from({ length: 9 }, (_, i) => part(soft(34, 32, 1.8, 0.6, 1), ['#e0263c', '#2f6f8f', '#ffd564', '#3f6b62', '#f4ead6', '#7a5cff', '#ff8a5c', '#26232c', '#8fb8e8'][(i * 4 + (x > 0 ? 3 : 0)) % 9], [x, 24 + (i * 7 % 4), z - 14 + i * 3.4], [-0.12, turn, 0]))]),
    part(tube(13, 13, 1, 24), EBONY, [4, 33, 14], [0.2, 0, 0.1]), part(tube(4, 4, 1.4, 14), '#ffd564', [4, 33.4, 14], [0.2, 0, 0.1])
], 0.5);
const xylophone = () => model([
    ...[-1, 1].map(side => part(soft(112, 4, 5, 1.5, 1), '#6a3517', [0, 38, side * 13], [0, side * 0.1, 0])), ...['#e0263c', '#ff8a3c', '#ffd43b', '#8fd14a', '#2fc48a', '#3f9bff', '#6a5cff', '#c45cff'].map((color, i) => part(soft(10, 3.4, 48 - i * 3.2, 1.4), color, [-45 + i * 13, 42, 0])),
    ...[-44, 44].flatMap(x => [-10, 10].map(z => part(tube(2, 2, 36, 8), '#6a3517', [x, 18, z]))), ...[-1, 1].map(side => part(tube(0.9, 0.9, 40, 6), '#e8c08a', [side * 16, 48, 6], [1.2, 0, side * 0.5])), part(ball(4, 10), '#e0263c', [-25, 48, -12]), part(ball(4, 10), '#2f6f8f', [25, 48, -12])
], 0.55);
const musicStand = () => model([
    part(tube(1.4, 1.4, 58, 8), '#33303a', [0, 29, 0]), ...[0, 2.1, 4.2].map(a => part(tube(1.2, 1.2, 24, 6), '#33303a', [Math.cos(a) * 9, 5, Math.sin(a) * 9], [Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1])), part(soft(44, 30, 2, 1), '#33303a', [0, 66, 2], [-0.4, 0, 0]), part(box(19, 25, 0.5), '#fffdf4', [-10.5, 67, 4], [-0.4, 0, 0]), part(box(19, 25, 0.5), '#fffdf4', [10.5, 67, 4], [-0.4, 0, 0.04]),
    ...[-16, -10, -5, 5, 10, 16].map((x, i) => part(ball(1.5, 6), EBONY, [x, 64 + (i * 5 % 9), 5.4 - (i * 5 % 9) * 0.4])), part(soft(26, 20, 22, 4), '#8a2030', [40, 16, 4]), ...[-8, 8].map(x => part(tube(1.4, 1.4, 12, 6), '#33303a', [40 + x, 5, 4]))
], 0.55);

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2 - 92;
    const across = Math.max(1, Math.floor((W - 60) / 178)), middle = Math.floor(across / 2);
    const row = [[guitarRack, 0], [drumKit, 0], [cello, 0], [counter, 0], [harp, 0.2], [upright, 0]];
    for (let n = 0; n < across; n++) {
        const x = (n - (across - 1) / 2) * 178;
        if (n === middle) { set.thing(grandPiano, x, far, 0, [200, 190]); set.marks.piano = { x, z: far }; set.lamp(x, far + 10, { height: 138, size: 330, color: '#ffc070' }); continue; }
        const [make, turn] = row[(n > middle ? n - middle - 1 : middle - n + 1) % row.length];
        set.thing(make, x, far, turn, [180, 110]);
        set.lamp(x, far + 6, { height: 134, size: 230 });
    }
    const down = Math.max(1, Math.floor((H - 40) / 176)), sides = [amps, musicStand, crates, xylophone, cello, amps];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const x = side * (W / 2 + 92), z = (n - (down - 1) / 2) * 176 + 14;
        set.thing(sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length], x, z, -side * Math.PI / 2, [150, 90]);
        set.lamp(x, z, { height: 118, size: 230, color: '#ff9f55' });
    }
    set.marks.door = { x: W / 2 + 40, z: far + 60 };
    return set.finish();
}
