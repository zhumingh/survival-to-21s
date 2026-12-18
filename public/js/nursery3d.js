// Level 2 in 3D: the toys, the baby, and the nursery around the play mat.
// Same conventions as models3d.js: characters about 1 unit tall facing +z, furniture in game pixels.

import * as THREE from './vendor/three.min.js';
import { LOOK, part, model, box, soft, ball, tube, hoop, pill, plate, angryEyes, quad, canvasTexture, FRONT, FLAT } from './models3d.js';

// ===== TOYS THAT WON'T STAY IN THE BOX =====
export const TOYS = {
    '🍼': () => [
        part(tube(0.33, 0.36, 0.82, 22), '#d6efff', [0, -0.16, 0]),
        part(tube(0.345, 0.365, 0.5, 22), '#fffdf4', [0, -0.31, 0]),
        part(ball(0.36, 16), '#fffdf4', [0, -0.56, 0], [0, 0, 0], [1, 0.3, 1]),
        part(tube(0.31, 0.35, 0.2, 22), '#3fb6e8', [0, 0.32, 0]),
        part(hoop(0.33, 0.035, 6, 22), '#2a93c4', [0, 0.24, 0], FLAT),
        part(ball(0.23, 14), '#ffc27d', [0, 0.45, 0], [0, 0, 0], [1, 0.6, 1]),
        part(pill(0.085, 0.16), '#ffb061', [0, 0.62, 0]),
        ...[0, 1, 2].map(i => part(box(0.12 - i % 2 * 0.04, 0.025, 0.03), '#58a9d6', [0.22, -0.42 + i * 0.13, 0.27], [0, 0.6, 0])),
        ...angryEyes(-0.02, 0.31, 0.95, 0.17)
    ],
    // Seen from the side, so it reads as a sock: leg up, toes to the right
    '🧦': () => [
        part(soft(0.52, 1.0, 0.4, 0.18, 3), '#ff6f9f', [-0.2, 0.2, 0]),
        part(soft(1.02, 0.48, 0.42, 0.2, 3), '#ff6f9f', [0.08, -0.42, 0]),
        part(ball(0.25, 14), '#ffffff', [0.46, -0.43, 0], [0, 0, 0], [0.95, 0.98, 0.86]),
        part(ball(0.2, 12), '#ffffff', [-0.32, -0.5, 0], [0, 0, 0], [0.95, 0.9, 1.08]),
        part(soft(0.6, 0.2, 0.47, 0.08, 2), '#ffffff', [-0.2, 0.68, 0]),
        ...[0.44, -0.14].map(y => part(soft(0.535, 0.09, 0.415, 0.03, 1), '#ffe066', [-0.2, y, 0])),
        ...angryEyes(0.14, 0.2, 0.9, 0.14).map(g => g.translate(-0.2, 0, 0))
    ],
    // A pacifier
    '👶': () => [
        part(ball(0.6, 22), '#8be0cf', [0, 0, 0], [0, 0, 0], [1, 0.74, 0.28]),
        part(ball(0.22, 14), '#ffc27d', [0, 0, -0.26], [0, 0, 0], [1, 1, 1.3]),
        part(tube(0.17, 0.2, 0.14, 16), '#ffffff', [0, -0.2, 0.18], FRONT),
        part(hoop(0.24, 0.065, 8, 22), '#ff8fb3', [0, -0.42, 0.24], [0.3, 0, 0]),
        ...[-1, 1].map(side => part(ball(0.06, 8), '#4ea899', [side * 0.46, -0.02, 0.12])),
        ...angryEyes(0.12, 0.17, 0.95, 0.19)
    ],
    '🦆': () => [
        part(ball(0.56, 20), '#ffd21f', [0, -0.2, -0.04], [0, 0, 0], [1, 0.78, 1.16]),
        part(new THREE.ConeGeometry(0.18, 0.4, 10), '#ffc400', [0, 0.04, -0.66], [-1.0, 0, 0]),
        part(ball(0.38, 18), '#ffd92e', [0, 0.36, 0.2]),
        part(soft(0.36, 0.1, 0.3, 0.05), '#ff8a1f', [0, 0.28, 0.6]),
        part(soft(0.28, 0.07, 0.22, 0.03, 1), '#e36a00', [0, 0.2, 0.57]),
        ...[-1, 1].map(side => part(ball(0.26, 12), '#ffc400', [side * 0.5, -0.14, -0.06], [0, 0, side * 0.35], [0.4, 0.7, 1.15])),
        ...angryEyes(0.47, 0.5, 0.85, 0.15)
    ],
    '🧸': () => [
        part(ball(0.46, 18), '#b87a45', [0, -0.28, 0], [0, 0, 0], [1, 1, 0.86]),
        part(ball(0.31, 14), '#e8c08f', [0, -0.28, 0.17]),
        part(ball(0.41, 20), '#c4864f', [0, 0.32, 0.03]),
        ...[-1, 1].flatMap(side => [
            part(ball(0.16, 12), '#c4864f', [side * 0.31, 0.64, 0], [0, 0, 0], [1, 1, 0.6]),
            part(ball(0.1, 10), '#e8a58a', [side * 0.31, 0.64, 0.07], [0, 0, 0], [1, 1, 0.5]),
            part(pill(0.13, 0.22), '#b87a45', [side * 0.46, -0.14, 0.16], [0.9, 0, side * 0.5]),
            part(pill(0.16, 0.12), '#b87a45', [side * 0.25, -0.66, 0.16], [1.2, 0, 0]),
            part(ball(0.12, 10), '#e8c08f', [side * 0.25, -0.66, 0.37], [0, 0, 0], [1, 1, 0.4])
        ]),
        part(ball(0.18, 12), '#f0d3a8', [0, 0.21, 0.36], [0, 0, 0], [1.15, 0.8, 0.7]),
        part(ball(0.065, 8), '#2a1a14', [0, 0.27, 0.49]),
        part(soft(0.3, 0.12, 0.1, 0.04), '#e8344f', [0, -0.03, 0.34]),
        ...angryEyes(0.42, 0.34, 0.95, 0.17)
    ],
    // A wind-up car: pulls back, then goes
    '🚗': () => [
        part(soft(0.86, 0.36, 1.3, 0.14, 3), '#ff3d3d', [0, -0.12, 0]),
        part(soft(0.66, 0.38, 0.66, 0.13, 3), '#ff5a4d', [0, 0.2, -0.1]),
        part(soft(0.56, 0.24, 0.68, 0.06, 1), '#a8e4ff', [0, 0.22, -0.1]),
        part(box(0.2, 0.02, 1.24), '#ffffff', [0, 0.065, 0]),
        ...[-1, 1].flatMap(x => [-1, 1].flatMap(z => [
            part(tube(0.22, 0.22, 0.17, 18), '#1c1c26', [x * 0.42, -0.3, z * 0.4], [0, 0, Math.PI / 2]),
            part(tube(0.1, 0.1, 0.19, 12), '#ffd43b', [x * 0.43, -0.3, z * 0.4], [0, 0, Math.PI / 2])
        ])),
        part(tube(0.04, 0.04, 0.3, 8), '#d9dee8', [0, 0.02, -0.74], FRONT),
        ...[-1, 1].map(side => part(hoop(0.12, 0.045, 6, 14), '#ffd43b', [side * 0.13, 0.02, -0.92], [0, 0, 0])),
        part(soft(0.6, 0.1, 0.1, 0.04, 1), '#dfe4ee', [0, -0.24, 0.66]),
        ...angryEyes(0, 0.6, 1, 0.23)
    ],
    '🧱': () => [
        part(soft(1.1, 0.5, 0.74, 0.07), '#ff9326'),
        ...[-0.34, 0, 0.34].flatMap(x => [-0.17, 0.17].map(z => part(tube(0.125, 0.125, 0.14, 14), '#ffa94d', [x, 0.31, z]))),
        ...angryEyes(-0.02, 0.36, 0.85, 0.2)
    ],
    // Grandma
    '👵': () => [
        part(soft(0.66, 0.56, 0.4, 0.17, 3), '#a97bd1', [0, -0.16, 0]),
        part(soft(0.6, 0.26, 0.4, 0.1), '#6d4c94', [0, -0.48, 0]),
        ...[-0.14, 0.14].map(x => part(soft(0.2, 0.12, 0.3, 0.06), '#f3c9d8', [x, -0.63, 0.06])),
        ...[0.02, -0.12, -0.26].map(y => part(ball(0.03, 6), '#ffe9a8', [0, y, 0.21])),
        part(ball(0.31, 18), '#ffd9b5', [0, 0.36, 0]),
        part(ball(0.33, 16), '#e9e6ee', [0, 0.44, -0.07], [0, 0, 0], [1.04, 0.9, 1]),
        part(ball(0.16, 12), '#e9e6ee', [0, 0.76, -0.08]),
        ...[-1, 1].flatMap(side => [
            part(hoop(0.085, 0.018, 6, 16), '#c9a227', [side * 0.11, 0.36, 0.3]),
            part(ball(0.035, 8), '#2a1f1f', [side * 0.11, 0.36, 0.29]),
            part(pill(0.085, 0.34), '#a97bd1', [side * 0.42, 0.06, 0.12], [0.5, 0, -side * 0.9]),
            part(ball(0.11, 10), '#ffd9b5', [side * 0.6, 0.22, 0.24])
        ]),
        part(hoop(0.1, 0.022, 5, 10, Math.PI), '#b0443f', [0, 0.27, 0.27], [0, 0, Math.PI])
    ]
};

