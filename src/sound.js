// Small synth. No audio files: every sound is made on the spot, and only after you touch something.
const NOTES = [329.63, 392, 493.88, 587.33]; // indigo, pink, orange, yellow: any two sound right together
let ctx, out, last = 0;
export const sound = {
  on: localStorage.getItem('iu-sound') !== 'off', ready: false,
  unlock() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); const c = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = .5; out.connect(c).connect(ctx.destination); } catch { return; } }
    if (ctx.state === 'suspended') ctx.resume(); this.ready = true;
  },
  get ctx() { this.unlock(); return ctx; },
  toggle(v = !this.on) { this.on = v; localStorage.setItem('iu-sound', v ? 'on' : 'off'); if (v) { this.unlock(); this.pluck(3, .5); } return v; },
  ok(gap = 18) { if (!this.on || !ctx || ctx.state !== 'running') return false; const n = performance.now(); if (n - last < gap) return false; last = n; return true; },
  pluck(b = 0, vel = .5) {
    if (!this.ok()) return; const t = ctx.currentTime, f = NOTES[(b + 4) % 4] * (vel > .8 ? .5 : 1);
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(800 + 4200 * vel, t); lp.frequency.exponentialRampToValueAtTime(380, t + .7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34 * vel, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + 1.1);
    for (const [m, a, ty] of [[1, 1, 'triangle'], [2.003, .35, 'sine'], [.5, .3, 'sine']]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = ty; o.frequency.setValueAtTime(f * m * 1.015, t); o.frequency.exponentialRampToValueAtTime(f * m, t + .07); q.gain.value = a; o.connect(q).connect(lp); o.start(t); o.stop(t + 1.15); }
    lp.connect(g).connect(out);
  },
  blip(f0, f1, d = .12, v = .2, type = 'sine') { if (!this.ok(10)) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d * 1.3); o.connect(g).connect(out); o.start(t); o.stop(t + d * 1.4); },
  pop(p = 1) { this.blip(260 * p, 760 * p, .09, .24); },
  tick() { this.blip(1500, 900, .025, .07, 'square'); },
  thud(v = .5) { this.blip(170, 70, .13, .3 * v); },
  switch(on) { this.blip(on ? 600 : 420, on ? 1100 : 240, .06, .16, 'triangle'); },
  // the bubble's own babble: a vowel-ish chirp
  talk(p = 1) { if (!this.ok(60)) return; const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; const b = (190 + Math.random() * 90) * p; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * 1.25, t + .07); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(600 + Math.random() * 500, t); f.frequency.linearRampToValueAtTime(1300, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .13); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + .15); }
};
