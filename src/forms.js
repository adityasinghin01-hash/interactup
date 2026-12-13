// Places to stand. Everything is in page pixels, measured from the arena it happens in.
const SE = .766; let seed = 1; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
// an even, slightly messy crowd that keeps clear of holes
export function mob(R, n, r, { holes = [], s = 7, clear } = {}) {
  seed = s * 7919 + 13; const A = R.w * R.h / SE; let d = Math.max(r * 2.16, Math.sqrt(A / n / .87)); const P = [];
  for (let t = 0; t < 14 && P.length < n; t++, d *= .93) { P.length = 0; if (d < r * 2.04) d = r * 2.04; let row = 0; for (let y = R.y; y <= R.y + R.h; y += d * .87 * SE, row++) for (let x = R.x + (row % 2) * d / 2; x <= R.x + R.w; x += d) { const X = x + (rnd() - .5) * d * .34, Y = y + (rnd() - .5) * d * .26; if (holes.some(h => Math.hypot(X - h.x, (Y - h.y) / SE) < h.r) || clear?.(X, Y)) continue; P.push({ x: X, y: Y }); } if (d <= r * 2.04) break; }
  while (P.length > n) P.splice(rnd() * P.length | 0, 1); return P;
}
// curved rows facing a point at the front
export function rows(cx, cy, n, r, { gap = 2.35, first = 150, spread = 1.15, up = true } = {}) { const P = []; for (let k = 0; P.length < n && k < 12; k++) { const R = first + k * r * 2.5, m = Math.floor(R * spread * 2 / (r * gap)); for (let i = 0; i < m && P.length < n; i++) { const a = (i - (m - 1) / 2) / m * spread * 2; P.push({ x: cx + Math.sin(a) * R, y: cy + (up ? -1 : 1) * Math.cos(a) * R * SE }); } } return P; }
export function ring(cx, cy, n, R) { return Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * SE, look: { x: cx, y: cy } }; }); }
export function pyramid(cx, cy, r, base = 4) { const P = []; for (let l = 0; l < base; l++) for (let i = 0; i < base - l; i++) P.push({ x: cx + (i - (base - l - 1) / 2) * r * 2.12, y: cy + l * .5, h: l * r * 1.86, lock: true, k: 1 }); return P; }
// anything you can draw on a canvas, rebuilt out of bodies
export function shape(R, max, draw, { min = 9, cap = 30 } = {}) {
  const q = 2, c = document.createElement('canvas'); c.width = Math.max(8, R.w / q | 0); c.height = Math.max(8, R.h / q | 0); const g = c.getContext('2d', { willReadFrequently: true }); g.scale(1 / q, 1 / q); draw(g, R.w, R.h); const D = g.getImageData(0, 0, c.width, c.height).data, on = (x, y) => { x = x / q | 0; y = y / q | 0; return x >= 0 && y >= 0 && x < c.width && y < c.height && D[(y * c.width + x) * 4 + 3] > 130; };
  let lo = 8, hi = 130, best = [], d = 60; for (let t = 0; t < 12; t++) { d = (lo + hi) / 2; const P = []; let row = 0; for (let y = d * .3; y < R.h; y += d * .8, row++) for (let x = (row % 2) * d / 2; x < R.w; x += d) if (on(x, y)) P.push({ x: R.x + x, y: R.y + y, k: 1 }); if (P.length > max) lo = d; else { hi = d; best = P; best.d = d; } } best.r = Math.max(min, Math.min(cap, (best.d || 40) / 2.3)); return best;
}
