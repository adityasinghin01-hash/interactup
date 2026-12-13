// One pointer helper for everything that can be dragged.
import { sound } from './sound.js';
export function drag(el, app, { start, move, end }) {
  el.addEventListener('mousedown', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); }); // no text selection while dragging
  let id = null, lx = 0, ly = 0, d = 0, vx = 0, vy = 0, t = 0;
  el.addEventListener('pointerdown', e => { if (id !== null || e.button > 0) return; if (start?.(e) === false) return; id = e.pointerId; lx = e.clientX; ly = e.clientY; d = vx = vy = 0; t = performance.now(); sound.unlock(); });
  addEventListener('pointermove', e => { if (e.pointerId !== id) return; const n = performance.now(), dt = Math.max(4, n - t) / 1000, dx = e.clientX - lx, dy = e.clientY - ly; t = n; lx = e.clientX; ly = e.clientY; d += Math.abs(dx) + Math.abs(dy); if (d > 6) app.dragging = true; vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4; move?.(dx, dy, e, d); });
  const up = e => { if (e.pointerId !== id) return; id = null; app.dragging = false; if (performance.now() - t > 90) vx = vy = 0; end?.(vx, vy, d, e); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
