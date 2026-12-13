// Loader → hero in one move. The logo's bubble fills with colour while files load,
// swallows the colour, becomes the speaker, and the ribbon comes out of its mouth.
import { listen } from '../listen.js';
const INK = '#262223', ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 4;
const wait = ms => new Promise(r => setTimeout(r, ms));

export function hero(app) {
  const { $, Voice, rib, sound, reduced } = app, sec = $('#top'), spk = $('#speaker');
  const V = app.speaker = new Voice(spk, { mic: true, wave: true, line: '#F7ECD8', tongue: false });
  const api = { gate: reduced ? 1 : 0 };
  V.dots = 1; V.open = .1;

  // headline: every letter is a spring that listens to the pointer and to your voice
  const letters = [];
  for (const s of sec.querySelectorAll('h1 > span')) {
    const big = s.classList.contains('lg');
    const wrap = (n, par) => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const ch of c.textContent) { const i = document.createElement('i'); if (ch === ' ') { i.className = 'sp'; i.innerHTML = '&nbsp;'; } else { i.textContent = ch; letters.push({ el: i, big, s: reduced ? 1 : 0, v: 0, y: 0, vy: 0, r: 0, vr: 0, on: reduced }); } f.append(i); } c.replaceWith(f); } else wrap(c); } };
    wrap(s);
  }
  const place = () => letters.forEach(l => { const r = l.el.getBoundingClientRect(); l.x = r.left + r.width / 2; l.cy = r.top + scrollY + r.height / 2; });
  letters.forEach(l => l.el.addEventListener('pointerdown', () => { l.vy = -900; l.vr = 500 * (Math.random() - .5); sound.unlock(); sound.talk(l.big ? .7 : 1.6); rib.say(.5); V.bump(.5); l.el.parentElement; }));

  // props from the logo and the sky
  const props = $('#props'), toys = [];
  const add = (html, o) => { const d = document.createElement('div'); d.innerHTML = html; if (!o.calm) { d.className = 'toy'; d.setAttribute('data-grab', ''); if (o.hint) d.dataset.hint = o.hint; } props.append(d); const t = { d, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, hx: 0, hy: 0, par: 0, ...o }; toys.push(t); if (!o.calm) grab(t); return t; };
  let smR = 560, smY = 170, gk = 110, vhh = 820;
  const gear = (r, n, c) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, w = 6.2832 / n, p = (R, A) => `${(R * Math.cos(A)).toFixed(1)} ${(R * Math.sin(A)).toFixed(1)}`; d += (i ? 'L' : 'M') + p(r * .78, a - w * .27) + 'L' + p(r, a - w * .18) + 'L' + p(r, a + w * .18) + 'L' + p(r * .78, a + w * .27); } return `<svg viewBox="${-r - 6} ${-r - 6} ${2 * r + 12} ${2 * r + 12}"><path d="${d}Z" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle r="${r * .34}" fill="var(--gh,#262223)" stroke="${INK}" stroke-width="5"/></svg>`; };
  const cloud = (a, b) => `<svg viewBox="-34 -62 330 124"><path d="M0 60h270q0-34-36-34q-6-40-50-36q-26-38-70-16q-34-6-40 28q-70-4-74 58z" fill="${a}" stroke="${INK}" stroke-width="5"/><path d="M-30 60h196q-2-24-28-22q-10-28-42-18q-22-20-48 2q-58-4-78 38z" fill="${b}" stroke="${INK}" stroke-width="5"/></svg>`;
  const star = c => `<svg viewBox="-20 -20 40 40"><path d="M0-19Q2.300-2.300 19 0Q2.300 2.300 0 19Q-2.300 2.300-19 0Q-2.300-2.300 0-19Z" fill="${c}"/></svg>`;
  function grab(t) {
    let lx, ly, m;
    t.d.addEventListener('pointerdown', e => { t.d.setPointerCapture(e.pointerId); t.h = true; app.dragging = true; lx = e.clientX; ly = e.clientY; m = 0; sound.unlock(); e.preventDefault(); });
    t.d.addEventListener('pointermove', e => { if (!t.h) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; m += Math.abs(dx) + Math.abs(dy); if (t.spin) { const r = t.d.getBoundingClientRect(), ax = lx - r.left - r.width / 2, ay = ly - r.top - r.height / 2; t.va = (ax * dy - ay * dx) / (ax * ax + ay * ay + 200) * 57.3 * 60; t.a += t.va / 60; } else { t.x += dx; t.y += dy; t.vx = dx * 50; t.vy = dy * 50; } });
    const up = () => { if (!t.h) return; t.h = false; app.dragging = false; if (m < 6) { if (t.tap) t.tap(t); else if (t.spin) t.va += 720; else { t.vy = -700; sound.pop(.8); } } };
    t.d.addEventListener('pointerup', up); t.d.addEventListener('pointercancel', up);
  }
  const g1 = add(gear(70, 10, '#5A59C9'), { spin: 1, hint: 'spin', at: w => w > 900 ? [(smR + gk * .9) / w, smY / vhh, gk] : [.11, .455, 60] }), g2 = add(gear(44, 7, '#E56AA6'), { spin: 1, hint: 'spin', at: w => w > 900 ? [(smR + gk * 1.425) / w, (smY - gk * .43) / vhh, gk * .66] : [.11 + 32 / w, .455 - .036, 40], mate: g1 });
  g1.mate = g2;
  add(cloud('#E56AA6', '#F3A7C8'), { hint: 'push', at: w => w > 900 ? [.06, .9, 230] : [1.4, .41, 120], par: .25, drift: 9 });
  add(cloud('#F7C04A', '#F58A3C'), { hint: 'push', at: w => w > 900 ? [.485, .61, 190] : [1.4, .61, 120], par: -.2, drift: 12 });
  for (const [x, y, s, c, px, py] of [[.44, .13, 30, '#F7ECD8', .5, .12], [.62, .5, 22, '#F0722F', .12, .53], [.93, .13, 36, '#F7C04A', .6, .3], [.41, .7, 24, '#E56AA6', .72, .56], [.95, .38, 20, '#F7ECD8', .93, .34], [.033, .55, 26, '#F7C04A', .06, .5], [.36, .24, 18, '#5A59C9', .8, .8]]) add(star(c), { calm: 1, star: Math.random() * 6, at: w => w > 900 ? [x, y, s] : [px, py, s * .7], par: -.1 });
  // the bulb from the logo: pull it and the lights come on
  const bulb = add(`<svg viewBox="-50 -20 100 320"><path class="cord" d="M0-400V180" stroke="var(--cord,#F7ECD8)" stroke-width="5"/><path d="M-15 176h30v22h-30z" fill="#F0722F" stroke="${INK}" stroke-width="5"/><path class="gl" d="M-17 198c-34 20-32 82 17 82s51-62 17-82z" fill="var(--glow,#F7ECD8)" stroke="${INK}" stroke-width="5"/><path d="M-9 250l0-18 9 8 9-8 0 18" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`, { hint: 'lights', hang: 1, at: w => w > 900 ? [.957, 0, 84] : [.885, 0, 62], tap: () => light() });
  bulb.d.setAttribute('role', 'button'); bulb.d.tabIndex = 0; bulb.d.setAttribute('aria-label', 'Lights'); bulb.d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); light(); } };
  let lit = false;
  function light() { lit = !lit; sec.classList.toggle('lit', lit); const r = bulb.d.getBoundingClientRect(), s = sec.getBoundingClientRect(); sec.style.setProperty('--bx', r.left - s.left + r.width / 2 + 'px'); sec.style.setProperty('--by', r.bottom - s.top - 20 + 'px'); props.style.setProperty('--glow', lit ? '#FFF8EA' : '#F7ECD8'); props.style.setProperty('--cord', lit ? INK : '#F7ECD8'); props.style.setProperty('--gh', lit ? '#F7C04A' : INK); V.k.armL?.setAttribute('stroke', lit ? INK : '#F7ECD8'); V.k.armR?.setAttribute('stroke', lit ? INK : '#F7ECD8'); bulb.va += 160; sound.unlock(); sound.switch(lit); V.mood = 1; V.o = .9; V.bump(1); }
  const set = () => { const w = app.vw, h = sec.offsetHeight, r0 = sec.getBoundingClientRect().top, sm = sec.querySelector('h1 .sm'), b = sm.getBoundingClientRect(); vhh = Math.min(h, app.vh); gk = Math.max(70, Math.min(118, w * .078)); smR = sm.lastElementChild.offsetLeft + sm.lastElementChild.offsetWidth; smR = b.left + (smR - (sm.offsetParent === sm ? 0 : sm.offsetLeft)); smY = b.top - r0 - gk * .04; for (const t of toys) { const [x, y, s] = t.at(w); t.hx = x * w; t.off = t.hang && w <= 900 ? 100 : 0; t.hy = t.hang ? 0 : y * Math.min(h, app.vh); t.s = s; t.d.style.width = s + 'px'; t.d.style.height = (t.hang ? s * 3.2 : t.spin || t.star != null ? s : s * .375) + 'px'; } place(); };
  addEventListener('resize', set);

  // speaker: grab it, stretch it, throw it
  const P = { x: 0, y: 0, vx: 0, vy: 0, h: false };
  { let lx, ly, m; spk.dataset.hint = 'poke me';
    spk.addEventListener('pointerdown', e => { if (!app.ready) return; spk.setPointerCapture(e.pointerId); P.h = true; app.dragging = true; lx = e.clientX; ly = e.clientY; m = 0; sound.unlock(); V.bump(1.4); });
    spk.addEventListener('pointermove', e => { if (!P.h) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; m += Math.abs(dx) + Math.abs(dy); P.x += dx; P.y += dy; });
    const up = () => { if (!P.h) return; P.h = false; app.dragging = false; if (m < 7) babble(.9); else sound.pluck(1, .6); }; spk.addEventListener('pointerup', up); spk.addEventListener('pointercancel', up); }
  let bab = 0; const babble = (d = .9) => { bab = d; };
  app.babble = babble;

  // mic
  const mic = $('#mic'), note = $('#micnote'); let ear = null, hold = false; const lab = mic.querySelector('span');
  const stop = () => { ear?.stop(); ear = null; mic.classList.remove('live'); lab.textContent = 'Say something'; note.textContent = 'Talk and watch the ribbon. Nothing is recorded.'; };
  mic.addEventListener('click', async () => {
    sound.unlock(); if (hold) return; if (ear) return stop();
    try { ear = await listen(); mic.classList.add('live'); lab.textContent = 'Listening. Tap to stop'; note.textContent = 'Say your name. Louder!'; babble(.4); }
    catch { hold = true; lab.textContent = 'Hold to shout'; note.textContent = 'No mic here, so hold the button instead.'; }
  });
  let down = false; mic.addEventListener('pointerdown', () => { if (hold) down = true; }); addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; });
  app.stopMic = stop;

  let fly = null; const clock = { t: 0 };
  const fr = dt => {
    clock.t += dt; const t = clock.t, p = app.pointer;
    // amplitude: the mic, a held button or the bubble's own babble
    let a = 0; if (ear) a = ear.level(); if (down) a = .45 + .55 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3)); if (bab > 0) { bab -= dt; a = Math.max(a, .35 + .5 * Math.abs(Math.sin(t * 19))); if (Math.random() < dt * 11) sound.talk(.8); }
    if (a > .02 && api.gate) { rib.src = 0; rib.say(a); } mic.style.setProperty('--a', a.toFixed(2));
    V.micA += ((ear || down ? 1 : 0) - V.micA) * Math.min(1, dt * 9);
    if (!fly) { V.open = api.gate ? Math.max(.42 + Math.sin(t * 1.7) * .05, .3 + a * 1.1) : V.open; V.cheer += ((a > .25 ? 1 : 0) - V.cheer) * Math.min(1, dt * 6); if (a > .3) V.sqv -= a * 22 * dt;
      if (app.scroll < app.vh * 1.4) V.watch(p.x, p.y); V.tiltTo = Math.max(-22, Math.min(22, -4 + P.x * .12 + (p.x / app.vw - .5) * 5));
      if (!P.h) { P.vx += (-P.x * 130 - P.vx * 9) * dt; P.vy += (-P.y * 130 - P.vy * 9) * dt; P.x += P.vx * dt; P.y += P.vy * dt; }
      const q = P.h ? 1 - Math.min(.55, Math.hypot(P.x, P.y) / 900) : 1; spk.style.transform = `translate3d(${(P.x * q).toFixed(1)}px,${(P.y * q).toFixed(1)}px,0)`;
      // the ribbon is in its mouth, so it comes along
      const k = spk.offsetWidth / 360, m = V.mouth || { x: 0, y: 30 }; app.strands.a.sh = { x: P.x * q + (m.x - 0) * k, y: P.y * q + (V.ly * 12 * .7) * k, n: 44 }; }
    V.step(dt);
    // letters
    const R = app.small() ? 70 : 130;
    for (const l of letters) {
      const dx = l.x - p.x, dy = l.cy - app.scroll - p.y, d = p.seen ? Math.hypot(dx, dy) : 1e4, f = Math.max(0, 1 - d / R), w = Math.sin(t * 2 + l.x * .012) * .018;
      const T = l.on ? 1 + f * (l.big ? .3 : -.28) + a * (l.big ? .16 : -.12) + w : 0, Y = l.on ? -f * (l.big ? 15 : -5) : 0;
      l.v += ((T - l.s) * 260 - l.v * 15) * dt; l.s += l.v * dt; l.vy += ((Y - l.y) * 220 - l.vy * 12) * dt; l.y += l.vy * dt; l.vr += (-l.r * 160 - l.vr * 9 + f * dx * 1.6) * dt; l.r += l.vr * dt;
      l.el.style.transform = `translate3d(0,${l.y.toFixed(1)}px,0) rotate(${l.r.toFixed(1)}deg) scale(${Math.max(0, l.s).toFixed(3)})`;
    }
    // toys
    const sv = Math.max(-2500, Math.min(2500, app.vel || 0));
    for (const o of toys) {
      const py = app.scroll * o.par;
      if (o.spin) { if (!o.h) { o.va += (sv * .05 * (o === g1 ? 1 : 0) - o.va * .7 + (o === g1 ? 12 : 0)) * dt; o.a += o.va * dt; } if (o === g2 && !o.h && !o.va0) { o.a = -g1.a * 10 / 7 + 11; o.va = -g1.va * 10 / 7; } if (o === g2 && o.h) { g1.a = -(o.a - 11) * .7; g1.va = -o.va * .7; } const k = Math.floor(g1.a / 36); if (o === g1 && k !== o.k) { o.k = k; if (Math.abs(g1.va) > 90 && Math.abs(sv) < 60) sound.tick(); } }
      else if (o.hang) { if (o.h) { o.a += (Math.max(-50, Math.min(50, -o.x * .35)) - o.a) * .3; o.va = 0; o.len = Math.min(60, Math.max(0, o.y)); } else { if (o.len > 34 && !o.was) light(); o.len = (o.len || 0) * .8; o.x = o.y = 0; const near = Math.hypot(p.x - o.hx, p.y - o.s * 2.4 - o.off) < 70 && p.seen; o.va += (-o.a * 28 - o.va * .9 + (near ? (p.x - (o.px ?? p.x)) * -60 : 0) + Math.sin(t * .9) * 5) * dt; o.a += o.va * dt; } o.px = p.x; o.was = !o.h && o.len > 34; }
      else if (o.star != null) { const dx = o.hx + o.x - p.x, dy = o.hy + o.y - py - p.y, d = Math.hypot(dx, dy) || 1, f = p.seen ? Math.max(0, 1 - d / 120) : 0; o.vx += (dx / d * f * 1900 - o.x * 40 - o.vx * 5) * dt; o.vy += (dy / d * f * 1900 - o.y * 40 - o.vy * 5) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += (20 + f * 500) * dt; }
      else if (!o.h) { o.vx += (-o.x * 14 - o.vx * 1.8) * dt; o.vy += (-o.y * 14 - o.vy * 1.8) * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
      const sx = o.drift ? Math.sin(t * .35 + o.hx) * o.drift : 0, sc = o.star != null ? .8 + .25 * Math.sin(t * 2.2 + o.star) : 1, show = api.show ?? 1;
      o.d.style.transform = o.hang ? `translate3d(${(o.hx - o.s / 2).toFixed(1)}px,${(-o.s * .35 + o.off + (o.len || 0) - (1 - show) * 300).toFixed(1)}px,0) rotate(${o.a.toFixed(2)}deg)` : `translate3d(${(o.hx + o.x + sx - o.s / 2).toFixed(1)}px,${(o.hy + o.y - py).toFixed(1)}px,0) rotate(${(o.spin || o.star != null ? o.a : -o.vx * .01).toFixed(1)}deg) scale(${(sc * show).toFixed(3)})`;
      if (o.hang) o.d.style.transformOrigin = '50% 0';
    }
  };
  app.near(sec, fr).on = true;

  // ---------- loading ----------
  api.load = async () => {
    set(); const ld = $('#load'), svg = ld.querySelector('svg');
    const need = [document.fonts.load('60px Shrikhand'), document.fonts.load('500 17px Poppins'), document.fonts.load('600 17px Poppins'), ...app.first || []];
    if (reduced) { await Promise.race([Promise.all(need), wait(3000)]); api.gate = 1; V.dots = 0; V.open = .45; V.o = .45; V.m = 1; V.step(.5); ld.remove(); set(); return; }
    const again = sessionStorage.getItem('iu-seen'), t0 = performance.now(); sessionStorage.setItem('iu-seen', 1);
    // swap the drawn bubble for the living one, exactly on top
    const sr = svg.getBoundingClientRect(), k = sr.width / 1484, lx = sr.left + (976 - 260) * k, ly = sr.top + (870 - 340) * k, lw = 360 * 2 * k; // 1 body unit = 2 logo units
    ld.after(spk); spk.style.cssText = 'position:fixed;z-index:101;left:0;top:0;transform-origin:50% 50%'; const bw = spk.offsetWidth;
    const pos = (cx, cy, w) => { const s = w / bw; spk.style.transform = `translate3d(${cx - bw / 2}px,${cy - bw * (175 / 360)}px,0) scale(${s})`; spk.style.transformOrigin = `50% ${175 / 3.6}%`; };
    fly = { on: true }; pos(lx, ly, lw); V.m = 1; V.color = 1; V.step(.01);
    const bubble = svg.querySelector('.lg-b');
    // the second bubble stays in the logo: repaint the first one only
    let done = 0, shown = 0; need.forEach(p => Promise.resolve(p).catch(() => { }).then(() => { done++; }));
    const min = again ? 300 : 1050, max = 3000;
    await new Promise(res => { const f = () => { const t = performance.now() - t0, real = done / need.length, cap = Math.min(real, t / min); shown += (cap - shown) * .12; V.fill = shown; if (t > max || (shown > .985 && t > min)) return res(); requestAnimationFrame(f); }; f(); });
    V.fill = 1; set(); await wait(80);
    // logo steps back, the bubble swallows the colour
    svg.querySelectorAll('.lg-g,.lg-k').forEach((g, i) => { g.style.transition = 'transform .5s cubic-bezier(.5,0,.8,.4),opacity .4s'; g.style.transformBox = 'fill-box'; g.style.opacity = 0; g.style.transform = (i ? 'translateY(260px) ' : 'scale(2) ') + (i ? '' : 'rotate(40deg)'); }); bubble.style.transition = 'opacity .15s'; bubble.style.opacity = 0;
    // home position, measured with the speaker back in place
    const home = { l: 0, t: 0, w: 0 }; { const st = spk.style.cssText; spk.style.cssText = ''; sec.insertBefore(spk, sec.querySelector('.in')); const r = spk.getBoundingClientRect(); Object.assign(home, { l: r.left, t: r.top, w: r.width }); app.speakerHome = null; ld.after(spk); spk.style.cssText = st; }
    const hx = home.l + home.w / 2, hy = home.t + home.w * (175 / 360), T0 = performance.now(), D = again ? 700 : 950;
    const bgR = Math.hypot(innerWidth, innerHeight);
    await new Promise(res => {
      const f = () => {
        const t = Math.min(1, (performance.now() - T0) / D), e = ease(t), x = lx + (hx - lx) * e, y = ly + (hy - ly) * e - Math.sin(t * Math.PI) * 60, w = lw + (home.w - lw) * e;
        pos(x, y, w); V.dots = 1 - out(Math.min(1, t * 1.9)); V.fillS = 1 - ease(Math.min(1, Math.max(0, t * 1.5 - .1))); V.open = t < .75 ? .25 + Math.sin(Math.min(1, t * 1.6) * Math.PI) * .75 : .05; V.mood = 1; V.tiltTo = Math.sin(t * Math.PI) * -14;
        // the cream screen is pulled into the bubble
        const rr = bgR * (1 - ease(Math.min(1, t * 1.12))) + w * .2 * (1 - t); ld.style.clipPath = `circle(${Math.max(0, rr)}px at ${x}px ${y}px)`;
        t < 1 ? requestAnimationFrame(f) : res();
      }; f();
    });
    ld.remove(); V.fill = 0; spk.style.cssText = ''; sec.insertBefore(spk, sec.querySelector('.in')); app.measure();
    // breathe in… and out it comes
    V.open = .05; V.sqv = -9; await wait(200); fly = null; V.bump(2.2); V.o = 1; rib.say(1); bab = .5; api.gate = 1;
    letters.forEach((l, i) => setTimeout(() => { l.on = true; l.v = l.big ? 9 : 5; }, (l.big ? 260 : 0) + i * 22));
    sec.querySelectorAll('.lead,.cta,.hero .tiny').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 380 + i * 90, easing: 'cubic-bezier(.2,1.2,.3,1)', fill: 'backwards' }));
    api.show = 0; const s0 = performance.now(); const g = () => { const t = Math.min(1, (performance.now() - s0) / 700); api.show = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; t < 1 ? requestAnimationFrame(g) : (api.show = 1); }; g();
  };
  return api;
}
