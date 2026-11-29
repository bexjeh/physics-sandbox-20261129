// Tumbleworks — sound effects: WebAudio oscillators and filtered noise, no
// audio files. The context starts on the first user gesture (the browser's
// autoplay rule), so staged screenshots stay silent by design.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** A low thud whose pitch and volume follow the impact strength. */
  thud(strength) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const gain = Math.min(0.5, 0.08 + strength * 0.03);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.12);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  }

  click() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 660;
    amp.gain.setValueAtTime(0.08, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  /** Two-note chime when a challenge completes. */
  chime() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    [659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.12;
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  /** The bomb: a noise burst through a low-pass filter plus a deep sine. */
  boom() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.5, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    noise.connect(filter).connect(amp).connect(ctx.destination);
    noise.start();
    const osc = ctx.createOscillator();
    const amp2 = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + 0.4);
    amp2.gain.setValueAtTime(0.4, ctx.currentTime);
    amp2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(amp2).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  }
}
