// Routes the ribbon around the real content. Re-run whenever anything on the page changes size,
// so the ribbon always ends up exactly where the cards, tickets and road are.
export function layout(app) {
  const { strands: S, vw: w } = app, sm = app.small(), $ = q => document.querySelector(q), pg = $('#page');
  const box = q => { const r = (typeof q === 'string' ? $(q) : q).getBoundingClientRect(), t = r.top - pg.getBoundingClientRect().top; return { x: r.left, y: t, w: r.width, h: r.height, r: r.right, b: t + r.height, cx: r.left + r.width / 2, cy: t + r.height / 2 }; };
  const W = app.W = sm ? Math.max(10, w * .0285) : Math.max(25, Math.min(42, w * .0265)), H = W * 2, R = sm ? 54 : 148, r1 = sm ? 22 : W * 1.25;
  const L = sm ? -6 : -4, Rr = w - L; // edge runs: half the ribbon shows
  const sp = app.speakerHome || box('#speaker'), hero = box('#top'), col = box('#colours');
  const u = sp.w / 360, mx = sp.cx - 169 * u, my = sp.y + 203 * u; // the foot of the microphone
  const doors = [...document.querySelectorAll('.door')].map(d => ({ ...box(d), b: +d.dataset.b, op: d.classList.contains('op'), el: d })).sort((a, b) => b.b - a.b); // Stage (3) … Wellbeing (0)
  doors.forEach(d => { const q = box(d.el); d.bt = q.b; });

  if (!sm) {
    const yA = sp.b + W * .9, yR = Math.max(hero.b - 30, yA + 2.1 * R), xR = w - H - 34, xL = H + 40, h2 = box('.colours h2'), yT = h2.b + H + 40, cx = w / 2, top = doors[0].y;
    const yS = yT + R + 34;
    S.a.set([{ x: mx, y: my }, { x: mx + 4, y: yA, r: R * .95 }, { x: xR, y: yA, r: R }, { x: xR, y: yR, r: R }, { x: xL, y: yR, r: R }, { x: xL, y: yT, r: Math.min(R, (yT - yR) / 2) }, { x: cx, y: yT, r: R * .82 }, { x: cx, y: yS }], W);
    const xs = b => cx - (b - 1.5) * W, ent = doors.map(d => ({ b: d.b, x: d.op ? d.x + 118 : d.cx, bot: d.bt }));
    const left = ent.filter(d => d.x < xs(d.b)).sort((a, b) => b.b - a.b), right = ent.filter(d => d.x >= xs(d.b)).sort((a, b) => a.b - b.b);
    const gap = Math.max(W + 8, Math.min(W * 1.5, (top - yS - 34 - r1 - 14) / 2)), lv = app.lv ||= [0, 0, 0, 0]; let moving = false;
    for (const side of [left, right]) side.forEach((d, i) => { const t = i; if (Math.abs(t - lv[d.b]) > .004) moving = true; lv[d.b] = app.lvReady ? lv[d.b] + (t - lv[d.b]) * .2 : t; });
    app.lvReady = true; if (moving) app.dirty = Math.max(app.dirty || 0, 2);
    const bot = Math.max(...doors.map(d => d.bt)), yM = bot + 60 + 3 * gap + r1 * 2, base = S.a.n * 7;
    for (const d of ent) {
      const y1 = yS + 34 + lv[d.b] * gap, y2 = yM - 34 - lv[d.b] * gap, b = S['b' + d.b], c = S['c' + d.b];
      b.g0 = base; b.set([{ x: xs(d.b), y: yS - 2 }, { x: xs(d.b), y: y1, r: r1 }, { x: d.x, y: y1, r: r1 }, { x: d.x, y: top + 8 }], W);
      c.g0 = base + b.n * 7 + 400; c.set([{ x: d.x, y: d.bot - 8 }, { x: d.x, y: y2, r: r1 }, { x: xs(d.b), y: y2, r: r1 }, { x: xs(d.b), y: yM }], W);
    }
    S.mid.set([{ x: cx, y: yS }, { x: cx, y: yM }], W);
    const op = box('#open'), line = box('#line'), yl = line.y - 4, vh2 = box('.voice-s h2'), vg = box('.jam'), yv = (vh2.b + vg.y) / 2, ta = box('#talks'), pile = box('#pile'), pe = box('#people'), crowd = box('#crowd'), co = box('#colleges'), road = box('#road'), cm = box('#companies'), desk = box('.desk'), pf = box('.pfw'), end = box('#end'), eh = box('#end h2'), pit = box('#pit');
    const yP = Math.max(yM + R + 10, op.y - 6), rd = road.y + 176;
    S.d.g0 = S.c1.g0 + S.c1.n * 7;
    S.d.set([{ x: cx, y: yM - 2 }, { x: cx, y: yP, r: R * .8 }, { x: w - H - 34, y: yP, r: R * .9 }, { x: w - H - 34, y: yl, r: R * .9 }, { x: L, y: yl, r: R }, { x: L, y: yv, r: R },
      { x: Rr, y: yv, r: R }, { x: Rr, y: pile.y + pile.h * .74, r: R }, { x: L, y: pile.y + pile.h * .74, r: R }, { x: L, y: crowd.cy, r: R }, { x: Rr, y: crowd.cy, r: R }, { x: Rr, y: co.y - 10, r: R }, { x: L, y: co.y - 10, r: R }, { x: L, y: rd, r: R * .7 },
      { x: w * .24, y: rd + 14, r: 420 }, { x: w * .42, y: rd - 52, r: 340 }, { x: w * .62, y: rd + 20, r: 340 }, { x: w * .82, y: rd - 34, r: 340 }, { x: Rr, y: rd - 10, r: R }, { x: Rr, y: (desk.b + pf.y) / 2, r: R }, { x: L, y: (desk.b + pf.y) / 2, r: R }, { x: L, y: (end.y + eh.y) / 2, r: R }, { x: Rr, y: (end.y + eh.y) / 2, r: R }, { x: Rr, y: pit.y + H + 46, r: R }, { x: w - 330, y: pit.y + H + 46 }], W);
    app.road = { x0: w * .12, x1: w * .9, y0: road.y - 40, y1: road.b + 60 };
  } else {
    const xg = w - H - 14, yA = sp.b + W * 1.2, last = doors[doors.length - 1], xs = b => xg - (b - 1.5) * W, yS = doors[0].y - 40;
    S.a.set([{ x: mx, y: my }, { x: mx + 2, y: yA, r: 40 }, { x: xg, y: yA, r: R }, { x: xg, y: yS }], W);
    const base = S.a.n * 7;
    for (const d of doors) { const b = S['b' + d.b], y = d.y + 58; b.g0 = base; b.set([{ x: xs(d.b), y: yS - 2 }, { x: xs(d.b), y, r: 24 }, { x: d.r - 8, y }], W); S['c' + d.b].set([{ x: -300, y: d.y }, { x: -290, y: d.y }], W); }
    const op = box('#open'), hd = box('.open .hd'), line = box('#line'), yl = line.y - 4, vh2 = box('.voice-s h2'), vg = box('.jam'), yv = (vh2.b + vg.y) / 2, pile = box('#pile'), crowd = box('#crowd'), co = box('#colleges'), road = box('#road'), desk = box('.desk'), pf = box('.pfw'), end = box('#end'), eh = box('#end h2'), pit = box('#pit');
    S.mid.set([{ x: xg, y: yS }, { x: xg, y: last.bt + 40, r: 30 }, { x: last.cx, y: last.bt + 40 }], W);
    S.d.g0 = base + S.mid.n * 7; const rx = 46, yd = last.bt + (op.y - last.bt) * .5;
    S.d.set([{ x: last.cx, y: last.bt - 10 }, { x: last.cx, y: yd, r: 40 }, { x: xg, y: yd, r: 40 }, { x: xg, y: yl, r: R }, { x: L, y: yl, r: R }, { x: L, y: yv, r: R }, { x: Rr, y: yv, r: R }, { x: Rr, y: pile.cy, r: R }, { x: L, y: pile.cy, r: R }, { x: L, y: crowd.y - 46, r: 44 }, { x: Rr, y: crowd.y - 46, r: 44 }, { x: Rr, y: co.y - 8, r: R }, { x: rx, y: co.y - 8 + 0, r: R },
      { x: rx, y: co.y + 40, r: 24 }, { x: L, y: co.y + 40, r: 24 }, { x: L, y: road.y - 10, r: 28 }, { x: rx, y: road.y - 10, r: 28 }, { x: rx, y: road.b, r: 28 }, { x: L, y: road.b, r: 28 }, { x: L, y: (desk.b + pf.y) / 2, r: R }, { x: Rr, y: (desk.b + pf.y) / 2, r: R }, { x: Rr, y: (end.y + eh.y) / 2 + 10, r: R }, { x: L, y: (end.y + eh.y) / 2 + 10, r: R }, { x: L, y: pit.y + 50, r: 46 }, { x: 110, y: pit.y + 50 }], W);
    app.road = { v: true, x: rx, y0: road.y + 24, y1: road.b - 60 };
  }
  app.boxes = box;
}
// sample on a strand nearest to a horizontal position, inside a vertical window
export function ribAtX(st, x, y0, y1) { let best = -1, q = 1e9; for (let i = 0; i < st.n; i++) { if (st.y[i] < y0 || st.y[i] > y1) continue; const d = Math.abs(st.x[i] - x); if (d < q) { q = d; best = i; } } return best; }
