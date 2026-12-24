// Words made of dust. A set of words breaks into particles, swirls, and settles as the next set. It runs on its own clock, so scrolling can never leave it half done.
const VS = `attribute vec4 a;uniform vec2 uRes,uPos,uSize;uniform float uC,uD,uP,uX,uT;varying vec2 vU;varying float vE,vA,vW;void main(){vec2 c=(a.xy+.5)*uC,uv=c/uSize;float s=(uX>0.?1.-uv.x:uv.x)*.3+a.z*.3;float d=clamp(uP*1.6-s,0.,1.),e=d*d*(3.-2.*d),n=a.w*6.2832;
vec2 w=vec2(sin(c.y*.02+n*.35+uT*1.7+d*3.),cos(c.x*.015+n*.4+uT*1.3+d*2.6)),o=w*(22.+64.*a.z)*e+vec2(cos(n),sin(n))*e*e*(24.+76.*a.w)+vec2(uX*170.,-64.)*e*e;
vec2 p=(uPos+c+o)/uRes*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);gl_PointSize=uC*uD*mix(1.,.4+a.w*1.1,e);vU=a.xy*uC/uSize;vE=e;vW=a.w;vA=1.-smoothstep(.55,1.,d);}`;
const FS = `precision mediump float;uniform sampler2D T;uniform vec2 uS;varying vec2 vU;varying float vE,vA,vW;void main(){vec2 q=gl_PointCoord;if(vE>.12&&distance(q,vec2(.5))>.5)discard;vec4 t=texture2D(T,vU+q*uS);t.rgb=mix(t.rgb,vec3(1.,.816,.18)*t.a,step(.9,vW)*smoothstep(.1,.5,vE));gl_FragColor=t*vA;}`;
const C = 3, clamp01 = v => Math.min(1, Math.max(0, v));
export function wordDust(host, iconUrl) {
  const cv = document.createElement('canvas'); cv.className = 'dustcv'; cv.hidden = true; cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) { cv.remove(); return null; }
  let dead = false; cv.addEventListener('webglcontextlost', () => { dead = true; cv.hidden = true; });
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return null; } gl.useProgram(pr);
  const U = Object.fromEntries(['uRes', 'uPos', 'uSize', 'uC', 'uD', 'uP', 'uX', 'uT', 'uS'].map(n => [n, gl.getUniformLocation(pr, n)])), at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const ico = new Image(); ico.src = iconUrl; let W = 0, H = 0, D = 1;
  // draw one set of words on a small canvas exactly where the page shows it, then cut it into 3 px grains
  const snap = (el, base) => {
    const B = base.getBoundingClientRect(), it = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const see = r => { x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); };
    for (const e of el.querySelectorAll('.gt,.btn')) { const r = e.getBoundingClientRect(); if (r.width) { see(r); it.push([e.classList.contains('gt') ? 1 : 2, r, getComputedStyle(e), e]); } }
    for (const e of el.querySelectorAll('.kk,.ok')) { const r = e.getBoundingClientRect(); see(r); it.push([3, r, getComputedStyle(e), e]); }
    for (let n; (n = tw.nextNode());) { if (!n.data.trim()) continue; const cs = getComputedStyle(n.parentElement); for (const m of n.data.matchAll(/\S+/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const r = rg.getBoundingClientRect(); if (r.width) { see(r); it.push([0, r, cs, m[0]]); } } }
    if (x1 < x0) return null; const X = Math.floor(x0) - 6, Y = Math.floor(y0) - 6, w = Math.ceil((x1 - X + 6) / C) * C, h = Math.ceil((y1 - Y + 6) / C) * C, k = document.createElement('canvas'); k.width = Math.round(w * D); k.height = Math.round(h * D); const g = k.getContext('2d'); g.scale(D, D); g.translate(-X, -Y); g.textBaseline = 'alphabetic';
    for (const [t, r, cs, v] of it) {
      if (t === 0) { g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; g.fillStyle = cs.color; g.fillText(v, r.left, r.top + g.measureText(v).fontBoundingBoxAscent + (r.height - g.measureText(v).fontBoundingBoxAscent - g.measureText(v).fontBoundingBoxDescent) / 2); }
      else if (t === 1) { g.fillStyle = '#f5f7ff'; g.beginPath(); g.ellipse(r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2, 0, 0, 7); g.rect(r.left + 1, r.top + r.height / 2, r.width / 2, r.height / 2 - 1); g.fill('nonzero'); const i = +(v.className.match(/g(\d)/) || [0, 0])[1]; if (ico.naturalWidth) { const q = ico.naturalWidth / 8, z = r.width * .72; g.drawImage(ico, i * q, 0, q, ico.naturalHeight, r.left + r.width * .14, r.top + r.height * .09, z, z); } }
      else if (t === 2) { g.beginPath(); const b = parseFloat(cs.borderTopWidth) || 0, sh = /inset 0px 0px 0px (\d+)/.exec(cs.boxShadow); g.roundRect(r.left + b / 2, r.top + b / 2, r.width - b, r.height - b, r.height / 2); if (!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; g.fill(); } if (b || sh) { g.lineWidth = b || +sh[1]; g.strokeStyle = b ? cs.borderTopColor : cs.color; g.stroke(); } }
      else { g.fillStyle = '#FFD02E'; g.beginPath(); g.arc(r.left + 11, r.top + (v.classList.contains('kk') ? r.height / 2 : 13), 11, 0, 7); g.fill(); }
    }
    const cw = w / C, ch = h / C, s = document.createElement('canvas'); s.width = cw; s.height = ch; const sg = s.getContext('2d', { willReadFrequently: true }); sg.drawImage(k, 0, 0, cw, ch); const px = sg.getImageData(0, 0, cw, ch).data, a = []; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (px[(y * cw + x) * 4 + 3] > 3) a.push(x, y, Math.random(), Math.random());
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); return { tex, buf, n: a.length / 4, x: X - B.left, y: Y - B.top, w, h };
  };
  const store = new Map(), get = (el, base) => { let s = store.get(el); if (s === undefined) { s = snap(el, base); store.set(el, s); } return s; };
  return {
    get ok() { return !dead; }, ready: el => store.has(el), prep: (el, base) => { if (!dead && ico.complete) get(el, base); },
    size() { const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); if (w === W && h === H && d === D) return; W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); this.clear(); },
    clear() { for (const s of store.values()) if (s) { gl.deleteTexture(s.tex); gl.deleteBuffer(s.buf); } store.clear(); },
    begin() { cv.hidden = false; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uC, C); gl.uniform1f(U.uD, D); },
    draw(el, base, p, dir, t) { const s = get(el, base); if (!s || p >= 1) return; const B = base.getBoundingClientRect(); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0); gl.uniform2f(U.uPos, Math.round((B.left + s.x) * D) / D, Math.round((B.top + s.y) * D) / D); gl.uniform2f(U.uSize, s.w, s.h); gl.uniform2f(U.uS, C / s.w, C / s.h); gl.uniform1f(U.uP, clamp01(p)); gl.uniform1f(U.uX, dir); gl.uniform1f(U.uT, t); gl.drawArrays(gl.POINTS, 0, s.n); },
    end() { if (!cv.hidden) cv.hidden = true; }
  };
}
