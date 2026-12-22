// The loading screen. The yellow one stands alone; everything the page needs is fetched and unpacked now, and each thing that arrives brings more people in around it.
// When it is all here, they duck, and the real crowd comes up in the same places on the same blue.
import { mob } from './forms.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), pic = src => { const i = new Image(); i.src = src; return i.decode(); };
export function loader({ first, reduced }) {
  const ld = document.getElementById('load'), num = ld.querySelector('b'), me = ld.querySelector('i'), t0 = performance.now(), min = first ? (reduced ? 300 : 1500) : 200, small = innerWidth <= 760;
  const part = {}; let shown = 0, spots = null, up = 0, over = false; // each part of the work has a fixed share of the hundred, so the count never goes backwards
  const job = (name, share, list) => { const p = part[name] = { share, n: list.length || 1, got: 0, at: performance.now() }; return Promise.all(list.map(x => Promise.resolve(x).catch(() => { }).then(() => { p.got++; }))); };
  const real = () => Object.values(part).reduce((a, p) => a + p.share * Math.min(1, Math.max(p.got / p.n, p.n === 1 ? .85 * (1 - Math.exp((p.at - performance.now()) / 1600)) : 0)), 0) / 100; // one big file cannot say how far it is, so its share fills slowly and only finishes when the file is here
  if (first) Promise.all([0, 1, 2, 3, 4].map(i => pic(`/rooms/w${i}.webp`))).then(() => { // where they come to stand: all around, never over the words or the logo
    const W = innerWidth, H = innerHeight, r = small ? 25 : Math.max(32, Math.min(44, W * .027)), cx = W / 2, cy = H * .5, a = small ? W * .42 : 250, b = small ? 150 : 200;
    spots = mob({ x: -r * .4, y: r, w: W + r * .8, h: H + r }, small ? 60 : 120, r, { s: 4, clear: (x, y) => ((x - cx) / (a + r)) ** 2 + ((y - r - cy) / (b + r)) ** 2 < 1 || (y < (small ? 150 : 170) && (small ? x < 130 : x < W * .045 + 170)) }).map(p => ({ ...p, d: Math.hypot(p.x - cx, p.y - cy), i: Math.max(0, Math.min(4, Math.round((p.x / W) * 4))), r })).sort((p, q) => p.d - q.d);
  }).catch(() => { });
  const put = () => { const p = spots[up++], w = p.r * 4.1, e = new Image(); e.src = `/rooms/w${p.i}.webp`; e.alt = ''; e.className = 'lf'; e.style.cssText = `width:${w.toFixed(0)}px;left:${(p.x - w / 2).toFixed(0)}px;top:${(p.y - w * .69).toFixed(0)}px;z-index:${Math.round(p.y)};--o:${Math.round(p.d * .32)}ms`; ld.append(e); };
  const step = () => { if (over) return; requestAnimationFrame(step); const el = performance.now() - t0; shown = Math.max(shown, Math.min(real(), el / min)); num.textContent = Math.round(shown * 100); if (spots) for (let k = 0; k < 5 && up < shown * spots.length; k++) put(); }; requestAnimationFrame(step);
  return {
    job, pic,
    async all(list, cap) { await Promise.race([Promise.all(list), wait(Math.max(0, cap - (performance.now() - t0)))]); for (const p of Object.values(part)) p.got = p.n; const left = min - (performance.now() - t0); if (left > 0) await wait(left); if (first) await wait(140); }, // slow line: after the cap the page opens and the rest keeps coming behind it
    async leave(to) { // to: where the real yellow one will stand { x, y (its feet), r }
      over = true; num.textContent = 100; if (!to) { await ld.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : 240, fill: 'forwards' }).finished; ld.remove(); return; }
      ld.classList.add('bye'); const a = me.getBoundingClientRect(), w = to.r * 4.52, k = w / a.width, dx = to.x - (a.left + a.width / 2), dy = to.y - (a.top + a.height * .724), tf = (x, y, sx, sy = sx) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
      await me.animate([{ transform: 'none', easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: tf(0, 0, 1.12, .84), offset: .16, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: tf(dx * .5, Math.min(dy, 0) - 150, (1 + k) / 2 * .96, (1 + k) / 2 * 1.06), offset: .56, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: tf(dx, dy, k) }], { duration: 760, fill: 'forwards' }).finished;
    }, end() { ld.remove(); }
  };
}
