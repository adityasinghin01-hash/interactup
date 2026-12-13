// The ribbon: one voice, four colours, running down the whole page.
// Geometry  = straight runs joined by true arcs, so the bands can never kink.
// Behaviour = every band is a damped string. You can brush it, grab it, pluck it and talk into it.
import { sound } from './sound.js';

const STEP = 7;
export const INK = '#262223';
export const COLORS = ['#5A59C9', '#E56AA6', '#F0722F', '#F7C04A'];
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
    Object.assign(this, { colors: COLORS, w: 38, taper: 0, hidden: false, g0: 0, soft: null, capEnd: false }, o);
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
    this.hist = new Float32Array(1024); this.head = 0; this.amp = 0; this.ampIn = 0; this.src = 0; this.histAcc = 0;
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
      const pull = Math.abs(g.k); sound.pluck(g.b, clamp(pull / 90, .25, 1)); if (pull > 60) sound.pluck((g.b + 2) % 4, .4);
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
    if (best) { const nb = best.st.colors.length; best.b = clamp(Math.floor(best.d / best.st.w + nb / 2), 0, nb - 1); best.col = COLORS.indexOf(best.st.colors[best.b]); }
    return best;
  }
  pluck(st, i, b, v, sig = 13) {
    for (let k = 0; k < st.colors.length; k++) {
      const wb = Math.exp(-((k - b) ** 2) / 1.6);
      for (let j = Math.max(1, i - sig * 3 | 0); j < Math.min(st.n - 1, i + sig * 3); j++) st.v[k][j] += v * wb * Math.exp(-((j - i) ** 2) / (2 * sig * sig));
    }
    if (this.touched) sound.pluck(COLORS.indexOf(st.colors[b]), clamp(Math.abs(v) / 14, .12, .8));
  }
  say(a) { this.ampIn = Math.max(this.ampIn, a); } // call every frame while somebody is talking

  step(dt, Y, vh, depthOf) {
    this.t += dt;
    // voice history: what was said a moment ago is now further down the ribbon
    this.amp += (this.ampIn - this.amp) * (this.ampIn > this.amp ? .2 : .085); this.ampIn = 0;
    this.histAcc += dt * 60; while (this.histAcc >= 1) { this.histAcc--; this.head = (this.head + 1) & 1023; this.hist[this.head] = this.amp; }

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
  scale(st, i) {
    const g = st.g0 + i * STEP, d = Math.abs(g - this.src), k = d / 17; // 17 px per frame = speed of sound here
    let s = 1; if (k < 1000) { const q = k - this.histAcc + 1, j = Math.floor(q), f = q - j, h0 = this.hist[(this.head - j + 1025) & 1023], h1 = this.hist[(this.head - j + 1024) & 1023]; s += (h0 + (h1 - h0) * f) * .95 * Math.exp(-d / 5200); }
    const w = Math.sin((g - this.t * 230) / 250); if (w > 0) { const q = w * w * w; s += .1 * q * q; }
    if (st.lim && s > 1) s = 1 + (s - 1) * st.lim[i];
    if (st.taper && i * STEP < st.taper) { const q = i * STEP / st.taper; s *= .2 + .8 * q * (2 - q); }
    return s;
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
      for (const [a, b, b0, b1] of st.boxes) { if (b1 < y0 || b0 > y1 || a >= st.rev) continue; this.chunk(g, st, Math.max(0, a - 1), Math.min(b, st.rev), (st.rev <= b && (st.capEnd || st.rev < st.n - 1.5)) || (b >= st.n - 1 && st.rev >= st.n - 1.5 && st.next && st.next.rev < 3)); }
    }
  }
  // where one band leaves the bundle its outline grows in, so there is no step at the split
  ol(st, i, hi) { const q = st.soft; if (!q) return 1; if (hi ? q.hi : q.lo) return 1; const d = q.at ? st.n - 1 - i : i; return d > 12 ? 1 : d < 2 ? 0 : (d - 2) / 10; }
  chunk(g, st, a, b, tip) {
    const nb = st.colors.length, W = st.w, e = Math.floor(b), m = e - a + 1, f = b - e; if (m < 2) return;
    const X = [], Yy = [], NX = [], NY = [], S = [];
    for (let i = a; i <= e; i++) { X.push(st.x[i]); Yy.push(st.y[i]); NX.push(st.nx[i]); NY.push(st.ny[i]); S.push(this.scale(st, i)); }
    if (f > .01 && e + 1 < st.n) { const q = st.point(b); X.push(q.x); Yy.push(q.y); NX.push(q.nx); NY.push(q.ny); S.push(S[S.length - 1]); }
    if (st.sh && a < st.sh.n) for (let i = a; i < Math.min(e + 1, st.sh.n); i++) { const f = 1 - i / st.sh.n, q = f * f * (3 - 2 * f); X[i - a] += st.sh.x * q; Yy[i - a] += st.sh.y * q; } // its root stays in the speaker's mouth
    if (st.sh && a < st.sh.n) for (let i = a; i < Math.min(e + 1, st.sh.n); i++) { const f = 1 - i / st.sh.n, q = f * f * (3 - 2 * f); X[i - a] += st.sh.x * q; Yy[i - a] += st.sh.y * q; } // its root stays on the microphone
    const L = X.length, o = Math.min(4.5, 2 + W * .07), U = (k, j) => st.u[k][Math.min(st.n - 1, a + j)];
    const poly = (lo, hi) => { g.beginPath(); for (let j = 0; j < L; j++) { const q = lo(j); g.lineTo(X[j] + NX[j] * q, Yy[j] + NY[j] * q); } for (let j = L - 1; j >= 0; j--) { const q = hi(j); g.lineTo(X[j] + NX[j] * q, Yy[j] + NY[j] * q); } g.fill(); };
    const c = (k, j) => (k - (nb - 1) / 2) * W * S[j] + U(k, j);
    g.fillStyle = INK;
    poly(j => c(0, j) - W * S[j] / 2 - o * this.ol(st, a + j, 0), j => c(nb - 1, j) + W * S[j] / 2 + o * this.ol(st, a + j, 1));
    const j = L - 1, cap = k => { const q = c(k, j); return [X[j] + NX[j] * q, Yy[j] + NY[j] * q, W * S[j] / 2]; };
    if (tip) for (let k = 0; k < nb; k++) { const [x, y, r] = cap(k); g.beginPath(); g.arc(x, y, r + o, 0, 7); g.fill(); }
    const ins = Math.min(1.4, W * .06);
    for (let k = 0; k < nb; k++) {
      g.fillStyle = st.colors[k]; poly(j => c(k, j) - W * S[j] / 2 + ins, j => c(k, j) + W * S[j] / 2 - ins);
      if (tip) { const [x, y, r] = cap(k); g.beginPath(); g.arc(x, y, r - ins, 0, 7); g.fill(); }
    }
  }
}
