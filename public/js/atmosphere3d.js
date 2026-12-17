// Light, weather and lens for the 3D view: the window wall with the city behind it, light shafts through the
// air, and the final "film" pass (bloom, vignette, grain). Driven by Sky (sky.js).

import * as THREE from './vendor/three.min.js';
import { BACKDROPS } from './backdrops.js';

// Shared by every shader that the window light touches, so they always agree
export const air = {
    uHalf:  { value: new THREE.Vector2() },  // half the arena size
    uBeam:  { value: new THREE.Color() },    // color and strength of the light through the windows
    uBeamDir: { value: new THREE.Vector3() }, // toward the window, in view space
    uRain:  { value: 0 },
    uTime:  { value: 0 },
    uRoom:  { value: 1 },                    // the room number of the set that is standing (theme.room)
    uDream: { value: 0 },                    // how much of the imagined part of a set is there (level 3: the stadium; level 5: the city to come)
    uHdr:   { value: 1 }                     // how far lamps may exceed white; the film pass turns that into glow
};

// Light comes from the far right and falls to the near left
export const AIR_GLSL = `
    uniform vec2 uHalf;
    uniform vec3 uBeam;
    uniform float uRain, uTime, uRoom, uDream;
    float hash(vec2 p) {
        p = fract(p * vec2(0.1234, 0.3571));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y * 91.7);
    }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    // One window's light on the floor, with the shadow of its frame
    float pane(vec2 p, vec2 at, float blur) {
        vec2 w = p - at;
        w.x += w.y * 0.55;
        w /= vec2(min(uHalf.x * 0.3, 210.0), min(uHalf.y * 0.62, 260.0));
        vec2 open = 1.0 - smoothstep(0.92 - blur, 1.0 + blur, abs(w));
        if (open.x * open.y <= 0.0) return 0.0;
        vec2 bars = smoothstep(0.02, 0.06 + blur, abs(fract(w * vec2(1.5, 1.0) + vec2(0.5, 0.0)) - 0.5));
        return open.x * open.y * bars.x * smoothstep(0.02, 0.05 + blur, abs(w.y));
    }
    // Where a point in the air sits in the beams: follow the light down to the floor
    float beams(vec3 p, float blur) {
        vec2 hit = p.xz + p.y * vec2(-0.5, 0.9);
        if (uRoom > 2.5 && uRoom < 3.5) // an open sky: cloud shadows drift across the grass
            return 0.6 * smoothstep(0.34, 0.60 + blur, noise(hit / 380.0 + vec2(uTime * 0.045, uTime * 0.02)));
        if (uRoom > 5.5 && uRoom < 6.5) { // a party: three spotlights wandering over the floor
            float spots = 0.0;
            for (int i = 0; i < 3; i++) {
                float k = float(i) * 2.1;
                vec2 at = uHalf * vec2(sin(uTime * 0.55 + k * 1.7), cos(uTime * 0.43 + k)) * vec2(0.72, 0.66);
                spots += smoothstep(128.0 + 60.0 * blur, 88.0 - 60.0 * blur, length((hit - at) * vec2(1.0, 1.15)));
            }
            return min(spots, 1.6);
        }
        if (uRoom > 8.5) // dust blowing past the sun
            return 0.75 * smoothstep(0.30, 0.66 + blur, noise(hit * mat2(0.94, 0.34, -0.34, 0.94) / vec2(460.0, 150.0) + vec2(uTime * 0.16, 0.0)));
        if (uRoom > 4.5 && uRoom < 5.5) { // light falling through leaves
            vec2 sway = vec2(sin(uTime * 0.5), cos(uTime * 0.37)) * 0.12;
            mat2 turn = mat2(0.80, 0.60, -0.60, 0.80); // each octave turned, so no grid shows
            float leaves = noise(hit / 74.0 + sway) * 0.58 + noise(turn * hit / 27.0 - sway) * 0.42;
            return 1.25 * smoothstep(0.43, 0.80, leaves) * smoothstep(0.25, 0.75, noise(turn * hit / 260.0 + 4.0));
        }
        return pane(hit, vec2(-uHalf.x * 0.42, 0.0), blur) + pane(hit, vec2(uHalf.x * 0.42, 0.0), blur);
    }`;

