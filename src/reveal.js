// Things arrive once, calmly, and then stay put until they scroll away like any page.
// When an item's top comes onto the screen it rises 16 px and fades in (CSS does the motion:
// .ent-on, 520 ms ease-out). Siblings in the same row follow each other by 70 ms. No stretching, no blur,
// no fading out near the header: what you can see, you can read.
import { tab, saveTab } from './state.js';
export function reveal(app) {
  const { $$, reduced } = app; if (reduced) return { measure() { }, step() { } };
  const SEL = 'main h2, footer h2, .beat h3, .beat h4, .beat .bl, .beat .ok, .gets li, main .hd p, footer #say, .posters, .spk, .proof, .street, .seg, .tp, .rooms, .scene, .road, .steps li, .ask, #needs, #cities, .cta, #tripmap, .plan, .fr, .asof, .who, #brief, .foot small, #faces .fc, #field .sign';
  const items = [], known = new WeakSet(), seen = new Set(tab.arr), nth = {}; let dirty = false;
  const scan = () => {
    for (const el of $$(SEL)) { if (known.has(el) || el.closest('#top, .rmap')) continue; if (items.some(it => it.el.contains(el))) continue; known.add(el); const n = (el.closest('section,footer')?.id || '') + ' ' + (el.id || el.classList[0] || el.tagName), key = n + ' ' + (nth[n] = (nth[n] ?? -1) + 1), on = seen.has(key); el.classList.add('ent'); if (on) el.classList.add('ent-on', 'done'); items.push({ el, key, on }); }
    // a little delay for things standing side by side, left to right
    for (const it of items) { const p = it.el.parentElement, sib = p ? [...p.children].filter(c => c.classList.contains('ent')) : []; const i = sib.indexOf(it.el); it.el.style.setProperty('--rd', Math.min(i, 6) * 70 + 'ms'); }
  };
  scan();
  let fr = 0;
  const measure = () => { scan(); for (const it of items) { let y = 0; for (let n = it.el; n; n = n.offsetParent) y += n.offsetTop; it.y = y; } fr = 0; };
  // reads only (cached positions), then one class flip per item, once
  const step = scroll => {
    if (fr++ % 4 || !app.ready) return; const line = scroll + (app.vh || innerHeight) - 30;
    for (const it of items) { if (it.on || it.y == null) continue; if (it.y < line) { it.on = true; it.el.classList.add('ent-on'); if (it.el.tagName === 'H2') it.el.classList.add('done'); seen.add(it.key); dirty = true; } }
    if (dirty) { dirty = false; tab.arr = [...seen]; saveTab(); }
  };
  return { measure, step };
}
