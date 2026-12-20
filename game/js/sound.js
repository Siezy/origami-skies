// Origami Skies — sounds: tiny WebAudio synth, no audio files.
// Paper-plane world: soft airy noise for wind, plucked paper tones for events.

export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.windGain = null;
  }

  // Must be called from a user gesture; safe to call repeatedly.
  start() {
    if (this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Wind bed: filtered noise.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 420;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;
      src.connect(filt).connect(this.windGain).connect(this.ctx.destination);
      src.start();
      this.enabled = true;
    } catch {
      this.enabled = false;
    }
  }

  // Wind loudness tracks airspeed.
  setWind(speedNorm) {
    if (!this.enabled) return;
    this.windGain.gain.setTargetAtTime(0.03 + speedNorm * 0.10, this.ctx.currentTime, 0.2);
    if (this.windGain.context) this.windGain.context.resume?.();
  }

  tone(freq, dur = 0.18, type = 'triangle', vol = 0.12) {
    if (!this.enabled) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  }

  ring() { this.tone(660, 0.15); this.tone(880, 0.22, 'triangle', 0.10); }
  takeoff() { this.tone(330, 0.3, 'sawtooth', 0.08); this.tone(494, 0.35, 'triangle', 0.09); }
  crash() {
    this.tone(110, 0.5, 'sawtooth', 0.16);
    this.tone(82, 0.7, 'square', 0.10);
  }
  land() { this.tone(392, 0.2); this.tone(523, 0.3); }
  ui() { this.tone(523, 0.08, 'square', 0.06); }
}
