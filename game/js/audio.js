// Lanternmere — synthesized WebAudio: cast whoosh, splashes, bite plips,
// reel clicks, catch jingles and a soft lake ambience. No audio files.
'use strict';
const Sound = {
  ctx: null, muted: false, master: null, ambienceOn: false,
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startAmbience();
    } catch (e) { this.ctx = null; }
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  noise(dur, vol, filterFreq, delay, type) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type || 'lowpass';
    f.frequency.value = filterFreq || 900;
    const g = this.ctx.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t0);
  },
  startAmbience() {
    if (!this.ctx || this.ambienceOn) return; this.ambienceOn = true;
    const len = 2 * this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoG = this.ctx.createGain(); lfoG.gain.value = 0.025;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(); lfo.start();
  },
  cast()   { this.noise(0.35, 0.16, 2400, 0, 'bandpass'); },
  splash(big) { this.noise(big ? 0.5 : 0.28, big ? 0.3 : 0.18, 1100); this.tone(320, 0.18, 'sine', 0.08, 140); },
  nibble() { this.tone(880, 0.07, 'sine', 0.07, 660); },
  bite()   { this.tone(1320, 0.12, 'triangle', 0.22); this.tone(1760, 0.16, 'triangle', 0.2, null, 0.09); },
  hook()   { this.tone(520, 0.14, 'triangle', 0.2, 900); this.splash(false); },
  reelClick() { this.noise(0.03, 0.05, 3800, 0, 'highpass'); },
  strain() { this.tone(140, 0.2, 'sawtooth', 0.05, 110); },
  snap()   { this.noise(0.12, 0.3, 3000, 0, 'highpass'); this.tone(900, 0.25, 'square', 0.08, 180); },
  escape() { this.tone(660, 0.3, 'sine', 0.14, 330); this.splash(false); },
  coin()   { this.tone(1568, 0.09, 'square', 0.06); this.tone(2093, 0.14, 'square', 0.06, null, 0.07); },
  buy()    { this.coin(); this.tone(1046, 0.16, 'triangle', 0.12, null, 0.05); },
  deny()   { this.tone(220, 0.18, 'square', 0.08, 185); },
  catchJingle(rarity) {
    const base = [523, 587, 659, 784, 1046][rarity] || 523;
    [0, 4, 7, 12].forEach((semi, i) =>
      this.tone(base * Math.pow(2, semi / 12), 0.32, 'triangle', 0.16, null, i * 0.09));
    if (rarity >= 3) [16, 19, 24].forEach((semi, i) =>
      this.tone(base * Math.pow(2, semi / 12), 0.5, 'sine', 0.14, null, 0.36 + i * 0.11));
  },
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.16, null, i * 0.14)); },
  uiClick() { this.tone(740, 0.05, 'sine', 0.06); },
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; },
};