// ===== THE BABY (head radius 1) =====
// happy: having the time of its life; calm: pacifier in, looking at nothing in particular; cry: you know
export const baby = mood => model([
    part(ball(1, 28), '#ffdc1f'),
    part(hoop(0.16, 0.045, 6, 12, 4.4), '#5b3413', [0.04, 1.08, 0], [0, 0, 0.6]),
    ...[-1, 1].flatMap(side => [
        mood === 'happy' || mood === 'cry'
            ? part(hoop(0.17, 0.05, 6, 12, Math.PI), '#21140a', [side * 0.36, 0.08, 0.9], [-0.1, side * 0.36, mood === 'cry' ? Math.PI : 0])
            : part(ball(0.16, 12), '#21140a', [side * 0.36, 0.1, 0.88], [0, 0, 0], [1, 1.2, 0.5]),
        ...(mood === 'calm' ? [part(ball(0.055, 8), '#ffffff', [side * 0.36 + 0.05, 0.18, 0.97])] : []),
        ...(mood === 'cry' ? [part(ball(0.12, 10), '#8fdcff', [side * 0.5, -0.18, 0.84], [0, 0, 0], [0.8, 1.5, 0.6])] : []),
        part(ball(0.2, 12), '#ff9a5c', [side * 0.62, -0.18, 0.7], [0, side * 0.7, 0], [1, 0.75, 0.25]),
        part(ball(0.24, 12), '#ffdc1f', [side * 0.98, 0, 0], [0, 0, 0], [0.5, 1, 0.9]),
        part(pill(0.17, 0.36), '#8fe0cf', mood === 'calm' ? [side * 0.6, -1.3, 0.2] : [side * 0.78, -0.92, 0.2], [0, 0, side * (mood === 'calm' ? 0.35 : 2.3)]),
        part(ball(0.2, 10), '#ffdc1f', mood === 'calm' ? [side * 0.7, -1.62, 0.22] : [side * 1.04, -0.66, 0.2]),
        part(pill(0.2, 0.3), '#8fe0cf', [side * 0.36, -1.95, 0.28], [0.7, 0, side * 0.25]),
        part(ball(0.23, 10), '#ffffff', [side * 0.4, -2.14, 0.5])
    ]),
    ...(mood === 'happy' ? [part(ball(0.32, 16), '#5a1414', [0, -0.3, 0.84], [0, 0, 0], [1, 0.8, 0.4]), part(ball(0.18, 12), '#ff7f9a', [0, -0.42, 0.93], [0, 0, 0], [1, 0.5, 0.4]), part(box(0.1, 0.07, 0.04), '#ffffff', [0, -0.17, 0.955])]
        : mood === 'cry' ? [part(ball(0.4, 16), '#5a1414', [0, -0.42, 0.78], [0, 0, 0], [1, 1, 0.45])]
        : [part(ball(0.34, 16), '#ff8fb3', [0, -0.36, 0.9], [0.2, 0, 0], [1, 0.75, 0.25]), part(hoop(0.14, 0.045, 6, 14), '#ffffff', [0, -0.44, 1.03])]),
    part(soft(1.15, 1.05, 0.9, 0.42, 4), '#8fe0cf', [0, -1.4, 0]),
    part(ball(0.26, 12), '#ffffff', [0, -1.36, 0.42], [0, 0, 0], [1, 1, 0.2])
], 0.88);

