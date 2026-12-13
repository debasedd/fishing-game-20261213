// Synthesized sound only — no audio files. Water, splashes, a bite bell,
// a reel click and a small catch jingle, all from oscillators and noise.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur, { gain = 0.15, freq = 900, delay = 0 } = {}) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t0);
  }

  cast()   { this.noise(0.35, { gain: 0.06, freq: 2400 }); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, { gain: big ? 0.22 : 0.13, freq: 1100 }); }
  nibble() { this.tone(520, 0.09, { type: 'triangle', gain: 0.05 }); }
  bite()   { this.tone(1180, 0.16, { type: 'triangle', gain: 0.14 }); this.tone(1560, 0.22, { gain: 0.1, delay: 0.09 }); this.splash(); }
  hook()   { this.tone(300, 0.18, { type: 'sawtooth', gain: 0.05, slideTo: 620 }); }
  reelClick() { this.tone(1900, 0.03, { type: 'square', gain: 0.018 }); }
  snap()   { this.tone(1400, 0.25, { type: 'sawtooth', gain: 0.1, slideTo: 180 }); this.splash(true); }
  escape() { this.tone(440, 0.4, { gain: 0.07, slideTo: 220 }); }
  buy()    { this.tone(880, 0.1, { type: 'triangle', gain: 0.1 }); this.tone(1320, 0.16, { type: 'triangle', gain: 0.1, delay: 0.08 }); }
  denied() { this.tone(200, 0.18, { type: 'square', gain: 0.05 }); }
  catchJingle(rarity = 0) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)];
    [0, 4, 7, 12].forEach((semi, i) =>
      this.tone(base * Math.pow(2, semi / 12), 0.28, { type: 'triangle', gain: 0.11, delay: i * 0.09 }));
    this.splash(true);
  }
  questDone() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', gain: 0.12, delay: i * 0.13 })); }
}
