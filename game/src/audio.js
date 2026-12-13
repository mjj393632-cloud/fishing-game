// Every sound is synthesized with WebAudio: cast, splash, the bite's plip,
// reel clicks under strain, and the small chime of a fish in the bucket.
// No audio files ship with the game.

export class LakeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambient = null;
  }

  // Browsers only let audio start from a gesture, so wake on first input.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx[this.muted ? "suspend" : "resume"]();
    return this.muted;
  }

  // A slow filtered-noise wash: the lake breathing against the pier posts.
  startWaves() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    lfo.start();
    this.ambient = gain;
  }

  tone(freq, dur, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, filterFreq, vol = 0.14, delay = 0, type = "bandpass") {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  castWhoosh(power) { this.noise(0.32, 700 + power * 9, 0.1); }
  splash(big = false) {
    this.noise(big ? 0.4 : 0.22, big ? 900 : 1300, big ? 0.22 : 0.13, 0, "lowpass");
    this.tone(big ? 320 : 520, 0.16, "sine", 0.05, 140);
  }
  nibble() { this.tone(880, 0.07, "sine", 0.045, 620); }
  bite() {
    this.tone(1240, 0.12, "triangle", 0.14, 760);
    this.noise(0.18, 1500, 0.12);
  }
  hookSet() { this.noise(0.14, 2400, 0.12); this.tone(660, 0.1, "triangle", 0.1, 990); }
  reelClick(strain) { this.tone(1500 + strain * 900, 0.03, "square", 0.018 + strain * 0.02); }
  lineSnap() {
    this.noise(0.1, 3200, 0.2, 0, "highpass");
    this.tone(1800, 0.28, "sawtooth", 0.06, 240);
  }
  catchChime(rarity) {
    const base = 523 + rarity * 40;
    [0, 4, 7, 12].forEach((step, i) => {
      this.tone(base * Math.pow(2, step / 12), 0.34, "triangle", 0.11, null, i * 0.09);
    });
    this.splash(true);
  }
  coin() {
    this.tone(1568, 0.09, "square", 0.05);
    this.tone(2093, 0.16, "square", 0.05, null, 0.07);
  }
  buy() { this.coin(); this.tone(784, 0.2, "triangle", 0.1, null, 0.14); }
  denied() { this.tone(196, 0.18, "square", 0.06, 147); }
  dayBell() {
    this.tone(659, 0.7, "sine", 0.1);
    this.tone(494, 0.9, "sine", 0.09, null, 0.22);
  }
}
