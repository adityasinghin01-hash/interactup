// Stickers on a clipboard. Every sticker rewrites the brief in plain words.
import { NEEDS, CITIES } from '../data/content.js';
export function companies(app) {
  const { $, sound } = app, box = $('#stickers'), slots = $('#slots'), brief = $('#brief'), board = $('#board'), send = $('#bsend'), need = new Set(), city = new Set(); let a = 1.2, va = 0, y = 0, vy = 0;
  const list = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1);
  const mk = (t, c, r, set, i, cls = '') => { const b = document.createElement('button'); b.className = 'sk ' + cls; b.style.cssText = `--c:${c};--r:${r}deg`; b.innerHTML = c === '#5A59C9' ? `<span class="w">${t}</span>` : t; b.setAttribute('aria-pressed', 'false'); b.onclick = () => stick(b, set, i, t, c); box.append(b); return b; };
  const nb = NEEDS.map(([t, c], i) => mk(t, c, [-3, 2, -1.5, 3, -2, 1.5][i], need, i)); box.append(document.createElement('hr')); const cb = CITIES.map((t, i) => mk(t, '#FFF8EA', [1.5, -2, 1, -1, 2, -1.5][i], city, i, 'ct'));
  function stick(b, set, i, t, c) {
    sound.unlock(); const on = !set.has(i); on ? set.add(i) : set.delete(i); b.setAttribute('aria-pressed', on); sound.pop(on ? 1.1 : .6);
    if (on && !app.reduced) { // fly the sticker to the board
      const r = b.getBoundingClientRect(), q = slots.getBoundingClientRect(), f = b.cloneNode(true); f.removeAttribute('aria-pressed'); f.setAttribute('aria-hidden', 'true'); f.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;margin:0;z-index:70;pointer-events:none;opacity:1`; document.body.append(f);
      f.animate([{ transform: 'rotate(0) scale(1.05)' }, { transform: `translate(${(q.left + 60 - r.left) * .55}px,${(q.top - r.top) * .5 - 90}px) rotate(-16deg) scale(1.12)`, offset: .5 }, { transform: `translate(${q.left + 20 - r.left}px,${q.top - r.top}px) rotate(6deg) scale(.6)` }], { duration: 430, easing: 'cubic-bezier(.4,.1,.5,1)' }).onfinish = () => { f.remove(); va += 46 * (Math.random() < .5 ? -1 : 1); vy += 260; sound.thud(.7); render(); };
    } else render();
  }
  function render() {
    const N = [...need].sort(), K = [...city].sort(); slots.innerHTML = N.map(i => `<span style="background:${NEEDS[i][1]}${NEEDS[i][1] === '#5A59C9' ? ';color:#F7ECD8' : ''}">${NEEDS[i][0]}</span>`).join('') + K.map(i => `<span>${CITIES[i]}</span>`).join('');
    const t = N.length ? `We want ${list(N.map(i => NEEDS[i][2]))}${K.length ? ` in ${list(K.map(i => CITIES[i] === 'Smaller cities' ? 'smaller cities' : CITIES[i]))}` : ''}, run by InteractUp students.` : K.length ? `We need students in ${list(K.map(i => CITIES[i] === 'Smaller cities' ? 'smaller cities' : CITIES[i]))}. What can you run for us?` : 'Tap a sticker to start.';
    brief.textContent = t; send.href = 'https://wa.me/918383848516?text=' + encodeURIComponent('Hi InteractUp team, we are a company. ' + (N.length || K.length ? t : 'We would like to work with your students.'));
  }
  render();
  app.near($('#companies'), dt => { const p = app.pointer, r = board.getBoundingClientRect(), n = p.seen && p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom ? (p.x - r.left) / r.width - .5 : 0; va += ((1.2 + n * 2.4 + Math.sin(performance.now() / 1300) * .5 - (app.vel || 0) * .0006 - a) * 90 - va * 6) * dt; a += va * dt; vy += (-y * 200 - vy * 12) * dt; y += vy * dt; board.style.transform = `translateY(${y.toFixed(1)}px) rotate(${a.toFixed(2)}deg)`; board.style.transformOrigin = '50% 0'; });
}