// What the player wears to this shift: striped pajamas, a carrier, and a cloth that has seen things
export const pajamas = () => model([
    part(soft(1.3, 1.05, 0.86, 0.36, 4), '#7fa8d9', [0, -1.28, -0.12]),
    ...[-0.46, -0.2, 0.2, 0.46].map(x => part(soft(0.07, 0.96, 0.88, 0.03, 1), '#d9e8fa', [x, -1.28, -0.115])),
    ...[-1, 1].map(side => part(soft(0.17, 0.95, 0.94, 0.07, 1), '#7a5a44', [side * 0.4, -1.2, -0.1], [0, 0, side * 0.12])),
    part(soft(0.9, 0.62, 0.3, 0.14, 2), '#8f6b50', [0, -1.5, 0.34]),
    part(soft(0.36, 0.12, 0.8, 0.05, 1), '#fffaf0', [0.56, -0.8, -0.05], [0, 0, -0.35]),
    part(soft(0.95, 0.4, 0.7, 0.16), '#5f86b8', [0, -1.76, -0.1])
], 0.85);

// ===== BOSS: a diaper that has been through a lot =====
export const diaper = () => model([
    part(soft(78, 58, 40, 18, 4), '#f4f7fb', [0, 2, -4]),
    part(soft(64, 34, 34, 14, 4), '#e9eef6', [0, -24, -4]),
    part(soft(84, 14, 44, 6, 2), '#ffffff', [0, 30, -4]),
    ...[-1, 1].flatMap(side => [
        part(soft(20, 13, 5, 2, 1), '#7cc4ff', [side * 33, 22, 18], [0, 0, side * 0.12]),
        part(hoop(14, 3.4, 8, 18), '#cfd8e6', [side * 25, -26, -2], [0, Math.PI / 2, 0])
    ]),
    ...[[-22, 44, 0.3], [2, 50, -0.2], [24, 43, 0.4]].map(([x, y, a]) => part(pill(3, 11), '#9ccc3c', [x, y, -2], [0, 0, a]))
], 0.8);
export const chubbyArm = () => model([part(pill(7, 14), '#f2c49a', [0, 0, 0]), part(ball(9, 12), '#f7cfa8', [0, -15, 0])], 0.85);
export const chubbyLeg = () => model([part(pill(9, 8), '#f2c49a', [0, 2, 0]), part(soft(19, 11, 25, 5, 3), '#f7cfa8', [0, -8, 4])], 0.85);