const vertexWorld = `
    varying vec3 vPos;
    void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vPos = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
    }`;

// ===== WINDOW WALL =====
const wallUniforms = {
        ...air,
        uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uDiscColor: { value: new THREE.Color() },
        uDisc: { value: 0.5 }, uCity: { value: 1 }, uLightning: { value: 0 }, uStrikeAt: { value: 0.5 }, uEye: { value: 0 }
};
const wallShader = `
        varying vec3 vPos;
        uniform vec3 uTop, uLow, uDiscColor;
        uniform float uDisc, uCity, uLightning, uStrikeAt, uEye, uHdr;
        ${AIR_GLSL}

        // A row of towers; returns color and coverage
        vec4 towers(vec2 p, float cell, float base, float tall, float seed, float depth) {
            float id = floor(p.x / cell);
            float h = base + tall * pow(hash(vec2(id, seed)), 1.6);
            float inset = cell * 0.06 * (1.0 + hash(vec2(id, seed + 3.0)));
            float x = p.x - id * cell;
            float mask = step(inset, x) * step(x, cell - inset) * step(p.y, h);
            vec3 col = mix(uLow * 0.42, uTop * 0.3, 0.35) * depth;
            vec2 room = vec2(x / 5.5, p.y / 8.0);
            vec2 r = fract(room);
            float lit = step(0.62, hash(floor(room) + id * 7.3 + seed)) * step(0.22, r.x) * step(r.x, 0.8) * step(0.25, r.y) * step(r.y, 0.75);
            float flicker = 0.75 + 0.25 * sin(uTime * 0.6 + hash(floor(room) + id) * 40.0);
            vec3 lamp = mix(vec3(1.0, 0.66, 0.30), vec3(0.55, 0.78, 1.0), step(0.75, hash(floor(room) * 1.7 + id)));
            col += lamp * lit * flicker * uCity * (0.55 + 0.5 * (1.0 - depth)) * uHdr;
            return vec4(col, mask);
        }

        void main() {
            vec2 p = vPos.xy;
            vec2 view = p;
            view.x += uEye * 0.25; // the city is far away, so it drifts as the camera moves

            // Rain runs down the glass and bends what is behind it
            float column = floor(p.x / 7.0);
            float run = fract(p.y / 90.0 + uTime * (0.35 + 0.5 * hash(vec2(column, 2.0))) + hash(vec2(column, 5.0)));
            float drop = uRain * smoothstep(0.75, 1.0, run) * step(0.55, hash(vec2(column, floor(uTime * 0.2)))) * (1.0 - abs(fract(p.x / 7.0) - 0.5) * 2.0);
            view += drop * vec2(5.0, 12.0) + uRain * (noise(p / 9.0) - 0.5) * 3.0;

            float up = clamp((view.y - 60.0) / 380.0, 0.0, 1.0);
            vec3 col = mix(uLow * 1.25, uTop * 1.6, pow(up, 0.7));
            float cloud = noise(vec2(view.x / 260.0 + uTime * 0.02, view.y / 70.0)) * 0.6 + noise(vec2(view.x / 90.0 + uTime * 0.03, view.y / 30.0)) * 0.4;
            col = mix(col, uLow * 1.25 + uTop * 0.2, smoothstep(0.5, 0.95, cloud) * 0.5 * (1.0 - up * 0.4));
            col += vec3(0.8, 0.9, 1.0) * step(0.9965, hash(floor(view / 3.0))) * up * (1.0 - uRain) * smoothstep(0.25, 0.0, uLow.r) * 0.9;

            // Sun or moon
            float disc = distance(view, vec2(uHalf.x * 0.5, 60.0 + uDisc * 300.0));
            col += uDiscColor * (smoothstep(27.0, 25.0, disc) * 2.2 * uHdr + exp(-disc / 70.0) * 0.55) * (1.0 - uRain * 0.8);

            // Lightning: the whole sky, and a bolt
            float bolt = uHalf.x * (uStrikeAt * 2.0 - 1.0) + (noise(vec2(view.y / 34.0, uStrikeAt * 90.0)) - 0.5) * 90.0 + (noise(vec2(view.y / 9.0, uStrikeAt * 50.0)) - 0.5) * 22.0;
            col += uLightning * (vec3(0.35, 0.42, 0.62) * (0.3 + cloud) + vec3(0.8, 0.9, 1.0) * 3.0 * exp(-abs(view.x - bolt) / 1.6) * step(90.0, view.y));

            #if ROOM == 3
                #include <stadium>
            #elif ROOM == 5
                #include <forest>
            #elif ROOM == 6
                #include <marquee>
            #elif ROOM == 7
                #include <corridor>
            #elif ROOM == 8
                #include <quiet>
            #elif ROOM == 9
                #include <wasteland>
            #else
            vec4 far = towers(view + vec2(40.0, 0.0), 46.0, 95.0, 130.0, 11.0, 1.0);
            vec4 near = towers(view * vec2(1.0, 1.0), 78.0, 60.0, 105.0, 29.0, 0.45);
            col = mix(col, far.rgb, far.a * 0.92);
            col = mix(col, near.rgb, near.a);
            col += drop * 0.12 * (uLow + 0.2);

            // The frame: tall panes between dark posts, lit along their edges by the sky
            float bay = abs(fract(p.x / 190.0) - 0.5) * 190.0;
            float post = smoothstep(89.0, 90.0, bay);
            float rail = max(smoothstep(44.0, 43.0, p.y), max(smoothstep(462.0, 463.0, p.y), smoothstep(2.6, 1.8, abs(p.y - 300.0))));
            float frame = max(post, rail);
            vec3 metal = vec3(0.010, 0.012, 0.024) + uLow * 0.05 * smoothstep(95.0, 89.0, bay) + uBeam * 0.15;
            vec3 outside = col;
            col = mix(col * 0.95, metal, frame);

            #if ROOM == 2 // the nursery has wallpaper and two big windows instead of a glass front
            {
                float middle = min(uHalf.x * 0.5, 330.0);
                vec2 w = vec2(abs(abs(p.x) - middle), abs(p.y - 205.0));
                vec2 size = vec2(min(uHalf.x * 0.3, 118.0), 112.0);
                float open = step(w.x, size.x) * step(w.y, size.y);
                float bars = max(step(w.x, 2.6), step(w.y, 2.6)) * open;
                float trim = step(w.x, size.x + 11.0) * step(w.y, size.y + 11.0) * (1.0 - open);
                float sill = step(w.x, size.x + 20.0) * step(abs(p.y - (205.0 - size.y - 13.0)), 4.5);
                vec2 cell = p / 64.0 + vec2(0.5 * mod(floor(p.y / 64.0), 2.0), 0.0);
                vec2 f = fract(cell) - 0.5;
                float id = hash(floor(cell));
                float a = atan(f.y, f.x) + id * 6.0;
                float star = smoothstep(0.02, -0.01, length(f) - (0.075 + 0.07 * id) * (1.0 + 0.32 * cos(a * 5.0)));
                vec3 light = uLow * 0.55 + uTop * 0.35 + uBeam * 0.9;
                vec3 paper = light * mix(vec3(0.34, 0.40, 0.66), vec3(0.95, 0.80, 0.45), star * step(0.45, id));
                paper = mix(light * vec3(0.62, 0.62, 0.66) * (0.8 + 0.2 * smoothstep(0.03, 0.08, abs(fract(p.x / 34.0) - 0.5))), paper, step(104.0, p.y));
                paper *= mix(1.0, 0.45, smoothstep(1.9, 4.2, p.y / 110.0)) * (0.8 + 0.5 * exp(-length(w / 260.0)));
                vec3 white = light * vec3(1.25, 1.22, 1.3);
                paper = mix(paper, white, max(max(trim, sill), step(abs(p.y - 104.0), 3.5)));
                col = mix(paper, mix(outside, white * 0.8, bars), open);
            }
            #elif ROOM == 4
                #include <shopfront>
            #endif
            #endif
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
        }`;

