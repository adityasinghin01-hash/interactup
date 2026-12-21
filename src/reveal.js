// Things arrive as you scroll, and leave as you scroll on: nothing just slides under the header.
// Coming in: headings rise letter by letter, stretched, then settle (rebuilt from React Bits' ScrollFloat);
// paragraphs rise in word by word (after React Bits' ScrollReveal, without blur: blur is slow in Safari); cards and buttons rise in, left to right.
// Going out (near the top of the screen): letters lift and stretch away left to right, words lift and fade, cards lift and fade.
// Everything is driven by the scroll position itself, never by a timer, so scrolling back plays it all in reverse.
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v, out3 = t => 1 - (1 - t) ** 3, io2 = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const pageTop = el => { let y = 0, x = 0; for (let n = el; n; n = n.offsetParent) { y += n.offsetTop; x += n.offsetLeft; } return [y, x]; };

export function reveal(app) {
  const { $$, reduced } = app; if (reduced) return { measure() { }, step() { } };
  const items = [], known = new WeakSet();
  const split = (el, cls, chars) => {
    const walk = n => { for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.append(w); return; } const ws = document.createElement('span'); ws.className = 'rw'; if (chars) for (const ch of w) { const s = document.createElement('span'); s.className = cls; s.textContent = ch; ws.append(s); } else { ws.classList.add(cls); ws.textContent = w; } f.append(ws); }); c.replaceWith(f); }
      else if (c.nodeType === 1 && !c.classList.contains('pd') && !c.classList.contains('sr')) walk(c); } };
    const label = el.textContent.replace(/\s+/g, ' ').trim(); walk(el); el.setAttribute('aria-label', label); return [...el.querySelectorAll('.' + cls)];
  };
  const add = (el, kind, parts) => { known.add(el); items.push({ el, kind, parts }); };
  const CARDS = '.rooms button, .room li, .steps li, .asks .ask, #needs button, #cities button, .cta > .btn, .tot > *, .way > fieldset, .foot > p, .foot .tile, .tlab, .topic, .clip, .asof, .calnote, .who, #brief, .rng, .foot small';
  // things drawn later (questions, chips) are picked up the next time the page is measured
  const scan = () => {
    for (const h of $$('main h2, footer h2')) if (!known.has(h)) add(h, 'h', split(h, 'rc', true));
    for (const p of $$('main .hd p, footer #say label')) if (!known.has(p)) add(p, 'p', split(p, 'rv', false));
    for (const el of $$(CARDS)) if (!known.has(el) && !el.closest('#top, .rmap, #tripmap, .posters') && !items.some(it => it.el.contains(el) && it.kind === 'c')) add(el, 'c', [el]);
  };
  scan();

  const paint = (it, e, x) => {
    if (Math.abs(e - (it.e ?? -1)) < .002 && Math.abs(x - (it.x ?? -1)) < .002) return; it.e = e; it.x = x; const n = it.parts.length;
    if (it.kind === 'h') { it.el.classList.toggle('done', e >= .999); it.el.style.setProperty('--x', x > .001 ? io2(c01(x * 1.25)).toFixed(3) : 0); }
    it.parts.forEach((q, i) => {
      if (it.kind === 'h') {
        const t = c01(e * 1.7 - i / n * .7), k = out3(t), u = io2(c01(x * 1.6 - i / n * .6));
        if (t >= 1 && u <= 0) { q.style.opacity = q.style.translate = q.style.scale = ''; return; }
        q.style.opacity = (Math.min(1, t * 1.8) * (1 - u)).toFixed(3);
        q.style.translate = `0 ${((1 - k) * .62 - u * .5).toFixed(3)}em`; q.style.scale = `1 ${((1 + (1 - k) * 1.1) * (1 + u * .7)).toFixed(3)}`;
      } else if (it.kind === 'p') {
        const t = c01(e * 1.6 - i / n * .6), u = io2(c01(x * 1.5 - i / n * .5));
        if (t >= 1 && u <= 0) { q.style.opacity = q.style.translate = ''; return; }
        q.style.opacity = ((.1 + .9 * t) * (1 - u)).toFixed(3); q.style.translate = `0 ${((1 - out3(t)) * .45 - u * .35).toFixed(3)}em`;
      } else {
        const t = c01(e * 1.3 - (it.lag || 0)), k = out3(t), u = io2(c01(x * 1.2 - (it.lag || 0) * .5));
        if (t >= 1 && u <= 0) { q.style.opacity = q.style.translate = q.style.scale = ''; return; }
        q.style.opacity = (t * (1 - u)).toFixed(3); q.style.translate = `0 ${((1 - k) * 46 - u * 30).toFixed(1)}px`; q.style.scale = u > 0 ? (1 - u * .05).toFixed(3) : '';
      }
    });
  };
  const measure = () => { scan(); const vw = innerWidth; for (const it of items) { const [y, x] = pageTop(it.el); it.y = y; it.fh = it.el.offsetHeight; it.h = Math.min(it.fh, (app.vh || innerHeight) * .5); it.lag = it.kind === 'c' ? c01(x / Math.max(1, vw)) * .28 : 0; it.e = it.x = -1; } };
  // in: fully in as soon as all of it is on screen. out: starts just below the header and ends as it goes under it
  const step = scroll => {
    const vh = app.vh || innerHeight, sm = (app.w || innerWidth) <= 900, X0 = sm ? 132 : 168, X0c = sm ? 112 : 142;
    for (const it of items) {
      if (it.y == null || it.el.offsetParent === null) continue; const r = it.y - scroll;
      if (r > vh + 40 || r + it.fh < -vh * .5) { if (it.e === 0 || it.x === 1) continue; }
      const e = c01((scroll + vh - it.y) / (it.h + vh * .1));
      const x = it.kind === 'c' ? c01((X0c - r) / Math.max(130, it.fh * .75)) : c01((X0 - (r + it.fh * .5)) / 118);
      paint(it, e, x);
    }
  };
  return { measure, step };
}
