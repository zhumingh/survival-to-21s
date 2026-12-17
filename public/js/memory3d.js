// Level 7 in 3D: the quiet house. Everything from the earlier levels comes back here, with its face missing.

import * as THREE from './vendor/three.min.js';
import { FLAT, MODELS, ball, box, desk, faceless, hoop, model, part, pill, plant, soft, tube } from './models3d.js';
import { TOYS as NURSERY, crib } from './nursery3d.js';
import { TOYS as PITCH } from './pitch3d.js';
import { TOYS as SHOP, cardigan, grandPiano } from './shop3d.js';
import { SetBuilder } from './set3d.js';

// Porcelain: the shape is still there, most of the color isn't
const pale = make => () => faceless(make)().map(g => {
    const { color } = g.attributes;
    for (let i = 0; i < color.count; i++) {
        const gray = color.getX(i) * 0.3 + color.getY(i) * 0.5 + color.getZ(i) * 0.2;
        color.setXYZ(i, ...[color.getX(i), color.getY(i), color.getZ(i)].map(c => (gray * 0.55 + 0.42) * 0.72 + c * 0.28));
    }
    return g;
});
const MARK = '​'; // see LEVELS[7].look
export const TOYS = {
    ...Object.fromEntries([...['📧', '📞', '📅'].map(e => [e, MODELS]), ...['🍼', '🦆', '🧸', '🚗', '🧱'].map(e => [e, NURSERY]), ['⚽', PITCH], ['🎵', SHOP]].map(([emoji, from]) => [emoji + MARK, pale(from[emoji])])),
    '👵': NURSERY['👵']
};
export const body = cardigan;

// ===== YOUR MOTHER, in her chair =====
// joy: she knows this one; hold: both of her hands around yours; calm: looking at the window. Head units, origin on the floor, facing +z
export const mother = mood => model([
    part(ball(0.94, 30), '#ffdc1f', [0, 3.46, 0.06]), part(ball(1.0, 24), '#eeeaf0', [0, 3.72, -0.2], [0, 0, 0], [1.02, 0.86, 0.98]), part(ball(0.44, 16), '#eeeaf0', [0, 4.6, -0.34]), part(ball(0.16, 10), '#e0607a', [0.36, 4.4, -0.1]),
    ...[-1, 1].flatMap(side => [mood !== 'calm' ? part(hoop(0.15, 0.05, 6, 12, Math.PI), '#21140a', [side * 0.34, 3.44, 0.95]) : part(ball(0.1, 10), '#21140a', [side * 0.34, 3.42, 0.94], [0, 0, 0], [1, 1.2, 0.5]), part(ball(0.17, 10), '#ff9a6a', [side * 0.6, 3.16, 0.74], [0, side * 0.7, 0], [1, 0.75, 0.25]), part(ball(0.06, 8), '#f4f4f2', [side * 0.94, 3.1, 0.08]),
        ...(mood === 'hold' ? [part(pill(0.16, 0.8), '#8f7ac0', [side * 0.5, 2.06, 0.86], [1.62, 0, side * 0.35]), part(ball(0.21, 12), '#ffdc1f', [side * 0.24, 1.82, 1.56])] : mood === 'joy' ? [part(pill(0.16, 0.58), '#8f7ac0', [side * 0.84, 2.72, 0.5], [0.9, 0, -side * 0.5]), part(ball(0.2, 12), '#ffdc1f', [side * 0.98, 2.96, 1.02])] : [part(pill(0.16, 0.5), '#8f7ac0', [side * 0.62, 2.1, 0.4], [1.0, 0, side * 0.35]), part(ball(0.2, 12), '#ffdc1f', [side * 0.24, 1.82, 0.82])])]),
    part(hoop(0.24, 0.045, 6, 14, Math.PI), '#7a2f22', [0, mood !== 'calm' ? 3.16 : 3.1, 0.93], [0, 0, Math.PI], mood !== 'calm' ? [1.15, 1.2, 1] : [0.7, 0.5, 1]),
    part(soft(1.14, 1.1, 0.8, 0.36, 4), '#8f7ac0', [0, 2.06, -0.06]), ...[2.36, 2.06, 1.78].map(y => part(ball(0.055, 8), '#fff3d8', [0, y, 0.36])), part(hoop(0.3, 0.05, 6, 18), '#fff3d8', [0, 2.52, 0.04], [1.3, 0, 0]),
    part(soft(1.2, 0.5, 1.2, 0.2, 3), '#c9a8b8', [0, 1.42, 0.42]), part(soft(1.06, 1.0, 0.3, 0.13, 2), '#c9a8b8', [0, 0.82, 1.0]), ...[-1, 1].map(side => part(soft(0.34, 0.24, 0.54, 0.11, 2), '#b05a6a', [side * 0.3, 0.2, 1.24])),
    // Her armchair
    part(soft(2.1, 0.7, 1.7, 0.2, 3), '#c98a6a', [0, 0.82, -0.1]), part(soft(2.1, 2.5, 0.56, 0.26, 3), '#d09272', [0, 2.2, -0.84], [-0.1, 0, 0]), ...[-1, 1].flatMap(side => [part(soft(0.46, 1.1, 1.7, 0.2, 3), '#d09272', [side * 1.06, 1.3, -0.04]), part(tube(0.1, 0.08, 0.4, 8), '#7a4a2a', [side * 0.84, 0.2, 0.6])])
], 0.85);

