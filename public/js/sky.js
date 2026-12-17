// The mood of a run: time of day, weather, lightning, and the sounds that go with them.
// Presentation only. Reads the game state; the 3D view reads Sky.now, the audio works in 2D too.
//
// Each level has its own timeline (theme.sky), and a brighter mood once its boss is beaten.

const MOODS = {
    // top/low: sky colors; light: key light; beam: light through the windows; city: lit windows; disc: height of sun or moon
    dusk:  { top: '#2a1f5e', low: '#ff8248', light: '#ffd2b0', lightPower: 1.55, ambient: 0.60, beam: '#ff7430', beamPower: 0.150, rain: 0,   city: 0.7,  disc: 0.50, discColor: '#ffb36b' },
    evening: { top: '#0e1a5c', low: '#66609f', light: '#ffd9bd', lightPower: 1.10, ambient: 0.42, beam: '#ff7a3a', beamPower: 0.100, rain: 0, city: 1.0, disc: 0.12, discColor: '#ff9a5a' }, // the films
    night: { top: '#060a26', low: '#2c478f', light: '#dfe6ff', lightPower: 1.45, ambient: 0.55, beam: '#5f8cff', beamPower: 0.100, rain: 0,   city: 1.0,  disc: 0.78, discColor: '#dfe9ff' },
    rain:  { top: '#05080f', low: '#1f3a55', light: '#cfe0f5', lightPower: 1.30, ambient: 0.50, beam: '#5fa0c8', beamPower: 0.070, rain: 0.8, city: 0.9,  disc: 1.20, discColor: '#9fb8d8' },
    dawn:  { top: '#3d86d8', low: '#ffd28a', light: '#fff0cf', lightPower: 1.80, ambient: 0.85, beam: '#ff9a35', beamPower: 0.330, rain: 0,   city: 0.1,  disc: 0.55, discColor: '#fff3c9' },
    // Level 2: the house at night
    small: { top: '#0c1440', low: '#3d4690', light: '#c9d4ff', lightPower: 1.30, ambient: 0.55, beam: '#8fb0ff', beamPower: 0.150, rain: 0,   city: 0.35, disc: 0.80, discColor: '#eef3ff' },
    wee:   { top: '#0a0f2c', low: '#33406e', light: '#d3dcf5', lightPower: 1.20, ambient: 0.52, beam: '#7f9fd8', beamPower: 0.090, rain: 0.7, city: 0.25, disc: 1.20, discColor: '#cdd9f0' },
    // Level 3: a Sunday, as the child sees it
    noon:   { top: '#2f7fe0', low: '#b9e2ff', light: '#fffaf0', lightPower: 1.95, ambient: 0.95, beam: '#fff0c8', beamPower: 0.120, rain: 0, city: 0.0, disc: 0.95, discColor: '#fffbe6' },
    golden: { top: '#4a6fd0', low: '#ffc27a', light: '#ffe6bd', lightPower: 1.95, ambient: 0.80, beam: '#ffb04a', beamPower: 0.170, rain: 0, city: 0.0, disc: 0.50, discColor: '#ffe9a8' },
    flood:  { top: '#141a52', low: '#d9647a', light: '#eaf2ff', lightPower: 1.85, ambient: 0.70, beam: '#cfe2ff', beamPower: 0.130, rain: 0, city: 1.0, disc: 0.16, discColor: '#ff9a6a' },
    // Level 4: rain on the shop window, then lamps, then a stage
    shop:      { top: '#1c2740', low: '#6b7d9c', light: '#e6ecf7', lightPower: 1.30, ambient: 0.52, beam: '#9fb6dc', beamPower: 0.105, rain: 0.7, city: 0.6, disc: 1.20, discColor: '#cdd9f0' },
    lamplight: { top: '#1a1230', low: '#a8603a', light: '#ffe0b8', lightPower: 1.55, ambient: 0.60, beam: '#ffae5a', beamPower: 0.130, rain: 0.2, city: 0.9, disc: 0.30, discColor: '#ffcf9a' },
    encore:    { top: '#1a0a3c', low: '#a03a8c', light: '#ffe2f0', lightPower: 1.55, ambient: 0.55, beam: '#ff6ac0', beamPower: 0.150, rain: 0,   city: 1.0, disc: 0.60, discColor: '#ffd0ea' },
    // Level 5: before there were lamps
    jungle:     { top: '#04131c', low: '#1d5a58', light: '#c8f0e4', lightPower: 1.15, ambient: 0.48, beam: '#5fd0b0', beamPower: 0.105, rain: 0,   city: 0, disc: 0.82, discColor: '#e6fff2' },
    mist:       { top: '#0c1a2a', low: '#4a7a86', light: '#d6ecf2', lightPower: 1.15, ambient: 0.56, beam: '#9fd6e0', beamPower: 0.090, rain: 0.5, city: 0, disc: 0.90, discColor: '#e0f4ff' },
    embers:     { top: '#1c0a0c', low: '#a8401e', light: '#ffd0a8', lightPower: 1.30, ambient: 0.52, beam: '#ff6a2a', beamPower: 0.130, rain: 0,   city: 0, disc: 0.40, discColor: '#ff8a4a' },
    firstlight: { top: '#4f8fd0', low: '#ffdf9a', light: '#fff2d2', lightPower: 1.85, ambient: 0.85, beam: '#ffc45a', beamPower: 0.230, rain: 0,   city: 0, disc: 0.46, discColor: '#fff6d0' },
    // The wedding: lanterns, then the party, then the last slow song
    garden:   { top: '#1c2a66', low: '#e08a7a', light: '#ffe6cc', lightPower: 1.55, ambient: 0.62, beam: '#ffb870', beamPower: 0.120, rain: 0, city: 0, disc: 0.30, discColor: '#ffd9a8' },
    party:    { top: '#1a0f48', low: '#7a3a9a', light: '#ffe0f4', lightPower: 1.50, ambient: 0.55, beam: '#ff5ab4', beamPower: 0.210, rain: 0, city: 0, disc: 0.72, discColor: '#f2e6ff' },
    lastsong: { top: '#0c1440', low: '#3f5cae', light: '#e4ecff', lightPower: 1.45, ambient: 0.55, beam: '#6a9cff', beamPower: 0.190, rain: 0, city: 0, disc: 0.84, discColor: '#f4f8ff' },
    // The corridor: afternoon, evening, the hours when nobody comes; then the garden door
    ward:      { top: '#6fa8d8', low: '#dcebf2', light: '#f7fbff', lightPower: 1.60, ambient: 0.80, beam: '#fff2d0', beamPower: 0.130, rain: 0, city: 0.1, disc: 0.60, discColor: '#fff6d8' },
    nightshift:{ top: '#141c4a', low: '#5a6aa8', light: '#e6f2ff', lightPower: 1.45, ambient: 0.66, beam: '#8fb4ff', beamPower: 0.085, rain: 0.4, city: 0.8, disc: 0.80, discColor: '#e6eeff' },
    smallhours:{ top: '#0c1030', low: '#2f5a6a', light: '#d6f2ee', lightPower: 1.30, ambient: 0.58, beam: '#6fd0c8', beamPower: 0.075, rain: 0.7, city: 0.5, disc: 1.20, discColor: '#d0f0ee' },
    discharge: { top: '#5a9ae0', low: '#ffd9a0', light: '#fff2d8', lightPower: 1.85, ambient: 0.88, beam: '#ffb850', beamPower: 0.260, rain: 0, city: 0.1, disc: 0.48, discColor: '#fff4d0' },
    // The quiet house: milky, then milkier; then, for a moment, every color at once
    teatime:    { top: '#b8b4c8', low: '#f0e0d0', light: '#fff4ea', lightPower: 1.50, ambient: 0.78, beam: '#ffe2bc', beamPower: 0.130, rain: 0, city: 0, disc: 0.60, discColor: '#fff6e6' },
    fog:        { top: '#8f92aa', low: '#c8ccd8', light: '#eef0f8', lightPower: 1.30, ambient: 0.78, beam: '#dfe6f8', beamPower: 0.080, rain: 0, city: 0, disc: 0.90, discColor: '#ffffff' },
    remembered: { top: '#4f9ae8', low: '#ffc88a', light: '#fff0d4', lightPower: 1.85, ambient: 0.88, beam: '#ffb048', beamPower: 0.240, rain: 0, city: 0, disc: 0.52, discColor: '#fff2c8' },
    // After people: glare, a dust storm, afterglow, stars
    glare:     { top: '#b0603a', low: '#ffd08a', light: '#ffeccc', lightPower: 1.90, ambient: 0.80, beam: '#ffd890', beamPower: 0.150, rain: 0, city: 0, disc: 0.62, discColor: '#fff4d8' },
    dust:      { top: '#7a3820', low: '#d8803a', light: '#ffd4a0', lightPower: 1.50, ambient: 0.70, beam: '#ff9a4a', beamPower: 0.130, rain: 0, city: 0, disc: 0.50, discColor: '#ffc27a' },
    afterglow: { top: '#1c1a58', low: '#d8587a', light: '#ffd6dc', lightPower: 1.40, ambient: 0.58, beam: '#ff7a9a', beamPower: 0.110, rain: 0, city: 0.3, disc: 0.20, discColor: '#ff9a7a' },
    stars:     { top: '#060a2c', low: '#2f5a9a', light: '#dce8ff', lightPower: 1.45, ambient: 0.62, beam: '#8fb8ff', beamPower: 0.130, rain: 0, city: 1.0, disc: 0.86, discColor: '#f4f8ff' },
    storm: { top: '#0d0418', low: '#6a1a5c', light: '#f3d6ff', lightPower: 1.40, ambient: 0.52, beam: '#8a3cff', beamPower: 0.120, rain: 1,   city: 0.45, disc: 1.20, discColor: '#ff6a5a' }
};

