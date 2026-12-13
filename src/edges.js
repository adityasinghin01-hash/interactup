// The seams between colours are jelly: they slosh with your scroll and dent under the pointer.
export function edges(app) {
  const L = [];
  for (const bg of document.querySelectorAll('section .bg,footer .bg')) {
    if (bg.closest('#top')) continue; const col = getComputedStyle(bg).backgroundColor, prev = bg.parentElement.previousElementSibling ?? document.querySelector('#companies');
    const pb = prev?.querySelector?.('.bg'); if (pb && getComputedStyle(pb).backgroundColor === col && !prev.matches('#top')) continue;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('class', 'edge'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('viewBox', '0 0 1000 72'); p.setAttribute('fill', col); s.append(p); bg.append(s);
    const e = { p, s, n: 9, h: Array.from({ length: 10 }, (_, i) => ({ y: 0, v: 0, b: 30 + Math.sin(i * 1.9 + L.length * 2) * 15 })), seed: L.length * 1.7 }; L.push(e);
    const draw = (dt = 0) => {
      const t = performance.now() / 1000, r = s.getBoundingClientRect(), q = app.pointer, push = Math.max(-1800, Math.min(1800, app.vel || 0));
      e.h.forEach((k, i) => { const x = i / 9 * r.width, near = q.seen ? Math.max(0, 1 - Math.hypot(x - q.x, r.top + 40 - q.y) / 170) : 0; const T = near * 26 - push * .012 * Math.sin(i * 1.3 + e.seed) + Math.sin(t * 1.1 + i * .9 + e.seed) * 5; k.v += ((T - k.y) * 90 - k.v * 7) * dt; k.y += k.v * dt; });
      const P = e.h.map((k, i) => [i / 9 * 1000, Math.max(1, Math.min(66, k.b + k.y))]); let d = `M0 73V${P[0][1].toFixed(1)}`; for (let i = 0; i < 9; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2; d += `C${mx.toFixed(0)} ${P[i][1].toFixed(1)} ${mx.toFixed(0)} ${P[i + 1][1].toFixed(1)} ${P[i + 1][0].toFixed(0)} ${P[i + 1][1].toFixed(1)}`; } p.setAttribute('d', d + 'V73Z');
    }; draw(); if (!app.reduced) app.near(s, draw);
  }
}
