// The ground of every level, in one shader: what it is made of, the heartbeat wave, shockwaves, the light around the player.
// ROOM (the level number) picks the material; everything that carries gameplay is shared.

import * as THREE from './vendor/three.min.js';
import { AIR_GLSL, air } from './atmosphere3d.js';

export const MAX_RINGS = 4;
export const floorUniforms = {
        ...air, uPlayer: { value: new THREE.Vector2() },
        uBeat: { value: 0 }, uStress: { value: 0 }, uPulse: { value: 0 }, uGlitch: { value: 0 }, uPower: { value: 1 },
        uTempo: { value: new THREE.Vector2() }, // the beat: how far into it, and how many there have been
        uSkyLow: { value: new THREE.Color() }, uSkyLight: { value: new THREE.Color() },
        uTint: { value: new THREE.Color() },
        uRings: { value: Array.from({ length: MAX_RINGS }, () => new THREE.Vector4()) }, // x, z, radius, strength
        uRingColors: { value: Array.from({ length: MAX_RINGS }, () => new THREE.Color()) }
};

const vertexShader = `
        varying vec2 vPos;
        void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vPos = world.xz;
            gl_Position = projectionMatrix * viewMatrix * world;
        }`;

const fragmentShader = `
        varying vec2 vPos;
        uniform vec2 uPlayer, uTempo;
        uniform float uBeat, uStress, uPulse, uGlitch, uPower, uHdr;
        uniform vec3 uTint, uSkyLow, uSkyLight;
        uniform vec4 uRings[${MAX_RINGS}];
        uniform vec3 uRingColors[${MAX_RINGS}];

        ${AIR_GLSL}

        void main() {
            vec2 p = vPos;
            p.x += uGlitch * step(0.7, fract(sin(floor(p.y / 14.0) * 91.7 + floor(uTime * 12.0)) * 4375.5)) * 16.0;
            float pixel = max(fwidth(vPos.x), fwidth(vPos.y));

            // Distance to the arena edge (rounded corners); negative inside
            vec2 q = abs(vPos) - uHalf + 18.0;
            float edge = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - 18.0;
            float inside = 1.0 - smoothstep(-pixel, pixel, edge);
            float d = distance(vPos, uPlayer);

            // Carpet tiles, each laid a quarter turn from the next, so the weave catches the light differently
            vec2 tile = floor(p / 80.0);
            vec2 local = abs(fract(p / 80.0) - 0.5) * 80.0;
            float turned = mod(tile.x + tile.y, 2.0);
            float detail = 1.0 - smoothstep(0.8, 2.4, pixel);
            float weave = sin((turned > 0.5 ? p.x : p.y) * 1.5708) * 0.07 + (noise(p * 0.9) - 0.5) * 0.26;
            float seam = smoothstep(40.0 - 1.4 - pixel, 40.0, max(local.x, local.y));
            float wear = noise(p / 130.0) * 0.6 + noise(p / 47.0) * 0.4;
            vec3 carpet = mix(vec3(0.030, 0.037, 0.082), vec3(0.037, 0.045, 0.096), turned);
            carpet *= (0.78 + 0.44 * wear) * (1.0 + weave * detail) * (1.0 - 0.45 * seam);

            // Nursery: a foam play mat, its pieces interlocked, a moon or a star pressed into each
            #if ROOM == 2
            {
                vec2 q2 = p / 120.0;
                q2 += 0.045 * sin(q2.yx * 6.2832 * 2.0) * smoothstep(0.30, 0.5, abs(fract(q2) - 0.5));
                vec2 piece = floor(q2), in2 = fract(q2) - 0.5;
                float kind = mod(piece.x + piece.y * 2.0, 4.0);
                carpet = kind < 0.5 ? vec3(0.040, 0.052, 0.130) : kind < 1.5 ? vec3(0.088, 0.048, 0.110) : kind < 2.5 ? vec3(0.036, 0.085, 0.100) : vec3(0.100, 0.078, 0.062);
                float a = atan(in2.y, in2.x) + kind, r2 = length(in2);
                float shape = mod(kind, 2.0) < 0.5 ? r2 - 0.19 * (1.0 + 0.28 * cos(a * 5.0)) : max(r2 - 0.2, 0.17 - length(in2 - vec2(0.09, 0.05)));
                float px2 = pixel / 120.0;
                carpet *= 1.0 + 0.42 * smoothstep(px2, -px2, shape) - 0.3 * smoothstep(0.012 + px2, 0.0, abs(shape));
                seam = smoothstep(0.5 - 0.016 - px2, 0.5, max(abs(in2.x), abs(in2.y)));
                carpet *= (0.86 + 0.26 * wear) * (1.0 + (noise(p * 0.45) - 0.5) * 0.12 * detail) * (1.0 - 0.5 * seam);
                local = vec2(max(abs(in2.x), abs(in2.y)) * 80.0);
            }
            #elif ROOM == 3 // a pitch: mown stripes, chalk drawn by hand, bare earth where everybody stands
            {
                vec2 q = p + (vec2(noise(p / 34.0), noise(p / 34.0 + 9.0)) - 0.5) * 5.0;
                float stripe = smoothstep(-0.06, 0.06, sin(p.y / 62.0 * 3.1416));
                float blades = noise(p * vec2(1.1, 0.34)) * 0.6 + noise(p * vec2(0.5, 0.16) + 3.0) * 0.4;
                carpet = mix(vec3(0.034, 0.118, 0.026), vec3(0.058, 0.176, 0.036), stripe) * (0.72 + 0.56 * mix(0.5, blades, detail));
                float bare = smoothstep(0.55, 0.0, length((vec2(p.x, abs(p.y) - uHalf.y + 26.0)) / vec2(210.0, 90.0))) + 0.6 * smoothstep(0.7, 0.0, length(p) / 70.0);
                carpet = mix(carpet, vec3(0.150, 0.098, 0.050) * (0.7 + 0.5 * wear), clamp(bare * 1.3 - 0.25 + (wear - 0.5) * 0.9, 0.0, 0.75));
                float flower = step(0.985, hash(floor(p / 11.0))) * smoothstep(2.6, 1.4, length((fract(p / 11.0) - 0.5) * 11.0));
                carpet = mix(carpet, mix(vec3(0.75), vec3(0.8, 0.6, 0.06), step(0.5, hash(floor(p / 11.0) + 2.0))), flower * detail * 0.8);
                float boxWide = min(uHalf.x * 0.46, 230.0), c = 1e5;
                c = min(c, abs(q.y));
                c = min(c, abs(length(q) - min(uHalf.x, uHalf.y) * 0.34));
                c = min(c, max(length(q) - 4.0, 0.0));
                c = min(c, abs(max(abs(q.x) - boxWide, uHalf.y * 0.60 - abs(q.y))));
                c = min(c, abs(max(abs(q.x) - boxWide * 0.5, uHalf.y * 0.82 - abs(q.y))));
                c = min(c, abs(length(abs(q) - uHalf) - 26.0));
                float chalk = smoothstep(2.4 + pixel, 1.2, c) * (0.55 + 0.45 * noise(p * 0.8));
                carpet = mix(carpet, vec3(0.62, 0.64, 0.60), chalk * 0.85);
                local = vec2(40.0 - c * 0.6); seam = 0.0;
            }
            #elif ROOM == 4 // a shop floor: chevron parquet, with brass staff lines that ring like strings where you pass
            {
                float lane = floor(p.x / 70.0), lean = mod(lane, 2.0) * 2.0 - 1.0, across = fract(p.x / 70.0);
                float run = p.y + lean * across * 46.0, plank = floor(run / 17.0), id = hash(vec2(plank, lane));
                float grain = noise(vec2(run * 0.9, p.x * 0.05 + id * 40.0)) * 0.6 + noise(vec2(run * 2.6, p.x * 0.14)) * 0.4;
                carpet = mix(vec3(0.056, 0.029, 0.017), vec3(0.104, 0.054, 0.028), id) * (0.66 + 0.62 * mix(0.5, grain, detail));
                seam = max(smoothstep(0.5 - 0.05 - pixel / 17.0, 0.5, abs(fract(run / 17.0) - 0.5)), smoothstep(0.5 - 0.012 - pixel / 70.0, 0.5, abs(across - 0.5)));
                carpet *= (0.8 + 0.4 * wear) * (1.0 - 0.6 * seam);
                float pluck = exp(-d * d / 16000.0);
                float s = p.y + 16.0 * sin(p.x / 210.0) + pluck * 3.6 * sin(p.x * 0.07 - uTime * 34.0) * (0.35 + uStress);
                float staff = mod(s + 115.0, 230.0) - 115.0, wire = abs(mod(staff + 11.0, 22.0) - 11.0) + 30.0 * step(57.0, abs(staff));
                float brass = smoothstep(1.7 + pixel, 0.5, wire);
                carpet = mix(carpet, vec3(0.62, 0.42, 0.15) * (0.45 + 0.9 * pluck + 0.25 * sin(p.x / 60.0 + uTime)), brass * 0.85);
                local = vec2(40.0 - wire);
            }
            #elif ROOM == 5 // the forest floor: moss and litter, pools, and threads of light running underneath
            {
                float small = noise(p / 27.0), m = noise(p / 74.0) * 0.6 + small * 0.4, fine = noise(p * 0.55) * 0.6 + noise(p * 1.4) * 0.4;
                carpet = mix(vec3(0.052, 0.036, 0.022), vec3(0.026, 0.084, 0.034), smoothstep(0.34, 0.62, m)) * (0.55 + 0.9 * mix(0.5, fine, detail));
                vec2 leafCell = floor(p / 15.0), leaf = (fract(p / 15.0) - 0.5);
                float turnLeaf = hash(leafCell) * 6.3;
                leaf = mat2(cos(turnLeaf), -sin(turnLeaf), sin(turnLeaf), cos(turnLeaf)) * leaf;
                carpet = mix(carpet, mix(vec3(0.22, 0.10, 0.03), vec3(0.15, 0.14, 0.04), hash(leafCell + 4.0)), step(0.72, hash(leafCell + 8.0)) * smoothstep(0.36, 0.28, length(leaf * vec2(1.0, 2.1))) * detail * 0.8);
                float root = 1.0 - abs(2.0 * noise(p / 150.0 + m * 0.5) - 1.0);
                carpet = mix(carpet, vec3(0.060, 0.038, 0.024) * (0.6 + 0.8 * fine), smoothstep(0.90, 0.96, root));
                carpet *= 1.0 - 0.45 * smoothstep(0.84, 0.91, root) * (1.0 - smoothstep(0.91, 0.95, root));
                float pool = smoothstep(0.71, 0.75, noise(p / 170.0 + 9.0));
                carpet = mix(carpet, uSkyLow * 0.20 + uSkyLight * 0.03 + 0.10 * uSkyLight * smoothstep(0.72, 0.9, noise(p / 24.0 + uTime * 0.2)), pool * 0.9);
                float thread = 1.0 - abs(2.0 * noise(p / 66.0 + 20.0 + small * 0.35) - 1.0);
                thread = smoothstep(0.955, 0.995, thread) * (1.0 - pool);
                carpet += vec3(0.02, 0.22, 0.17) * thread * (0.35 + 0.9 * exp(-d * d / 26000.0) + 0.25 * sin(uTime * 0.8 + p.x / 70.0));
                local = vec2(40.0 - 6.0 * (1.0 - thread)); seam = 0.0;
            }
            #elif ROOM == 6 // a dance floor: lit panes that change with every beat
            {
                vec2 cell = p / 64.0, id = floor(cell), in6 = fract(cell) - 0.5;
                float check = mod(id.x + id.y, 2.0), side = max(abs(in6.x), abs(in6.y)), px6 = pixel / 64.0;
                carpet = mix(vec3(0.050, 0.034, 0.072), vec3(0.120, 0.092, 0.128), check) * (0.9 + 0.2 * wear);
                float now6 = hash(id + floor(uTempo.y) * 1.7), was = hash(id + floor(uTempo.y - 1.0) * 1.7), flash = exp(-uTempo.x * 2.6);
                vec3 hue = 0.5 + 0.5 * cos(6.3 * (now6 * 3.0 + uTempo.y * 0.07) + vec3(0.0, 2.1, 4.2)), hue0 = 0.5 + 0.5 * cos(6.3 * (was * 3.0 + uTempo.y * 0.07 - 0.07) + vec3(0.0, 2.1, 4.2));
                float soft6 = 0.45 + 0.55 * smoothstep(0.5, 0.0, length(in6));
                carpet += (hue * hue * step(0.72, now6) * (0.16 + 0.30 * flash) + hue0 * hue0 * step(0.72, was) * 0.22 * flash * (1.0 - flash)) * soft6 * (1.0 - smoothstep(0.43, 0.45, side));
                seam = smoothstep(0.5 - 0.022 - px6, 0.5 - 0.012, side);
                carpet = mix(carpet, vec3(0.30, 0.22, 0.13), seam * 0.75); // brass joints
                local = vec2(side * 80.0);
            }
            #elif ROOM == 7 // hospital linoleum, with the colored lines that lead to every ward but yours
            {
                float speck = noise(p * 1.3) * 0.6 + noise(p * 2.9) * 0.4;
                carpet = mix(vec3(0.165, 0.215, 0.215), vec3(0.185, 0.235, 0.230), mod(floor(p.x / 160.0) + floor(p.y / 160.0), 2.0)) * (0.93 + 0.14 * mix(0.5, speck, detail));
                vec2 sheet = abs(fract(p / 160.0) - 0.5) * 160.0;
                seam = smoothstep(80.0 - 1.1 - pixel, 80.0, max(sheet.x, sheet.y));
                carpet *= 1.0 - 0.16 * seam;
                float bend = 92.0 * tanh((p.x + 170.0) / 60.0) - 60.0 * tanh((p.x - 260.0) / 70.0), track = p.y - bend, line7 = 1e5;
                vec3 ink = vec3(0.0);
                for (int i = 0; i < 3; i++) { float off = abs(track - float(i - 1) * 17.0); if (off < line7) { line7 = off; ink = i == 0 ? vec3(0.62, 0.10, 0.10) : i == 1 ? vec3(0.66, 0.46, 0.05) : vec3(0.06, 0.24, 0.58); } }
                carpet = mix(carpet, ink, 0.8 * smoothstep(5.0 + pixel, 4.0, line7) * (0.8 + 0.2 * wear));
                // Ceiling lights, stretched in the polish
                carpet += uSkyLight * 0.055 * smoothstep(0.30, 0.0, abs(fract(p.x / 230.0) - 0.5)) * smoothstep(0.62, 0.1, abs(fract(p.y / 190.0 + 0.1 * noise(p / 40.0)) - 0.5)) * uPower;
                local = vec2(40.0 - line7);
            }
            #elif ROOM == 8 // a floor that is no longer sure which floor it is
            {
                float board = floor(p.y / 34.0), run8 = p.x / 250.0 + hash(vec2(board, 3.0)) * 7.0;
                carpet = mix(vec3(0.150, 0.128, 0.118), vec3(0.190, 0.165, 0.150), hash(vec2(board, floor(run8)))) * (0.84 + 0.32 * mix(0.5, noise(vec2(p.x / 40.0, p.y / 2.8)), detail));
                seam = max(smoothstep(0.5 - 0.03 - pixel / 34.0, 0.5, abs(fract(p.y / 34.0) - 0.5)), smoothstep(0.494, 0.5, abs(fract(run8) - 0.5)));
                carpet *= 1.0 - 0.3 * seam;
                // The office carpet, the play mat, the pitch and the staff lines, each where it can still be made out
                float here8 = noise(p / 210.0 + vec2(uTime * 0.02, 5.0)), ghost = 1e5;
                vec2 q8 = p / 120.0; q8 += 0.045 * sin(q8.yx * 12.566) * smoothstep(0.30, 0.5, abs(fract(q8) - 0.5));
                float mat8 = (0.5 - max(abs(fract(q8.x) - 0.5), abs(fract(q8.y) - 0.5))) * 120.0;
                float tiles8 = 40.0 - max(local.x, local.y), chalk8 = min(abs(length(p) - min(uHalf.x, uHalf.y) * 0.34), abs(p.y)), staff8 = abs(mod(p.y + 16.0 * sin(p.x / 210.0) + 11.0, 22.0) - 11.0);
                ghost = here8 < 0.34 ? tiles8 : here8 < 0.5 ? mat8 : here8 < 0.66 ? chalk8 : staff8;
                float faint = smoothstep(2.2 + pixel, 0.8, ghost) * smoothstep(0.0, 0.05, min(min(abs(here8 - 0.34), abs(here8 - 0.5)), abs(here8 - 0.66)));
                carpet = mix(carpet, vec3(0.42, 0.40, 0.46), faint * 0.5);
                local = vec2(40.0 - ghost);
            }
            #elif ROOM == 9 // a dry lake: cracked salt, sand blown into the cracks
            {
                vec2 c9 = p / 84.0, i9 = floor(c9), f9 = fract(c9); float d1 = 8.0, d2 = 8.0; vec2 who9 = vec2(0.0);
                for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
                    vec2 o = vec2(float(x), float(y)), h9 = vec2(hash(i9 + o), hash(i9 + o + 19.0)), r9 = o + 0.15 + 0.7 * h9 - f9; float dd = dot(r9, r9);
                    if (dd < d1) { d2 = d1; d1 = dd; who9 = i9 + o; } else if (dd < d2) d2 = dd;
                }
                float crack = (sqrt(d2) - sqrt(d1)) * 42.0 + (noise(p / 7.0) - 0.5) * 2.4, sand = smoothstep(0.42, 0.68, noise(p / 190.0 + 3.0) * 0.7 + noise(p / 60.0) * 0.3);
                carpet = mix(vec3(0.225, 0.150, 0.100), vec3(0.275, 0.190, 0.130), hash(who9)) * (0.82 + 0.36 * mix(0.5, noise(p * 0.8), detail));
                carpet *= mix(1.0 - 0.72 * smoothstep(3.2 + pixel, 0.6, crack), 1.0, sand * 0.85);
                carpet = mix(carpet, vec3(0.330, 0.200, 0.105) * (0.86 + 0.28 * noise(vec2(p.x / 60.0 + p.y / 120.0, p.y / 6.0 + sin(p.x / 50.0)))), sand * 0.9);
                local = vec2(40.0 - max(crack, 0.0) - 20.0 * sand); seam = 0.0;
            }
            #endif

            // Night light: a warm middle, dim corners, and the moon
            vec2 c = vPos / (uHalf + 40.0);
            carpet *= 0.62 + 0.75 * exp(-dot(c, c) * 1.3);
            carpet *= (0.45 + 0.55 * uPower) * mix(vec3(1.0), uSkyLight * uSkyLight * 1.25, 0.75);
            float beam = beams(vec3(vPos.x, 0.0, vPos.y), 0.0);
            // Rain on the glass ripples through the light on the floor
            float trickle = 0.0;
            if (beam * uRain > 0.01) trickle = noise(vec2((vPos.x + vPos.y * 0.55) / 7.0, vPos.y / 46.0 - uTime * 1.6)) * noise(vec2((vPos.x + vPos.y * 0.55) / 15.0, vPos.y / 90.0 - uTime * 0.8));
            carpet += uBeam * beam * (0.75 + 0.5 * wear) * (1.0 + uRain * (trickle * 3.2 - 1.0));

            // Polished floor outside, with a soft shadow where the raised carpet ends
            vec2 slab = abs(fract(vPos / 160.0) - 0.5) * 160.0;
            vec3 col = vec3(0.013, 0.015, 0.032) * (0.8 + 0.4 * noise(vPos / 90.0));
            col *= 1.0 - 0.4 * smoothstep(78.6 - pixel, 80.0, max(slab.x, slab.y));
            #if ROOM == 3
                col = mix(vec3(0.030, 0.085, 0.024), vec3(0.17, 0.052, 0.032), smoothstep(34.0, 36.0, edge) * smoothstep(150.0, 148.0, edge)) * (0.7 + 0.5 * noise(vPos * 0.7) * detail + 0.2 * wear); // a running track
                col = mix(col, vec3(0.5), 0.6 * smoothstep(34.0, 36.0, edge) * smoothstep(150.0, 148.0, edge) * smoothstep(1.2 + pixel, 0.5, abs(mod(edge - 36.0, 28.0) - 14.0)));
                col *= mix(vec3(1.0), uSkyLight * 1.2, 0.6) * (0.45 + 0.55 * uPower) * 1.35;
            #elif ROOM == 6
                col = mix(vec3(0.018, 0.052, 0.024), vec3(0.030, 0.078, 0.030), noise(vPos * 0.5)) * (0.7 + 0.6 * noise(vPos / 46.0)) * mix(vec3(1.0), uSkyLight * 1.2, 0.6) * 1.3; // a lawn at night
            #elif ROOM == 7
                col = vec3(0.125, 0.165, 0.170) * (0.94 + 0.12 * noise(vPos * 1.3) * detail) * mix(vec3(1.0), uSkyLight * 1.2, 0.6) * (0.4 + 0.6 * uPower);
                col = mix(col, vec3(0.06, 0.16, 0.17), smoothstep(2.0, 0.0, abs(edge - 26.0)));
            #elif ROOM == 8
                col = vec3(0.135, 0.120, 0.118) * (0.9 + 0.2 * noise(vec2(vPos.x / 40.0, vPos.y / 3.0)) * detail) * mix(vec3(1.0), uSkyLight * 1.2, 0.6);
            #elif ROOM == 9
                col = mix(vec3(0.250, 0.150, 0.080), vec3(0.330, 0.205, 0.110), noise(vPos / 70.0)) * (0.86 + 0.28 * noise(vec2(vPos.x / 60.0 + vPos.y / 120.0, vPos.y / 6.0 + sin(vPos.x / 50.0)))) * mix(vec3(1.0), uSkyLight * 1.2, 0.6);
            #elif ROOM == 5
                col = mix(vec3(0.012, 0.030, 0.016), vec3(0.030, 0.026, 0.016), noise(vPos / 50.0)) * (0.5 + noise(vPos * 0.5)) * mix(vec3(1.0), uSkyLight * 1.3, 0.6) * 1.2;
            #elif ROOM == 2 || ROOM == 4
            { // floorboards
                float board = floor(vPos.y / 30.0), along = vPos.x / 230.0 + hash(vec2(board, 3.0)) * 7.0;
                float grain = noise(vec2(vPos.x / 46.0, vPos.y / 2.6)) * 0.5 + noise(vec2(vPos.x / 13.0, vPos.y / 1.4)) * 0.2 * detail;
                col = vec3(0.060, 0.036, 0.026) * (0.65 + 0.35 * hash(vec2(board, floor(along))) + 0.4 * grain);
                col *= 1.0 - 0.55 * max(smoothstep(0.47, 0.5, abs(fract(vPos.y / 30.0) - 0.5)), smoothstep(0.494, 0.5, abs(fract(along) - 0.5)));
                col *= (0.45 + 0.55 * uPower) * mix(vec3(1.0), uSkyLight * 1.2, 0.6) * 1.15;
            }
            #endif
            col *= exp(-max(edge, 0.0) / (ROOM == 3 || ROOM == 9 ? 1400.0 : ROOM == 8 ? 900.0 : 340.0)) * (1.0 - 0.5 * exp(-max(edge, 0.0) / 22.0));
            // The windows mirrored in the polish, and mist creeping along the ground
            float toWindow = max(vPos.y + uHalf.y + 175.0, 0.0);
            if (ROOM != 3 && ROOM != 5 && ROOM != 6 && ROOM != 9) col += uBeam * 0.55 * exp(-toWindow / 150.0) * (0.35 + 0.65 * smoothstep(96.0, 70.0, abs(fract(vPos.x / 190.0) - 0.5) * 190.0));
            if (edge > 0.0) col += (uSkyLow * 0.05 + uBeam * 0.18)
                * noise(vPos / 150.0 + vec2(uTime * 0.07, uTime * 0.03)) * noise(vPos / 64.0 - vec2(uTime * 0.05, 0.0)) * smoothstep(0.0, 160.0, edge) * exp(-max(edge, 0.0) / 700.0);
            col = mix(col, carpet, inside);

            // The star projector, turning slowly on the ceiling
            #if ROOM == 2
            {
                float turn = uTime * 0.035;
                vec2 sky = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vPos / 92.0;
                vec2 spot = fract(sky) - 0.5, seat = floor(sky);
                vec2 off = (vec2(hash(seat), hash(seat + 7.0)) - 0.5) * 0.6;
                float s2 = exp(-dot(spot - off, spot - off) * 900.0 / (0.4 + 1.8 * hash(seat + 3.0)));
                col += mix(vec3(0.55, 0.70, 1.0), vec3(1.0, 0.75, 0.40), step(0.6, hash(seat + 5.0))) * s2 * (0.16 + 0.10 * sin(uTime * 1.3 + hash(seat) * 40.0)) * uPower;
            }
            #endif

            #if ROOM == 8 // what is far away is already going
                col = mix(col, uSkyLow * 0.62, 0.8 * smoothstep(0.55, 1.5, length(vPos / (uHalf + 60.0)) + 0.35 * (noise(vPos / 120.0 + uTime * 0.05) - 0.5)));
            #endif

            // One ring leaves the player on every heartbeat and lights up the seams it crosses
            float wave = uBeat * 640.0;
            float ring = exp(-pow((d - wave) / 38.0, 2.0)) * (1.0 - uBeat) * (0.22 + uStress);
            float glowLine = (1.0 - smoothstep(0.5, 1.6 + pixel, 40.0 - max(local.x, local.y))) * inside;
            col += uTint * glowLine * (0.035 + 0.07 * uPulse * uStress + ring * 1.2);
            col += uTint * ring * 0.09 * (0.25 + 0.75 * inside);

            // Light pool around the player
            col += uTint * (0.07 * exp(-d * d / 30000.0) + 0.05 * exp(-d * d / 4000.0)) * (0.8 + 0.4 * wear);

            // Shockwaves: a bright front with a soft wake
            for (int i = 0; i < ${MAX_RINGS}; i++) {
                float r = distance(vPos, uRings[i].xy) - uRings[i].z;
                float wake = r < 0.0 ? exp(r / 34.0) : 0.0;
                col += uRingColors[i] * uRings[i].w * (exp(-r * r / 18.0) + 0.22 * wake);
            }

            // What marks the edge: an LED strip, fairy lights, chalk, a brass rail, glowing mushrooms
            float bead = abs(fract((vPos.x + vPos.y) / (ROOM == 5 ? 42.0 : 26.0)) - 0.5);
            float strip = ROOM == 2 ? 0.25 + 1.5 * smoothstep(0.32, 0.0, bead) : ROOM == 3 ? 0.55 : ROOM == 4 ? 0.7 : ROOM == 5 ? 0.06 + 1.9 * smoothstep(0.2, 0.0, bead) : ROOM == 6 ? 0.2 + 1.5 * smoothstep(0.3, 0.0, bead) : ROOM == 7 ? 0.75 : ROOM == 8 ? 0.5 : ROOM == 9 ? 0.3 + 0.9 * step(0.25, bead) : 1.0;
            #if ROOM == 3
                col = mix(col, vec3(0.62, 0.64, 0.60), 0.8 * smoothstep(3.4 + pixel, 1.6, abs(edge)));
            #endif
            col += mix(uTint, vec3(1.0), 0.35) * exp(-pow(edge / 1.5, 2.0)) * 1.1 * uHdr * uPower * strip;
            col += uTint * (exp(-abs(edge) / 7.0) * 0.22 + exp(-abs(edge) / 36.0) * (0.035 + 0.05 * uPulse * uStress));

            col += (hash(gl_FragCoord.xy) - 0.5) / 400.0; // hides color banding in the dark
            gl_FragColor = vec4(max(col, 0.0), 1.0);
            #include <colorspace_fragment>
        }`;

// One material per level: each compiles only its own ground
const floors = {};
export const floorFor = room => floors[room] ??= new THREE.ShaderMaterial({ uniforms: floorUniforms, vertexShader, fragmentShader, defines: { ROOM: room } });

