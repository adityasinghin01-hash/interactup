// The light of the page. One small picture, redrawn as you scroll and stretched over the whole screen: a sky with a soft sun behind whatever matters, and slow pools of colour drifting through it.
// It is drawn very small and scaled up, so it costs almost nothing. Without WebGL the plain colour underneath stays.
const FS = `precision mediump float; varying vec2 v; uniform vec3 uT, uB, uG, uH; uniform vec2 uS; uniform float uK, uA, uI;
void main(){ vec2 q = v; float w = .06 * sin(q.x * 3.1 + uI * .21) + .045 * sin(q.x * 5.7 - uI * .16 + 1.3);
  vec3 c = mix(uT, uB, smoothstep(.0, 1., q.y + w)); vec2 a = vec2(uA, 1.);
  float d = length((q - uS) * a), e = length((q - vec2(.16 + .09 * sin(uI * .11), .86 + .07 * cos(uI * .13))) * a), f = length((q - vec2(.88 + .07 * cos(uI * .09), .12 + .06 * sin(uI * .12))) * a);
  c = mix(c, uH, .42 * exp(-e * e * 4.2)); c = mix(c, uH, .34 * exp(-f * f * 5.)); c = mix(c, uG, uK * exp(-d * d * 3.4));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 170.; gl_FragColor = vec4(c, 1.); }`;
export function skyLight(host, still) {
  const c = document.createElement('canvas'); let g; try { g = c.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); } catch { } if (!g) return { draw() { } };
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }')); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return { draw() { } };
  g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uT', 'uB', 'uG', 'uH', 'uS', 'uK', 'uA', 'uI']) U[n] = g.getUniformLocation(P, n); host.prepend(c); let key = '', n = 0; const v3 = (u, a) => g.uniform3f(U[u], a[0] / 255, a[1] / 255, a[2] / 255);
  c.addEventListener('webglcontextlost', () => { c.remove(); });
  return { draw(L, t, w, h) { const k = L.t.join() + L.b.join() + L.s.join() + w; if (k === key && (still || ++n % 3)) return; key = k; const W = 240, H = Math.max(120, Math.round(W * h / w)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; g.viewport(0, 0, W, H); }
    v3('uT', L.t); v3('uB', L.b); v3('uG', L.g); v3('uH', L.h); g.uniform2f(U.uS, L.s[0], L.s[1]); g.uniform1f(U.uK, L.k); g.uniform1f(U.uA, w / h); g.uniform1f(U.uI, still ? 0 : t); g.drawArrays(g.TRIANGLES, 0, 3); } };
}
