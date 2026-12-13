// The cable: what you say into the mic travels down it as colour, all the way to the loudspeaker.
// Geometry  = straight runs joined by true arcs, so it can never kink.
// Behaviour = a damped string. You can brush it, grab it, pluck it and talk into it.
import { sound } from './sound.js';

const STEP = 7;
export const INK = '#1F1C1D';
export const COLORS = ['#7C7AF2', '#F27DB4', '#FF7A3D', '#FFC533']; // ink text passes on all four
export const SHEATH = '#FFFFFF';
const HN = 2048;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// points: [{x, y, r}] → evenly spaced samples
function sampleRoute(pts) {
  const raw = [];
  const push = (x, y) => { const l = raw[raw.length - 1]; if (!l || Math.hypot(x - l[0], y - l[1]) > .01) raw.push([x, y]); };
  const n = pts.length;
  push(pts[0].x, pts[0].y);
  for (let i = 1; i < n - 1; i++) {
    const a = pts[i - 1], p = pts[i], b = pts[i + 1];
    const l1 = Math.hypot(p.x - a.x, p.y - a.y) || 1, l2 = Math.hypot(b.x - p.x, b.y - p.y) || 1;
    const d1 = [(p.x - a.x) / l1, (p.y - a.y) / l1], d2 = [(b.x - p.x) / l2, (b.y - p.y) / l2];
    const cross = d1[0] * d2[1] - d1[1] * d2[0], dot = clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1);
    const th = Math.acos(dot);
    if (th < .02) { push(p.x, p.y); continue; }
    const t = Math.tan(th / 2);
    const m1 = i === 1 ? l1 : l1 / 2, m2 = i === n - 2 ? l2 : l2 / 2;
    const d = Math.min((p.r ?? 120) * t, m1, m2), R = d / t, sg = Math.sign(cross);
    const sx = p.x - d1[0] * d, sy = p.y - d1[1] * d;
    const cx = sx - d1[1] * R * sg, cy = sy + d1[0] * R * sg;
    const a0 = Math.atan2(sy - cy, sx - cx), k = Math.max(2, Math.ceil(R * th / 4));
    for (let j = 0; j <= k; j++) { const A = a0 + sg * th * j / k; push(cx + Math.cos(A) * R, cy + Math.sin(A) * R); }
  }
  push(pts[n - 1].x, pts[n - 1].y);
  // even resample
  const out = [[raw[0][0], raw[0][1]]]; let need = STEP, i = 1, px = raw[0][0], py = raw[0][1];
  while (i < raw.length) {
    const dx = raw[i][0] - px, dy = raw[i][1] - py, l = Math.hypot(dx, dy);
    if (l >= need) { px += dx / l * need; py += dy / l * need; out.push([px, py]); need = STEP; } else { need -= l; px = raw[i][0]; py = raw[i][1]; i++; }
  }
  const z = raw[raw.length - 1], q = out[out.length - 1]; if (Math.hypot(z[0] - q[0], z[1] - q[1]) > .6) out.push(z); // land exactly on the end
  return out;
}

