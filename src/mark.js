// Review marks: open the site with ?mark, draw a box or circle on anything, write a note in its text box, then Save.
// Loaded only when the address has ?mark, so visitors never download it. Notes stay in this browser until saved.
const KEY = 'iu-marks-v3', CATS = { fault: ['Fault', '#FF3B30'], dull: ['Dull', '#FF8A00'], idea: ['Idea', '#A23BEC'] };
const css = `
.mk-root{font:500 14px/1.35 system-ui,-apple-system,sans-serif;color:#111;letter-spacing:0}
.mk-layer{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483000;pointer-events:none}
.mk-fx{position:fixed;inset:0;z-index:2147483000;pointer-events:none}
.mk-hide .mk-layer,.mk-hide .mk-fx{display:none}
.mk-m{position:absolute;border:3px solid var(--c);box-shadow:0 0 0 1.5px #fff,inset 0 0 0 1.5px #fff;border-radius:6px;pointer-events:none}
.mk-m.circle{border-radius:50%}.mk-m.note{width:26px!important;height:26px!important;margin:-13px 0 0 -13px;border-radius:50% 50% 50% 4px;background:var(--c)}
.mk-m.flash{animation:mkf .5s 3}@keyframes mkf{50%{box-shadow:0 0 0 8px color-mix(in srgb,var(--c) 40%,transparent)}}
.mk-n{position:absolute;left:-3px;top:-3px;transform:translate(-50%,-50%);min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:var(--c);color:#fff;font:700 13px/24px system-ui;text-align:center;box-shadow:0 0 0 2px #fff}
.mk-m.note .mk-n{left:50%;top:50%;box-shadow:none;background:none}.mk-m.circle .mk-n{left:14.6%;top:14.6%}
.mk-card{position:absolute;width:min(270px,calc(100vw - 24px));background:#fff;border-radius:12px;box-shadow:0 0 0 2px var(--c),0 10px 30px rgba(0,0,0,.25);pointer-events:auto;overflow:hidden}
.mk-card header{display:flex;align-items:center;gap:6px;padding:7px 8px;background:var(--c);color:#fff;cursor:grab;touch-action:none;user-select:none}
.mk-card header b{font:700 14px system-ui;margin-right:auto}
.mk-card header button{all:unset;cursor:pointer;font:600 12px system-ui;padding:3px 8px;border-radius:20px;background:rgba(255,255,255,.22)}
.mk-card header button.on{background:#fff;color:var(--c)}
.mk-card header .x{padding:3px 7px;font-size:14px}
.mk-card textarea{display:block;width:100%;box-sizing:border-box;min-height:64px;border:0;outline:0;resize:none;padding:9px 10px 4px;font:500 14px/1.4 system-ui;color:#111;background:#fff}
.mk-card small{display:block;padding:0 10px 8px;color:#777;font:500 11px/1.3 system-ui}
.mk-cap{position:fixed;inset:0;z-index:2147483002;cursor:crosshair;touch-action:none;background:rgba(17,17,17,.06)}
.mk-draft{position:fixed;border:3px dashed #FF3B30;pointer-events:none;border-radius:6px}.mk-draft.circle{border-radius:50%}
.mk-bar{position:fixed;left:12px;bottom:12px;z-index:2147483003;display:flex;gap:4px;align-items:center;padding:5px;background:#111;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.35);touch-action:none}
.mk-bar button{all:unset;cursor:pointer;color:#fff;font:600 13px system-ui;padding:8px 10px;border-radius:9px;white-space:nowrap}
.mk-bar button:hover{background:#333}.mk-bar button.on{background:#FF3B30}
.mk-bar .grip{cursor:grab;color:#888;padding:8px 4px}.mk-bar i{width:1px;height:22px;background:#444;margin:0 2px}
.mk-list{position:fixed;left:12px;bottom:66px;z-index:2147483003;width:min(340px,calc(100vw - 24px));max-height:55vh;overflow:auto;background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.3);padding:6px}
.mk-list div{display:flex;gap:8px;padding:8px;border-radius:8px;cursor:pointer}.mk-list div:hover{background:#f2f2f2}
.mk-list span{flex:none;min-width:22px;height:22px;border-radius:11px;color:#fff;font:700 12px/22px system-ui;text-align:center}
.mk-list p{margin:0;font:500 13px/1.35 system-ui;color:#111}.mk-list em{color:#888;font-style:normal}
.mk-list footer{display:flex;justify-content:space-between;padding:6px 8px 2px;color:#888;font:500 12px system-ui}
.mk-list footer button{all:unset;cursor:pointer;color:#FF3B30;font-weight:600}
.mk-toast{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:2147483004;background:#111;color:#fff;padding:10px 16px;border-radius:10px;font:600 14px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.3)}
@media (max-width:600px){.mk-bar button{padding:8px 8px;font-size:13px}.mk-bar button span{display:none}.mk-bar [data-t]{font-size:17px;padding:5px 9px}}`;