// One material per level: each compiles only its own backdrop
const walls = {};
const wallFor = room => walls[room] ??= new THREE.ShaderMaterial({
    uniforms: wallUniforms, vertexShader: vertexWorld, defines: { ROOM: room },
    fragmentShader: wallShader.replace(/#include <(\w+)>/g, (line, name) => BACKDROPS[name] || line)
});

// ===== LIGHT SHAFTS: a few slices through the beams, stacked in the air =====
const shaftMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: air,
    vertexShader: vertexWorld,
    fragmentShader: `
        varying vec3 vPos;
        ${AIR_GLSL}
        void main() {
            float b = beams(vPos, 0.05);
            if (b <= 0.0) discard;
            float dust = 0.55 + 0.9 * noise(vPos.xz / 70.0 + vec2(uTime * 0.12, vPos.y * 0.1 - uTime * 0.07));
            gl_FragColor = vec4(uBeam * b * dust * 0.125 * (1.0 - vPos.y / 230.0), 1.0);
            #include <colorspace_fragment>
        }`
});

// Everything whose size follows the arena
export function buildAtmosphere(W, H, room) {
    const group = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(W + 3200, 500).translate(0, 250, 0), wallFor(room));
    wall.position.z = -H / 2 - 175;
    const slices = new THREE.Mesh(THREE.mergeGeometries([30, 72, 114, 156].map(y =>
        new THREE.PlaneGeometry(W + 300, H + 420).rotateX(-Math.PI / 2).translate(60, y, -90))), shaftMaterial);
    slices.renderOrder = 6;
    group.add(wall, slices);
    group.userData.slices = slices;
    return group;
}

