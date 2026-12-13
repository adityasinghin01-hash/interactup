import Lenis from 'lenis';
import { Ribbon, Strand, COLORS } from './ribbon.js';
import { sound } from './sound.js';
import { Voice } from './character.js';
import { layout } from './layout.js';
import { hero } from './sections/hero.js';
import { colours } from './sections/colours.js';
import { openNow } from './sections/open.js';
import { voiceS } from './sections/voice.js';
import { talks } from './sections/talks.js';
import { people } from './sections/people.js';
import { colleges } from './sections/colleges.js';
import { companies } from './sections/companies.js';
import { end } from './sections/end.js';
import { edges } from './edges.js';

window.__iu = 1;
const $ = q => document.querySelector(q), root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const main = $('#page');

const lenis = reduced ? null : new Lenis({ lerp: .1, wheelMultiplier: .9, anchors: { offset: -60 } });
const rib = new Ribbon($('#ribbon'), { reduced });
const app = window.__app = {
  $, reduced, rib, sound, lenis, Voice, COLORS, strands: {}, frame: [], vw: innerWidth, vh: innerHeight, scroll: scrollY, vel: 0, pointer: { x: innerWidth * .7, y: innerHeight * .4, seen: false },
  small: () => innerWidth <= 900, ready: false,
  // run fn every frame while el is near the screen
  near(el, fn) { const o = { on: false, fn }; new IntersectionObserver(e => { o.on = e[e.length - 1].isIntersecting; }, { rootMargin: '25% 0px' }).observe(el); this.frame.push(o); return o; },
  relayout() { this.dirty = 3; },
  goto(id, now) { const el = $(id + ' h2') || $(id), o = { offset: -(innerWidth <= 900 ? 112 : 136) }; if (now) Object.assign(o, { immediate: true, force: true }); lenis ? lenis.scrollTo(el, o) : el.scrollIntoView(); }
};

// ---------- strands ----------
const S = app.strands;
for (const [n, o] of Object.entries({ a: { collarEnd: true }, b0: { colors: [COLORS[0]], plug: 'end' }, b1: { colors: [COLORS[1]], plug: 'end' }, b2: { colors: [COLORS[2]], plug: 'end' }, b3: { colors: [COLORS[3]], plug: 'end' }, c0: { colors: [COLORS[0]] }, c1: { colors: [COLORS[1]] }, c2: { colors: [COLORS[2]] }, c3: { colors: [COLORS[3]] }, mid: { hidden: true }, d: { collar: true, plug: 'end' } })) S[n] = new Strand(o);
rib.strands = [S.b0, S.b1, S.b2, S.b3, S.c0, S.c1, S.c2, S.c3, S.a, S.mid, S.d];

function measure() {
  const w = root.clientWidth, h = innerHeight, changed = w !== app.vw || !app.H || Math.abs(h - app.vh) > 120;
  app.vw = w; app.vh = h;
  if (changed) { app.H = h; rib.resize(w, Math.max(h, 500)); }
  app.mainH = main.offsetHeight; app.setHero?.(); layout(app);
}
app.measure = measure;

