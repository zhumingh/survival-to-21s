// Level 8 in 3D: after people. A dry lake, what fell out of the sky, and one small machine worth carrying.

import * as THREE from './vendor/three.min.js';
import { FLAT, FRONT, angryEyes, ball, box, canvasTexture, hoop, model, part, pill, plate, quad, soft, tube } from './models3d.js';
import { SetBuilder } from './set3d.js';

const RUST = '#b4602c', RUST2 = '#8a4420', STEEL = '#aab2bc', PANEL = '#23406a', SAND = '#c98a52';
const cone = (r, h, sides = 12) => new THREE.ConeGeometry(r, h, sides);

export const TOYS = {
    '🔩': () => [part(tube(0.46, 0.46, 0.3, 6), '#d0d7e2', [0, 0.32, 0]), part(tube(0.2, 0.2, 0.86, 14), '#b9c2d0', [0, -0.22, 0]), ...[0, 1, 2, 3, 4].map(i => part(hoop(0.205, 0.035, 5, 16), '#8f99ab', [0, -0.04 - i * 0.14, 0], [Math.PI / 2 + 0.12, 0, 0])), part(ball(0.12, 8), RUST, [0.34, 0.42, 0.2], [0, 0, 0], [1.3, 0.8, 1]), ...angryEyes(0.32, 0.4, 0.9, 0.17)],
    '🪫': () => [part(soft(0.66, 1.0, 0.5, 0.12, 3), '#3a4252', [0, -0.04, 0]), part(tube(0.16, 0.16, 0.14, 14), STEEL, [0, 0.52, 0]), part(soft(0.68, 0.22, 0.52, 0.06, 1), '#ff4a3a', [0, -0.4, 0]), part(soft(0.5, 0.36, 0.05, 0.03, 1), '#20242e', [0, -0.12, 0.25]), part(soft(0.1, 0.24, 0.05, 0.02, 1), '#ff4a3a', [-0.17, -0.12, 0.28]), ...angryEyes(0.24, 0.26, 1, 0.17)],
    '🥫': () => [part(tube(0.42, 0.42, 0.9, 24), '#d8482e', [0, -0.02, 0]), part(tube(0.425, 0.425, 0.34, 24), '#f7ead0', [0, -0.16, 0]), ...[0.44, -0.48].map(y => part(hoop(0.42, 0.04, 6, 26), STEEL, [0, y, 0], FLAT)), part(tube(0.4, 0.4, 0.04, 24), STEEL, [0, 0.43, 0]), part(tube(0.38, 0.38, 0.03, 22), STEEL, [0.1, 0.62, -0.3], [-1.0, 0, 0.2]), part(ball(0.09, 8), RUST, [-0.36, 0.3, 0.2], [0, 0, 0], [0.5, 1.4, 1]), ...angryEyes(0.16, 0.38, 1, 0.18)],
    '🌪️': () => [...[[0.62, 0.56, 0.1], [0.5, 0.3, 0.11], [0.38, 0.06, 0.1], [0.27, -0.16, 0.09], [0.18, -0.36, 0.08], [0.1, -0.54, 0.07]].map(([r, y, t], i) => part(hoop(r * 0.8, t * 1.5, 8, 22), i % 2 ? '#e8b878' : '#d09a5c', [Math.sin(i * 1.4) * 0.06, y, Math.cos(i * 1.4) * 0.04], [Math.PI / 2 + 0.1 * Math.sin(i), 0, 0])), part(cone(0.42, 1.2, 16), '#c98a4e', [0, 0, 0], [Math.PI, 0, 0]), ...[[0.6, 0.1], [-0.56, 0.4], [0.46, -0.3]].map(([x, y]) => part(ball(0.06, 6), '#8a5a34', [x, y, 0.1])), ...angryEyes(0.38, 0.5, 1.15, 0.22)],
    '📡': () => [
        part(new THREE.SphereGeometry(0.68, 26, 10, 0, Math.PI * 2, 0, 1.1), '#e6ebf2', [0, 0.06, -0.36], [Math.PI / 2 + Math.PI, 0, 0], [1, 1, 1]), part(tube(0.6, 0.6, 0.05, 28), '#c9d1dc', [0, 0.1, -0.02], FRONT), part(hoop(0.6, 0.05, 8, 30), STEEL, [0, 0.1, 0.02]), part(tube(0.03, 0.03, 0.4, 6), STEEL, [0, 0.1, 0.2], FRONT), part(ball(0.09, 10), '#ff5a3c', [0, 0.1, 0.42]),
        part(tube(0.07, 0.1, 0.5, 10), RUST, [0, -0.5, -0.14]), part(tube(0.28, 0.34, 0.1, 16), RUST2, [0, -0.74, -0.14]), part(ball(0.16, 8), RUST, [-0.4, -0.2, 0], [0, 0, 0], [1.2, 0.7, 0.3]), ...angryEyes(0.26, 0.04, 1.15, 0.25)
    ],
    // Coming down
    '🛰️': () => [
        part(soft(0.5, 0.5, 0.66, 0.08, 2), '#e8c24a', [0, 0, 0.1]), part(tube(0.2, 0.26, 0.2, 16), '#e6ebf2', [0, 0, 0.5], FRONT), ...[-1, 1].flatMap(x => [part(soft(0.6, 0.42, 0.05, 0.02, 1), PANEL, [x * 0.6, 0, 0]), ...[-0.16, 0, 0.16].map(d => part(box(0.02, 0.42, 0.06), '#7fa8e0', [x * 0.6 + d, 0, 0])), part(box(0.6, 0.02, 0.06), '#7fa8e0', [x * 0.6, 0, 0])]),
        ...[[0, 0.1, 0.66, '#ff7a1a'], [0.16, -0.12, 0.5, '#ffb52e'], [-0.17, -0.06, 0.54, '#ff4d1f']].map(([x, y, length, color]) => part(cone(0.22, length * 1.5, 10), color, [x, y, -0.3 - length * 0.5], [-Math.PI / 2, 0, 0])), ...angryEyes(0.1, 0.42, 1, 0.17)
    ],
    '🛸': () => [part(soft(0.62, 0.34, 0.54, 0.14, 3), '#f4f6fa'), part(soft(0.42, 0.3, 0.42, 0.04, 1), '#c9995f', [0, -0.34, 0]), part(box(0.07, 0.31, 0.43), '#f0dcae', [0, -0.34, 0]), ...[-1, 1].flatMap(x => [-1, 1].flatMap(z => [part(tube(0.035, 0.035, 0.4, 6), '#8f99ab', [x * 0.34, 0.1, z * 0.28], [z * 0.5, 0, -x * 1.1]), part(tube(0.26, 0.26, 0.025, 18), '#dfe8f5', [x * 0.52, 0.24, z * 0.4])])), ...angryEyes(0.04, 0.26, 0.85, 0.15)],
    // Growing, regardless
    '🌱': () => [part(tube(0.36, 0.3, 0.5, 18), '#c9d1dc', [0, -0.4, 0]), part(tube(0.365, 0.35, 0.22, 18), '#d8482e', [0, -0.38, 0]), part(tube(0.33, 0.33, 0.04, 16), '#5a3a22', [0, -0.14, 0]), part(tube(0.04, 0.055, 0.6, 8), '#6ac24a', [0, 0.14, 0], [0, 0, 0.06]), ...[-1, 1].map(side => part(ball(0.28, 12), side > 0 ? '#7fd858' : '#63c03f', [side * 0.25, 0.46, 0.02], [0, 0, side * 0.55], [1.15, 0.28, 0.7])), part(ball(0.09, 8), '#a8ec7a', [0, 0.54, 0.02], [0, 0, 0], [1, 1.5, 1])]
};

