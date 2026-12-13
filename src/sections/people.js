// The committee, printed as dots. The dots are loose: they scatter from your pointer and run back.
import { PEOPLE } from '../data/content.js';
const C = ['#E56AA6', '#F0722F', '#8F8EE6', '#F7ECD8', '#F3A7C8', '#F58A3C'], INK = '#262223', PAPER = '#FFF8EA';
export function people(app) {
  const { $, sound } = app, box = $('#crowd');
  const F = PEOPLE.map(([f, n, r, s], i) => { const b = document.createElement('button'); b.className = 'pp'; b.style.cssText = `--c:${C[(i * 5 + (i / 7 | 0) * 2) % 6]};--r:${[-3, 2, -2, 3, -2.5, 2.5, -1.5][i % 7]}deg`; b.setAttribute('aria-label', `${n}, ${r}. ${s}`); b.innerHTML = `${f ? '<canvas></canvas>' : '<span class="lgx"><img src="/logo-180.webp" alt="" width="180" height="180"></span>'}<span class="sy">${s}</span><span class="nm"><b>${n}</b><i>${r}</i></span>`; box.append(b); const o = { b, f, i, dots: null, hot: 0, in: 0, px: -999, py: -999 }; b.onclick = () => { const on = !b.classList.contains('on'); F.forEach(q => q.b.classList.remove('on')); b.classList.toggle('on', on); sound.unlock(); if (on) { sound.talk(.7 + (i % 5) * .16); setTimeout(() => sound.talk(.8 + (i % 5) * .16), 110); o.kick = 1; } }; b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); o.px = e.clientX - r.left; o.py = e.clientY - r.top; o.hot = 1.2; }); b.addEventListener('pointerleave', () => { o.px = o.py = -999; }); return o; });
  const build = async o => {
    const c = o.b.querySelector('canvas'); if (!c) return; const w = o.b.clientWidth, h = o.b.clientHeight; if (!w || (o.w === w && o.dots)) return; o.w = w; o.h = h;
    const im = o.im ||= new Image(); if (!im.src) { im.src = `/people/${o.f}.webp`; } await im.decode().catch(() => { });
    const k = Math.min(2, devicePixelRatio || 1); c.width = w * k; c.height = h * k; o.g = c.getContext('2d'); o.k = k; const st = w < 170 ? 4 : 4.6, H = h - 52;
    // fit: whole head in the window, shoulders run off the sides
    let s = Math.max(w * .98 / im.width, H * .94 / im.height); if (im.height * s > H * 1.32) s = H * 1.32 / im.height; const dw = im.width * s, dh = im.height * s, dx = (w - dw) / 2, dy = Math.max(H - dh, 12);
    const t = document.createElement('canvas'), tw = Math.ceil(w / st), th = Math.ceil(H / st) + 2; t.width = tw; t.height = th; const q = t.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(im, dx / st, dy / st, dw / st, dh / st); const d = q.getImageData(0, 0, tw, th).data;
    const sil = o.sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height; const z = sil.getContext('2d'); z.scale(k, k); for (const [a, b] of [[-2.5, 0], [2.5, 0], [0, -2.5], [0, 2.5], [0, 0]]) z.drawImage(im, dx + a, dy + b, dw, dh); z.globalCompositeOperation = 'source-in'; z.fillStyle = PAPER; z.fillRect(0, 0, w, h);
    const L = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 90) L.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); L.sort((a, b) => a - b); const lo = L[L.length * .04 | 0], hi = L[L.length * .93 | 0], D = [];
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = (y * tw + x) * 4; if (d[i + 3] < 110) continue; let v = Math.min(1, Math.max(0, (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 - lo) / (hi - lo))) ** .62; const r = st * .66 * Math.sqrt(1 - v * .985); if (r > .35) D.push(x * st + (y % 2 ? st / 2 : 0) + st / 2, y * st + st / 2, r); }
    o.n = D.length / 3; o.dots = new Float32Array(D); o.u = new Float32Array(o.n * 4); o.hot = 2; draw(o, 0);
  };
  const draw = (o, dt) => {
    const { g, k, dots: D, u: U, n } = o; if (!D) return; const e = 1 - (1 - o.in) ** 3; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.globalAlpha = Math.min(1, e * 1.6); g.drawImage(o.sil, 0, 0); g.globalAlpha = 1; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = INK; g.beginPath();
    const px = o.px, py = o.py, R = 46, kick = o.kick; o.kick = 0; let mv = 0;
    for (let i = 0; i < n; i++) {
      const x = D[i * 3], y = D[i * 3 + 1], j = i * 4; let ux = U[j], uy = U[j + 1], vx = U[j + 2], vy = U[j + 3];
      if (dt) { const dx = x + ux - px, dy = y + uy - py, q = dx * dx + dy * dy; if (q < R * R) { const l = Math.sqrt(q) || 1, f = (1 - l / R) * 2600; vx += dx / l * f * dt; vy += dy / l * f * dt; } if (kick) { vx += (x - o.w / 2) * 5 + (Math.random() - .5) * 260; vy += (y - o.h * .4) * 4 + (Math.random() - .5) * 260; } vx += (-ux * 120 - vx * 9) * dt; vy += (-uy * 120 - vy * 9) * dt; ux += vx * dt; uy += vy * dt; U[j] = ux; U[j + 1] = uy; U[j + 2] = vx; U[j + 3] = vy; mv = Math.max(mv, Math.abs(vx) + Math.abs(vy)); }
      const r = D[i * 3 + 2] * Math.min(1, e * 1.5), a = (1 - e) * (40 + (i * 7919 % 60)), X = x + ux + Math.sin(i * 12.9) * a, Y = y + uy + Math.cos(i * 78.2) * a; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 6.2832);
    }
    g.fill(); if (mv > 3) o.hot = Math.max(o.hot, .1);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { const o = F.find(q => q.b === e.target); o.vis = e.isIntersecting; if (e.isIntersecting) { build(o); } }), { rootMargin: '30% 0px' }); F.forEach(o => io.observe(o.b));
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => F.forEach(o => o.vis && build(o)), 200); });
  app.near($('#people'), dt => {
    for (const o of F) { if (!o.vis || !o.dots) continue; const r = o.b.getBoundingClientRect(), t = app.reduced ? 1 : Math.max(0, Math.min(1, (app.vh * 1.02 - r.top) / (app.vh * .42) - (o.i % 7) * .05)); if (Math.abs(t - o.in) > .002) { o.in += (t - o.in) * Math.min(1, dt * 9); o.hot = Math.max(o.hot, .05); } o.hot -= dt; if (o.hot > 0) draw(o, dt); }
  });
}