// ---------- the little voice that rides the ribbon ----------
const riderEl = $('#rider'), rider = app.rider = new Voice(riderEl, { color: '#fff', shade: '#EDE7DB', legs: true, wave: true, sw: 16, flip: true });
const R = app.R = { x: 0, y: 0, vx: 0, vy: 0, size: 0, fit: 1, held: false, air: 0, show: 0, spin: 0, spinv: 0, dir: 1, facing: 0 };
rider.mood = -1; rider.open = 0;
{
  let id, lx, ly, mv;
  const rb = rider.k.body; rb.setAttribute('data-grab', ''); riderEl.addEventListener('mousedown', e => e.preventDefault());
  rb.addEventListener('pointerdown', e => { id = e.pointerId; rb.setPointerCapture(id); app.dragging = true; R.held = true; lx = e.clientX; ly = e.clientY; mv = 0; sound.unlock(); sound.pop(1.2); rider.bump(1.2); });
  rb.addEventListener('pointermove', e => { if (!R.held) return; const dx = e.clientX - lx, dy = e.clientY - ly; mv += Math.abs(dx) + Math.abs(dy); R.x += dx; R.y += dy; R.vx = R.vx * .6 + dx * 60 * .4; R.vy = R.vy * .6 + dy * 60 * .4; lx = e.clientX; ly = e.clientY; });
  const up = () => { if (!R.held) return; R.held = false; app.dragging = false; if (mv < 8) { R.vy = -900; R.spinv = 900; speak(); } R.air = 1; };
  rb.addEventListener('pointerup', up); rb.addEventListener('pointercancel', up);
}
const LINES = { faq: 'ask me!', top: 'um… hi', colours: 'which one?', open: 'should I?', voice: 'my turn?', talks: 'wow', people: 'hi everyone!', colleges: 'road trip!', companies: 'I can help!', end: 'HELLO INDIA!' };
const say = document.createElement('div'); say.setAttribute('aria-hidden', 'true'); say.className = 'rsay'; main.append(say); let sayT = 0, where = 'top';
function speak(txt = LINES[where], s = 1.9) { if (reduced) return; say.textContent = txt; sayT = s; rider.open = .8; sound.talk(1.5 - R.size / 220); }
app.speak = speak;

const getPad = () => app._pad ||= getComputedStyle($('#colleges .in')).paddingLeft; addEventListener('resize', () => { app._pad = null; });
function stepRider(dt) {
  // find the tip
  let st = S.a; if (S.a.rev > S.a.n - 3 && S.mid.target > 1) st = S.mid; if (st === S.mid && S.mid.rev > S.mid.n - 3 && S.d.target > 1) st = S.d;
  if (st.n < 2) return;
  const q = st.point(st.rev), b = st.point(Math.min(st.n - 1, st.rev + 1.5)), a = st.point(Math.max(0, st.rev - 1.5));
  let tx = b.x - a.x, ty = b.y - a.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
  const prog = Math.min(1, app.scroll / Math.max(1, app.mainH - app.vh)), base = app.small() ? 72 : 118, big = base * (.72 + prog * .86);
  R.size += (big - R.size) * Math.min(1, dt * 3.2); rider.mood = -1 + Math.min(1, prog * 1.25) * 2;
  const half = st.hidden ? 8 : st.w / 2, flat = Math.abs(tx), steep = 1 - flat; { const lane = Math.max(17, parseFloat(getPad()) / 2 - 9); const mid = st === S.mid; riderEl.style.opacity = mid && $('.doors.sel') ? 0 : 1; R.fit += ((mid && !app.small() ? 84 / R.size : steep > .7 && !R.held ? Math.min(1, lane * 2 / R.size) : 1) - R.fit) * Math.min(1, dt * 7); } const r = R.size * R.fit / 2;
  const u = st.hidden || st.rev < 2 ? 0 : st.u[0][Math.round(st.rev)] || 0;
  const gx = Math.max(r - 3, Math.min(app.vw - r + 3, q.x - tx * r * .1 + q.nx * u)), gy = q.y - (half + r * .93) * flat + (r * 1.02 + st.w * .9) * steep * Math.sign(ty || 1) + q.ny * u;
  const speed = (st.target - st.rev) * 7 * 5.5; // px/s along the ribbon
  if (!R.held) {
    const k = R.air > 0 ? 70 : 260, c = R.air > 0 ? 7 : 26; R.air = Math.max(0, R.air - dt * 1.1);
    R.vx += ((gx - R.x) * k - R.vx * c) * dt; R.vy += ((gy - R.y) * k - R.vy * c) * dt; R.x += R.vx * dt; R.y += R.vy * dt;
    if (Math.hypot(gx - R.x, gy - R.y) > 1500) { R.x = gx; R.y = gy; R.vx = R.vy = 0; }
  }
  const run = Math.max(-26, Math.min(26, speed / 34)) * Math.sign(tx || 1); rider.run = R.air > 0 || R.held ? 12 : Math.abs(run) < .6 ? 0 : run; rider.hang += ((R.held || R.air > 0 ? .8 : steep > .75 ? 1 : 0) - rider.hang) * Math.min(1, dt * 8);
  R.spinv += (-R.spin * 40 - R.spinv * 6) * dt; R.spin += R.spinv * dt;
  rider.tiltTo = Math.max(-24, Math.min(24, R.vx * .022)); rider.cheer += (((R.held || prog > .97 || sayT > 0) ? 1 : 0) - rider.cheer) * Math.min(1, dt * 8);
  sayT -= dt; if (sayT <= 0) rider.open = R.held ? .9 : Math.abs(run) > 9 ? .55 : prog > .6 ? .35 : 0; else rider.open = .35 + Math.abs(Math.sin(rider.t * 16)) * .6;
  const sc = R.size * R.fit / 120; riderEl.style.transform = `translate3d(${R.x.toFixed(1)}px,${R.y.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotate(${R.spin.toFixed(1)}deg)`;
  say.style.transform = `translate3d(${Math.min(app.vw - say.offsetWidth - 12, R.x + r * .7).toFixed(1)}px,${(R.y - r * 1.25).toFixed(1)}px,0) translateY(-100%) scale(${sayT > 0 ? 1 : 0})`;
  const rc = { left: R.x - r, top: R.y - app.scroll - r, width: r * 2, height: r * 2 }; if (Math.abs(run) > 5) { rider.lookX = Math.sign(run) * .9; rider.lookY = .1; } else rider.watch(app.pointer.x, app.pointer.y, rc);
  rider.step(dt);
}