// ===== THE THING ON THE SHELF THAT IS ALWAYS LISTENING (about 34 px tall, face toward +z) =====
export const helperBot = () => model([
    part(soft(24, 30, 22, 10, 4), '#eef2fa', [0, 17, 0]),
    part(soft(19, 13, 3, 5, 3), '#10131f', [0, 22, 10.6]),
    part(tube(11, 12.5, 3, 24), '#c3cbe0', [0, 1.5, 0])
], 0.75);

// ===== FURNITURE =====
const WOOD = '#c9996b', PALE = '#efe3d0', WHITE = '#f3f0ea';

export const crib = () => model([
    ...[-1, 1].flatMap(x => [-1, 1].map(z => part(soft(6, 82, 6, 2, 1), WOOD, [x * 64, 41, z * 30]))),
    ...[-1, 1].flatMap(x => [part(soft(6, 5, 60, 2, 1), WOOD, [x * 64, 78, 0]), part(soft(4, 44, 56, 1, 1), PALE, [x * 64, 54, 0])]),
    ...[-1, 1].flatMap(z => [72, 24].map(y => part(soft(126, 5, 5, 2, 1), WOOD, [0, y, z * 30]))),
    ...[-1, 1].flatMap(z => Array.from({ length: 11 }, (_, i) => part(tube(1.5, 1.5, 46, 7), PALE, [-55 + i * 11, 48, z * 30]))),
    part(soft(122, 11, 54, 4), '#fbfaf5', [0, 29, 0]),
    part(soft(70, 5, 56, 2), '#8fb8e8', [26, 36, 0]),
    part(soft(26, 8, 36, 4), '#ffffff', [-44, 38, 0]),
    // The mobile: moon and stars on strings
    part(tube(1.6, 1.6, 70, 8), WOOD, [-64, 110, -24]),
    part(tube(1.4, 1.4, 54, 8), WOOD, [-39, 144, -14], [0, -0.4, Math.PI / 2]),
    part(hoop(17, 1.4, 6, 22), WOOD, [-14, 134, -2], FLAT),
    ...[['#ffe066', 0], ['#ff9ec0', 1], ['#9fe3d0', 2], ['#a9c8ff', 3]].flatMap(([color, i]) => {
        const a = i * Math.PI / 2 + 0.4, x = -14 + Math.cos(a) * 17, z = -2 + Math.sin(a) * 17;
        return [part(tube(0.4, 0.4, 14, 4), '#ffffff', [x, 127, z]), part(ball(5, 10), color, [x, 117, z], [0, 0, 0], [1, 1, 0.55])];
    })
], 0.5);

const dresser = () => model([
    part(soft(124, 62, 48, 3), WHITE, [0, 37, 0]),
    ...[-54, 54].flatMap(x => [-18, 18].map(z => part(tube(3, 2, 8, 8), WOOD, [x, 4, z]))),
    ...[22, 41, 59].flatMap((y, r) => [-30, 30].flatMap(x => [part(soft(56, 16, 3, 1.5, 1), ['#bcd7ee', '#f5c6d3', '#d5e8c8'][r], [x, y, 24]), part(ball(2.4, 8), WOOD, [x, y, 27])])),
    part(soft(64, 7, 42, 3), '#a7d8c9', [-24, 71, 0]),  // changing pad
    part(soft(18, 14, 14, 2), '#ffffff', [36, 75, -8]), part(soft(14, 3, 10, 1, 1), '#8fc7ff', [36, 83, -8]),
    ...plumpLamp(52, 68, 4)
], 0.5);

