// Level 6 in 3D: the corridor, and the man in the wheelchair. Same conventions as models3d.js.

import * as THREE from './vendor/three.min.js';
import { FLAT, FRONT, angryEyes, ball, box, hoop, model, part, pill, plant, plate, quad, soft, tube, waterCooler } from './models3d.js';
import { SetBuilder } from './set3d.js';

const WHITE = '#f6f9fc', STEEL = '#b4c0d0', MINT = '#7fc8bd';
const bandage = [[0.62, 0], [0.2, 0.2], [0.2, -0.2], [-0.2, 0.2], [-0.2, -0.2]];

export const TOYS = {
    '📋': () => [
        part(soft(0.86, 1.14, 0.1, 0.07, 2), '#a5703c'), part(box(0.72, 0.94, 0.04), '#ffffff', [0, -0.05, 0.06]), part(soft(0.36, 0.16, 0.1, 0.04), STEEL, [0, 0.52, 0.08]),
        ...[-0.2, -0.3, -0.4].map((y, i) => part(box(0.52 - i * 0.1, 0.035, 0.02), '#9fb0c8', [-0.04 - i * 0.04, y, 0.085])), part(box(0.16, 0.16, 0.02), '#e0405a', [0.22, -0.36, 0.085], [0, 0, 0.1]), ...angryEyes(0.14, 0.09, 1.05, 0.18)
    ],
    '💊': () => [part(ball(0.4, 18), '#ff5a6a', [0, 0.26, 0]), part(tube(0.4, 0.4, 0.3, 20), '#ff5a6a', [0, 0.11, 0]), part(tube(0.4, 0.4, 0.3, 20), WHITE, [0, -0.19, 0]), part(ball(0.4, 18), WHITE, [0, -0.34, 0]), part(hoop(0.4, 0.025, 6, 24), '#d8dfe9', [0, -0.04, 0], FLAT), ...angryEyes(0.16, 0.34, 1, 0.17)],
    // A sticking plaster on little legs
    '🩹': () => [
        part(soft(1.24, 0.5, 0.18, 0.2, 3), '#e8b48a', [0, 0, 0], [0, 0, 0.32]), part(soft(0.5, 0.52, 0.22, 0.06, 2), '#f7dcc0', [0, 0, 0], [0, 0, 0.32]), ...bandage.slice(1).map(([x, y]) => part(ball(0.03, 6), '#c98a5c', [x * 1.9, y * 0.6 + x * 0.6, 0.09])),
        ...[-0.22, 0.22].map(x => part(pill(0.06, 0.14), '#c98a5c', [x, -0.4, 0])), ...angryEyes(0.04, 0.11, 0.95, 0.15)
    ],
    '🖥️': () => [
        part(soft(1.08, 0.82, 0.4, 0.12, 3), WHITE, [0, 0.1, -0.04]), part(soft(0.9, 0.6, 0.06, 0.05, 1), '#10282c', [0, 0.13, 0.16]), ...[[-0.36, -0.08], [-0.22, -0.08], [-0.15, -0.16], [-0.06, 0.02], [0.03, -0.18], [0.1, -0.08], [0.36, -0.08]].slice(1).map(([x, y], i, all) => { const [x0, y0] = i ? all[i - 1] : [-0.36, -0.08]; return part(box(Math.hypot(x - x0, y - y0) + 0.01, 0.03, 0.02), '#4dffa8', [(x + x0) / 2, (y + y0) / 2 + 0.06, 0.2], [0, 0, Math.atan2(y - y0, x - x0)]); }),
        part(tube(0.07, 0.07, 0.34, 10), STEEL, [0, -0.46, -0.04]), part(tube(0.3, 0.34, 0.07, 18), STEEL, [0, -0.64, -0.04]), ...[0, 1].map(i => part(ball(0.045, 8), i ? '#ffd43b' : '#ff5a5a', [0.3 + i * 0.12, -0.24, 0.17])), ...angryEyes(0.26, 0.2, 0.95, 0.18)
    ],
    '🛏️': () => [
        part(soft(0.94, 0.2, 1.3, 0.08, 2), WHITE, [0, -0.1, -0.1]), part(soft(0.9, 0.18, 0.74, 0.08, 2), MINT, [0, 0.02, 0.16]), part(soft(0.66, 0.2, 0.32, 0.1, 3), '#ffffff', [0, 0.08, -0.5]), part(soft(1.0, 0.62, 0.1, 0.06, 2), '#dfe8f2', [0, 0.06, 0.6]), part(soft(1.0, 0.8, 0.1, 0.06, 2), '#dfe8f2', [0, 0.16, -0.76]),
        ...[-1, 1].flatMap(x => [-0.6, 0.5].flatMap(z => [part(tube(0.04, 0.04, 0.34, 8), STEEL, [x * 0.4, -0.34, z]), part(tube(0.1, 0.1, 0.07, 14), '#33384a', [x * 0.4, -0.54, z], [0, 0, Math.PI / 2])])), ...[-1, 1].map(x => part(soft(0.05, 0.2, 0.7, 0.02, 1), STEEL, [x * 0.5, 0.14, -0.1])), ...angryEyes(0.12, 0.68, 1.1, 0.22)
    ],
    '🚑': () => [
        part(soft(0.8, 0.68, 1.0, 0.1, 2), WHITE, [0, 0.12, -0.24]), part(soft(0.78, 0.46, 0.5, 0.12, 3), WHITE, [0, -0.02, 0.44]), part(soft(0.68, 0.26, 0.1, 0.04, 1), '#a8e0f5', [0, 0.14, 0.64], [-0.3, 0, 0]), ...[-1, 1].flatMap(x => [part(box(0.02, 0.12, 1.3), '#ff3d4f', [x * 0.405, -0.06, -0.04]), part(box(0.02, 0.3, 0.1), '#ff3d4f', [x * 0.41, 0.24, -0.3]), part(box(0.02, 0.1, 0.3), '#ff3d4f', [x * 0.41, 0.24, -0.3])]),
        ...[-1, 1].flatMap(x => [-0.44, 0.42].map(z => part(tube(0.19, 0.19, 0.15, 18), '#1c1c26', [x * 0.38, -0.28, z], [0, 0, Math.PI / 2]))), part(soft(0.24, 0.13, 0.16, 0.05), '#ff3d4f', [-0.15, 0.5, 0.06]), part(soft(0.24, 0.13, 0.16, 0.05), '#3d8bff', [0.15, 0.5, 0.06]), part(soft(0.66, 0.1, 0.1, 0.04, 1), STEEL, [0, -0.2, 0.7]), ...angryEyes(0.02, 0.68, 0.95, 0.21)
    ],
    '🎫': () => [part(soft(1.1, 0.62, 0.1, 0.05, 1), '#ffe27a'), ...[-1, 1].map(x => part(tube(0.11, 0.11, 0.14, 14), '#8a6a20', [x * 0.56, 0, 0], FRONT)), part(box(0.03, 0.5, 0.12), '#d9b23c', [0.28, 0, 0]), ...angryEyes(0.04, 0.07, 0.85, 0.15).map(g => g.translate(-0.12, 0, 0))],
    // The nurse who didn't see you
    '👩‍⚕️': () => [
        part(soft(0.6, 0.56, 0.36, 0.16, 3), MINT, [0, -0.16, 0]), part(soft(0.54, 0.24, 0.36, 0.1), '#5aa89c', [0, -0.48, 0]), ...[-0.14, 0.14].map(x => part(soft(0.19, 0.13, 0.3, 0.06), WHITE, [x, -0.63, 0.06])), part(soft(0.16, 0.13, 0.03, 0.015, 1), WHITE, [0.15, -0.06, 0.18]),
        part(ball(0.31, 18), '#c98a5c', [0, 0.36, 0]), part(ball(0.33, 16), '#2a1c1a', [0, 0.43, -0.07], [0, 0, 0], [1.03, 0.92, 1]), part(ball(0.15, 12), '#2a1c1a', [0, 0.72, -0.12]), part(soft(0.4, 0.15, 0.1, 0.04), WHITE, [0, 0.64, 0.14], [-0.3, 0, 0]), part(box(0.1, 0.03, 0.02), '#ff4d5e', [0, 0.66, 0.2]), part(box(0.03, 0.1, 0.02), '#ff4d5e', [0, 0.66, 0.2]),
        ...[-1, 1].flatMap(side => [part(ball(0.05, 8), '#1d1210', [side * 0.11, 0.35, 0.29]), part(pill(0.075, 0.24), MINT, [side * 0.36, -0.06, 0.1], [0.7, 0, -side * 0.5]), part(ball(0.09, 10), '#c98a5c', [side * 0.46, 0.0, 0.28])]), part(hoop(0.09, 0.02, 5, 10, Math.PI), '#5a1f1a', [0, 0.27, 0.27], [0, 0, Math.PI])
    ]
};

