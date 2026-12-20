// Things arrive as you scroll, and leave the same way when you scroll back up.
// Headings rise letter by letter, stretched, then settle (rebuilt from React Bits' ScrollFloat);
// paragraphs come into focus word by word (from React Bits' ScrollReveal); cards and buttons rise in, left to right.
// Everything is driven by the scroll position itself, never by a timer.
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v, out3 = t => 1 - (1 - t) ** 3;
const pageTop = el => { let y = 0, x = 0; for (let n = el; n; n = n.offsetParent) { y += n.offsetTop; x += n.offsetLeft; } return [y, x]; };

export function reveal(app) {
  const { $$, reduced } = app; if (reduced) return { measure() { }, step() { } };
  const items = [];
  const split = (el, cls, chars) => {
    const walk = n => { for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; } const ws = document.createElement('span'); ws.className = 'rw'; if (chars) for (const ch of w) { const s = document.createElement('span'); s.className = cls; s.textContent = ch; ws.append(s); } else { ws.classList.add(cls); ws.textContent = w; } f.append(ws); }); c.replaceWith(f); }
      else if (c.nodeType === 1 && !c.classList.contains('pd') && !c.classList.contains('sr')) walk(c); } };
    const label = el.textContent.replace(/\s+/g, ' ').trim(); walk(el); el.setAttribute('aria-label', label); return [...el.querySelectorAll('.' + cls)];
  };
  for (const h of $$('main h2, footer h2')) items.push({ el: h, kind: 'h', parts: split(h, 'rc', true) });
  for (const p of $$('main .hd p, footer #say label')) items.push({ el: p, kind: 'p', parts: split(p, 'rv', false) });
  const CARDS = '.rooms button, .room li, .steps li, .asks .ask, #needs button, #cities button, .cta > .btn, .tot > *, .way > fieldset, .foot > p, .foot .tile, .tlab';
  for (const el of $$(CARDS)) if (!el.closest('#top')) items.push({ el, kind: 'c', parts: [el] });

  const paint = (it, e) => {
    if (Math.abs(e - (it.e ?? -1)) < .002) return; it.e = e; const n = it.parts.length; if (it.kind === 'h') it.el.classList.toggle('done', e >= .999);
    it.parts.forEach((q, i) => {
      if (it.kind === 'h') { const t = c01(e * 1.7 - i / n * .7), k = out3(t); q.style.opacity = t >= 1 ? '' : Math.min(1, t * 1.8).toFixed(3); q.style.translate = t >= 1 ? '' : `0 ${((1 - k) * .62).toFixed(3)}em`; q.style.scale = t >= 1 ? '' : `1 ${(1 + (1 - k) * 1.1).toFixed(3)}`; }
      else if (it.kind === 'p') { const t = c01(e * 1.6 - i / n * .6); q.style.opacity = t >= 1 ? '' : (.1 + .9 * t).toFixed(3); q.style.filter = t >= 1 || t <= 0 ? (t <= 0 ? 'blur(5px)' : '') : `blur(${((1 - t) * 5).toFixed(2)}px)`; }
      else { const t = c01(e * 1.3 - (it.lag || 0)), k = out3(t); q.style.opacity = t >= 1 ? '' : t.toFixed(3); q.style.translate = t >= 1 ? '' : `0 ${((1 - k) * 46).toFixed(1)}px`; }
    });
  };
  const measure = () => { const vw = innerWidth; for (const it of items) { const [y, x] = pageTop(it.el); it.y = y; it.h = Math.min(it.el.offsetHeight, (app.vh || innerHeight) * .5); it.lag = it.kind === 'c' ? c01(x / Math.max(1, vw)) * .28 : 0; it.e = -1; } };
  // each thing is fully in as soon as all of it is on screen
  const step = scroll => { const vh = app.vh || innerHeight; for (const it of items) { if (it.y == null || it.el.offsetParent === null) continue; const e = c01((scroll + vh - it.y) / (it.h + vh * .1)); if (e === it.e) continue; if ((e === 0 || e === 1) && it.e === e) continue; paint(it, e); } };
  return { measure, step };
}
