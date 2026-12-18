// Every shape in the 3D view, built from code: enemies, player, boss parts, office furniture, and the textures they use.
// Parts are merged with baked vertex colors, so each model is a single draw call.
// Characters are about 1 unit tall, with y up and the face toward +z. Furniture is in game pixels.

import * as THREE from './vendor/three.min.js';

// Who runs home: chosen before the first run (wardrobe.js). See PLAYER
export const LOOKS = [
    { id: 'kai', name: 'Kai', zh: '阿凯', skin: '#e9b48c', hair: '#1f1b24', accent: '#17a69f', line: 'Stays up late. Knows every shortcut.', lineZh: '熬夜冠军，认得每一条近路。' },
    { id: 'mira', name: 'Mira', zh: '米拉', skin: '#8c5636', hair: '#22150f', accent: '#f4a51c', line: 'Laughs first, runs fastest.', lineZh: '笑得最早，跑得最快。' },
    { id: 'juno', name: 'Juno', zh: '朱诺', skin: '#f6d3bd', hair: '#15151b', accent: '#e8364a', line: 'Calm, precise, never late. Until today.', lineZh: '冷静、精准，从不迟到。除了今天。' },
    { id: 'bo', name: 'Bo', zh: '波波', skin: '#f1c193', hair: '#c4572b', accent: '#3fae5a', line: 'Trips a lot. Gets up every time.', lineZh: '常常摔倒，每次都爬起来。', freckles: true }
];
export const LOOK = { ...LOOKS[0] };
export const setLook = id => Object.assign(LOOK, LOOKS.find(look => look.id === id) || LOOKS[0]);

// ===== BUILDING BLOCKS =====
export function part(geometry, color, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(...position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
        new THREE.Vector3(...scale)
    ));
    return paint(g, color);
}

// The family's skin and hair are written as these two colors and painted in the look the player chose
export const SKIN = '#ffdc1f', HAIR = '#5b3413';
function paint(g, color) {
    const c = new THREE.Color(color === SKIN ? LOOK.skin : color === HAIR ? LOOK.hair : color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
}

// Merges the parts and bakes soft shading into the colors: darker toward the bottom and on undersides
export function model(parts, floorShade = 0.62) {
    const g = THREE.mergeGeometries(parts);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const { position, normal, color } = g.attributes;
    for (let i = 0; i < position.count; i++) {
        const height = (position.getY(i) - min.y) / (max.y - min.y || 1);
        const shade = (floorShade + (1 - floorShade) * Math.min(1, height * 1.5)) * (1 - 0.3 * Math.max(0, -normal.getY(i)));
        color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade);
    }
    return THREE.mergeVertices(g); // shared corners are transformed once, not once per triangle
}

export const box  = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const soft = (w, h, d, radius = 0.08, segments = 2) => new THREE.RoundedBoxGeometry(w, h, d, segments, radius);
export const ball = (r, detail = 12) => new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7));
export const tube  = (top, bottom, h, sides = 16) => new THREE.CylinderGeometry(top, bottom, h, sides);
export const hoop  = (r, thickness, sides = 8, around = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thickness, sides, around, arc);
export const pill  = (r, length) => new THREE.CapsuleGeometry(r, length, 3, 10);
export const FRONT = [Math.PI / 2, 0, 0]; // turns a cylinder to face +z
export const FLAT  = [Math.PI / 2, 0, 0]; // lays a hoop on the ground

// Triangles given as corner points, visible from both sides
function sheet(...triangles) {
    const points = triangles.flatMap(([a, b, c]) => [a, b, c, a, c, b]).flat();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3));
    g.computeVertexNormals();
    return g;
}

// A flat plate cut to a convex outline (counter-clockwise)
export function plate(outline, depth) {
    const h = depth / 2, v = [];
    for (let i = 1; i < outline.length - 1; i++) {
        const [a, b, c] = [outline[0], outline[i], outline[i + 1]];
        v.push(...a, h, ...b, h, ...c, h, ...a, -h, ...c, -h, ...b, -h);
    }
    outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length];
        v.push(...a, -h, ...b, -h, ...b, h, ...a, -h, ...b, h, ...a, h);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    g.computeVertexNormals();
    return g;
}

// Everything in this office is angry. Except in level 7, where everything comes back without a face
let blank = false;
export const faceless = make => () => { blank = true; try { return make(); } finally { blank = false; } };
export function angryEyes(y, z, s = 1, gap = 0.2) {
    if (blank) return [];
    return [-1, 1].flatMap(side => [
        part(ball(0.15 * s, 12), '#ffffff', [side * gap, y, z], [0, 0, 0], [1, 1, 0.6]),
        part(ball(0.08 * s, 10), '#14101c', [side * gap * 0.85, y - 0.015, z + 0.065 * s], [0, 0, 0], [1, 1, 0.55]),
        part(ball(0.028 * s, 6), '#ffffff', [side * gap * 0.85 + 0.03 * s, y + 0.025 * s, z + 0.105 * s]),
        part(soft(0.36 * s, 0.1 * s, 0.12 * s, 0.05 * s, 1), '#1d1726', [side * gap * 1.02, y + 0.16 * s, z + 0.07 * s], [0, 0, side * 0.42])
    ]);
}

