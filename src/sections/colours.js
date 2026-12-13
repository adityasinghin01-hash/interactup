// Four doors. Opening one makes room, and the ribbon re-plumbs itself to follow.
const ICO = {
  stage: '<g class="j"><path d="M42 58h60l-9 52H51z" fill="#fff"/><path d="M32 46h80v13H32z" fill="#fff"/><path d="M62 76h20"/><g class="m"><path d="M72 46q0-18 18-22"/><circle cx="98" cy="20" r="11" fill="#fff"/></g></g>',
  career: '<g class="j"><rect x="26" y="20" width="62" height="88" rx="8" fill="#fff"/><path d="M40 42h34M40 58h34M40 74h20"/><g class="m"><circle cx="98" cy="84" r="22" fill="#fff"/><path d="M88 84l8 8 13-15"/></g></g>',
  rocket: '<g class="j m"><path d="M62 92v14M72 92v20M82 92v14"/><path d="M50 66l-18 24 22-6M94 66l18 24-22-6" fill="#fff"/><path d="M72 14q34 24 22 66H50q-12-42 22-66z" fill="#fff"/><circle cx="72" cy="48" r="9" fill="#fff"/></g>',
  chat: '<g class="j"><path d="M104 46h8q12 0 12 12v24q0 12-12 12h-4v14L94 94H72q-8 0-11-6" fill="#fff"/><g class="m"><path d="M22 30q0-12 12-12h52q12 0 12 12v28q0 12-12 12H56L40 86V70h-6q-12 0-12-12z" fill="#fff"/><g fill="#1F1C1D" stroke="none"><circle cx="46" cy="44" r="4"/><circle cx="60" cy="44" r="4"/><circle cx="74" cy="44" r="4"/></g></g></g>'
};
export function colours(app) {
  const { $, rib, strands: S, sound } = app, wrap = $('.doors'), D = [...document.querySelectorAll('.door')];
  D.forEach(d => { d.querySelector('.more').innerHTML = '<span class="d3" aria-hidden="true"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i></span><span class="mt">Open</span>'; });
  const st = D.map(d => { const s = d.querySelector('.ico'); s.innerHTML = ICO[s.dataset.ico]; return { d, g: s.querySelector('.m'), j: s.querySelector('.j'), ico: s.dataset.ico, y: 0, v: 0, a: 0, av: 0, t: 0, tv: 0, over: false }; });
  let open = -1, until = 0;
  const cols = () => { const n = app.small(); wrap.classList.toggle('sel', open >= 0); if (open >= 0 && !n) wrap.style.setProperty('--cols', D.map((_, i) => i === open ? 'minmax(0,3.4fr)' : 'minmax(0,1fr)').join(' ')); };
  const set = i => {
    const was = open; open = i === open ? -1 : i; D.forEach((d, k) => { d.classList.toggle('op', k === open); d.querySelector('.face').setAttribute('aria-expanded', k === open); d.querySelector('.more .mt').textContent = k === open ? 'Close' : 'Open'; d.querySelector('ul').inert = k !== open; });
    cols(); until = performance.now() + 900; const b = +D[i].dataset.b; sound.unlock(); sound.pluck(b, .7); rib.touched = true; rib.say(1, 0); const s = S['b' + b]; if (s.n > 10) rib.pluck(s, Math.min(s.n - 12, s.rev) * .5, 0, 16, 10); app.speak(open >= 0 ? ['my kind!', 'get hired!', 'let’s build!', 'aww'][i] : 'next!'); st[i].v = -420; if (was >= 0 && was !== i) st[was].v = -200;
  };
  D.forEach((d, i) => { d.querySelector('ul').inert = true; d.querySelector('.face').addEventListener('click', () => set(i)); d.addEventListener('pointerenter', e => { st[i].over = true; if (e.pointerType !== 'touch') { d.classList.add('hv'); const s = S['b' + d.dataset.b]; if (s.n > 10 && s.rev > 6) for (let j = 2; j < Math.min(s.n - 2, s.rev); j++) s.v[0][j] += Math.sin(j / s.n * 6.28 * 2) * 1.5; st[i].v -= 260; } }); d.addEventListener('pointerleave', () => { st[i].over = false; d.classList.remove('hv'); }); });
  addEventListener('resize', cols); app.openDoor = i => { if (open !== i) set(i); };
  document.querySelectorAll('[data-door]').forEach(a => a.addEventListener('click', () => setTimeout(() => app.openDoor(+a.dataset.door), 900)));
  app.near($('#colours'), dt => {
    const now = performance.now(); if (now < until) app.dirty = 2; const t = now / 1000, p = app.pointer;
    for (const o of st) {
      const want = o.over && p.seen && !app.small();
      const r = want ? o.d.getBoundingClientRect() : null, T = want ? ((p.x - r.left) / r.width - .5) * 2.6 : Math.sin(t * .9 + o.d.dataset.b * 1.3) * .35;
      o.tv += ((T - o.t) * 120 - o.tv * 10) * dt; o.t += o.tv * dt; o.v += (-o.y * 210 - o.v * 9) * dt; o.y += o.v * dt;
      o.d.style.transform = `translate3d(0,${(o.y * .5 - (want ? 6 : 0)).toFixed(1)}px,0) rotate(${o.t.toFixed(2)}deg)`;
      const k = Math.sin(t * 3 + +o.d.dataset.b) * (o.over ? 2.4 : 1), g = o.g; let m = '';
      if (o.ico === 'stage') m = `rotate(${(k * 6 + o.y * .4).toFixed(1)} 72 46)`; if (o.ico === 'career') m = `translate(98 84) scale(${(1 + k * .05 - o.y * .006).toFixed(3)}) rotate(${(k * 5).toFixed(1)}) translate(-98 -84)`; if (o.ico === 'rocket') m = `translate(0 ${(k * 3 + o.y * 1.1).toFixed(1)}) rotate(${(k * 2).toFixed(1)} 72 60)`; if (o.ico === 'chat') m = `translate(${(k * 2.5).toFixed(1)} ${(-k * 2 + o.y * .5).toFixed(1)}) rotate(${(-k * 2).toFixed(1)} 50 60)`;
      g.setAttribute('transform', m);
    }
  });
}
