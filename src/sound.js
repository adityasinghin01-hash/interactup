// Small synth for the quick sounds (made on the spot), plus five recorded ones. Nothing plays until the visitor turns sound on.
const NOTES = [329.63, 392, 493.88, 587.33]; // indigo, pink, orange, yellow: any two sound right together
let ctx, out, last = 0;
export const sound = {
  on: (() => { try { return localStorage.getItem('iu-sound') === 'on'; } catch { return false; } })(), ready: false, // off until the visitor turns it on
  unlock(force) {
    if (!this.on && !force && !ctx) return; // sound is off: don't wake the audio engine (it costs ~200 ms on a phone's first tap)
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); const c = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = .5; out.connect(c).connect(ctx.destination); } catch { return; } }
    if (ctx.state === 'suspended') ctx.resume(); this.ready = true; if (this.on) this.load();
  },
  get ctx() { this.unlock(true); return ctx; },
  toggle(v = !this.on) { this.on = v; try { localStorage.setItem('iu-sound', v ? 'on' : 'off'); } catch { } if (v) { this.unlock(); this.pluck(3, .5); this.load(); } this.amb(this.al ?? 1, true); return v; },
  // recorded sounds, made with ElevenLabs: the room murmuring, the bulb's chain, the dice, applause, a curtain of air between scenes
  buf: {}, loading: null,
  load() { if (this.loading || !ctx) return this.loading; this.loading = Promise.all(['murmur', 'chain', 'dice', 'clap', 'whoosh'].map(n => fetch(`/audio/${n}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(d => { this.buf[n] = d; }).catch(() => { }))).then(() => this.amb(this.al ?? 1, true)); return this.loading; },
  play(n, v = 1, rate = 1) { const b = this.buf[n]; if (!b || !this.ok(8)) return false; const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(out); s.start(t); return true; },
  // the room: a soft murmur that loops under everything. level 0..1, eased so it never jumps
  amb(level, force) { if (!ctx) { this.al = level; return; } if (!force && Math.abs(level - (this.al ?? -1)) < .02) return; this.al = level; const b = this.buf.murmur; if (!b) return;
    if (!this.ag) { this.ag = ctx.createGain(); this.ag.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; this.ag.connect(lp).connect(out); this.lp = lp; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(this.ag); s.start(); }
    const on = this.on && ctx.state === 'running'; this.ag.gain.setTargetAtTime(on ? level * .55 : 0, ctx.currentTime, on ? .6 : .25); this.lp.frequency.setTargetAtTime(900 + level * 2400, ctx.currentTime, .6); },
  hide(v) { if (!ctx) return; if (v) ctx.suspend().catch(() => { }); else if (this.on) ctx.resume().then(() => this.amb(this.al ?? 1, true)).catch(() => { }); }, // nobody hears a tab they can't see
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
  hover() { if (!this.ok(90)) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(1700, t + .03); g.gain.setValueAtTime(.028, t); g.gain.exponentialRampToValueAtTime(.0006, t + .05); o.connect(g).connect(out); o.start(t); o.stop(t + .06); }, // the softest touch under the pointer
  thud(v = .5) { this.blip(170, 70, .13, .3 * v); },
  switch(on) { if (!on && this.play('chain', .9)) return; this.blip(on ? 600 : 420, on ? 1100 : 240, .06, .16, 'triangle'); },
  // the bubble's own babble: a vowel-ish chirp
  talk(p = 1) { if (!this.ok(60)) return; const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; const b = (190 + Math.random() * 90) * p; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * 1.25, t + .07); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(600 + Math.random() * 500, t); f.frequency.linearRampToValueAtTime(1300, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .13); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + .15); }
};
