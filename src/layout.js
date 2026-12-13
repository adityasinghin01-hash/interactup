// Routes the cable around the real content. Re-run whenever anything on the page changes size,
// so it always ends up exactly where the doors, tickets, road and loudspeaker are.
export function layout(app) {
  const { strands: S, vw: w } = app, sm = app.small(), $ = q => document.querySelector(q), pg = $('#page');
  const box = q => { const r = (typeof q === 'string' ? $(q) : q).getBoundingClientRect(), t = r.top - pg.getBoundingClientRect().top; return { x: r.left, y: t, w: r.width, h: r.height, r: r.right, b: t + r.height, cx: r.left + r.width / 2, cy: t + r.height / 2 }; };
  const T = app.T = sm ? Math.max(17, Math.min(26, w * .046)) : Math.max(38, Math.min(64, w * .0445)), H = T / 2, ww = Math.max(7.5, T / 4), R = sm ? 34 : 108, r1 = sm ? 18 : 40;
  const pad = parseFloat(getComputedStyle($('#colleges .in')).paddingLeft), L = pad / 2, Rr = w - L; // the cable runs inside the page margin
  const pod = app.pod || box('#podium'), hero = box('#top'), y0 = pod.b - H - 3, x0 = pod.r - (sm ? 14 : 34);
  const doors = [...document.querySelectorAll('.door')].map(d => ({ ...box(d), b: +d.dataset.b, op: d.classList.contains('op'), el: d })).sort((a, b) => b.b - a.b); // Stage (3) … Wellbeing (0)
  const bx = {}; for (const q of ['#open', '#line', '.voice-s h2', '.jam', '#pile', '#crowd', '#colleges', '#road', '.desk', '.pfw', '#end', '#end h2', '#cab']) bx[q] = box(q);
  const line = bx['#line'], yl = line.y - 26, yv = bx['.jam'].y - H - (sm ? 22 : 40), pile = bx['#pile'], crowd = bx['#crowd'], co = bx['#colleges'], road = bx['#road'], yd = (bx['.desk'].b + bx['.pfw'].y) / 2, cab = bx['#cab'], ye = (bx['#end'].y + bx['#end h2'].y) / 2 + (sm ? 6 : 10);
  const last = [{ x: Rr, y: ye, r: R }, { x: Rr, y: cab.y + cab.h * .24, r: sm ? 14 : 34 }, { x: cab.r + T * .52, y: cab.y + cab.h * .24 }];

  if (!sm) {
    const yR = Math.max(hero.b - 10, y0 + R * 1.9), h2 = box('.colours h2'), yT = h2.b + H + 104, cx = w / 2, top = doors[0].y, yS = yT + R * .9 + 26;
    S.a.set([{ x: x0, y: y0 }, { x: Rr, y: y0, r: R }, { x: Rr, y: yR, r: R }, { x: L, y: yR, r: R }, { x: L, y: yT, r: R }, { x: cx, y: yT, r: R * .9 }, { x: cx, y: yS }], T);
    const xs = b => cx - (b - 1.5) * ww, ent = doors.map(d => ({ b: d.b, x: d.op ? d.x + 118 : d.cx, bot: d.b_ ?? box(d.el).b }));
    const left = ent.filter(d => d.x < xs(d.b)).sort((a, b) => b.b - a.b), right = ent.filter(d => d.x >= xs(d.b)).sort((a, b) => a.b - b.b);
    const gap = Math.max(ww + 14, Math.min(46, (top - yS - 34 - r1 - 18) / 2)), lv = app.lv ||= [0, 0, 0, 0]; let moving = false;
    for (const side of [left, right]) side.forEach((d, i) => { if (Math.abs(i - lv[d.b]) > .004) moving = true; lv[d.b] = app.lvReady ? lv[d.b] + (i - lv[d.b]) * .2 : i; });
    app.lvReady = true; if (moving) app.dirty = Math.max(app.dirty || 0, 2);
    const bot = Math.max(...ent.map(d => d.bot)), yM = bot + 56 + 3 * gap + r1 * 1.5, base = S.a.n * 7;
    for (const d of ent) {
      const y1 = yS + 40 + lv[d.b] * gap, y2 = yM - 40 - lv[d.b] * gap, b = S['b' + d.b], c = S['c' + d.b];
      b.g0 = base; b.set([{ x: xs(d.b), y: yS }, { x: xs(d.b), y: y1, r: r1 }, { x: d.x, y: y1, r: r1 }, { x: d.x, y: top - ww * 1.2 }], ww);
      c.g0 = base + b.n * 7 + 300; c.set([{ x: d.x, y: d.bot - 8 }, { x: d.x, y: y2, r: r1 }, { x: xs(d.b), y: y2, r: r1 }, { x: xs(d.b), y: yM }], ww);
    }
    S.mid.set([{ x: cx, y: yS }, { x: cx, y: yM }], T);
    const yP = Math.max(yM + R + 10, bx['#open'].y + 20), rd = road.y + 176; S.d.g0 = S.c1.g0 + S.c1.n * 7;
    S.d.set([{ x: cx, y: yM }, { x: cx, y: yP, r: R * .9 }, { x: Rr, y: yP, r: R * .9 }, { x: Rr, y: yl, r: R }, { x: L, y: yl, r: R }, { x: L, y: yv, r: R }, { x: Rr, y: yv, r: R }, { x: Rr, y: pile.y + pile.h * .76, r: R }, { x: L, y: pile.y + pile.h * .76, r: R }, { x: L, y: crowd.cy, r: R }, { x: Rr, y: crowd.cy, r: R }, { x: Rr, y: co.y - 4, r: R }, { x: L, y: co.y - 4, r: R }, { x: L, y: rd, r: R * .9 },
      { x: w * .24, y: rd + 16, r: 420 }, { x: w * .42, y: rd - 56, r: 320 }, { x: w * .62, y: rd + 24, r: 320 }, { x: w * .82, y: rd - 38, r: 320 }, { x: Rr, y: rd - 10, r: R }, { x: Rr, y: yd, r: R }, { x: L, y: yd, r: R }, { x: L, y: ye, r: R }, ...last], T);
    app.road = { x0: w * .12, x1: w * .9, y0: road.y - 40, y1: road.b + 60 };
  } else {
    const xg = w - 20, end = doors[doors.length - 1], xs = b => xg - (b - 1.5) * ww, yS = doors[0].y - 34, op = bx['#open'], rx = 46;
    S.a.set([{ x: x0, y: y0 }, { x: xg, y: y0, r: R }, { x: xg, y: yS }], T); const base = S.a.n * 7;
    for (const d of doors) { const b = S['b' + d.b], y = d.y + 56; b.g0 = base; b.set([{ x: xs(d.b), y: yS }, { x: xs(d.b), y, r: r1 }, { x: d.r + ww * 1.2, y }], ww); S['c' + d.b].set([{ x: -300, y: d.y }, { x: -290, y: d.y }], ww); }
    const lb = box(end.el).b, y1 = lb + (op.y - lb) * .55;
    S.mid.set([{ x: xg, y: yS }, { x: xg, y: lb + 34, r: 26 }, { x: end.cx, y: lb + 34 }], T); S.d.g0 = base + S.mid.n * 7;
    S.d.set([{ x: end.cx, y: lb - 6 }, { x: end.cx, y: y1, r: R }, { x: Rr, y: y1, r: R }, { x: Rr, y: yl, r: R }, { x: L, y: yl, r: R }, { x: L, y: yv, r: R }, { x: Rr, y: yv, r: R }, { x: Rr, y: pile.cy, r: R }, { x: L, y: pile.cy, r: R }, { x: L, y: crowd.y - 44, r: R }, { x: Rr, y: crowd.y - 44, r: R }, { x: Rr, y: co.y - 4, r: R }, { x: L, y: co.y - 4, r: R }, { x: L, y: road.y - 14, r: 24 }, { x: rx, y: road.y + 24, r: 24 }, { x: rx, y: road.b - 30, r: 24 }, { x: L, y: road.b + 8, r: 24 }, { x: L, y: yd, r: R }, { x: Rr, y: yd, r: R }, ...last.slice(1)], T);
    app.road = { v: true, x: rx, y0: road.y + 50, y1: road.b - 60 };
  }
  app.boxes = box;
}
// sample on a strand nearest to a horizontal position, inside a vertical window
export function ribAtX(st, x, y0, y1) { let best = -1, q = 1e9; for (let i = 0; i < st.n; i++) { if (st.y[i] < y0 || st.y[i] > y1) continue; const d = Math.abs(st.x[i] - x); if (d < q) { q = d; best = i; } } return best; }