// A mushroom night light
function plumpLamp(x, y, z) {
    return [part(tube(4, 5, 12, 12), '#fff4df', [x, y + 6, z]), part(ball(12, 16), '#ffb74d', [x, y + 14, z], [0, 0, 0], [1, 0.66, 1])];
}

const shelf = () => model([
    ...[4, 38, 72, 104].map(y => part(soft(118, 4, 30, 1.5, 1), PALE, [0, y, 0])),
    ...[-58, 58].map(x => part(soft(4, 104, 30, 1.5, 1), PALE, [x, 54, 0])),
    part(box(114, 100, 2), '#9fb4cf', [0, 54, -14]),
    ...[8, 42, 76].flatMap((y, r) => Array.from({ length: 9 }, (_, i) => {
        const h = 19 + (i * 7 + r * 5) % 9;
        return (i + r * 2) % 7 < 5 ? [part(soft(7.5, h, 20, 1, 1), ['#e8646a', '#5fa8e0', '#f2b84b', '#6fc49a', '#a983d6'][(i + r) % 5], [-48 + i * 10, y + h / 2, 0], [0, 0, i % 4 === 3 ? 0.16 : 0])] : [];
    }).flat()),
    part(ball(9, 14), '#ff8f6b', [44, 51, 4]), part(ball(7, 12), '#ffd43b', [40, 83, 4])
], 0.5);

const rocker = () => model([
    part(soft(52, 8, 48, 3), '#7fa39a', [0, 30, 0]), part(soft(52, 56, 8, 4), '#8fb3aa', [0, 58, -22], [-0.16, 0, 0]),
    ...[-1, 1].flatMap(side => [
        part(soft(7, 5, 46, 2, 1), WOOD, [side * 28, 48, 0]), part(tube(2, 2, 20, 8), WOOD, [side * 28, 38, 18]),
        part(hoop(60, 2.6, 6, 18, 1), WOOD, [side * 24, 62, 0], [0, Math.PI / 2, -Math.PI / 2 - 0.5]),
        part(tube(2, 2, 26, 8), WOOD, [side * 24, 15, 16]), part(tube(2, 2, 26, 8), WOOD, [side * 24, 15, -16])
    ]),
    part(soft(40, 4, 60, 2), '#f2d7a6', [4, 38, 4], [0.08, 0.2, 0])
], 0.5);

const tent = () => model([
    part(new THREE.ConeGeometry(62, 118, 4, 1, true), '#f1e6d2', [0, 59, 0], [0, Math.PI / 4, 0]),
    part(plate([[-20, 0], [20, 0], [0, 64]], 2), '#2c2540', [0, 1, 43.4], [-0.35, 0, 0]),
    ...[-1, 1].map(side => part(plate(side > 0 ? [[14, 0], [30, 0], [0, 68]] : [[-30, 0], [-14, 0], [0, 68]], 2), '#f7a8a0', [0, 1, 44.6], [-0.35, 0, 0])),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(tube(1.8, 1.8, 150, 7), WOOD, [x * 18, 70, z * 18], [-z * 0.335, 0, x * 0.335]))
], 0.5);

const toyChest = () => model([
    part(soft(88, 38, 48, 4), '#6f9fd8', [0, 20, 0]), part(soft(92, 6, 50, 2), '#8fb9ea', [0, 50, -24], [-1.2, 0, 0]),
    ...[-26, 0, 26].map((x, i) => part(ball(6, 5), ['#ffe066', '#ff9ec0', '#a8ead8'][i], [x, 20, 24], [0, 0, 0], [1, 1, 0.3])),
    part(ball(15, 16), '#ff6b5e', [-22, 44, 2]), part(soft(18, 18, 18, 3), '#ffd43b', [8, 45, 8], [0.4, 0.5, 0.2]), part(ball(12, 14), '#74d3a5', [28, 42, -6]),
    part(pill(5, 26), '#b58be0', [20, 52, 10], [0.5, 0, 0.8])
], 0.5);