// ===== ENEMIES =====
export const MODELS = {
    '📧': () => [
        part(soft(1.26, 0.88, 0.24, 0.1), '#f2f5ff'),
        part(box(0.56, 0.035, 0.03), '#b4c1e6', [-0.32, -0.2, 0.112], [0, 0, 0.6]),
        part(box(0.56, 0.035, 0.03), '#b4c1e6', [0.32, -0.2, 0.112], [0, 0, -0.6]),
        part(plate([[-0.6, 0.4], [0, -0.1], [0.6, 0.4]], 0.1), '#93a7dc', [0, 0, 0.09]),
        part(plate([[-0.55, 0.41], [0, -0.04], [0.55, 0.41]], 0.1), '#dde6ff', [0, 0, 0.11]),
        part(tube(0.21, 0.21, 0.1, 20), '#ff3347', [0.56, 0.42, 0.14], FRONT),
        part(box(0.05, 0.2, 0.03), '#ffffff', [0.56, 0.42, 0.2]),
        ...angryEyes(-0.06, 0.17)
    ],
    '💬': () => [
        part(soft(1.22, 0.92, 0.6, 0.29, 4), '#3d97ff'),
        part(new THREE.ConeGeometry(0.2, 0.5, 12), '#2f80e6', [-0.34, -0.52, 0], [0, 0, 2.6], [1, 1, 0.7]),
        part(soft(0.42, 0.15, 0.06, 0.03, 1), '#0c2750', [0, -0.21, 0.29]),
        ...[-0.12, 0, 0.12].map(x => part(box(0.08, 0.06, 0.03), '#ffffff', [x, -0.175, 0.32])),
        ...angryEyes(0.1, 0.27)
    ],
    '🔔': () => [
        part(new THREE.LatheGeometry([[0, 0.58], [0.13, 0.56], [0.24, 0.48], [0.32, 0.34], [0.36, 0.14], [0.39, -0.08], [0.46, -0.26], [0.58, -0.4], [0.6, -0.46], [0.5, -0.47], [0, -0.4]]
            .map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 24), '#ffd21f'),
        part(hoop(0.57, 0.055, 8, 28), '#f2a900', [0, -0.42, 0], FLAT),
        part(hoop(0.385, 0.03, 6, 24), '#ffe07a', [0, -0.15, 0], FLAT),
        part(ball(0.16, 12), '#a86400', [0, -0.54, 0]),
        part(hoop(0.12, 0.045, 8, 16), '#d88a00', [0, 0.66, 0]),
        ...angryEyes(0.06, 0.34)
    ],
    '📞': () => [
        part(hoop(0.5, 0.18, 12, 22, Math.PI), '#2bd573', [0, -0.08, 0], [0, 0, 0], [1, 0.72, 1]),
        ...[-0.5, 0.5].flatMap(x => [
            part(tube(0.2, 0.31, 0.3, 18), '#1fae5c', [x, -0.2, 0]),
            part(tube(0.31, 0.29, 0.08, 18), '#12703a', [x, -0.38, 0])
        ]),
        ...[0, 1, 2, 3].map(i => part(hoop(0.08, 0.024, 5, 10), '#12703a', [-0.5 - i * 0.05, -0.47 - i * 0.07, 0], [1.3, 0, 0.3])),
        ...angryEyes(0.26, 0.17, 1, 0.18)
    ],
    '📅': () => [
        part(soft(1.02, 1, 0.16, 0.06), '#c9bfa6', [0.02, -0.04, -0.08]),
        part(soft(1.02, 1, 0.22, 0.07), '#fbf7ec', [0, 0, 0.02]),
        part(soft(1.07, 0.32, 0.3, 0.08), '#ef3a42', [0, 0.37, 0.01]),
        part(box(0.9, 0.025, 0.02), '#ff9a9a', [0, 0.3, 0.16]),
        ...[-0.3, 0.3].map(x => part(hoop(0.09, 0.028, 6, 14), '#dfe4ee', [x, 0.53, 0.08], [0, Math.PI / 2, 0])),
        ...[-0.33, -0.11, 0.11, 0.33].map((x, i) => part(box(0.13, 0.09, 0.02), i === 2 ? '#ef3a42' : '#d6cdb8', [x, -0.4, 0.13])),
        ...angryEyes(0.02, 0.14, 1.05),
        part(soft(0.36, 0.07, 0.05, 0.03, 1), '#1d1726', [0, -0.24, 0.14])
    ],
    '⏰': () => [
        part(tube(0.47, 0.44, 0.3, 28), '#e0202e', [0, 0, -0.02], FRONT),
        part(hoop(0.45, 0.085, 10, 32), '#ff4149', [0, 0, 0.12]),
        part(tube(0.41, 0.41, 0.04, 28), '#fff7ea', [0, 0, 0.14], FRONT),
        ...[0, 1, 2, 3].map(i => part(box(0.035, 0.08, 0.02), '#a89a88', [Math.sin(i * Math.PI / 2) * 0.35, Math.cos(i * Math.PI / 2) * 0.35, 0.165], [0, 0, -i * Math.PI / 2])),
        ...[-1, 1].flatMap(side => [
            part(ball(0.23, 14), '#ffd633', [side * 0.33, 0.48, 0], [0, 0, -side * 0.6], [1, 0.72, 1]),
            part(ball(0.05, 8), '#c67f00', [side * 0.42, 0.63, 0]),
            part(pill(0.055, 0.16), '#9c1420', [side * 0.3, -0.5, 0], [0, 0, side * 0.5]),
            part(ball(0.085, 8), '#5f0b14', [side * 0.36, -0.61, 0.02])
        ]),
        part(hoop(0.12, 0.035, 6, 14, Math.PI), '#9c1420', [0, 0.53, 0]),
        ...angryEyes(0.07, 0.17, 0.95, 0.17),
        part(soft(0.28, 0.065, 0.05, 0.03, 1), '#1d1726', [0, -0.18, 0.18])
    ],
    // Reply-all: a folded paper plane, nose along +z
    '📨': () => [
        part(sheet([[0, 0, 0.85], [-0.08, 0.08, -0.6], [-0.68, 0.16, -0.6]], [[0, 0, 0.85], [0.68, 0.16, -0.6], [0.08, 0.08, -0.6]]), '#fff1dc'),
        part(sheet([[0, 0, 0.85], [-0.08, 0.08, -0.6], [0, -0.28, -0.52]], [[0, 0, 0.85], [0, -0.28, -0.52], [0.08, 0.08, -0.6]]), '#ff9a4d'),
        part(sheet([[-0.36, 0.125, -0.2], [-0.5, 0.15, -0.6], [-0.64, 0.165, -0.6]], [[0.36, 0.125, -0.2], [0.64, 0.165, -0.6], [0.5, 0.15, -0.6]]), '#ff5447')
    ],
    // The intern
    '🙋': () => [
        part(soft(0.6, 0.52, 0.36, 0.16, 3), '#5b8cff', [0, -0.16, 0]),
        part(soft(0.5, 0.2, 0.34, 0.08), '#2c3554', [0, -0.46, 0]),
        ...[-0.13, 0.13].map(x => part(soft(0.2, 0.14, 0.28, 0.06), '#f4f6fb', [x, -0.6, 0.05])),
        part(box(0.03, 0.26, 0.02), '#ffd43b', [-0.06, -0.06, 0.185], [0, 0, 0.3]),
        part(box(0.03, 0.26, 0.02), '#ffd43b', [0.06, -0.06, 0.185], [0, 0, -0.3]),
        part(soft(0.16, 0.2, 0.03, 0.015, 1), '#ffffff', [0, -0.26, 0.2]),
        part(ball(0.31, 18), '#ffd2a6', [0, 0.36, 0]),
        part(ball(0.325, 16), '#6b3d1e', [0, 0.45, -0.07], [0, 0, 0], [1, 0.86, 1]),
        part(ball(0.12, 10), '#6b3d1e', [0.06, 0.7, 0.08], [0, 0, 0.5], [1.5, 0.7, 1]),
        part(pill(0.08, 0.42), '#5b8cff', [0.38, 0.14, 0], [0, 0, -0.45]),
        part(ball(0.11, 10), '#ffd2a6', [0.52, 0.45, 0]),
        part(pill(0.08, 0.2), '#5b8cff', [-0.34, -0.18, 0.04], [0, 0, -0.3]),
        ...[-0.11, 0.11].flatMap(x => [part(ball(0.052, 8), '#241a1a', [x, 0.36, 0.28]), part(ball(0.018, 5), '#ffffff', [x + 0.02, 0.385, 0.325])]),
        part(hoop(0.09, 0.02, 5, 10, Math.PI), '#8c3a32', [0, 0.28, 0.27], [0, 0, Math.PI])
    ]
};