// A poncho cut from a shop awning, goggles, and no one left to dress for
export const poncho = () => model([
    part(cone(1.05, 1.4, 22), '#d0703a', [0, -1.28, -0.1]), ...[-1.08, -1.46, -1.78].map((y, i) => part(hoop(0.42 + i * 0.22, 0.05, 6, 26), i % 2 ? '#2f8f8a' : '#f2d49a', [0, y, -0.1], FLAT)), part(hoop(0.46, 0.14, 8, 22), '#f2d49a', [0, -0.88, -0.1], [1.4, 0, 0]), part(soft(0.95, 0.36, 0.7, 0.16), '#5a4a3c', [0, -1.82, -0.1])
], 0.85);
export const dustyHead = () => model([
    part(ball(1, 36), '#ffdc1f'), ...[-0.35, 0, 0.35].map(a => part(pill(0.05, 0.3), '#f2efe8', [Math.sin(a) * 0.3, 1.08, -0.05], [-0.2, 0, -a * 1.6])), part(hoop(1.0, 0.06, 6, 36), '#5a3a22', [0, 0.52, 0], [1.42, 0, 0], [0.88, 0.88, 1]), ...[-1, 1].flatMap(side => [part(tube(0.23, 0.23, 0.13, 18), '#8a6a3a', [side * 0.27, 0.66, 0.68], [1.0, 0, 0]), part(tube(0.185, 0.185, 0.15, 18), '#8fd8e8', [side * 0.27, 0.67, 0.69], [1.0, 0, 0])])
], 0.8);

