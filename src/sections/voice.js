// Left: a real member's minute. Right: yours. Your ribbon is drawn from loudness only and breaks where you stop.
import { listen, meter } from '../listen.js'; import { CAPS, TOPICS } from '../data/content.js'; import { COLORS } from '../ribbon.js';
export function voiceS(app) {
  const { $, sound, rib, strands: S } = app, clip = $('#clip'), cap = $('#cap'), pl = clip.querySelector('.pl');
  // --- the real clip
  const au = new Audio(); au.preload = 'none'; au.src = clip.dataset.src; let lev = null, last = -1;
  clip.onclick = async () => { sound.unlock(); if (!lev) { const n = sound.ctx.createMediaElementSource(au); n.connect(sound.ctx.destination); lev = meter(n, 1.4); } if (au.paused) { if (run) finish(); app.stopMic?.(); await au.play(); } else au.pause(); };
  au.onplay = au.onpause = () => { clip.classList.toggle('on', !au.paused); clip.dataset.hint = au.paused ? 'press play' : 'pause'; }; au.onended = () => { clip.classList.remove('on'); cap.textContent = ''; last = -1; app.speak('bravo!'); };
  const ring = () => { const p = au.duration ? au.currentTime / au.duration : 0; pl.style.background = `conic-gradient(var(--yellow) ${p * 360}deg,#d9d1c2 0)`; };

  // --- topics: a split-flap you can flick
  const tp = $('#topic'), ts = tp.firstElementChild; let ti = 0; ts.textContent = TOPICS[0];
  const spin = () => { if (run) return; sound.unlock(); ti = (ti + 1 + Math.floor(Math.random() * (TOPICS.length - 1))) % TOPICS.length; tp.classList.remove('sp'); void tp.offsetWidth; tp.classList.add('sp'); sound.tick(); setTimeout(() => { ts.textContent = TOPICS[ti]; sound.tick(); }, 210); if (data.length) { data = []; $('#save').hidden = true; } }; tp.onclick = spin;

  // --- your minute
  const cv = $('#take'), g = cv.getContext('2d'), go = $('#go'), gt = go.querySelector('.tx'), save = $('#save'), res = $('#res'), clock = $('#clock'); const N = 240, SEC = 60; let data = [], run = null, ear = null, hold = false, down = false;
  // a piece of the same cable: white when quiet, one colour for every stretch without a pause
  const paint = (g, W, H, t, d, live, skin = ['#1F1C1D', '#F5EFE3']) => {
    const bw = H * .3, mid = H / 2, n = d.length, X = i => bw / 2 + 4 + i / (N - 1) * (W - bw - 8), Y = i => mid + Math.sin(i * .045 + (live ? t * 1.5 : 0)) * H * .05 + (demo[i] || 0) * H * .22; g.lineCap = g.lineJoin = 'round';
    const line = (a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = a; i <= b; i += 2) g.lineTo(X(i), Y(i)); g.lineTo(X(b), Y(b)); g.stroke(); };
    const body = (a, b, h) => { g.beginPath(); for (let i = a; i <= b; i++) g.lineTo(X(i), Y(i) - h(i)); for (let i = b; i >= a; i--) g.lineTo(X(i), Y(i) + h(i)); g.closePath(); };
    line(0, N - 1, bw + 7, skin[1]); line(0, N - 1, bw, skin[0]);
    if (!n) { if (live) for (let k = 0; k < 4; k++) { const c = ((t * 26 + k * 66) % 290) - 25, L = 9 + k * 4; const a = Math.max(0, c - L | 0), b = Math.min(N - 1, c + L | 0); if (b > a + 2) { g.fillStyle = COLORS[k]; body(a, b, i => bw * .36 * Math.sqrt(Math.max(0, 1 - ((i - c) / L) ** 2))); g.fill(); } } return; }
    let s = -1, k = 0; for (let i = 0; i <= n; i++) { if (i < n && d[i] >= 0) { if (s < 0) s = i; } else if (s >= 0) { const a = s, b = Math.max(i - 1, s + 1); g.fillStyle = COLORS[(k++ + 3) % 4]; const hh = i => Math.min(bw * .47, bw * (.2 + ((d[i - 1] ?? d[i] ?? 0) * .25 + (d[i] ?? 0) * .5 + Math.max(0, d[i + 1] ?? d[i] ?? 0) * .25) * 1.35) * Math.min(1, .35 + Math.min(i - a, b - i) * .3)); body(a, b, hh); g.fill(); s = -1; } }
  };
  const demo = new Float32Array(N); let cw = 0;
  const size = () => { const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); cw = r.width; cv.width = r.width * k; cv.height = r.height * k; g.setTransform(k, 0, 0, k, 0, 0); }; new ResizeObserver(size).observe(cv);
  const finish = () => { if (!run) return; const t = Math.min(SEC, run.t); run = null; go.classList.remove('live'); ear?.stop(); ear = null; gt.textContent = 'Go again'; tp.disabled = false;
    let pauses = 0, best = 0, cur = 0; const per = SEC / N; for (let i = 0; i < data.length; i++) { if (data[i] >= 0) { cur++; best = Math.max(best, cur); } else { if (cur > 0) pauses++; cur = 0; } } if (data.length && data.at(-1) < 0 && pauses) pauses--;
    if (best * per < 1) { res.textContent = 'We couldn’t hear you. Move closer to the mic and try again.'; data = []; clock.textContent = 60; return; }
    res.textContent = `${t < SEC - 1 ? Math.round(t) + ' seconds. ' : 'A full minute! '}${pauses ? `You paused ${pauses === 1 ? 'once' : pauses + ' times'}. ` : 'No pauses at all. '}Longest run: ${Math.round(best * per)} seconds.`; save.hidden = false; app.speak(pauses < 3 ? 'WOW!' : 'again!'); sound.pluck(0, .9); setTimeout(() => sound.pluck(3, .6), 130); };
  go.onclick = async () => {
    sound.unlock(); if (run) return finish(); if (hold) return; au.pause(); app.stopMic?.();
    try { ear = await listen(); } catch { hold = true; gt.textContent = 'Hold while you talk'; res.textContent = 'No mic here, so hold the button while you speak. Let go to pause.'; return; } start();
  };
  const start = () => { data = []; save.hidden = true; run = { t: 0, quiet: 0, acc: 0, pk: 0 }; gt.textContent = 'Stop'; tp.disabled = true; res.textContent = 'Go! Don’t stop talking.'; go.classList.add('live'); app.speak('go go go!'); };
  go.addEventListener('pointerdown', () => { if (!hold) return; down = true; if (!run) { start(); gt.textContent = 'Keep holding'; } }); addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), i = (e.clientX - r.left) / r.width * N | 0, q = ((e.clientY - r.top) / r.height - .5) * 2; for (let j = -22; j <= 22; j++) if (demo[i + j] !== undefined) demo[i + j] += (q * Math.exp(-j * j / 120) - demo[i + j]) * .35; });
  save.onclick = async () => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 1200; const q = c.getContext('2d'); const F = (w, z) => `${w} ${z}px "Anek Latin Variable"`; q.fillStyle = '#F5EFE3'; q.fillRect(0, 0, 1200, 1200); await document.fonts.load(F(800, 60)); q.fillStyle = '#1F1C1D'; q.fontStretch = 'expanded'; q.font = F(800, 92);
    const words = TOPICS[ti].split(' '); let l = '', y = 170; for (const w of words) { if (q.measureText(l + w).width > 1010) { q.fillText(l, 90, y); y += 92; l = ''; } l += w + ' '; } q.fillText(l, 90, y); q.save(); q.translate(70, 470); paint(q, 1060, 330, 0, data, false, ['#fff', '#1F1C1D']); q.restore(); q.fillStyle = '#1F1C1D'; q.font = F(800, 50); q.fillText('My minute at InteractUp', 90, 940); q.font = F(500, 36); q.fillText(res.textContent, 90, 1000, 1020); q.fillText('interactup.in', 90, 1100);
    const im = new Image(); im.src = '/logo-180.webp'; await im.decode().catch(() => { }); q.fillStyle = '#fff'; q.beginPath(); q.roundRect(960, 960, 160, 160, 34); q.fill(); q.drawImage(im, 966, 966, 148, 148);
    c.toBlob(async b => { const f = new File([b], 'my-minute-interactup.png', { type: 'image/png' }); if (app.small() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: 'My minute at InteractUp' }); return; } catch { } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  };
  const near = app.near($('#voice'), dt => {
    const t = performance.now() / 1000, r = cv.getBoundingClientRect(); let a = 0;
    if (lev && !au.paused) { a = lev(); ring(); const c = CAPS.findLastIndex(c => c[0] <= au.currentTime); if (c !== last) { last = c; cap.textContent = CAPS[c]?.[1] || ''; } }
    if (run) {
      const q = ear ? ear.level() : down ? .4 + .6 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.1)) : 0; a = Math.max(a, q); run.t += dt; run.acc += dt; run.pk = Math.max(run.pk, q); run.quiet = q > .12 ? 0 : run.quiet + dt;
      while (run.acc >= SEC / N) { run.acc -= SEC / N; data.push(run.quiet > .7 ? -1 : Math.max(.06, run.pk)); if (run.quiet > .7 && run.quiet < .7 + SEC / N + .02) for (let i = Math.max(0, data.length - 3); i < data.length; i++) data[i] = -1; run.pk = 0; }
      clock.textContent = Math.max(0, Math.ceil(SEC - run.t)); if (run.t >= SEC) finish();
    }
    if (a > .02) { const s = S.d; if (s.n) { const i = s.at(app.boxes ? app.scroll + app.vh * .5 : 0); rib.say(a, 1, s.g0 + i * 7); } app.rider.mood = 1; }
    for (let i = 0; i < N; i++) demo[i] *= .965; g.clearRect(0, 0, r.width, r.height); paint(g, r.width, r.height, t, data, true);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { au.pause(); finish(); } });
}
