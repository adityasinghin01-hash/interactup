// Each section: its words, its controls, and where the crowd stands for it.
import { CAPS, TOPICS, PEOPLE, POSTERS, STOPS, CITIES, SHORT, FAQ } from './data/content.js'; import BLUR from './data/blur.json';
const ph = f => { const [w, h, b] = BLUR[f]; return `width="${w}" height="${h}" style="background-image:url(data:image/webp;base64,${b})"`; }; // blurred stand-in until the real one is here
const inr = n => new Intl.NumberFormat('en-IN').format(n), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = (s, y) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}), timeZone: 'Asia/Kolkata' });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let seed = 3; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;

export function parts(app) {
  const { $, $$, sound, crowd, small, forms: F, box, ME, keep } = app, you = crowd.you, T = []; const S = (a, b) => small() ? b : a; let amp = 0;
  const label = (b, t) => { (b.querySelector('.tx') || b).textContent = t; app.relayout(); };
  const save = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

  // 0 ---- loading: they turn up around the logo, one after another
  app.arena('load', $('#a-hero'), { load: true, make: () => { const r = S(27, 19), c = { x: app.w / 2, y: app.vh / 2 + r }, a = Math.min(app.w * .42, 250), P = F.mob({ x: 0, y: r * 2, w: app.w, h: app.vh }, S(120, 54), r, { s: 4, clear: (x, y) => ((x - c.x) / (a + r * 2)) ** 2 + ((y - c.y) / (a * .92 + r * 2)) ** 2 < 1 }); P.sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y)); return { pts: P, r, look: { x: c.x, y: c.y + 40 }, home: { x: c.x, y: -300 } }; } });
  // 1 ---- everyone is looking. The hero holds still while you scroll: the crowd crumbles to dust, the yellow one walks down, then it goes too.
  let hM = null, hAnc = null;
  app.arena('hero', $('#top'), { stagger: .5, make: () => {
    const R = box($('#a-hero')), r = S(Math.max(27, Math.min(40, app.w * .0245)), 24), home = small() ? { x: R.w * .5, y: R.y + R.h - 92 } : { x: R.w * .69, y: R.y + R.h * .56 }, t = box($('.ht')), b = box($('#micnote')), kx = t.x + t.w + r * 1.6, ky = b.y + b.h + r * 2.6;
    const clear = (x, y) => crowd.blocked(x, y, r * 1.2) || y < R.y + r * 2.6 + 18 || (x < kx && y < ky); // nobody stands on, above or left of the words
    hM = { A: app.pinA || 0, home, kx, ky, R }; hAnc = null;
    return { pts: F.mob({ x: -r, y: R.y, w: R.w + 2 * r, h: R.h + r }, S(230, 74), r, { clear }).map(p => ({ ...p, fix: true })), r, home, youR: r * 1.5 };
  }, keepFn: () => hM && { x: hM.kx, y: hM.ky + (app.pinA || 0) - hM.A },
  homeFn: () => { if (!hM) return null; const P = app.heroP || 0, dy = (app.pinA || 0) - hM.A, h = { x: hM.home.x, y: hM.home.y + dy }; if (P < .08) return h; const k = ss(.06, .46, P); return { x: h.x + (app.w * S(.62, .5) - h.x) * k, y: h.y + (hM.R.y + dy + hM.R.h * S(.86, .8) - h.y) * k, force: true }; } });
  T.push(() => {
    const pl = app.pinLen || 0, s = app.scroll, P = pl ? clamp(s / pl, 0, 1) : 0, A = clamp(s, 0, pl); app.heroP = P;
    if (app.active?.id === 'hero') { if (hAnc !== null && A !== hAnc) { crowd.shift(A - hAnc); you.y += A - hAnc; } hAnc = A; } else hAnc = null;
  });
  let ear = null, hold = false, down = false, bab = 0; const mic = $('#mic'), note = $('#micnote');
  const stop = () => { if (!mic) return; ear?.stop(); ear = null; mic.classList.remove('live'); label(mic, 'Say something'); note.textContent = 'Talk and watch them react. We don’t record anything.'; };
  if (mic) {
    mic.onclick = async () => { sound.unlock(); if (hold) return; if (ear) return stop(); try { ear = await app.listen(); mic.classList.add('live'); label(mic, 'Stop listening'); note.textContent = 'Say your name. Louder!'; bab = .5; } catch { hold = true; label(mic, 'Hold to shout'); note.textContent = 'No mic here, so hold the button instead.'; } };
    mic.addEventListener('pointerdown', () => { if (hold) down = true; }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down = false; });
  }
  T.push((dt, t) => { let a = ear ? ear.level() : 0; if (down) a = .45 + .55 * Math.abs(Math.sin(t * .013) * Math.sin(t * .0053)); if (bab > 0) { bab -= dt; a = Math.max(a, .4 + .5 * Math.abs(Math.sin(t * .017))); } amp = Math.max(amp, a); });

  // 2 ---- posters: an endless, slow wall you can grab; the front row watches the middle one
  const ps = $('#posters'), tr = ps.querySelector('.track'), card = ([f, n, r], dup) => `<figure${dup ? ' aria-hidden="true"' : ''}><span class="im"><img loading="lazy" decoding="async" ${ph(f)} src="/posters/${f}.webp" alt="${dup ? '' : 'Poster: ' + n}" draggable="false"></span><figcaption><b>${n}</b>${r}</figcaption></figure>`;
  tr.innerHTML = POSTERS.map(p => card(p)).join('') + POSTERS.map(p => card(p, 1)).join('');
  let off = 0, spd = 0, setW = 0, drag = null, hov = false, held = 0; const lookP = { x: 700, y: 0 };
  const measureW = () => { const a = tr.children[0], b = tr.children[POSTERS.length]; setW = b ? b.offsetLeft - a.offsetLeft : 0; }; measureW(); addEventListener('resize', measureW); addEventListener('load', measureW);
  
  ps.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, o: off, v: 0, lx: e.clientX, go: e.pointerType !== 'touch' }; if (drag.go) ps.classList.add('dr'); });
  addEventListener('pointermove', e => { if (!drag) return; if (!drag.go && Math.abs(e.clientX - drag.x) > 8 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) drag.go = true; if (!drag.go) return; const d = e.clientX - drag.lx; drag.lx = e.clientX; drag.v = drag.v * .5 + d * .5; off -= d; });
  const up = () => { if (!drag) return; if (drag.go) spd = -drag.v * 60; drag = null; held = 2.5; ps.classList.remove('dr'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  ps.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); spd = d * 1400; held = 2; } });
  let pk = 0; T.push((dt, t) => {
    const b = app.arenas.talks?.R; if (!b || !setW || b.y + b.h < app.scroll - 300 || b.y - 900 > app.scroll + app.vh) return;
    const pr = ps.getBoundingClientRect(), P = app.pointer; hov = P.seen && !P.touch && P.x > pr.left && P.x < pr.right && P.y > pr.top && P.y < pr.bottom; held = Math.max(0, held - dt); const base = app.reduced || hov || held > 0 ? 0 : 34; if (!drag) { spd += (base - spd) * Math.min(1, dt * (Math.abs(spd) > 60 ? 2.2 : 1.4)); off += spd * dt; }
    off = ((off % setW) + setW) % setW; tr.style.transform = `translate3d(${(-off).toFixed(1)}px,0,0)`;
    if (t - pk > 220) { pk = t; const mid = app.w / 2; let best = null, q = 1e9; for (const f of tr.children) { const r = f.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < q) { q = d; best = r; } } if (best) { lookP.x = best.left + best.width / 2; lookP.y = best.top + app.scroll + best.height * .4; } }
  });
  app.arena('talks', $('#talks'), { hide: true, make: R => ({ pts: [], r: 20, home: { x: R.cx, y: R.cy } }) });

  // 3 ---- the lights go down. The dust comes back as a crowd drawing a bulb; the yellow one reaches up, pulls the chain, and the room goes dark.
  const du = $('#dusk'), stg = du.querySelector('.stage'), art = stg.querySelector('.bulbart'), cv = stg.querySelector('.chain'), cx2 = cv.getContext('2d'); let bulb = null, wasOff = false, anc = null, cvW = 0, cvH = 0, cdpr = 1, offT = -9;
  const along = (pts, r, gap) => { const out = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(L / (r * gap))); for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }); } return out; };
  const qb = (a, c, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; });
  const CH = { n: S(16, 13), gap: S(10.5, 8.5), p: [], q: [], held: false, top: { x: 0, y: 0 } }; CH.len = (CH.n - 1) * CH.gap;
  const motes = Array.from({ length: S(54, 26) }, () => ({ u: Math.random(), v: Math.random(), ph: Math.random() * 6.3, s: .6 + Math.random() * 1.6 }));
  function drawArt(B) { // the glass, its shine, the filament and the brass tip, under the crowd
    const { cx, cy, Ro, ny, nw, by } = B, W = stg.clientWidth, H = stg.clientHeight, f = n => n.toFixed(1); art.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const glass = `M${f(cx - nw)},${f(ny)} Q${f(cx - nw * 1.1)},${f(cy + Ro * .98)} ${f(cx - Ro * .81)},${f(cy + Ro * .59)} A${f(Ro)},${f(Ro)} 0 1 1 ${f(cx + Ro * .81)},${f(cy + Ro * .59)} Q${f(cx + nw * 1.1)},${f(cy + Ro * .98)} ${f(cx + nw)},${f(ny)} Z`;
    art.querySelector('.gl').setAttribute('d', glass);
    const ha = a => [cx + Math.cos(a) * Ro * .8, cy + Math.sin(a) * Ro * .8]; const [h1x, h1y] = ha(Math.PI * 1.08), [h2x, h2y] = ha(Math.PI * 1.36); art.querySelector('.hi').setAttribute('d', `M${f(h1x)},${f(h1y)} A${f(Ro * .8)},${f(Ro * .8)} 0 0 1 ${f(h2x)},${f(h2y)}`);
    const wl = cx - nw * .42, wr = cx + nw * .42, wy = cy + Ro * .12, x1 = cx - Ro * .42, x2 = cx + Ro * .42; // two support wires, and a coiled filament strung between them
    art.querySelector('.fw').setAttribute('d', `M${f(wl)},${f(ny + 4)} L${f(wl)},${f(ny - Ro * .25)} L${f(x1)},${f(wy)} M${f(wr)},${f(ny + 4)} L${f(wr)},${f(ny - Ro * .25)} L${f(x2)},${f(wy)} M${f(cx)},${f(ny + 4)} L${f(cx)},${f(wy + Ro * .2)}`);
    let d = ''; const L = 9, amp = Math.max(4, Ro * .045); for (let i = 0; i <= 180; i++) { const t = i / 180, x = x1 + (x2 - x1) * t + Math.sin(t * L * 6.283) * amp * .7, y = wy - Math.sin(t * Math.PI) * Ro * .16 + Math.cos(t * L * 6.283) * amp; d += (i ? 'L' : 'M') + f(x) + ',' + f(y); }
    art.querySelectorAll('.fglow,.fcore').forEach(e => e.setAttribute('d', d));
    art.querySelector('.tip').setAttribute('d', `M${f(cx - nw * .42)},${f(by - 4)} L${f(cx + nw * .42)},${f(by - 4)} L${f(cx + nw * .2)},${f(by + 8)} L${f(cx - nw * .2)},${f(by + 8)} Z`);
  }
  app.arena('dusk', du, { reach: 1600, stagger: .22, bias: .6, make: () => {
    const R = box($('#a-dusk')), st = box(stg), u = Math.min(R.w * .8, R.h), cx = R.cx, r = S(Math.min(16, u * .036), 11.5), Ro = u * .3, cy = R.y + Ro + u * .02, ny = cy + Ro * .82 + u * .15, nw = u * .1, pts = [];
    const L0 = { x: cx - Ro * .81, y: cy + Ro * .59 }, R0 = { x: cx + Ro * .81, y: cy + Ro * .59 }, dome = []; for (let i = 0; i <= 48; i++) { const a = Math.PI * (.8 + i / 48 * 1.4); dome.push({ x: cx + Math.cos(a) * Ro, y: cy + Math.sin(a) * Ro }); }
    const glass = [...qb({ x: cx - nw, y: ny }, { x: cx - nw * 1.1, y: cy + Ro * .98 }, L0, 8), ...dome, ...qb(R0, { x: cx + nw * 1.1, y: cy + Ro * .98 }, { x: cx + nw, y: ny }, 8)];
    along(glass, r, 1.92).forEach(p => pts.push({ ...p, c: '#FFD02E' }));
    for (let k = 0; k < 3; k++) { const w = nw * (1.02 - k * .13), y = ny + r * (1.85 + k * 1.7); along([{ x: cx - w, y }, { x: cx + w, y }], r, 2.05).forEach(p => pts.push({ ...p, c: '#ffffff' })); }
    pts.forEach(p => { p.lock = true; p.fix = true; p.look = { x: cx, y: cy + 1200 }; });
    const by = ny + r * (1.85 + 2 * 1.7) + r * .7, fy = st.y + st.h - S(30, 24), aud = F.rows(cx, cy, S(64, 30), r * 1.05, { up: false, first: Math.max(Ro * 1.55, (fy - S(120, 80) - cy) / .766), spread: S(1.05, .8), gap: 2.4 }).filter(p => p.y < fy && p.y > by + CH.len + r * 7 && p.x > r * 2 && p.x < app.w - r * 2);
    aud.forEach(p => { p.fix = true; p.look = { x: cx, y: cy }; pts.push(p); });
    const yr = S(r * 1.9, r * 1.75), head = 2.3 * yr * .643; // how tall the yellow one stands, on screen
    bulb = { cx, cy: cy - st.y, Ro, ny: ny - st.y, nw, by: by - st.y, r, top: st.y, yr, head, rest: by - st.y + 6 + CH.len + head }; anc = null; CH.p = []; drawArt(bulb);
    return { pts, r, home: { x: cx, y: by + CH.len + head + 40 }, youR: yr };
  }, homeFn: () => { // stands under the chain, reaches, pulls, lets go, then walks down to the stage below
    if (!bulb) return null; const p = app.duskP || 0, A = app.anchor ?? bulb.top, PD = S(84, 58);
    if (p < .62) { const y = bulb.rest + (p < .13 ? 36 : 0) + PD * ss(.2, .46, p) * (p < .48 ? 1 : 0) + (p >= .48 ? 8 : 0); return { x: bulb.cx, y: A + y, force: true }; }
    return { x: bulb.cx, y: A + app.vh * .97, force: true };
  } });
  function sizeCv() { const w = stg.clientWidth, h = stg.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (w === cvW && h === cvH && d === cdpr) return; cvW = w; cvH = h; cdpr = d; cv.width = w * d; cv.height = h * d; }
  function stepChain(dt, t, held, hx, hy, go) {
    const P = CH.p, Q = CH.q, n = CH.n, g = CH.gap, top = CH.top; if (!P.length) for (let i = 0; i < n; i++) { P.push({ x: top.x, y: top.y + i * g }); Q.push({ x: top.x, y: top.y + i * g }); }
    const h = Math.min(dt, .034), sway = Math.sin(t / 900) * 18 * h * h * (held ? 0 : 1);
    for (let i = 1; i < n; i++) { const vx = (P[i].x - Q[i].x) * .986, vy = (P[i].y - Q[i].y) * .986; Q[i].x = P[i].x; Q[i].y = P[i].y; P[i].x += vx + sway * i / n; P[i].y += vy + 1900 * h * h; }
    P[0].x = top.x; P[0].y = top.y; if (held) { P[n - 1].x = hx; P[n - 1].y = hy; }
    for (let k = 0; k < 14; k++) for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, df = (d - g) / d, la = i === 0 ? 0 : .5, lb = held && i + 1 === n - 1 ? 0 : i === 0 ? 1 : .5, s2 = la + lb || 1; a.x += dx * df * la / s2; a.y += dy * df * la / s2; b.x -= dx * df * lb / s2; b.y -= dy * df * lb / s2; }
    // draw: brass beads catching the light, a fat pull bead at the end, and dust floating in the beam
    const c = cx2; c.setTransform(cdpr, 0, 0, cdpr, 0, 0); c.clearRect(0, 0, cvW, cvH);
    if (go > .02 && bulb) { for (const m of motes) { const yy = bulb.cy + bulb.Ro * .4 + m.v * (cvH - bulb.cy), spread = (yy - bulb.cy) * .62, x = bulb.cx + (m.u - .5) * 2 * spread + Math.sin(t / 2600 + m.ph) * 26, y = yy + Math.cos(t / 3100 + m.ph) * 18, a = go * .55 * (1 - m.v) * (.5 + .5 * Math.sin(t / 700 + m.ph * 3)); if (a < .02) continue; c.globalAlpha = a; c.fillStyle = '#FFF1C9'; c.beginPath(); c.arc(x, y, m.s, 0, 7); c.fill(); } c.globalAlpha = 1; }
    const lit = .35 + .65 * go; c.strokeStyle = `rgba(120,95,40,${.5 + .3 * go})`; c.lineWidth = 1.4; c.beginPath(); P.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke();
    P.forEach((q, i) => { const last = i === n - 1, rr = last ? S(7.5, 6.5) : S(3.6, 3.1); const gr = c.createRadialGradient(q.x - rr * .35, q.y - rr * .4, rr * .1, q.x, q.y, rr); gr.addColorStop(0, `rgba(255,248,220,${lit})`); gr.addColorStop(.45, last ? `rgba(255,208,46,${.6 + .4 * lit})` : `rgba(226,186,98,${.55 + .45 * lit})`); gr.addColorStop(1, last ? 'rgba(196,140,10,1)' : 'rgba(150,112,48,1)'); c.fillStyle = gr; c.beginPath(); c.arc(q.x, q.y, rr, 0, 7); c.fill(); });
  }
  T.push((dt, t) => {
    const s = app.scroll, top = du.offsetTop, H = du.offsetHeight, vh = app.vh, inR = s + vh > top && s < top + H; app.inDusk = inR;
    app.duskIn = clamp((s - (top - vh * .7)) / (vh * .95), 0, 1); // the dust flies back in as the room arrives
    if (!inR) { if (app.dbg) { app.dbg = null; app.dark = 0; } anc = null; app.effort = 0; return; }
    const p = clamp((s - top) / Math.max(1, H - vh), 0, 1), A = top + clamp(s - top, 0, H - vh); app.duskP = p; app.anchor = A;
    if (anc !== null && A !== anc && app.active?.id === 'dusk') { crowd.shift(A - anc); you.y += A - anc; } anc = A;
    const off = p > .48, dk = ss(.48, .58, p); if (off !== wasOff) { wasOff = off; stg.classList.toggle('off', off); if (sound.ready) sound.switch(!off); if (off) { offT = t; you.hop = { t: 0, v: 300 }; for (const c of crowd.m) if (c.fix && c.s > .5) c.vq = -4; for (let i = CH.n - 5; i < CH.n; i++) if (CH.q[i]) CH.q[i].y = CH.p[i].y + 22; } }
    app.dark = dk; const mix = (a, b) => Math.round(a + (b - a) * dk), c = `rgb(${mix(239, 16)} ${mix(241, 18)} ${mix(250, 35)})`; app.dbg = c; stg.style.setProperty('--dbg', c);
    if (!bulb || app.active?.id !== 'dusk') { app.effort = 0; return; }
    sizeCv(); const fl = p > .42 && p < .48 ? (Math.sin(t / 37) > .2 ? 1 : .55) : .93 + .07 * Math.sin(t / 90) * Math.sin(t / 37), lt = ss(.72, 1, app.duskIn), go = (1 - dk) * fl * lt; // the light only comes on once the bulb has formed
    stg.style.setProperty('--gx', bulb.cx + 'px'); stg.style.setProperty('--gy', bulb.cy + 'px'); stg.style.setProperty('--go', go.toFixed(3)); stg.style.setProperty('--vg', lt.toFixed(3)); art.style.opacity = lt.toFixed(3);
    CH.top.x = bulb.cx; CH.top.y = bulb.by + 6; const held = p > .15 && p < .48 && you.s > .5 && !(you.dd > .3), hx = you.x, hy = you.y - A - (you.h + you.r * 2.3) * .643;
    if (held && !CH.held) { you.hop = { t: 0, v: 260 }; sound.ready && sound.blip(520, 760, .06, .05); } CH.held = held;
    const pull = held ? ss(.2, .46, p) : 0; app.effort = pull; if (held) { you.sq = Math.max(you.sq, pull * .55); you.lookx = Math.sin(t / 60) * .04 * pull; } else you.lookx = 0;
    stepChain(dt, t, held, hx, hy, go);
  });
  // 4 ---- a minute on stage: a chit, a ring of sixty seconds, and a crowd that notices when you stop
  const tp = $('#topic'), tt = tp.querySelector('span'), go = $('#go'), sv = $('#save'), res = $('#res'), clock = $('#clock'), clip = $('#clip'), cap = $('#cap'); let ti = 0, run = null, me = null, hold2 = false, down2 = false, sec = [], quiet = 0, lv = 0, ln = 0; tt.textContent = TOPICS[0];
  const rb = $('#roll'), AZ = 'abcdefghijklmnopqrstuvwxyz'; let rollT = 0;
  const roll = () => { if (run) return; const from = tt.textContent; ti = (ti + 1 + (Math.random() * (TOPICS.length - 2) | 0)) % TOPICS.length; const to = TOPICS[ti], n = Math.max(from.length, to.length), t0 = performance.now(), id = ++rollT; rb.classList.remove('spin'); void rb.offsetWidth; rb.classList.add('spin');
    const fr = () => { if (id !== rollT) return; const k = Math.min(1, (performance.now() - t0) / 720), done = Math.floor(k * k * n * 1.05); let o = ''; for (let i = 0; i < n; i++) { const c = to[i] ?? ''; o += i < done || c === ' ' ? c : c ? AZ[Math.random() * 26 | 0] : ''; } tt.textContent = o; if (Math.random() < .5) sound.tick(); if (k < 1) requestAnimationFrame(fr); else tt.textContent = to; }; fr(); };
  tp.onclick = roll; rb.onclick = roll;
  const au = new Audio(); au.preload = 'none'; au.src = '/audio/jam.m4a'; let lev = null, lc = -1, ca = 0, mh = null;
  app.arena('min', $('#a-min'), { pin: true, make: R => {
    const r = S(Math.min(30, app.w * .02), 18), c = R.cx, yr = S(r * 1.75, r * 1.6), rr = clamp(R.h * .3, 84, 150), cy = R.y + R.h * .56, y = cy + yr * 1.2 * .643, live = !au.paused, center = { x: c, y };
    const P = F.rows(c, y, S(74, 40), r, { first: rr + S(110, 70), spread: S(1.25, .95), gap: 2.4 }).filter(p => p.x > r && p.x < app.w - r && p.y > R.y + r * 1.4);
    P.forEach(p => { const ax = (rnd() - .5) * 1400, ay = (rnd() - .3) * 600, aw = { x: p.x + ax, y: p.y + ay }; p.look = () => run && quiet > 1.6 ? aw : center; });
    mh = { x: c, y, cy, rr, r }; app.lit = live ? { x: c, y } : null;
    if (live) { const s = { x: c, y, k: 1.55, say: () => ca, look: { x: c, y: y + 600 }, lock: true }; return { pts: [s, ...P], r, home: { x: c + S(230, 118), y: y - 6 }, youR: r * 1.25 }; }
    return { pts: P, r, home: { x: c, y }, youR: yr };
  } });
  // the ring on the floor around you: one tick a second, long when you were loud
  app.floor.push((g, s, now) => {
    if (!mh || app.active?.id !== 'min') return false; const cx = mh.x, cy = mh.cy - s, rx = mh.rr, ry = rx; if (cy < -rx || cy > app.vh + rx) return false;
    for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), q = sec[i], live = run && i === sec.length;
      if (q || live) { const L = 6 + (live ? lv / Math.max(1, ln) : q.lv) * 34 * (q && !q.on ? .3 : 1); g.strokeStyle = q && !q.on ? 'rgb(255 255 255/.28)' : '#FFD02E'; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + c * rx, cy + sn * ry); g.lineTo(cx + c * (rx + L), cy + sn * (ry + L)); g.stroke(); }
      else { const w = run ? .3 : .26 + .5 * Math.max(0, Math.cos(i / 60 * Math.PI * 2 - now / 900)) ** 6; g.fillStyle = `rgb(255 255 255/${w.toFixed(2)})`; g.beginPath(); g.arc(cx + c * rx, cy + sn * ry, 2.6, 0, 7); g.fill(); } }
    if (run && amp > .05) { const k = (now / 520) % 1; for (let j = 0; j < 3; j++) { const q = (k + j / 3) % 1, rad = mh.rr * (.42 + q * .5); g.globalAlpha = (1 - q) * Math.min(1, amp * 2.2) * .7; g.strokeStyle = '#FFD02E'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, rad, -Math.PI * .85, -Math.PI * .15); g.stroke(); } g.globalAlpha = 1; }
    return true;
  });
  // starting brings you, the ring and the clock into view together
  const start = () => { app.lenis?.scrollTo('#a-min', { offset: -S(104, 96), duration: .9 }); run = { t: 0, q: 0, on: 0, n: 0 }; sec = []; lv = 0; ln = 0; quiet = 0; sv.hidden = true; label(go, 'Stop'); go.classList.add('live'); res.textContent = 'Go! Don’t stop talking.'; app.arenas.min.pin = true; tp.disabled = true; };
  const finish = () => { if (!run) return; const t = Math.min(60, run.t); run = null; me?.stop(); me = null; go.classList.remove('live'); label(go, 'Go again'); tp.disabled = false; app.arenas.min.pin = false; clock.textContent = 60; let p = 0, b = 0, c = 0; sec.forEach((s, i) => { if (s.on) { c++; b = Math.max(b, c); } else { if (c && sec.slice(i).some(x => x.on)) p++; c = 0; } }); if (!b) { res.textContent = 'We couldn’t hear you. Move closer to the mic and try again.'; return; } res.textContent = `${t > 59 ? 'A full minute! ' : sec.length + ' seconds. '}${p ? `You paused ${p === 1 ? 'once' : p + ' times'}. ` : 'No pauses at all. '}Longest run: ${b} second${b > 1 ? 's' : ''}.`; sv.hidden = false; crowd.cheer(you.x, you.y, 1.4); for (let i = 0; i < 5; i++) setTimeout(() => sound.talk(.7 + Math.random()), i * 90); sound.pluck(0, .9); setTimeout(() => sound.pluck(3, .7), 140); };
  go.onclick = async () => { if (run) return finish(); if (hold2) return; au.pause(); stop(); try { me = await app.listen(); } catch { hold2 = true; label(go, 'Hold it'); res.textContent = 'No mic here, so hold the button while you speak. Let go to pause.'; return; } start(); };
  go.addEventListener('pointerdown', () => { if (!hold2) return; down2 = true; if (!run) { start(); label(go, 'Keep holding'); } }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down2 = false; });
  clip.onclick = async () => { if (!lev) { const n = sound.ctx.createMediaElementSource(au); n.connect(sound.ctx.destination); lev = app.meter(n, 1.4); } if (au.paused) { finish(); stop(); await au.play(); } else au.pause(); }; au.onplay = au.onpause = () => { clip.classList.toggle('on', !au.paused); app.refresh('min'); if (!au.paused && app.lenis) app.lenis.scrollTo('#a-min', { offset: -app.vh * .2 }); }; au.onended = () => { cap.textContent = ''; lc = -1; crowd.cheer(app.w / 2, you.y, 1.3); };
  T.push((dt, t) => {
    ca = lev && !au.paused ? lev() : 0; if (ca) { const c = CAPS.findLastIndex(c => c[0] <= au.currentTime); if (c !== lc) { lc = c; cap.textContent = CAPS[c]?.[1] || ''; } if (ca > .5 && Math.random() < dt * 5) { const o = crowd.m[1 + Math.random() * 60 | 0]; if (o.s > .5) o.hop = { t: 0, v: 170 }; } }
    if (!run) return; const a = me ? me.level() : down2 ? .4 + .6 * Math.abs(Math.sin(t * .011) * Math.sin(t * .0041)) : 0; amp = Math.max(amp, a); run.t += dt; run.n += dt; lv += a; ln++; if (a > .13) { run.on += dt; quiet = 0; } else quiet += dt; clock.textContent = Math.max(0, Math.ceil(60 - run.t));
    if (run.n >= 1) { sec.push({ on: run.on > .28, lv: Math.min(1, lv / Math.max(1, ln) * 1.6) }); run.n -= 1; run.on = 0; lv = 0; ln = 0; } if (run.t >= 60) finish();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { au.pause(); finish(); stop(); } });
  sv.onclick = async () => {
    const c = document.createElement('canvas'); c.width = c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#101223'; g.fillRect(0, 0, 1200, 1200); await document.fonts.load('700 60px FG'); g.fillStyle = '#fff'; g.font = '700 84px FG'; g.letterSpacing = '-3px'; let l = '', y = 150; for (const w of TOPICS[ti].split(' ')) { if (g.measureText(l + w).width > 1030) { g.fillText(l, 84, y); y += 82; l = ''; } l += w + ' '; } g.fillText(l, 84, y);
    const cx = 600, cy = 650, R = 230; g.lineCap = 'round'; for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI * 2, q = sec[i], L = q ? 14 + q.lv * 120 * (q.on ? 1 : .3) : 0; if (q) { g.strokeStyle = q.on ? '#FFD02E' : 'rgb(255 255 255/.3)'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + L), cy + Math.sin(a) * (R + L)); g.stroke(); } else { g.fillStyle = 'rgb(255 255 255/.3)'; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 6, 0, 7); g.fill(); } }
    g.save(); g.translate(cx, cy + 10); g.scale(.62, .62); g.fillStyle = '#FFD02E'; g.fill(new Path2D('M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z')); g.fillStyle = '#101223'; for (const e of [-42, 42]) { g.beginPath(); g.ellipse(e, -14, 16, 24, 0, 0, 7); g.fill(); } g.restore();
    g.fillStyle = '#fff'; g.letterSpacing = '-1px'; g.font = '700 46px FG'; g.fillText('My minute at InteractUp', 84, 1066); g.font = '500 33px FG'; g.fillText(res.textContent, 84, 1116, 860); const im = new Image(); im.src = '/logo-180.webp'; await im.decode().catch(() => { }); g.beginPath(); g.roundRect(990, 990, 150, 150, 36); g.fill(); g.drawImage(im, 996, 996, 138, 138);
    c.toBlob(async b => { const f = new File([b], 'my-minute-interactup.png', { type: 'image/png' }); if (small() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch { } } save(b, f.name); });
  };

  // 5 ---- find your people: four rooms, and the crowd builds each one
  const tabs = $$('.rooms [role=tab]'), rooms = $$('.room'), lec = $('.lectern'), ids = tabs.map(b => b.id.slice(2)); let room = ids.includes(ME.room) ? ids.indexOf(ME.room) : 0;
  const pickRoom = (i, focus) => { room = i; tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); rooms.forEach((r, k) => r.classList.toggle('on', k === i)); if (focus) tabs[i].focus(); ME.room = ids[i]; keep(); app.relayout(); app.refresh('find'); };
  tabs.forEach((b, i) => { b.onclick = () => { if (room !== i) { pickRoom(i); sound.tick(); } }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pickRoom((i + d + tabs.length) % tabs.length, true); } }; }); pickRoom(room);
  // each room is a picture you can read without words, and the yellow one (you) is always in it, in front
  let rT = 0, RG = null; const CE = .643;
  const SCN = [
    // Stage: you talk into a mic that stands beside you, never in front of your face; the room listens
    R => { const r = S(22, 16), cx = R.cx, fy = R.y + S(112, 86), yr = S(32, 24), A = F.rows(cx, fy, S(34, 18), r, { up: false, first: S(150, 104), spread: S(1, .85), gap: 2.4 }).filter(p => p.y < R.y + R.h - r); A.forEach(p => { p.look = { x: cx, y: fy }; });
      const lw = yr * 1.7; lec.style.setProperty('--lx', (cx - R.x - yr * .98 - lw * .92) + 'px'); lec.style.setProperty('--ly', (fy - R.y) + 'px'); lec.style.setProperty('--lw', lw + 'px');
      RG = { k: 0, you: { x: cx, y: fy }, yr }; return A; },
    // Careers: a staircase; the line stands on it, and you climb one step at a time to the top
    R => { const r = S(21, 15), n = 6, sw = Math.min(S(118, 52), (R.w - 40) / (n + .6)), sh = S(34, 24), x0 = R.cx - n * sw / 2, fy = R.y + R.h - S(26, 20), D = S(30, 20), P = [];
      for (let i = 0; i < n; i++) P.push({ x: x0 + i * sw + sw * .3, y: fy - D * .5, h: (i + 1) * sh / CE, lock: true, look: { x: x0 + n * sw + 300, y: fy - 260 } });
      RG = { k: 1, x0, sw, sh, n, fy, D, t0: performance.now() }; return P; },
    // Startups: a human pyramid builds from the bottom row up, then lifts you to the top
    R => { const r = S(26, 18), base = 5, gy = R.y + R.h - S(34, 26), P = F.pyramid(R.cx, gy, r, base).map(p => { const l = Math.round(p.h / (r * 1.86)); return { ...p, delay: .1 + l * .32, look: { x: R.cx, y: gy - 900 } }; });
      RG = { k: 2, cx: R.cx, gy, top: base * r * 1.86, r, t0: performance.now() }; return P; },
    // Wellbeing: a circle of eleven, and the twelfth seat, at the front, is yours
    R => { const cx = R.cx, cy = R.y + R.h * .5, rad = S(Math.min(170, R.w * .2), 96), P = F.ring(cx, cy, 12, rad).map(p => ({ ...p, k: S(1.15, 1) })); const front = P.reduce((a, p) => p.y > a.y ? p : a); RG = { k: 3, you: { x: front.x, y: front.y }, cx, cy }; return P.filter(p => p !== front); }];
  app.arena('find', $('#a-find'), { make: R => { lec.classList.toggle('on', room === 0); return { pts: SCN[room](R), r: S(23, 16), home: { x: R.cx, y: R.y + R.h - 30 }, youR: S(28, 20) }; },
    homeFn: () => { if (!RG) return null; const now = performance.now();
      if (RG.k === 0 || RG.k === 3) return { ...RG.you, force: true };
      if (RG.k === 1) { const i = Math.min(RG.n - 1, Math.floor(Math.max(0, now - RG.t0 - 500) / 950)); return { x: RG.x0 + i * RG.sw + RG.sw * .72, y: RG.fy - RG.D * .5, h: (i + 1) * RG.sh / CE, force: true }; }
      const up = now - RG.t0 > 2300; return up ? { x: RG.cx, y: RG.gy + 2.5, h: RG.top, force: true } : { x: RG.cx + S(200, 110), y: RG.gy, force: true }; } });
  // the floor of each room: the stairs, the stage riser, the circle's rug; and you, talking (no shadows on the stairs: they would land on the step faces as grey blobs)
  app.floor.push((g, s, now) => {
    if (!RG || app.active?.id !== 'find') return false; g.save();
    if (RG.k === 1) { const { x0, sw, sh, n, fy, D } = RG; for (let i = 0; i < n; i++) { const x = x0 + i * sw, U = (i + 1) * sh, y = fy - s; g.fillStyle = '#dfe4f7'; g.beginPath(); g.moveTo(x, y - U); g.lineTo(x + sw, y - U); g.lineTo(x + sw, y - U - D); g.lineTo(x, y - U - D); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x, y - U, sw, U); g.fillStyle = 'rgb(16 18 35/.06)'; g.fillRect(x + sw - 3, y - U, 3, U); } }
    if (RG.k === 0) { const { x, y } = RG.you, yy = y - s; g.fillStyle = 'rgb(16 18 35/.08)'; g.beginPath(); g.ellipse(x, yy + 4, RG.yr * 2.4, RG.yr * .7, 0, 0, 7); g.fill(); const m = you.mo || 0, hy = yy - RG.yr * 1.6 * CE * 1.4; g.strokeStyle = '#2A5CFF'; g.lineCap = 'round'; for (let j = 0; j < 3; j++) { const q = ((now / 380) + j / 3) % 1; g.globalAlpha = (1 - q) * (.35 + m); g.lineWidth = 3; g.beginPath(); g.arc(x + RG.yr * .9, hy, RG.yr * (.5 + q * .9), -.7, .7); g.stroke(); } }
    if (RG.k === 3) { g.fillStyle = 'rgb(42 92 255/.08)'; g.beginPath(); g.ellipse(RG.cx, RG.cy - s, S(Math.min(170, app.w * .2), 96) * 1.25, S(Math.min(170, app.w * .2), 96) * 1.25 * .766, 0, 0, 7); g.fill(); }
    g.restore(); return true;
  });
  T.push((dt, t) => { const on = app.active?.id === 'find'; app.noShadow = on && RG?.k === 1; app.mouth = on && RG?.k === 0 ? .2 + .55 * Math.abs(Math.sin(t / 130) * Math.sin(t / 310)) : 0;
    if (on && RG?.k === 2 && !RG.cheer && performance.now() - RG.t0 > 2900) { RG.cheer = 1; crowd.cheer(RG.cx, RG.gy, .7); sound.ready && sound.pluck(3, .5); }
    if (on && RG?.k === 1 && !RG.cheer && performance.now() - RG.t0 > 500 + 950 * RG.n) { RG.cheer = 1; crowd.cheer(you.x, you.y, .6); sound.ready && sound.pluck(2, .5); } });

  // 6 ---- the rally: every competition is a sign, held up by the people who entered it
  const field = $('#field'); let items = [], SG = [], per = 10, hotS = -1, idle = 2;
  const CALI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 12.6v4.2M9.9 14.7h4.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>', zt = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), cut = s => s.length > 40 ? s.slice(0, s.lastIndexOf(' ', 38)) + '…' : s, sr = () => S(17, 12), dims = (n, W, r) => { const a = n * r * r * 5.5, w = Math.min(W - r * 2.4, Math.max(r * 3, Math.sqrt(a) * 1.75)); return { w, h: Math.max(6, a / w * .766 - r * .6) }; };
  const sizeStands = () => { const r = sr(); [...field.children].forEach((p, i) => { const d = dims(Math.max(1, Math.ceil(items[i].regs / per)), p.offsetWidth, r), H = r * 2 + 22 + d.h + r * .7; p.querySelector('.stand').style.setProperty('--h', H.toFixed(0) + 'px'); p.querySelector('.pole').style.height = (p.querySelector('.sg').offsetHeight - 60 + r * 2 + 22 + d.h * .62).toFixed(0) + 'px'; }); }; addEventListener('resize', () => items.length && field.children.length && sizeStands());
  const fill = d => {
    const now = Date.now(); items = d.items.filter(i => Date.parse(i.closes) > now).sort((a, b) => b.regs - a.regs).slice(0, 9); $('#asof').textContent = `${inr(d.regs)} sign-ups on InteractUp’s Unstop page so far. Checked ${now - Date.parse(d.at) < 36e5 ? 'just now' : day(d.at)}.`;
    per = S(10, 20); while (items.reduce((a, i) => a + Math.max(1, Math.ceil(i.regs / per)), 0) > crowd.N - 10 && per < 200) per = { 10: 20, 20: 50, 50: 100, 100: 200 }[per];
    field.innerHTML = items.map(i => { const n = Math.max(1, Math.ceil(i.regs / per)), w = Math.max(232, n * 5.400), left = Math.ceil((Date.parse(i.closes) - now) / 864e5); const nm = (SHORT[i.id] || cut(i.title)).replace(/\.$/, ''), gc = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Last day: ' + nm) + '&dates=' + zt(Date.parse(i.closes) - 36e5) + '/' + zt(Date.parse(i.closes)) + '&details=' + encodeURIComponent('Enter on Unstop: ' + i.url);
      return `<div class="plot" style="--g:${n};--bw:${w.toFixed(0)}px"><div class="pole"></div><div class="sg" data-ob><div class="sign"><a class="go" href="${esc(i.url)}" aria-label="${esc(i.title)}. ${inr(i.regs)} signed up. Closes ${day(i.closes)}."><b>${esc(nm)}</b><span>${i.cash ? `₹${inr(i.cash)} on offer. ` : ''}${inr(i.regs)} signed up.</span></a><em><span>${left > 1 ? left + ' days left' : 'Last day'}</span><a class="rem" href="${esc(gc)}" aria-label="Remind me on Google Calendar: ${esc(nm)}" title="Remind me on Google Calendar">${CALI}</a><i aria-hidden="true">Enter</i></em></div></div><div class="stand"></div></div>`; }).join(''); sizeStands();
    SG = [...field.children].map((p, i) => { const o = { p, s: p.querySelector('.sign'), k: p.querySelector('.pole'), st: p.querySelector('.stand'), y: 170, v: 0, a: 0, va: 0, t: [-1.3, 1, -.8, 1.4, -1.1, .8, -1.4, 1.2][i % 8] }; const on = () => { hotS = i; o.v = -260; const b = box(o.st); for (const c of crowd.m) if (c.s > .5 && c !== you && c.x > b.x && c.x < b.x + b.w && c.y > b.y && c.y < b.y + b.h + 30) c.hop = { t: Math.random() * .22, v: 190 + Math.random() * 230 }; sound.ready && sound.talk(.8 + i * .07); }; o.hi = on; o.s.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { on(); o.mine = true; } }); o.s.addEventListener('focusin', () => { on(); o.mine = true; }); const offS = () => { if (hotS === i) hotS = -1; o.mine = false; }; o.s.addEventListener('pointerleave', offS); o.s.addEventListener('focusout', offS); return o; }); app.relayout();
  };
  app.first = [fetch('/open.json').then(r => r.json()).then(d => { if (!items.length) fill(d); }).catch(() => { })]; fetch('/api/open').then(r => r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null).then(d => d?.items && fill(d)).catch(() => { });
  const gz = { x: 0, y: 0 };
  // hover a sign and the yellow one runs in and joins the people holding it
  app.arena('open', field, { make: R => { const r = sr(), pts = []; SG.forEach((o, i) => { const b = box(o.st), n = Math.max(1, Math.ceil(items[i].regs / per)), { w, h } = dims(n, b.w, r); F.mob({ x: b.cx - w / 2, y: b.y + r * 2 + 22, w, h }, n, r, { s: i + 2 }).forEach(p => pts.push(p)); }); return { pts, r, look: () => hotS >= 0 && SG[hotS] ? (gz.x = box(SG[hotS].p).cx, gz.y = box(SG[hotS].p).y - 60, gz) : you, home: { x: R.x + S(app.w * .05, 26), y: R.y + R.h - 4 }, youR: r * 1.5 }; },
    homeFn: () => { const o = hotS >= 0 && SG[hotS]; if (!o || !o.mine) return null; const b = box(o.st); return { x: b.cx + b.w * .18, y: b.y + b.h - 6, force: true }; } });
  T.push((dt, t) => {
    if (!SG.length) return; const R = app.arenas.open.R; if (!R || R.y > app.scroll + app.vh * 1.3 || R.y + R.h < app.scroll - 200) return; idle -= dt; if (idle < 0 && app.active?.id === 'open' && hotS < 0) { idle = 1.6 + Math.random() * 1.8; const i = Math.random() * SG.length | 0; SG[i].hi(); hotS = -1; }
    SG.forEach((o, i) => { const top = R.y + o.p.offsetTop, upv = app.reduced ? 1 : Math.max(0, Math.min(1, (app.scroll + app.vh * .98 - top) / (app.vh * .34))), T = (1 - upv) ** 2 * 190 - (hotS === i ? 16 : 0); o.v += ((T - o.y) * 120 - o.v * 12) * dt; o.y += o.v * dt; const ta = (hotS === i ? 0 : o.t) + Math.sin(t / 900 + i * 1.7) * (app.reduced ? 0 : .6) - Math.max(-1.6, Math.min(1.6, app.vel * .0006)) * (i % 2 ? 1 : -1); o.va += ((ta - o.a) * 70 - o.va * 6) * dt; o.a += o.va * dt; const m = `translate3d(0,${o.y.toFixed(1)}px,0) rotate(${o.a.toFixed(2)}deg)`; o.s.style.transform = m; o.k.style.transform = m; });
  });
  $('#ics').onclick = () => {
    const z = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), tx = s => s.replace(/[,;\\]/g, m => '\\' + m), now = z(Date.now()), ev = items.map(i => ['BEGIN:VEVENT', `UID:${i.id}@interactup.in`, `DTSTAMP:${now}`, `DTSTART:${z(Date.parse(i.closes) - 36e5)}`, `DTEND:${z(i.closes)}`, `SUMMARY:${tx('Last day: ' + (SHORT[i.id] || i.title))}`, `DESCRIPTION:${tx('Enter on Unstop: ' + i.url)}`, `URL:${i.url}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Closes tomorrow', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    save(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InteractUp//Competition last days//EN', 'X-WR-CALNAME:InteractUp competitions', ...ev, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }), 'interactup-competitions.ics'); label($('#ics'), 'Downloaded'); sound.pop(1);
  };

  // 7 ---- the committee
  const mask = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-143 -127 286 265" preserveAspectRatio="none"><path d="M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z"/></svg>')}")`; document.documentElement.style.setProperty('--bm', mask);
  const WB = ['nishita', 'ananya'];
  $('#faces').innerHTML = PEOPLE.map(([f, n, r, q]) => `<button class="fc"><span class="bu">${f ? `<img class="${WB.includes(f) ? 'wb' : ''}" loading="lazy" decoding="async" src="/people/${f}.webp" alt="">` : `<span class="ini" aria-hidden="true">${n[0]}</span>`}</span><strong>${n}</strong><small><span class="ro">${r}</span><span class="q">${q}</span></small></button>`).join(''); $$('.fc').forEach((b, i) => { b.onclick = () => { const on = !b.classList.contains('on'); $$('.fc.on').forEach(x => x.classList.remove('on')); b.classList.toggle('on', on); if (on) sound.talk(.7 + (i % 5) * .16); }; });

  // 8 ---- the batch and the trip
  const st = $('#st'), dz = $('#days'), tv = ME.trip || {}; let kids = clamp(+tv.k || 40, 20, 200), days = clamp(+tv.d || 3, 2, 7), sum = 0, trip = null; st.value = kids; dz.innerHTML = [2, 3, 4, 5, 6, 7].map(d => `<button type="button" aria-pressed="${d === days}" aria-label="${d} days">${d}</button>`).join('');
  app.arena('col', $('#a-col'), { make: R => { const n = kids, W = R.w - S(40, 20), H = (R.h - 60) / .766; let r = Math.min(S(30, 22), Math.sqrt(W * H / n) / 2.5); const per = Math.max(2, Math.floor(H / (r * 2.45))), cols = Math.ceil(n / per); r = Math.min(r, W / cols / 2.3); const dx = Math.min(r * 2.7, W / cols), x0 = R.x + (R.w - cols * dx) / 2 + dx / 2, hh = per * r * 2.4 * .766, y0 = R.y + (R.h - hh) / 2 + r * 1.9, home = { x: Math.min(app.w - r * 2.4, R.x + R.w - r * 1.6), y: R.y + R.h - r }; return { pts: Array.from({ length: n }, (_, i) => ({ x: x0 + (cols - 1 - (i / per | 0)) * dx, y: y0 + (i % per) * r * 2.4 * .766, k: 1, look: { x: R.x + R.w * 1.6, y: R.cy } })), r, home, youR: Math.max(r * 1.4, S(26, 20)) }; } });
  const setDays = d => { days = d; total(); trip?.set(days, kids); for (const o of crowd.m) if (o.s > .5 && app.active?.id === 'col') o.hop = { t: Math.random() * .2, v: 190 }; };
  const total = () => { $('#nst').textContent = kids; $('#nd').textContent = days; st.style.setProperty('--v', (kids - 20) / 180 * 100 + '%'); [...dz.children].forEach((b, i) => b.setAttribute('aria-pressed', i + 2 === days)); ME.trip = { k: kids, d: days }; keep(); $('#qsend').href = 'https://wa.me/918383848516?text=' + encodeURIComponent(`Hi InteractUp team, we are from a college and want to plan a New Delhi immersion for ${kids} students over ${days} days. Your site shows a starting price of ₹${inr(kids * days * 3000)}. Please send us a proposal.`); };
  st.oninput = () => { const k = +st.value; if (k > kids) sound.pop(.7 + k / 300); else sound.blip(400, 260, .05, .08); kids = k; total(); trip?.set(days, kids); app.refresh('col'); }; [...dz.children].forEach((b, i) => { b.onclick = () => { setDays(i + 2); sound.pluck(i % 4, .4); }; }); total();
  import('./trip.js').then(({ tripMap }) => { trip = tripMap($('#tripmap'), { stops: STOPS.slice(0, 6), finale: 'Grand finale, awards', onAdd: d => setDays(clamp(d, 2, 7)), onHit: d => { if (sound.ready) sound.pop(.8 + d * .12); } }); trip.set(days, kids); app.relayout(); }).catch(() => { });
  T.push(dt => { const t = kids * days * 3000; if (Math.abs(t - sum) > 1) { sum += (t - sum) * Math.min(1, dt * 10); if (Math.abs(t - sum) < 600) sum = t; $('#sum').textContent = '₹' + inr(Math.round(sum / 1000) * 1000); } });

  // 9 ---- they get into shape
  const NEED = [['Mystery audit', 'a mystery audit of our stores', (g, w, h, u) => { const x = w / 2 - u * .15, y = h / 2 - u * .17; g.lineWidth = u * .1; g.beginPath(); g.arc(x, y, u * .24, 0, 7); g.stroke(); g.lineCap = 'round'; g.lineWidth = u * .15; g.beginPath(); g.moveTo(x + u * .24, y + u * .24); g.lineTo(x + u * .6, y + u * .6); g.stroke(); }], ['Fixed asset audit', 'a fixed asset audit', (g, w, h, u) => { const bw = u * .62, bh = u * .74, x = w / 2 - bw / 2, y = h / 2 - bh * .55; g.fillRect(x, y + u * .12, bw, bh - u * .12); g.beginPath(); g.moveTo(x - u * .06, y + u * .14); g.lineTo(w / 2, y - u * .12); g.lineTo(x + bw + u * .06, y + u * .14); g.fill(); g.clearRect(w / 2 - u * .08, y + bh - u * .26, u * .16, u * .26); }], ['Stock audit', 'a stock audit', (g, w, h, u) => { const s = u * .46; g.fillRect(w / 2 - s - u * .03, h / 2 + u * .02, s, s * .8); g.fillRect(w / 2 + u * .03, h / 2 + u * .02, s, s * .8); g.fillRect(w / 2 - s / 2, h / 2 - s * .8 - u * .04, s, s * .8); }], ['Market research', 'market and youth research', (g, w, h, u) => { [.26, .48, .7, .94].forEach((k, i) => g.fillRect(w / 2 - u * .5 + i * u * .27, h / 2 + u * .46 - u * k, u * .19, u * k)); }], ['Campus activation', 'campus activations', (g, w, h, u) => { g.fillRect(w / 2 - u * .36, h / 2 - u * .47, u * .13, u * .96); g.beginPath(); g.moveTo(w / 2 - u * .2, h / 2 - u * .47); g.lineTo(w / 2 + u * .48, h / 2 - u * .2); g.lineTo(w / 2 - u * .2, h / 2 + u * .1); g.fill(); }], ['A competition', 'a managed competition', (g, w, h, u) => { g.beginPath(); g.moveTo(w / 2 - u * .27, h / 2 - u * .46); g.lineTo(w / 2 + u * .27, h / 2 - u * .46); g.quadraticCurveTo(w / 2 + u * .27, h / 2 + u * .1, w / 2, h / 2 + u * .12); g.quadraticCurveTo(w / 2 - u * .27, h / 2 + u * .1, w / 2 - u * .27, h / 2 - u * .46); g.fill(); g.lineWidth = u * .09; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * u * .3, h / 2 - u * .27, u * .14, 0, 7); g.stroke(); } g.fillRect(w / 2 - u * .06, h / 2 + u * .08, u * .12, u * .24); g.fillRect(w / 2 - u * .24, h / 2 + u * .32, u * .48, u * .14); }]];
  let need = 0; const city = new Set(), list_ = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1); const DONE = [0, 1, 2]; // their site lists these three as past live projects
  $('#needs').innerHTML = NEED.map(([n], i) => `<button type="button" aria-pressed="${!i}">${n}${DONE.includes(i) ? '<small>Done before</small>' : ''}</button>`).join(''); $('#cities').innerHTML = CITIES.map(n => `<button type="button" aria-pressed="false">${n}</button>`).join('');
  const brief = () => { const K = [...city].sort().map(i => CITIES[i].replace('Smaller', 'smaller')), t = `We want ${NEED[need][1]}${K.length ? ' in ' + list_(K) : ''}, run by InteractUp students.`; $('#brief').textContent = t; $('#bsend').href = 'https://wa.me/918383848516?text=' + encodeURIComponent('Hi InteractUp team, we are a company. ' + t); };
  [...$('#needs').children].forEach((b, i) => { b.onclick = () => { need = i; [...$('#needs').children].forEach((c, k) => c.setAttribute('aria-pressed', k === i)); brief(); app.refresh('com'); sound.pluck(i % 4, .6); }; }); [...$('#cities').children].forEach((b, i) => { b.onclick = () => { city.has(i) ? city.delete(i) : city.add(i); b.setAttribute('aria-pressed', city.has(i)); brief(); sound.pop(.9); }; }); brief();
  app.arena('com', $('#a-com'), { make: R => { const p = F.shape({ x: R.x, y: R.y + 46, w: R.w, h: R.h - 52 }, S(150, 110), (g, w, h) => NEED[need][2](g, w, h, Math.min(w, h * 1.02))); return { pts: p, r: p.r, home: { x: R.cx + S(Math.min(R.w, R.h) * .5 + 130, -R.w * .5 + 34), y: R.y + R.h * .95 }, youR: Math.max(22, p.r * 1.3) }; } });

  // how it goes: follow the yellow one
  const steps = $$('.steps li'), hr = () => S(25, 12); let st8 = 0, hw0 = 0, hwOn = false; T.push(() => { const on = app.active?.id === 'how'; if (on && !hwOn) { hw0 = performance.now() + 500; st8 = 0; } hwOn = on; });
  const spots = R => { const r = hr(), y = R.y + R.h - 26, cx = small() ? [0, 1, 2, 3].map(i => R.x + R.w * (.125 + i * .25)) : steps.map(l => box(l).cx); return { r, y, cx }; };
  app.arena('how', $('#a-how'), { pin: true, make: R => { const { r, y, cx } = spots(R), P = []; P.push({ x: cx[0] - r * 1.5, y, k: 1, look: { x: cx[0] + 60, y: y + 60 } }); F.ring(cx[1], y - r * 1.6, 6, r * 2.6).slice(0, 5).forEach(p => P.push({ ...p, k: .9 })); F.rows(cx[2], y, 8, r * .88, { first: r * 3.4, spread: .95 }).forEach(p => P.push({ ...p, k: 1, look: { x: cx[2], y } })); F.pyramid(cx[3], y - 4, r, 3).slice(0, 5).forEach(p => P.push(p)); return { pts: P, r, home: { x: cx[0] + r * 1.6, y }, youR: r * 1.12 }; }, homeFn: () => { const R = app.arenas.how.R, { r, y, cx } = spots(R), q = [0, 1, 2, 3, 3, 3][Math.floor((performance.now() - hw0) / 1500) % 6] ?? 0; if (q !== st8) { st8 = q; sound.ready && sound.pluck(q, .4); if (q === 3) for (const c of crowd.m) if (c.s > .5) c.hop = { t: Math.random() * .3 + .25, v: 260 }; } const a = 5 / 6 * 6.2832; return [{ x: cx[0] + r * 1.6, y }, { x: cx[1] + Math.cos(a) * r * 2.6, y: y - r * 1.6 + Math.sin(a) * r * 2.6 * .766 }, { x: cx[2], y }, { x: cx[3], y: y - 3, h: r * 1.86 * 2 }][app.reduced ? 3 : q]; } });

  // five people have a question: each one stands under the question they asked
  const asks = $('#asks'); asks.innerHTML = FAQ.map(([q, a]) => `<button class="ask" aria-expanded="false"><b>${q}</b><span><i>${a}</i></span></button>`).join(''); const AB = [...asks.children]; let ask = -1; const ax = i => app.w / 2 + (i - 2) * S(Math.min(199, app.w * .13), app.w * .19);
  AB.forEach((b, i) => { const hop = () => { const c = crowd.m.find(m => m.ask === i && m.on); if (c) c.hop = { t: 0, v: 430 }; }; b.addEventListener('pointerenter', e => e.pointerType !== 'touch' && hop()); b.onclick = () => { ask = ask === i ? -1 : i; AB.forEach((c, k) => c.setAttribute('aria-expanded', k === ask)); hop(); sound.talk(.8 + i * .12); setTimeout(app.relayout, 60); setTimeout(app.relayout, 420); }; });
  app.arena('faq', $('#a-faq'), { make: R => { const r = S(31, 21), y = R.y + r * 3.1, A = AB.map((b, i) => { const bb = box(b), x = clamp(small() ? ax(i) : bb.cx, r * 1.6, app.w - r * 1.6); b.style.setProperty('--tx', clamp(x - bb.x, 34, bb.w - 34).toFixed(0) + 'px'); return { x, y: y + (i % 2) * r * .9, k: 1.25, say: () => ask === i ? .3 + .5 * Math.abs(Math.sin(performance.now() / 110)) : .25, look: { x: app.w / 2, y: R.y + 900 } }; }), P = F.mob({ x: -r, y: y + r * 2, w: app.w + 2 * r, h: R.y + R.h - y - r * 2.2 }, S(44, 22), r, { s: 9 }); P.forEach(p => { p.look = () => ask >= 0 ? A[ask] : you; }); setTimeout(() => { crowd.m.forEach(m => { m.ask = undefined; }); A.forEach((a, i) => { let b = null, q = 1e9; for (const m of crowd.m) if (m.on && m !== you) { const d = Math.hypot(m.tx - a.x, m.ty - a.y); if (d < q) { q = d; b = m; } } if (b) b.ask = i; }); }, 30); return { pts: [...A, ...P], r, home: { x: app.w * .5, y: R.y + R.h - 20 }, youR: r * 1.2 }; } });
  T.push(dt => { if (app.active?.id === 'faq' && ask < 0 && Math.random() < dt * .55) { const i = Math.random() * 5 | 0, c = crowd.m.find(m => m.ask === i && m.on); if (c) c.hop = { t: 0, v: 340 }; } });

  // 10 ---- they spell it, and they will remember it
  let word = 'HELLO'; app.arena('end', $('#a-end'), { make: R => { const pad = S(app.w * .06, 18), p = F.shape({ x: R.x + pad, y: R.y + 20, w: R.w - pad * 2, h: R.h - 40 }, crowd.N - 2, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let f = h * 1.1; const set = () => { g.font = `${S(700, 560)} ${f}px FG`; g.letterSpacing = f * S(.04, .1) + 'px'; }; set(); const m = g.measureText(word).width; if (m > w) { f *= w / m; set(); } g.fillText(word, w / 2, h / 2 + f * .35); }, { min: S(8, 5), cap: 30 }); return { pts: p, r: p.r * S(1, .9), home: { x: R.cx + Math.min(R.w * .42, 520), y: R.y + R.h - 6 }, youR: S(34, 24) }; } });
  $('#say').onsubmit = e => { e.preventDefault(); const raw = $('#word').value.trim(); word = (raw || 'HELLO').toUpperCase().slice(0, 10); if (raw && /^[\p{L} ]{1,12}$/u.test(raw)) { ME.name = raw[0].toUpperCase() + raw.slice(1).toLowerCase(); keep(); } sound.unlock(); app.refresh('end'); for (let i = 0; i < 6; i++) setTimeout(() => sound.pop(.6 + Math.random() * .8), i * 60); setTimeout(() => { crowd.cheer(app.w / 2, app.arenas.end.R.cy, 1.1); for (let i = 0; i < 4; i++) setTimeout(() => sound.talk(.7 + Math.random() * .8), i * 110); }, 1500); if (small()) $('#word').blur(); };
  return (dt, t) => { amp = 0; for (const f of T) f(dt, t); return amp; };
}