// ===== BOSS: scrap collection =====
export const magnet = () => model([
    part(hoop(38, 14, 12, 28, Math.PI), '#e0342e', [0, 34, 0]), ...[-38, 38].flatMap(x => [part(tube(14, 14, 42, 18), '#e0342e', [x, 13, 0]), part(tube(14.4, 14.4, 20, 18), '#dfe6ef', [x, -18, 0])]), part(soft(30, 20, 26, 4), RUST2, [0, 84, 0]), part(tube(3, 3, 24, 8), STEEL, [0, 104, 0]),
    ...[[-38, -34], [38, -34], [-46, -30], [32, -32]].map(([x, y], i) => part(i % 2 ? tube(3, 3, 9, 6) : box(8, 5, 5), i % 2 ? STEEL : RUST, [x, y, 6 - i * 3], [i, i * 0.7, 0.4])), ...[0.5, 1.2, 1.94, 2.64].map(a => part(ball(3, 8), '#ffd43b', [Math.cos(a) * 38, 34 + Math.sin(a) * 38, 13]))
], 0.8);
export const magnetArm = () => model([part(pill(4.5, 22), STEEL, [0, 0, 0]), part(hoop(7, 3, 8, 14, 4.4), RUST2, [0, -18, 0], [0, 0, 2.5])], 0.85);
export const magnetLeg = () => model([part(pill(5, 12), STEEL, [0, 3, 0]), part(soft(19, 11, 28, 3, 2), RUST2, [0, -8, 4])], 0.85);

// ===== WHAT IS LEFT =====
const solar = () => model([
    ...[-34, 34].map(x => part(tube(2.4, 2.4, 44, 8), STEEL, [x, 20, -6], [0.1, 0, x * 0.002])), part(soft(122, 3, 62, 1, 1), STEEL, [0, 42, 0], [0.62, 0, 0.07]), ...[0, 1, 2, 3].flatMap(i => [0, 1].map(j => (i + j * 3) % 7 === 4 ? null : part(box(27, 1.6, 28), j + i === 2 ? '#31527f' : PANEL, [-45 + i * 30, 44 - (j - 0.5) * -17.6 - (j - 0.5) * 35, (j - 0.5) * 25], [0.62, 0, 0.07])).filter(Boolean)),
    part(ball(34, 10), SAND, [-30, -8, 22], [0, 0, 0], [1.6, 0.6, 1])
], 0.55);
const wreckedDish = () => model([part(new THREE.SphereGeometry(62, 24, 10, 0, 6.283, 0, 1.0), '#d8dee8', [0, 12, 0], [2.3, 0, 0.3]), part(hoop(52, 2.4, 6, 30), STEEL, [0, 40, 26], [0.75, 0.2, 0]), ...[0, 2.1, 4.2].map(a => part(tube(1.6, 1.6, 66, 6), STEEL, [Math.cos(a) * 17, 62 + Math.sin(a) * 12, 50], [0.95 + Math.sin(a) * 0.4, 0, Math.cos(a) * 0.5])), part(ball(44, 10), SAND, [10, -14, 16], [0, 0, 0], [1.8, 0.6, 1.1]), part(ball(9, 8), RUST, [-30, 36, 12], [0, 0, 0], [1.4, 1, 0.3])], 0.55);
const turbine = () => model([part(tube(5, 8, 190, 12), '#e2e6ec', [0, 82, 0], [0, 0, 0.16]), part(soft(17, 15, 28, 5), '#e2e6ec', [-16, 178, 4], [0, 0, 0.16]), ...[0.5, 2.6, 4.7].map((a, i) => part(plate([[-4, 0], [4, 0], [2, i === 1 ? 34 : 82], [-1, i === 1 ? 30 : 84]], 2.4), '#f4f6fa', [-16, 178, 20], [0, 0, a])), part(soft(70, 5, 12, 1.5, 1), '#f4f6fa', [44, 5, 22], [0, 0.5, 0.06]), part(ball(26, 10), SAND, [0, -8, 4], [0, 0, 0], [1.7, 0.6, 1.1])], 0.6);
const car = () => model([part(soft(104, 26, 46, 8, 3), RUST, [0, 20, 0], [0, 0, -0.07]), part(soft(56, 22, 40, 8, 3), '#c97a44', [-6, 40, 0], [0, 0, -0.07]), part(soft(46, 13, 41, 3, 1), '#3a2a24', [-6, 41, 0], [0, 0, -0.07]), ...[-34, 34].map(x => part(tube(11, 11, 8, 18), '#2a2422', [x, 11 - x * 0.06, 22], FRONT)), ...[-34, 34].map(x => part(tube(5, 5, 9, 12), STEEL, [x, 11 - x * 0.06, 22], FRONT)), part(ball(30, 10), SAND, [44, -4, 10], [0, 0, 0], [1.5, 0.7, 1.2]), part(ball(22, 10), SAND, [-34, 48, -4], [0, 0, 0], [1.3, 0.3, 1])], 0.5);
const oldPhone = () => model([part(soft(40, 104, 36, 4), '#c8402e', [0, 48, 0], [0.04, 0, 0.1]), part(soft(30, 70, 2, 1, 1), '#8fb8c8', [-2, 56, 18.6], [0.04, 0, 0.1]), part(soft(36, 9, 2, 1, 1), '#fff6e0', [-7, 96, 19], [0.04, 0, 0.1]), part(soft(9, 22, 6, 2, 1), '#23283a', [3, 56, 19], [0, 0, 0.1]), part(ball(26, 10), SAND, [4, -8, 10], [0, 0, 0], [1.5, 0.7, 1.2])], 0.55);
const cairn = () => model([...[[0, 8, 22], [2, 22, 16], [-1, 33, 11], [1, 41, 7]].map(([x, y, r], i) => part(new THREE.SphereGeometry(r, 8, 6), ['#a87a5a', '#b98a66', '#9a6e50', '#c99a74'][i], [x, y, 0], [i, i * 2, 0], [1, 0.52, 0.9])), part(tube(1.2, 1.2, 60, 6), '#8a6a4a', [22, 28, -6], [0, 0, -0.1]), part(plate([[0, -7], [26, -2], [25, 5], [0, 7]], 1), '#e0607a', [25, 52, -6], [0, 0.3, 0])], 0.55);