// ===== PLAYER (head radius is 1) =====
// Who runs home: chosen before the first run (wardrobe.js). Skin and hair are passed on to the whole family
// (baby, child, parents) through SKIN and HAIR; the clothes still follow the level.
// Face features sit within about 0.45 of the head's front, so hair stays above y 0.5 there.

// A part of a sphere around the head: phi around y (front is PI / 2), theta down from the top
const shell = (r, phi0, phi, theta0, theta) => new THREE.SphereGeometry(r, 30, 18, phi0, phi, theta0, theta);
const FRONT_PHI = Math.PI / 2;
const greying = (hair, age) => '#' + new THREE.Color(hair).lerp(new THREE.Color('#ecebe8'), age).getHexString();

const HAIRDOS = {
    // A swept quiff, short at the back; round glasses
    kai: (hair, look) => [
        part(shell(1.05, 0, Math.PI * 2, 0, 0.98), hair),
        part(shell(1.04, Math.PI * 0.95, Math.PI * 1.1, 0, 1.95), hair),
        part(ball(0.62, 18), hair, [0.1, 0.9, 0.28], [-0.45, 0, -0.18], [1.3, 0.55, 1.05]),
        part(ball(0.42, 14), hair, [0.28, 0.98, 0.62], [-0.7, 0, -0.3], [1.25, 0.5, 0.9]),
        part(hoop(0.14, 0.045, 6, 12, 3.6), hair, [-0.2, 0.72, 0.86], [0.2, 0.3, 1.9]),
        ...[-1, 1].flatMap(side => [
            part(hoop(0.215, 0.042, 6, 22), '#2a1c18', [side * 0.29, 0.14, 1.02], [0, side * 0.28, 0]),
            part(box(0.045, 0.04, 0.9), '#2a1c18', [side * 0.835, 0.18, 0.59], [0, side * -0.51, 0])
        ]),
        part(hoop(0.08, 0.035, 5, 10, Math.PI), '#2a1c18', [0, 0.17, 1.07], [0, 0, 0])
    ],
    // A cloud of curls behind a headband; small gold hoops
    mira: (hair, look) => [
        part(shell(1.04, 0, Math.PI * 2, 0, 1.0), hair),
        part(shell(1.03, Math.PI * 0.9, Math.PI * 1.2, 0, 2.0), hair),
        ...Array.from({ length: 22 }, (_, i) => {
            const t = i / 22, a = i * 2.399, up = 1 - t * 1.25, around = Math.sqrt(Math.max(0, 1 - up * up));
            let x = Math.cos(a) * around, y = up, z = Math.sin(a) * around;
            if (z > 0.15 && y < 0.62) z = -Math.abs(z) * 0.6; // never over the face
            const r = 0.42 + (i % 3) * 0.06;
            return part(ball(r, 12), i % 4 ? hair : greying(hair, 0.06), [x * 1.0, 0.25 + y * 0.92, z * 1.0 - 0.18]);
        }),
        part(hoop(1.02, 0.075, 6, 40), look.accent, [0, 0.58, 0.04], [1.25, 0, 0]),
        ...[-1, 1].map(side => part(hoop(0.12, 0.028, 5, 14), '#f2c14e', [side * 1.0, -0.34, 0.08], [0, Math.PI / 2, 0]))
    ],
    // A blunt bob with a straight fringe; a red clip
    juno: (hair, look) => [
        part(shell(1.07, 0, Math.PI * 2, 0, 0.92), hair),
        part(shell(1.08, FRONT_PHI + 0.78, Math.PI * 2 - 1.56, 0, 2.05), hair),
        part(shell(1.075, FRONT_PHI - 0.86, 1.72, 0.5, 0.48), hair),
        ...[-1, 1].map(side => part(soft(0.2, 0.62, 0.42, 0.09, 2), hair, [side * 0.98, -0.32, 0.22], [0, 0, side * 0.08])),
        part(soft(0.3, 0.09, 0.08, 0.035, 1), look.accent, [-0.62, 0.66, 0.66], [0, -0.7, 0.5])
    ],
    // Short ginger hair and a bun on top, tied with green
    bo: (hair, look) => [
        part(shell(1.045, 0, Math.PI * 2, 0, 1.0), hair),
        part(shell(1.04, Math.PI * 0.95, Math.PI * 1.1, 0, 1.75), hair),
        part(ball(0.42, 14), hair, [0, 1.2, -0.28]),
        part(hoop(0.25, 0.07, 6, 16), look.accent, [0, 1.0, -0.22], [1.35, 0, 0]),
        ...[-0.4, -0.1, 0.25].map((x, i) => part(pill(0.07, 0.22), hair, [x, 0.92, 0.48], [1.0 + i * 0.1, 0, -x], [1, 1, 0.7]))
    ]
};