// Asleep, unlike anyone else
const bigTeddy = () => model([
    part(ball(32, 20), '#a6754a', [0, 30, 0], [0, 0, 0], [1, 0.95, 0.9]), part(ball(22, 16), '#d9b387', [0, 29, 13]),
    part(ball(25, 20), '#b5835a', [0, 72, 4]),
    ...[-1, 1].flatMap(side => [
        part(ball(10, 12), '#b5835a', [side * 19, 92, 0], [0, 0, 0], [1, 1, 0.6]), part(ball(6, 10), '#dba48e', [side * 19, 92, 4], [0, 0, 0], [1, 1, 0.5]),
        part(pill(10, 18), '#a6754a', [side * 33, 38, 10], [0.7, 0, side * 0.5]), part(pill(12, 16), '#a6754a', [side * 20, 12, 28], [1.4, 0, 0]),
        part(hoop(4.5, 1, 5, 10, Math.PI), '#2a1a14', [side * 9, 74, 27], [0, 0, Math.PI])
    ]),
    part(ball(10, 12), '#e6c9a0', [0, 64, 25], [0, 0, 0], [1.15, 0.8, 0.7]), part(ball(3.6, 8), '#2a1a14', [0, 68, 32])
], 0.5);

const letters = () => model([
    ...[[-16, 14, 0, '#ff7b72', 0.15], [16, 14, 4, '#5fb4ff', -0.2], [0, 42, 2, '#ffd257', 0.35], [44, 14, -14, '#74d3a5', 0.6]].flatMap(([x, y, z, color, turn]) => [
        part(soft(28, 28, 28, 4), color, [x, y, z], [0, turn, 0]),
        ...[0, 1].map(i => part(hoop(6.5, 2, 6, 14, i ? Math.PI : Math.PI * 2), '#ffffff', [x + Math.sin(turn + i * Math.PI / 2) * 14.2, y, z + Math.cos(turn + i * Math.PI / 2) * 14.2], [0, turn + i * Math.PI / 2, 0]))
    ])
], 0.55);

const laundry = () => model([
    part(tube(34, 27, 42, 20), '#e6d5b8', [0, 21, 0]), ...[12, 24, 36].map(y => part(hoop(29.5 + y * 0.14, 1.6, 6, 24), '#cdb88f', [0, y, 0], FLAT)),
    ...[['#8fb8e8', -14, 46, 6], ['#ffffff', 10, 50, -8], ['#ff9ec0', 12, 45, 12], ['#ffe08a', -10, 54, -8], ['#a8ead8', 0, 60, 4]].map(([color, x, y, z], i) => part(ball(17, 10), color, [x, y, z], [i, i * 2, 0], [1.2, 0.6, 1])),
    part(soft(26, 3, 18, 1.4), '#ff9ec0', [44, 2, 22], [0, 0.6, 0])
], 0.5);

const stacker = () => model([
    part(tube(27, 29, 7, 24), WHITE, [0, 3.5, 0]), part(tube(3, 4, 74, 12), WHITE, [0, 40, 0]),
    ...[['#ff6b6b', 24, 14], ['#ffa94d', 21, 28], ['#ffe066', 18, 41], ['#74d3a5', 15, 53], ['#6fb1ff', 12, 63]].map(([color, r, y]) => part(hoop(r - 5, 7, 10, 24), color, [0, y, 0], FLAT)),
    part(ball(7, 12), '#b58be0', [0, 78, 0])
], 0.5);

