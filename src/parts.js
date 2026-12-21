// Each section: its words, its controls, and where its crowd stands.
import { CAPS, TOPICS, PEOPLE, POSTERS, STOPS, NEEDS, CITIES, SHORT, FAQ } from './data/content.js'; import BLUR from './data/blur.json';
import { clean } from './feed.js'; import { tab, saveTab, done } from './state.js';
const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), SE = .766;
const ph = f => { const [w, h, b] = BLUR[f]; return `width="${w}" height="${h}" style="background-image:url(data:image/webp;base64,${b})"`; }; // blurred stand-in until the real one is here
const inr = n => new Intl.NumberFormat('en-IN').format(n), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const day = s => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wait = ms => new Promise(r => setTimeout(r, ms));
const WA = 'https://wa.me/918383848516?text=';

export function parts(app) {
  const { $, $$, sound, crowd, small, forms: F, box, ME, keep, reduced } = app, T = [], S = (a, b) => small() ? b : a; let amp = 0;
  const you = id => crowd.cast(id).you, label = (b, t) => { (b.querySelector('.tx') || b).textContent = t; app.relayout(); };
  const save = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const remember = (k, v) => { tab[k] = v; saveTab(); };

  // one microphone at a time: a second tap while the browser is still asking does nothing, and an answer that comes too late is closed again
  let asking = 0, askN = 0; const askMic = async () => { const id = asking = ++askN; try { const m = await app.listen(); if (document.hidden || asking !== id) { m.stop(); return null; } return m; } finally { if (asking === id) asking = 0; } };
  // no microphone: the button is held down instead, with a finger, the mouse, Space or Enter
  const holdable = (b, on, off) => { let h = false; const dn = () => { if (!h) { h = true; on(); } }, up = () => { if (h) { h = false; off(); } }; b.classList.add('hold'); b.addEventListener('pointerdown', dn); b.addEventListener('contextmenu', e => e.preventDefault()); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, up); b.addEventListener('blur', up); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) dn(); } }); b.addEventListener('keyup', up); };

  // 0 ---- loading: they turn up around the logo, one after another. The same people then walk to their places in the hero.
  app.loadCrowd = () => { const r = S(27, 19), c = { x: app.w / 2, y: app.vh / 2 + r }, a = Math.min(app.w * .42, 250), P = F.mob({ x: 0, y: r * 2, w: app.w, h: app.vh }, S(120, 54), r, { s: 4, clear: (x, y) => ((x - c.x) / (a + r * 2)) ** 2 + ((y - c.y) / (a * .92 + r * 2)) ** 2 < 1 }); P.sort((p, q) => hyp(p.x - c.x, p.y - c.y) - hyp(q.x - c.x, q.y - c.y)); crowd.form('hero', P, { r, look: { x: c.x, y: c.y + 40 }, stagger: .3 }); };

  // 1 ---- everyone is looking. On the first visit the hero holds still for a moment and the crowd crumbles to dust as you scroll. After that they simply stand there.
  let hM = null, hAnc = null;
  app.arena('hero', $('#top'), { stagger: .5, reach: 2600, make: () => {
    const R = box($('#a-hero')), r = S(Math.max(27, Math.min(40, app.w * .0245)), 23), home = small() ? { x: R.w * .5, y: R.y + R.h - 128 } : { x: R.w * .69, y: R.y + R.h * .56 }, t = box($('.ht')), b = box($('#micnote')), kx = t.x + t.w + r * 1.6, ky = b.y + b.h + r * 2.6;
    const clear = (x, y) => crowd.blocked(x, y, r * 1.2) || y < R.y + r * 2.6 + 18 || (x < kx + r * .9 * (1 + Math.sin(y * .021)) && (y < ky || R.y + R.h - ky < r * 5.5)) || y < R.y + r * (4 + Math.sin(x * .0127) * 1.1); // nobody stands on, above or left of the words
    hM = { A: app.pinA || 0, home, kx, ky, R }; hAnc = null;
    return { pts: F.mob({ x: -r, y: R.y, w: R.w + 2 * r, h: R.h - r * .5 }, S(230, 74), r, { clear }).map(p => ({ ...p, fix: true })), r, youR: r * 1.5 };
  }, keepFn: () => hM && { x: hM.kx, y: hM.ky + (app.pinA || 0) - hM.A },
  homeFn: () => { if (!hM) return null; const P = app.heroP || 0, h = { x: hM.home.x, y: hM.home.y + (app.pinA || 0) - hM.A }; return P < .08 ? h : { ...h, force: true }; } });
  crowd.cast('hero').disFn = o => { const P = app.heroP || 0; if (P <= 0) return 0; const s = o === you('hero') ? .6 : .03 + clamp((o.y - (app.pinA || 0) - 96) / app.vh, 0, 1) * .3 + o.ph / 6.3 * .22; return clamp((P - s) / .38, 0, 1); };
  let dust = 0; // once they are all dust the scene has played; turn back and they gather again, once, and stay
  T.push(dt => {
    const pl = app.pinLen || 0, s = app.scroll, A = clamp(s, 0, pl); if (app.ready && pl && !tab.done.hero && s >= pl) { done('hero'); dust = 1; }
    if (dust) { if (s > pl + app.vh * .96) dust = 0; else if (s < pl || app.vel < -40 || dust < 1) dust = Math.max(0, dust - dt / .6); } app.heroP = tab.done.hero ? dust : pl ? clamp(s / pl, 0, 1) : 0;
    if (hAnc !== null && A !== hAnc) { crowd.shift('hero', A - hAnc); you('hero').y += A - hAnc; } hAnc = A;
  });
  let ear = null, hold = false, down = false, bab = 0; const mic = $('#mic'), note = $('#micnote');
  const stop = () => { if (!mic) return; ear?.stop(); ear = null; mic.classList.remove('live'); label(mic, 'Say something'); note.textContent = 'You’re the yellow one. Talk and watch them react. Nothing is recorded.'; };
  if (mic) {
    mic.onclick = async () => { sound.unlock(); if (hold || asking) return; if (ear) return stop(); note.textContent = 'Allow the microphone, then say your name.'; try { ear = await askMic(); if (!ear) return stop(); mic.classList.add('live'); label(mic, 'Stop listening'); note.textContent = 'Say your name. Louder!'; bab = .5; } catch { hold = true; label(mic, 'Hold'); note.textContent = 'No mic here, so hold the button instead.'; holdable(mic, () => { down = true; }, () => { down = false; }); } };
  }
  T.push((dt, t) => { if (ear && app.scroll > app.vh * .9) stop(); let a = ear ? ear.level() : 0; if (down) a = .45 + .55 * Math.abs(Math.sin(t * .013) * Math.sin(t * .0053)); if (bab > 0) { bab -= dt; a = Math.max(a, .4 + .5 * Math.abs(Math.sin(t * .017))); } amp = Math.max(amp, a); });

  // 2 ---- posters: a wall you can drag with a mouse, swipe on a phone, or move with the arrow keys
  const ps = $('#posters'), tr = ps.querySelector('.track'), card = ([f, n, r], dup) => `<figure${dup ? ' aria-hidden="true"' : ''}><span class="im"><img loading="lazy" decoding="async" ${ph(f)} src="/posters/${f}.webp" alt="${dup ? '' : 'Poster: ' + n}" draggable="false"></span><figcaption><b>${n}</b>${r}</figcaption></figure>`;
  let wall = null; const hang = () => {
    wall?.off(); wall = null; tr.style.transform = ''; ps.scrollLeft = 0; tr.innerHTML = POSTERS.map(p => card(p)).join(''); if (small()) return;
    tr.insertAdjacentHTML('beforeend', POSTERS.map(p => card(p, 1)).join('')); const ac = new AbortController(), on = (el, n, f, o) => el.addEventListener(n, f, { signal: ac.signal, ...o });
    let off = tab.wall || 0, spd = 0, setW = 0, drag = null, tf = ''; const keepW = () => setW && remember('wall', Math.round(((off % setW) + setW) % setW));
    const measureW = () => { const a = tr.children[0], b = tr.children[POSTERS.length]; setW = b ? b.offsetLeft - a.offsetLeft : 0; if (setW && tab.wall == null && !off) off = setW - ps.clientWidth * .075; }; /* the first poster starts clear of the faded edge */ measureW(); const ro = new ResizeObserver(measureW); ro.observe(tr);
    on(ps, 'pointerdown', e => { drag = { v: 0, lx: e.clientX }; ps.classList.add('dr'); });
    on(window, 'pointermove', e => { if (!drag) return; const d = e.clientX - drag.lx; drag.lx = e.clientX; drag.v = drag.v * .5 + d * .5; off -= d; });
    const up = () => { if (!drag) return; spd = -drag.v * 60; if (!spd) keepW(); drag = null; ps.classList.remove('dr'); }; on(window, 'pointerup', up); on(window, 'pointercancel', up);
    on(ps, 'keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); spd = d * 1400; } });
    on(ps, 'wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); off += e.deltaX; } }, { passive: false });
    wall = { off() { ac.abort(); ro.disconnect(); ps.classList.remove('dr'); }, step(dt) { if (!setW) return; if (!drag && spd) { off += spd * dt; spd -= spd * Math.min(1, dt * 2.2); if (Math.abs(spd) < 4) { spd = 0; keepW(); } } off = ((off % setW) + setW) % setW; const m = `translate3d(${(-off).toFixed(1)}px,0,0)`; if (m !== tf) { tf = m; tr.style.transform = m; } } };
  };
  hang(); matchMedia('(max-width:760px)').addEventListener('change', () => { hang(); app.relayout(); }); T.push(dt => wall?.step(dt));

  // 3 ---- a minute on stage. The first time you get here the yellow one pulls the lamp's cord and the room goes dark. It stays dark.
  const sec_ = $('#minute'), stg = $('#a-min'), topic = $('#topic'), rb = $('#roll'), go = $('#go'), sv = $('#save'), res = $('#res'), clock = $('#clock'), clip = $('#clip'), HINT = res.textContent;
  let ti = clamp(tab.topic, 0, TOPICS.length - 1), run = null, last = null, mc = null, hold2 = false, down2 = false, sec = [], quiet = 0, lv = 0, ln = 0, rollT = 0; topic.textContent = TOPICS[ti];
  const AZ = 'abcdefghijklmnopqrstuvwxyz';
  rb.onclick = () => { if (run || asking) return; if (sec.length) { sec = []; sv.hidden = true; res.textContent = HINT; label(go, hold2 ? 'Hold it' : 'Start now'); } sound.play('dice', .85, .95 + Math.random() * .1); const from = topic.textContent; ti = (ti + 1 + (Math.random() * (TOPICS.length - 2) | 0)) % TOPICS.length; remember('topic', ti); const to = TOPICS[ti], n = Math.max(from.length, to.length), t0 = performance.now(), id = ++rollT; rb.classList.remove('spin'); void rb.offsetWidth; rb.classList.add('spin');
    $('#topicsr').textContent = 'New topic: ' + to; if (reduced) { topic.textContent = to; return; }
    const fr = () => { if (id !== rollT) return; const k = Math.min(1, (performance.now() - t0) / 640), d = Math.floor(k * k * n * 1.05); let o = ''; for (let i = 0; i < to.length; i++) o += i < d || to[i] === ' ' ? to[i] : AZ[Math.random() * 26 | 0]; topic.textContent = o; if (Math.random() < .5) sound.tick(); if (k < 1) requestAnimationFrame(fr); else topic.textContent = to; }; fr(); };
  const au = new Audio(); au.preload = 'none'; au.src = '/audio/jam.m4a'; let lev = null, lc = -1, ca = 0, J = null;
  app.room = tab.done.min ? 1 : 0; sec_.classList.toggle('out', !!app.room);
  let M = { rx: 0 }; const lamp = $('#lamp');
  app.arena('min', stg, { pin: true, make: R => {
    const r = S(clamp(app.w * .0175, 20, 30), 17), rx = S(clamp(R.h * .47, 130, 176), 98), cx = R.cx, cy = R.y + R.h * S(.56, .6), yr = S(r * 1.72, 29), lh = S(R.h * .74, 150), lx = cx + rx + S(92, 62), ly = cy + S(34, 26), live = !au.paused, mid = { x: cx, y: cy }, P = [];
    M = { r, rx, cx, cy, yr, lx, ly, lh, mid }; lamp.style.cssText = `left:${lx - R.x}px;top:${ly - R.y}px;height:${lh}px`; stg.style.setProperty('--ry', (rx * .7).toFixed(0) + 'px'); sizeRing();
    // the audience: a horseshoe around the ring, never over the words above it
    for (let k = 0; k < 9; k++) { const Q = rx + S(66, 42) + k * r * 2.55, m = Math.floor(Q * 3.5 / (r * 2.6)); for (let i = 0; i < m; i++) { const a = (i - (m - 1) / 2) / m * 3.5, x = cx + Math.sin(a) * Q + (Math.sin(i * 7.7 + k) * r * .16), y = cy - Math.cos(a) * Q * SE; if (x < r * 1.5 || x > app.w - r * 1.5 || Math.abs(x - cx) < rx * S(1.14, 0) || y < R.y + r * 1.75 || y > R.y + R.h - r * .2 || (!tab.done.min && Math.abs(x - lx) < lh * .25 + r * 1.25 && y < ly + r * 1.4 && y > ly - lh)) continue; P.push({ x, y, d: Q }); } }
    P.sort((a, b) => a.d - b.d || Math.abs(a.x - cx) - Math.abs(b.x - cx)); P.length = Math.min(P.length, S(58, 24)); P.forEach((p, i) => { const aw = { x: p.x + Math.sin(i * 5.1) * 700, y: p.y + Math.cos(i * 3.3) * 400 }; p.look = () => run && quiet > 1.6 ? aw : mid; });
    if (live) P.unshift({ x: cx, y: cy - 6, k: 1.62, say: () => ca, look: { x: cx, y: cy + 600 }, lock: true });
    return { pts: P, r, youR: live ? yr * .72 : yr };
  }, move: d => { M.cy += d; M.ly += d; if (M.mid) M.mid.y += d; }, homeFn: () => !M.cx ? null : J && J.t < 1.75 ? { x: M.lx - M.lh * .16, y: M.ly + 8 } : !au.paused ? { x: M.cx - M.rx * .92, y: M.cy + M.rx * .5 } : { x: M.cx, y: M.cy - 6 } });
  crowd.cast('min').night = o => { const ink = app.theme.ink; if (o === you('min') || ink < .01) return 1; const d = hyp(o.x - M.cx, (o.y - M.cy) / SE), k = clamp(1 - (d - M.rx) / 360, 0, 1); return 1 - ink * (.74 - .5 * k * k); };
  const lights = () => { sec_.classList.add('out'); lamp.classList.add('pull'); sound.switch(false); done('min'); };
  app.arenas.min.first = () => { if (tab.done.min) return; J = { t: 0 }; if (reduced) { J = null; app.room = 1; lights(); } };
  T.push(dt => { if (J) { const a = J.t; J.t += dt; if (a < .95 && J.t >= .95) you('min').hop = { t: 0, v: 470 }; if (a < 1.16 && J.t >= 1.16) lights(); if (a < 1.9 && J.t >= 1.9) app.refresh('min'); if (J.t > 2.6) J = null; } if (tab.done.min && app.room < 1) app.room = Math.min(1, app.room + dt / .9); });
  // the ring on the floor: sixty ticks, one a second, long when you were loud
  const rc = $('#ring'), g = rc.getContext('2d'); let rw = 0, rh = 0, rk = '';
  function sizeRing() { const w = Math.round(M.rx * 3.1), h = Math.round(M.rx * 2.3), d = Math.min(2, devicePixelRatio || 1); if (w !== rw) { rw = w; rh = h; rc.width = w * d; rc.height = h * d; rc.style.width = w + 'px'; rc.style.height = h + 'px'; g.setTransform(d, 0, 0, d, 0, 0); } rk = ''; }
  function drawRing(now) {
    if (!M.rx) return; const key = run ? now : 'idle' + sec.length + (amp > .05 ? now : ''); if (key === rk) return; rk = key; const cx = rw / 2, cy = rh / 2, rx = M.rx, ry = rx * .7; g.clearRect(0, 0, rw, rh);
    const at = (i, k) => { const a = Math.PI / 2 + i / 60 * Math.PI * 2; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }; g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const q = sec[i], lit = run && i === sec.length, [x0, y0] = at(i, 1);
      if (q || lit) { const L = .07 + (lit ? lv / Math.max(1, ln) : q.lv) * .34 * (q && !q.on ? .3 : 1), [x1, y1] = at(i, 1 + L); g.strokeStyle = q && !q.on ? 'rgb(255 255 255/.35)' : '#FFD02E'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      else { const [x1, y1] = at(i, i % 5 ? 1.035 : 1.075); g.strokeStyle = `rgb(255 255 255/${i % 5 ? .34 : .62})`; g.lineWidth = i % 5 ? 2.4 : 3.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } }
    if (run) { const f = Math.min(1, run.t / 60); g.strokeStyle = '#FFD02E'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(cx, cy, rx * .93, ry * .93, 0, Math.PI / 2, Math.PI / 2 + f * Math.PI * 2); g.stroke(); }
    if (run && amp > .05) for (let j = 0; j < 3; j++) { const q = ((now / 620) + j / 3) % 1; g.globalAlpha = (1 - q) * Math.min(1, amp * 2.2) * .7; g.strokeStyle = '#FFD02E'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(cx, cy, rx * (.34 + q * .56), ry * (.34 + q * .56), 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
  }
  const start = () => { app.lenis ? app.lenis.scrollTo('.tp', { offset: -S(128, 20), duration: .8 }) : $('.tp').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); run = { at: performance.now(), t: 0, on: 0, n: 0 }; sec = []; lv = 0; ln = 0; quiet = 0; sv.hidden = true; label(go, 'Stop'); go.classList.add('live'); res.textContent = 'Go! Don’t stop talking.'; app.jam = true; rb.disabled = clip.disabled = true; };
  const finish = () => { if (!run) return; const t = Math.min(60, run.t); run = null; if (t > 4) sound.play('clap', .9); mc?.stop(); mc = null; go.classList.remove('live'); label(go, hold2 ? 'Hold again' : 'Go again'); rb.disabled = clip.disabled = false; app.jam = false; clock.textContent = 60; let p = 0, b = 0, c = 0; sec.forEach((s, i) => { if (s.on) { c++; b = Math.max(b, c); } else { if (c && sec.slice(i).some(x => x.on)) p++; c = 0; } });
    if (!b) { sec = []; last = null; res.textContent = hold2 ? 'Keep the button down while you speak.' : 'We couldn’t hear you. Move closer to the mic and try again.'; return; } res.textContent = `${t > 59 ? 'A full minute! ' : sec.length + ' seconds. '}${p ? `You paused ${p === 1 ? 'once' : p + ' times'}. ` : 'No pauses at all. '}Longest run: ${b} second${b > 1 ? 's' : ''}.`; last = { topic: TOPICS[ti], text: res.textContent, sec }; sv.hidden = false; crowd.cheer('min', M.cx, M.cy, 1.4); for (let i = 0; i < 5; i++) setTimeout(() => sound.talk(.7 + Math.random()), i * 90); sound.pluck(0, .9); setTimeout(() => sound.pluck(3, .7), 140); };
  go.onclick = async () => { if (hold2 || asking) return; if (run) return finish(); au.pause(); stop(); const p = askMic(); res.textContent = 'Allow the microphone and your minute starts.'; try { mc = await p; } catch { hold2 = true; label(go, 'Hold it'); res.textContent = 'No mic here, so hold the button while you speak. Let go when you’re done.'; holdable(go, () => { down2 = true; start(); label(go, 'Keep holding'); }, () => { down2 = false; finish(); }); return; } if (!mc) { res.textContent = last?.text || HINT; return; } start(); };
  // a real member's minute: a white one takes the ring, you stand beside it and listen
  clip.onclick = async () => { if (asking) return; if (!lev) { const n = sound.ctx.createMediaElementSource(au); n.connect(sound.ctx.destination); lev = app.meter(n, 1.4); } if (au.paused) { finish(); stop(); await au.play().catch(() => { }); } else au.pause(); };
  au.onplay = au.onpause = () => { const on = !au.paused; clip.classList.toggle('on', on); label(clip, on ? 'Pause' : 'Hear one'); rollT++; topic.textContent = TOPICS[on ? 0 : ti]; rb.disabled = on || !!run; lc = -1; if (!on && !run && !asking) res.textContent = last && sec.length ? last.text : HINT; app.refresh('min'); }; au.onended = () => { crowd.cheer('min', M.cx, M.cy, 1.3); };
  T.push((dt, t) => {
    ca = lev && !au.paused ? lev() : 0; if (!au.paused) { const c = CAPS.findLastIndex(c => c[0] <= au.currentTime); if (c !== lc) { lc = c; res.textContent = CAPS[c]?.[1] || HINT; } }
    if (run) { const a = mc ? mc.level() : down2 ? .4 + .6 * Math.abs(Math.sin(t * .011) * Math.sin(t * .0041)) : 0; amp = Math.max(amp, a); const d = Math.max(0, Math.min(60, (performance.now() - run.at) / 1000) - run.t); /* the clock on the wall, not the frames drawn: a minute is a minute on a slow phone too */ run.t += d; run.n += d; lv += a; ln++; if (a > .13) { run.on += d; quiet = 0; } else quiet += d; const left = Math.max(0, Math.ceil(60 - run.t)); if (clock.textContent != left) clock.textContent = left;
      if (run.n >= 1) { const s = { on: run.on > .28, lv: Math.min(1, lv / Math.max(1, ln) * 1.6) }; while (run.n >= 1 && sec.length < 60) { sec.push(s); run.n -= 1; } run.on = 0; lv = 0; ln = 0; } if (run.t >= 60) finish(); }
    if (app.active?.id === 'min') drawRing(t);
  });
  const quit = () => { asking = 0; au.pause(); finish(); stop(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) quit(); }); addEventListener('pagehide', quit);
  sv.onclick = async () => {
    if (!last) return; const { sec, topic, text } = last;
    const c = document.createElement('canvas'); c.width = c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#101223'; g.fillRect(0, 0, 1200, 1200); await document.fonts.load('700 60px FG'); g.fillStyle = '#fff'; g.font = '700 84px FG'; g.letterSpacing = '-3px'; let l = '', y = 150; for (const w of topic.split(' ')) { if (g.measureText(l + w).width > 1030) { g.fillText(l, 84, y); y += 82; l = ''; } l += w + ' '; } g.fillText(l, 84, y);
    const cx = 600, cy = 650, R = 230; g.lineCap = 'round'; for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI * 2, q = sec[i], L = q ? 14 + q.lv * 120 * (q.on ? 1 : .3) : 0; if (q) { g.strokeStyle = q.on ? '#FFD02E' : 'rgb(255 255 255/.3)'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R + L), cy + Math.sin(a) * (R + L)); g.stroke(); } else { g.fillStyle = 'rgb(255 255 255/.3)'; g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 6, 0, 7); g.fill(); } }
    g.save(); g.translate(cx, cy + 10); g.scale(.62, .62); g.fillStyle = '#FFD02E'; g.fill(new Path2D('M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z')); g.fillStyle = '#101223'; for (const e of [-42, 42]) { g.beginPath(); g.ellipse(e, -14, 16, 24, 0, 0, 7); g.fill(); } g.restore();
    g.fillStyle = '#fff'; g.letterSpacing = '-1px'; g.font = '700 46px FG'; g.fillText('My minute at InteractUp', 84, 1066); g.font = '500 33px FG'; g.fillText(text, 84, 1116, 860); const im = new Image(); im.src = '/logo-180.webp'; await im.decode().catch(() => { }); g.beginPath(); g.roundRect(990, 990, 150, 150, 36); g.fill(); g.drawImage(im, 996, 996, 138, 138);
    c.toBlob(async b => { const f = new File([b], 'my-minute-interactup.png', { type: 'image/png' }); if (small() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e?.name === 'AbortError') return; } } save(b, f.name); });
  };

  // The yellow one as a picture, for the rooms and the steps: it stands on a marked spot (feet x, feet y, width, all in % of the picture) and hops from one to the next.
  const walker = (el, wrap) => { let at = null; const put = (img, [x, y, w], hop) => { const a = wrap.getBoundingClientRect(), b = img.getBoundingClientRect(), W = b.width, k = { x: b.left - a.left + wrap.scrollLeft + W * x / 100, y: b.top - a.top + b.height * y / 100, w: W * w / 50 }; el.style.cssText = `left:${k.x.toFixed(1)}px;top:${k.y.toFixed(1)}px;width:${k.w.toFixed(1)}px`; el.classList.add('in');
      if (hop && !reduced) { const dx = at ? at.x - k.x : 0, dy = at ? at.y - k.y : -120, s = at ? at.w / k.w : .6, d = clamp(380 + hyp(dx, dy) * .55, 420, 820); el.getAnimations().forEach(n => n.cancel()); el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})`, easing: 'cubic-bezier(.2,.7,.4,1)', opacity: at ? 1 : 0 }, { transform: `translate(${dx * .45}px,${Math.min(dy, 0) - 74}px) scale(${(1 + s) / 2},${(1 + s) / 2 * 1.05})`, offset: .46, easing: 'cubic-bezier(.6,0,.8,.4)', opacity: 1 }, { transform: 'translate(0,0) scale(1.1,.86)', offset: .82, easing: 'ease-out' }, { transform: 'none' }], { duration: d }); } at = k; }; return put; };

  // 4 ---- find your people: four rooms. Pick one and the yellow one goes in; that room's groups open underneath.
  const rw_ = $('.rooms'), tabs = $$('.rooms [role=tab]'), rooms = $$('.room'), ids = tabs.map(b => b.id.slice(2)), SPOT = { stage: [50, 70.6, 23.7], careers: [83.2, 43.3, 17], startups: [50, 31.2, 18.9], wellbeing: [50, 77.7, 20] }, inRoom = walker($('#rme'), rw_);
  let room = Math.max(0, ids.indexOf(tab.room || ME.room)); const inView = () => { if (rw_.scrollWidth > rw_.clientWidth + 4) rw_.scrollLeft = tabs[room].offsetLeft - tabs[0].offsetLeft; };
  const pickRoom = (i, how) => { const hop = i !== room || how === 'first'; room = i; tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); rooms.forEach((r, k) => r.classList.toggle('on', k === i)); if (how === 'key') tabs[i].focus(); if (how) { ME.room = ids[i]; keep(); remember('room', ids[i]); } inRoom(tabs[i].querySelector('img'), SPOT[ids[i]], hop && how); if (hop && how && how !== 'first') sound.pop(1); app.relayout(); };
  const slideTo = i => { const b = tabs[i]; if (rw_.scrollWidth > rw_.clientWidth + 4) rw_.scrollTo({ left: b.offsetLeft - tabs[0].offsetLeft, behavior: reduced ? 'auto' : 'smooth' }); };
  tabs.forEach((b, i) => { b.onclick = () => { pickRoom(i, 'tap'); slideTo(i); }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + tabs.length) % tabs.length; pickRoom(k, 'key'); slideTo(k); } }; });
  let sT = 0; rw_.addEventListener('scroll', () => { clearTimeout(sT); sT = setTimeout(() => { if (rw_.scrollWidth <= rw_.clientWidth + 4) return; const m = rw_.scrollLeft + tabs[0].offsetLeft; let b = 0, q = 1e9; tabs.forEach((t, i) => { const d = Math.abs(t.offsetLeft - m); if (d < q) { q = d; b = i; } }); if (b !== room) pickRoom(b, 'swipe'); }, 110); }, { passive: true });
  pickRoom(room); inView();

  // 5 ---- the rally: every competition is a sign, held up by the people who entered it
  const field = $('#field'); let items = [], SG = [], per = 10, hotS = -1;
  const CALI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 12.6v4.2M9.9 14.7h4.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>', zt = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), cut = s => { if (s.length <= 40) return s; const i = s.lastIndexOf(' ', 38); return (i > 8 ? s.slice(0, i) : [...s].slice(0, 36).join('')) + '…'; }, sr = () => S(17, 12), heads = i => Math.max(1, Math.ceil(i.regs / per)), dims = (n, W, r) => { const a = n * r * r * 5.5, w = Math.min(W - r * 2.4, Math.max(r * 3, Math.sqrt(a) * 1.75)); return { w, h: Math.max(6, a / w * SE - r * .6) }; };
  const fill = raw => {
    const d = clean(raw); if (!d) return; const now = Date.now(); items = d.items.filter(i => Date.parse(i.closes) > now).sort((a, b) => b.regs - a.regs).slice(0, 5); SG = []; hotS = -1;
    const pf = $('#proof'); pf.hidden = !(d.regs && d.total); pf.innerHTML = `<b>${inr(d.regs)}</b> sign-ups across <b>${inr(d.total)}</b> listings on InteractUp’s Unstop page, as of ${day(d.at || now)}.`;
    const next = { 10: 20, 20: 50, 50: 100, 100: 200, 200: 500 }; per = S(10, 20); while (items.reduce((a, i) => a + heads(i), 0) > crowd.N - 6 && next[per]) per = next[per];
    $('#ics').hidden = $('.calnote').hidden = !items.length; if (!items.length) { field.innerHTML = '<p class="none">Nothing is open today. New competitions go up on Unstop.</p>'; field.style.setProperty('--sh', '0px'); $('#asof').textContent = ''; app.relayout(); return; }
    field.innerHTML = items.map(i => { const left = Math.ceil((Date.parse(i.closes) - now) / 864e5), nm = (SHORT[i.id] || cut(i.title)).replace(/\.$/, ''), ist = new Date(Date.parse(i.closes) + 198e5 - 6e4), rm = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - 1, 4, 30), gc = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Closes tomorrow: ' + nm) + '&dates=' + zt(rm) + '/' + zt(rm + 18e5) + '&details=' + encodeURIComponent('Enter on Unstop: ' + i.url);
      return `<div class="plot"><div class="sign" data-ob><a class="go" href="${esc(i.url)}" aria-label="${esc(i.title)}. ${inr(i.regs)} signed up. Closes ${day(i.closes)}."><b>${esc(nm)}</b><span>${inr(i.regs)} signed up</span>${i.cash ? `<span>₹${inr(i.cash)} on offer</span>` : ''}</a><em><span>${left > 1 ? left + ' days left' : 'Last day'}</span><i aria-hidden="true">Enter</i></em><a class="rem" href="${esc(gc)}" aria-label="Remind me on Google Calendar: ${esc(nm)}" title="Remind me on Google Calendar">${CALI}</a></div><div class="pole"></div><div class="stand"></div></div>`; }).join('');
    // on narrower screens each bubble stands for more people, so no crowd grows taller than a hand
    const r = sr(), tall = () => Math.max(0, ...[...field.children].map((p, i) => dims(heads(items[i]), p.offsetWidth, r).h)); while (tall() > S(225, 170) && next[per]) per = next[per]; field.style.setProperty('--sh', (tall() + r * 3.4 + 20).toFixed(0) + 'px');
    $('#asof').textContent = `One bubble is ${per} people who signed up.`;
    SG = [...field.children].map((p, i) => { const s = p.querySelector('.sign'), o = { p, st: p.querySelector('.stand'), mine: false }, on = () => { if (hotS === i) return; hotS = i; o.mine = true; const b = box(o.st), cx = b.cx + field.scrollLeft; for (const c of crowd.cast('open').m) if (c.s > .5 && c !== you('open') && Math.abs(c.x - cx) < b.w / 2) c.hop = { t: Math.random() * .22, v: 190 + Math.random() * 230 }; sound.ready && sound.talk(.8 + i * .07); }, offS = () => { if (hotS === i) hotS = -1; o.mine = false; }; for (const n of ['pointerenter', 'pointermove']) s.addEventListener(n, e => { if (app.pointed(e)) on(); }); s.addEventListener('focusin', on); s.addEventListener('pointerleave', offS); s.addEventListener('focusout', offS); return o; }); app.relayout();
  };
  let live = false; app.first = [fetch('/open.json').then(r => r.json()).then(d => { if (!live) fill(d); }).catch(() => { })]; fetch('/api/open').then(r => r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null).then(d => { if (clean(d)) { live = true; fill(d); } }).catch(() => { });
  // one of them always stands right at the pole, holding it; a handful stand side by side, more of them make a crowd
  const under = (cx, y, w, h, n, r, s, off = 0) => { if (n < 6) return Array.from({ length: n }, (_, i) => { const k = i % 2 ? (i + 1) / 2 : -i / 2; return { x: cx + k * r * 2.35, y: y + Math.abs(k) * r * .34 }; }); const P = F.mob({ x: cx - w / 2 + off, y, w: w - off, h }, n, r, { s }); let b = 0; P.forEach((p, i) => { if (hyp(p.x - cx, p.y - y) < hyp(P[b].x - cx, P[b].y - y)) b = i; }); P[b] = { x: cx, y: y + 2 }; return P; };
  const gz = { x: 0, y: 0 };
  app.arena('open', field, { stagger: .7, make: R => { const r = sr(), pts = [], sl = field.scrollLeft; SG.forEach((o, i) => { const b = box(o.st), { w, h } = dims(heads(items[i]), b.w, r); under(b.cx + sl, b.y + r * 2 + 20, w, h, heads(items[i]), r, i + 2, i ? 0 : r * 3).forEach(p => pts.push({ ...p, lock: field.scrollWidth > field.clientWidth + 4 })); }); const q = SG[0] ? box(SG[0].st) : R, w0 = SG[0] ? dims(heads(items[0]), q.w, r).w : 0, left = q.cx + sl - w0 / 2 + r * 3; return { pts, r, look: () => hotS >= 0 && SG[hotS] ? (gz.x = box(SG[hotS].p).cx + field.scrollLeft, gz.y = box(SG[hotS].p).y - 60, gz) : you('open'), home: { x: Math.max(r * 2, left - r * 3.3), y: q.y + r * 3.6 }, youR: r * 1.5 }; },
    homeFn: () => { const o = hotS >= 0 && SG[hotS]; if (!o || !o.mine) return null; const b = box(o.st); return { x: b.cx + field.scrollLeft, y: b.y + sr() * 2.1, force: true }; } });
  field.addEventListener('scroll', () => { crowd.cast('open').ox = -field.scrollLeft; crowd.calm = false; }, { passive: true }); // on phones the signs swipe sideways and their crowds go with them
  $('#ics').onclick = () => {
    const z = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), tx = s => s.replace(/[,;\\]/g, m => '\\' + m), now = z(Date.now()), ev = items.map(i => ['BEGIN:VEVENT', `UID:${i.id}@interactup.in`, `DTSTAMP:${now}`, `DTSTART:${z(Date.parse(i.closes) - 36e5)}`, `DTEND:${z(i.closes)}`, `SUMMARY:${tx('Last day: ' + (SHORT[i.id] || i.title))}`, `DESCRIPTION:${tx('Enter on Unstop: ' + i.url)}`, `URL:${i.url}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Closes tomorrow', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    save(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InteractUp//Competition last days//EN', 'X-WR-CALNAME:InteractUp competitions', ...ev, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }), 'interactup-competitions.ics'); label($('#ics'), 'Downloaded'); sound.pop(1);
  };

  // 6 ---- the committee
  const mask = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-143 -127 286 265" preserveAspectRatio="none"><path d="M-102 88.2A142.5 126.3 0 1 1 -64 112.8C-82 126 -104 137 -129 137C-116 123 -106 108 -102 88.2Z"/></svg>')}")`; document.documentElement.style.setProperty('--bm', mask);
  const WB = ['nishita', 'ananya']; let toy = 0; // no photo yet: one of the crowd keeps the place
  const who = ([f, n, r, q], i) => `<button class="fc${i < 2 ? ' ld' : ''}" aria-pressed="false"><span class="bu"><span class="bi">${f ? `<img class="${WB.includes(f) ? 'wb' : ''}" loading="lazy" decoding="async" src="/people/${f}.webp" alt="">` : `<img class="toy" loading="lazy" decoding="async" src="/rooms/w${[1, 3, 4][toy++ % 3]}.webp" alt="">`}</span></span><span class="tl"><strong>${n}</strong><small>${i < 2 ? `<b>${r}</b>` : ''}${q.replace(/[.]$/, '')}</small></span></button>`, H_ = PEOPLE.map(who);
  $('#faces').innerHTML = `<div class="two">${H_.slice(0, 2).join('')}</div><div class="rest">${H_.slice(2).join('')}</div>`;
  $$('.fc').forEach((b, i) => { b.onclick = () => { const on = !b.classList.contains('on'); $$('.fc.on').forEach(x => x.classList.remove('on')); b.classList.toggle('on', on); $$('.fc').forEach(x => x.setAttribute('aria-pressed', x.classList.contains('on'))); remember('face', on ? i : -1); if (on) sound.talk(.7 + (i % 5) * .16); }; if (tab.face === i) { b.classList.add('on'); b.setAttribute('aria-pressed', true); } });

  // 7 ---- the batch and the trip
  const st = $('#st'), dz = $('#days'), tv = tab.trip || ME.trip; let kids = tv.k, days = tv.d, sum = kids * days * 3000, trip = null; st.value = kids; dz.innerHTML = [2, 3, 4, 5, 6, 7].map(d => `<button type="button" aria-label="${d} days">${d}</button>`).join('');
  const total = () => { $('#nst').textContent = kids; $('#nd').textContent = days; st.style.setProperty('--v', (kids - 20) / 180 * 100 + '%'); [...dz.children].forEach((b, i) => b.setAttribute('aria-pressed', i + 2 === days)); ME.trip = { k: kids, d: days }; keep(); remember('trip', ME.trip); $('#qsend').href = WA + encodeURIComponent(`Hi InteractUp team, we are from a college and want to plan a New Delhi immersion for ${kids} students over ${days} days. Your site shows a starting price of ₹${inr(kids * days * 3000)}. Please send us a proposal.`); };
  const setDays = d => { days = d; total(); trip?.set(days, kids); }; $('#sum').textContent = '₹' + inr(sum);
  st.oninput = () => { const k = +st.value; if (k > kids) sound.pop(.7 + k / 300); else sound.blip(400, 260, .05, .08); kids = k; total(); trip?.set(days, kids); }; [...dz.children].forEach((b, i) => { b.onclick = () => { setDays(i + 2); sound.pluck(i % 4, .4); }; }); total();
  import('./trip.js').then(({ tripMap }) => { trip = tripMap($('#tripmap'), { stops: STOPS.slice(0, 6), finale: 'Grand finale, awards', seen: !!tab.done.trip, onAdd: d => setDays(clamp(d, 2, 7)), onHit: d => { done('trip'); if (sound.ready) sound.pop(.8 + d * .12); } }); trip.set(days, kids); app.relayout(); }).catch(() => { });
  T.push(dt => { const t = kids * days * 3000; if (Math.abs(t - sum) > 1) { sum += (t - sum) * Math.min(1, dt * 10); if (Math.abs(t - sum) < 600) sum = t; $('#sum').textContent = '₹' + inr(Math.round(sum / 1000) * 1000); } });

  // 8 ---- a company's brief, one tap at a time
  let need = clamp(tab.need, 0, NEEDS.length - 1); const city = new Set(tab.city), list_ = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1), DONE = [0, 1, 2]; // their site lists these three as past live projects
  $('#needs').innerHTML = NEEDS.map(([n], i) => `<button type="button">${n}${DONE.includes(i) ? '<small>Done before</small>' : ''}</button>`).join(''); $('#cities').innerHTML = CITIES.map(n => `<button type="button">${n}</button>`).join('');
  const NB = [...$('#needs').children], CB = [...$('#cities').children];
  const brief = () => { NB.forEach((c, k) => c.setAttribute('aria-pressed', k === need)); CB.forEach((c, k) => c.setAttribute('aria-pressed', city.has(k))); const K = [...city].sort().map(i => CITIES[i].replace('Smaller', 'smaller')), t = `We want ${NEEDS[need][2]}${K.length ? ' in ' + list_(K) : ''}, run by InteractUp students.`; $('#brief').textContent = t; $('#bsend').href = WA + encodeURIComponent('Hi InteractUp team, we are a company. ' + t); remember('need', need); remember('city', [...city]); };
  NB.forEach((b, i) => { b.onclick = () => { need = i; brief(); sound.pluck(i % 4, .6); }; }); CB.forEach((b, i) => { b.onclick = () => { city.has(i) ? city.delete(i) : city.add(i); brief(); app.refresh('crew'); const y = you('crew'); if (y.on) y.hop = { t: .1, v: 360 }; sound.pop(.9); }; }); brief();
  // one team for the job, and one more for each extra city
  app.arena('crew', $('#a-crew'), { stagger: .5, make: R => { const r = S(23, 14), n = Math.max(1, city.size), c = S(3, 2), wd = c * r * 2.3, st = Math.min(wd + S(44, 12), (R.w - S(150, 46) - wd) / Math.max(1, n - 1)), x0 = R.cx - (n - 1) * st / 2 + S(r, 15), y = R.y + R.h - r * .5, pts = []; for (let k = 0; k < n; k++) for (let i = 0; i < c * 2; i++) { const b = i >= c; pts.push({ x: x0 + k * st + (i % c - (c - 1) / 2) * r * 2.3 + (b ? r * .9 : 0) - r * .45, y: y - (b ? r * 1.6 : 0) + Math.sin(i * 5 + k * 3) * r * .14 }); } return { pts, r, look: () => you('crew'), home: { x: x0 - wd / 2 - r * 1.9, y: y + r * .1 }, youR: r * 1.28 }; } });

  // 9 ---- how it goes: the yellow one walks the four steps once, and stays on the podium. Tap a step and it goes there.
  const sb = $('#steps'), LI = $$('#steps li:not(.mewrap)'), SP = [[22.8, 81.2, 23.2], [50, 86.1, 26.8], [24.1, 86.4, 22.4], [50, 55.8, 22.5]], onStep = walker($('#sme'), sb); let sNow = tab.done.how ? tab.step ?? 3 : -1, tour = 0;
  const stepTo = (i, hop) => { sNow = i; onStep(LI[i].querySelector('img'), SP[i], hop); LI.forEach((l, k) => { l.classList.toggle('on', k === i); l.querySelector('button').setAttribute('aria-pressed', k === i); }); remember('step', i); };
  LI.forEach((l, i) => { const go_ = () => { if (sNow === i) return; tour++; done('how'); stepTo(i, true); sound.pluck(i, .4); }; l.addEventListener('pointermove', e => app.pointed(e) && go_()); l.addEventListener('click', go_); });
  if (sNow >= 0) stepTo(sNow); else new IntersectionObserver(async (es, io) => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); const id = ++tour; if (reduced) { stepTo(3); return done('how'); } for (let i = 0; i < 4; i++) { if (id !== tour) return; stepTo(i, true); sound.ready && sound.pluck(i, .4); await wait(i ? 1050 : 900); } done('how'); }, { rootMargin: '0px 0px -38% 0px' }).observe(sb);

  // 10 ---- hands up: five faces ask, one answer at a time
  const asks = $('#asks'); asks.innerHTML = FAQ.map(([q, a], i) => `<button class="ask" id="q${i}" aria-expanded="false" aria-controls="an${i}"><span class="fa" aria-hidden="true"><img src="/rooms/w${i}.webp" width="420" height="400" alt="" loading="lazy" decoding="async"></span><b>${q}</b></button><p class="an" id="an${i}" role="region" aria-labelledby="q${i}">${a}</p>`).join('');
  const AB = $$('.ask'), AN = $$('.an'); let ask = clamp(tab.ask ?? (small() ? -1 : 0), -1, 4);
  const show = (i, tap) => { ask = small() && tap && ask === i ? -1 : i; AB.forEach((c, k) => c.setAttribute('aria-expanded', k === ask)); AN.forEach((c, k) => c.classList.toggle('on', k === ask)); if (tap) { remember('ask', ask); sound.talk(.8 + i * .12); if (!reduced) AB[i].querySelector('img').animate([{ transform: 'none' }, { transform: 'translateY(-26px) scale(.95,1.06)', offset: .4 }, { transform: 'scale(1.08,.9)', offset: .8 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); app.relayout(); } };
  AB.forEach((b, i) => { b.onclick = () => show(i, true); }); show(ask);

  // 11 ---- they spell your name, and it stays
  let word = (typeof tab.word === 'string' && /^[\p{L}\p{N} ]{1,10}$/u.test(tab.word) ? tab.word : ME.name || 'HELLO').toUpperCase().slice(0, 10);
  // the space for the name is exactly as tall as the name, so the gaps above and below it are always the same
  const gE = document.createElement('canvas').getContext('2d'), eb = $('#a-end'); let EN = { p: [], r: 5, x1: 0 };
  // the name is set out once at 0,0; its box is then exactly as tall as the faces that spell it, so the gaps above and below are real
  app.fitEnd = () => {
    const W = eb.clientWidth, key = [word, W, app.w, app.vh, document.fonts.check('600 40px FG')].join('|'); if (EN.key === key) return; const pad = S(app.w * .06, 20), w = W - pad * 2 - S(app.w < 1180 ? 150 : 0, 54), max = S(clamp(app.vh * .23, 150, 270), 128), wt = S(600, 540); gE.font = `${wt} 100px FG`; gE.letterSpacing = S(4, 10) + 'px';
    const m = gE.measureText(word).width / 100, c = gE.measureText('H').actualBoundingBoxAscent / 100 || .7, f = Math.min(max / c, w / m), p = F.shape({ x: pad, y: 0, w, h: f * c }, Math.min(S(300, 210), 38 * word.replace(/ /g, '').length), (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${wt} ${f}px FG`; g.letterSpacing = f * S(.04, .1) + 'px'; g.fillText(word, w / 2 + f * S(.02, .05), h); }, { min: S(8, 5), cap: 30 });
    const r = p.r * S(1, .9), ys = p.map(q => q.y), top = p.length ? Math.min(...ys) - r * 1.95 : 0, h = p.length ? Math.max(...ys) + r * .45 - top : 0; p.forEach(q => { q.y -= top; }); EN = { key, p, r, x1: p.reduce((a, q) => Math.max(a, q.x), 0) }; eb.style.height = Math.round(h) + 'px';
  };
  app.arena('end', eb, { stagger: .8, make: R => ({ pts: EN.p.map(q => ({ ...q, x: q.x + R.x, y: q.y + R.y })), r: EN.r, home: { x: Math.min(app.w - S(70, 28), R.x + EN.x1 + S(96, 38)), y: R.y + R.h - S(4, 2) }, youR: S(34, 19) }) });
  $('#say').onsubmit = e => { e.preventDefault(); const raw = $('#word').value.replace(/[^\p{L}\p{N} ]/gu, '').trim(); word = (raw || 'HELLO').toUpperCase().slice(0, 10); remember('word', word); if (raw && /^[\p{L} ]{1,12}$/u.test(raw)) { ME.name = raw[0].toUpperCase() + raw.slice(1).toLowerCase(); keep(); } sound.unlock(); app.fitEnd(); app.refresh('end'); for (let i = 0; i < 6; i++) setTimeout(() => sound.pop(.6 + Math.random() * .8), i * 60); setTimeout(() => { crowd.cheer('end', app.w / 2, app.arenas.end.R.cy, 1.1); for (let i = 0; i < 4; i++) setTimeout(() => sound.talk(.7 + Math.random() * .8), i * 110); }, 1500); if (small()) $('#word').blur(); };

  // rows you swipe: fetch every picture as the row comes near, so nothing pops in while you swipe
  const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); e.target.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }), { rootMargin: '700px 0px' }); for (const q of ['.rooms', '.rest']) near.observe($(q));

  // when the page changes size, the two walkers find their spots again
  let lw = 0; app.placed = () => { if (lw === app.w) return; lw = app.w; pickRoom(room); inView(); if (sNow >= 0) stepTo(sNow); };
  return (dt, t) => { amp = 0; for (const f of T) f(dt, t); return amp; };
}