// age: 0 (young) … 1 (white haired); extra: parts a level adds (goggles, a wilder head)
export const playerHead = (age = 0, extra = [], look = LOOK) => model([
    part(ball(1, 36), look.skin),
    ...HAIRDOS[look.id](greying(look.hair, age), look),
    ...extra
], 0.8);

export const playerBody = (look = LOOK) => model([
    part(soft(1.3, 1.05, 0.86, 0.36, 4), '#2d4a8f', [0, -1.28, -0.12]),
    part(plate([[-0.3, 0.3], [0, -0.42], [0.3, 0.3]], 0.1), '#ffffff', [0, -1.08, 0.3]),
    part(plate([[-0.34, 0.16], [-0.06, -0.12], [0, 0.1]], 0.14), '#f1f5ff', [0, -0.93, 0.36]),
    part(plate([[0.34, 0.16], [0, 0.1], [0.06, -0.12]], 0.14), '#f1f5ff', [0, -0.93, 0.36]),
    part(soft(0.2, 0.18, 0.16, 0.06), look.accent, [0, -0.98, 0.42]),
    part(plate([[-0.07, 0.28], [-0.15, -0.2], [0, -0.36], [0.15, -0.2], [0.07, 0.28]], 0.1), look.accent, [0, -1.34, 0.36], [-0.08, 0, 0]),
    part(soft(0.24, 0.18, 0.04, 0.02, 1), '#ffffff', [0.4, -1.2, 0.33]),
    part(box(0.14, 0.04, 0.02), '#19c37d', [0.4, -1.2, 0.36]),
    part(soft(0.95, 0.4, 0.7, 0.16), '#22305c', [0, -1.76, -0.1])
], 0.85);

export const playerHand = (sleeve = '#2d4a8f', cuff = '#ffffff', skin = SKIN) => model([
    part(ball(0.25, 12), skin),
    part(tube(0.2, 0.25, 0.14, 12), cuff, [0, 0.2, 0]),
    part(tube(0.25, 0.28, 0.16, 12), sleeve, [0, 0.32, 0])
], 0.9);

export const playerShoe = () => model([
    part(soft(0.44, 0.28, 0.66, 0.14, 3), '#4a2a1a', [0, 0.02, 0.08]),
    part(soft(0.46, 0.08, 0.68, 0.04, 1), '#1c1210', [0, -0.11, 0.08])
], 0.85);

// ===== BOSS (a desk calendar with boots; its face is painted separately) =====
export const bossTrim = () => model([
    part(soft(70, 66, 9, 3), '#d8cfb8', [1.5, -2, -12]),
    part(soft(70, 66, 5, 2), '#8d1526', [0, -1, -18]),
    ...[-24, -12, 0, 12, 24].map(x => part(hoop(6, 1.7, 8, 16), '#eef1f7', [x, 33, 2], [0, Math.PI / 2, 0]))
], 0.75);
export const bossArm = () => model([
    part(pill(5, 20), '#a51a2e', [0, 0, 0]),
    part(ball(9, 14), '#f5f1e6', [0, -17, 0]),
    part(hoop(6, 2.4, 8, 14), '#ffffff', [0, -10, 0], FLAT)
], 0.85);
export const bossLeg = () => model([
    part(pill(5.5, 10), '#a51a2e', [0, 4, 0]),
    part(soft(17, 11, 25, 5, 3), '#2a1218', [0, -7, 4]),
    part(soft(18, 4, 27, 2, 1), '#0f070a', [0, -12, 4])
], 0.85);

