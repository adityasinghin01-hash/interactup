// Colleges: a drawn map of Delhi. A small bus drives the trip, day by day. No map service, no dependencies.
const NS = 'http://www.w3.org/2000/svg', FIN = 6, HAAT = 4, CALM = 'cubic-bezier(.2,.8,.2,1)';
// Normalised positions (x of width, y of height). Slots 0-5 = activities in order, 6 = finale at the centre.
const SLOT = [[.3, .56], [.35, .3], [.57, .27], [.69, .45], [.53, .74], [.33, .74], [.49, .51]];
const HOME = [.06, .6];
const LAND = [[.42, .04], [.6, .06], [.74, .12], [.86, .22], [.92, .38], [.88, .54], [.84, .68], [.76, .81], [.63, .94], [.47, .97], [.33, .9], [.22, .81], [.16, .67], [.18, .51], [.15, .36], [.21, .2], [.3, .1]];
const RIVER = [[.79, -.06], [.77, .15], [.81, .33], [.77, .52], [.8, .7], [.86, .86], [.93, 1.06]];
const RING = [[.48, .15], [.66, .19], [.76, .36], [.74, .6], [.63, .8], [.46, .86], [.29, .78], [.22, .58], [.25, .34], [.35, .2]];
const MINOR = [[[.22, .5], [.36, .53], [.49, .51], [.62, .49], [.75, .47]], [[.48, .15], [.5, .33], [.49, .51], [.52, .7], [.46, .86]]];
const ROADS = [[[-.02, .6], [.12, .6], [.22, .58]], [[.48, .15], [.46, .05], [.43, -.03]], [[.74, .6], [.83, .58], [.93, .55], [1.03, .52]], [[.29, .78], [.2, .9], [.12, 1.03]], [[.63, .8], [.7, .93], [.74, 1.03]], [[.66, .19], [.72, .08], [.76, -.03]]];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), f = n => Math.round(n * 10) / 10;
const io3 = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, o3 = t => 1 - (1 - t) ** 3, lin = t => t;
let uid = 0;

function E(tag, at, parent) {
  const n = document.createElementNS(NS, tag);
  for (const a in at) n.setAttribute(a, at[a]);
  if (parent) parent.appendChild(n);
  return n;
}
// Catmull-Rom through the points, as one cubic Bezier per leg.
function legs(p, closed) {
  const n = p.length, g = i => p[closed ? (i + n) % n : clamp(i, 0, n - 1)], out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    out.push(`C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`);
  }
  return out;
}
const curve = (p, closed) => `M${f(p[0][0])} ${f(p[0][1])}${legs(p, closed).join('')}${closed ? 'Z' : ''}`;