const signTexture = () => canvasTexture(512, 192, c => { c.fillStyle = '#2f6a5a'; c.fillRect(0, 0, 512, 192); c.strokeStyle = '#f2ead8'; c.lineWidth = 8; c.strokeRect(14, 14, 484, 164); c.fillStyle = '#f2ead8'; c.font = '700 88px Fredoka, Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('HOME', 34, 100, 250); c.textAlign = 'right'; c.font = '600 54px Fredoka, Arial, sans-serif'; c.fillText('31 s →', 482, 104, 160); c.fillStyle = 'rgba(150,80,40,0.45)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse((i * 97) % 512, (i * 61) % 192, 4 + i % 5 * 4, 3 + i % 3 * 5, i, 0, 7); c.fill(); } });

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2 - 92, row = [solar, wreckedDish, car, turbine, solar, oldPhone, cairn];
    const across = Math.max(1, Math.floor((W - 60) / 184)), middle = Math.floor(across / 2);
    for (let n = 0; n < across; n++) {
        const x = (n - (across - 1) / 2) * 184;
        if (n === middle) { // the sign
            for (const side of [-40, 40]) set.put(set.solid, model([part(tube(2.2, 2.2, 78, 8), STEEL, [0, 39, 0], [0, 0, 0.04])]), x + side, 0, far + 20);
            const g = new THREE.PlaneGeometry(112, 42).toNonIndexed(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.85), 3));
            set.put(set.pictures, g, x, 70, far + 24); set.put(set.solid, model([part(soft(116, 46, 3, 1, 1), '#23483e')]), x, 70, far + 21.8); set.thing(cairn, x + 84, far + 6, 0.2, [80, 60]); set.marks.sign = { x, z: far + 20 }; continue;
        }
        set.thing(row[(n > middle ? n - middle - 1 : middle - n) % row.length], x, far, Math.sin(n * 3) * 0.3, [180, 110]);
    }
    const down = Math.max(1, Math.floor((H - 40) / 184)), sides = [car, oldPhone, cairn, solar, wreckedDish, cairn];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const x = side * (W / 2 + 100), z = (n - (down - 1) / 2) * 184 + 14;
        set.thing(sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length], x, z, -side * Math.PI / 2 + Math.sin(n * 5 + side) * 0.4, [150, 100]);
        set.put(set.lit, part(ball(3.6, 8), '#ffd08a'), x - side * 34, 30, z + 84); // path lights that still charge in the sun
        set.put(set.solid, model([part(tube(1.6, 1.6, 28, 8), STEEL, [0, 14, 0]), part(tube(6, 6, 2, 12), PANEL, [0, 34, 0])]), x - side * 34, 0, z + 84);
        set.glow(x - side * 34, 1.6, z + 88, 130, '#ffa040', 0.5);
    }
    return set.finish({ map: signTexture(), rest: { photoLight: 0.8 } });
}