// ===== HOME (for the ending; the same house as in the drawing on the phone) =====
export const DOOR = { w: 50, h: 86 };
export const house = () => {
    const wall = '#e9d3b0', trim = '#8a5a3a', { w, h } = DOOR;
    return model([
        part(box(150, 150, 30), wall, [-w / 2 - 75, 75, -15]),
        part(box(60, 150, 30), wall, [w / 2 + 30, 75, -15]),
        part(box(90, 46, 30), wall, [w / 2 + 105, 23, -15]),
        part(box(90, 44, 30), wall, [w / 2 + 105, 128, -15]),
        part(box(60, 150, 30), wall, [w / 2 + 180, 75, -15]),
        part(box(w, 150 - h, 30), wall, [0, h + (150 - h) / 2, -15]),
        ...[-1, 1].map(side => part(box(5, h + 4, 8), trim, [side * (w / 2 + 2), h / 2 + 2, 1])),
        part(box(w + 14, 6, 9), trim, [0, h + 4, 1]),
        ...[46, 106].map(y => part(box(98, 5, 8), trim, [w / 2 + 105, y, 1])),
        ...[-45, 0, 45].map(x => part(box(4, 60, 6), trim, [w / 2 + 105 + x, 76, 0])),
        part(box(90, 3, 5), trim, [w / 2 + 105, 78, 0]),
        part(soft(430, 12, 70, 4), '#c9483f', [30, 154, -4], [0.5, 0, 0]),
        part(soft(430, 12, 120, 4), '#b53c35', [30, 190, -62], [0.75, 0, 0]),
        part(soft(84, 7, 40, 2), '#8d8798', [0, 2.5, 18]),
        part(soft(44, 1.6, 20, 0.6, 1), '#7a4a3a', [0, 6.8, 20]),
        ...[46, 76, 108, 142, 178].map((z, i) => part(tube(17, 18, 2, 9), '#77728a', [Math.sin(i * 2) * 9, 1, z + 16])),
        ...plant(-60, 0, 8, 0.85), ...plant(84, 0, 12, 0.8),
        ...Array.from({ length: 9 }, (_, i) => part(ball(17 + i % 3 * 4, 10), ['#2c6b46', '#357a50', '#24593b'][i % 3], [-100 - i * 22, 11, 14 + i % 2 * 8])),
        ...Array.from({ length: 5 }, (_, i) => part(ball(15 + i % 3 * 4, 10), ['#2c6b46', '#357a50', '#24593b'][i % 3], [100 + i * 24, 10, 16 + i % 2 * 8])),
        part(soft(8, 14, 8, 2), '#3b3142', [-w / 2 - 14, h - 2, 5])
    ], 0.7);
};
export const houseDoor = () => model([
    part(soft(DOOR.w, DOOR.h, 4, 1.5), '#3f7f8c', [DOOR.w / 2, DOOR.h / 2, 0]),
    ...[24, 62].map(y => part(soft(DOOR.w - 16, 28, 2, 1), '#4b93a1', [DOOR.w / 2, y, 2])),
    part(ball(2.6, 10), '#ffd166', [DOOR.w - 6, 42, 4])
], 0.8);
// The street behind: dark neighbors. Their windows are separate, because they glow
export const street = () => model(Array.from({ length: 9 }, (_, i) => {
    const x = (i - 4) * 190, h = 110 + (i * 53 % 60);
    return [part(box(130, h, 80), '#191b33', [x, h / 2, 560]), part(new THREE.ConeGeometry(108, 60, 4), '#14162b', [x, h + 30, 560], [0, Math.PI / 4, 0])];
}).flat(), 0.6);

// The child, head radius 1 like the player. Arms are separate so they can be thrown up
// mood: 'smile' or 'flat'
export const child = (shirt = '#ff7d7d', mood = 'smile') => model([
    part(ball(1, 30), '#ffdc1f'),
    ...[-0.35, 0, 0.35].map(a => part(pill(0.055, 0.26), '#5b3413', [Math.sin(a) * 0.3, 1.06, -0.05], [-0.2, 0, -a * 1.6])),
    ...[-1, 1].flatMap(side => [
        part(ball(0.15, 12), '#21140a', [side * 0.34, 0.06, 0.9], [0, 0, 0], [1, 1.25, 0.5]),
        part(ball(0.05, 8), '#ffffff', [side * 0.34 + 0.05, 0.14, 0.98]),
        part(ball(0.17, 12), '#ff9a5c', [side * 0.6, -0.2, 0.74], [0, side * 0.7, 0], [1, 0.7, 0.25]),
        part(soft(0.36, 0.24, 0.5, 0.11, 2), '#ffffff', [side * 0.28, -2.02, 0.08])
    ]),
    mood === 'smile' ? part(hoop(0.26, 0.05, 6, 14, Math.PI), '#4a1f10', [0, -0.16, 0.95], [-0.2, 0, Math.PI]) : part(hoop(0.2, 0.045, 6, 12, 1.7), '#4a1f10', [0, -0.5, 0.88], [0.35, 0, 0.72]),
    ...(mood === 'smile' ? [] : [-1, 1].map(side => part(soft(0.3, 0.07, 0.08, 0.03, 1), '#5b3413', [side * 0.36, 0.42, 0.86], [-0.4, side * 0.3, side * -0.3]))),
    part(soft(1.05, 1.1, 0.72, 0.32, 4), shirt, [0, -1.38, -0.05]),
    ...[-0.2, 0.2].map(x => part(ball(0.07, 8), '#ffffff', [x * 0, -1.2 - x, 0.32]))
], 0.85);
export const childArm = (shirt = '#ff7d7d') => model([part(pill(0.15, 0.5), shirt, [0, 0.35, 0]), part(ball(0.2, 12), '#ffdc1f', [0, 0.78, 0])], 0.95);