export function tripMap(el, { stops, finale, onAdd, onHit, seen }) {
  const rm = matchMedia('(prefers-reduced-motion: reduce)'), ph = matchMedia('(max-width: 600px)'), id = 'tm' + ++uid;
  el.classList.add('tmap');
  el.innerHTML = '<div class="tm-card"><svg role="img"></svg></div><ol class="tm-plan"></ol>';
  const svg = el.querySelector('svg'), ol = el.querySelector('ol');
  let W = 0, H = 0, k = 1, xs = 1, base = 0, meas, ghost, gfade, cas, line, bus, cnt, cq, num, box, pins = [], obst = [], pw = 50;
  let cur = null, nxt = null, s = 0, drawn = 0, rot = 0, sx = 1, face = 1, pc = 0, po = [0, -34], plan = null, raf = 0, last = 0;
  let want = null, tgt = 0, vis = false, near = false, intro = false, prepped = false, add1 = null, cp = null;
  const lis = {}, P = ([x, y], raw) => [(raw ? x : .49 + (x - .49) * xs) * W, y * H];

  function build() {
    W = Math.round(el.clientWidth) || 600; H = Math.round(W * (ph.matches ? .86 : .75)); k = W < 480 ? .86 : 1; xs = ph.matches ? 1.16 : 1;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.textContent = '';
    E('path', { d: curve(LAND.map(P), 1), class: 'tm-land' }, svg);
    const rv = curve(RIVER.map(P));
    E('path', { d: rv, class: 'tm-riv', 'stroke-width': f(20 * k) }, svg);
    E('path', { d: rv, class: 'tm-flow', id: id + 'r' }, svg);
    MINOR.forEach(r => E('path', { d: curve(r.map(p => P(p))), class: 'tm-road tm-minor' }, svg));
    ROADS.forEach(r => E('path', { d: curve(r.map(p => P(p))), class: 'tm-road' }, svg));
    E('path', { d: curve(RING.map(P), 1), class: 'tm-road tm-ring' }, svg);
    const text = (x, y, t, c, at) => { const n = E('text', { x: f(x), y: f(y), class: c, ...at }, svg); n.textContent = t; return n; };
    const yt = E('text', { class: 'tm-lab tm-yam', dy: f(-16 * k) }, svg), tp = E('textPath', { href: '#' + id + 'r', startOffset: '37%' }, yt);
    tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id + 'r'); tp.textContent = 'Yamuna';
    text(18, 32, 'New Delhi', 'tm-lab tm-city');
    const nq = E('g', { transform: `translate(${W - 26} 28)`, class: 'tm-north' }, svg);
    nq.innerHTML = '<circle r="14"/><path d="M0 -9 4.5 1H-4.5Z"/><text y="11">N</text>';
    const [hx, hy] = P(SLOT[HAAT]);
    text(hx, hy + 37 * k, 'Dilli Haat', 'tm-lab tm-sub', { 'text-anchor': 'middle' });
    meas = E('g', { class: 'tm-meas' }, svg);
    SLOT.forEach(p => { const [x, y] = P(p); E('circle', { cx: f(x), cy: f(y), r: f(6 * k), class: 'tm-dot' }, svg); });
    ghost = E('path', { class: 'tm-ghost' }, svg); cas = E('path', { class: 'tm-cas' }, svg); line = E('path', { class: 'tm-line' }, svg);
    pins = SLOT.map((p, i) => {
      const [x, y] = P(p), r = (i === FIN ? 21 : 18) * k, g = E('g', { transform: `translate(${f(x)} ${f(y)})`, class: 'tm-pin' + (i === FIN ? ' tm-fin' : '') }, svg);
      const pi = E('g', { class: 'tm-in' }, g), rp = E('circle', { r: f(r), class: 'tm-rip' }, pi);
      E('circle', { r: f(r), class: 'tm-bg' }, pi);
      return { x, y, r, g, pi, rp, t: E('text', { y: f(6.4 * k * (i === FIN ? 1.1 : 1)), class: 'tm-num', 'font-size': f((i === FIN ? 20 : 18) * k) }, pi) };
    });
    bus = E('g', { class: 'tm-bus' }, svg);
    E('g', { class: 'tm-bob' }, bus).innerHTML = '<rect x="-21" y="-12" width="42" height="19" rx="6" fill="#FFD02E"/><rect x="-20" y="1.6" width="40" height="2.6" fill="#2A5CFF"/>'
      + '<rect x="-16.5" y="-8.5" width="7" height="6" rx="1.6"/><rect x="-7" y="-8.5" width="7" height="6" rx="1.6"/><rect x="2.5" y="-8.5" width="7" height="6" rx="1.6"/><path d="M13 -8.5h2.6a3.4 3.4 0 0 1 3.4 3.4V0.4h-6z"/>'
      + '<rect x="-21" y="-12" width="42" height="19" rx="6" fill="none" stroke="#101223" stroke-width="2"/><circle cx="-11" cy="8" r="4.7"/><circle cx="11" cy="8" r="4.7"/><circle cx="-11" cy="8" r="1.7" fill="#fff"/><circle cx="11" cy="8" r="1.7" fill="#fff"/>';
    const [cx, cy] = P(HOME, 1);
    E('g', { transform: `translate(${f(cx)} ${f(cy)}) scale(${k})`, class: 'tm-home' }, svg).innerHTML = '<path d="M0 0C-3 -7 -10 -11 -10 -18A10 10 0 1 1 10 -18C10 -11 3 -7 0 0Z"/><circle cy="-18" r="3.8"/>';
    text(cx - 10 * k, cy + 22 * k, 'Your campus', 'tm-lab tm-you', { 'font-size': f(Math.max(16, 17 * k)) });
    cnt = E('g', { class: 'tm-cnt' }, svg); cq = E('g', { class: 'tm-cq' }, cnt);
    box = E('rect', { y: -12, height: 24, rx: 12, class: 'tm-pill' }, cq);
    E('g', { class: 'tm-glyph' }, cq).innerHTML = '<circle cx="0" cy="1.5" r="4.6"/><circle cx="4.6" cy="-3.6" r="2.7"/>';
    num = E('text', { y: 5, class: 'tm-n' }, cq);
    obst = [[cx, cy - 18 * k, 12 * k], [cx + 32 * k, cy + 18 * k, 36 * k], [hx, hy + 28 * k, 30 * k], ...pins.map(p => [p.x, p.y, 7 * k])]; base = obst.length;
  }

  // One measured route for d days: campus, the first d-1 activity slots, then the finale.
  function geo(d) {
    const ids = [-1, ...stops.slice(0, d - 1).map((_, i) => i), FIN], pts = ids.map(i => i < 0 ? P(HOME, 1) : P(SLOT[i]));
    const p = E('path', {}, meas), K = [0];
    let dd = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (const c of legs(pts)) { dd += c; p.setAttribute('d', dd); K.push(p.getTotalLength()); }
    return { d, ids, K, L: K[K.length - 1], dd, p };
  }
  // Where the bus parks for stop j: nose just short of the badge, so the badge stays readable.
  const park = (g, j) => j ? Math.max(g.K[j - 1] + 4, g.K[j] - (pins[g.ids[j]].r + 25 * k)) : 0;

  function swap(g) {
    if (cur && cur !== g) cur.p.remove();
    cur = g; if (nxt === g) nxt = null;
    for (const n of [cas, line]) { n.setAttribute('d', g.dd); n.setAttribute('stroke-dasharray', `${g.L} ${g.L + 30}`); }
  }
  function fade(g, d) { // the old route tail fades out instead of vanishing
    if (gfade) gfade.cancel();
    if (d < 1 || rm.matches) return;
    ghost.setAttribute('d', g.dd); ghost.setAttribute('stroke-dasharray', `${g.L} ${g.L + 30}`); ghost.setAttribute('stroke-dashoffset', g.L - d);
    gfade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: CALM, fill: 'forwards' });
  }
  function dash() { const off = drawn < 1 ? cur.L + 15 : cur.L - drawn; cas.setAttribute('stroke-dashoffset', off); line.setAttribute('stroke-dashoffset', off); }

  function pose(x, dt) {
    const g = cur.p, p = g.getPointAtLength(x), a = g.getPointAtLength(Math.max(0, x - 5)), b = g.getPointAtLength(Math.min(cur.L, x + 5));
    const dx = b.x - a.x, dy = b.y - a.y, c = dx / (Math.hypot(dx, dy) || 1), th = Math.atan2(dy, dx) * 180 / Math.PI;
    if (c > .2) face = 1; else if (c < -.2) face = -1;
    const tr = clamp(((face > 0 ? th : th - 180) + 540) % 360 - 180, -24, 24), m = dt ? Math.min(1, dt / 110) : 1;
    rot += (tr - rot) * m; sx += (face - sx) * (dt ? Math.min(1, dt / 70) : 1);
    bus.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f(rot)}) scale(${(sx * k).toFixed(3)} ${k})`);
    // Count pill: pick the clearest side (above, below, left, right) away from badges and labels.
    const hw = pw / 2, cand = [[0, -34 * k], [0, 34 * k], [-(hw + 32 * k), 0], [hw + 32 * k, 0]];
    let best = pc, bs = -1e9;
    cand.forEach(([ox, oy], i) => {
      const X = p.x + ox, Y = p.y + oy;
      let mn = 1e9;
      for (const [qx, qy, r] of obst) mn = Math.min(mn, Math.hypot(X - qx, Y - qy) - r - hw);
      const sc = Math.min(mn, 18) * 3 + [10, 4, 0, 0][i] + (i === pc ? 8 : 0) - (X - hw < 6 || X + hw > W - 6 || Y < 18 || Y > H - 18 ? 1e3 : 0);
      if (sc > bs) { bs = sc; best = i; }
    });
    pc = best; const n = dt ? Math.min(1, dt / 140) : 1;
    po[0] += (cand[best][0] - po[0]) * n; po[1] += (cand[best][1] - po[1]) * n;
    cnt.setAttribute('transform', `translate(${f(p.x + po[0])} ${f(p.y + po[1])})`);
  }

  function setPins(g, when) {
    obst.length = base;
    pins.forEach((p, i) => {
      const j = g.ids.indexOf(i), on = j > 0, was = p.g.classList.contains('is-on');
      if (on) { p.t.textContent = j; obst.push([p.x, p.y, p.r]); }
      p.pi.style.transitionDelay = on && !was && when ? when(j) + 'ms' : '0ms';
      p.g.classList.toggle('is-on', on);
    });
  }
  function snapPins(g) { svg.classList.add('tm-snap'); setPins(g); void svg.getBoundingClientRect(); svg.classList.remove('tm-snap'); }
  function hit(i, day) {
    if (rm.matches) return;
    const p = pins[i], li = lis[day];
    p.pi.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .3 }, { transform: 'scale(1)' }], { duration: 440, easing: 'ease-out' });
    p.rp.animate([{ transform: 'scale(1)', opacity: .55 }, { transform: 'scale(2.1)', opacity: 0 }], { duration: 700, easing: CALM });
    if (li) { li.animate([{ transform: 'none' }, { transform: 'translateY(-5px)', offset: .3 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); if (!li.classList.contains('tm-st')) { li.classList.add('tm-st'); li.querySelector('.tm-stamp')?.animate([{ transform: 'scale(2.4) rotate(-30deg)', opacity: 0 }, { transform: 'scale(.92) rotate(-12deg)', opacity: 1, offset: .55 }, { transform: 'scale(1) rotate(-12deg)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' }); onHit?.(day); } }
  }

  // Build and start one plan from wherever the bus is now. Interrupts cleanly; never stacks.
  function go(anim, first) {
    const g = geo(want.days), o = first ? null : cur;
    if (nxt) nxt.p.remove();
    nxt = g; tgt = want.days; prepped = false;
    cancelAnimationFrame(raf); raf = 0; plan = null; last = 0;
    if (!anim || !o && !first) { swap(g); s = park(g, g.ids.length - 1); drawn = g.L; snapPins(g); dash(); pose(s, 0); idle(); return; }
    let lc = 0; if (o) while (lc + 1 < g.ids.length && o.ids[lc + 1] === g.ids[lc + 1]) lc++;
    const steps = [], pace = .42 * W / 620, add = (gg, a, b, dur, e, end) => { steps.push({ g: gg, a, b, at: t, dur, e, end }); t += dur; };
    let t = 0, from, lf, free = false;
    const end = g.ids.length - 1, rest = o && g.d < o.d && s >= park(o, o.ids.length - 1) - 1;
    if (rest) { // fewer days, bus parked: roll onto the finale, then re-park on the new approach
      add(o, s, o.L, 160, io3); lf = g.K[lc]; free = true;
      add(g, g.L, park(g, end), 300, io3, () => hit(FIN, end));
    } else if (!o) { from = lf = 0; snapPins({ ids: [] }); swap(g); s = drawn = 0; add(g, 0, 0, 180, lin); }
    else if (s <= o.K[lc] + .5) {
      const map = x => { let j = 0; while (j < lc && x > o.K[j + 1]) j++; return j >= lc ? g.K[lc] : g.K[j] + (x - o.K[j]) / (o.K[j + 1] - o.K[j] || 1) * (g.K[j + 1] - g.K[j]); };
      from = map(s); lf = Math.min(map(drawn), g.K[lc]);
    } else { add(o, s, o.K[lc], clamp((s - o.K[lc]) * 1.1, 220, 560), io3); from = lf = g.K[lc]; }
    const la = rest ? 160 : t, ld = first ? 1200 : clamp(260 + (g.L - lf) * .8, 320, 900);
    let a = from, j = rest ? g.ids.length : 1;
    while (j < end && park(g, j) <= a + 1) j++;
    for (; j < g.ids.length; j++) {
      const b = Math.max(a, park(g, j)), jj = j;
      add(g, a, b, b - a < 2 ? 1 : 220 + (b - a) / pace, io3, () => hit(g.ids[jj], jj));
      if (j < end) add(g, b, b, 180, lin);
      a = b;
    }
    const z = steps[steps.length - 1]; add(z.g, z.b, z.b, 280, lin); // hold still while tilt, flip and pill settle
    setPins(g, q => Math.max(0, la + (1 - Math.cbrt(1 - clamp((g.K[q] - lf) / (g.L - lf || 1), 0, 1))) * ld - 90));
    plan = { steps, t0: performance.now(), o, d0: drawn, lf, la, ld, free };
    idle(); tick(plan.t0);
  }
  function tick(now) {
    raf = 0; const p = plan; if (!p) return;
    const dt = last ? Math.min(50, now - last) : 0, t = now - p.t0; last = now;
    let st = null;
    for (const x of p.steps) { if (t < x.at + x.dur) { st = x; break; } if (!x.done) { x.done = 1; if (x.end) x.end(); } }
    if (plan !== p) return; // an end callback never restarts, but stay safe
    if (!st) { plan = null; st = p.steps[p.steps.length - 1]; }
    if (st.g !== cur) { if (cur === p.o) fade(cur, drawn); swap(st.g); }
    s = st.a + (st.b - st.a) * st.e(clamp((t - st.at) / st.dur, 0, 1));
    drawn = !plan ? cur.L : st.g === p.o ? Math.min(p.d0, s + 20 * k) : Math.min(cur.L, Math.max(p.lf + (cur.L - p.lf) * o3(clamp((t - p.la) / p.ld, 0, 1)), p.free ? 0 : s + 20 * k));
    dash(); pose(s, dt);
    if (plan) raf = requestAnimationFrame(tick); else idle();
  }
  function finish() {
    const p = plan; if (!p) return;
    plan = null; cancelAnimationFrame(raf); raf = 0;
    const st = p.steps[p.steps.length - 1];
    swap(st.g); s = st.b; drawn = cur.L; dash(); pose(s, 0); idle();
  }
  function prep() { // before the first reveal: empty route, bus waiting at campus
    if (prepped || !cur) return;
    prepped = true; snapPins({ ids: [] }); s = drawn = 0; dash(); pose(0, 0);
  }
  const idle = () => svg.classList.toggle('tm-idle', vis && !plan && !rm.matches);

  function sync() {
    idle();
    if (!want || !cur) return;
    if (rm.matches) { if (tgt !== want.days || plan || intro || prepped) { intro = false; go(false); } return; }
    if (!vis) { finish(); if (intro && near) prep(); return; }
    if (intro) { intro = false; go(true, true); } else if (tgt !== want.days) go(true);
  }

  function count(n, pop) {
    num.textContent = n;
    const w = num.getComputedTextLength() || String(n).length * 8.4;
    pw = Math.round(31 + w); box.setAttribute('x', -pw / 2); box.setAttribute('width', pw);
    cq.firstChild.nextSibling.setAttribute('transform', `translate(${-pw / 2 + 13} 0)`); num.setAttribute('x', -pw / 2 + 24);
    if (pop && !rm.matches) { if (cp) cp.cancel(); cp = cq.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: .35 }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' }); }
  }

  function list(d) {
    const anim = !!cur && !rm.matches;
    for (const key of Object.keys(lis)) if (+key > d) {
      const li = lis[key]; delete lis[key];
      if (anim) li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 200, easing: CALM, fill: 'forwards' }).onfinish = () => li.remove();
      else li.remove();
    }
    for (let i = 1; i <= d; i++) {
      let li = lis[i];
      if (!li) {
        li = lis[i] = document.createElement('li'); li.append(document.createElement('b'), document.createElement('span')); li.insertAdjacentHTML('beforeend', '<i class="tm-stamp" aria-hidden="true">✓</i>');
        li.firstChild.textContent = 'Day ' + i;
        if (lis[i - 1]) lis[i - 1].after(li); else ol.prepend(li);
        if (anim) li.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: CALM });
      }
      li.children[1].textContent = i === d ? finale : stops[i - 1];
      li.classList.toggle('tm-last', i === d);
    }
    if (!add1) {
      add1 = document.createElement('li'); add1.className = 'tm-gh';
      add1.innerHTML = '<button type="button"><b></b><span></span></button>';
      add1.firstChild.onclick = () => want && want.days < 7 && onAdd && onAdd(want.days + 1);
    }
    add1.hidden = d >= 7; ol.append(add1);
    if (d < 7) {
      const bt = add1.firstChild; bt.firstChild.textContent = '+ Day ' + (d + 1); bt.lastChild.textContent = 'Adds ' + stops[d - 1].charAt(0).toLowerCase() + stops[d - 1].slice(1);
    }
  }

  function set(days, kids) {
    days = clamp(Math.round(days) || 2, 2, 7); kids = clamp(Math.round(kids) || 20, 20, 200);
    const pop = !!want && want.kids !== kids && vis;
    want = { days, kids };
    count(kids, pop); list(days);
    const plan_ = [...stops.slice(0, days - 1), finale].map((x, i) => `Day ${i + 1} ${x}`).join('; ');
    svg.setAttribute('aria-label', `Route for ${days} days from your campus: ${plan_}.`);
    if (!cur) {
      const r = svg.getBoundingClientRect(), v = r.height ? (Math.min(innerHeight, r.bottom) - Math.max(0, r.top)) / r.height : 0;
      vis = v >= .3; near = v > 0; go(false); intro = !rm.matches && !seen; if (seen) for (const li of Object.values(lis)) li.classList.add('tm-st');
    }
    sync();
  }

  function rebuild() {
    cancelAnimationFrame(raf); raf = 0; plan = null; cur = nxt = null; build();
    if (want) { count(want.kids); go(false); if (intro && near) prep(); }
  }
  build();
  new ResizeObserver(() => { const w = Math.round(el.clientWidth); if (w && (w !== W || (H > W * .8) !== ph.matches)) rebuild(); }).observe(el);
  ph.addEventListener('change', rebuild);
  rm.addEventListener('change', sync);
  new IntersectionObserver(es => { const e = es[es.length - 1]; vis = e.intersectionRatio >= .3; near = e.isIntersecting; sync(); }, { threshold: [0, .3] }).observe(svg);
  if (document.fonts) document.fonts.ready.then(() => want && count(want.kids));
  return { set };
}