export class Strand {
  constructor(o) {
    Object.assign(this, { colors: [SHEATH], w: 64, hidden: false, g0: 0, plug: null }, o);
    this.n = 0; this.rev = 0; this.target = 0;
  }
  set(pts, w) {
    if (w) this.w = w;
    const s = sampleRoute(pts), n = s.length, old = this.u, on = this.n;
    if (n !== on) {
      this.x = new Float32Array(n); this.y = new Float32Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.yr = new Float32Array(n);
      this.u = this.colors.map((_, b) => { const a = new Float32Array(n); if (old?.[b]) a.set(old[b].subarray(0, Math.min(n, on))); return a; });
      this.v = this.colors.map(() => new Float32Array(n));
    }
    this.n = n;
    for (let i = 0; i < n; i++) {
      const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      this.x[i] = s[i][0]; this.y[i] = s[i][1]; this.nx[i] = -dy / l; this.ny[i] = dx / l;
    }
    // tight bends may swell less, or the inner band would fold over itself
    const hw = this.w * this.colors.length / 2, raw = new Float32Array(n); this.lim = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = Math.max(0, i - 3), q = Math.min(n - 1, i + 3), t = Math.abs(this.nx[p] * this.ny[q] - this.ny[p] * this.nx[q]) / Math.max(1, (q - p) * STEP); raw[i] = clamp(.86 / Math.max(1e-5, t * hw) - 1, 0, 1); }
    for (let i = 0; i < n; i++) { let m = 1; for (let j = -26; j <= 26; j += 2) m = Math.min(m, raw[clamp(i + j, 0, n - 1)]); this.lim[i] = m; }
    { const c = Float32Array.from(this.lim); let acc = 0; const B = 14; for (let i = -B; i < n + B; i++) { acc += c[clamp(i + B, 0, n - 1)] - c[clamp(i - B - 1, 0, n - 1)]; if (i === -B) { acc = 0; for (let j = -B; j <= B; j++) acc += c[clamp(i + j, 0, n - 1)]; } if (i >= 0 && i < n) this.lim[i] = acc / (2 * B + 1); } }
    // how far down the reader has to be before sample i is drawn: smoothed, always increasing
    const R = 46, pre = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + this.y[i];
    let mx = -1e9;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - R), b = Math.min(n, i + R + 1);
      mx = Math.max(mx + .05, (pre[b] - pre[a]) / (b - a)); this.yr[i] = mx;
    }
    this.boxes = [];
    const pad = this.w * this.colors.length / 2 + 60;
    for (let a = 0; a < n - 1; a += 40) {
      const b = Math.min(n - 1, a + 40); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
      for (let i = a; i <= b; i += 4) { y0 = Math.min(y0, this.y[i]); y1 = Math.max(y1, this.y[i]); x0 = Math.min(x0, this.x[i]); x1 = Math.max(x1, this.x[i]); }
      this.boxes.push([a, b, y0 - pad, y1 + pad, x0 - pad, x1 + pad]);
    }
  }
  at(Y) { // reader depth → sample index
    const yr = this.yr, n = this.n; if (!n || Y < yr[0]) return 0; if (Y >= yr[n - 1]) return n - 1;
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; yr[m] <= Y ? a = m : b = m; }
    return a + (Y - yr[a]) / Math.max(1e-4, yr[b] - yr[a]);
  }
  point(i) { const a = clamp(Math.floor(i), 0, this.n - 1), b = Math.min(this.n - 1, a + 1), f = i - a; const L = k => this[k][a] + (this[k][b] - this[k][a]) * f; return { x: L('x'), y: L('y'), nx: L('nx'), ny: L('ny') }; }
}

