// The map of the page: one road through every stop, and you (the yellow one) riding it.
// routeMap({ stops: [{ id, name, line }], onGo(id) }) -> { el, open(fromButton), close(), isOpen(), setCurrent(id), setSeen(ids) }
// The map also fires 'open' and 'close' events on el, so the page can stop and start its smooth scroll.
import './route.css';

const BUB = 'M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z';
const CALM = 'cubic-bezier(.2,.8,.2,1)', POP = 'cubic-bezier(.3,1.6,.5,1)';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - t) ** 4, sum = a => a.reduce((x, y) => x + y, 0);
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

export function routeMap({ stops, onGo, sfx = {} }) {
  const n = stops.length, root = document.documentElement, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.createElement('div');
  el.className = 'rmap'; el.hidden = true;
  for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'Map of this page'], ['data-lenis-prevent', '']]) el.setAttribute(k, v);
  el.innerHTML = `<div class="rmap-bg"></div><div class="rmap-card">
<div class="rmap-hd"><div><h2 class="rmap-t">Map <span class="rmap-badge" hidden>Explorer</span></h2><p class="rmap-p"></p><div class="rmap-xp" aria-hidden="true"><i></i></div><p class="rmap-help">Drive with the arrow keys or tap a stop. Enter takes you there.</p></div><button class="rmap-x" type="button" aria-label="Close map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></div>
<div class="rmap-body"><div class="rmap-route">
<svg class="rmap-svg" aria-hidden="true"><path class="rmap-sh"/><path class="rmap-road"/><path class="rmap-ahead"/><path class="rmap-peek"/><path class="rmap-done"/></svg>
<span class="rmap-ring" aria-hidden="true"></span>
<ol class="rmap-list">${stops.map(s => `<li><a class="rmap-stop" href="#${esc(s.id)}"><span class="rmap-dot"></span><span class="rmap-lb"><b>${esc(s.name)}</b><span>${esc(s.line)}</span></span><span class="rmap-sr">, seen</span></a></li>`).join('')}</ol>
<span class="rmap-pin" aria-hidden="true"><i><svg viewBox="-143 -127 286 265"><path d="${BUB}"/><g class="rmap-eyes"><ellipse cx="-42" cy="-6" rx="19" ry="26"/><ellipse cx="42" cy="-6" rx="19" ry="26"/></g></svg></i></span>
</div></div></div>`;
  document.body.append(el);

  const q = s => el.querySelector(s), card = q('.rmap-card'), bg = q('.rmap-bg'), hd = q('.rmap-hd'), body = q('.rmap-body'), route = q('.rmap-route'), svg = q('.rmap-svg');
  const paths = [...svg.querySelectorAll('path')], peek = q('.rmap-peek'), done = q('.rmap-done'), prog = q('.rmap-p'), xBtn = q('.rmap-x');
  const links = [...el.querySelectorAll('.rmap-stop')], lbs = links.map(a => a.querySelector('.rmap-lb')), dots = links.map(a => a.querySelector('.rmap-dot'));
  const pin = q('.rmap-pin'), flip = pin.firstChild, bub = flip.firstChild, eyes = q('.rmap-eyes'), ring = q('.rmap-ring');
  let sel = 0, badged = false; const xp = q('.rmap-xp i'), badge = q('.rmap-badge');
  let open = false, opener = null, cur = 0, seen = new Set(), pts = [], lens = [], L = 1, H = 0, s = 0, raf = 0, face = 1, vert = false, token = 0, outro = [];

  // ---------- lay the road: a three-row serpentine on desktop, a winding trail on phones ----------
  function layout() {
    vert = innerWidth <= 900; el.classList.toggle('is-v', vert);
    const W = route.clientWidth, cs = getComputedStyle(body), padV = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const avail = (vert ? body.clientHeight : innerHeight * .86 - hd.offsetHeight) - padV, dd = [];
    let d = '';
    if (!vert) {
      const rc = 40, x0 = 10, x1 = W - 10, r0 = x0 + rc, r1 = x1 - rc, run = r1 - r0;
      // each row is as tall as its tallest label, plus room for the pin of the row below
      const fit = per => {
        const rows = Math.ceil(n / per), sp = run / per; route.style.setProperty('--lw', sp - 14 + 'px');
        const lh = [...Array(rows)].map((_, r) => Math.max(...lbs.slice(r * per, r * per + per).map(l => l.offsetHeight))), need = lh.slice(0, -1).map(h => 90 + h), foot = 34 + lh[rows - 1];
        return { per, rows, sp, need, foot, tall: 62 + sum(need) + foot };
      };
      // fewer, wider columns first; one more column only if that is what fits the height
      let g = fit(clamp(Math.floor(run / 230), 3, Math.max(3, Math.ceil(n / 2))));
      while (g.tall > avail && run / (g.per + 1) >= 170 && g.per < n) { const h = fit(g.per + 1); if (h.tall < g.tall) g = h; else { fit(g.per); break; } }
      const { per, rows, sp, need, foot } = g, top = 62;
      const extra = rows > 1 ? clamp((avail - g.tall) / (rows - 1), 0, 30) : 0, ys = [top];
      need.forEach(p => ys.push(ys.at(-1) + p + extra)); H = ys[rows - 1] + foot;
      pts = stops.map((_, i) => { const r = Math.floor(i / per), c = i % per; return { x: r % 2 ? r1 - (c + .5) * sp : r0 + (c + .5) * sp, y: ys[r], r }; });
      pts.forEach((p, i) => {
        const o = pts[i - 1];
        if (!o) d = `M${x0} ${p.y}L${p.x} ${p.y}`; // the road comes in from the edge of the map
        else {
          if (o.r !== p.r) { const R = o.r % 2 ? x0 : x1, k = o.r % 2 ? 1 : -1, sw = o.r % 2 ? 0 : 1; d += `L${R + k * rc} ${o.y}A${rc} ${rc} 0 0 ${sw} ${R} ${o.y + rc}L${R} ${p.y - rc}A${rc} ${rc} 0 0 ${sw} ${R + k * rc} ${p.y}`; }
          d += `L${p.x} ${p.y}`;
        }
        dd.push(d);
      });
    } else {
      const amp = clamp(W * .11, 34, 60), xa = 50, xb = xa + amp;
      route.style.setProperty('--lx', xb + 32 + 'px');
      const hs = lbs.map(l => Math.max(44, l.offsetHeight + 12)), gaps = hs.slice(1).map((h, i) => Math.max(amp < 56 ? 84 : 72, (h + hs[i]) / 2 + 14)); // 84 keeps the pin clear of the stop above
      const top = 62, foot = hs[n - 1] / 2 + 14, extra = n > 1 ? clamp((avail - top - foot - sum(gaps)) / (n - 1), 0, 26) : 0;
      let y = top;
      pts = stops.map((_, i) => ({ x: i % 2 ? xb : xa, y: i ? (y += gaps[i - 1] + extra) : y, h: hs[i] })); H = y + foot;
      pts.forEach((p, i) => { const o = pts[i - 1], m = o && (o.y + p.y) / 2; d += o ? `C${o.x} ${m} ${p.x} ${m} ${p.x} ${p.y}` : `M${p.x} ${p.y}`; dd.push(d); });
    }
    route.style.height = H + 'px';
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    lens = dd.map(x => (peek.setAttribute('d', x), peek.getTotalLength()));
    paths.forEach(p => p.setAttribute('d', d)); L = Math.max(1, lens[n - 1]);
    done.style.strokeDasharray = `${L} ${L + 40}`;
    el.classList.toggle('is-scroll', H > avail + 1);
    links.forEach((a, i) => { const p = pts[i]; a.style.left = (vert ? 0 : p.x) + 'px'; a.style.top = (vert ? p.y - p.h / 2 : p.y - 22) + 'px'; a.style.setProperty('--dx', p.x + 'px'); });
  }

  // ---------- state on screen ----------
  function paint() {
    const k = stops.filter(x => seen.has(x.id)).length;
    prog.textContent = k >= n ? 'All 11 stops found. You know this place now.' : `★ ${k} of ${n} stops found`; xp.style.width = (k / n * 100).toFixed(1) + '%';
    if (k >= n) { badge.hidden = false; if (!badged && open && !still()) { badged = true; badge.animate([{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'scale(1.25) rotate(6deg)', offset: .6 }, { transform: 'none' }], { duration: 700, easing: POP }); sfx.win?.(); } }
    links.forEach((a, i) => {
      a.classList.toggle('is-seen', seen.has(stops[i].id)); a.classList.toggle('is-cur', i === cur);
      if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }
  const look = (dx, dy) => { const m = Math.hypot(dx, dy) || 1, f = vert ? -1 : face; eyes.style.transform = `translate(${dx / m * 22 * f}px,${dy / m * 16}px)`; };
  // put the pin (and the end of the blue line) at a distance along the road
  function at(len, moving) {
    const p = done.getPointAtLength(len), a = done.getPointAtLength(Math.max(0, len - 3)), b = done.getPointAtLength(Math.min(L, len + 3)), dx = b.x - a.x, dy = b.y - a.y;
    pin.style.transform = ring.style.transform = `translate(${p.x}px,${p.y}px)`;
    done.style.strokeDashoffset = L - len;
    if (!vert && Math.abs(dx) > Math.abs(dy)) face = dx > 0 ? 1 : -1;
    flip.style.transform = `scaleX(${vert ? -1 : face})`;
    if (moving) look(dx, dy);
  }
  function land(bounce) {
    el.classList.add('is-here'); eyes.style.transform = '';
    if (bounce && !still()) bub.animate([{ transform: 'scale(1.18,.82)' }, { transform: 'none' }], { duration: 560, easing: POP });
  }
  // travel, never teleport: the pin rides the road and the blue line follows it
  function ride(to, ms, wait = 0, then) {
    cancelAnimationFrame(raf); el.classList.remove('is-here');
    const from = s, t0 = performance.now() + wait;
    if (still() || !ms || Math.abs(to - from) < 1) { s = to; at(s); land(false); return then?.(); }
    const f = now => { const k = clamp((now - t0) / ms, 0, 1); s = from + (to - from) * ease(k); at(s, k > 0 && k < .92); if (k < 1) raf = requestAnimationFrame(f); else { land(true); then?.(); } };
    raf = requestAnimationFrame(f);
  }
  // hovering a stop previews the way there, and the pin looks at it
  function peekTo(i) {
    if (i == null || i === cur || !open) { peek.classList.remove('on'); if (!raf || el.classList.contains('is-here')) eyes.style.transform = ''; return; }
    const a = Math.min(lens[i], lens[cur]), b = Math.max(lens[i], lens[cur]);
    peek.style.strokeDasharray = `${b - a} ${L * 2 + 40}`; peek.style.strokeDashoffset = -a; peek.classList.add('on');
    if (el.classList.contains('is-here')) look(pts[i].x - pts[cur].x, pts[i].y - pts[cur].y);
  }
  const center = () => { body.scrollTop = Math.max(0, route.offsetTop + pts[cur].y - body.clientHeight * .45); };
  function settle() { cancelAnimationFrame(raf); raf = 0; layout(); s = lens[cur]; at(s); land(false); center(); }

  // ---------- open and close ----------
  function openMap(btn) {
    if (open) return;
    open = true; opener = btn || document.activeElement; const tk = ++token;
    outro.forEach(a => a.cancel()); outro = [];
    el.hidden = false; el.classList.remove('is-out', 'is-here'); root.classList.add('rmap-open');
    sel = cur; paint(); layout(); peekTo();
    const calm = still();
    s = calm ? lens[cur] : 0; at(s);
    links[cur]?.focus({ preventScroll: true });
    center();
    if (calm) land(false);
    else {
      const r = btn?.getBoundingClientRect?.(), c = card.getBoundingClientRect();
      card.style.transformOrigin = r ? `${r.left + r.width / 2 - c.left}px ${r.top + r.height / 2 - c.top}px` : '50% 50%';
      card.animate([{ transform: 'scale(.4)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: CALM });
      bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
      dots.forEach((d, i) => d.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 520, delay: 140 + i * 40, easing: POP, fill: 'backwards' }));
      lbs.forEach((l, i) => l.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 170 + i * 40, easing: CALM, fill: 'backwards' }));
      bub.animate([{ transform: 'translateY(-18px) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: 120, easing: POP, fill: 'backwards' });
      ride(lens[cur], 900, 260);
    }
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (open && tk === token) settle(); });
    el.dispatchEvent(new CustomEvent('open'));
  }
  function close() {
    if (!open) return;
    open = false; const tk = ++token;
    cancelAnimationFrame(raf); raf = 0; peekTo();
    root.classList.remove('rmap-open'); el.classList.add('is-out');
    const end = () => { if (tk === token) { el.hidden = true; el.classList.remove('is-out'); outro.forEach(a => a.cancel()); outro = []; } };
    if (still()) end();
    else {
      outro = [card.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards' }), bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' })];
      outro[1].finished.then(end, () => {});
    }
    opener?.focus?.({ preventScroll: true });
    el.dispatchEvent(new CustomEvent('close'));
  }

  // ---------- input ----------
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', () => peekTo(i)); a.addEventListener('pointerleave', () => peekTo());
    a.addEventListener('focus', () => peekTo(i)); a.addEventListener('blur', () => peekTo());
    a.addEventListener('click', e => { e.preventDefault(); const go = () => { close(); onGo?.(stops[i].id); }; if (still() || i === sel && el.classList.contains('is-here')) return go(); sel = i; ride(lens[i], clamp(Math.abs(lens[i] - s) * .5, 320, 760), 0, () => setTimeout(go, 160)); sfx.step?.(); });
  });
  bg.addEventListener('click', close); xBtn.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (/^Arrow/.test(e.key)) { e.preventDefault(); const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1, j = clamp(sel + d, 0, n - 1); if (j === sel) { bub.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${d * 6}px)` }, { transform: 'none' }], { duration: 220 }); return; } sel = j; links[j].focus({ preventScroll: true }); peekTo(j); ride(lens[j], 420); sfx.step?.(); }
    else if (e.key === 'Tab') {
      const f = [xBtn, ...links], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i + 1) % f.length].focus();
    }
  });
  let rz = 0;
  addEventListener('resize', () => { if (!open) return; cancelAnimationFrame(rz); rz = requestAnimationFrame(settle); });

  return {
    el, open: openMap, close, isOpen: () => open,
    setCurrent(id) {
      const i = stops.findIndex(x => x.id === id); if (i < 0 || i === cur) return;
      cur = i; paint();
      if (open) { peekTo(); ride(lens[i], clamp(Math.abs(lens[i] - s) * .8, 450, 1200)); }
    },
    setSeen(ids) { seen = new Set(ids); paint(); }
  };
}