let data = load(), tool = null, hidden = false, listOpen = false;
const root = el('div', 'mk-root'), layer = el('div', 'mk-layer'), fx = el('div', 'mk-fx'), bar = el('div', 'mk-bar');
root.append(layer, fx, bar); document.body.append(root); document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel', 'click', 'mousedown', 'touchstart'])
  root.addEventListener(ev, e => { if (ev === 'wheel' && !e.target.closest('.mk-list,textarea')) return; e.stopPropagation(); }, { passive: ev !== 'mousedown' && ev !== 'click' && ev !== 'keydown' });

bar.innerHTML = `<span class="grip" title="Drag to move">⋮⋮</span><button data-t="box" title="Draw a box (B)">▢<span> Box</span></button><button data-t="circle" title="Draw a circle (C)">◯<span> Circle</span></button><button data-t="note" title="Drop a note (N)">✎<span> Note</span></button><i></i><button data-a="list" title="All marks (L)">≡ <b>0</b></button><button data-a="hide" title="Hide or show marks (H)">Hide</button><button data-a="save" title="Download the marks file (S)">Save</button><button data-a="copy" title="Copy the marks as text">Copy</button>`;
bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) setTool(tool === b.dataset.t ? null : b.dataset.t); else act(b.dataset.a); });
dragBy(bar.querySelector('.grip'), (dx, dy) => { const r = bar.getBoundingClientRect(); bar.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, r.left + dx)) + 'px'; bar.style.bottom = Math.max(4, Math.min(innerHeight - r.height - 4, innerHeight - r.bottom - dy)) + 'px'; });
addEventListener('keydown', e => {
  if (e.target.closest?.('input,textarea,[contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase(), t = { b: 'box', c: 'circle', n: 'note' }[k];
  if (t) { setTool(tool === t ? null : t); e.preventDefault(); } else if (k === 'escape' && tool) setTool(null);
  else if ({ l: 'list', h: 'hide', s: 'save' }[k]) { act({ l: 'list', h: 'hide', s: 'save' }[k]); e.preventDefault(); }
}, true);

function setTool(t) {
  tool = t; bar.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  root.querySelector('.mk-cap')?.remove(); if (!t) return;
  const cap = el('div', 'mk-cap'); root.append(cap); let s = null, d = null;
  cap.onpointerdown = e => { try { cap.setPointerCapture(e.pointerId); } catch {} s = [e.clientX, e.clientY]; if (t !== 'note') { d = el('div', 'mk-draft ' + t); cap.append(d); } };
  cap.onpointermove = e => { if (!s || !d) return; const r = rect(s, [e.clientX, e.clientY]); Object.assign(d.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); };
  cap.onpointerup = e => { if (!s) return; let r = rect(s, [e.clientX, e.clientY]); if (t !== 'note' && (r.w < 14 || r.h < 14)) r = { x: s[0] - 80, y: s[1] - 50, w: 160, h: 100 }; if (t === 'note') r = { x: s[0], y: s[1], w: 0, h: 0 }; s = null; setTool(null); add(t, r); };
}

function add(shape, r) {
  const n = data.marks.reduce((m, k) => Math.max(m, k.n), 0) + 1, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const hits = document.elementsFromPoint(cx, cy).filter(x => !root.contains(x)), top = hits[0];
  const pos = stuck(top), fixed = pos === 'fixed', pinned = pos === 'sticky', sy = scrollY, fb = fixed ? fixedBox(top) : null, lay = fb && !fb.closest('#nav') ? (fb.id ? '#' + fb.id : '.' + String(fb.className).split(' ')[0]) : '';
  const m = { id: Date.now().toString(36), n, shape, cat: 'fault', note: '', fixed, pinned, x: Math.round(r.x), y: Math.round(fixed || pinned ? r.y : r.y + sy), w: Math.round(r.w), h: Math.round(r.h), scene: window.__app?.active?.id || '', layer: lay,
    view: { w: innerWidth, h: innerHeight, scrollY: Math.round(sy), dpr: devicePixelRatio, x: Math.round(r.x), y: Math.round(r.y) },
    where: where(cy + sy, fixed ? fb : null), inside: inside(r, hits), t: new Date().toISOString() };
  data.marks.push(m); draw(m, true); save();
}

// the fixed layer (top bar, map) the element sits in, if any
function fixedBox(e) { for (; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return e; return null; }

// position:fixed or position:sticky on the element under the mark or any of its parents
function stuck(e) { for (; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return p; } return ''; }

// a mark on a pinned part shows only while the page is scrolled close to where it was drawn
// a mark on an overlay (the map) shows only while that overlay is open
const shown = e => { if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && +cs.opacity > .05; };
function near() { for (const m of data.marks) if (m.pinned || m.layer) { const on = m.layer ? shown(document.querySelector(m.layer)) : Math.abs(scrollY - m.view.scrollY) < 140; root.querySelectorAll(`[data-id="${m.id}"]`).forEach(e => e.style.display = on ? '' : 'none'); } }
setInterval(near, 400); let nearQ = 0; addEventListener('scroll', () => { if (!nearQ) nearQ = requestAnimationFrame(() => { nearQ = 0; near(); }); }, { passive: true });

function draw(m, focus) {
  const host = m.fixed || m.pinned ? fx : layer, c = CATS[m.cat][1];
  const box = el('div', 'mk-m ' + m.shape); box.style.setProperty('--c', c); box.dataset.id = m.id;
  Object.assign(box.style, { left: m.x + 'px', top: m.y + 'px', width: m.w + 'px', height: m.h + 'px' }); box.append(Object.assign(el('span', 'mk-n'), { textContent: m.n }));
  const card = el('div', 'mk-card'); card.style.setProperty('--c', c); card.dataset.id = m.id;
  card.innerHTML = `<header><b>#${m.n}</b>${Object.entries(CATS).map(([k, [l]]) => `<button data-c="${k}" class="${k === m.cat ? 'on' : ''}">${l}</button>`).join('')}<button class="x" title="Delete this mark">✕</button></header><textarea placeholder="What's wrong here, or what should it be?"></textarea><small></small>`;
  const ta = card.querySelector('textarea'), small = card.querySelector('small'); ta.value = m.note; fit(ta);
  small.textContent = [m.pinned && 'pinned part', m.where.section && '#' + m.where.section, m.where.heading && '“' + m.where.heading + '”', m.view.w !== innerWidth && 'drawn at ' + m.view.w + ' px wide'].filter(Boolean).join(' · ');
  ta.oninput = () => { m.note = ta.value; fit(ta); save(); };
  card.querySelector('header').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('x')) { if (m.note && !confirm('Delete mark #' + m.n + '?')) return; data.marks = data.marks.filter(k => k !== m); box.remove(); card.remove(); save(); return; }
    m.cat = b.dataset.c; const col = CATS[m.cat][1]; box.style.setProperty('--c', col); card.style.setProperty('--c', col); card.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); save(); });
  place(m, card); dragBy(card.querySelector('header'), (dx, dy) => { m.bx = (m.bx ?? 0) + dx; m.by = (m.by ?? 0) + dy; place(m, card); }, () => save());
  host.append(box, card); if (focus) setTimeout(() => ta.focus({ preventScroll: true }), 30); count(); near();
}

