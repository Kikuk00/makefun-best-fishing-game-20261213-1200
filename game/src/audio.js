// audio.js — every sound is synthesized with WebAudio: cast whoosh, splash,
// bite plip, reel clicks, tension creak, catch fanfare, coin chime, and a
// soft water-and-birds ambience. No audio files, starts on first gesture.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientNodes = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startAmbience();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq, type = 'lowpass', delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  cast() { this.noise(0.35, 0.12, 1800, 'bandpass'); }
  splash(big = false) { this.noise(big ? 0.55 : 0.3, big ? 0.4 : 0.22, 900); this.tone(big ? 180 : 260, 0.18, 'sine', 0.12, 70); }
  nibble() { this.tone(620, 0.07, 'sine', 0.10, 420); }
  bite() { this.tone(880, 0.12, 'triangle', 0.25, 1320); this.splash(false); }
  hook() { this.tone(520, 0.14, 'triangle', 0.22, 780); }
  reelClick() { this.noise(0.03, 0.10, 3200, 'highpass'); }
  creak(tension01) { this.tone(90 + tension01 * 140, 0.16, 'sawtooth', 0.05 + tension01 * 0.06, 70 + tension01 * 90); }
  snap() { this.noise(0.12, 0.35, 4000, 'highpass'); this.tone(1400, 0.25, 'triangle', 0.2, 300); }
  escape() { this.tone(500, 0.4, 'sine', 0.16, 190); this.splash(false); }
  coin() { this.tone(1180, 0.09, 'square', 0.07); this.tone(1560, 0.16, 'square', 0.07, null, 0.07); }
  buy() { this.coin(); this.tone(880, 0.2, 'triangle', 0.15, null, 0.12); }
  denied() { this.tone(180, 0.18, 'square', 0.10, 140); }
  fanfare(rarity) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)] || 523;
    [0, 4, 7, 12].forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), 0.32, 'triangle', 0.2, null, i * 0.11);
    });
    if (rarity >= 3) [16, 19, 24].forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), 0.4, 'triangle', 0.18, null, 0.46 + i * 0.12);
    });
  }
  dayBell() { this.tone(740, 0.7, 'sine', 0.2); this.tone(1108, 0.9, 'sine', 0.12, null, 0.05); }

  startAmbience() {
    if (!this.ctx || this.ambientNodes) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    const gain = this.ctx.createGain(); gain.gain.value = 0.16;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
    this.ambientNodes = { src, lfo };
    this.birdLoop();
  }

  birdLoop() {
    if (!this.ctx) return;
    const chirp = () => {
      if (!this.muted && Math.random() < 0.75) {
        const f = 2200 + Math.random() * 1400;
        this.tone(f, 0.09, 'sine', 0.035, f * 1.25);
        this.tone(f * 1.1, 0.08, 'sine', 0.03, f * 0.9, 0.13);
      }
      this.birdTimer = setTimeout(chirp, 3500 + Math.random() * 6000);
    };
    this.birdTimer = setTimeout(chirp, 1800);
  }
}
