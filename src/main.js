import Lenis from 'lenis';
import { mob, rows, ring, pyramid, shape } from './forms.js';
import { sound } from './sound.js'; import { listen, meter } from './listen.js';
import { parts } from './parts.js'; import { reveal } from './reveal.js'; import { tab, me as ME, saveTab, saveMe as keep, done } from './state.js'; import { loader } from './loader.js'; import './trip.css'; import { HERO, GO, WHO } from './data/partner.js';

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, page = $('#page'), wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth <= 760, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), touch = matchMedia('(pointer:coarse)').matches;
root.classList.add('js');
// who is reading: /colleges and /brands (or ?for=college) open straight on that side, so InteractUp can send a partner the right link
const asked = { college: 'college', colleges: 'college', brand: 'brand', brands: 'brand', student: 'student' }[location.pathname.replace(/\//g, '') || new URLSearchParams(location.search).get('for')] || '', aud = { v: asked || tab.aud || ME.aud || 'student', on: [] }; tab.aud = ME.aud = aud.v;
const plain = e => { root.className = 'nojs hgo'; $('#load')?.remove(); $('.ht').classList.add('go', 'done'); $$('.ent').forEach(n => n.classList.add('ent-on')); lenis?.destroy(); throw e; }; // something didn't arrive: show the words, the links and the pictures without the show
// who is this: first time here, or back again (kept in this browser only)
const again = !!tab.on, fresh = /[?&]fresh\b/.test(location.search), back = !fresh && ME.n > 0 && !again; ME.n += 1; ME.t = Date.now(); keep(); tab.on = 1; saveTab();
// a refresh, or coming back with the back button, returns you to where you were; a link to a section goes to that section
const came = performance.getEntriesByType('navigation')[0]?.type || 'navigate', part = h => (/^#[\w-]+$/.test(h) && document.getElementById(h.slice(1)) ? h : ''), hash0 = again && came !== 'navigate' ? '' : part(location.hash), met = again && !!(tab.done.in || tab.done.hero);
if (tab.done.hero || reduced) root.style.setProperty('--pin', '0px'); // the hero has already had its moment: nothing holds the page still any more
const lenis = reduced || touch ? null : new Lenis({ lerp: .19, wheelMultiplier: .9 }); // fingers scroll natively
window.__on = 1; const LD = loader({ first: !met && !hash0, reduced }), code = import('./crowd.js'); LD.job('code', 30, [code]); LD.job('type', 5, [document.fonts.load('700 60px FG')]);
await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const { Crowd } = await code.catch(plain);
const crowd = new Crowd($('#crowd'), { still: reduced, cap: small() ? 230 : 330, low: small(), accent: small() ? '#FFD23A' : '#FFC41F' });
if (crowd.dead) root.classList.add('nogl');
const app = { aud, $, $$, sound, crowd, small, lenis, reduced, listen, meter, ME, keep, back, scroll: 0, vel: 0, amp: 0, active: null, arenas: {}, ready: false, room: 0, forms: { mob, rows, ring, pyramid, shape } };
if (import.meta.env.DEV || import.meta.env.MODE === 'check') window.__app = app;

// ---------- geometry ----------
const box = el => { const r = el.getBoundingClientRect(), p = page.getBoundingClientRect(); return { x: r.left, y: r.top - p.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top - p.top + r.height / 2 }; }; app.box = box;
let W = 0, VH = 0, dirty = 2;
function measure() {
  const w = root.clientWidth, h = innerHeight; if (w !== W || Math.abs(h - VH) > 110) { W = w; VH = h; crowd.size(w, Math.max(h, 500)); for (const a of Object.values(app.arenas)) a.k = ''; } app.w = W; app.vh = VH;
  app.pinLen = Math.max(0, $('#top').offsetHeight - $('#top .pin').offsetHeight); app.pinA = crowd.pinA0 = clamp(app.scroll, 0, app.pinLen); crowd.pinOff = 0;
  crowd.obs = $$('[data-ob]').map(e => { const b = box(e); return { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, pin: !!e.closest('.pin') }; }).filter(b => b.x1 > b.x0);
  fitBack(); app.placed(); app.fitEnd(); for (const a of Object.values(app.arenas)) { const R = a.R = box(a.el), k = [R.x, R.y, R.w, R.h].map(Math.round).join(); if (app.ready && (a.in || tab.done[a.id]) && a.k !== k) seat(a, a.id !== 'hero' || a.in); a.k = k; }
  paintSky(); measureHero(); placeLetters(); pillTo(); RV.measure();
}
app.relayout = () => { dirty = 2; };
// headings always land at the same height, clear of the header
app.goto = (h, now) => { const el = part(h) && $(h); if (!el) return; const hd = el.querySelector('h2') || el, rise = parseFloat(getComputedStyle(hd).translate.split(' ')[1]) || 0, t = h === '#top' ? 0 : Math.max(0, box(hd).y - rise - (small() ? 36 : 132)); /* a heading that is still sliding in counts as if it had arrived */ lenis ? lenis.scrollTo(t, now ? { immediate: true, force: true } : { duration: 1.05 }) : scrollTo({ top: t, behavior: now || reduced ? 'instant' : 'smooth' }); };
// Once the hero has played, it no longer needs to hold the page still. The extra space goes when you are back at the very top: everything that moves is below the screen, so nothing is seen to move.
function unpin() {
  if (!tab.done.hero || !app.pinLen || app.scroll > 1 || P.down) return; const d = app.pinLen; root.style.setProperty('--pin', '0px'); crowd.move(-d, 'hero'); lenis?.resize();
  for (const a of Object.values(app.arenas)) { if (a.id !== 'hero') { a.park.y -= d; if (a.home) a.home.y -= d; a.move?.(-d); } const R = box(a.el); a.k = [R.x, R.y, R.w, R.h].map(Math.round).join(); } measure();
}

// ---------- one sky: the whole screen is one colour, and it changes as you scroll ----------
const LIGHT = '#EFF1FA', BLUE = '#2A5CFF', INK = '#101223', LILAC = '#A9A6FF', ORANGE = '#FF9255', PINK = '#F58CBD'; let TB = [];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), C3 = { [LIGHT]: hex(LIGHT), [BLUE]: hex(BLUE), [INK]: hex(INK), [LILAC]: hex(LILAC), [ORANGE]: hex(ORANGE), [PINK]: hex(PINK) };
const DUSK = [[0, hex(LIGHT)], [.36, hex('#B7C4FF')], [.7, hex('#2236B0')], [1, hex(INK)]];
// two strong colours mixed halfway turn to mud, so these pairs travel through a bright one
const MID = { [LILAC + ORANGE]: hex('#FF9CC4'), [ORANGE + LIGHT]: hex('#FFD0B0'), [BLUE + PINK]: hex('#A06CF5'), [PINK + LIGHT]: hex('#FFCDE2') };
function paintSky() { // where each change happens, as a scroll position: [centre, width, from, to]
  const b = q => box($(q)), ta = b('#talks'), mi = b('#minute'), fi = b('#find'), en = b('#end');
  TB = [[ta.y - VH * .34, VH * .36, BLUE, LIGHT], [mi.y - VH * .3, VH * .34, LIGHT, INK], [fi.y - VH * .4, VH * .36, INK, LIGHT], ...[['#open', LIGHT, LILAC], ['#how', LILAC, ORANGE], ['#people', ORANGE, LIGHT], ['#colleges', LIGHT, BLUE], ['#companies', BLUE, PINK], ['#faq', PINK, LIGHT]].map(([q, a, z]) => [b(q).y - VH * .3, VH * .34, a, z]), [en.y - VH * .3, VH * .32, LIGHT, BLUE]]; // every stop has its own colour: competitions lilac, the journey orange, colleges blue, brands pink like the bag on their shop
}
const TH = app.theme = { c: BLUE, rgb: '', ink: 0, dark: true, f: 0, A: BLUE, B: BLUE, m: C3[BLUE] };
function themeAt(s) {
  let A = BLUE, B = BLUE, f = 0; for (const [c, w, a, z] of TB) { if (s < c - w / 2) break; A = a; B = z; f = clamp((s - (c - w / 2)) / w, 0, 1); f = f * f * (3 - 2 * f); }
  const rm = app.room * app.room * (3 - 2 * app.room); if (B === INK) f *= rm; else if (A === INK) f = 1 - (1 - f) * rm; // until the cord is pulled, the room is as light as the rest
  const x = C3[A], y = C3[B]; const M = MID[A + B], mix = (p, q, u) => p.map((v, i) => Math.round(v + (q[i] - v) * u)); let m = M ? (f < .5 ? mix(x, M, f * 2) : mix(M, y, f * 2 - 1)) : mix(x, y, f);
  if (A === INK || B === INK) { const g = B === INK ? f : 1 - f; let k = 0; while (k < DUSK.length - 2 && g > DUSK[k + 1][0]) k++; const [g0, c0] = DUSK[k], [g1, c1] = DUSK[k + 1], u = clamp((g - g0) / (g1 - g0), 0, 1); m = c0.map((v, i) => Math.round(v + (c1[i] - v) * u)); } // light to dark goes through the brand blue, like dusk, never through grey
  TH.rgb = `rgb(${m.join(' ')})`; TH.m = m; TH.c = f < .5 ? A : B; TH.ink = (A === INK ? 1 - f : 0) + (B === INK ? f : 0); TH.dark = TH.c !== LIGHT; return TH;
}
const sky = $('#sky'), nav = $('#nav'); let skyK = '', fgK = '';
function stepSky(y) {
  themeAt(y); if (TH.rgb === skyK) return; skyK = TH.rgb; sky.style.backgroundColor = skyK; nav.style.setProperty('--hb', skyK);
  const L = TH.m.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), Y = .2126 * L[0] + .7152 * L[1] + .0722 * L[2], fg = 1.05 / (Y + .05) >= (Y + .05) / .0567 ? '#fff' : INK; if (fg !== fgK) { fgK = fg; page.style.setProperty('--fg', fg); root.classList.toggle('onlight', fg === INK); }
}
/* how loud the room murmurs in each scene: full around the crowd, quiet while you talk */
const AMB = { hero: 1, talks: .5, min: .2, open: .85, end: 1 };
/* the hero words leave before the next heading arrives, at any screen height */
const HC = { el: $('#top .in'), ty: 0, o: -1 };
function measureHero() { HC.ty = box($('#partner h2')).y; }
function stepHero(y) { const o = reduced || !app.pinLen ? 1 : Math.round(clamp((HC.ty - y - VH * .34) / (VH * .2), 0, 1) * 100) / 100; if (o !== HC.o) { HC.o = o; HC.el.style.opacity = o; HC.el.style.visibility = o < .02 ? 'hidden' : ''; } }

// ---------- scenes: each has its own people, and they never leave ----------
app.arena = (id, el, o) => { app.arenas[id] = { id, el, k: '', in: false, park: { on: false, x: 0, y: 0 }, ...o }; };
function seat(a, now) { const f = a.make(a.R), first = !a.in; crowd.form(a.id, f.pts, { r: f.r, look: f.look, stagger: first ? a.stagger ?? .6 : .25, reach: a.reach || 420, now: now || reduced }); a.in = true; a.home = f.home; a.youR = f.youR || f.r * 1.35; if (now) a.snap = true; }
app.refresh = id => { const a = app.arenas[id]; if (a?.in) { a.R = box(a.el); seat(a, false); } };
function pick() {
  let b = null, q = .22; for (const a of Object.values(app.arenas)) { const R = a.R; if (!R) continue; const v = Math.min(R.y + R.h, app.scroll + VH) - Math.max(R.y, app.scroll), k = v / Math.min(R.h, VH) + (a === app.active ? .12 : 0); if (k > q) { q = k; b = a; } }
  if (b === app.active) return; app.active = b; if (b && !b.in) { seat(b, !!tab.done[b.id]); b.first?.(); if (b.id !== 'hero' && b.id !== 'min') done(b.id); }
}

// ---------- you: the yellow one. There is one in every scene; the scene you are in listens to your pointer. ----------
const P = app.pointer = { x: 0, y: 0, seen: false, over: false, down: false }, meNow = () => (app.active && crowd.cast(app.active.id).you) || crowd.cast('hero').you;
addEventListener('pointermove', e => { const t = performance.now(); if (e.clientX !== P.x || e.clientY !== P.y) P.m = t; /* a page scrolling under a resting mouse is not the mouse moving */ P.x = e.clientX; P.y = e.clientY; P.seen = e.pointerType !== 'touch' || P.seen; P.touch = e.pointerType === 'touch'; P.over = !!e.target.closest?.('[data-ob],header,.rmap,.posters,.rooms,.scene,.walk,.land,.street'); P.t = t; }, { passive: true }); app.pointed = e => e.pointerType !== 'touch' && performance.now() - (P.m || 0) < 90;
addEventListener('touchstart', () => { P.down = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { P.down = false; }, { passive: true });
addEventListener('pointerdown', e => {
  sound.unlock(); const id = app.active?.id; if (!id || e.target.closest('a,button,input,label,header,.posters,.rmap,.rooms,.scene,.walk,.land,.street')) return; const x = e.clientX, y = e.clientY + app.scroll; P.x = x; P.y = e.clientY; if (e.pointerType === 'touch') { P.seen = P.touch = true; P.over = !!e.target.closest('[data-ob]'); P.t = performance.now(); }
  const M = crowd.cast(id).m, you = crowd.cast(id).you, h = crowd.hit(id, x, y); if (h) { h.hop = { t: 0, v: 520 }; h.vq = -8; h.mo = 1; sound.talk(.8 + Math.random() * .7); for (const o of M) if (o !== h && hyp(o.x - h.x, o.y - h.y) < 150) o.hop = { t: .08 + Math.random() * .1, v: 180 }; }
  else if (you.s > .5) { you.hop = { t: 0, v: 430 }; sound.talk(1.2); crowd.cheer(id, you.x, you.y, .42); }
});
function stepYou(dt, now) {
  const sc = app.scroll; for (const a of Object.values(app.arenas)) {
    if (!a.in || app.hold && a.id === 'hero') continue; const C = crowd.cast(a.id), you = C.you; if (you.on && !crowd.near(C, sc - 400, sc + VH + 400) && !a.snap) continue;
    const H = a.homeFn?.() || a.home || { x: a.R.cx, y: a.R.cy }, act = a === app.active, pk = a.park; you.th = H.h || 0; let tx = H.x, ty = H.y; you.ro = a.youR; const Kz = a.keepFn?.();
    if (act && P.seen && !a.pin && !H.force && !(P.touch && now - P.t > 2600)) { const X = P.x - C.ox, Y = P.y + sc + you.ro * .9; if (!P.over && !crowd.blocked(X, Y, you.ro) && !(Kz && X < Kz.x && Y < Kz.y) && Y > a.R.y - 60 && Y < a.R.y + a.R.h + 60) { pk.x = X; pk.y = Math.max(Y, (a.id === 'hero' ? 124 : 0) + you.ro * 2.3 + (a.id === 'hero' ? app.pinA : 0)); pk.on = true; } } // pointing at the words does not call it over
    if (act && pk.on && !a.pin && !H.force) { tx = pk.x; ty = pk.y; } if (!C.ox) tx = clamp(tx, you.ro * 1.5, W - you.ro * 1.5);
    if (Kz && tx < Kz.x && ty < Kz.y) { if (Kz.x - tx < (Kz.y - ty) * 1.4) tx = Kz.x; else ty = Kz.y; } // the headline is yours to read: it never stands above it or to its left
    if (a.snap) { a.snap = false; Object.assign(you, { on: true, x: tx, y: ty, h: you.th, r: you.ro, s: 1, ts: 1, vx: 0, vy: 0, vh: 0, vs: 0 }); }
    else if (!you.on) { you.on = true; you.x = tx; you.y = ty; you.r = you.ro || 40; you.h = 260; you.vh = 0; }
    you.ts = 1; const f = Math.min(1, dt * 12), dx = tx - you.x, dy = ty - you.y, d = hyp(dx, dy), v = Math.min(2200, d * 8);
    you.fly = d > 170 && !reduced; if (you.fly) you.th = Math.max(you.th, Math.min(150, d * .3)); // a long way to go: it jumps over whatever is in between and lands where it belongs
    you.vx += ((d > 1 ? dx / d * v : 0) - you.vx) * f; you.vy += ((d > 1 ? dy / d * v : 0) - you.vy) * f; you.say = act ? app.amp : 0;
  }
}

// ---------- how they react to a voice ----------
let talked = 0, calm = 0; const hear = (a, dt) => {
  app.amp += (a - app.amp) * Math.min(1, dt * (a > app.amp ? 24 : 12)); if (app.amp < .004) app.amp = 0; if (a > .16) { talked += dt; calm = 0; } else calm += dt; const id = app.active?.id;
  if (a > .2 && id) for (const o of crowd.cast(id).m) if (o.i && o.s > .5 && !o.hop && o.h <= o.th + 1 && Math.random() < a * dt * 2.6) o.hop = { t: 0, v: 120 + a * 300 * Math.random() };
  if (talked > 1.1 && id === 'hero' && !root.classList.contains('heard')) { const y = meNow(); root.classList.add('heard'); crowd.cheer('hero', y.x, y.y, 1.1); sound.play('clap', .55, 1.05); sound.pluck(1, .7); setTimeout(() => sound.pluck(3, .7), 120); } if (calm > 5) { talked = 0; root.classList.remove('heard'); }
};

// ---------- the headline: letters with depth that turn toward you and bounce when you talk ----------
const ha = $('h1 .a'), ht = $('.ht'); let LT = [];
// the words on the first screen belong to whoever is reading: a student, a college or a brand
const HB = ME.name ? `Look who’s back, ${ME.name}.` : 'Look who’s back.', headOf = v => (v === 'student' && back ? HB : HERO[v].h); let headN = 0;
function setHead(v) {
  const txt = headOf(v), old = back && v === 'student', words = txt.split(' '), yel = i => i === words.length - 1 && (!old || ME.name); let k = 0; ha.replaceChildren();
  const sr = document.createElement('span'), vis = document.createElement('span'); sr.className = 'sr'; sr.textContent = txt; vis.setAttribute('aria-hidden', 'true');
  const tail = document.createElement('span'); tail.className = 'nb'; /* the last two words always share a line */
  words.forEach((w, i) => { const wd = document.createElement('span'); wd.className = 'wd'; for (const ch of w) { const l = document.createElement('span'); l.className = 'l' + (yel(i) ? ' yu' : ''); l.style.setProperty('--k', k++); l.textContent = ch; wd.append(l); } if (i < words.length - 2 || old) vis.append(wd, ' '); else { tail.append(wd, i < words.length - 1 ? ' ' : ''); if (!tail.isConnected) vis.append(tail); } });
  ha.append(sr, vis); LT = [...ha.querySelectorAll('.l')].map((e, i) => ({ e, i, x: 0, y: 0, rx: 0, ry: 0, b: 0, t: '' })); if (!reduced) ht.classList.add('wr');
}
setHead(aud.v);
// a returning visitor's greeting is longer: shrink it until it sits in three lines, like the first-visit headline
let fitK = '';
function fitBack() { if (!back || aud.v !== 'student') return; const k = W + document.fonts.status; if (k === fitK) return; fitK = k; const h = ha.parentElement; h.style.fontSize = ''; let f = parseFloat(getComputedStyle(h).fontSize); const lines = () => new Set([...ha.querySelectorAll('.wd')].map(w => Math.round(w.getBoundingClientRect().top))).size; for (let i = 0; i < 14 && lines() > 3 && f > 36; i++) { f *= .94; h.style.fontSize = f.toFixed(1) + 'px'; } }
function placeLetters() { for (const L of LT) { const r = L.e.getBoundingClientRect(); L.x = r.left + r.width / 2; L.y = r.top + r.height / 2 + app.scroll; } }
function stepLetters(dt, t) {
  if (reduced || touch && !app.amp || !LT.length || app.scroll > VH || root.classList.contains('heard') || !ht.classList.contains('done')) return; const sc = app.scroll, act = P.seen && !P.touch && t - (P.m || 0) < 2500;
  const g = Math.min(1, dt * (act ? 9 : 3)); // the pointer is still: they turn back and rest
  for (const L of LT) { const dx = P.x - L.x, dy = P.y + sc - L.y, nr = act ? Math.max(0, 1 - hyp(dx, dy) / 90) : 0; L.ry += ((act ? clamp(dx / 560, -1, 1) * 18 : 0) - L.ry) * g; L.rx += ((act ? clamp(-dy / 480, -1, 1) * 13 : 0) - L.rx) * g; L.b += (app.amp * 15 * Math.abs(Math.sin(t * .011 + L.i * .65)) - L.b) * Math.min(1, dt * 14);
    const m = Math.abs(L.rx) + Math.abs(L.ry) + L.b < .15 && !nr ? '' : `translateY(${(-L.b).toFixed(1)}px) rotateX(${L.rx.toFixed(1)}deg) rotateY(${L.ry.toFixed(1)}deg) scale(${(1 + nr * .08).toFixed(3)},${(1 - nr * .07).toFixed(3)})`; if (m !== L.t) { L.t = m; L.e.style.transform = m; } }
}

const RV = reveal(app); // things arrive once as you scroll, then stay

// back again: the quickest way to what you came for
if (back) {
  const STOPS0 = [['partner', 'Partner'], ['talks', 'Speakers'], ['minute', 'Practise'], ['find', 'Groups'], ['open', 'Compete'], ['how', 'How it goes'], ['people', 'People'], ['colleges', 'Colleges'], ['companies', 'Brands'], ['faq', 'Questions']], last = STOPS0.find(s => s[0] === ME.last), two = $('#h2b');
  $('#mic').outerHTML = `<a class="btn y" id="cont" href="#${last ? last[0] : 'find'}"><span class="tx">Continue</span></a>`; const alt = last && last[0] === 'open' ? ['minute', 'Practise'] : ['open', 'Compete']; two.href = '#' + alt[0]; two.querySelector('.tx').textContent = alt[1];
  $('#micnote').textContent = last ? `Last time you got as far as ${last[1]}.` : 'Only this browser remembers you.';
}

// ---------- student, college or brand: one tap, and the whole page speaks to you ----------
const S_ = { lead: $('.lead').textContent, note: $('#micnote').textContent, el: [$('#mic') || $('#cont'), $('#h2b')] };
function dress(play) {
  const v = aud.v, H = HERO[v], st = v === 'student'; $('.lead').textContent = st ? S_.lead : H.p; $('#micnote').textContent = st ? S_.note : H.n; S_.el.forEach(e => { if (e) e.hidden = !st; });
  [['#pa', H.a], ['#pb', H.b]].forEach(([q, d]) => { const e = $(q); e.hidden = st; if (d) { e.querySelector('.tx').textContent = d[0]; e.href = d[1]; } });
  const j = $('#join'); j.textContent = GO[v][0]; j.href = GO[v][1]; $$('[data-aud]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aud === v)); root.dataset.for = v;
  if (play) { const n = ++headN; ha.parentElement.style.fontSize = ''; fitK = ''; ht.classList.remove('go', 'done'); setHead(v); void ht.offsetWidth; ht.classList.add('go'); setTimeout(() => n === headN && ht.classList.add('done'), 1500); }
}
app.setAud = (v, from) => {
  if (!WHO.includes(v) || v === aud.v) return; const sec = from && from !== 'who' ? $('#' + from) : null, top0 = sec?.getBoundingClientRect().top; aud.v = tab.aud = ME.aud = v; saveTab(); keep(); app.hush?.(); dress(true); aud.on.forEach(f => f(v, from)); const A = app.arenas.hero; if (A?.park) A.park.on = false; root.classList.remove('heard'); app.relayout();
  if (sec) { const d = sec.getBoundingClientRect().top - top0; if (Math.abs(d) > .5) { const y = scrollY + d; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' }); } } // the words above got longer or shorter: what you are looking at stays where it is
  sound.ready && sound.pluck(WHO.indexOf(v), .7); setTimeout(() => { app.refresh('hero'); if (from === 'who') setTimeout(() => { const y = crowd.cast('hero')?.you; if (y) crowd.cheer('hero', y.x, y.y, .5); }, 900); }, 70);
};
document.addEventListener('click', e => { const b = e.target.closest('button[data-aud]'); if (b) { sound.unlock(); const s = b.closest('section')?.id; app.setAud(b.dataset.aud, s === 'top' ? 'who' : s); } });
dress(false);

// ---------- eyes on buttons ----------
$$('#mic, #cont, #say .btn').forEach(b => b.insertAdjacentHTML('afterbegin', '<span class="eyes" aria-hidden="true"><i><b></b></i><i><b></b></i></span>')); const eyes = $$('.eyes').map(e => ({ e, on: false, b: [...e.querySelectorAll('b')] })); const eio = new IntersectionObserver(es => es.forEach(x => { eyes.find(o => o.e === x.target).on = x.isIntersecting; })); eyes.forEach(o => eio.observe(o.e));
let ex = -1, ey = -1; const stepEyes = () => { const y = meNow(), X = P.seen ? P.x : y.x, Y = P.seen ? P.y : y.y - app.scroll; if (Math.abs(X - ex) + Math.abs(Y - ey) < 2) return; ex = X; ey = Y; const R = eyes.filter(o => o.on).map(o => [o, o.e.getBoundingClientRect()]); for (const [o, r] of R) { const dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2, l = hyp(dx, dy) || 1, q = Math.min(1, l / 60), t = `translate(${(dx / l * 3.4 * q).toFixed(1)}px,${(dy / l * 4.6 * q).toFixed(1)}px)`; o.b.forEach(b => { b.style.transform = t; }); } };

// a soft tick under the pointer on anything you can press (mouse and trackpad only)
{ let hv = null; document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest?.('.btn, .rooms button, .chips button, .seg button, .aud button, .ask, #days button, #nav nav a, .fc, .sign .go, .ic'); if (b === hv) return; hv = b; if (b && sound.ready) sound.hover(); }, { passive: true }); }

// ---------- the route: where you are, where you've been, and a map of all of it ----------
const STOPS = [['top', 'Start', 'Student, college or brand'], ['partner', 'Partner', 'What colleges and brands get'], ['talks', 'Speakers', 'Who has spoken here'], ['minute', 'Practise', 'Talk for one minute'], ['find', 'Groups', 'Four rooms, 13 groups'], ['open', 'Compete', 'Competitions open today'], ['how', 'How it goes', 'Four steps to your first win'], ['people', 'People', 'The team running it'], ['colleges', 'Colleges', 'Plan a campus trip to Delhi'], ['companies', 'Brands', 'Put students on the job'], ['faq', 'Questions', 'Quick answers'], ['end', 'Say hello', 'The crowd spells your name']];
const NL = $$('#nav nav a'), pill = $('#nav .pill'), seen = new Set(ME.seen), mapb = $('#mapb'); let cur = null, rmap = null, wh = 0;
function pillTo() { const l = NL.find(a => a.hasAttribute('aria-current')); if (!l) { pill.classList.remove('on'); return; } pill.style.width = l.offsetWidth + 'px'; pill.style.transform = `translateX(${l.offsetLeft}px)`; pill.classList.add('on'); }
function arrive(id) {
  if (id === cur) return; if (cur && app.ready && performance.now() - wh > 1400) { wh = performance.now(); sound.play('whoosh', .32, .9 + Math.random() * .2); } cur = id; NL.forEach(l => { if (l.hash === '#' + id) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); }); pillTo(); seen.add(id); ME.seen = [...seen]; if (id !== 'top' && id !== 'end') ME.last = id; keep();
  rmap?.setCurrent(id); rmap?.setSeen([...seen]);
}
{
  const snd = $('#snd'), set = () => snd.setAttribute('aria-pressed', sound.on); set(); snd.onclick = () => { sound.unlock(); sound.toggle(); set(); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) arrive(e.target.id); }), { rootMargin: '-45% 0px -54% 0px' }); STOPS.forEach(s => io.observe($('#' + s[0])));
  new IntersectionObserver(es => root.classList.toggle('low', es.at(-1).isIntersecting), { rootMargin: '0px 0px -90px 0px' }).observe($('.foot'));
  mapb.onclick = async () => { if (!rmap) { try { const { routeMap } = await import('./route.js'); rmap = routeMap({ stops: STOPS.map(([id, name, line]) => ({ id, name, line })), sfx: { step: () => sound.ready && sound.tick(), win: () => { if (!sound.ready) return; sound.pluck(0, .8); setTimeout(() => sound.pluck(2, .8), 120); setTimeout(() => sound.pluck(4, .8), 240); } }, onGo: id => { lenis?.start(); setTimeout(() => app.goto('#' + id), 40); } }); rmap.setCurrent(cur || 'top'); rmap.setSeen([...seen]); rmap.el.addEventListener('open', () => lenis?.stop()); rmap.el.addEventListener('close', () => lenis?.start()); } catch { return app.goto('#find'); } } rmap.open(mapb); };
  document.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.getAttribute('href')?.[0] === '#') { if (a.closest('.rmap')) return; e.preventDefault(); const to = $(a.hash === '#main' ? '#main' : a.hash === '#top' ? 'h1' : a.hash + ' h2'); if (to) { to.tabIndex = -1; to.focus({ preventScroll: true }); } app.goto(a.hash === '#main' ? '#top' : a.hash); } else if (a.protocol === 'https:' && a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } });
}