// ===== BOSS: the clock without hands =====
export const clock = () => model([
    part(soft(58, 92, 30, 4), '#a08a80', [0, -4, 0]), part(soft(68, 10, 36, 3), '#8f7a70', [0, -50, 0]), part(soft(72, 54, 36, 8, 3), '#b09a8e', [0, 66, 0]), part(tube(25, 25, 4, 34), '#fffdf6', [0, 66, 18], [Math.PI / 2, 0, 0]), part(hoop(25.5, 2.6, 8, 34), '#d9c49a', [0, 66, 19]),
    ...Array.from({ length: 12 }, (_, i) => part(box(1.8, 4.4, 1), '#b8b0b4', [Math.sin(i * 0.5236) * 20.5, 66 + Math.cos(i * 0.5236) * 20.5, 20.4], [0, 0, -i * 0.5236])), part(soft(34, 52, 2, 1, 1), '#efe8e2', [0, 2, 15.6]), part(soft(28, 46, 2, 1, 1), '#6f6064', [0, 2, 16.2]),
    part(soft(58, 10, 34, 4), '#8f7a70', [0, 96, 0]), ...[-28, 0, 28].map(x => part(ball(x ? 5 : 7, 10), '#d9c49a', [x, 104, 0]))
], 0.8);
export const clockBob = () => model([part(soft(2, 36, 1.4, 0.6, 1), '#d9c49a', [0, -18, 0]), part(tube(8, 8, 2.4, 20), '#f0dcae', [0, -37, 0], [Math.PI / 2, 0, 0])], 0.9);
export const clockArm = () => model([part(pill(4.5, 22), '#a08a80', [0, 0, 0]), part(ball(8.5, 12), '#fffdf6', [0, -17, 0])], 0.85);
export const clockLeg = () => model([part(pill(5, 8), '#a08a80', [0, 0, 0]), part(soft(17, 10, 25, 5, 3), '#8f7a70', [0, -10, 4])], 0.85);