const linearColors = {};
function linear(hex) {
    return linearColors[hex] ??= [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
}

const Sky = {
    now: null,       // the current blend; colors are linear [r, g, b]
    lightning: 0,    // 0..1 brightness of the current flash
    strikeAt: 0.5,   // 0..1 where along the window it hits
    power: 1,        // office electricity: drops during a Wi-Fi outage
    resting: 'dusk', // mood while no run is going
    hold: null,      // a film overrides the mood
    nextStrike: 3000,
    strikeAge: 1e9,

    mood() {
        if (this.hold) return this.hold;
        if (!gameRunning) return this.resting;
        if (weeksSurvived > 0 && dayIndex < 0) return theme.clear;
        return theme.sky.findLast(([second]) => levelMs() >= second * 1000)?.[1] ?? theme.sky[0][1];
    },

    update(dt) {
        const mood = this.mood();
        // Sunrise and storms land on the beat; the evening fades slowly
        const ease = this.now ? 1 - Math.exp(-dt / (mood === theme.clear || mood === 'storm' ? 450 : 1500)) : 1;
        this.now ??= {};
        for (const [key, value] of Object.entries(MOODS[mood])) {
            const goal = typeof value === 'string' ? linear(value) : value;
            const from = this.now[key] ?? goal;
            this.now[key] = Array.isArray(goal) ? goal.map((g, i) => from[i] + (g - from[i]) * ease) : from + (goal - from) * ease;
        }

        const outage = gameRunning && !this.hold && currentElapsedMs < wifiUntil;
        this.power += ((outage ? 0.12 : 1) - this.power) * Math.min(1, dt / 70);

        // One double flash, then at least four seconds of dark
        this.strikeAge += dt;
        this.nextStrike -= dt;
        if (this.nextStrike <= 0) {
            this.nextStrike = 4000 + Math.random() * 5000;
            if (this.now.rain > 0.5 && gameRunning && !this.hold) {
                this.strikeAge = 0;
                this.strikeAt = Math.random();
                Sfx.thunder(0.25 + Math.random() * 0.5);
            }
        }
        const a = this.strikeAge;
        const flash = Math.max(Math.exp(-a / 70), a > 190 ? 0.7 * Math.exp(-(a - 190) / 160) : 0);
        this.lightning = REDUCED_MOTION || flash < 0.01 ? 0 : flash;
        Ambience.update(this.now.rain, Heart.stress());
    },

    // The run is over: hold this weather behind the results. Call while gameRunning is still true.
    rest() {
        this.resting = this.mood();
        Ambience.quiet();
    }
};

// ===== AMBIENCE: room hum, rain on glass, a drone that rises with the heartbeat =====
// Everything goes through masterGain (mute) and masterFilter (slow motion sounds underwater)
const Ambience = {
    build() {
        this.noise = audioCtx.createBuffer(1, audioCtx.sampleRate * 3, audioCtx.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

        const layer = (source, type, frequency, q = 0.7) => {
            const filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
            filter.type = type;
            filter.frequency.value = frequency;
            filter.Q.value = q;
            gain.gain.value = 0;
            source.connect(filter); filter.connect(gain); gain.connect(masterGain);
            source.start();
            return { filter, gain };
        };
        const hiss = () => {
            const source = audioCtx.createBufferSource();
            source.buffer = this.noise;
            source.loop = true;
            return source;
        };
        const saw = frequency => {
            const osc = audioCtx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = frequency;
            return osc;
        };
        this.hum    = layer(hiss(), 'lowpass', 160);
        this.rain   = layer(hiss(), 'bandpass', 2600, 0.4);
        this.patter = layer(hiss(), 'highpass', 6500);
        this.drones = [55, 55.4, 82.6].map(f => layer(saw(f), 'lowpass', 180, 2));
    },

    update(rain, stress) {
        if (!audioCtx || !gameRunning || Sky.hold) return;
        if (!this.noise) this.build();
        const t = audioCtx.currentTime;
        const to = (param, value, time = 0.4) => param.setTargetAtTime(value, t, time);
        to(this.hum.gain.gain, 0.35);
        to(this.rain.gain.gain, rain * 0.16);
        to(this.patter.gain.gain, rain * 0.05);
        for (const d of this.drones) {
            to(d.gain.gain, stress * stress * 0.11);
            to(d.filter.frequency, 120 + stress * 420);
        }
        to(masterFilter.frequency, clutchLeft > 0 ? 380 : currentElapsedMs < wifiUntil ? 1400 : 20000, clutchLeft > 0 ? 0.03 : 0.12);
    },

    quiet() {
        if (!this.noise) return;
        const t = audioCtx.currentTime;
        for (const { gain } of [this.hum, this.rain, this.patter, ...this.drones]) gain.gain.setTargetAtTime(0, t, 0.5);
        masterFilter.frequency.setTargetAtTime(20000, t, 0.2);
    }
};