// ---------- the loop ----------
const tick = parts(app); let prev = 0, still = 0, half = false, cacc = 0, ema = 16, slow = 0;
function pace(ms) { if (ms > 250 || document.hidden) return; ema = ema * .97 + ms * .03; slow = ema > 24 ? slow + ms : Math.max(0, slow - ms); if (slow > 2500 && still > .2 && crowd.q > .8) { crowd.scale(Math.max(.8, Math.min(crowd.q, devicePixelRatio) - .25)); slow = 0; ema = 16; } } // a device that keeps struggling gets a lighter picture, and only while the page is at rest
function loop(t) {
  requestAnimationFrame(loop); if (app.ready) pace(t - prev); const dt = Math.min(.034, (t - prev) / 1000 || .016); prev = t; lenis?.raf(t); const y = Math.max(0, lenis && lenis.isScrolling === 'smooth' ? lenis.animatedScroll : scrollY); app.vel += ((y - app.scroll) / dt - app.vel) * .3; app.scroll = y;
  if (dirty > 0 && !--dirty) measure(); if (app.ready) { pick(); unpin(); still = Math.abs(app.vel) < 2 ? still + dt : 0; } app.pinA = clamp(app.scroll, 0, app.pinLen || 0); crowd.pinOff = app.pinA - (crowd.pinA0 || 0);
  const a = tick(dt, t) || 0; hear(a, dt); stepYou(dt, t); stepEyes(); stepLetters(dt, t); stepSky(app.scroll); stepHero(app.scroll); if (sound.on && app.ready) sound.amb(app.jam ? .04 : AMB[app.active?.id] ?? .6);
  if (app.ready) crowd.tint(TH.ink > .5 ? '#6f86ff' : TH.c); else crowd.tint('#ffffff'); crowd.cast('min').dark = TH.ink;
  if (!document.hidden) { const rest = crowd.calm && Math.abs(app.vel) < 3 && t - (P.m || 0) > 1200 && !app.jam && !app.amp; // everyone has settled and nobody is touching anything: half rate
    if (!rest || (half = !half)) { crowd.step(Math.min(.05, dt + cacc), app.scroll, VH, t / 1000); crowd.draw(app.scroll, t / 1000); cacc = 0; } else cacc += dt; } RV.step(app.scroll);
}
matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', () => { if (!app.jam) location.reload(); }); // everything is remembered, so the page simply comes back in the other mode
document.addEventListener('visibilitychange', () => sound.hide(document.hidden));
new ResizeObserver(() => app.relayout()).observe(page); addEventListener('resize', () => app.relayout()); addEventListener('pagehide', () => { tab.y = Math.max(0, Math.round(app.scroll - (tab.done.hero ? app.pinLen || 0 : 0))); saveTab(); });
(async () => {
  lenis?.stop(); history.scrollRestoration = 'manual'; if (!hash0) scrollTo(0, 0); measure(); requestAnimationFrame(t => { prev = t; loop(t); });
  // everything you will scroll into is fetched and unpacked now, so nothing pops in or stutters later. On a very slow line the page opens after six seconds and the rest follows.
  const pics = $$('#page img').filter(i => i.getClientRects().length), y0 = again && !hash0 ? tab.y : 0, show = !reduced && !y0 && !met && !hash0, H = app.arenas.hero;
  const near = y0 || hash0 ? pics : pics.filter(i => i.closest('#partner')).slice(0, 1), rest = pics.filter(i => !near.includes(i)); near.forEach(i => { i.loading = 'eager'; }); setTimeout(() => rest.forEach(i => { i.loading = 'eager'; }), 3200); /* wait for the first screen and the street under it; everything further down is fetched while you read */ const all = [...(app.first || []), ...near.map(i => i.decode()), ...['bubble', 'you'].map(n => LD.pic(`/rooms/${n}.webp`))];
  await LD.all([LD.job('pictures', 60, all)], y0 || met ? 1200 : 3000);
  if (y0) H.in = true; else seat(H, true); if (!/[?&]q=/.test(location.search)) crowd.tune(0); LD.job('warm', 5, [1]); // build every shader and draw the real first scene once, behind the loading screen
  root.classList.remove('loading'); app.ready = true; window.__iu = 1; for (const a of Object.values(app.arenas)) a.k = ''; measure(); app.active = H;
  if (show) { // they duck, the real ones come up in their places, the yellow one jumps to its spot and the headline stands up
    const C = crowd.cast('hero'); for (const o of C.m) Object.assign(o, { on: false, s: 0, ts: 0, vs: 0, h: 0, jump: false }); H.in = false; app.hold = true; seat(H, false);
    setTimeout(() => { ht.classList.add('go'); root.classList.add('hgo'); sound.ready && sound.pop(1); }, 300); setTimeout(() => ht.classList.add('done'), 2100);
    const h0 = H.homeFn?.() || H.home, u = { x: h0.x, y: h0.y, r: H.youR }; await LD.leave(u); Object.assign(C.you, { on: true, x: u.x, y: u.y, h: 0, r: u.r, s: 1, ts: 1, vx: 0, vy: 0, vh: 0, vs: 0, vq: 7 }); app.hold = false; requestAnimationFrame(() => requestAnimationFrame(() => LD.end()));
  } else { ht.classList.add('go', 'done'); root.classList.add('hgo'); if (!hash0 && !y0) await LD.leave(); }
  lenis?.start(); done('in'); measure(); setTimeout(() => { H.reach = 420; if (back) { const y = meNow(); crowd.cheer('hero', y.x, y.y, .8); } }, 1600);
  if (hash0) setTimeout(() => { lenis?.resize(); app.goto(hash0, true); }, 60); else if (y0) { lenis?.resize(); lenis ? lenis.scrollTo(y0, { immediate: true, force: true }) : scrollTo({ top: y0, behavior: 'instant' }); } // a refresh brings you back to where you were
  if (hash0 || y0) setTimeout(() => LD.leave(), hash0 ? 140 : 60);
})().catch(plain);

// Review mode for marking faults on the page: only on a developer's own machine, never in the public build.
if (import.meta.env.DEV && /[?&]mark\b/.test(location.search)) import('./mark.js');
