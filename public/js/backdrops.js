// What stands at the far side of the later levels: pieces of GLSL spliced into the wall shader (atmosphere3d.js).
// In scope there: p (position on the wall), view (the same, drifting with the camera), col (the sky so far, with clouds
// and sun or moon), outside, up (0 at the horizon … 1 overhead), uTop, uLow, uBeam, uCity, uHdr, uDream, noise(), hash().

export const BACKDROPS = {
    // An estate and some trees; in the child's eyes, a stadium
    stadium: `
        float puff = noise(view / vec2(190.0, 62.0) + vec2(uTime * 0.012, 0.0)) * 0.62 + noise(view / vec2(64.0, 30.0) + vec2(uTime * 0.02, 4.0)) * 0.38;
        col = mix(col, mix(uLow * 0.95, vec3(1.0, 0.97, 0.92), 0.55), smoothstep(0.50, 0.66, puff) * smoothstep(0.1, 0.5, up) * 0.75);
        vec4 flats = towers(view * 0.82 + 500.0 * vec2(1.0, 0.0), 120.0, 70.0, 95.0, 5.0, 1.0);
        vec3 brick = mix(vec3(0.30, 0.20, 0.17), vec3(0.34, 0.31, 0.28), hash(vec2(floor((view.x * 0.82 + 500.0) / 120.0), 3.0))) * (uLow * 0.5 + 0.35);
        float pane2 = step(0.3, fract(view.x / 17.0)) * step(0.35, fract(view.y / 21.0));
        col = mix(col, mix(brick, uTop * 0.5 + uLow * 0.25, pane2 * 0.6), flats.a);
        float trees = 64.0 + 30.0 * noise(vec2(view.x / 38.0, 1.0)) + 16.0 * noise(vec2(view.x / 11.0, 2.0));
        col = mix(col, vec3(0.030, 0.085, 0.032) * (uLow * 0.7 + 0.35) * (0.7 + 0.6 * noise(view / 9.0)), step(p.y, trees));
        // The stands rise out of the trees, full to the roof
        float lip = (250.0 + 46.0 * cos(clamp(p.x / (uHalf.x + 500.0), -1.0, 1.0) * 3.1416)) * uDream;
        if (p.y < lip) {
            vec2 seat = p / vec2(13.0, 15.0); seat.x += 0.5 * mod(floor(seat.y), 2.0);
            vec2 id = floor(seat); float who = hash(id);
            float wave = pow(max(0.0, sin(id.x * 0.07 - uTime * 1.9)), 24.0);
            vec2 at = fract(seat) - vec2(0.5, 0.34 + 0.3 * wave + 0.08 * sin(uTime * 7.0 + who * 40.0));
            vec3 shirt = who < 0.36 ? vec3(0.80, 0.10, 0.13) : who < 0.62 ? vec3(0.95, 0.93, 0.88) : who < 0.82 ? vec3(0.10, 0.28, 0.72) : vec3(0.95, 0.66, 0.08);
            vec3 stand = vec3(0.030, 0.038, 0.075);
            stand = mix(stand, shirt * 0.55, smoothstep(0.42, 0.34, length(at * vec2(1.0, 1.1) + vec2(0.0, 0.22))));
            stand = mix(stand, vec3(0.80, 0.52, 0.22), smoothstep(0.24, 0.18, length(at - vec2(0.0, 0.14))));
            float tier = abs(fract(p.y / 92.0) - 0.04);
            stand = mix(stand, vec3(0.55, 0.60, 0.72), smoothstep(0.035, 0.02, tier));
            stand *= (uLow * 0.45 + 0.40 + 0.5 * uCity) * (1.0 - 0.45 * smoothstep(lip - 70.0, lip, p.y));
            float flash = step(0.9985, hash(id + floor(uTime * 5.0))) * smoothstep(0.3, 0.0, length(at)); // cameras
            col = mix(stand + flash * 4.0 * uHdr, vec3(0.75, 0.78, 0.86) * (uLow * 0.5 + 0.3), smoothstep(lip - 9.0, lip - 7.0, p.y));
        }
        // Floodlights
        float mast = abs(abs(p.x) - (uHalf.x * 0.62 + 40.0)), high = 395.0 * uDream;
        col = mix(col, vec3(0.16, 0.17, 0.22), step(mast, 3.2) * step(p.y, high));
        vec2 rack = vec2(mast, p.y - high - 14.0);
        if (uDream > 0.02 && max(abs(rack.x) / 46.0, abs(rack.y) / 24.0) < 1.0) {
            vec2 bulb = fract(vec2(rack.x / 15.3, rack.y / 16.0)) - 0.5;
            col = mix(vec3(0.09, 0.10, 0.14), mix(vec3(0.62, 0.66, 0.74), vec3(1.0, 0.98, 0.90) * 2.2 * uHdr, uCity), smoothstep(0.42, 0.34, length(bulb)));
        }
        col += vec3(0.9, 0.95, 1.0) * uCity * uDream * 0.5 * exp(-length(rack / vec2(1.5, 1.0)) / 60.0);`,

    // Shop windows onto a wet street, records on the wall, a string of bulbs
    shopfront: `
        float bayX = min(uHalf.x * 0.78, 420.0), nearest = abs(abs(p.x) - bayX * step(bayX * 0.5, abs(p.x)));
        vec2 arch = vec2(nearest, p.y - 250.0);
        float wide = min(uHalf.x * 0.28, 92.0);
        float inside = p.y < 250.0 ? nearest - wide : length(arch) - wide;
        float opening = step(inside, 0.0) * step(84.0, p.y);
        float lead = max(step(abs(nearest), 1.8), max(step(abs(p.y - 170.0), 1.8), step(abs(p.y - 250.0), 1.8)));
        vec3 lit = uLow * 0.55 + uBeam * 1.6 + vec3(0.10, 0.075, 0.05);
        vec3 plaster = lit * mix(vec3(0.16, 0.34, 0.36), vec3(0.20, 0.42, 0.42), noise(p / vec2(60.0, 90.0))) * (0.85 + 0.3 * noise(p * 0.7) );
        // Records, sleeves and all
        vec2 rec = vec2(p.x / 74.0, (p.y - 148.0) / 74.0), recId = floor(rec); vec2 rf = fract(rec) - 0.5;
        float r = length(rf) * 74.0, hung = step(0.0, recId.y) * step(recId.y, 2.0) * step(0.34, hash(recId + 1.0)) * step(wide + 46.0, nearest);
        vec3 label = 0.5 + 0.5 * cos(6.3 * hash(recId) + vec3(0.0, 2.1, 4.2));
        vec3 disc2 = r < 10.0 ? label * 0.8 : vec3(0.020, 0.020, 0.026) + 0.10 * pow(abs(sin(atan(rf.y, rf.x) + 0.8)), 18.0) * (0.7 + 0.3 * sin(r * 2.4));
        plaster = mix(plaster, disc2 * (lit * 2.2 + 0.2), hung * smoothstep(29.0, 28.0, r));
        plaster *= 1.0 - 0.35 * hung * smoothstep(36.0, 28.0, r) * step(28.5, r);
        // Wainscot
        float slat = smoothstep(0.02, 0.06, abs(fract(p.x / 30.0) - 0.5));
        vec3 wood = lit * vec3(0.46, 0.24, 0.12) * (0.75 + 0.4 * noise(vec2(p.x * 0.6, p.y * 0.03))) * (0.75 + 0.25 * slat);
        plaster = mix(plaster, wood, step(p.y, 92.0));
        plaster = mix(plaster, lit * vec3(0.62, 0.36, 0.18), step(abs(p.y - 94.0), 4.0));
        float trim2 = step(inside, 10.0) * step(78.0, p.y);
        plaster = mix(plaster, lit * vec3(0.55, 0.30, 0.15), trim2);
        plaster *= 1.0 - 0.55 * smoothstep(260.0, 480.0, p.y);
        col = mix(plaster, mix(outside * 1.1 + uBeam * 0.4, lit * vec3(0.45, 0.25, 0.13), lead), opening);
        // Bulbs on a wire
        float swing = 372.0 - 34.0 * abs(sin(p.x / 150.0));
        col = mix(col, vec3(0.02), step(abs(p.y - swing), 1.1));
        float bx = (fract(p.x / 37.0) - 0.5) * 37.0, bulbAt = length(vec2(bx, p.y - swing + 7.0));
        col += vec3(1.0, 0.62, 0.25) * (smoothstep(5.0, 3.6, bulbAt) * 1.7 * uHdr + exp(-bulbAt / 15.0) * 0.45) * (0.75 + 0.25 * sin(uTime * 2.0 + floor(p.x / 37.0) * 1.7));`,

    // Trunks behind trunks behind trunks, mist between them, and something looking back
    forest: `
        col = mix(col, uLow * 0.95, 0.55 * exp(-max(view.y - 40.0, 0.0) / 130.0));
        for (int i = 0; i < 4; i++) {
            float depth = float(i) / 3.0, cell = mix(62.0, 190.0, depth);
            float x = view.x * mix(0.8, 1.0, depth) + float(i) * 137.0 + 7.0 * noise(vec2(view.y / 90.0, float(i) * 9.0));
            float id = floor(x / cell), there = step(0.22, hash(vec2(id, float(i) + 2.0)));
            float thick = cell * mix(0.07, 0.17, hash(vec2(id, float(i) + 5.0))) * (1.0 + 1.1 * exp(-view.y / 34.0) + 0.16 * smoothstep(240.0, 460.0, view.y));
            float off = abs(x - (id + 0.35 + 0.3 * hash(vec2(id, float(i)))) * cell);
            float body = there * smoothstep(1.4, 0.0, off - thick);
            vec3 bark = mix(uLow * 0.62 + uTop * 0.3, vec3(0.010, 0.016, 0.014) + uLow * 0.05, pow(depth, 0.7));
            bark *= 0.72 + 0.5 * noise(vec2(x / 4.0, view.y / 34.0));
            bark += uBeam * 1.1 * smoothstep(0.45, 1.0, (x - (id + 0.5) * cell) / thick) * (1.0 - depth * 0.4); // the side toward the light
            bark = mix(bark, vec3(0.05, 0.16, 0.06) * (uLow + 0.25), 0.55 * smoothstep(0.45, 0.7, noise(vec2(x / 13.0, view.y / 24.0))));
            col = mix(col, bark, body);
            // Leaves hanging in from above, ferns from below, each layer nearer and darker
            float leaf = noise(vec2(x / 21.0, view.y / 16.0)) * 0.6 + noise(vec2(x / 8.0, view.y / 6.0)) * 0.4;
            float fringe = step(mix(430.0, 330.0, depth) + 80.0 * noise(vec2(x / 70.0, 3.0)), view.y + leaf * 90.0);
            float fern = step(view.y, 16.0 + 44.0 * depth * noise(vec2(x / 30.0, 8.0)) + 26.0 * leaf);
            col = mix(col, mix(uLow * 0.30, vec3(0.006, 0.022, 0.014) + uLow * 0.03, depth) * (0.6 + leaf), max(fringe, fern));
            col = mix(col, uLow * 0.8, (1.0 - depth) * 0.24 * exp(-max(view.y - 20.0, 0.0) / 170.0)); // mist
        }
        float ray = noise(vec2((view.x + view.y * 0.62) / 46.0, 2.0 + uTime * 0.03)) * noise(vec2((view.x + view.y * 0.62) / 150.0, 7.0));
        col += uBeam * 2.6 * smoothstep(0.22, 0.62, ray) * smoothstep(30.0, 330.0, view.y);
        // Pairs of eyes. They blink
        vec2 den = floor(view / vec2(148.0, 74.0)), look = (fract(view / vec2(148.0, 74.0)) - 0.5) * vec2(148.0, 74.0);
        float awake = step(0.80, hash(den + 3.0)) * step(0.12, fract(uTime * 0.13 + hash(den) * 9.0)) * step(60.0, view.y) * step(view.y, 250.0);
        look.x = abs(look.x) - 6.5;
        col += vec3(1.0, 0.72, 0.12) * awake * smoothstep(1.0, 0.5, length(look / vec2(3.4, 2.4 ))) * 1.1 * uHdr * step(1.0, abs(look.x * 1.6)) * (1.0 - smoothstep(0.35, 0.8, uLow.r));
        // Fireflies
        vec2 fly = view / 58.0 + vec2(sin(uTime * 0.3 + floor(view.y / 58.0)), uTime * 0.05), flyId = floor(fly);
        float glowFly = smoothstep(0.06, 0.0, length(fract(fly) - 0.2 - 0.6 * vec2(hash(flyId), hash(flyId + 3.0)))) * step(0.7, hash(flyId + 6.0));
        col += vec3(0.75, 1.0, 0.35) * glowFly * (0.5 + 0.5 * sin(uTime * 2.3 + hash(flyId) * 30.0)) * uHdr * step(view.y, 320.0);
        // Much later, all of those fires become windows
        if (uDream > 0.0) {
            vec4 far2 = towers(view * 0.9 + vec2(40.0, 0.0), 46.0, 95.0, 150.0, 11.0, 1.0), near2 = towers(view, 78.0, 60.0, 120.0, 29.0, 0.45);
            vec3 town = mix(col, far2.rgb, far2.a); town = mix(town, near2.rgb, near2.a);
            col = mix(col, town, smoothstep(0.0, 1.0, uDream * 1.6 - noise(view / 60.0) * 0.6));
        }`,

    // A garden behind an open marquee: trees with lanterns in them, cloth swung from the poles, bulbs along every edge
    marquee: `
        float crown = 96.0 + 74.0 * noise(vec2(view.x / 74.0, 1.0)) + 26.0 * noise(vec2(view.x / 19.0, 2.0)), back = 70.0 + 46.0 * noise(vec2(view.x / 50.0, 7.0));
        vec3 leaf6 = mix(vec3(0.016, 0.044, 0.032), vec3(0.040, 0.088, 0.048), noise(view / 10.0)) * (uLow * 0.9 + 0.4);
        col = mix(col, leaf6 * 1.5 + uLow * 0.10, step(p.y, crown + 34.0) * 0.75);
        col = mix(col, leaf6, step(p.y, crown));
        vec2 lan = view / vec2(66.0, 58.0), lanId = floor(lan); // lanterns in the branches
        float hangs = step(0.62, hash(lanId + 2.0)) * step(p.y, crown - 8.0) * step(58.0, p.y), glow6 = length((fract(lan) - 0.3 - 0.4 * vec2(hash(lanId), hash(lanId + 4.0))) * vec2(66.0, 58.0));
        col += mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.36, 0.42), step(0.6, hash(lanId + 9.0))) * hangs * (smoothstep(6.0, 4.4, glow6) * 1.5 * uHdr + 0.5 * exp(-glow6 / 8.0) * smoothstep(17.0, 9.0, glow6));
        col = mix(col, vec3(0.020, 0.052, 0.030) * (uLow + 0.4), step(p.y, back * 0.7));
        // Cloth, gathered at the poles
        float pole = 250.0, seg = abs(fract(p.x / pole + 0.5) - 0.5) * pole, sag = seg / (pole * 0.5);
        float hem = 300.0 + 70.0 * (1.0 - sag) * (1.0 - sag) - 26.0 * sag, fold = 0.72 + 0.28 * sin((p.x + sin(p.y / 40.0) * 8.0) / 7.0 * (0.7 + 0.5 * sag));
        vec3 cloth = (uLow * 0.62 + uBeam * 2.0 + 0.16) * mix(vec3(1.0, 0.95, 0.88), vec3(0.98, 0.80, 0.80), step(0.5, fract(p.x / 62.5))) * fold;
        cloth *= 1.0 - 0.6 * smoothstep(380.0, 500.0, p.y);
        col = mix(col, cloth, smoothstep(hem - 1.0, hem + 1.0, p.y));
        col = mix(col, (uLow + 0.4) * vec3(0.80, 0.62, 0.40) * 0.8, smoothstep(4.5, 3.5, pole * 0.5 - seg));
        for (int i = 0; i < 2; i++) { // bulbs on the hem, and on a lower wire
            float wire6 = i == 0 ? hem - 7.0 : 226.0 + 44.0 * (1.0 - sag) * (1.0 - sag), gap6 = i == 0 ? 21.0 : 33.0;
            float b6 = length(vec2((fract(p.x / gap6) - 0.5) * gap6, p.y - wire6));
            col += vec3(1.0, 0.70, 0.34) * (smoothstep(4.2, 2.8, b6) * 1.7 * uHdr + 0.42 * exp(-b6 / 10.0)) * (0.8 + 0.2 * sin(uTime * 2.4 + floor(p.x / gap6) * 2.1));
        }`,

    // One corridor wall: doors with round windows, a handrail, a clock, and a garden somewhere behind glass
    corridor: `
        vec3 lamp7 = uLow * 0.30 + uTop * 0.18 + 0.34;
        float bay7 = p.x / 210.0, slot = floor(bay7), in7 = (fract(bay7) - 0.5) * 210.0, isDoor = step(0.5, fract(slot * 0.5 + 0.25));
        vec3 wall7 = lamp7 * mix(vec3(0.50, 0.72, 0.70), vec3(0.86, 0.88, 0.82), step(126.0, p.y)) * (0.97 + 0.06 * noise(p / 3.0));
        wall7 = mix(wall7, lamp7 * vec3(0.24, 0.44, 0.46), step(abs(p.y - 126.0), 3.0) + step(p.y, 13.0));
        wall7 = mix(wall7, lamp7 * vec3(0.80, 0.62, 0.40), step(abs(p.y - 92.0), 5.0) * (1.0 - isDoor * step(abs(in7), 54.0))); // handrail
        // Doors
        float d7 = max(abs(in7) - 47.0, p.y - 196.0);
        vec3 door7 = lamp7 * mix(vec3(0.30, 0.52, 0.62), vec3(0.74, 0.52, 0.36), step(0.5, hash(vec2(slot, 3.0)))) * (0.94 + 0.12 * step(abs(in7), 36.0));
        float port = length(vec2(in7, p.y - 146.0));
        door7 = mix(door7, lamp7 * 0.95, step(port, 21.0));
        door7 = mix(door7, (hash(vec2(slot, 8.0)) > 0.45 ? vec3(1.0, 0.80, 0.50) * 0.85 : uTop * 0.35 + 0.03) * (0.8 + 0.2 * sin(uTime + slot)), step(port, 17.0));
        door7 = mix(door7, lamp7 * vec3(0.90, 0.92, 0.95), step(length(vec2(in7 - 36.0, p.y - 92.0)), 4.0));
        wall7 = mix(wall7, lamp7 * vec3(0.93, 0.95, 0.94), isDoor * step(d7, 6.0)); wall7 = mix(wall7, door7, isDoor * step(d7, 0.0));
        wall7 = mix(wall7, lamp7 * vec3(0.16, 0.40, 0.62), isDoor * step(abs(in7), 22.0) * step(abs(p.y - 218.0), 9.0));
        // Windows between them, onto the garden he wants to see
        float w7 = max(abs(in7) - 66.0, abs(p.y - 196.0) - 62.0), isGlass = 1.0 - isDoor;
        vec3 view7 = mix(col, mix(vec3(0.05, 0.17, 0.07), vec3(0.10, 0.26, 0.09), noise(view / 9.0)) * (uLow * 0.8 + 0.2), step(view.y, 156.0 + 30.0 * noise(vec2(view.x / 34.0, 4.0))));
        view7 = mix(view7, lamp7 * 0.9, max(step(abs(in7), 2.2), step(abs(p.y - 196.0), 2.2)));
        wall7 = mix(wall7, lamp7 * vec3(0.95, 0.97, 0.96), isGlass * step(w7, 6.0)); wall7 = mix(wall7, view7, isGlass * step(w7, 0.0));
        // Lights along the ceiling. One of them is never quite right
        float tube7 = step(abs(p.y - 330.0), 7.0) * step(abs(abs(in7) - 52.0), 40.0), sick = step(0.8, hash(vec2(slot, 5.0))) * step(0.5, fract(sin(floor(uTime * 9.0) * 12.9) * 43758.5));
        wall7 *= 1.0 - 0.5 * smoothstep(340.0, 480.0, p.y) + 0.25 * exp(-abs(p.y - 330.0) / 46.0);
        col = mix(wall7, vec3(0.90, 0.98, 1.0) * 1.5 * uHdr * (1.0 - 0.75 * sick), tube7);`,

    // Wallpaper she chose herself, coming away in white; frames with nobody in them; doors that open onto light
    quiet: `
        vec3 lamp8 = uLow * 0.55 + uBeam * 0.8 + 0.12;
        vec2 rose = p / 46.0; rose.x += 0.5 * mod(floor(rose.y), 2.0); vec2 rf8 = fract(rose) - 0.5; float ra = atan(rf8.y, rf8.x), rl = length(rf8);
        vec3 paper8 = lamp8 * vec3(0.70, 0.62, 0.66);
        paper8 = mix(paper8, lamp8 * vec3(0.86, 0.52, 0.56), smoothstep(0.02, -0.02, rl - 0.17 * (1.0 + 0.24 * cos(ra * 5.0 + hash(floor(rose)) * 6.0))) * 0.8);
        paper8 = mix(paper8, lamp8 * vec3(0.46, 0.60, 0.48), smoothstep(0.03, 0.0, abs(rl - 0.30) - 0.015) * step(0.0, sin(ra * 2.0 + 1.0)) * 0.6);
        paper8 = mix(paper8, lamp8 * vec3(0.92, 0.88, 0.84) * (0.9 + 0.1 * step(0.06, abs(fract(p.x / 70.0) - 0.5))), step(p.y, 74.0)); paper8 = mix(paper8, lamp8, step(abs(p.y - 76.0), 4.0));
        float bay8 = p.x / 260.0, slot8 = floor(bay8), in8 = (fract(bay8) - 0.5) * 260.0, kind8 = mod(slot8, 2.0);
        // Frames
        vec2 pf = vec2(abs(in8) - 52.0, p.y - 176.0 - 22.0 * hash(vec2(slot8, step(0.0, in8)))); vec2 big = vec2(27.0, 34.0);
        float fr = max(abs(pf.x) - big.x, abs(pf.y) - big.y);
        paper8 = mix(paper8, lamp8 * vec3(0.62, 0.44, 0.28), kind8 * step(fr, 6.0)); paper8 = mix(paper8, lamp8 * (0.93 + 0.1 * noise(p / 6.0)), kind8 * step(fr, 0.0));
        // Doorways
        float dr = max(abs(in8) - 38.0, p.y - 186.0);
        paper8 = mix(paper8, lamp8 * 1.05, (1.0 - kind8) * step(dr, 8.0)); paper8 = mix(paper8, (uLow * 0.6 + 0.65) * (1.25 + 0.2 * sin(uTime * 0.7 + slot8)), (1.0 - kind8) * step(dr, 0.0));
        paper8 += (uLow * 0.3 + 0.2) * (1.0 - kind8) * exp(-max(dr, 0.0) / 22.0) * 0.6;
        // And the white that is eating it
        float gone = smoothstep(0.42, 0.62, noise(p / 150.0 + vec2(uTime * 0.02, 0.0)) * 0.62 + noise(p / 52.0 - vec2(0.0, uTime * 0.03)) * 0.38 + smoothstep(150.0, 480.0, p.y) * 0.36);
        col = mix(paper8, uLow * 0.9 + 0.10, gone * 0.92);`,

    // What is left: towers with the sky showing through them, dunes, and things still falling out of orbit
    wasteland: `
        float star9 = step(0.9955, hash(floor(view / 3.0))) * smoothstep(0.30, 0.0, uLow.g) * up;
        col += vec3(0.9, 0.95, 1.0) * star9 * 1.3;
        col += (vec3(0.1, 0.9, 0.6) * noise(vec2(view.x / 90.0 + uTime * 0.05, 3.0)) + vec3(0.5, 0.2, 0.9) * noise(vec2(view.x / 60.0 - uTime * 0.04, 8.0))) * 0.30 * smoothstep(0.30, 0.04, uLow.g) * smoothstep(120.0, 260.0, view.y) * smoothstep(470.0, 280.0, view.y) * (0.6 + 0.4 * noise(vec2(view.x / 16.0, view.y / 190.0)));
        // Orbits coming down
        vec2 fall = vec2(view.x * 0.94 + view.y * 0.34, view.y * 0.94 - view.x * 0.34); float lane9 = floor(fall.y / 46.0), go = fract(uTime * 0.05 + hash(vec2(lane9, 1.0)));
        float head9 = (go * 2.6 - 1.3) * (uHalf.x + 700.0), tail9 = fall.x - head9;
        col += vec3(1.0, 0.72, 0.42) * step(0.6, hash(vec2(lane9, 4.0))) * step(0.0, tail9) * exp(-tail9 / 90.0) * smoothstep(1.4, 0.2, abs(fract(fall.y / 46.0) - 0.5) * 46.0) * 1.6 * uHdr * up;
        for (int i = 0; i < 3; i++) {
            float k9 = float(i) / 2.0, cell9 = mix(70.0, 150.0, k9), x9 = view.x + float(i) * 71.0, id9 = floor(x9 / cell9), w9 = x9 - (id9 + 0.5) * cell9;
            float tall9 = (70.0 + 190.0 * pow(hash(vec2(id9, float(i) + 1.0)), 1.5)) * mix(1.0, 0.72, k9), lean9 = (hash(vec2(id9, float(i) + 6.0)) - 0.5) * 0.34;
            float ragged = 22.0 * noise(vec2(w9 / 7.0 + id9 * 9.0, float(i)));
            float there9 = step(0.35, hash(vec2(id9, float(i) + 3.0))) * step(abs(w9 - view.y * lean9), cell9 * 0.30) * step(view.y, tall9 - ragged);
            float hole = step(0.34, fract((w9 - view.y * lean9) / 13.0)) * step(0.4, fract(view.y / 17.0)) * step(0.25, hash(floor(vec2((w9 - view.y * lean9) / 13.0, view.y / 17.0)) + id9));
            vec3 ruin = mix(uLow * 0.62, vec3(0.055, 0.032, 0.028) + uLow * 0.10, k9);
            col = mix(col, ruin, there9 * (1.0 - hole * mix(0.75, 0.9, k9)));
            float dune = mix(64.0, 34.0, k9) + mix(38.0, 30.0, k9) * noise(vec2(view.x / mix(240.0, 130.0, k9), float(i) * 5.0)), ridge = dune - view.y;
            col = mix(col, mix(uLow * 0.70, vec3(0.30, 0.165, 0.085) * (uLow * 0.6 + 0.4), k9) * (0.82 + 0.28 * noise(vec2(view.x / 50.0, view.y / 4.0)) + 0.25 * exp(-ridge / 7.0)), step(view.y, dune));
            col = mix(col, uLow * 0.92, (1.0 - k9) * 0.30 * exp(-max(view.y - 30.0, 0.0) / 120.0));
        }
        // One lit window, a very long way off
        float home9 = length((view - vec2(uHalf.x * 0.12, 96.0)) / vec2(1.0, 1.25));
        col += vec3(1.0, 0.66, 0.28) * uDream * (smoothstep(4.5, 3.5, home9) * 2.4 * uHdr + 0.7 * exp(-home9 / 20.0));`
};