// The jacket you threw on when they called
export const hoodie = () => model([
    part(soft(1.32, 1.08, 0.88, 0.36, 4), '#5f6f8f', [0, -1.28, -0.12]), part(hoop(0.42, 0.15, 8, 20), '#546383', [0, -0.84, -0.14], [1.35, 0, 0]), part(soft(0.76, 0.3, 0.1, 0.08, 2), '#546383', [0, -1.5, 0.3]), ...[-1, 1].map(side => part(tube(0.025, 0.025, 0.34, 6), '#ffffff', [side * 0.13, -1.1, 0.34], [0, 0, side * 0.1])), part(soft(0.95, 0.4, 0.7, 0.16), '#39425c', [0, -1.76, -0.1])
], 0.85);

// ===== YOUR FATHER =====
// In head units like the player (1 = head radius), origin on the floor between the wheels, facing +z.
// joy: the ride of his life; calm: looking at his hands
export const wheelchair = () => model([
    part(soft(1.5, 0.2, 1.36, 0.08, 2), '#2f4f78', [0, 1.1, 0]), part(soft(1.5, 1.5, 0.18, 0.08, 2), '#2f4f78', [0, 1.9, -0.68], [-0.08, 0, 0]),
    ...[-1, 1].flatMap(side => [part(hoop(0.98, 0.075, 8, 30), '#23283a', [side * 0.96, 1.0, -0.22], [0, Math.PI / 2, 0]), part(hoop(0.84, 0.035, 6, 28), STEEL, [side * 1.06, 1.0, -0.22], [0, Math.PI / 2, 0]), ...[0, 1, 2, 3].map(i => part(tube(0.022, 0.022, 1.9, 5), STEEL, [side * 0.96, 1.0, -0.22], [i * Math.PI / 4, 0, 0])), part(tube(0.12, 0.12, 0.2, 12), STEEL, [side * 0.96, 1.0, -0.22], [0, 0, Math.PI / 2]),
        part(hoop(0.2, 0.07, 6, 16), '#23283a', [side * 0.62, 0.27, 0.98], [0, Math.PI / 2, 0]), part(tube(0.05, 0.05, 0.84, 8), STEEL, [side * 0.68, 0.72, 0.84], [-0.35, 0, 0]), part(soft(0.2, 0.12, 0.96, 0.05, 2), '#23283a', [side * 0.84, 1.68, 0.02]), part(tube(0.045, 0.045, 0.6, 8), STEEL, [side * 0.84, 1.4, 0.3]),
        part(tube(0.05, 0.05, 0.7, 8), STEEL, [side * 0.66, 2.6, -0.98], [1.25, 0, 0]), part(tube(0.09, 0.09, 0.34, 10), '#23283a', [side * 0.66, 2.7, -1.24], [1.25, 0, 0]), part(soft(0.42, 0.08, 0.5, 0.03, 1), '#23283a', [side * 0.32, 0.26, 1.22])])
], 0.8);
export const father = mood => model([
    part(ball(0.94, 30), '#ffdc1f', [0, 3.56, 0.04]), ...[-1, 1].flatMap(side => [part(ball(0.3, 12), '#f4f4f2', [side * 0.86, 3.72, -0.08], [0, 0, 0], [0.6, 1, 1.1]), part(ball(0.22, 10), '#ffdc1f', [side * 0.92, 3.44, 0.04], [0, 0, 0], [0.5, 1, 0.9]), part(hoop(0.25, 0.04, 8, 20), '#8a6a3a', [side * 0.33, 3.6, 0.92], [0, side * 0.2, 0]),
        mood === 'joy' ? part(hoop(0.14, 0.05, 6, 12, Math.PI), '#21140a', [side * 0.33, 3.57, 0.95]) : part(ball(0.09, 10), '#21140a', [side * 0.33, 3.54, 0.93], [0, 0, 0], [1, 1.1, 0.5]), part(soft(0.34, 0.1, 0.1, 0.045, 2), '#f4f4f2', [side * 0.34, mood === 'joy' ? 4.02 : 3.94, 0.82], [0, 0, side * (mood === 'joy' ? -0.2 : 0.1)]),
        mood === 'joy' ? part(pill(0.17, 0.62), '#b9624a', [side * 0.86, 2.94, 0.22], [0.3, 0, -side * 0.7]) : part(pill(0.17, 0.5), '#b9624a', [side * 0.68, 2.24, 0.34], [0.95, 0, side * 0.2]), part(ball(0.2, 12), '#ffdc1f', mood === 'joy' ? [side * 1.26, 3.36, 0.38] : [side * 0.5, 1.96, 0.78])]),
    part(box(0.2, 0.035, 0.03), '#8a6a3a', [0, 3.62, 0.97]), part(soft(0.6, 0.2, 0.14, 0.09, 3), '#f4f4f2', [0, 3.22, 0.9]), ...(mood === 'joy' ? [part(ball(0.24, 14), '#5a1414', [0, 3.04, 0.8], [0, 0, 0], [1.1, 0.8, 0.5])] : []),
    part(soft(1.2, 1.16, 0.84, 0.36, 4), '#b9624a', [0, 2.12, -0.1]), part(plate([[-0.22, 0.26], [0, -0.3], [0.22, 0.26]], 0.1), '#f4ead6', [0, 2.46, 0.3]), part(soft(1.34, 0.5, 1.36, 0.2, 3), '#4f7f8f', [0, 1.42, 0.36]), part(soft(1.16, 0.96, 0.3, 0.13, 2), '#4f7f8f', [0, 0.9, 1.02], [-0.16, 0, 0]), ...[0.5, 0.9, 1.28].map(y => part(soft(1.18, 0.09, 0.3, 0.04, 1), '#e8c070', [0, y, 1.06 - (y - 0.9) * 0.16], [-0.16, 0, 0])),
    ...[-1, 1].map(side => part(soft(0.36, 0.24, 0.56, 0.11, 2), '#8a5a4a', [side * 0.32, 0.42, 1.3]))
], 0.85);

