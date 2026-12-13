// Left: a real member's minute. Right: yours. Your ribbon is drawn from loudness only and breaks where you stop.
import { listen, meter } from '../listen.js'; import { CAPS, TOPICS } from '../data/content.js'; import { COLORS } from '../ribbon.js';
export function voiceS(app) {
  const { $, sound, rib, strands: S } = app, clip = $('#clip'), cap = $('#cap'), pl = clip.querySelector('.pl');
  // --- the real clip
  const au = new Audio(); au.preload = 'none'; au.src = clip.dataset.src; let lev = null, last = -1;
  clip.onclick = async () => { sound.unlock(); if (!lev) { const n = sound.ctx.createMediaElementSource(au); n.connect(sound.ctx.destination); lev = meter(n, 1.4); } if (au.paused) { if (run) finish(); app.stopMic?.(); await au.play(); } else au.pause(); };
  au.onplay = au.onpause = () => { clip.classList.toggle('on', !au.paused); clip.dataset.hint = au.paused ? 'press play' : 'pause'; }; au.onended = () => { clip.classList.remove('on'); cap.textContent = ''; last = -1; app.speak('bravo!'); };
  const ring = () => { const p = au.duration ? au.currentTime / au.duration : 0; pl.style.background = `conic-gradient(var(--yellow) ${p * 360}deg,var(--pink) 0)`; };

  // --- topics: a split-flap you can flick
  const tp = $('#topic'), ts = tp.firstElementChild; let ti = 0; ts.textContent = TOPICS[0];
  const spin = () => { if (run) return; sound.unlock(); ti = (ti + 1 + Math.floor(Math.random() * (TOPICS.length - 1))) % TOPICS.length; tp.classList.remove('sp'); void tp.offsetWidth; tp.classList.add('sp'); sound.tick(); setTimeout(() => { ts.textContent = TOPICS[ti]; sound.tick(); }, 210); if (data.length) { data = []; $('#save').hidden = true; } }; tp.onclick = spin;

  // --- your minute
  const cv = $('#take'), g = cv.getContext('2d'), go = $('#go'), save = $('#save'), res = $('#res'), clock = $('#clock'); const N = 240, SEC = 60; let data = [], run = null, ear = null, hold = false, down = false;
  const paint = (g, W, H, t, d, live) => {
    const bw = H * .13, mid = H / 2, n = d.length, X = i => 6 + i / (N - 1) * (W - 12);
    const wob = i => Math.sin(i * .12 + (live ? t * 2 : 0)) * H * .05;
    if (!n) { // waiting: a faint practice ribbon that answers the pointer
      for (let k = 0; k < 4; k++) { g.globalAlpha = .34; g.strokeStyle = COLORS[k]; g.lineWidth = bw * .8; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < N; i += 3) { const x = X(i), q = demo[i] || 0; g.lineTo(x, mid + (k - 1.5) * bw * (1 + q * .2) + Math.sin(i * .05 + t * 1.6) * H * .07 + q * H * .16); } g.stroke(); } g.globalAlpha = 1; return;
    }
    let a = -1; const segs = []; for (let i = 0; i <= n; i++) { if (i < n && d[i] >= 0) { if (a < 0) a = i; } else if (a >= 0) { segs.push([a, i - 1]); a = -1; } }
    for (const [s, e] of segs) for (let k = 0; k < 4; k++) { g.fillStyle = COLORS[k]; const amp = i => bw * (.55 + Math.min(1, (d[i - 1] ?? d[i]) * .25 + d[i] * .5 + (d[i + 1] >= 0 ? d[i + 1] : d[i]) * .25) * 1.35); g.beginPath(); for (let i = s; i <= e; i++) g.lineTo(X(i), mid + wob(i) + (k - 2) * amp(i)); g.lineTo(X(e) + 2, mid + wob(e) + (k - 2) * amp(e)); for (let i = e; i >= s; i--) g.lineTo(X(i), mid + wob(i) + (k - 1) * amp(i) - 1); g.fill(); }
    g.fillStyle = '#F7ECD8'; for (let i = n; i < N; i += 6) { g.beginPath(); g.arc(X(i), mid, 1.8, 0, 7); g.fill(); }
  };
  const demo = new Float32Array(N); let cw = 0;
  const size = () => { const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); cw = r.width; cv.width = r.width * k; cv.height = r.height * k; g.setTransform(k, 0, 0, k, 0, 0); }; new ResizeObserver(size).observe(cv);
  const finish = () => { if (!run) return; const t = Math.min(SEC, run.t); run = null; ear?.stop(); ear = null; go.textContent = 'Go again'; tp.disabled = false;
    let pauses = 0, best = 0, cur = 0; const per = SEC / N; for (let i = 0; i < data.length; i++) { if (data[i] >= 0) { cur++; best = Math.max(best, cur); } else { if (cur > 0) pauses++; cur = 0; } } if (data.length && data.at(-1) < 0 && pauses) pauses--;
    if (best * per < 1) { res.textContent = 'We couldn’t hear you. Move closer to the mic and try again.'; data = []; clock.textContent = 60; return; }
    res.textContent = `${t < SEC - 1 ? Math.round(t) + ' seconds. ' : 'A full minute! '}${pauses ? `You paused ${pauses === 1 ? 'once' : pauses + ' times'}. ` : 'No pauses at all. '}Longest run: ${Math.round(best * per)} seconds.`; save.hidden = false; app.speak(pauses < 3 ? 'WOW!' : 'again!'); sound.pluck(0, .9); setTimeout(() => sound.pluck(3, .6), 130); };
  go.onclick = async () => {
    sound.unlock(); if (run) return finish(); if (hold) return; au.pause(); app.stopMic?.();
    try { ear = await listen(); } catch { hold = true; go.textContent = 'Hold while you talk'; res.textContent = 'No mic here, so hold the button while you speak. Let go to pause.'; return; } start();
  };
  const start = () => { data = []; save.hidden = true; run = { t: 0, quiet: 0, acc: 0, pk: 0 }; go.textContent = 'Stop'; tp.disabled = true; res.textContent = 'Go! Don’t stop talking.'; app.speak('go go go!'); };
  go.addEventListener('pointerdown', () => { if (!hold) return; down = true; if (!run) { start(); go.textContent = 'Keep holding'; } }); addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; });
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), i = (e.clientX - r.left) / r.width * N | 0, q = ((e.clientY - r.top) / r.height - .5) * 2; for (let j = -22; j <= 22; j++) if (demo[i + j] !== undefined) demo[i + j] += (q * Math.exp(-j * j / 120) - demo[i + j]) * .35; });
  save.onclick = async () => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 1200; const q = c.getContext('2d'); q.fillStyle = '#262223'; q.fillRect(0, 0, 1200, 1200); await document.fonts.load('60px Shrikhand'); q.fillStyle = '#F7ECD8'; q.font = '74px Shrikhand';
    const words = TOPICS[ti].split(' '); let l = '', y = 170; for (const w of words) { if (q.measureText(l + w).width > 1010) { q.fillText(l, 90, y); y += 86; l = ''; } l += w + ' '; } q.fillText(l, 90, y); q.save(); q.translate(70, 470); paint(q, 1060, 330, 0, data, false); q.restore(); q.fillStyle = '#F7C04A'; q.font = '46px Shrikhand'; q.fillText('My minute at InteractUp', 90, 940); q.fillStyle = '#F7ECD8'; q.font = '500 32px Poppins'; q.fillText(res.textContent, 90, 1000, 1020); q.fillText('interactup.in', 90, 1100);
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
    if (a > .02) { const s = S.d; if (s.n) { const i = s.at(app.boxes ? app.scroll + app.vh * .5 : 0); rib.src = s.g0 + i * 7; rib.say(a * .9); } app.rider.mood = 1; }
    for (let i = 0; i < N; i++) demo[i] *= .965; g.clearRect(0, 0, r.width, r.height); paint(g, r.width, r.height, t, data, true);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { au.pause(); finish(); } });
}