function place(m, card) {
  const W = Math.min(270, innerWidth - 24), right = m.x + m.w + 14, fitsRight = right + W < innerWidth - 8;
  let x = m.bx != null ? m.x + m.bx : fitsRight ? right : Math.max(8, Math.min(innerWidth - W - 8, m.x + m.w - W)), y = m.by != null ? m.y + m.by : fitsRight || m.shape === 'note' ? m.y : m.y + m.h + 12;
  if (m.bx == null && m.shape === 'note') { x = m.x + 22; if (x + W > innerWidth - 8) { x = Math.max(8, innerWidth - W - 8); y = m.y + 24; } }
  if (m.bx == null) { m.bx = x - m.x; m.by = y - m.y; } Object.assign(card.style, { left: x + 'px', top: y + 'px' });
}

function act(a) {
  if (a === 'hide') { hidden = !hidden; root.classList.toggle('mk-hide', hidden); bar.querySelector('[data-a=hide]').textContent = hidden ? 'Show' : 'Hide'; }
  if (a === 'list') { listOpen = !listOpen; list(); }
  if (a === 'save') { if (!data.marks.length) return toast('No marks yet'); const blob = new Blob([dump()], { type: 'application/json' }), u = URL.createObjectURL(blob), d = new Date(), p = v => String(v).padStart(2, '0');
    Object.assign(document.createElement('a'), { href: u, download: `interactup-marks-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(`Saved ${data.marks.length} marks to Downloads`); }
  if (a === 'copy') navigator.clipboard.writeText(dump()).then(() => toast('Copied. Paste it in the chat'), () => toast('Copy was blocked, use Save'));
}

function list() {
  root.querySelector('.mk-list')?.remove(); if (!listOpen) return;
  const L = el('div', 'mk-list'); root.append(L);
  if (!data.marks.length) L.innerHTML = '<footer><span>No marks yet. Pick Box, Circle or Note, then draw on the page.</span></footer>';
  for (const m of data.marks) { const d = el('div'); d.innerHTML = `<span style="background:${CATS[m.cat][1]}">${m.n}</span><p>${esc(m.note || '(no note yet)')}<br><em>${esc([m.where.section, m.where.heading].filter(Boolean).join(' · '))}</em></p>`; d.onclick = () => go(m); L.append(d); }
  if (data.marks.length) { const f = el('footer'); f.innerHTML = `<span>${data.marks.length} marks · saved in this browser</span><button>Clear all</button>`; f.querySelector('button').onclick = () => { if (!confirm('Delete all ' + data.marks.length + ' marks? Save first if you need them.')) return; data.marks = []; layer.innerHTML = fx.innerHTML = ''; save(); count(); list(); }; L.append(f); }
}

function go(m) {
  const y = m.view?.scrollY ?? Math.max(0, m.y - innerHeight * .3), l = window.__app?.lenis;
  l ? l.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); near();
  const b = root.querySelector(`.mk-m[data-id="${m.id}"]`); if (b) { b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }
}

function where(py, fixedEl) {
  if (fixedEl?.closest('#nav')) return { section: 'nav', heading: 'Top bar', y: 0 };
  if (fixedEl) { const h = fixedEl.querySelector('h1,h2,h3,strong,b'); return { section: /map/i.test(fixedEl.className + fixedEl.id) ? 'map' : (fixedEl.id || String(fixedEl.className).split(' ')[0]), heading: h ? clean(h.textContent, 60) : '', y: 0 }; }
  let sec = null; for (const s of document.querySelectorAll('section,footer,#dusk,#dawn')) { const r = s.getBoundingClientRect(), t = r.top + scrollY; if (py >= t && py <= t + r.height) sec = s; }
  const h = sec && (sec.querySelector('h1 .a') || sec.querySelector('h1,h2') || sec.querySelector('.hush')); return { section: sec?.id || '', heading: h ? clean(h.textContent, 60) : '', y: sec ? Math.round(py - (sec.getBoundingClientRect().top + scrollY)) : 0 };
}

function inside(r, hits) {
  const out = [], seen = new Set(), add = e => { if (seen.has(e) || out.length >= 8) return; seen.add(e); out.push(desc(e)); };
  for (const e of document.querySelectorAll('#main h1,#main h2,#main h3,#main p,#main a,#main button,#main li,#main img,#main output,#main label,#main input,#end h2,#end a,#end input,#end button,#nav a,#nav button,.sign,.hush')) {
    if (root.contains(e)) continue; const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    const ox = Math.min(b.right, r.x + r.w) - Math.max(b.left, r.x), oy = Math.min(b.bottom, r.y + r.h) - Math.max(b.top, r.y);
    if (ox > 0 && oy > 0 && ox * oy > b.width * b.height * .35) add(e);
  }
  const box = fixedBox(hits[0]);
  if (box && box.id !== 'nav') for (const e of box.querySelectorAll('h1,h2,h3,h4,p,a,button,li,img,strong,b,span,label,input')) { if (root.contains(e) || e.children.length > 2) continue; const q = e.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue; const ox = Math.min(q.right, r.x + r.w) - Math.max(q.left, r.x), oy = Math.min(q.bottom, r.y + r.h) - Math.max(q.top, r.y); if (ox > 0 && oy > 0 && ox * oy > q.width * q.height * .35) add(e); }
  const arena = hits.find(e => e.classList?.contains('arena')); if (arena && !box && (hits[0] === arena || !out.length)) out.unshift('3D crowd area #' + arena.id);
  if (!out.length && hits[0]) out.push(desc(hits[0])); return out;
}

const desc = e => { const id = e.id ? '#' + e.id : '', c = typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '', t = clean(e.alt || e.getAttribute?.('aria-label') || e.textContent || e.value || '', 70); return e.tagName.toLowerCase() + id + c + (t ? ' “' + t + '”' : ''); };
const clean = (s, n) => s.replace(/\s+/g, ' ').trim().slice(0, n);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rect = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) });
const fit = ta => { ta.style.height = 'auto'; ta.style.height = Math.min(220, ta.scrollHeight) + 'px'; };
function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.marks) return d; } catch {} return { v: 1, site: location.origin, started: new Date().toISOString(), marks: [] }; }
function save() { localStorage.setItem(KEY, JSON.stringify(data)); count(); if (listOpen) list(); }
function count() { bar.querySelector('[data-a=list] b').textContent = data.marks.length; }
function dump() { return JSON.stringify({ ...data, saved: new Date().toISOString(), device: { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio } }, null, 1); }
function toast(t) { root.querySelector('.mk-toast')?.remove(); const e = Object.assign(el('div', 'mk-toast'), { textContent: t }); root.append(e); setTimeout(() => e.remove(), 2600); }
function dragBy(handle, move, end) {
  let id = null, lx = 0, ly = 0;
  handle.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; id = e.pointerId; lx = e.clientX; ly = e.clientY; try { handle.setPointerCapture(id); } catch {} e.preventDefault(); });
  handle.addEventListener('pointermove', e => { if (e.pointerId !== id) return; move(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; });
  handle.addEventListener('pointerup', e => { if (e.pointerId !== id) return; id = null; end?.(); });
}

data.marks.forEach(m => draw(m, false)); count();
toast(data.marks.length ? `${data.marks.length} marks restored. B box, C circle, N note` : 'Review mode. Pick Box, Circle or Note, then draw on anything');
