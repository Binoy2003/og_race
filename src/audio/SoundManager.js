// ===================================================================
// OG_RACE - PROCEDURAL AUDIO
// Per-vehicle engines, wind, birds and crickets, horns, whooshes and impacts
// ===================================================================

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.isMuted = localStorage.getItem('og_race_muted') === 'true' || localStorage.getItem('truck_rush_muted') === 'true';
    this.isInitialized = false;

    // Master bus
    this.masterGain = null;

    this.engine = null;          // { src, gain, filter } for the current vehicle
    this.engineBuffers = {};
    this.revs = 0.7;
    this.turboOsc = null;
    this.turboGain = null;
    this.roadGain = null;
    this.roadFilter = null;
    this.night = 0;
    this.nextBird = 2;
    this.vehicleType = 'truck'; // 'truck' | 'rickshaw' | 'cng' | 'bike'

    // Crash voice buffer ("এটা কি করলি মামা!")
    this.crashVoiceBuffer = null;

    this.bindUnlock();
  }

  setVehicleType(type) {
    this.vehicleType = type;
    if (this.isInitialized) this.startEngine();
  }

  bindUnlock() {
    const unlock = () => {
      if (!this.ctx) {
        this.initAudio();
      } else if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (this.ctx && !this.crashVoiceBuffer) {
        this.loadCrashVoice();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    // Phones suspend audio after calls, locks and tab switches: wake it on the next touch
    window.addEventListener('pointerup', () => { if (this.ctx && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {}); });
    document.addEventListener('visibilitychange', () => {
      if (this.ctx) (document.hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
    });
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  }

  initAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master output - comfortable, non-fatiguing volume
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.62, this.ctx.currentTime);
      // Gentle limiter: loud moments stay full without clipping small phone speakers
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);

      this.setupEngine();
      this.setupRoadNoise();
      this.setupCrickets();
      this.loadCrashVoice();

      this.isInitialized = true;
    } catch (e) {
      console.warn('Web Audio not supported or blocked:', e);
    }
  }

  loadCrashVoice() {
    if (!this.ctx) return;
    const base = (import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : './';
    const audioUrl = `${base.endsWith('/') ? base : base + '/'}audio/eta_ki_korli_mama.mp3`;
    fetch(audioUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => this.ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.crashVoiceBuffer = decoded;
      })
      .catch((err) => {
        console.warn('Could not decode crash voice buffer:', err);
      });
  }

  // =================================================================
  // 1. ENGINES
  // Each engine is a one-second loop of individual firing strokes (exhaust
  // thump, body resonance, mechanical tick), sped up with the revs.
  // =================================================================
  static ENGINES = {
    // fires per second at rate 1, [resonance Hz, decay /s, level], noise, rate range, filter range, level
    truck: { hz: 24, cyl: 6, res: [[52, 22, 1], [104, 30, 0.6], [215, 55, 0.3], [430, 90, 0.12]], noise: 0.2, tick: 0.1, rate: [0.8, 1.9], cut: [420, 1300], vol: 0.5 },
    cng: { hz: 26, cyl: 1, res: [[118, 60, 1], [245, 80, 0.7], [520, 120, 0.35], [980, 180, 0.12]], noise: 0.22, tick: 0.12, rate: [0.85, 2.3], cut: [800, 2300], vol: 0.3 },
    bike: { hz: 20, cyl: 2, res: [[84, 38, 1], [168, 52, 0.75], [340, 85, 0.34], [690, 150, 0.12]], noise: 0.14, tick: 0.07, rate: [0.8, 2.7], cut: [650, 2100], vol: 0.38 },
    rickshaw: { hz: 14, cyl: 1, chain: true, rate: [0.4, 1.7], cut: [2600, 4200], vol: 0.1 }
  };

  engineBuffer(type) {
    if (this.engineBuffers[type]) return this.engineBuffers[type];
    const p = SoundManager.ENGINES[type], sr = this.ctx.sampleRate, n = sr;
    const buf = this.ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let k = 0; k < p.hz; k++) {
      const at = Math.floor((k / p.hz + (p.chain ? 0 : (Math.random() - 0.5) * 0.0012)) * n);
      const power = p.chain ? 0.7 + 0.3 * Math.random() : 0.84 + 0.16 * Math.sin((k % p.cyl) * 2.4) + (Math.random() - 0.5) * 0.07;
      const len = Math.floor(sr * (p.chain ? 0.02 : 0.2));
      let low = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr, j = (((at + i) % n) + n) % n; // wraps, so the loop has no seam
        if (p.chain) { d[j] += power * Math.exp(-t * 420) * (Math.sin(t * 6.283 * 2900) * 0.6 + (Math.random() - 0.5)); continue; }
        let s = 0;
        for (const [f, decay, level] of p.res) s += Math.sin(t * 6.283 * f) * Math.exp(-t * decay) * level;
        low += ((Math.random() * 2 - 1) - low) * 0.18;
        s += low * p.noise * 3 * Math.exp(-t * 60) + (Math.random() - 0.5) * p.tick * Math.exp(-t * 700);
        d[j] += s * power * Math.min(1, t * 900);
      }
    }
    let peak = 0;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (let i = 0; i < n; i++) d[i] = Math.tanh((d[i] / peak) * 1.35) * 0.9;
    return (this.engineBuffers[type] = buf);
  }

  startEngine() {
    const t = this.ctx.currentTime, type = SoundManager.ENGINES[this.vehicleType] ? this.vehicleType : 'truck';
    if (this.engine) {
      if (this.engine.type === type) return;
      this.engine.gain.gain.setTargetAtTime(0, t, 0.04);
      this.engine.src.stop(t + 0.3);
    }
    const src = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
    src.buffer = this.engineBuffer(type); src.loop = true;
    filter.type = 'lowpass'; filter.frequency.value = 600; filter.Q.value = 0.6; gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    src.start();
    this.engine = { type, src, filter, gain };
  }

  setupEngine() {
    this.startEngine();
    const t = this.ctx.currentTime;
    this.turboOsc = this.ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboOsc.frequency.setValueAtTime(500, t);
    this.turboGain = this.ctx.createGain();
    this.turboGain.gain.setValueAtTime(0, t);
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(this.masterGain);
    this.turboOsc.start();
  }

  // Night fields: a soft pulsing trill
  setupCrickets() {
    const sr = this.ctx.sampleRate, n = sr * 2, buf = this.ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const t = i / sr, trill = Math.max(0, Math.sin(t * 6.283 * 17)) * (Math.sin(t * 6.283 * 1.5) > -0.2 ? 1 : 0);
      d[i] = Math.sin(t * 6.283 * 4300) * trill * 0.5;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    this.cricketGain = this.ctx.createGain();
    this.cricketGain.gain.value = 0;
    src.connect(this.cricketGain); this.cricketGain.connect(this.masterGain);
    src.start();
  }

  out(pan = 0) {
    if (!pan || !this.ctx.createStereoPanner) return this.masterGain;
    const p = this.ctx.createStereoPanner();
    p.pan.value = pan; p.connect(this.masterGain);
    return p;
  }

  noise(seconds = 1) { // shared burst of white noise
    if (!this.noiseBuf) {
      this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.start(this.ctx.currentTime, Math.random(), seconds);
    return s;
  }

  // Roadside birds by day
  bird() {
    const t = this.ctx.currentTime, base = 2300 + Math.random() * 1500, dest = this.out(Math.random() * 1.6 - 0.8);
    const n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5 ? 1.25 : 0.78;
    for (let i = 0; i < n; i++) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), at = t + i * (0.11 + Math.random() * 0.03);
      o.frequency.setValueAtTime(base, at); o.frequency.exponentialRampToValueAtTime(base * up, at + 0.07);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.022, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.085);
      o.connect(g); g.connect(dest); o.start(at); o.stop(at + 0.1);
    }
  }

  // Air rushing past an overtaken vehicle
  whoosh(pan) {
    const t = this.ctx.currentTime, s = this.noise(0.6), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.16); f.frequency.exponentialRampToValueAtTime(300, t + 0.5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
    s.connect(f); f.connect(g); g.connect(this.out(pan));
  }

  // =================================================================
  // 2. SMOOTH HIGHWAY WIND & CABIN AMBIENCE
  // Soft, relaxing aerodynamic breeze (low-pass filtered pink noise)
  // =================================================================
  setupRoadNoise() {
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Filtered pink-like soft random noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.98 * b0 + white * 0.055;
      b1 = 0.95 * b1 + white * 0.075;
      b2 = 0.85 * b2 + white * 0.15;
      output[i] = (b0 + b1 + b2) * 0.45;
    }

    const roadNoise = this.ctx.createBufferSource();
    roadNoise.buffer = noiseBuffer;
    roadNoise.loop = true;

    this.roadFilter = this.ctx.createBiquadFilter();
    this.roadFilter.type = 'lowpass';
    this.roadFilter.frequency.setValueAtTime(220, this.ctx.currentTime);
    this.roadFilter.Q.setValueAtTime(0.6, this.ctx.currentTime);

    this.roadGain = this.ctx.createGain();
    this.roadGain.gain.setValueAtTime(0.001, this.ctx.currentTime);

    roadNoise.connect(this.roadFilter);
    this.roadFilter.connect(this.roadGain);
    this.roadGain.connect(this.masterGain);

    roadNoise.start();
  }

  // =================================================================
  // 3. SMOOTH BRAKE SOUND
  // Gentle, soft tire friction whisper instead of violent air blasts
  // =================================================================
  playAirBrake() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;

    const bufferSize = Math.floor(this.ctx.sampleRate * 0.35);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + 0.35);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(t);
  }

  // =================================================================
  // 4. PLEASANT, CRISP & AUDIBLE VEHICLE HORN
  // Custom tones: Rickshaw Bell (Tring Tring!), CNG Beep, Heavy Truck Horn
  // =================================================================
  playTruckHorn(overrideType = null) {
    if (!this.ctx || this.isMuted) return;
    const type = overrideType || this.vehicleType || 'truck';
    const t = this.ctx.currentTime;

    if (type === 'rickshaw') {
      // Cheerful authentic Rickshaw Bell (*Tring Tring!*)
      const bellFreqs = [2093, 2637]; // High C7 & E7 bell harmonics
      [0, 0.09].forEach((delay) => {
        bellFreqs.forEach((freq) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + delay);

          gain.gain.setValueAtTime(0, t + delay);
          gain.gain.linearRampToValueAtTime(0.22, t + delay + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.18);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(t + delay);
          osc.stop(t + delay + 0.2);
        });
      });
      return;
    }

    if (type === 'bike') {
      // Small twin-tone "peep-peep"
      [0, 0.17].forEach((delay) => [415, 523].forEach((freq) => {
        const osc = this.ctx.createOscillator(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain(), at = t + delay;
        osc.type = 'square'; osc.frequency.value = freq;
        filter.type = 'bandpass'; filter.frequency.value = 1250; filter.Q.value = 0.8;
        gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(0.24, at + 0.01); gain.gain.setValueAtTime(0.24, at + 0.1); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
        osc.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
        osc.start(at); osc.stop(at + 0.16);
      }));
      return;
    }

    if (type === 'cng') {
      // Sharp Auto-Rickshaw / CNG Beep Horn
      const cngTones = [620, 780];
      cngTones.forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
        gain.gain.setValueAtTime(0.2, t + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        osc.stop(t + 0.35);
      });
      return;
    }

    // Default: Heavy Truck Horn
    const notes = [330.0, 415.3, 523.25]; // Warm, full-bodied pleasant chord
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);

      const targetVol = idx === 0 ? 0.18 : 0.26;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(targetVol, t + 0.02);
      gain.gain.setValueAtTime(targetVol, t + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  // =================================================================
  // 5. SMOOTH "TAN DE MAMA!" BOOST EFFECT
  // Satisfying futuristic turbo chord & clean speech shout
  // =================================================================
  shoutTanDeMama() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;

    // 1. Silky ascending turbo glide chime
    const chord = [440, 554.37, 659.25]; // A Major triad
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.8, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.35);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.5);
    });

    // Voice shout turned off per user request (smooth turbo chime only)
  }

  // =================================================================
  // 6. PER-FRAME MIX: revs through the gears, load, wind, birds
  // =================================================================
  update(speedKmh, isBraking, isBoosting, delta) {
    if (!this.isInitialized || !this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime, e = this.engine, p = SoundManager.ENGINES[e.type];
    const speed = Math.min(1, Math.max(0, speedKmh / 225));

    // Four gears: revs climb, drop on the change, climb again
    const gears = [0, 0.2, 0.36, 0.56, 1.01], g = gears.findIndex((v) => speed < v) - 1;
    const inGear = (speed - gears[g]) / (gears[g + 1] - gears[g]);
    const target = p.chain ? speed : 0.28 + 0.1 * g + inGear * 0.4 + (isBoosting ? 0.14 : 0);
    this.revs += (target - this.revs) * Math.min(1, delta * 4);
    const load = isBraking ? 0.25 : isBoosting ? 1 : 0.6;
    e.src.playbackRate.setTargetAtTime(p.rate[0] + (p.rate[1] - p.rate[0]) * this.revs, t, 0.05);
    e.filter.frequency.setTargetAtTime(p.cut[0] + (p.cut[1] - p.cut[0]) * (this.revs * 0.55 + load * 0.45), t, 0.08);
    e.gain.gain.setTargetAtTime(p.vol * (0.62 + 0.38 * load), t, 0.07);

    this.turboOsc.frequency.setTargetAtTime(620 + speed * 700, t, 0.12);
    this.turboGain.gain.setTargetAtTime(isBoosting ? 0.018 : 0, t, 0.12);

    this.roadGain.gain.setTargetAtTime(Math.pow(speed, 1.2) * 0.34, t, 0.1);
    this.roadFilter.frequency.setTargetAtTime(240 + speed * 900, t, 0.1);

    this.cricketGain.gain.setTargetAtTime(Math.max(0, this.night - 0.6) * 0.03, t, 0.5);
    this.nextBird -= delta;
    if (this.nextBird < 0) {
      this.nextBird = 2.5 + Math.random() * 5;
      if (this.night < 0.4) this.bird();
    }
  }

  // =================================================================
  // 7. CLEAN & PLEASANT NEAR-MISS CHIME
  // Crystal clear bell ping (rewarding and pleasant to the ear)
  // =================================================================
  playNearMiss(combo = 1, pan = 0) {
    if (!this.ctx || this.isMuted) return;
    this.whoosh(pan);
    const t = this.ctx.currentTime;
    const baseFreq = 880; // A5 note
    const comboFactor = 1 + (combo - 1) * 0.08;

    [0, 0.06].forEach((delay, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime((idx === 0 ? baseFreq : baseFreq * 1.25) * comboFactor, t + delay);

      gain.gain.setValueAtTime(0.001, t + delay);
      gain.gain.linearRampToValueAtTime(0.12, t + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.28);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + delay);
      osc.stop(t + delay + 0.3);
    });
  }

  // =================================================================
  // 8. WARM CINEMATIC IMPACT (NO EAR-PIERCING CLIPPING)
  // =================================================================
  playCrash() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;

    // Warm sub-bass drop
    const drop = this.ctx.createOscillator();
    const dropGain = this.ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(110, t);
    drop.frequency.exponentialRampToValueAtTime(28, t + 0.55);

    dropGain.gain.setValueAtTime(0.45, t);
    dropGain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

    drop.connect(dropGain);
    dropGain.connect(this.masterGain);
    drop.start(t);
    drop.stop(t + 0.65);

    // Crumpling sheet metal, then scattering glass
    [[1100, 0.7, 0, 0.3, 0.3], [2400, 1.6, 0.05, 0.16, 0.22], [5600, 1.2, 0.12, 0.1, 0.5]].forEach(([freq, q, delay, level, len]) => {
      const s = this.noise(len + delay), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(level, t + delay); g.gain.exponentialRampToValueAtTime(0.0001, t + delay + len);
      s.connect(f); f.connect(g); g.connect(this.masterGain);
    });

    // Soft diffused impact cushion
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.45);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.12));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(t);
  }

  // A stand full of people going "ohhh": noise through falling vowel formants
  crowdGroan(t) {
    [[430, 5, 0.5], [760, 6, 0.3], [2300, 3, 0.05]].forEach(([freq, q, level]) => {
      const s = this.noise(2.2), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(freq * 1.12, t);
      f.frequency.linearRampToValueAtTime(freq * 0.82, t + 1.8);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.35);
      g.gain.setValueAtTime(level, t + 0.8);
      g.gain.linearRampToValueAtTime(0, t + 2);
      s.connect(f); f.connect(g); g.connect(this.masterGain);
    });
  }

  // =================================================================
  // AUTHENTIC ACCIDENT VOICE: "ETA KI KORLI MAMA!"
  // Accurate, realistic Bangladeshi young male voice
  // =================================================================
  playCrashVoice() {
    if (this.isMuted) return;

    // 1. Primary: High-fidelity preloaded AudioBuffer via Web Audio
    if (this.crashVoiceBuffer && this.ctx) {
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = this.crashVoiceBuffer;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(1.0, this.ctx.currentTime);

        source.connect(gain);
        gain.connect(this.masterGain);

        // Natural 180ms delay right after the crash impact thump
        const at = this.ctx.currentTime + 0.18;
        source.start(at);

        // Stadium PA: two fading repeats off the far stands, and the crowd groans
        [[0.17, 0.26], [0.36, 0.12]].forEach(([delay, level]) => {
          const echo = this.ctx.createBufferSource(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
          echo.buffer = this.crashVoiceBuffer;
          lp.type = 'lowpass'; lp.frequency.value = 1900;
          g.gain.value = level;
          echo.connect(lp); lp.connect(g); g.connect(this.masterGain);
          echo.start(at + delay);
        });
        this.crowdGroan(at + 0.1);
        return;
      } catch (e) {
        console.warn('Web Audio crash voice playback error:', e);
      }
    }

    // 2. Secondary: HTML5 Audio fallback
    try {
      const audio = new Audio(`${import.meta.env.BASE_URL}audio/eta_ki_korli_mama.mp3`);
      audio.volume = 1.0;
      setTimeout(() => {
        audio.play().catch(() => {});
      }, 180);
      return;
    } catch (e) {
      // 3. Tertiary: Web Speech fallback
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const ut = new SpeechSynthesisUtterance("এটা কি করলি মামা!");
          ut.rate = 1.15;
          ut.pitch = 1.05;
          ut.volume = 1.0;
          const voices = window.speechSynthesis.getVoices();
          const bnVoice = voices.find((v) => v.lang.includes('bn') || v.lang.includes('hi'));
          if (bnVoice) ut.voice = bnVoice;
          window.speechSynthesis.speak(ut);
        } catch (err) {}
      }
    }
  }

  // =================================================================
  // 9. CLEAN UI CLICK
  // Soft, subtle droplet click
  // =================================================================
  playClick() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.035);

    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.045);
  }

  // Clean Game Over Chime
  playGameOver() {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    [261.63, 220.00, 196.00, 164.81].forEach((freq, idx) => {
      const delay = idx * 0.18;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + delay);

      gain.gain.setValueAtTime(0.001, t + delay);
      gain.gain.linearRampToValueAtTime(0.12, t + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.32);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + delay);
      osc.stop(t + delay + 0.35);
    });
  }

  // Mute Toggle
  toggleMute() {
    this.isMuted = !this.isMuted;
    localStorage.setItem('og_race_muted', this.isMuted);

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.62, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  // Stop Engine Sounds (on pause, crash, menu)
  stopAll() {
    if (!this.isInitialized) return;
    [this.engine.gain, this.roadGain, this.cricketGain].forEach((g) => g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08));
    if (this.turboGain && this.ctx) {
      this.turboGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }
}
