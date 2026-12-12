'use strict';
/* Tiny WebAudio paper-and-bamboo sound set. No audio files, fully offline. */
window.PCG = window.PCG || {};

PCG.sound = {
  ctx: null,
  muted: false,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur, type, gain, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain || 0.08, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp); amp.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },
  step() { this.tone(320 + Math.random() * 60, 0.05, 'triangle', 0.015); },
  crane() { this.tone(880, 0.16, 'sine', 0.09, 1320); setTimeout(() => this.tone(1760, 0.2, 'sine', 0.06), 70); },
  portal() { this.tone(420, 0.32, 'sine', 0.09, 1180); },
  gate() { this.tone(210, 0.18, 'triangle', 0.05, 150); },
  wind() { this.tone(520, 0.7, 'sine', 0.035, 760); },
  locked() { this.tone(196, 0.18, 'square', 0.04); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'triangle', 0.09), i * 130)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.08), i * 160)); }
};