const set = (uniform, [r, g, b], k = 1) => uniform.value.setRGB(r * k, g * k, b * k);
const beamDir = new THREE.Vector3(0.43, 0.62, -0.65).normalize();

export function updateAtmosphere(sky, camera, time) {
    const u = wallUniforms, { now, lightning } = sky;
    set(u.uTop, now.top);
    set(u.uLow, now.low);
    set(u.uDiscColor, now.discColor);
    u.uDisc.value = now.disc;
    u.uCity.value = now.city;
    u.uLightning.value = lightning;
    u.uStrikeAt.value = sky.strikeAt;
    u.uEye.value = camera.position.x;
    air.uRain.value = now.rain;
    air.uTime.value = time;
    set(air.uBeam, now.beam, now.beamPower);
    air.uBeam.value.r += lightning * 0.16;
    air.uBeam.value.g += lightning * 0.19;
    air.uBeam.value.b += lightning * 0.27;
    air.uBeamDir.value.copy(beamDir).transformDirection(camera.matrixWorldInverse);
}

// ===== FILM: renders the scene in high dynamic range, then adds glow and finishes the picture =====
const screenVertex = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({
    uniforms, vertexShader: screenVertex, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false
});

export class Film {
    constructor(renderer) {
        this.renderer = renderer;
        this.supported = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
        const target = options => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
        this.sceneTarget = target({ samples: 4, depthBuffer: true });
        this.levels = Array.from({ length: 5 }, () => target());
        this.camera = new THREE.Camera();
        this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
        this.quad.frustumCulled = false;

        // Shrink step by step, keeping only what is brighter than paper...
        this.shrink = pass({ tMap: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, `
            varying vec2 vUv;
            uniform sampler2D tMap;
            uniform vec2 uStep;
            uniform float uFirst;
            vec3 tap(vec2 o) {
                vec3 c = texture2D(tMap, vUv + o * uStep).rgb;
                if (uFirst < 0.5) return c;
                c = min(c, vec3(8.0));
                float peak = max(c.r, max(c.g, c.b));
                return c * smoothstep(0.95, 1.8, peak);
            }
            void main() {
                vec3 c = tap(vec2(0.0)) * 4.0 + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
                gl_FragColor = vec4(c / 8.0, 1.0);
            }`);
        // ...then grow back, each size adding a wider halo
        this.grow = pass({ tMap: { value: null }, uStep: { value: new THREE.Vector2() } }, `
            varying vec2 vUv;
            uniform sampler2D tMap;
            uniform vec2 uStep;
            vec3 tap(float x, float y) { return texture2D(tMap, vUv + vec2(x, y) * uStep).rgb; }
            void main() {
                vec3 c = tap(-2.0, 0.0) + tap(2.0, 0.0) + tap(0.0, -2.0) + tap(0.0, 2.0)
                       + 2.0 * (tap(-1.0, 1.0) + tap(1.0, 1.0) + tap(-1.0, -1.0) + tap(1.0, -1.0));
                gl_FragColor = vec4(c / 12.0, 1.0);
            }`);
        this.grow.blending = THREE.AdditiveBlending;
        this.grow.transparent = true;

        this.finish = pass({
            tScene: { value: this.sceneTarget.texture }, tGlow: { value: this.levels[0].texture },
            uFocus: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 },
            uKick: { value: 0 }, uDrain: { value: 0 }, uShade: { value: new THREE.Color() }, uSeed: { value: 0 }
        }, `
            varying vec2 vUv;
            uniform sampler2D tScene, tGlow;
            uniform vec2 uFocus;
            uniform vec3 uShade;
            uniform float uAspect, uKick, uDrain, uSeed;
            float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
            void main() {
                // Impacts split the colors toward the edges, like a lens that got hit
                vec2 off = (vUv - 0.5) * uKick * 0.016;
                vec3 c = vec3(texture2D(tScene, vUv - off).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv + off).b);
                c += texture2D(tGlow, vUv).rgb * 0.16;

                // Last chance: the world loses its color, except around the player
                float far = smoothstep(0.10, 0.48, distance(vUv * vec2(uAspect, 1.0), uFocus * vec2(uAspect, 1.0)));
                c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.62, 0.66, 0.85), uDrain * far * 0.88);

                // Corners sink into the color of the night
                vec2 v = (vUv - 0.5) * vec2(1.0, 1.08);
                float corner = smoothstep(0.36, 0.86, length(v));
                c = mix(c, c * 0.32 + uShade * 0.018, corner);

                // Roll off highlights instead of clipping them (same shoulder as Three's neutral tone mapping)
                float peak = max(c.r, max(c.g, c.b));
                if (peak > 0.76) {
                    float d = 0.24, squeezed = 1.0 - d * d / (peak + d - 0.76);
                    c *= squeezed / peak;
                    c = mix(vec3(squeezed), c, 1.0 / (0.15 * (peak - squeezed) + 1.0));
                }
                c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
                c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); // a little more contrast
                c += (grain(gl_FragCoord.xy) - 0.5) * 0.028;
                gl_FragColor = vec4(c, 1.0);
            }`);
    }

    setSize(width, height) {
        this.sceneTarget.setSize(width, height);
        this.levels.forEach((level, i) => level.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
        this.finish.uniforms.uAspect.value = width / height;
    }

    pass(material, target) {
        this.quad.material = material;
        this.renderer.setRenderTarget(target);
        this.renderer.render(this.quad, this.camera);
    }

    render(scene, camera) {
        const { renderer, levels, shrink, grow } = this;
        renderer.setRenderTarget(this.sceneTarget);
        renderer.render(scene, camera);
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        levels.forEach((level, i) => {
            const source = i ? levels[i - 1] : this.sceneTarget;
            shrink.uniforms.tMap.value = source.texture;
            shrink.uniforms.uStep.value.set(1 / source.width, 1 / source.height);
            shrink.uniforms.uFirst.value = i ? 0 : 1;
            this.pass(shrink, level);
        });
        for (let i = levels.length - 1; i > 0; i--) {
            grow.uniforms.tMap.value = levels[i].texture;
            grow.uniforms.uStep.value.set(0.5 / levels[i].width, 0.5 / levels[i].height);
            this.pass(grow, levels[i - 1]);
        }
        this.pass(this.finish, null);
        renderer.autoClear = autoClear;
    }
}
