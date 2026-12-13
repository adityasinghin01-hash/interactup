// Real event posters as a loose pile. Throw the top one; it goes to the back.
import { POSTERS } from '../data/content.js'; import { drag } from '../throw.js';
export function talks(app) {
  const { $, sound } = app, pile = $('#pile'), who = $('#who'); const R = [-5, 4, -9, 8, -3, 11];
  const P = POSTERS.map(([f, n, r], i) => { const d = document.createElement('div'); d.className = 'po'; d.innerHTML = `<img ${i < 4 ? '' : 'loading="lazy"'} decoding="async" src="/posters/${f}.webp" alt="Poster: ${n}. ${r}" draggable="false">`; pile.append(d); return { d, n, r, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, tx: 0, ty: 0, ta: 0, s: 1 }; });
  let order = P.map((_, i) => i), held = null, gone = null, gx = 0;
  const top = () => P[order[0]], label = () => { const t = top(); who.firstElementChild.textContent = t.n; who.lastElementChild.textContent = t.r; };
  const rank = () => order.forEach((k, i) => { const o = P[k]; o.d.style.zIndex = 100 - i; o.d.classList.toggle('tp', i === 0); o.tx = i ? [0, 34, -42, 58, -20, 22][i % 6] * Math.min(1, i / 2 + .4) : 0; o.ty = i ? [0, 10, 16, -12, 22, -6][i % 6] : 0; o.ta = i ? R[k % 6] * (i > 5 ? .6 : 1.1) : R[k % 6] * .25; o.d.style.visibility = i < 7 || o === gone ? 'visible' : 'hidden'; });
  const toss = (vx, vy) => { const t = top(); if (gone) return; gone = t; const l = Math.hypot(vx, vy) || 1, f = Math.max(1700, Math.min(3600, l)); t.vx = vx / l * f; t.vy = vy / l * f; t.va = vx * .12; sound.blip(300, 900, .2, .12, 'triangle'); app.speak(['ooh', 'next!', 'nice arm'][Math.random() * 3 | 0]);
    setTimeout(() => { order.push(order.shift()); gone = null; rank(); label(); sound.thud(.4); order.slice(0, 5).forEach((k, i) => { P[k].va += (i % 2 ? 1 : -1) * 60; }); }, 260); };
  drag(pile, app, { start: e => { held = top(); if (gone) return false; const r = pile.getBoundingClientRect(); gx = (e.clientY - r.top) / r.height - .5; sound.pop(.7); }, move: (dx, dy) => { if (!held) return; held.x += dx; held.y += dy; held.va += dx * gx * 2.2; }, end: (vx, vy, d) => { const h = held; held = null; if (!h) return; if (d < 7) return toss(1100 * (Math.random() < .5 ? -1 : 1), -900); if (Math.hypot(vx, vy) > 520 || Math.hypot(h.x, h.y) > 190) toss(vx + h.x * 3, vy + h.y * 3); else { h.vx = vx; h.vy = vy; } } });
  pile.tabIndex = 0; pile.setAttribute('role', 'group'); pile.setAttribute('aria-label', 'Event posters. Press the arrow keys to go through them.'); pile.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); toss(e.key === 'ArrowRight' ? 1500 : -1500, -500); } });
  rank(); label(); if (app.reduced) P.forEach(o => { o.d.style.transform = `rotate(${o.ta}deg)`; });
  app.near($('#talks'), dt => {
    const sc = app.vel || 0, p = app.pointer, r = pile.getBoundingClientRect(), px = p.seen ? Math.max(-1, Math.min(1, (p.x - r.left - r.width / 2) / r.width)) : 0;
    order.forEach((k, i) => {
      if (i > 7 && P[k] !== gone) return; const o = P[k];
      if (o === held) { o.va += (-o.a * 30 - o.va * 6) * dt; o.s += (1.05 - o.s) * dt * 14; }
      else if (o === gone) { o.vy += 1500 * dt; o.s += (.86 - o.s) * dt * 6; }
      else { const TX = o.tx + px * (i ? i * -9 : 5), TY = o.ty - sc * .006 * i; o.vx += ((TX - o.x) * 120 - o.vx * 13) * dt; o.vy += ((TY - o.y) * 120 - o.vy * 13) * dt; o.va += ((o.ta + px * (i % 2 ? -3 : 3) + Math.sin(performance.now() / 1100 + k) * .9 - o.a) * 90 - o.va * 8) * dt; o.s += (1 - i * .006 - o.s) * dt * 9; }
      if (o !== held) { o.x += o.vx * dt; o.y += o.vy * dt; } o.a += o.va * dt;
      o.d.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${o.a.toFixed(2)}deg) scale(${o.s.toFixed(3)})`;
    });
  });
}