// ===== BOSS: the bill =====
export const bill = () => model([
    part(soft(72, 112, 4, 1.8), '#fffef6', [0, 12, 0]), part(tube(9, 9, 76, 16), '#f3efdc', [0, 70, -2], [0, 0, Math.PI / 2]), part(tube(5, 5, 78, 12), '#b9895a', [0, 70, -2], [0, 0, Math.PI / 2]), ...[-41, 41].map(x => part(ball(6.5, 10), '#b9895a', [x, 70, -2])),
    part(tube(7, 7, 72, 14), '#f3efdc', [0, -46, 5], [0, 0, Math.PI / 2]), ...[0, 1, 2].map(i => part(soft(60 - i * 8, 3, 30, 1.2), '#f7f3e2', [i * 5 - 4, -50 - i * 2, 18 + i * 9], [0.12 * i, i * 0.2, 0]))
], 0.85);
export const billArm = () => model([part(pill(4.5, 22), '#f3efdc', [0, 0, 0]), part(ball(8, 12), '#fffef6', [0, -17, 0]), part(tube(1.6, 1.6, 26, 8), '#e0405a', [2, -18, 8], [1.1, 0, 0.3])], 0.85);
export const billLeg = () => model([part(pill(5, 12), '#f3efdc', [0, 3, 0]), part(soft(17, 11, 25, 5, 3), '#39425c', [0, -8, 4])], 0.85);
export function paintBill(c, stage, stunned) {
    c.fillStyle = '#fffef6'; c.fillRect(0, 0, 256, 256);
    c.textBaseline = 'middle'; c.fillStyle = '#2a3350'; c.textAlign = 'center'; c.font = '700 40px Fredoka, Arial, sans-serif'; c.fillText(stage, 128, 26, 240);
    c.strokeStyle = '#2a3350'; c.lineCap = 'round'; c.lineWidth = 9;
    const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }, disc = (x, y, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    for (const side of [-1, 1]) {
        const x = 128 + side * 48;
        if (stunned) { line(x - 18, 66, x + 18, 92); line(x + 18, 66, x - 18, 92); continue; }
        disc(x, 80, 29, 19, '#2a3350'); disc(x, 80, 25, 15.5, '#ffffff'); disc(x - side * 5, 82, 11, 9, '#e0405a'); line(x - side * 32, 70, x + side * 28, 54);
    }
    c.font = '500 17px Fredoka, Arial, sans-serif'; c.fillStyle = '#5a6480';
    [['Breathing', '412.00'], ['Breathing (out)', '412.00'], ['Item', '1,960.00'], ['Chair, looking at', '88.00']].forEach(([what, price], i) => { c.textAlign = 'left'; c.fillText(what, 24, 120 + i * 21); c.textAlign = 'right'; c.fillText(price, 232, 120 + i * 21); });
    c.fillStyle = '#e0405a'; c.fillRect(20, 204, 216, 4); c.font = '700 33px Fredoka, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('$ 99,999.99', 128, 230);
}

