// The mood of a run: time of day, weather, lightning, and the sounds that go with them.
// Presentation only. Reads the game state; the 3D view reads Sky.now, the audio works in 2D too.
//
// A run is a night at the office: sunset → night → rain → sunrise at 21s → Monday's purple storm → Friday sunrise.

const MOODS = {
    // top/low: sky colors; light: key light; beam: light through the windows; city: lit windows; disc: height of sun or moon
    dusk:  { top: '#2a1f5e', low: '#ff8248', light: '#ffd2b0', lightPower: 1.55, ambient: 0.60, beam: '#ff7430', beamPower: 0.150, rain: 0,   city: 0.7,  disc: 0.50, discColor: '#ffb36b' },
    evening: { top: '#0e1a5c', low: '#66609f', light: '#ffd9bd', lightPower: 1.10, ambient: 0.42, beam: '#ff7a3a', beamPower: 0.100, rain: 0, city: 1.0, disc: 0.12, discColor: '#ff9a5a' }, // the intro film
    night: { top: '#060a26', low: '#2c478f', light: '#dfe6ff', lightPower: 1.45, ambient: 0.55, beam: '#5f8cff', beamPower: 0.100, rain: 0,   city: 1.0,  disc: 0.78, discColor: '#dfe9ff' },
    rain:  { top: '#05080f', low: '#1f3a55', light: '#cfe0f5', lightPower: 1.30, ambient: 0.50, beam: '#5fa0c8', beamPower: 0.070, rain: 0.8, city: 0.9,  disc: 1.20, discColor: '#9fb8d8' },
    dawn:  { top: '#3d86d8', low: '#ffd28a', light: '#fff0cf', lightPower: 1.80, ambient: 0.85, beam: '#ff9a35', beamPower: 0.330, rain: 0,   city: 0.1,  disc: 0.55, discColor: '#fff3c9' },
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
    nextStrike: 3000,
    strikeAge: 1e9,

    mood() {
        if (!gameRunning) return this.resting;
        if (dayIndex >= 0) return 'storm';
        if (weeksSurvived > 0 || currentElapsedMs >= 21000) return 'dawn';
        return currentElapsedMs < 6000 ? 'dusk' : currentElapsedMs < 13500 ? 'night' : 'rain';
    },

    update(dt) {
        const mood = this.mood();
        // Sunrise and storms land on the beat; the evening fades slowly
        const ease = this.now ? 1 - Math.exp(-dt / (mood === 'dawn' || mood === 'storm' ? 450 : 1500)) : 1;
        this.now ??= {};
        for (const [key, value] of Object.entries(MOODS[mood])) {
            const goal = typeof value === 'string' ? linear(value) : value;
            const from = this.now[key] ?? goal;
            this.now[key] = Array.isArray(goal) ? goal.map((g, i) => from[i] + (g - from[i]) * ease) : from + (goal - from) * ease;
        }

        const outage = gameRunning && currentElapsedMs < wifiUntil;
        this.power += ((outage ? 0.12 : 1) - this.power) * Math.min(1, dt / 70);

        // One double flash, then at least four seconds of dark
        this.strikeAge += dt;
        this.nextStrike -= dt;
        if (this.nextStrike <= 0) {
            this.nextStrike = 4000 + Math.random() * 5000;
            if (this.now.rain > 0.5 && gameRunning) {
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
        if (!audioCtx || !gameRunning) return;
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
