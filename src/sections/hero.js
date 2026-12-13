// The whole hero is InteractUp's logo, awake. The loader is the logo at rest; then the lettering steps back,
// the dots become a face, and the bubble leans into the podium mic. What it says goes down the cable.
import { listen } from '../listen.js'; import { Rings } from '../rings.js'; import { INK, COLORS } from '../ribbon.js';
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 4, wait = ms => new Promise(r => setTimeout(r, ms));
const X0 = 300, Y0 = 590, SW = 990, SH = 930; // the part of the logo the scene shows, in logo units

export function hero(app) {
  const { $, Voice, rib, sound, reduced } = app, sec = $('#top'), scene = $('#scene'), spk = $('#speaker'), podium = $('#podium'), gear = $('#gear'), ball = $('#ball'), bulb = $('#bulb');
  const V = app.speaker = new Voice(spk, { color: '#fff', shade: '#EDE7DB', wave: true, sw: 10 }), rings = new Rings($('#top .bg')), waves = new Rings($('#waves'));
  const api = { gate: reduced ? 1 : 0 }; V.dots = 1; V.open = .1;

  // headline: letters widen when you come close or speak up
  const letters = [];
  for (const s of sec.querySelectorAll('h1 > span')) {
    const big = s.classList.contains('lg'), f = document.createDocumentFragment();
    for (const word of s.textContent.split(' ')) { const w = document.createElement('span'); w.className = 'wd'; for (const ch of word) { const i = document.createElement('i'); i.textContent = ch; w.append(i); letters.push({ el: i, big, s: reduced ? 1 : 0, v: 0, y: 0, vy: 0, r: 0, vr: 0, w: big ? 112 : 78, on: reduced }); } f.append(w, ' '); } s.replaceChildren(f);
  }
  const place = () => letters.forEach(l => { const r = l.el.getBoundingClientRect(); l.x = r.left + r.width / 2; l.cy = r.top + scrollY + r.height / 2; });
  letters.forEach(l => l.el.addEventListener('pointerdown', () => { l.vy = -900; l.vr = 500 * (Math.random() - .5); sound.unlock(); sound.talk(l.big ? .7 : 1.6); speak(.35); }));

  // the scene keeps the logo's own proportions at every size
  let k = .6, sx = 0, sy = 0, mic = { x: 0, y: 0 };
  const set = () => {
    const w = app.vw, sm = app.small(), h = Math.min(sec.offsetHeight, Math.max(app.vh, 620)), r = sec.getBoundingClientRect();
    if (sm) { k = Math.min(.42, (w - 14) / SW * .93); sx = w - SW * k - 4; sy = $('#top h1').getBoundingClientRect().bottom - r.top - 2; } else { k = Math.max(.38, Math.min((h - 178) / SH, w * .00049, .86)); sx = w - SW * k - Math.min(96, w * .067) * .55; sy = Math.max(118, (h - SH * k) * .74); }
    scene.style.cssText = `left:${sx}px;top:${sy}px;width:${SW * k}px;height:${SH * k}px`;
    if (fly) at(flown);
    const put = (el, x, y, w, h = w) => { el.style.left = (x - X0) * k + 'px'; el.style.top = (y - Y0) * k + 'px'; el.style.width = w * k + 'px'; el.style.height = h * k + 'px'; };
    put(spk, 976 - 360, 870 - 350, 720); put(podium, 300, 1030, 260, 490); Object.assign(gear.style, { left: sx + (1000 - 720 - X0) * k + 'px', top: sy + (1000 - 720 - Y0) * k + 'px', width: 1440 * k + 'px', height: 1440 * k + 'px' }); sec.style.setProperty('--hole', SH * k + 'px'); bulb.style.left = sm ? '34px' : ''; bulb.style.top = sm ? sy + 26 + 'px' : '';
    mic = { x: sx + (420 - X0) * k, y: sy + (1090 - Y0) * k }; const pr = podium.getBoundingClientRect(), pg = $('#page').getBoundingClientRect(); app.pod = { r: pr.left + (529 - 300) * k, b: pr.top - pg.top + (1501 - 1030) * k }; place();
  };
  app.setHero = set;
  const mouth = () => ({ x: sx + P.x + (976 + V.mouthX() * 2 - X0) * k, y: sy + P.y + (870 + 60 - Y0) * k });

  // bubble: grab it, throw it, poke it
  const P = { x: 0, y: 0, vx: 0, vy: 0, h: false };
  { let lx, ly, m; const b = V.k.body; b.setAttribute('data-grab', ''); b.dataset.hint = 'poke me';
    b.addEventListener('pointerdown', e => { if (!app.ready) return; b.setPointerCapture(e.pointerId); P.h = true; app.dragging = true; lx = e.clientX; ly = e.clientY; m = 0; sound.unlock(); V.bump(1.4); });
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('pointermove', e => { if (!P.h) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; m += Math.abs(dx) + Math.abs(dy); P.x += dx; P.y += dy; });
    const up = () => { if (!P.h) return; P.h = false; app.dragging = false; if (m < 7) speak(.9); else sound.pluck(1, .6); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
  let bab = 0; const speak = (d = .9) => { bab = Math.max(bab, d); }; app.babble = speak;

  // gear and bulb, the two things that hide behind the bubbles in the logo
  { const n = 8, R = 500, T = 632; let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, p = (r, x) => `${(Math.cos(a + x) * r).toFixed(0)} ${(Math.sin(a + x) * r).toFixed(0)}`; d += `${i ? 'L' : 'M'}${p(R, -.2)}L${p(T, -.115)}L${p(T, .115)}L${p(R, .2)}A${R} ${R} 0 0 1 ${(Math.cos((i + 1) / n * 6.2832 - .2) * R).toFixed(0)} ${(Math.sin((i + 1) / n * 6.2832 - .2) * R).toFixed(0)}`; } gear.querySelector('path').setAttribute('d', d + 'Z'); }
  const G = { a: 0, v: 0, h: false }; { let lx, ly; gear.addEventListener('pointerdown', e => { if (!e.target.closest('path')) return; G.h = true; app.dragging = true; lx = e.clientX; ly = e.clientY; sound.unlock(); e.preventDefault(); }); addEventListener('pointermove', e => { if (!G.h) return; const r = gear.getBoundingClientRect(), ax = e.clientX - r.left - r.width / 2, ay = e.clientY - r.top - r.height / 2, dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; G.v = (ax * dy - ay * dx) / (ax * ax + ay * ay + 300) * 57.3 * 60; G.a += G.v / 60; }); const up = () => { if (G.h) { G.h = false; app.dragging = false; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); }
  const U = { a: 0, v: 0, len: 0, h: false, y: 0 }; let off = false;
  const light = () => { off = !off; sec.classList.toggle('off', off); bulb.setAttribute('aria-pressed', !off); const r = bulb.getBoundingClientRect(), s = sec.getBoundingClientRect(); sec.style.setProperty('--bx', r.left - s.left + r.width / 2 + 'px'); sec.style.setProperty('--by', r.bottom - s.top - 18 + 'px'); V.k.armR.setAttribute('stroke', off ? '#F5EFE3' : INK); U.v += 170; sound.unlock(); sound.switch(!off); V.bump(1); };
  { let y0 = 0, m = 0; bulb.addEventListener('pointerdown', e => { bulb.setPointerCapture(e.pointerId); U.h = true; y0 = e.clientY; m = 0; }); bulb.addEventListener('pointermove', e => { if (!U.h) return; m = Math.max(m, Math.abs(e.clientY - y0)); U.y = Math.max(0, Math.min(70, e.clientY - y0)); }); const up = () => { if (!U.h) return; U.h = false; U.y = 0; light(); }; bulb.addEventListener('pointerup', up); bulb.addEventListener('pointercancel', () => { U.h = false; U.y = 0; }); bulb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); light(); } }); bulb.addEventListener('mousedown', e => e.preventDefault()); }

  // microphone
  const mb = $('#mic'), note = $('#micnote'), lab = mb.querySelector('.tx'); let ear = null, hold = false, down = false;
  const stop = () => { ear?.stop(); ear = null; mb.classList.remove('live'); lab.textContent = 'Say something'; note.textContent = 'Your voice becomes colour in the cable. Nothing is recorded.'; }; app.stopMic = stop;
  mb.addEventListener('click', async () => { sound.unlock(); if (hold) return; if (ear) return stop(); try { ear = await listen(); mb.classList.add('live'); lab.textContent = 'Listening. Tap to stop'; note.textContent = 'Say your name. Now louder!'; } catch { hold = true; lab.textContent = 'Hold to shout'; note.textContent = 'No mic here, so hold the button instead.'; } });
  mb.addEventListener('pointerdown', () => { if (hold) down = true; }); addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; });

  let fly = false, flown = 0, at = () => { }, t = 0, wt = 0, rt = 0, lean = 0;
  const fr = dt => {
    t += dt; const p = app.pointer; let a = 0; if (ear) a = ear.level(); if (down) a = .45 + .55 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3)); if (bab > 0) { bab -= dt; a = Math.max(a, .3 + .6 * Math.abs(Math.sin(t * 15) * Math.sin(t * 6.1 + 1))); if (Math.random() < dt * 11) sound.talk(.8); }
    if (a > .03 && api.gate) rib.say(a, 0); mb.style.setProperty('--a', a.toFixed(2));
    const live = ear || down || bab > 0; lean += ((live ? 1 : 0) - lean) * Math.min(1, dt * 7);
    if (!fly && api.gate) {
      V.open = live ? .06 + a * .95 : .0; V.cheer += ((a > .4 ? 1 : 0) - V.cheer) * Math.min(1, dt * 6); if (a > .3) V.sqv -= a * 20 * dt;
      if (app.scroll < app.vh * 1.4) { if (live) { V.lookX = -.8; V.lookY = .55; } else V.watch(p.x, p.y); }
      V.tiltTo = Math.max(-24, Math.min(22, -9 * lean + P.x * .12 + (p.x / app.vw - .5) * 5));
      if (!P.h) { P.vx += ((-26 * lean - P.x) * 130 - P.vx * 10) * dt; P.vy += ((12 * lean - P.y) * 130 - P.vy * 10) * dt; P.x += P.vx * dt; P.y += P.vy * dt; }
      const q = P.h ? 1 - Math.min(.5, Math.hypot(P.x, P.y) / 900) : 1; spk.style.transform = `translate3d(${(P.x * q).toFixed(1)}px,${(P.y * q).toFixed(1)}px,0)`;
      // sound waves from the mouth to the mic; a shout also rings out behind
      wt -= dt; if (a > .12 && wt < 0 && !reduced) { const m = mouth(), d = Math.hypot(mic.x - m.x, mic.y - m.y), A = Math.atan2(mic.y - m.y, mic.x - m.x), s = .1 + a * .22; waves.emit(m.x - sx + WX, m.y - sy + WX, { r: 300 * k, max: d * .99, w: 9 + a * 15, v: 560 * k + 160, a0: A - s, a1: A + s }); wt = .085; }
      rt -= dt; if (a > .55 && rt < 0 && !reduced) { const m = mouth(); rings.emit(m.x, m.y, { r: 200 * k, max: (app.small() ? 620 : 820) * k + 40, w: 46 * k + a * 34 * k, v: 900 * k + 120 }); rt = .2; }
    }
    waves.step(dt); rings.step(dt); V.step(dt);
    ball.setAttribute('r', (api.show ?? 1) * (27 + a * 12 + (live ? 3 : 0)) | 0); ball.setAttribute('fill', live ? '#FFC533' : '#fff');
    if (!G.h) { G.v += (Math.max(-2500, Math.min(2500, app.vel || 0)) * .03 - G.v * .8 + 5 + a * 120) * dt; G.a += G.v * dt; } gear.firstElementChild.setAttribute('transform', `rotate(${G.a.toFixed(2)})`);
    const br = p.seen ? Math.hypot(p.x - parseFloat(getBulb.x || 0), p.y - 120) : 999; U.v += (-U.a * 28 - U.v * 1 + (br < 90 ? (p.x - (U.px ?? p.x)) * -55 : 0) + Math.sin(t * .9) * 5) * dt; U.px = p.x; U.a += U.v * dt; U.len += (U.y - U.len) * Math.min(1, dt * 18); bulb.style.transform = `translate3d(0,${(U.len - (1 - (api.show ?? 1)) * 320).toFixed(1)}px,0) rotate(${U.a.toFixed(2)}deg)`;
    // letters
    const R = app.small() ? 70 : 150;
    for (const l of letters) {
      const dx = l.x - p.x, dy = l.cy - app.scroll - p.y, d = p.seen ? Math.hypot(dx, dy) : 1e4, f = Math.max(0, 1 - d / R);
      const S = l.on ? 1 : 0; l.v += ((S - l.s) * 260 - l.v * 16) * dt; l.s += l.v * dt; l.vy += ((-f * (l.big ? 9 : 4) - l.y) * 220 - l.vy * 12) * dt; l.y += l.vy * dt; l.vr += (-l.r * 160 - l.vr * 9) * dt; l.r += l.vr * dt;
      const W = l.big ? Math.min(125, 108 + f * 17 + a * 17) : Math.max(75, 80 - a * 5 + f * 20); l.w += (W - l.w) * Math.min(1, dt * 14); const wr = Math.round(l.w * 2) / 2; if (wr !== l.wr) { l.wr = wr; l.el.style.fontStretch = wr + '%'; }
      const tr = Math.abs(l.s - 1) < .002 && Math.abs(l.y) < .05 && Math.abs(l.r) < .05 ? 'none' : `translate3d(0,${l.y.toFixed(1)}px,0) rotate(${l.r.toFixed(1)}deg) scale(${Math.max(0, l.s).toFixed(3)})`; if (tr !== l.tr) { l.tr = tr; l.el.style.transform = tr; }
    }
  };
  const WX = 200, getBulb = { x: 0 }; addEventListener('resize', () => { const r = bulb.getBoundingClientRect(); getBulb.x = r.left + r.width / 2; });
  app.near(sec, fr).on = true;

  // ---------- loading ----------
  api.load = async () => {
    set(); const ld = $('#load'), svg = ld.querySelector('svg'), root = document.documentElement;
    const need = [document.fonts.load('800 60px "Anek Latin Variable"'), document.fonts.load('500 17px "Anek Latin Variable"'), ...app.first || []];
    const bx = () => { const r = bulb.getBoundingClientRect(); getBulb.x = r.left + r.width / 2; };
    if (reduced) { await Promise.race([Promise.all(need), wait(3000)]); api.gate = 1; V.dots = 0; V.m = 1; V.step(.5); ld.remove(); set(); bx(); root.classList.add('awake'); return; }
    const again = sessionStorage.getItem('iu-seen'), t0 = performance.now(); sessionStorage.setItem('iu-seen', 1); api.show = 0; fly = true;
    // lay the living scene exactly under the drawn logo; same paper, so nobody sees the swap
    at = e => { flown = e; const r = svg.getBoundingClientRect(), k0 = r.width / 1484, s = k0 / k, pr = sec.getBoundingClientRect(), tx = r.left + (X0 - 260) * k0 - sx - pr.left, ty = r.top + (Y0 - 340) * k0 - sy - pr.top; scene.style.transform = `translate3d(${tx * (1 - e)}px,${ty * (1 - e)}px,0) scale(${s + (1 - s) * e})`; };
    at(0); V.m = 1; V.step(.01); svg.querySelector('.lg-d').style.display = 'none'; svg.querySelector('.lg-p').style.display = 'none'; ld.style.background = 'none';
    let done = 0, shown = 0; need.forEach(p => Promise.resolve(p).catch(() => { }).then(() => { done++; })); const min = again ? 300 : 1100;
    await new Promise(res => { const f = () => { const q = performance.now() - t0, cap = Math.min(done / need.length, q / min); shown += (cap - shown) * .12; V.fill = shown; if (q > 3000 || (shown > .985 && q > min)) return res(); requestAnimationFrame(f); }; f(); });
    V.fill = 1; set(); at(0); bx(); await wait(70);
    svg.querySelectorAll('.lg-g,.lg-k,.lg-b').forEach((g, i) => { g.style.transition = 'transform .5s cubic-bezier(.5,0,.8,.4),opacity .3s'; g.style.opacity = 0; if (i === 1) g.style.transform = 'translateY(240px)'; });
    const T0 = performance.now(), D = again ? 700 : 950; root.classList.add('awake');
    await new Promise(res => { const f = () => { const q = Math.min(1, (performance.now() - T0) / D); at(ease(q)); V.dots = 1 - out(Math.min(1, q * 1.8)); V.fill = 1 - ease(Math.min(1, q * 1.5)); V.open = q < .7 ? .12 : 0; V.mood = 1; V.tiltTo = Math.sin(q * Math.PI) * -12; q < 1 ? requestAnimationFrame(f) : res(); }; f(); });
    ld.remove(); scene.style.transform = ''; V.fill = 0; fly = false; api.gate = 1; V.bump(1.6); speak(1.1);
    letters.forEach((l, i) => setTimeout(() => { l.on = true; l.v = l.big ? 7 : 4; }, (l.big ? 220 : 0) + i * 20)); setTimeout(place, 1200);
    const s0 = performance.now(), g = () => { const q = Math.min(1, (performance.now() - s0) / 650); api.show = 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2; q < 1 ? requestAnimationFrame(g) : (api.show = 1); }; g();
  };
  // the second bubble of the logo is the one that leaves
  api.second = () => ({ x: sx + (1196 - X0) * k, y: sy + (1016 - Y0) * k, s: 560 * k });
  addEventListener('resize', set); return api;
}