// ---------- sections ----------
const mods = [hero, colours, openNow, voiceS, talks, people, colleges, companies, end, edges].map(f => f(app));
const H = mods[0];

// nav
{
  const snd = $('#snd'), set = () => snd.setAttribute('aria-pressed', sound.on); set(); snd.onclick = () => { sound.unlock(); sound.toggle(); set(); };
  const mn = $('#mn'), sh = $('#sheet'), tog = v => { sh.hidden = !v; mn.setAttribute('aria-expanded', v); }; mn.onclick = () => tog(sh.hidden); sh.onclick = () => tog(false); addEventListener('keydown', e => e.key === 'Escape' && tog(false));
  const links = [...document.querySelectorAll('#nav nav a')], tail = $('.tail'); let cur = null;
  const move = a => { cur = a || null; links.forEach(l => l.toggleAttribute('aria-current', l === a)); tail.style.opacity = a ? 1 : 0; if (a) tail.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - 8}px)`; }; addEventListener('resize', () => move(cur));
  links.forEach(l => { l.addEventListener('pointerenter', () => { if (tail.style.opacity === '0') { tail.style.transition = 'opacity .2s'; } tail.style.opacity = 1; tail.style.transform = `translateX(${l.offsetLeft + l.offsetWidth / 2 - 8}px)`; setTimeout(() => { tail.style.transition = ''; }, 30); }); }); $('#nav nav').addEventListener('pointerleave', () => move(cur));
  // the logo's three dots sit in every button; each touch floods the next colour
  let hc = 0; const HC = ['var(--yellow)', 'var(--pink)', 'var(--indigo)', 'var(--orange)'];
  document.querySelectorAll('.btn').forEach(b => { b.insertAdjacentHTML('afterbegin', '<span class="d3" aria-hidden="true"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i></span>'); b.style.setProperty('--hc', HC[hc++ % 4]); });
  const FL = '.btn,.door .face,.pp,.tk,.sk'; document.addEventListener('pointerover', e => { const b = e.target.closest?.(FL); if (!b || b.contains(e.relatedTarget)) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); b.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px'); if (b.classList.contains('btn')) sound.ready && sound.blip(520, 680, .04, .04); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const id = e.target.id; move(links.find(l => l.hash === '#' + id) || (id === 'talks' && links[2])); if (id !== where && app.ready) { where = id; speak(); } } }), { rootMargin: '-50% 0px -49% 0px' });
  document.querySelectorAll('section,footer').forEach(s => io.observe(s));
  new IntersectionObserver(es => es.forEach(e => root.classList.toggle('dark', e.isIntersecting)), { rootMargin: '-40px 0px -95% 0px' }).observe($('#voice'));
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.hash && a.getAttribute('href')[0] === '#') { if (!lenis) return; e.preventDefault(); { const h = document.querySelector(a.hash + ' h2'); lenis.scrollTo(a.hash === '#top' || !h ? a.hash === '#top' ? 0 : a.hash : h, { offset: a.hash === '#top' ? 0 : -(innerWidth <= 900 ? 112 : 136), duration: 1.6 }); } } else if (a.href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; } });
}
// the hint that follows the pointer
{
  const h = $('#hint'); let cur = '', hx = 0, hy = 0;
  addEventListener('pointermove', e => { app.pointer.x = e.clientX; app.pointer.y = e.clientY; app.pointer.seen = true; app.pointer.mt = performance.now(); if (e.pointerType === 'touch') return; const el = e.target.closest?.('[data-hint]'); app.hintEl = el ? el.dataset.hint : ''; }, { passive: true });
  addEventListener('pointerdown', e => { app.pointer.x = e.clientX; app.pointer.y = e.clientY; app.pointer.dn = performance.now(); }, { passive: true });
  app.frame.push({ on: true, fn: dt => { const w = rib.grab || app.dragging || performance.now() - (app.pointer.mt || 0) > 1600 ? '' : app.hintEl || (rib.over ? 'pull me' : ''); if (w !== cur) { cur = w; if (w) h.textContent = w; h.classList.toggle('on', !!w); } if (w) { const fl = app.pointer.x > app.vw - 130 ? -h.offsetWidth - 14 : 18; hx += (app.pointer.x + fl - hx) * Math.min(1, dt * 20); hy += (app.pointer.y - 44 - hy) * Math.min(1, dt * 20); h.style.transform = `translate3d(${hx.toFixed(1)}px,${hy.toFixed(1)}px,0)`; } else { hx = app.pointer.x; hy = app.pointer.y - 44; } } });
}

document.querySelectorAll('.ask').forEach((b, i, L) => { b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; L.forEach(x => x.setAttribute('aria-expanded', x === b && on)); sound.unlock(); sound.pluck(i % 4, .4); app.speak(on ? ['easy!', 'phew!', 'that’s me', 'online!', 'yes!'][i] : 'next?'); }; });
// ---------- loop ----------
// how far down the page the ribbon may be drawn for this scroll position
const depthOf = Y => { const m = Math.max(1, app.mainH - app.vh), p = Math.min(1, Math.max(0, Y / m)); const k = app.vh * (.8 + .24 * p ** 6) + app.vh * .2 * Math.max(0, 1 - Y / (app.vh * .7)); return (Y + k) * (H.gate ?? 1); };
let prev = 0;
function loop(t) {
  const dt = Math.min(.05, (t - prev) / 1000 || .016); prev = t;
  lenis?.raf(t); const y = Math.max(0, lenis ? lenis.animatedScroll : scrollY), ys = lenis && lenis.isScrolling === 'smooth' ? y : scrollY;
  app.vel += ((ys - app.scroll) / dt - app.vel) * .25; app.scroll = ys;
  if (app.dirty > 0) { app.dirty--; measure(); }
  for (const o of app.frame) if (o.on) o.fn(dt, t);
  rib.step(dt, app.scroll, app.vh, depthOf); if (!document.hidden) rib.draw(app.scroll, app.vh);
  if (app.ready && !reduced) stepRider(dt);
  requestAnimationFrame(loop);
}
new ResizeObserver(() => app.relayout()).observe(main); addEventListener('resize', () => app.relayout());

(async () => {
  lenis?.stop(); if (!location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  measure(); requestAnimationFrame(t => { prev = t; loop(t); });
  await H.load(); measure(); { const q = H.second(); R.x = q.x; R.y = q.y; R.size = q.s; R.vy = -700; }
  root.className = root.className.replace('loading', '').trim(); lenis?.start(); app.ready = true; if (!reduced) { riderEl.style.transition = 'opacity .12s'; riderEl.style.opacity = 1; } else { rider.step(0); riderEl.remove(); }
  if (location.hash) setTimeout(() => app.goto(location.hash), 60);
  setTimeout(() => speak('um… hi'), 900);
})();