// ===== THE CORRIDOR =====
const bed = () => model([
    part(soft(112, 12, 52, 5), '#ffffff', [0, 37, 0]), part(soft(72, 9, 54, 4), MINT, [18, 43, 0]), part(soft(28, 11, 40, 5, 3), '#ffffff', [-40, 47, 0]), part(soft(118, 7, 50, 2), STEEL, [0, 27, 0]), ...[[-60, 72], [60, 56]].map(([x, h]) => part(soft(5, h, 54, 2), '#dfe8f2', [x, h / 2 + 8, 0])),
    ...[-50, 50].flatMap(x => [-20, 20].flatMap(z => [part(tube(1.8, 1.8, 20, 8), STEEL, [x, 14, z]), part(tube(4.4, 4.4, 4, 14), '#33384a', [x, 4.5, z], [Math.PI / 2, 0, 0])])), ...[-25, 25].map(z => part(soft(60, 3, 2, 1, 1), STEEL, [0, 58, z])),
    part(tube(1.2, 1.2, 100, 8), STEEL, [-70, 50, -20]), part(soft(13, 20, 5, 3), '#cfeaff', [-70, 92, -20]), part(tube(0.5, 0.5, 50, 5), '#dff2ff', [-62, 62, -14], [0, 0, 0.35])
], 0.55);
const waiting = () => model([part(soft(128, 4, 6, 1.5, 1), STEEL, [0, 20, 0]), ...[-48, -16, 16, 48].flatMap((x, i) => [part(soft(28, 5, 26, 2.5), ['#5a9ad0', '#5a9ad0', '#e0a050', '#5a9ad0'][i], [x, 25, 2]), part(soft(28, 28, 4, 2), ['#5a9ad0', '#5a9ad0', '#e0a050', '#5a9ad0'][i], [x, 43, -11], [-0.14, 0, 0])]), ...[-52, 52].map(x => part(tube(2, 2, 20, 8), STEEL, [x, 10, 0])), part(soft(12, 1, 16, 0.4, 1), '#ff9ac0', [44, 28, 2], [0, 0.3, 0])], 0.55);
const reception = () => model([
    part(soft(132, 44, 40, 4), '#e8f2f2', [0, 22, 0]), part(soft(138, 4, 46, 2), '#c9995f', [0, 46, 0]), part(soft(132, 8, 2, 1, 1), MINT, [0, 30, 20.6]), part(soft(38, 26, 4, 2), '#23283a', [-30, 64, -6], [0, 0.2, 0]), part(tube(2, 2, 10, 8), STEEL, [-30, 50, -6]), part(soft(17, 13, 14, 3), '#e0405a', [24, 54, 2]), part(ball(5, 10), '#ffd564', [50, 51, 8], [0, 0, 0], [1, 0.6, 1]), ...plant(-58, 48, 2, 0.3)
], 0.55);
const vending = () => model([
    part(soft(56, 98, 38, 4), '#d8404f', [0, 49, 0]), part(soft(38, 68, 3, 1.5, 1), '#17303a', [-6, 58, 19]), ...[0, 1, 2, 3].flatMap(r => [0, 1, 2].map(i => part(soft(8, 11, 3, 1.5, 1), ['#ffd43b', '#4dd0b1', '#ff9326', '#6fb1ff', '#ff9ac0'][(r * 2 + i) % 5], [-18 + i * 12, 34 + r * 16, 20.6]))), part(soft(8, 22, 3, 1.5, 1), '#e9edf5', [21, 62, 19.5]), part(soft(38, 10, 3, 1.5, 1), '#23283a', [-6, 13, 19.5])
], 0.6);
const trolley = () => model([...[14, 42].map(y => part(soft(62, 4, 34, 2), STEEL, [0, y, 0])), ...[-28, 28].flatMap(x => [-14, 14].flatMap(z => [part(tube(1.5, 1.5, 44, 8), STEEL, [x, 24, z]), part(tube(3.6, 3.6, 3, 12), '#33384a', [x, 3.6, z], [Math.PI / 2, 0, 0])])), part(soft(22, 14, 18, 3), '#ffffff', [-14, 51, 0]), part(box(9, 2.4, 0.6), '#e0405a', [-14, 51, 9.3]), part(box(2.4, 9, 0.6), '#e0405a', [-14, 51, 9.3]), ...[4, 13, 22].map((x, i) => part(tube(3.4, 3.4, 13, 12), ['#8fd0ff', '#ffb37a', '#b9e07a'][i], [x, 50, 4])), part(soft(40, 12, 24, 4), '#bfe6df', [0, 22, 0])], 0.55);
const flowers = () => model([part(soft(44, 36, 34, 3), '#c9995f', [0, 18, 0]), part(tube(8, 6, 18, 14), '#8fc8e0', [0, 45, 0]), ...Array.from({ length: 10 }, (_, i) => part(ball(6.4, 10), ['#ffd43b', '#ff9ac0', '#ffffff', '#ff8a5c'][i % 4], [Math.cos(i * 2.4) * (4 + i % 3 * 4), 62 + (i % 4) * 5, Math.sin(i * 2.4) * (4 + i % 3 * 4)])), part(soft(16, 11, 1, 0.4, 1), '#ffffff', [15, 42, 12], [-0.2, -0.3, 0])], 0.55);

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2 - 84, row = [[bed, 0], [waiting, 0], [vending, 0], [bed, 0], [trolley, 0.3], [flowers, 0]];
    const across = Math.max(1, Math.floor((W - 60) / 178)), middle = Math.floor(across / 2);
    const rows = (x, z, turn, offset) => { for (const n of [0, 1, 3]) { const dx = [-48, -16, 16, 48][n]; if ((n + offset) % 3 === 1) continue; set.seat({ x: x + dx * Math.cos(turn) + 4 * Math.sin(turn), y: 1, z: z - dx * Math.sin(turn) + 4 * Math.cos(turn), turn, person: true, watch: true }); } };
    for (let n = 0; n < across; n++) {
        const x = (n - (across - 1) / 2) * 178;
        if (n === middle) { set.thing(reception, x, far, 0, [180, 90]); set.marks.desk = { x, z: far }; set.lamp(x, far + 10, { height: 150, size: 260, color: '#ffe0b0' }); continue; }
        const i = n > middle ? n - middle - 1 : middle - n + 1, [make, turn] = row[i % row.length];
        set.thing(make, x, far, turn, [170, 80]);
        if (make === waiting) rows(x, far, 0, n);
    }
    const down = Math.max(1, Math.floor((H - 40) / 178)), sides = [waiting, waterCooler, trolley, waiting, flowers, bed];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const z = (n - (down - 1) / 2) * 178 + 14, make = sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length], x = side * (W / 2 + 88), turn = -side * Math.PI / 2;
        set.thing(make, x, z, turn, [140, 80]);
        if (make === waiting) rows(x, z, turn, n);
    }
    return set.finish();
}