// ===== A HOUSE PUT TOGETHER FROM EVERYWHERE ELSE =====
// Under a dust sheet: something big. She would know what
const sheeted = () => model([part(soft(98, 60, 56, 20, 4), '#efeae8', [0, 30, 0]), part(soft(62, 44, 34, 16, 4), '#f6f2f0', [-14, 70, -6]), ...Array.from({ length: 9 }, (_, i) => part(pill(5, 34), '#e2dcdc', [-46 + i * 11.5, 18, 27 + (i % 2) * 3]))], 0.62);
// A door, with its frame, and nothing on either side
export const loneDoor = () => model([
    ...[-27, 27].map(x => part(soft(6, 104, 10, 2, 1), '#f3eee8', [x, 52, 0])), part(soft(62, 7, 10, 2, 1), '#f3eee8', [0, 105, 0]), part(soft(48, 98, 4, 1.5, 1), '#4f82c0', [16, 50, 17], [0, -0.8, 0]), ...[28, 70].map(y => part(soft(34, 30, 2, 1, 1), '#6a9ad4', [17.6, y, 19], [0, -0.8, 0])), part(ball(2.8, 10), '#ffd98a', [31, 48, 36])
], 0.7);
const sideboard = () => model([
    part(soft(108, 46, 34, 3), '#a5744c', [0, 29, 0]), ...[-26, 26].map(x => part(soft(46, 34, 2, 1.5, 1), '#b98860', [x, 30, 17.4])), ...[-8, 8].map(x => part(ball(2.2, 8), '#e8c88a', [x, 32, 19.4])), ...[-46, 46].flatMap(x => [-12, 12].map(z => part(tube(2.4, 1.8, 8, 8), '#7a5030', [x, 4, z]))),
    part(soft(22, 26, 2.4, 1, 1), '#d9c49a', [-30, 66, 0], [-0.14, 0.2, 0]), part(soft(17, 21, 1, 0.5, 1), '#fffaf4', [-30, 66, 1.6], [-0.14, 0.2, 0]), part(soft(17, 21, 2.4, 1, 1), '#d9c49a', [-4, 63, 2], [-0.14, -0.1, 0]), part(soft(12, 16, 1, 0.5, 1), '#fffaf4', [-4, 63, 3.6], [-0.14, -0.1, 0]),
    part(tube(7, 9, 4, 16), '#e8e2d5', [30, 54, 0]), part(tube(3, 3, 20, 10), '#e8e2d5', [30, 65, 0]), ...plant(14, 52, -4, 0.26)
], 0.55);
const teaTable = () => model([
    part(tube(34, 34, 4, 28), '#b98860', [0, 36, 0]), part(tube(3.4, 5, 34, 10), '#8a5a38', [0, 18, 0]), part(tube(17, 19, 3, 20), '#8a5a38', [0, 2, 0]), part(tube(26, 26, 0.8, 28), '#fff6f2', [0, 38.4, 0]),
    part(ball(8.5, 14), '#bcd6ea', [-8, 46, -4], [0, 0, 0], [1.1, 0.95, 1]), part(tube(1.6, 2.4, 10, 8), '#bcd6ea', [-18, 48, -4], [0, 0, 0.8]), part(hoop(4.6, 1.2, 6, 12), '#bcd6ea', [2, 46, -4]), part(ball(1.8, 8), '#e0607a', [-8, 55, -4]), ...[[12, 10], [16, -10]].flatMap(([x, z]) => [part(tube(6.5, 6, 1, 16), '#ffffff', [x, 39.2, z]), part(tube(4, 2.8, 5, 14), '#ffffff', [x, 42, z])]), part(tube(5, 5, 16, 14), '#f4f8ff', [2, 47, 14]) // the milk, where it belongs
], 0.6);
const suitcase = () => model([part(soft(64, 44, 20, 5), '#b0764a', [0, 22, 0]), ...[-19, 19].map(x => part(soft(6, 45, 21, 2, 1), '#8a5230', [x, 22, 0])), part(hoop(9, 2, 6, 14, Math.PI), '#8a5230', [0, 44, 0]), part(soft(50, 15, 17, 3), '#e0607a', [10, 8, 30], [0, 0.3, 0]), part(soft(17, 11, 1, 0.5, 1), '#f4ead6', [-4, 26, 10.6], [0, 0, 0.2])], 0.55);
const standingLamp = () => model([part(tube(13, 14, 3, 20), '#8a6a50', [0, 1.5, 0]), part(tube(1.5, 1.5, 92, 8), '#c9a878', [0, 47, 0]), part(tube(11, 20, 26, 20), '#ffe9c8', [0, 100, 0]), part(hoop(20, 1, 6, 24), '#e0a890', [0, 87, 0], FLAT)], 0.8);

export function build(W, H, dot, material) {
    const set = new SetBuilder(dot, material), far = -H / 2 - 86;
    const deskOf = () => desk(0), across = Math.max(1, Math.floor((W - 60) / 178)), middle = Math.floor(across / 2);
    const row = [[sideboard, 0], [crib, 0], [loneDoor, 0.1], [deskOf, 0.15], [grandPiano, -0.1], [sheeted, 0]];
    for (let n = 0; n < across; n++) {
        const x = (n - (across - 1) / 2) * 178;
        if (n === middle) { // her corner: the chair is drawn by the view
            set.marks.chair = { x, z: far + 14 };
            set.put(set.shadows, set.made.round ??= (g => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g; })(new THREE.PlaneGeometry(120, 110).toNonIndexed().rotateX(-Math.PI / 2)), x, 0.8, far + 14);
            set.thing(standingLamp, x + 52, far - 8, 0, [50, 50]); set.lamp(x + 52, far + 6, { height: 91, dz: -14, size: 320, color: '#ffc88a' });
            set.thing(teaTable, x - 62, far + 6, 0, [90, 80]);
            continue;
        }
        const [make, turn] = row[(n > middle ? n - middle - 1 : middle - n + 2) % row.length];
        set.thing(make, x + (n < middle ? -22 : 22), far - (make === grandPiano ? 10 : 0), turn, [170, 100]);
        if (n % 2 === 0) { set.thing(standingLamp, x + (n < middle ? 62 : -62), far - 12, 0, [46, 46]); set.lamp(x + (n < middle ? 62 : -62), far + 2, { height: 91, dz: -14, size: 240 }); }
    }
    const down = Math.max(1, Math.floor((H - 40) / 176)), sides = [suitcase, sheeted, loneDoor, sideboard, teaTable, suitcase];
    for (let n = 0; n < down; n++) for (const side of [-1, 1]) {
        const z = (n - (down - 1) / 2) * 176 + 14;
        set.thing(sides[(n * 2 + (side > 0 ? 1 : 0)) % sides.length], side * (W / 2 + 88), z, -side * Math.PI / 2, [130, 80]);
        set.thing(standingLamp, side * (W / 2 + 70), z + 84, 0, [46, 46]); set.lamp(side * (W / 2 + 70), z + 88, { height: 91, dz: -4, size: 220 });
    }
    return set.finish();
}
