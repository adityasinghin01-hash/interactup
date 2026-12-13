// The speech bubble out of InteractUp's own logo, alive.
// Its three dots become two eyes and a mouth. Everything is set by a few numbers each frame.
import { INK, COLORS } from './ribbon.js';
const NS = 'http://www.w3.org/2000/svg';
const lerp = (a, b, t) => a + (b - a) * t, f1 = n => n.toFixed(1);
let uid = 0;

export class Voice {
  constructor(host, { color = '#F7ECD8', shade = '#E6D3AE', legs = false, mic = false, wave = false, line = INK, sw = 12, tongue = true, flip = false } = {}) {
    const id = 'v' + uid++; this.tongueOn = tongue;
    const s = this.svg = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-180 -175 360 360'); s.setAttribute('class', 'voice'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<defs><clipPath id="${id}"><use href="#vb"/></clipPath></defs>
<g data-k="legs" fill="none" stroke="${line}" stroke-width="13" stroke-linecap="round" ${legs ? '' : 'display="none"'}><path data-k="l0"/><path data-k="l1"/><path data-k="s0" fill="#fff" stroke-width="7"/><path data-k="s1" fill="#fff" stroke-width="7"/></g>
<g data-k="back"><path data-k="armR" fill="none" stroke="${line}" stroke-width="13" stroke-linecap="round" ${wave ? '' : 'display="none"'}/></g>
<g data-k="body">
 <g ${flip ? 'transform="scale(-1 1)"' : ''}><use href="#vb" fill="${color}" stroke="${INK}" stroke-width="${sw * 2}" stroke-linejoin="round"/>
 <use href="#vb" fill="${color}"/></g>
 <g ${flip ? 'transform="scale(-1 1)"' : ''} clip-path="url(#${id})"><path d="M-150 10C-150 100-70 116 4 112S140 70 150 -10L160 150H-160Z" fill="${shade}"/><g data-k="fill" style="display:none">${[0, 1, 2, 3].map(i => `<path data-k="f${i}"/>`).join('')}</g></g>
 <g data-k="face"><g fill="${INK}"><ellipse data-k="e0"/><ellipse data-k="e1"/></g><circle data-k="h0" r="5" fill="#fff"/><circle data-k="h1" r="5" fill="#fff"/>
  <path data-k="b0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path data-k="b1" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  <circle data-k="c0" cx="-84" cy="26" r="15" fill="#F27DB4"/><circle data-k="c1" cx="84" cy="26" r="15" fill="#F27DB4"/>
  <path data-k="mouth" fill="${INK}" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path data-k="tongue" fill="#FF7A3D"/></g>
</g>
<g data-k="front">${mic ? `<path data-k="armL" fill="none" stroke="${line}" stroke-width="13" stroke-linecap="round"/><g data-k="mic"><rect x="-11" y="4" width="22" height="66" rx="9" fill="#5A59C9" stroke="${INK}" stroke-width="6"/><circle cx="0" cy="-14" r="27" fill="#F7C04A" stroke="${INK}" stroke-width="6"/><path d="M-22-24h44M-25-10h50M-8-39v50M9-39v50" stroke="${INK}" stroke-width="3" fill="none"/></g>` : ''}</g>`;
    this.k = {}; s.querySelectorAll('[data-k]').forEach(e => this.k[e.dataset.k] = e);
    host.append(s); this.host = host;
    Object.assign(this, { dots: 0, open: .2, mood: 1, lookX: 0, lookY: 0, lx: 0, ly: 0, blink: 0, nextBlink: 1 + Math.random() * 3, sq: 0, sqv: 0, tilt: 0, tiltv: 0, tiltTo: 0, run: 0, phase: Math.random() * 6, hang: 0, fill: 0, fillS: 1, t: Math.random() * 9, micA: 0, cheer: 0, o: .2 });
  }
  mouthX() { return this.lx * 15; }
  bump(v = 1) { this.sqv += 5 * v; }
  step(dt) {
    const k = this.k, a = (n, o) => { for (const q in o) k[n].setAttribute(q, o[q]); };
    this.t += dt; const t = this.t;
    // springs
    this.sqv += (-this.sq * 190 - this.sqv * 11) * dt; this.sq += this.sqv * dt;
    this.tiltv += ((this.tiltTo - this.tilt) * 120 - this.tiltv * 10) * dt; this.tilt += this.tiltv * dt;
    this.lx += (this.lookX - this.lx) * Math.min(1, dt * 11); this.ly += (this.lookY - this.ly) * Math.min(1, dt * 11);
    this.o += (this.open - this.o) * Math.min(1, dt * 22); this.m = (this.m ?? this.mood) + (this.mood - (this.m ?? this.mood)) * Math.min(1, dt * 5);
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = 1.6 + Math.random() * 3.4; } this.blink = Math.max(0, this.blink - dt * 7);
    const d = this.dots, m = this.m, shy = Math.max(0, -m), br = Math.sin(t * 2.1) * .012;
    const sx = 1 + this.sq * .2 - br, sy = 1 - this.sq * .2 + br, shake = shy * Math.sin(t * 38) * 1.6 * (1 - d);
    a('body', { transform: `translate(${f1(shake)} ${f1(Math.abs(this.run) > .1 ? -Math.abs(Math.sin(this.phase)) * 9 : 0)}) rotate(${f1(this.tilt)}) translate(0 125) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 -125)` });
    // face: logo dots (d = 1) → eyes and mouth (d = 0)
    const ex = lerp(46, 58, d), ey = lerp(-34, 5.5, d), bl = 1 - Math.sin(Math.min(1, this.blink) * Math.PI) * .92 * (1 - d);
    const rx = lerp(15 + shy * 3, 17.5, d), ry = lerp(21 + shy * 4, 17.5, d) * bl, gx = this.lx * 17 * (1 - d), gy = this.ly * 12 * (1 - d);
    const ty = i => d * -Math.max(0, Math.sin(t * 5.2 - i * .75)) * 13;
    a('e0', { cx: f1(-ex + gx), cy: f1(ey + gy + ty(0)), rx: f1(rx), ry: f1(ry) }); a('e1', { cx: f1(ex + gx), cy: f1(ey + gy + ty(2)), rx: f1(rx), ry: f1(ry) });
    a('h0', { cx: f1(-ex + 5 + gx * 1.15), cy: f1(ey - 8 + gy), opacity: d > .5 || bl < .5 ? 0 : 1 }); a('h1', { cx: f1(ex + 5 + gx * 1.15), cy: f1(ey - 8 + gy), opacity: d > .5 || bl < .5 ? 0 : 1 });
    const bo = shy * (1 - d); a('b0', { d: `M${f1(-ex - 15 + gx)} ${f1(ey - 34 + gy)}q15 -10 28 -16`, opacity: bo }); a('b1', { d: `M${f1(ex + 15 + gx)} ${f1(ey - 34 + gy)}q-15 -10 -28 -16`, opacity: bo });
    const co = (1 - d) * .75; a('c0', { opacity: co, cx: f1(-86 + gx * .8) }); a('c1', { opacity: co, cx: f1(86 + gx * .8) });
    const o = this.o, mx = gx * .9, my = lerp(24, 5.5, d) + gy * .7;
    if (d > .55) { const r = 17.5, y = my + ty(1); a('mouth', { d: `M${-r} ${f1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, 'stroke-width': 0, fill: INK }); a('tongue', { d: '' }); this.mouth = { x: 0, y }; }
    else {
      const conf = Math.max(0, m), w = lerp(lerp(17, 44, conf), 46, Math.min(1, o * 1.1)) * (shy > .5 ? lerp(.8, 1, o) : 1), dep = 8 + o * 62;
      if (shy > .35 && o < .22) { const q = 5 + Math.sin(t * 9) * 2; a('mouth', { d: `M${f1(mx - 26)} ${f1(my + 8)}q6.5 ${-q * 1.6} 13 0t13 0t13 0t13 0`, fill: 'none', 'stroke-width': 7 }); a('tongue', { d: '' }); }
      else if (o < .12) { a('mouth', { d: `M${f1(mx - w * .8)} ${f1(my)}q${f1(w * .8)} ${f1(26 * (.3 + conf))} ${f1(w * 1.6)} 0`, fill: 'none', 'stroke-width': 8 }); a('tongue', { d: '' }); }
      else { a('mouth', { d: `M${f1(mx - w)} ${f1(my)}Q${f1(mx)} ${f1(my + 9)} ${f1(mx + w)} ${f1(my)}C${f1(mx + w)} ${f1(my + dep * 1.18)} ${f1(mx - w)} ${f1(my + dep * 1.18)} ${f1(mx - w)} ${f1(my)}Z`, fill: INK, 'stroke-width': 7 }); a('tongue', { d: o > .3 && this.tongueOn ? `M${f1(mx - w * .58)} ${f1(my + dep * .72)}Q${f1(mx)} ${f1(my + dep * .42)} ${f1(mx + w * .58)} ${f1(my + dep * .72)}Q${f1(mx)} ${f1(my + dep * 1.02)} ${f1(mx - w * .58)} ${f1(my + dep * .72)}Z` : '' }); }
      this.mouth = { x: mx, y: my + dep * .4 };
    }
    // colour filling up while the page loads, then swallowed into the mouth
    if (this.fill > .001) {
      k.fill.style.display = ''; const top = 135 - this.fill * 275, C = COLORS, h = 70;
      for (let i = 0; i < 4; i++) { const y = top + i * h, w = 8 * (1 - this.fill * .3), q = Math.sin(t * 3.2 + i) * w; a('f' + i, { fill: C[i], d: `M-160 ${f1(y + q)}C-90 ${f1(y - 14 - q)} -40 ${f1(y + 16 + q)} 10 ${f1(y - q)}S110 ${f1(y + 14 + q)} 160 ${f1(y - q)}V170H-160Z` }); }
      a('fill', { transform: `translate(0 ${f1(my)}) scale(${this.fillS.toFixed(3)}) translate(0 ${f1(-my)})`, opacity: this.fillS < .05 ? 0 : 1 });
    } else k.fill.style.display = 'none';
    // limbs (hidden while it is still the logo)
    const lo = Math.max(0, 1 - d * 1.6); k.front.setAttribute('opacity', lo); k.back.setAttribute('opacity', lo);
    if (k.legs.getAttribute('display') !== 'none') {
      this.phase += this.run * dt; const R = Math.min(1, Math.abs(this.run) / 9), H = this.hang;
      for (const i of [0, 1]) {
        const ph = this.phase + i * Math.PI, hx = i ? 30 : -30, stx = hx * 1.1, sty = 170;
        let fx = lerp(stx, Math.sin(ph) * 46 * Math.sign(this.run || 1), R), fy = lerp(sty, 172 - Math.max(0, Math.cos(ph)) * 34, R);
        fx = lerp(fx, hx + Math.sin(t * 5 + i * 2) * 15, H); fy = lerp(fy, 172 + Math.sin(t * 6 + i * 3) * 8, H);
        const kx = (hx + fx) / 2 + (this.run < -.5 ? -14 : 14) * R, ky = (112 + fy) / 2 - 4;
        a('l' + i, { d: `M${hx} 104Q${f1(kx)} ${f1(ky)} ${f1(fx)} ${f1(fy)}` });
        const dir = this.run < -.5 ? -1 : 1; a('s' + i, { d: `M${f1(fx - 12 * dir)} ${f1(fy + 12)}q${-2 * dir} -20 ${14 * dir} -20q${10 * dir} 2 ${16 * dir} 8q${12 * dir} 2 ${12 * dir} 12Z` });
      }
    }
    if (k.armL) { const q = Math.sin(t * 2.4) * 5 - this.micA * 26, ax = -186 + this.micA * 58, ay = -22 + q; a('armL', { d: `M-136 24Q${f1(ax + 6)} ${f1(ay + 92)} ${f1(ax + 4)} ${f1(ay + 46)}` }); a('mic', { transform: `translate(${f1(ax)} ${f1(ay - 16)}) rotate(${f1(-14 + this.micA * 44 + Math.sin(t * 2.4) * 4)})` }); }
    if (wv(k.armR)) { const c = this.cheer, q = Math.sin(t * lerp(2, 13, c)) * lerp(4, 20, c); a('armR', { d: `M130 18Q${f1(172)} ${f1(lerp(64, 10, c))} ${f1(lerp(168, 186, c) + q * c)} ${f1(lerp(84, -62, c) + q * .4)}` }); }
  }
  // look at a point given in client pixels
  watch(X, Y, rect = this.svg.getBoundingClientRect()) { const dx = X - (rect.left + rect.width / 2), dy = Y - (rect.top + rect.height * .45), l = Math.hypot(dx, dy) || 1, q = Math.min(1, l / 260); this.lookX = dx / l * q; this.lookY = dy / l * q; }
}
const wv = e => e && e.getAttribute('display') !== 'none';