// ===== SNAPSHOTS: the moments that don't come back =====
const PHOTOS = 10, CELL = 256;
const photoTexture = () => canvasTexture(CELL * PHOTOS, CELL, c => {
    const disc = (x, y, r, color, ry = r) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); };
    const rect = (x, y, w, h, color, r = 0) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    const arc = (x, y, r, from, to, w = 5, color = '#3a2210') => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, from, to); c.stroke(); };
    const face = (x, y, r, look = 'smile') => {
        disc(x, y, r, LOOK.skin);
        for (const side of [-1, 1]) {
            if (look === 'asleep') arc(x + side * r * 0.4, y - r * 0.05, r * 0.16, 0.2, Math.PI - 0.2, r * 0.08);
            else if (look === 'laugh') arc(x + side * r * 0.4, y, r * 0.17, Math.PI, 0, r * 0.08);
            else disc(x + side * r * 0.38, y - r * 0.05, r * 0.11, '#2a1608');
            disc(x + side * r * 0.66, y + r * 0.25, r * 0.16, 'rgba(255,120,80,0.6)');
        }
        if (look === 'laugh') { c.fillStyle = '#5a1414'; c.beginPath(); c.arc(x, y + r * 0.25, r * 0.34, 0, Math.PI); c.fill(); }
        else if (look === 'wow') disc(x, y + r * 0.42, r * 0.14, '#5a1414');
        else arc(x, y + r * 0.2, r * 0.28, 0.3, Math.PI - 0.3, r * 0.08);
        arc(x, y - r * 1.08, r * 0.15, 0.5, 4.6, r * 0.08, LOOK.hair);
    };
    const scenes = [
        () => { rect(0, 0, 256, 256, '#f7d7c4'); face(128, 134, 72, 'laugh'); },                                             // first smile
        () => { rect(0, 0, 256, 256, '#bfe3f5'); rect(28, 140, 200, 80, '#ffffff', 34); face(120, 112, 44, 'laugh'); for (let i = 0; i < 9; i++) disc(46 + i * 21, 146 + Math.sin(i * 3) * 9, 15, 'rgba(255,255,255,0.95)'); disc(196, 124, 15, '#ffd21f'); }, // bath
        () => { rect(0, 0, 256, 256, '#47507f'); disc(206, 48, 22, '#fff2c4'); face(108, 130, 62, 'asleep'); rect(60, 176, 150, 80, '#7fa8d9', 30); face(150, 176, 32, 'asleep'); }, // asleep on your chest
        () => { rect(0, 0, 256, 256, '#dff0cf'); rect(0, 196, 256, 60, '#c99a68'); face(128, 92, 36, 'wow'); rect(100, 126, 56, 54, '#8fe0cf', 18); rect(102, 174, 18, 30, '#8fe0cf', 8); rect(140, 170, 18, 26, '#8fe0cf', 8); }, // first steps
        () => { rect(0, 0, 256, 256, '#ffe6a8'); rect(58, 168, 140, 56, '#ff9ec0', 12); rect(58, 160, 140, 20, '#ffffff', 10); rect(122, 122, 12, 42, '#6fb1ff', 4); disc(128, 112, 9, '#ff9326', 14); face(48, 92, 28, 'wow'); face(208, 88, 32); }, // one candle
        () => { rect(0, 0, 256, 256, '#e3d4f2'); face(110, 148, 58, 'wow'); rect(132, 22, 104, 56, '#ffffff', 22); c.fillStyle = '#4a3a6a'; c.font = '700 34px Fredoka, Arial'; c.fillText('ma…?', 146, 60); }, // first word
        () => { rect(0, 0, 256, 256, '#f6efe2'); face(94, 116, 50); rect(140, 110, 92, 110, '#fffdf6', 4); arc(186, 150, 22, 0, 7, 6, '#f2a51f'); arc(186, 196, 14, 3.4, 6, 6, '#2d6fd0'); }, // first drawing
        () => { rect(0, 0, 256, 150, '#a9dcf5'); rect(0, 150, 256, 106, '#f0d9a0'); disc(210, 44, 24, '#ffe066'); face(84, 138, 36, 'laugh'); face(160, 128, 46, 'laugh'); }, // the sea
        () => { rect(0, 0, 256, 256, '#f3cfd8'); face(88, 120, 46); face(170, 136, 34, 'laugh'); disc(88, 72, 44, '#e9e6ee', 22); },   // with grandma
        () => { rect(0, 0, 256, 256, '#d4e3f7'); rect(150, 70, 78, 186, '#8a5a3a'); rect(160, 80, 58, 176, '#6f4630'); face(86, 112, 42, 'smile'); rect(56, 148, 60, 70, '#ff7d7d', 16); rect(104, 154, 26, 50, '#6fb1ff', 8); } // first day of school
    ];
    scenes.forEach((draw, i) => {
        c.save();
        c.translate(i * CELL, 0);
        c.beginPath(); c.rect(0, 0, CELL, CELL); c.clip();
        draw();
        c.restore();
    });
});

