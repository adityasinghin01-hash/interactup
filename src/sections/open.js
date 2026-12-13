// Live competitions, pegged to the ribbon like washing. Drag the line; pluck the ribbon and they all swing.
import { ribAtX } from '../layout.js'; import { SHORT, GROUPS, groupOf } from '../data/content.js';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inr = n => new Intl.NumberFormat('en-IN').format(n), lakh = n => n >= 1e5 ? (Math.floor(n / 1e4) / 10) + ' lakh' : inr(n);
const dt_ = (s, y) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}), timeZone: 'Asia/Kolkata' });
export function openNow(app) {
  const { $, sound, rib, strands: S } = app, line = $('#line'), track = $('#track'); let T = [], x = 0, v = 0, w = 0, held = false, moved = 0, idx = null, key = '';
  const cut = s => s.length > 46 ? s.slice(0, s.lastIndexOf(' ', 44)) + '…' : s;
  function fill(d) {
    const now = Date.now(), items = d.items.filter(i => Date.parse(i.closes) > now);
    $('#asof').textContent = 'Checked ' + (now - Date.parse(d.at) < 36e5 ? 'just now' : dt_(d.at)) + '.';
    $('#pr').textContent = inr(d.regs); $('#pl').textContent = d.total; $('#pv').textContent = lakh(d.views); $('#pd').textContent = dt_(d.at, 1);
    track.innerHTML = items.map(i => {
      const ms = Date.parse(i.closes) - now, days = Math.ceil(ms / 864e5), b = groupOf(i);
      return `<a class="tk" draggable="false" href="${esc(i.url)}" style="--c:${GROUPS[b]}" aria-label="${esc(i.title)}. Closes ${dt_(i.closes)}."><span class="pg"></span><div class="bd"><span class="gr">${b}</span><h3>${esc(SHORT[i.id] || cut(i.title))}</h3><p>${i.cash ? `<b>₹${inr(i.cash)}</b>on offer · ` : ''}${inr(i.regs)} registered</p></div><div class="st"><span>${days > 1 ? days + ' days left' : 'Last day'}<br>till ${dt_(i.closes)}</span><em>Enter</em></div></a>`;
    }).join('') || '<p style="padding:40px">Nothing is open this minute. New ones appear here by themselves.</p>';
    // what is open also shows up behind its own door
    document.querySelectorAll('.door li.now').forEach(l => l.remove()); const D = { Stage: 3, Careers: 2, Startups: 1, Wellbeing: 0 };
    for (const [g, b] of Object.entries(D)) for (const i of items.filter(i => groupOf(i) === g && i.id !== 1828645).sort((a, b) => a.cash - b.cash).slice(g === 'Startups' ? -2 : -1)) document.querySelector(`.door[data-b="${b}"] ul`).insertAdjacentHTML('afterbegin', `<li class="now"><b>${esc(SHORT[i.id] || cut(i.title))}</b><i>Open till ${dt_(i.closes)}</i><p>${i.cash ? '₹' + inr(i.cash) + ' on offer. ' : ''}${inr(i.regs)} registered so far.</p><a href="${esc(i.url)}">Enter on Unstop</a></li>`);
    app.items = items; app.relayout();
    T = [...track.querySelectorAll('.tk')].map((el, i) => ({ el, a: 0, va: 0, y: 0, vy: 0, i }));
    T.forEach(t => { t.el.addEventListener('click', e => { if (moved > 8) { e.preventDefault(); return; } if (e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); sound.unlock(); sound.blip(900, 200, .16, .2, 'sawtooth'); t.va += 160; t.el.classList.add('torn'); window.open(t.el.href, '_blank', 'noopener'); setTimeout(() => t.el.classList.remove('torn'), 1400); }); t.el.addEventListener('focus', () => { const px = pad() + t.i * step(); if (px + x < 0 || px + x > app.vw - 280) x = -px + 60; }); });
    w = pad() * 2 + T.length * step() - 26; key = '';
  }
  $('#ics').onclick = () => {
    const z = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), t = s => s.replace(/[,;\\]/g, m => '\\' + m), now = z(Date.now());
    const ev = (app.items || []).map(i => ['BEGIN:VEVENT', `UID:${i.id}@interactup.in`, `DTSTAMP:${now}`, `DTSTART:${z(Date.parse(i.closes) - 36e5)}`, `DTEND:${z(i.closes)}`, `SUMMARY:${t('Last day: ' + (SHORT[i.id] || i.title))}`, `DESCRIPTION:${t('Enter on Unstop: ' + i.url)}`, `URL:${i.url}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Closes tomorrow', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InteractUp//Open now//EN', ...ev, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' })); a.download = 'interactup-dates.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); sound.unlock(); sound.pop(1); $('#ics .tx').textContent = 'Saved. Open the file'; app.speak('don’t forget!'); };
  const pad = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || parseFloat(getComputedStyle(line.parentElement).paddingLeft), step = () => app.small() ? 272 : 300;
  app.first = [...(app.first || []), fetch('/open.json').then(r => r.json()).then(d => { if (!T.length) fill(d); })];
  fetch('/api/open').then(r => r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null).then(d => d?.items && fill(d)).catch(() => { });
  line.addEventListener('mousedown', e => e.preventDefault());
  let lx = 0, pid = null;
  line.addEventListener('pointerdown', e => { held = true; moved = 0; lx = e.clientX; pid = e.pointerId; v = 0; sound.unlock(); });
  addEventListener('pointermove', e => { if (!held || e.pointerId !== pid) return; const d = e.clientX - lx; lx = e.clientX; moved += Math.abs(d); if (moved > 8) { line.classList.add('drag'); app.dragging = true; } x += d * (x > 0 || x < app.vw - w ? .4 : 1); v = v * .6 + d * 60 * .4; });
  const up = () => { if (!held) return; held = false; app.dragging = false; line.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  line.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); e.stopPropagation(); x -= e.deltaX; v = -e.deltaX * 20; } }, { passive: false });
  let lastV = 0;
  app.near($('#open'), dt => {
    const min = Math.min(0, app.vw - w), st = S.d, t = performance.now() / 1000;
    if (!held) { x += v * dt; v *= Math.exp(-dt * 2.4); if (x > 0) v += (-x * 60 - v * 8) * dt * 1.6; if (x < min) v += ((min - x) * 60 - v * 8) * dt * 1.6; }
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; const acc = (v - lastV) / Math.max(dt, .008); lastV = v;
    const k = st.n + '|' + (app.boxes ? Math.round(line.offsetTop) : 0); if (k !== key && app.boxes) { key = k; const b = app.boxes(line); idx = [b.y - 60, b.y + 10]; }
    const p = app.pointer, lr = line.getBoundingClientRect();
    for (const o of T) {
      const cx = pad() + o.i * step() + 135 + x; let u = 0, hidden = false;
      if (idx && cx > -150 && cx < app.vw + 150) { if (o.q === undefined || Math.abs((o.qx ?? 1e9) - cx) > 3.5) { o.q = ribAtX(st, Math.max(20, Math.min(app.vw - 20, cx)), idx[0], idx[1]); o.qx = cx; } if (o.q > 0 && st.u) { u = st.u[0][o.q] * st.ny[o.q]; hidden = st.rev < o.q - 6 && lr.top > app.vh * .72; } }
      const uv = (u - (o.lu || 0)) / Math.max(dt, .008); o.lu = u; const near = p.seen && Math.abs(p.x - cx) < 135 && p.y > lr.top && p.y < lr.bottom && !held ? (p.x - (o.px ?? p.x)) : 0; o.px = p.x;
      o.va += (-o.a * 46 - o.va * 1.7 - acc * .02 + uv * .05 * (o.i % 2 ? 1 : -1) + near * 34 + Math.sin(t * 1.1 + o.i) * 5 + (app.vel || 0) * .012 * (o.i % 2 ? 1 : -1)) * dt; o.va = Math.max(-260, Math.min(260, o.va)); o.a += o.va * dt; if (Math.abs(o.a) > 32) { o.a = Math.sign(o.a) * 32; o.va *= -.3; }
      // pegged on once the ribbon gets there
      const Ty = hidden && !app.reduced ? -90 : 0; o.s = (o.s ?? (hidden ? 0 : 1)) + ((hidden && !app.reduced ? 0 : 1) - (o.s ?? 0)) * Math.min(1, dt * 9); if (hidden) o.on = 0; else if (!o.on) { o.on = 1; o.va += (o.i % 2 ? 1 : -1) * 120; }
      o.vy += ((Ty - o.y) * 160 - o.vy * 11) * dt; o.y += o.vy * dt;
      o.el.style.transform = `translate3d(${(pad() + o.i * step()).toFixed(1)}px,${(o.y + u).toFixed(1)}px,0) rotate(${o.a.toFixed(2)}deg) scale(${Math.max(.001, o.s).toFixed(3)})`;
    }
  });
}