// ===== TEXTURES =====
export function canvasTexture(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw?.(canvas.getContext('2d'));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

// White, fading out from the middle: shadows, glows, dust
export const softDot = () => canvasTexture(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 1], [0.3, 0.8], [0.55, 0.4], [0.8, 0.1], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
});

// A thin circle with a faint fill; its outer edge is the circle's true size
export const thinRing = () => canvasTexture(128, 128, c => {
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 7;
    c.beginPath(); c.arc(64, 64, 59, 0, 7); c.stroke();
});

const SCREEN_W = 256, SCREEN_H = 160, SCREENS = 6;
const SCREEN_GLOW = ['#3f6bff', '#22b573', '#8b5cf6', '#2aa7d8', '#d07a3a', '#2b6cff'];
const screenTexture = () => canvasTexture(SCREEN_W * SCREENS, SCREEN_H, c => {
    const random = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(21); // same screens every time
    const rect = (x, y, w, h, color, r = 3) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    const screens = [
        () => { // code
            rect(0, 0, 256, 160, '#10142b', 0);
            rect(0, 0, 34, 160, '#191f40', 0);
            for (let i = 0; i < 11; i++) {
                let x = 46 + [0, 14, 28, 28, 14, 0, 0, 14, 28, 14, 0][i];
                for (let j = 0; j < 3; j++) { const w = 16 + random() * 42; rect(x, 12 + i * 13, w, 6, ['#7aa2ff', '#ff7ac6', '#7dffb0', '#ffd479'][Math.floor(random() * 4)]); x += w + 7; }
            }
        },
        () => { // spreadsheet
            rect(0, 0, 256, 160, '#e9f5ee', 0);
            rect(0, 0, 256, 22, '#1f9d5f', 0);
            for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++)
                rect(6 + x * 50, 30 + y * 18, 46, 14, y === 4 && x === 3 ? '#ff6b6b' : y === 0 ? '#a9dcc0' : '#ffffff', 2);
        },
        () => { // chart, going down
            rect(0, 0, 256, 160, '#1c1440', 0);
            [104, 92, 98, 70, 60, 44, 26].forEach((h, i) => rect(18 + i * 33, 144 - h, 22, h, i > 4 ? '#ff5c7a' : '#8b6bff', 4));
            c.strokeStyle = '#ffd479'; c.lineWidth = 5; c.beginPath();
            [28, 40, 34, 64, 76, 92, 120].forEach((y, i) => c.lineTo(29 + i * 33, y)); c.stroke();
        },
        () => { // chat
            rect(0, 0, 256, 160, '#0f2733', 0);
            for (let i = 0; i < 6; i++) { const mine = i % 3 === 1, w = 80 + random() * 70; rect(mine ? 244 - w : 12, 8 + i * 25, w, 18, mine ? '#36c5f0' : '#2c5063', 9); }
        },
        () => { // video call that should have been an email
            rect(0, 0, 256, 160, '#14161f', 0);
            ['#e07a5f', '#3d85c6', '#81b29a', '#f2cc8f', '#9b72cf', '#4a5068'].forEach((color, i) => {
                const x = 8 + (i % 3) * 82, y = 8 + Math.floor(i / 3) * 74;
                rect(x, y, 76, 68, color, 6);
                c.fillStyle = 'rgba(20,20,35,0.55)';
                c.beginPath(); c.arc(x + 38, y + 28, 13, 0, 7); c.ellipse(x + 38, y + 66, 24, 20, 0, Math.PI, 0); c.fill();
            });
        },
        () => { // crashed
            rect(0, 0, 256, 160, '#1763d6', 0);
            c.fillStyle = '#fff'; c.font = '700 64px Arial'; c.fillText(':(', 24, 72);
            rect(26, 94, 160, 8, '#cfe0ff'); rect(26, 110, 196, 8, '#8fb6f5'); rect(26, 126, 110, 8, '#8fb6f5');
        }
    ];
    screens.forEach((draw, i) => {
        c.save();
        c.translate(i * SCREEN_W, 0);
        c.beginPath(); c.rect(0, 0, SCREEN_W, SCREEN_H); c.clip();
        draw();
        c.restore();
    });
});

// ===== OFFICE =====
const MONITOR = { y: 62, z: -13, tilt: -0.22 };