export class Ribbon {
  constructor(host, { reduced }) {
    this.host = host; this.reduced = reduced; this.strands = []; this.t = 0;
    // two voices can be on the line at once: 0 = the mic in the hero, 1 = whoever is talking further down
    this.em = [0, 1].map(() => ({ src: 0, h: new Float32Array(HN), c: new Uint8Array(HN), amp: 0, in: 0, col: 0, up: false })); this.head = 0; this.histAcc = 0; this.word = { t: .4, d: 0, a: 0 };
    this.tiles = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); host.append(c); return { c, g: c.getContext('2d'), i: -1 }; });
    this.p = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, down: false }; this.grab = null; this.over = false; this.touched = false;
    this.bind();
  }
  resize(w, vh) {
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.W = w; this.H = Math.ceil(vh);
    for (const t of this.tiles) { t.c.width = w * this.dpr; t.c.height = this.H * this.dpr; t.c.style.width = w + 'px'; t.c.style.height = this.H + 'px'; t.i = -1; }
  }
  bind() {
    const blocked = e => e.target.closest?.('a,button,input,label,select,textarea,[data-grab],dialog');
    addEventListener('pointermove', e => {
      const X = e.clientX, Y = e.clientY + scrollY; const p = this.p;
      p.x = X; p.y = Y; p.type = e.pointerType; p.blocked = !!blocked(e);
    }, { passive: true });
    addEventListener('pointerdown', e => {
      if (blocked(e)) return;
      this.p.x = e.clientX; this.p.y = e.clientY + scrollY;
      const h = this.hit(this.p.x, this.p.y, 14); if (!h) return;
      this.touched = true; sound.unlock();
      if (e.pointerType === 'touch') { this.pluck(h.st, h.i, h.b, (h.d < 0 ? 1 : -1) * 9); return; }
      this.grab = { ...h, x: this.p.x, y: this.p.y, k: 0 }; document.documentElement.classList.add('pulling'); e.preventDefault();
    });
    const up = () => {
      const g = this.grab; if (!g) return; this.grab = null; document.documentElement.classList.remove('pulling');
      const pull = Math.abs(g.k); sound.pluck(g.col, clamp(pull / 90, .25, 1)); if (pull > 60) sound.pluck((g.col + 2) % 4, .4); this.say(clamp(pull / 110, .25, 1), 1, g.st.g0 + g.i * STEP);
      this.onPluck?.(g, pull);
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
  }
  hit(X, Y, pad = 0) {
    let best = null;
    for (const st of this.strands) {
      if (st.hidden) continue; const half = st.w * st.colors.length / 2 + pad;
      for (const [a, b, y0, y1, x0, x1] of st.boxes) {
        if (Y < y0 || Y > y1 || X < x0 || X > x1 || a > st.rev) continue;
        for (let i = a; i <= b && i <= st.rev; i++) {
          const dx = X - st.x[i], dy = Y - st.y[i], q = dx * dx + dy * dy;
          if (q < half * half + 60 && (!best || q < best.q)) { best = { st, i, q, d: dx * st.nx[i] + dy * st.ny[i] }; }
        }
      }
    }
    if (best && Math.abs(best.d) > best.st.w * best.st.colors.length / 2 + pad) return null;
    if (best) { const nb = best.st.colors.length; best.b = clamp(Math.floor(best.d / best.st.w + nb / 2), 0, nb - 1); best.col = (best.i / 12 | 0) % 4; }
    return best;
  }
  pluck(st, i, b, v, sig = 13) {
    for (let k = 0; k < st.colors.length; k++) {
      const wb = Math.exp(-((k - b) ** 2) / 1.6);
      for (let j = Math.max(1, i - sig * 3 | 0); j < Math.min(st.n - 1, i + sig * 3); j++) st.v[k][j] += v * wb * Math.exp(-((j - i) ** 2) / (2 * sig * sig));
    }
    if (this.touched) sound.pluck((i / 12 | 0) % 4, clamp(Math.abs(v) / 14, .12, .8));
  }
  say(a, ch = 0, src = 0) { const e = this.em[ch]; e.in = Math.max(e.in, a); if (ch) { if (Math.abs(src - e.src) > 400) e.h.fill(0); e.src = src; } } // call every frame while somebody is talking
  get amp() { return Math.max(this.em[0].amp, this.em[1].amp); }

  step(dt, Y, vh, depthOf) {
    this.t += dt;
    // nobody talking? a word or two still goes by, so the line is never dead
    const w = this.word; w.t -= dt; if (w.t < 0) { w.d = .16 + Math.random() * .42; w.a = .34 + Math.random() * .34; w.t = w.d + .28 + Math.random() * .8; w.k = w.d; }
    if (w.d > 0) { w.d -= dt; if (!this.reduced) this.em[0].in = Math.max(this.em[0].in, w.a * Math.sin(Math.PI * Math.max(0, w.d) / w.k)); }
    this.histAcc += dt * 60; let n = 0; while (this.histAcc >= 1) { this.histAcc--; n++; }
    for (const e of this.em) {
      e.amp += (e.in - e.amp) * (e.in > e.amp ? .24 : .13); e.in = 0;
      if (e.amp > .055 && !e.up) { e.up = true; e.col = (e.col + 1) % 4; } else if (e.amp < .05) e.up = false; // every word gets the next colour
      for (let i = 1; i <= n; i++) { const q = (this.head + i) % HN; e.h[q] = e.amp; e.c[q] = e.col; }
    }
    this.head = (this.head + n) % HN;

    const p = this.p, moved = p.px > -9e3;
    const vx = moved ? p.x - p.px : 0, vy = moved ? p.y - p.py : 0; p.px = p.x; p.py = p.y;
    let over = false;
    if (!this.grab && !p.blocked && p.type !== 'touch') {
      const h = this.hit(p.x, p.y);
      if (h) {
        over = true; const vn = clamp(vx * h.st.nx[h.i] + vy * h.st.ny[h.i], -26, 26);
        if (Math.abs(vn) > .6) this.brush(h, vn);
        if (this.lastBand !== h.b && Math.abs(vn) > 3 && this.touched && sound.on) sound.pluck(h.col, .12);
        this.lastBand = h.b;
      } else this.lastBand = -1;
    }
    if (over !== this.over) { this.over = over; document.documentElement.classList.toggle('over-ribbon', over); this.onOver?.(over); }

    const depth = depthOf(Y);
    for (const st of this.strands) {
      const tg = this.reduced ? st.n - 1 : st.at(depth); st.target = tg;
      if (this.reduced) st.rev = tg; else {
        const lim = 150; if (tg - st.rev > lim) st.rev = tg - lim; if (st.rev - tg > lim) st.rev = tg + lim;
        st.rev += (tg - st.rev) * (1 - Math.exp(-dt * (st.ease ?? 5.5)));
      }
      st.rev = clamp(st.rev, 0, st.n - 1);
      if (!st.hidden && !this.reduced) this.sim(st, Y - 200, Y + vh + 200, dt);
    }
  }
  brush(h, vn) {
    const { st, i } = h, s = 11;
    for (let k = 0; k < st.colors.length; k++) { const wb = Math.exp(-((k - h.b) ** 2) / 2.2) * .085 * vn; for (let j = Math.max(1, i - 30); j < Math.min(st.n - 1, i + 30); j++) st.v[k][j] += wb * Math.exp(-((j - i) ** 2) / (2 * s * s)); }
  }
  sim(st, y0, y1, dt) {
    let a = st.n, b = 0; for (const q of st.boxes) if (q[3] > y0 && q[2] < y1) { a = Math.min(a, q[0]); b = Math.max(b, q[1]); }
    a = Math.max(1, a); b = Math.min(st.n - 2, b); if (b <= a) return;
    const g = this.grab && this.grab.st === st ? this.grab : null;
    if (g) { const dx = this.p.x - g.x, dy = this.p.y - g.y, r = dx * st.nx[g.i] + dy * st.ny[g.i]; g.k = Math.sign(r) * 190 * (1 - Math.exp(-Math.abs(r) / 190)); }
    const sub = Math.max(1, Math.min(6, Math.round(dt * 240)));
    for (let k = 0; k < st.colors.length; k++) {
      const u = st.u[k], v = st.v[k];
      for (let q = 0; q < sub; q++) {
        for (let i = a; i <= b; i++) v[i] = (v[i] + .62 * (u[i - 1] - 2 * u[i] + u[i + 1]) - .0035 * u[i]) * .985;
        for (let i = a; i <= b; i++) { u[i] += v[i]; if (u[i] > 260) { u[i] = 260; v[i] = 0; } else if (u[i] < -260) { u[i] = -260; v[i] = 0; } else if (u[i] !== u[i]) u[i] = v[i] = 0; }
        if (g) { const wb = Math.exp(-((k - g.b) ** 2) / 7); for (let i = Math.max(a, g.i - 46); i <= Math.min(b, g.i + 46); i++) { const f = Math.exp(-((i - g.i) ** 2) / 420), T = g.k * wb * f; u[i] += (T - u[i]) * .3 * f; v[i] *= 1 - .5 * f; } }
      }
    }
  }
  // loudness and colour of what is passing sample i right now
  heard(st, i) {
    const g = st.g0 + i * STEP; let best = 0, col = 0;
    for (const e of this.em) { const d = Math.abs(g - e.src), q = d / 17 + 1 - this.histAcc, j = Math.floor(q), f = q - j; if (j >= HN - 2 || (e === this.em[1] && d > 5200)) continue; const a = (this.head - j + 1 + HN) % HN, b = (a - 1 + HN) % HN, v = (e.h[a] + (e.h[b] - e.h[a]) * f) * (e === this.em[1] ? 1 - d / 5200 : 1); if (v > best) { best = v; col = e.c[b]; } }
    this._c = col; return best;
  }
  draw(Y, vh) {
    const first = Math.floor(Math.max(0, Y) / this.H), last = Math.floor((Y + vh - 1) / this.H);
    for (let i = first; i <= last; i++) {
      const t = this.tiles[i % 3]; if (t.i !== i) { t.i = i; t.c.style.transform = `translate3d(0,${i * this.H}px,0)`; }
      this.paint(t.g, i * this.H, (i + 1) * this.H);
    }
  }
  paint(g, y0, y1) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(this.dpr, 0, 0, this.dpr, 0, -y0 * this.dpr);
    for (const st of this.strands) {
      if (st.hidden || st.rev < 1) continue;
      for (const [a, b, b0, b1] of st.boxes) { if (b1 < y0 || b0 > y1 || a >= st.rev) continue; this.chunk(g, st, Math.max(0, a - 2), Math.min(b, st.rev), st.rev <= b && st.rev < st.n - 1.5); }
    }
  }
  chunk(g, st, a, b, tip) {
    const W = st.w, e = Math.floor(b), f = b - e; if (e - a < 1) return; const u = st.u[0], wire = st.colors[0] !== SHEATH;
    const X = [], Y = [], NX = [], NY = [], A = [], C = [];
    for (let i = a; i <= e; i++) { X.push(st.x[i] + st.nx[i] * u[i]); Y.push(st.y[i] + st.ny[i] * u[i]); NX.push(st.nx[i]); NY.push(st.ny[i]); A.push(this.heard(st, i)); C.push(this._c); }
    if (f > .01 && e + 1 < st.n) { const q = st.point(b), k = u[e] + (u[e + 1] - u[e]) * f; X.push(q.x + q.nx * k); Y.push(q.y + q.ny * k); NX.push(q.nx); NY.push(q.ny); A.push(A.at(-1)); C.push(C.at(-1)); }
    const L = X.length, o = Math.min(4, 1.6 + W * .04), half = j => W / 2 * (1 + A[j] * (wire ? .5 : .34) * st.lim[Math.min(st.n - 1, a + j)]);
    const poly = (h, s = 0, z = L - 1) => { g.beginPath(); for (let j = s; j <= z; j++) { const q = h(j); g.lineTo(X[j] - NX[j] * q, Y[j] - NY[j] * q); } for (let j = z; j >= s; j--) { const q = h(j); g.lineTo(X[j] + NX[j] * q, Y[j] + NY[j] * q); } g.fill(); };
    g.fillStyle = INK; poly(j => half(j) + o, a ? 1 : 0); g.fillStyle = st.colors[0]; poly(half); // the sheath starts one sample earlier, so no seam shows
    // the words inside
    for (let j = 0; j < L; j++) { if (A[j] < .055) continue; let z = j; while (z + 1 < L && A[z + 1] >= .055 && C[z + 1] === C[j]) z++; if (z > j) { g.fillStyle = wire ? '#fff' : COLORS[C[j]]; poly(q => half(q) * Math.min(.82, (A[q] - .05) * (wire ? .95 : 1.6)), j, z); } j = z; }
    if (tip || (st.plug === 'end' && b >= st.n - 1.5)) this.plug(g, st, X[L - 1], Y[L - 1], NX[L - 1], NY[L - 1], !tip);
    if (st.collar && a < 1) this.collar(g, st, X[0], Y[0], NX[0], NY[0]);
    if (st.collarEnd && b >= st.n - 1.5) this.collar(g, st, X[L - 1], Y[L - 1], NX[L - 1], NY[L - 1]);
  }
  // a jack plug on the travelling end
  plug(g, st, x, y, nx, ny) {
    const w = st.w, o = Math.min(4, 1.6 + w * .04); g.save(); g.transform(ny, -nx, nx, ny, x, y); // x axis = direction of travel
    const bar = (a, b, h, c, r) => { g.fillStyle = INK; g.beginPath(); g.roundRect(a - o, -h / 2 - o, b - a + o * 2, h + o * 2, r + o); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(a, -h / 2, b - a, h, r); g.fill(); };
    const W = w * 1.18; bar(w * .42, w * 1.12, w * .46, '#fff', w * .1); g.fillStyle = INK; g.fillRect(w * .74, -w * .23, Math.max(2, w * .07), w * .46); bar(-w * .5, w * .5, W, INK, w * .2); g.fillStyle = '#fff'; for (const k of [-.2, .04, .28]) g.fillRect(w * k, -W * .3, Math.max(1.5, w * .05), W * .6); g.restore();
  }
  collar(g, st, x, y, nx, ny) { const w = st.w; g.save(); g.transform(ny, -nx, nx, ny, x, y); g.fillStyle = INK; g.beginPath(); g.roundRect(-w * .26, -w * .62, w * .52, w * 1.24, w * .16); g.fill(); g.restore(); }
}
