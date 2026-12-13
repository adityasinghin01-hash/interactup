// Sound you can see: flat rings that get thinner as they travel, never fading to grey.
import { COLORS } from './ribbon.js';
export class Rings {
  constructor(host) { this.c = document.createElement('canvas'); this.c.className = 'rings'; this.c.setAttribute('aria-hidden', 'true'); host.append(this.c); this.g = this.c.getContext('2d'); this.L = []; this.n = 0; new ResizeObserver(() => this.size()).observe(host); this.host = host; this.size(); }
  size() { const k = this.k = Math.min(1.5, devicePixelRatio || 1), w = this.w = this.host.offsetWidth, h = this.h = this.host.offsetHeight; this.c.width = w * k; this.c.height = h * k; }
  // a0/a1: limit to an arc (sound waves aimed at something)
  emit(x, y, { r = 0, max = 500, w = 30, v = 620, a0 = 0, a1 = 6.2832, c } = {}) { if (this.L.length < 40) this.L.push({ x, y, r, r0: r, max, w, v, a0, a1, c: c ?? COLORS[this.n++ % 4] }); }
  step(dt) {
    const g = this.g; if (!this.L.length && !this.dirty) return; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, this.w, this.h); this.dirty = this.L.length > 0; g.lineCap = 'round';
    for (const q of this.L) { q.r += q.v * dt; const t = (q.r - q.r0) / (q.max - q.r0), th = q.w * Math.min(1, t * 8) * (1 - t) ** .8; if (t < 1 && th > .4) { g.strokeStyle = q.c; g.lineWidth = th; g.beginPath(); g.arc(q.x, q.y, q.r, q.a0, q.a1); g.stroke(); } }
    this.L = this.L.filter(q => q.r < q.max);
  }
}