export function desk(i) {
    const parts = [
        part(soft(128, 6, 58, 2.5), '#7d5138', [0, 34, 0]),
        part(box(122, 3, 52), '#332018', [0, 30, 0]),
        ...[-54, 54].map(x => part(soft(6, 30, 48, 2, 1), '#3a3f5c', [x, 15, 0])),
        part(soft(134, 62, 5, 2.5), '#3d4470', [0, 34, -33]),       // partition
        part(soft(134, 4, 7, 2, 1), '#7c86b8', [0, 66, -33]),
        part(soft(54, 35, 4, 2), '#14151f', [0, MONITOR.y, MONITOR.z], [MONITOR.tilt, 0, 0]),
        part(tube(2.5, 3, 12, 10), '#9aa1b5', [0, 43, -16]),
        part(soft(24, 2, 14, 1, 1), '#9aa1b5', [0, 38, -15]),
        part(soft(42, 2.5, 13, 1, 1), '#e6e9f2', [-2, 38, 13]),      // keyboard
        ...[0, 1, 2].map(row => part(box(37, 1, 2.4), '#a3abc2', [-2, 39.6, 9.4 + row * 3.6])),
        part(ball(4, 10), '#e6e9f2', [27, 38, 14], [0, 0, 0], [0.8, 0.5, 1.2]) // mouse
    ];
    const mug = (x, z, color) => parts.push(
        part(tube(4.6, 4, 9, 14), color, [x, 41.5, z]),
        part(tube(3.8, 3.8, 0.6, 12), '#3b2012', [x, 46, z]),
        part(hoop(3, 1, 6, 10), color, [x + 5, 41.5, z])
    );
    mug(44, 4, ['#ff6b6b', '#ffd166', '#f1f3f5', '#4dd0b1'][i % 4]);
    if (i % 3 === 0) parts.push( // lamp
        part(tube(7, 8, 2, 16), '#ffb347', [-48, 38, -12]),
        part(tube(1, 1, 26, 8), '#ffb347', [-46, 50, -12], [0, 0, -0.15]),
        part(new THREE.ConeGeometry(9, 11, 16), '#ffb347', [-40, 63, -8], [0, 0, 0.5])
    );
    if (i % 3 === 1) parts.push( // papers that will never be read
        ...[0, 1, 2, 3].map(n => part(box(20, 1.2, 26), n % 2 ? '#ffffff' : '#dfe4f2', [-44, 37.8 + n * 1.3, 4], [0, n * 0.14 - 0.2, 0]))
    );
    if (i % 3 === 2) parts.push(...plant(-46, 37, -6, 0.42));
    ['#ffe066', '#ff8fab', '#8ce99a'].forEach((color, n) => { // sticky notes
        if ((i + n) % 2) parts.push(part(box(8, 8, 0.8), color, [34 + n * 10, 55 - n * 3, -30], [0, 0, (n - 1) * 0.15]));
    });
    return model(parts, 0.45);
}

const chair = color => model([
    part(soft(30, 6, 28, 3), color, [0, 24, 0]),
    part(soft(28, 32, 5, 2.5), color, [0, 44, 14], [0.12, 0, 0]),
    part(tube(2, 2, 16, 8), '#7a8196', [0, 14, 0]),
    ...[0, 1, 2, 3, 4].flatMap(i => {
        const a = i * Math.PI * 0.4;
        return [part(box(14, 2.4, 3), '#3b4056', [Math.cos(a) * 7, 5, Math.sin(a) * 7], [0, -a, 0]), part(ball(2.4, 8), '#15171f', [Math.cos(a) * 14, 2.4, Math.sin(a) * 14])];
    })
], 0.45);

// Colleagues working late, seen from behind until something makes them turn around (face toward +z, in pixels)
export const COWORKERS = [
    { shirt: '#c9567a', hair: '#2a1b18', skin: '#f0bd92' }, { shirt: '#4f8f7a', hair: '#a5652f', skin: '#ffd7b0' },
    { shirt: '#d9a441', hair: '#1c1c26', skin: '#b97a50' }, { shirt: '#6d78c9', hair: '#d8c08a', skin: '#ffdcc0' }
];
export const coworker = ({ shirt, hair, skin }) => model([
    part(soft(25, 30, 17, 7, 3), shirt, [0, 41, 0]),
    part(ball(11.5, 16), skin, [0, 66, 0]),
    part(ball(12.4, 14), hair, [0, 69, -2.6], [0, 0, 0], [1, 0.9, 1]),
    part(soft(14, 8, 5, 2), hair, [0, 60, -9]),
    ...[-1, 1].flatMap(side => [
        part(pill(3.6, 14), shirt, [side * 14, 42, 6], [1.15, 0, side * 0.18]),
        part(ball(3.8, 8), skin, [side * 12, 39, 16]),
        part(ball(1.5, 6), '#1c1418', [side * 4.2, 66, 10.8])
    ]),
    part(ball(2, 8), '#7a2e2a', [0, 61, 10.2], [0, 0, 0], [1, 1.2, 0.6])
], 0.6);

export function plant(x, y, z, s) {
    const leaves = Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4, up = 0.35 + (i % 4) * 0.28, reach = 13 + (i % 3) * 5;
        return part(ball(10, 10), ['#2f9e5b', '#3dbb6e', '#24804a'][i % 3],
            [x + Math.cos(a) * reach * Math.cos(up) * s, y + (30 + Math.sin(up) * 24) * s, z + Math.sin(a) * reach * Math.cos(up) * s],
            [0, -a, up], [1.5 * s, 0.22 * s, 0.6 * s]);
    });
    return [
        part(tube(13 * s, 10 * s, 22 * s, 18), '#e8e2d5', [x, y + 11 * s, z]),
        part(tube(11.5 * s, 11.5 * s, 1.5 * s, 16), '#3a2418', [x, y + 22 * s, z]),
        part(tube(1.4 * s, 1.8 * s, 16 * s, 6), '#5b7a3a', [x, y + 28 * s, z]),
        ...leaves
    ];
}

