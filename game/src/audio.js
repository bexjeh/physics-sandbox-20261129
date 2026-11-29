// Tumbleworks — sound effects: WebAudio oscillators and filtered noise, no
// audio files. The context starts on the first user gesture (the browser's
// autoplay rule), so staged screenshots stay silent by design. Every effect
// is one small voice: a blip for clicks, a thud that follows impact
// strength, a chime for a finished challenge, a whoosh for the wind, a boom
// for the bomb, and a bright snap when a beam locks to the 15° grid.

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

  /** A short blip: one shared voice for clicks, with a pitch per use. */
  blip(freq, dur, gainValue, type = 'square') {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gainValue, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.01);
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
    this.blip(660, 0.05, 0.08);
  }

  /** A soft wooden pop when a part lands in the yard. */
  pop() {
    this.blip(340, 0.09, 0.16, 'triangle');
  }

  /** A bright tick when a beam snaps to the 15° grid. */
  snap() {
    this.blip(1180, 0.05, 0.1, 'sine');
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

  /** A rising noise sweep for the wind gust. */
  whoosh() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.7);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * 0.6;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(300, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.6);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.25, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    noise.connect(filter).connect(amp).connect(ctx.destination);
    noise.start();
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
