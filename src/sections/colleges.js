// The ribbon is the road to Delhi. Drive the bus to choose the days; its weight bends the road.
import { STOPS } from '../data/content.js'; import { drag } from '../throw.js';
const inr = n => '₹' + new Intl.NumberFormat('en-IN').format(n), C = ['#F27DB4', '#fff', '#FF7A3D', '#7C7AF2', '#F27DB4'];
export function colleges(app) {
  const { $, sound, strands: S } = app, bus = $('#bus'), road = $('#road'), stops = $('#stops'), st = $('#st'); let days = 3, kids = 40, u = (3 - 1) / 6, held = false, v = 0, shown = 0, seats = 0, key = '', rg = null, wheel = 0, by = 0, bvy = 0, ang = 0;
  stops.innerHTML = STOPS.map((s, i) => `<li><span class="pin"></span><b>Day ${i + 1}</b><span>${s}</span></li>`).join(''); const li = [...stops.children];
  bus.innerHTML = `<svg viewBox="0 0 190 112"><g class="bd"><path d="M14 92V34q0-20 20-20h116q16 0 22 18l10 30v30z" fill="#FFC533" stroke="#1F1C1D" stroke-width="5" stroke-linejoin="round"/><g class="w"></g><path d="M150 28h6q8 0 12 13l5 16h-23z" fill="#fff" stroke="#1F1C1D" stroke-width="4" stroke-linejoin="round"/><rect x="172" y="74" width="12" height="9" rx="4" fill="#fff" stroke="#1F1C1D" stroke-width="3"/><text x="25" y="76" font-family="Anek Latin Variable" font-weight="800" font-size="15.500" fill="#1F1C1D">InteractUp to Delhi</text></g><g class="wh"><g><circle r="15" fill="#1F1C1D"/><circle r="6" fill="#fff"/><path d="M-11 0h22M0-11v22" stroke="#fff" stroke-width="2.500"/></g></g><g class="wh"><g><circle r="15" fill="#1F1C1D"/><circle r="6" fill="#fff"/><path d="M-11 0h22M0-11v22" stroke="#fff" stroke-width="2.500"/></g></g></svg>`;
  const wg = bus.querySelector('.w'), body = bus.querySelector('.bd'), wh = [...bus.querySelectorAll('.wh')];
  const heads = [0, 1, 2, 3, 4].map(i => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<rect x="${24 + i * 25}" y="27" width="20" height="28" rx="6" fill="#1F1C1D"/><g class="h"><circle cx="${34 + i * 25}" cy="45" r="8.500" fill="${C[i]}"/><circle cx="${31.500 + i * 25}" cy="44" r="1.500" fill="#1F1C1D"/><circle cx="${36.500 + i * 25}" cy="44" r="1.500" fill="#1F1C1D"/><path d="M${31 + i * 25} 47.500q3 3 6 0" stroke="#1F1C1D" stroke-width="1.500" fill="none"/></g>`; wg.append(g); return { g: g.querySelector('.h'), y: 22, v: 0 }; });
  const total = () => {
    $('#nst').textContent = kids; $('#nd').textContent = days + ' days'; st.style.setProperty('--v', (kids - 20) / 180 * 100 + '%'); li.forEach((l, i) => { l.classList.toggle('in1', i < days); l.lastElementChild.textContent = i === days - 1 ? 'Grand finale, awards' : STOPS[i]; }); bus.setAttribute('aria-valuenow', days); bus.setAttribute('aria-valuetext', days + ' days');
    $('#qsend').href = 'https://wa.me/918383848516?text=' + encodeURIComponent(`Hi InteractUp team, we are from a college and want to plan a New Delhi immersion for ${kids} students over ${days} days. Your site shows a starting price of ${inr(kids * days * 3000)}. Please send us a proposal.`);
  };
  st.oninput = () => { const k = +st.value; if (k !== kids) { sound.blip(300 + k * 3, 340 + k * 3, .03, .05); bvy -= 40; const s = Math.ceil(k / 45); heads.forEach((h, i) => { if (Math.random() < .4) h.v -= 60; }); } kids = k; total(); };
  const setDays = d => { d = Math.max(2, Math.min(7, d)); if (d !== days) { days = d; sound.tick(); sound.pluck(d % 4, .25); bvy -= 120; total(); } };
  bus.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); setDays(days + k); } });
  const span = () => app.road ? (app.road.v ? app.road.y1 - app.road.y0 - 70 : (app.road.x1 - app.road.x0)) : 1;
  drag(bus, app, { start: () => { held = true; sound.blip(140, 190, .2, .2, 'square'); }, move: (dx, dy) => { const d = (app.road?.v ? dy : dx) / span(); u = Math.max(0, Math.min(1, u + d)); v = d; setDays(Math.round(u * 6) + 1); }, end: (a, b, d) => { held = false; if (d < 6) { sound.blip(330, 320, .18, .25, 'square'); setTimeout(() => sound.blip(330, 320, .22, .25, 'square'), 150); bvy -= 300; heads.forEach(h => { h.v -= 160; }); } } });
  stops.style.pointerEvents = 'none'; li.forEach((l, i) => { l.style.pointerEvents = 'auto'; l.style.cursor = 'pointer'; l.onclick = () => { sound.unlock(); setDays(i + 1); }; });
  total(); let pu = u;
  app.near($('#colleges'), dt => {
    const r = app.road, s = S.d; if (!r || !s.n || !app.boxes) return; const b = app.boxes(road), k = s.n + '|' + Math.round(b.y); const sm = r.v;
    if (k !== key) { key = k; let a = -1, z = -1; if (sm) { for (let i = 0; i < s.n; i++) if (Math.abs(s.x[i] - r.x) < 3 && s.y[i] > r.y0 && s.y[i] < r.y1) { if (a < 0) a = i; z = i; } } else for (let i = 0; i < s.n; i++) if (s.x[i] > r.x0 && s.x[i] < r.x1 && s.y[i] > r.y0 && s.y[i] < r.y1) { if (a < 0) a = i; z = i; } rg = a >= 0 ? [a, z] : null;
      if (rg) li.forEach((l, i) => { const q = s.point(rg[0] + (rg[1] - rg[0]) * i / 6); if (sm) { l.style.left = '74px'; l.style.top = q.y - b.y - 16 + 'px'; } else { l.style.left = q.x - b.x + 'px'; l.style.top = q.y - b.y + s.w / 2 + 16 + 'px'; } }); }
    if (!rg) return;
    if (!held) { const T = (days - 1) / 6; v += ((T - u) * 60 - v * 60 * .22) * dt * .5; u += (T - u) * Math.min(1, dt * 9); }
    const i = rg[0] + (rg[1] - rg[0]) * u, q = s.point(i), q0 = s.point(Math.max(0, i - 8)), q1 = s.point(Math.min(s.n - 1, i + 8)), du = (u - pu) / Math.max(dt, .004); pu = u; wheel += du * (rg[1] - rg[0]) * 7 * dt / 15 * 57.3;
    // weight on the road
    if (!sm && s.rev > i) { const w = 1.2 + kids * .016; for (let c = 0; c < 1; c++) for (let j = -26; j <= 26; j++) { const n = Math.round(i) + j; if (n > 1 && n < s.n - 2) s.v[c][n] += s.ny[n] * w * .1 * Math.exp(-j * j / 160) * Math.min(1, dt * 60); } }
    const dip = sm ? 0 : s.u[0][Math.round(i)] * q.ny; bvy += (-by * 260 - bvy * 13 + Math.sin(performance.now() / 90) * Math.min(60, Math.abs(du) * 900)) * dt; by += bvy * dt;
    const A = sm ? 0 : Math.atan2(q1.y - q0.y, q1.x - q0.x) * 57.3; ang += (A - ang) * Math.min(1, dt * 14); const show = s.rev > i - 4 || app.reduced ? 1 : 0; bus._s = (bus._s ?? 0) + (show - (bus._s ?? 0)) * Math.min(1, dt * 8);
    bus.style.transform = `translate3d(${(q.x - b.x).toFixed(1)}px,${(q.y - b.y + dip - (sm ? -36 : s.w / 2 + 1)).toFixed(1)}px,0) rotate(${ang.toFixed(1)}deg) scale(${bus._s.toFixed(3)})`; bus.style.transformOrigin = '50% 100%';
    body.setAttribute('transform', `translate(0 ${by.toFixed(1)}) rotate(${Math.max(-5, Math.min(5, -du * 5)).toFixed(2)} 95 92)`); wh.forEach((w, n) => { w.setAttribute('transform', `translate(${n ? 146 : 48} 95)`); w.firstElementChild.setAttribute('transform', `rotate(${wheel.toFixed(0)})`); });
    const full = Math.min(5, Math.ceil(kids / 40)); heads.forEach((h, n) => { const T = n < full ? 0 : 22; h.v += ((T - h.y) * 170 - h.v * 10 + (Math.abs(du) > .1 ? Math.sin(performance.now() / 70 + n) * 160 : 0)) * dt; h.y += h.v * dt; h.g.setAttribute('transform', `translate(0 ${h.y.toFixed(1)})`); h.g.style.opacity = h.y > 15 ? 0 : 1; });
    const T = kids * days * 3000; if (Math.abs(T - shown) > 1) { shown += (T - shown) * Math.min(1, dt * 11); if (Math.abs(T - shown) < 500) shown = T; $('#sum').textContent = inr(Math.round(shown / 1000) * 1000); }
  }).on = true;
}