export const waterCooler = () => model([
    part(soft(30, 54, 28, 4), '#dfe5f0', [0, 27, 0]),
    part(soft(20, 12, 3, 1.5, 1), '#49526b', [0, 40, 14]),
    part(ball(2, 8), '#ff5c5c', [-4, 40, 16]),
    part(ball(2, 8), '#4da3ff', [4, 40, 16]),
    part(tube(13, 13, 24, 20), '#7cc4ff', [0, 70, 0]),
    part(tube(5, 13, 6, 20), '#a9dbff', [0, 57, 0], [Math.PI, 0, 0]),
    part(tube(12, 13, 3, 20), '#cfeaff', [0, 83, 0])
], 0.55);

// A textured rectangle lying flat, or standing up when `upright`
export function quad(w, d, color, { cell, upright } = {}) {
    const g = new THREE.PlaneGeometry(w, d).toNonIndexed();
    if (!upright) g.rotateX(-Math.PI / 2);
    if (cell !== undefined) {
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, (cell + uv.getX(i)) / SCREENS);
    }
    return paint(g, color);
}

// Furniture around the left, right and far edges of a W × H arena, as four meshes
export function buildOffice(W, H, dot, material) {
    const solid = [], screens = [], glows = [], shadows = [];
    const desks = [0, 1, 2, 3, 4, 5].map(desk);
    const chairs = ['#4c5c9e', '#a34c62', '#3f8577'].map(chair);
    const matrix = new THREE.Matrix4();
    const place = (list, geometry, x, y, z, turn = 0) => {
        list.push(geometry.clone().applyMatrix4(matrix.makeRotationY(turn).setPosition(x, y, z)));
    };
    const workplace = (x, z, turn, i) => {
        const at = (dx, dz) => [x + dx * Math.cos(turn) + dz * Math.sin(turn), z - dx * Math.sin(turn) + dz * Math.cos(turn)];
        const cell = i % SCREENS;
        place(solid, desks[cell], x, 0, z, turn);
        const [cx, cz] = at(-4 + (i * 37 % 20), 40);
        const taken = i % 3 !== 1;
        if (taken) seats.push({ x: cx, z: cz, turn, desk: i, here: 1 });
        place(solid, chairs[i % 3], cx, 0, cz, turn + (taken ? 0 : Math.sin(i * 5) * 0.7));
        place(screens, quad(49, 30, '#ffffff', { cell, upright: true }).rotateX(MONITOR.tilt).translate(0, MONITOR.y + 0.5, MONITOR.z + 2.4), x, 0, z, turn);
        place(glows, quad(110, 60, SCREEN_GLOW[cell]), ...[at(0, 8)].flatMap(([a, b]) => [a, 38.5, b]), turn);
        place(glows, quad(210, 130, new THREE.Color(SCREEN_GLOW[cell]).multiplyScalar(0.45)), ...[at(0, 48)].flatMap(([a, b]) => [a, 1.4, b]), turn);
        place(shadows, quad(190, 110, '#000000'), x, 0.8, z, turn);
        place(shadows, quad(58, 58, '#000000'), cx, 1, cz);
    };
    const seats = [];
    let i = 0;
    const across = Math.max(1, Math.floor((W - 60) / 172)), down = Math.max(1, Math.floor((H - 40) / 172));
    for (let n = 0; n < across; n++) workplace((n - (across - 1) / 2) * 172, -H / 2 - 84, 0, i++);
    for (let n = 0; n < down; n++) {
        const z = (n - (down - 1) / 2) * 172 + 20;
        workplace(-W / 2 - 84, z, Math.PI / 2, i++);
        workplace(W / 2 + 84, z, -Math.PI / 2, i++);
    }
    const corner = z => [[-W / 2 - 62, z], [W / 2 + 62, z]];
    place(solid, model(plant(0, 0, 0, 1.5), 0.6), corner(-H / 2 - 70)[0][0], 0, -H / 2 - 70);
    place(solid, waterCooler(), corner(-H / 2 - 70)[1][0], 0, -H / 2 - 70, -0.5);
    for (const [x, z] of corner(-H / 2 - 70)) place(shadows, quad(90, 90, '#000000'), x, 0.9, z);

    const flat = { map: dot, vertexColors: true, transparent: true, depthWrite: false };
    const group = new THREE.Group();
    const add = (list, m, order) => {
        const mesh = new THREE.Mesh(THREE.mergeGeometries(list), m);
        mesh.renderOrder = order;
        group.add(mesh);
        return m;
    };
    add(solid, material, 0);
    // The order in which people stop being needed: no pattern anyone could point at
    [...seats].sort((a, b) => Math.sin(a.desk * 12.9) - Math.sin(b.desk * 12.9)).forEach((seat, rank) => { seat.rank = rank; });
    group.userData.seats = seats;
    group.userData.screens = add(screens, new THREE.MeshBasicMaterial({ map: screenTexture(), vertexColors: true, toneMapped: false }), 0);
    add(shadows, new THREE.MeshBasicMaterial({ ...flat, opacity: 0.75 }), 1);
    const lightsOf = mesh => ({ mesh, full: mesh.geometry.attributes.color.array.slice() });
    const screenMesh = group.children[1];
    group.userData.glows = add(glows, new THREE.MeshBasicMaterial({ ...flat, opacity: 0.4, blending: THREE.AdditiveBlending, toneMapped: false }), 2);
    group.userData.deskLights = [{ ...lightsOf(screenMesh), perDesk: 6 }, { ...lightsOf(group.children[3]), perDesk: 12 }];
    return group;
}