// ===== THE ROOM =====
// Same shape as buildOffice(): a group whose userData the view lights and dims. Its "seats" are the snapshots.
export function buildNursery(W, H, dot, material) {
    const solid = [], pictures = [], glows = [], shadows = [], seats = [], marks = {};
    const matrix = new THREE.Matrix4();
    const place = (list, geometry, x, y, z, turn = 0) => list.push(geometry.clone().applyMatrix4(matrix.makeRotationY(turn).setPosition(x, y, z)));
    const made = {};
    const furniture = (name, make, x, z, turn, shade = 150) => {
        place(solid, made[name] ??= make(), x, 0, z, turn);
        place(shadows, quad(turn % Math.PI ? shade * 0.75 : shade * 1.2, turn % Math.PI ? shade * 1.2 : shade * 0.75, '#000000'), x, 0.8, z);
    };
    const glow = (x, y, z, size, color, k = 1) => place(glows, quad(size, size, new THREE.Color(color).multiplyScalar(k)), x, y, z);

    // Far side: the crib in the middle, everything else around it
    const across = Math.max(1, Math.floor((W - 60) / 172)), middle = Math.floor(across / 2);
    const row = [['dresser', dresser], ['rocker', rocker], ['shelf', shelf], ['tent', tent], ['toyChest', toyChest], ['shelf', shelf]];
    for (let n = 0, k = 0; n < across; n++) {
        const x = (n - (across - 1) / 2) * 172, z = -H / 2 - 88;
        if (n === middle) { furniture('crib', crib, x, z, 0); marks.crib = { x, z }; glow(x, 1.4, z + 50, 230, '#5f78c8', 0.35); continue; }
        const [name, make] = row[(n > middle ? n - middle - 1 : middle - n + 1) % row.length];
        furniture(name, make, x, z, name === 'rocker' ? -0.35 : 0);
        if (name === 'dresser') { glow(x + 52, 69, z + 6, 120, '#ff9a3d', 0.9); glow(x + 40, 1.4, z + 60, 300, '#ff8a2e', 0.6); }
        k++;
    }
    // Along the sides: things to trip over
    const down = Math.max(1, Math.floor((H - 40) / 172));
    const sides = [['bigTeddy', bigTeddy], ['letters', letters], ['laundry', laundry], ['stacker', stacker], ['toyChest', toyChest], ['bigTeddy', bigTeddy]];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const z = (n - (down - 1) / 2) * 172 + 20, [name, make] = sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length];
        furniture(name, make, side * (W / 2 + 92), z, -side * Math.PI / 2, 110);
    }
    // The assistant in the corner, with its little blue light
    marks.bot = { x: W / 2 + 46, z: -H / 2 - 40 };
    place(solid, helperBot(), marks.bot.x, 0, marks.bot.z, -0.7);
    place(shadows, quad(60, 60, '#000000'), marks.bot.x, 0.9, marks.bot.z);
    glow(marks.bot.x - 6, 1.5, marks.bot.z + 8, 110, '#3f9bff', 0.7);

    // Snapshots around the mat
    const count = Math.min(PHOTOS, Math.max(5, 2 * Math.max(1, Math.round(H / 240)) + Math.max(3, Math.round(W / 320))));
    const perSide = Math.max(1, Math.round(H / 240));
    for (let i = 0; i < count; i++) {
        const onSide = i < perSide * 2, far = count - perSide * 2;
        const x = onSide ? (i % 2 ? 1 : -1) * (W / 2 + 33) : ((i - perSide * 2 + 0.5) / far - 0.5) * (W - 40);
        const z = onSide ? (Math.floor(i / 2) + 0.5) / perSide * H - H / 2 - 50 : -H / 2 - 30;
        const turn = Math.sin(i * 7.3) * 0.3, tilt = 0.32;
        const standing = g => g.rotateX(tilt).translate(0, 9, 0);
        place(solid, standing(model([part(soft(40, 1.6, 46, 0.7, 1), '#fffdf6')], 1)), x, 0, z, turn);
        const picture = new THREE.PlaneGeometry(34, 34).toNonIndexed().rotateX(-Math.PI / 2).translate(0, 1.2, -3.5);
        for (let n = 0; n < picture.attributes.uv.count; n++) picture.attributes.uv.setX(n, (i + picture.attributes.uv.getX(n)) / PHOTOS);
        picture.setAttribute('color', new THREE.BufferAttribute(new Float32Array(picture.attributes.position.count * 3).fill(1), 3));
        place(pictures, standing(picture), x, 0, z, turn);
        place(shadows, quad(62, 66, '#000000'), x, 0.7, z);
        seats.push({ x, z, turn: 9, desk: i, here: 1, rank: 0, photo: true });
    }
    [...seats].sort((a, b) => Math.sin(a.desk * 12.9) - Math.sin(b.desk * 12.9)).forEach((seat, rank) => { seat.rank = rank; });

    const flat = { map: dot, vertexColors: true, transparent: true, depthWrite: false };
    const group = new THREE.Group();
    const add = (list, m, order) => {
        const mesh = new THREE.Mesh(THREE.mergeGeometries(list), m);
        mesh.renderOrder = order;
        group.add(mesh);
        return mesh;
    };
    add(solid, material, 0);
    const photos = add(pictures, new THREE.MeshBasicMaterial({ map: photoTexture(), vertexColors: true, toneMapped: false }), 0);
    add(shadows, new THREE.MeshBasicMaterial({ ...flat, opacity: 0.75 }), 1);
    group.userData = {
        seats, marks, screens: photos.material, photoLight: 0.62,
        glows: add(glows, new THREE.MeshBasicMaterial({ ...flat, opacity: 0.4, blending: THREE.AdditiveBlending, toneMapped: false }), 2).material,
        deskLights: [{ mesh: photos, full: photos.geometry.attributes.color.array.slice(), perDesk: 6 }]
    };
    return group;
}
