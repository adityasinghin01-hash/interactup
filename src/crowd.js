// The crowd. A few hundred of InteractUp's speech bubbles living on the page itself:
// page pixels are the ground, every card and line of text is a wall they walk around, and they all look at you.
import { WebGLRenderer, Scene, OrthographicCamera, InstancedMesh, SphereGeometry, MeshPhysicalMaterial, MeshStandardMaterial, MeshPhongMaterial, PlaneGeometry, Mesh, DirectionalLight, HemisphereLight, PMREMGenerator, Color, NoToneMapping, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Points, ShaderMaterial } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // Math.hypot is several times slower in Safari

// ---------- the faces: lit like a 3D emoji, and able to crumble into dust ----------
// one cheap "noise" made of sines, written twice (GLSL and JS) so the dust leaves exactly where the body is eaten away
const DN = `float dn(vec3 p){return .5+.17*sin(5.1*p.x+1.7+p.z*2.3)*cos(4.3*p.y-.6)+.15*sin(6.7*p.z+2.1*p.x+p.y)+.11*sin(9.3*p.y+3.1*p.z+.5)+.07*sin(13.7*p.x-7.9*p.y+4.);}`;
const VERT_IN = s => s.replace('#include <common>', '#include <common>\nattribute vec2 aDis; varying vec3 vLoc; varying vec2 vDis;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position; vDis = aDis;');
const EAT = `float dz = 0.; if (vDis.x > .001) { vec3 wd = normalize(vec3(.72, .58, .38)); vec3 gc = floor(vLoc * 46. + vDis.y * 7.); float n = .5 * (1. - (dot(normalize(vLoc), wd) * .5 + .5)) + .2 * dn(vLoc * 2.6 + vDis.y) + .3 * fract(sin(dot(gc, vec3(12.9898, 78.233, 45.164))) * 43758.5453), c = ${'vDis.x * 1.5 - .06'}; if (n < c) discard; dz = 1. - smoothstep(0., .045, n - c); }`;
function emojify(m, rim) {
  m.onBeforeCompile = s => {
    s.uniforms.uRim = rim; s.vertexShader = VERT_IN(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLoc; varying vec2 vDis; uniform vec3 uRim;\n${DN}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + EAT)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { if (!gl_FrontFacing) diffuseColor.rgb = diffuseColor.rgb * vec3(.8, .84, .95) + vec3(.06, .05, .0); vec3 b = diffuseColor.rgb; float lum = max(b.r, max(b.g, b.b)), sat = clamp((lum - min(b.r, min(b.g, b.b))) / max(lum, .001) * 1.3, 0., 1.);
        float up = smoothstep(-1.05, .95, vLoc.y);
        vec3 lo = b * mix(vec3(.8, .85, .98), vec3(1., .7, .45), sat), hi = mix(b * 1.02, min(b * vec3(1., 1.14, 1.6), vec3(1.)), sat);
        diffuseColor.rgb = mix(lo, hi, up);
        vec2 ck = vec2(abs(vLoc.x) - .72, vLoc.y + .1) * vec2(1., 1.5); float bl = smoothstep(.28, .02, length(ck)) * smoothstep(.15, .55, vLoc.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .7, .76), vec3(1., .44, .3), sat) * lum, bl * mix(.32, .38, sat));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .93, .7) * 1.5, dz * .9); }`)
      .replace('#include <opaque_fragment>', `{ float fr = pow(1. - saturate(dot(normal, geometryViewDir)), 2.4); outgoingLight += uRim * fr * .3; }\n#include <opaque_fragment>`);
  };
}
function glossEyes(m) { // eyes that shine: one big light spot, one small
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;').replace('#include <opaque_fragment>', `{ vec3 n = normalize(vN); float h = smoothstep(.84, .92, dot(n, normalize(vec3(-.42, .52, .74)))), h2 = smoothstep(.955, .985, dot(n, normalize(vec3(.46, -.4, .79)))); outgoingLight = mix(outgoingLight, vec3(1.), max(h, h2 * .75) * .95); }\n#include <opaque_fragment>`);
  };
}

const GAP = 18; // clear space, in pixels, between anybody and any component
const E = 50 * Math.PI / 180, SE = Math.sin(E), CE = Math.cos(E); // camera height: low enough for faces, high enough for a crowd
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);

function bubbleGeometry(w, h) { // the logo's bubble: a fat ellipse with its tail at the lower left
  const g = new SphereGeometry(1, w, h), p = g.attributes.position, t = [-.52, -.84, .12], l = hyp(...t);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = (x * t[0] + y * t[1] + z * t[2]) / l, a = Math.acos(clamp(d, -1, 1)), k = .46 * Math.exp(-(a * a) / .05);
    p.setXYZ(i, x * 1.13 * (1 + k * .9), y * (1 + k), z * .84 * (1 + k * .4));
  }
  g.computeVertexNormals(); return g;
}


const V3 = 'vec3(.72, .58, .38)';
// the dust: K grains per crumbling body. Each grain sits on the skin until the body is eaten away there, then the wind takes it up and to the right.
const DUST_V = `attribute vec4 aG; attribute float aS; attribute vec4 iR, iU, iF, iP; attribute vec4 iC; varying float vA; varying vec3 vC; uniform float uPx, uS; ${DN}
void main(){
  float dd = iP.w, ph = iR.w, rj = aG.w; vec3 g = aG.xyz;
  float n = .5 * (1. - (dot(normalize(g), normalize(${V3})) * .5 + .5)) + .2 * dn(g * 2.6 + ph) + .3 * fract(sin(dot(g + ph, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
  float e = (dd * 1.5 - .06 - n) / .42; if (e <= 0. || e >= 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; vC = vec3(0.); return; }
  float w = .55 + rj * .9, sw = sin(e * 7. + rj * 40.) * 30. * e; vec3 p = iP.xyz + iR.xyz * g.x + iU.xyz * g.y + iF.xyz * g.z;
  p += vec3(e * e * 330. * w + sw, e * 220. * w + cos(e * 5. + rj * 30.) * 18. * e, -e * e * 130. * w);
  float sh = rj < .3 ? .78 : 1.; vA = min(1., e * 14.) * pow(1. - e, 1.05); vC = iC.rgb * sh * mix(vec3(1.), vec3(.84, .88, 1.), iC.w);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = uS * uPx * aS; }`;
const DUST_F = 'varying float vA; varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(vC, vA * smoothstep(.5, .12, r)); }';
// soft painted shadows: one small ellipse under each body, darkest where it touches the floor
const SH_V = 'attribute vec4 iS; attribute float iO; varying vec2 vP; varying float vO; void main(){ vP = position.xz * 2.; vO = iO; vec3 p = vec3(iS.x + position.x * iS.w * 2., .4, iS.z + position.z * iS.w * 1.55); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }';
const SH_F = 'varying vec2 vP; varying float vO; uniform vec3 uC; void main(){ float r = length(vP); if (r > 1.) discard; float a = 1. - r; float c = smoothstep(.62, .0, length((vP - vec2(-.2, .16)) * vec2(1., 1.2))); gl_FragColor = vec4(uC, vO * (a * a * .62 + c * .5)); }';

export class Crowd {
  // Every scene has its own cast, and nobody is ever moved from one scene to another: once a scene has been seen, its people are simply still standing there.
  constructor(canvas, { cap = 320, low = false, still = false, accent = '#FFC41F' } = {}) {
    this.N = cap; this.low = low; this.still = still; this.canvas = canvas; const N = cap; this.casts = {}; this.obs = []; this.cell = new Map(); this.margin = 90; this.w = 0; this.q = low ? 1.6 : 1.5; this.shown = true; this.calm = false; this.n = 0; this.accent = new Color(accent); this.white = new Color('#ffffff');
    let R; try { R = this.r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { this.dead = true; canvas.style.display = 'none'; return; } // no 3D on this device: the page works, only the faces stay away
    R.setClearColor(0, 0); R.toneMapping = NoToneMapping;
    const S = this.s = new Scene(); if (!low) { const pm = new PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .34; pm.dispose(); }
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 10, 6000);
    this.key = new DirectionalLight('#fff', low ? 1.9 : 1.75); this.key.position.set(-420, 1100, 420); this.sky = new HemisphereLight('#ffffff', '#2A5CFF', low ? 1.5 : 1.15); this.tc = new Color('#2A5CFF'); S.add(this.key, this.key.target, this.sky);
    const bm = low ? new MeshPhongMaterial({ shininess: 46, specular: '#3a3a44' }) : new MeshPhysicalMaterial({ roughness: .4, clearcoat: .6, clearcoatRoughness: .22, sheen: .3, sheenRoughness: .5, sheenColor: new Color('#dfe7ff') });
    bm.side = DoubleSide; this.rim = { value: new Color('#b9c8ff') }; emojify(bm, this.rim);
    const em = low ? new MeshPhongMaterial({ color: '#ffffff', shininess: 90, specular: '#777' }) : new MeshStandardMaterial({ color: '#ffffff', roughness: .22 }); glossEyes(em);
    this.body = new InstancedMesh(bubbleGeometry(low ? 20 : 30, low ? 14 : 22), bm, N); this.dot = new InstancedMesh(new SphereGeometry(1, low ? 10 : 18, low ? 8 : 12), em, N * 3);
    this.dis = new Float32Array(N * 2); this.body.geometry.setAttribute('aDis', new InstancedBufferAttribute(this.dis, 2).setUsage(DynamicDrawUsage));
    for (const m of [this.body, this.dot]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; S.add(m); }
    // painted shadows
    const quad = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sg = new InstancedBufferGeometry(); sg.index = quad.index; sg.setAttribute('position', quad.attributes.position); this.ss = new Float32Array(N * 4); this.so = new Float32Array(N);
    sg.setAttribute('iS', new InstancedBufferAttribute(this.ss, 4).setUsage(DynamicDrawUsage)); sg.setAttribute('iO', new InstancedBufferAttribute(this.so, 1).setUsage(DynamicDrawUsage)); sg.instanceCount = 0;
    this.shU = { uC: { value: new Color('#141a44') } }; this.shade = new Mesh(sg, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.shU, vertexShader: SH_V, fragmentShader: SH_F })); this.shade.frustumCulled = false; this.shade.renderOrder = -1; S.add(this.shade);
    // dust
    const K = this.K = low ? 52 : 120, ga = Math.PI * (3 - Math.sqrt(5)), sk = [-.52, -.84, .12], skl = hyp(...sk), G = new Float32Array(K * 4), pz = new Float32Array(K);
    for (let j = 0; j < K; j++) { const y = 1 - (j + .5) / K * 2, rr = Math.sqrt(1 - y * y), a = j * ga, x = Math.cos(a) * rr, z = Math.sin(a) * rr, dd = (x * sk[0] + y * sk[1] + z * sk[2]) / skl, an = Math.acos(clamp(dd, -1, 1)), k = .46 * Math.exp(-(an * an) / .05); G.set([x * 1.13 * (1 + k * .9), y * (1 + k), z * .84 * (1 + k * .4), Math.random()], j * 4); pz[j] = .55 + Math.random() * .9; }
    const dg = new InstancedBufferGeometry(); dg.setAttribute('position', new BufferAttribute(new Float32Array(K * 3), 3)); dg.setAttribute('aG', new BufferAttribute(G, 4)); dg.setAttribute('aS', new BufferAttribute(pz, 1)); this.di = {};
    for (const n of ['iR', 'iU', 'iF', 'iP', 'iC']) { this.di[n] = new Float32Array(N * 4); dg.setAttribute(n, new InstancedBufferAttribute(this.di[n], 4).setUsage(DynamicDrawUsage)); } dg.instanceCount = 0;
    this.dustU = { uPx: { value: 1 }, uS: { value: low ? 2.1 : 2.15 } }; this.dust = new Points(dg, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.dustU, vertexShader: DUST_V, fragmentShader: DUST_F })); this.dust.frustumCulled = false; this.dust.renderOrder = 2; S.add(this.dust);
    const ink = new Color('#16131a'); for (let i = 0; i < N; i++) this.body.setColorAt(i, this.white); for (let i = 0; i < N * 3; i++) this.dot.setColorAt(i, ink);
    this.dis[0] = .5; dg.instanceCount = sg.instanceCount = 1; try { R.compile(S, this.cam); } catch { } this.dis[0] = 0; dg.instanceCount = sg.instanceCount = 0; /* build every shader now, so the first crumble never freezes a frame */
  }
  person(i) { return { i, x: -400, y: 0, h: 0, vx: 0, vy: 0, vh: 0, r: 30, k: rnd(.86, 1.16), tx: 0, ty: 0, th: 0, on: false, s: 0, vs: 0, ts: 0, fx: 0, fy: .6, fz: .8, ph: rnd(0, 6), bl: rnd(1, 5), b: 0, mo: 0, sq: 0, vq: 0, d: 0, c: this.white.clone(), tc: this.white, look: null, wait: 0, lx: rnd(-.16, .16), lz: rnd(-.12, .12) }; }
  cast(id) { let c = this.casts[id]; if (!c) { const you = this.person(0); you.tc = this.accent; you.c.copy(this.accent); you.k = 1; c = this.casts[id] = { id, you, m: [you], y0: 0, y1: 0, ox: 0, gaze: null, seen: false, night: null, disFn: null }; } return c; }
  size(w, vh) {
    this.w = w; this.H = Math.round(vh + this.margin * 2); if (this.dead) return; this.scale(this.q); this.canvas.style.width = w + 'px'; this.canvas.style.height = this.H + 'px';
    const c = this.cam; c.left = -w / 2; c.right = w / 2; c.top = this.H / 2; c.bottom = -this.H / 2; c.position.set(0, SE * 2500, CE * 2500); c.lookAt(0, 0, 0); c.updateProjectionMatrix();
  }
  scale(q) { this.q = q; if (this.dead) return; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, q)); this.r.setSize(this.w, this.H, false); this.dustU.uPx.value = this.r.getPixelRatio(); }
  // While the loading screen is up: draw the real first scene a few times, see what this device can do, and keep that sharpness for the whole visit.
  tune(scroll, budget = 7) {
    if (this.dead) return 0;
    const gl = this.r.getContext(), px = new Uint8Array(4), run = () => { const t = performance.now(); for (let i = 0; i < 4; i++) { this.draw(scroll, 1 + i / 60, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / 4; };
    run(); let ms = run(); for (const q of [1.25, 1]) { if (ms <= budget) break; if (q >= Math.min(devicePixelRatio || 1, this.q)) continue; this.scale(q); run(); ms = run(); } this.ms = ms; return ms;
  }
  tint(c, o = .2) { if (this.dead) return; this.tc.set(c); this.to = o; this.rim.value.copy(this.tc).lerp(this.white, .5); } // light bounces up off whatever colour they stand on
  // Put a cast in its places. The first time they pop up one after another; after that they walk, or (now) are simply already there.
  form(id, pts, { r = 30, look = null, stagger = .5, reach = 420, now = false } = {}) {
    const C = this.cast(id), n = Math.min(pts.length, this.N - 2), M = C.m; while (M.length < n + 1) M.push(this.person(M.length)); C.gaze = look; C.seen = true;
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } if (n) { C.y0 = y0 - 160; C.y1 = y1 + 60; }
    const free = M.slice(1).filter(o => o.on), used = new Set(), take = [];
    for (let i = 0; i < n; i++) { const p = pts[i]; let best = null, q = now ? 1e12 : reach * reach; for (const o of free) { if (used.has(o)) continue; const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2; if (d < q) { q = d; best = o; } } if (best) used.add(best); take.push(best); }
    const rest = M.slice(1).filter(o => !used.has(o)); let j = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i]; let o = take[i]; const walk = !!o; if (!o) o = rest[j++];
      o.ro = r * (p.k ?? o.k); o.tx = p.x; o.ty = p.y; o.th = p.h || 0; o.look = p.look || null; o.tc = p.c ? new Color(p.c) : this.white; o.on = true; o.lock = !!p.lock; o.fix = !!p.fix; o.say = p.say || 0; o.n = i;
      if (now) { o.x = p.x; o.y = p.y; o.h = o.th; o.r = o.ro; o.s = o.ts = 1; o.vx = o.vy = o.vh = o.vs = o.vq = o.sq = 0; o.wait = 0; o.jump = false; o.hop = null; o.c.copy(o.tc); }
      else if (walk && p.delay == null) { o.ts = 1; o.wait = 0; } else { o.ts = 0; o.jump = true; o.wait = p.delay ?? .12 + Math.random() * stagger; }
    }
    for (; j < rest.length; j++) { const o = rest[j]; o.on = false; o.ts = 0; o.jump = false; o.fix = false; if (now) o.s = 0; }
    this.calm = false; return C;
  }
  move(dy, not) { for (const C of Object.values(this.casts)) { if (C.id === not) continue; for (const o of C.m) { o.y += dy; o.ty += dy; } C.y0 += dy; C.y1 += dy; } } // the page above got shorter or longer
  shift(id, dy) { const C = this.casts[id]; if (!C) return; for (const o of C.m) if (o.fix && o.on) { o.y += dy; o.ty += dy; } C.y0 += dy; C.y1 += dy; }
  near(C, a, b) { return C.y1 > a && C.y0 < b || (C.you.s > .03 && C.you.y > a && C.you.y - 200 < b); }
  cheer(id, x, y, a = 1) { for (const o of this.casts[id]?.m || []) if (o.s > .3) o.hop = { t: hyp(o.x - x, o.y - y) / 900, v: a * rnd(260, 430) }; this.calm = false; }
  hit(id, x, y) { const C = this.casts[id]; let b = null; for (const o of C?.m || []) { if (o.s < .5 || o === C.you) continue; const cy = o.y - (o.h + o.r * 1.15) * CE; if (hyp(x - o.x - C.ox, y - cy) < o.r * 1.2 && o.y > (b?.y ?? -1e9)) b = o; } return b; }
  blocked(x, y, r) { const po = this.pinOff || 0; for (const b of this.obs) { const dy = b.pin ? po : 0; if (x > b.x0 - r * 1.2 - GAP && x < b.x1 + r * 1.2 + GAP && y > b.y0 + dy - r * .5 - GAP && y < b.y1 + dy + r * 1.95 + GAP) return dy ? { x0: b.x0, x1: b.x1, y0: b.y0 + dy, y1: b.y1 + dy } : b; } return null; } // things in the pinned hero move with it
  step(dt, scroll, vh, t) {
    let mvx = 0, busy = false; const G = this.cell, cs = 96;
    for (const C of Object.values(this.casts)) {
      if (!this.near(C, scroll - 300, scroll + vh + 300)) continue; // off screen they sleep, exactly where they are
      const M = C.m, you = C.you, gm = new Map(); for (const a of G.values()) a.length = 0;
      for (const o of M) { if (o.s < .05) continue; const k = (o.x / cs | 0) * 4096 + (o.y / SE / cs | 0); let a = G.get(k); if (!a) G.set(k, a = []); a.push(o); }
      for (const o of M) {
        if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0 && o.jump) o.ts = 1; }
        const gone = o.jump && o.s < .05 && o.wait <= 0; if (gone && o.on) { o.x = o.tx; o.y = o.ty; o.h = o.th; o.vx = o.vy = 0; o.r = o.ro; o.jump = false; o.ts = 1; o.vs = 7; }
        if (o.jump) o.ts = 0; const T = o.ts; o.vs += ((T - o.s) * (T ? 210 : 420) - o.vs * (T ? 15 : 34)) * dt; o.s = Math.max(0, o.s + o.vs * dt); if (o.s <= 0 && !T) { o.vs = 0; if (o.jump && o.wait > 0) busy = true; if (!o.on) continue; if (o.jump && o.wait > 0) continue; }
        if (!o.jump) o.r += ((o.ro ?? o.r) - o.r) * Math.min(1, dt * 6);
        if (o !== you && !o.jump) {
          const dx = o.tx - o.x, dy = o.ty - o.y, d = hyp(dx, dy), v = Math.min(620, d * 4.2), ax = d > 1 ? dx / d * v : 0, ay = d > 1 ? dy / d * v : 0; o.vx += (ax - o.vx) * Math.min(1, dt * 9); o.vy += (ay - o.vy) * Math.min(1, dt * 9);
          if (!o.lock) { const ex = o.x - you.x, ez = (o.y - you.y) / SE, q = hyp(ex, ez), w = (you.r + o.r) * 1.9; if (q < w && you.s > .4) { const f = (1 - q / w) * 2600; o.vx += ex / (q || 1) * f * dt; o.vy += ez / (q || 1) * SE * f * dt; } } // you walk up, they shuffle back
        }
        if (o.th < 1 && o.h < 6 && !o.lock) { // elbow room
          const cx = o.x / cs | 0, cz = o.y / SE / cs | 0;
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = G.get((cx + a) * 4096 + cz + b); if (!L) continue; for (const p of L) { if (p === o || p.th > 1) continue; const ex = o.x - p.x, ez = (o.y - p.y) / SE, q = ex * ex + ez * ez, w = (o.r * o.s + p.r * p.s) * 1.06; if (q < w * w && q > .01) { const l = Math.sqrt(q), f = (w - l) * (p === you ? 9 : 7); o.vx += ex / l * f; o.vy += ez / l * SE * f; } } }
        }
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (!o.lock && !o.fly) {
          const b = this.blocked(o.x, o.y, o.r); if (!b) o.st = 0; else {
            if (o !== you && !o.jump && (o.st = (o.st || 0) + dt) > .22 && hyp(o.tx - o.x, o.ty - o.y) > 36) { o.jump = true; o.ts = 0; o.wait = .05; o.st = 0; } // stuck behind something: duck, and come up where you belong
            const L = o.x - (b.x0 - o.r * 1.2 - GAP), Rr = b.x1 + o.r * 1.2 + GAP - o.x, U = o.y - (b.y0 - o.r * .5 - GAP), D = b.y1 + o.r * 1.95 + GAP - o.y, m = Math.min(L, Rr, U, D), g = Math.min(1, dt * 22);
            if (m === L) { o.x -= L * g; o.vx = Math.min(0, o.vx); } else if (m === Rr) { o.x += Rr * g; o.vx = Math.max(0, o.vx); } else if (m === U) { o.y -= U * g; o.vy = Math.min(0, o.vy); } else { o.y += D * g; o.vy = Math.max(0, o.vy); }
          }
        }
        if (this.still) { o.hop = null; if (o !== you && !o.jump && o.on) { o.x = o.tx; o.y = o.ty; o.h = o.th; o.vx = o.vy = o.vh = 0; } o.s = o.ts; } // reduced motion: they simply stand where they belong
        const sp = hyp(o.vx, o.vy); if (o.s > .05) { if (sp > mvx) mvx = sp; if (o.hop || o.vh > 1 || o.vh < -1 || o.jump || Math.abs(o.s - o.ts) > .02) busy = true; } if (o.hop) { o.hop.t -= dt; if (o.hop.t <= 0) { if (o.h <= o.th + 2) { o.vh = o.hop.v; o.vq = -6; } o.hop = null; } }
        if (!this.still && sp > 55 && o.h <= o.th + .5 && o.vh <= 0) { o.vh = Math.min(250, 90 + sp * .34); o.vq = -3.5; }
        o.vh -= 1500 * dt; o.h += o.vh * dt; const fl = o.th; if (o === you && o.h < fl - 2) { o.h += (fl - o.h) * Math.min(1, dt * 9); o.vh = 0; } else if (o.h < fl) { if (o.vh < -60) o.vq += Math.min(9, -o.vh * .022); o.h = fl; o.vh = 0; } else if (o.th > 0 && o.h > fl && o.vh > -10 && Math.abs(o.h - fl) < 1) o.h = fl;
        o.vq += (-o.sq * 260 - o.vq * 13) * dt; o.sq += o.vq * dt;
        const L = o.look || C.gaze; let GP = you; if (L) { if (L.x != null) GP = L; else { GP = gm.get(L); if (!GP) { GP = L() || you; gm.set(L, GP); } } } const dx = GP.x - o.x + o.lx * 60, dz = (GP.y - o.y) / SE + o.lz * 60, dl = hyp(dx, dz) || 1, nr = Math.min(1, dl / 70);
        let fx = dx / dl * .95 * nr, fz = dz / dl * .72 * nr * (C.lift ?? 1) + .62, fy = .66; if (o === you) { fx = clamp(o.vx / 420, -.8, .8) + (o.lookx || 0); fz = .9 + clamp(o.vy / 700, -.5, .3); } const fl_ = hyp(fx, fy, fz), g = Math.min(1, dt * 7.5); o.fx += (fx / fl_ - o.fx) * g; o.fy += (fy / fl_ - o.fy) * g; o.fz += (fz / fl_ - o.fz) * g;
        o.bl -= dt; if (o.bl < 0) { o.b = 1; o.bl = rnd(1.8, 6); } o.b = Math.max(0, o.b - dt * 6.5); const mt = typeof o.say === 'function' ? o.say() : o.say || 0; o.mo += (mt - o.mo) * Math.min(1, dt * 20); if (o.mo > .05) busy = true;
        o.c.lerp(o.tc, Math.min(1, dt * 6));
      }
    }
    this.calm = mvx < 5 && !busy;
  }
  draw(scroll, t, force) {
    if (this.dead) return;
    this.sky.groundColor.lerp(this.tc, .08); const yc = scroll - this.margin + this.H / 2, B = this.body.instanceMatrix.array, D = this.dot.instanceMatrix.array, col = this.body.instanceColor, ec = this.dot.instanceColor, DI = this.dis, SS = this.ss, SO = this.so, di = this.di, hw = this.w / 2, cap = this.N; let n = 0, nd = 0;
    for (const C of Object.values(this.casts)) {
      if (!this.near(C, scroll - this.margin - 60, scroll + this.H + 200)) continue; const dark = C.dark || 0;
      for (const o of C.m) {
        if (o.s < .03 || o.y < scroll - this.margin - 260 || o.y > scroll + this.H + 200) { o.dd = 0; continue; }
        const dd = C.disFn ? C.disFn(o) : 0; o.dd = dd; if (dd >= .999) continue; const X = o.x + C.ox - hw; if (X < -hw - 90 || X > hw + 90) continue;
        const r = o.r * o.s * (1 - dd * .1), sy = 1 - o.sq * .09 + (this.still ? 0 : Math.sin(t * 2.2 + o.ph) * .012), sx = 1 + o.sq * .05;
        const fx = o.fx, fy = o.fy, fz = o.fz; let ux = clamp(-o.vx * .00035, -.35, .35) + (this.still ? 0 : Math.sin(t * 1.4 + o.ph) * .02), uy = 1, uz = 0; // lean into the walk
        let rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx; const rl = hyp(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl; const vx = fy * rz - fz * ry, vy = fz * rx - fx * rz, vz = fx * ry - fy * rx;
        const Y = o.h + r * 1.2 * sy, Z = (o.y - yc) / SE, a = r * sx, b = r * sy, q = C.night ? C.night(o) : 1, cr = o.c.r * q, cg = o.c.g * q, cb = o.c.b * (q + (1 - q) * .12);
        if (dd > .001 && nd < cap) { const k = nd * 4; di.iR.set([rx * a, ry * a, rz * a, o.ph], k); di.iU.set([vx * b, vy * b, vz * b, 0], k); di.iF.set([fx * a, fy * a, fz * a, 0], k); di.iP.set([X, Y, Z, dd], k); di.iC.set([cr, cg, cb, Math.abs(cr - cb) < .2 ? 1 : 0], k); nd++; }
        if (dd > .7 || n >= cap) continue; // nothing left of the body itself
        const k = n * 16, up = o.h / (r * 5 + 1);
        B[k] = rx * a; B[k + 1] = ry * a; B[k + 2] = rz * a; B[k + 3] = 0; B[k + 4] = vx * b; B[k + 5] = vy * b; B[k + 6] = vz * b; B[k + 7] = 0; B[k + 8] = fx * a; B[k + 9] = fy * a; B[k + 10] = fz * a; B[k + 11] = 0; B[k + 12] = X; B[k + 13] = Y; B[k + 14] = Z; B[k + 15] = 1;
        SS[n * 4] = X + r * .3 + o.h * .3; SS[n * 4 + 1] = 0; SS[n * 4 + 2] = Z - r * .08 - o.h * .22; SS[n * 4 + 3] = r * (1.62 + up * .8); SO[n] = o.lock && o.th > 1 ? 0 : Math.max(0, 1 - dd * 1.6) * (.62 - .3 * dark) / (1 + up * 2.2);
        col.setXYZ(n, cr, cg, cb); DI[n * 2] = dd; DI[n * 2 + 1] = o.ph; const gl = q < .7 ? Math.min(1, (.7 - q) / .45) : 0;
        // the logo's three dots: two eyes and a mouth, glossy, and gone first when the body crumbles
        const bl = 1 - Math.sin(Math.min(1, o.b) * Math.PI) * .9, ef = 1 - Math.min(1, Math.max(0, (dd - .06) / .3));
        for (let e = 0; e < 3; e++) { const mid = e === 1, px = (e - 1) * .4, py = mid ? -.2 - o.mo * .06 : .12, pz = .84 * Math.sqrt(Math.max(0, 1 - (px / 1.13) ** 2 - py * py)), w = (mid ? .1 + o.mo * .09 : .125) * ef, hh = (mid ? .1 + o.mo * .2 : .165 * bl) * ef, j = (n * 3 + e) * 16;
          D[j] = rx * a * w; D[j + 1] = ry * a * w; D[j + 2] = rz * a * w; D[j + 3] = 0; D[j + 4] = vx * b * hh; D[j + 5] = vy * b * hh; D[j + 6] = vz * b * hh; D[j + 7] = 0; D[j + 8] = fx * a * .07; D[j + 9] = fy * a * .07; D[j + 10] = fz * a * .07; D[j + 11] = 0;
          ec.setXYZ(n * 3 + e, .086 + gl * (mid ? .55 : .91), .075 + gl * (mid ? .5 : .83), .1 + gl * (mid ? .35 : .55)); D[j + 12] = X + rx * a * px + vx * b * py + fx * a * pz; D[j + 13] = Y + ry * a * px + vy * b * py + fy * a * pz; D[j + 14] = Z + rz * a * px + vz * b * py + fz * a * pz; D[j + 15] = 1; }
        n++;
      }
    }
    const show = n > 0 || nd > 0; if (show !== this.shown) { this.shown = show; this.canvas.style.visibility = show ? '' : 'hidden'; } this.n = n; if (!show && !force) return; // nobody on screen: nothing to draw
    this.body.count = n; this.dot.count = n * 3; const up = (at, c) => { at.clearUpdateRanges(); at.addUpdateRange(0, c * at.itemSize); at.needsUpdate = true; };
    up(this.body.instanceMatrix, n); up(this.dot.instanceMatrix, n * 3); up(col, n); up(ec, n * 3); up(this.body.geometry.attributes.aDis, n); const sa = this.shade.geometry; sa.instanceCount = n; up(sa.attributes.iS, n); up(sa.attributes.iO, n);
    const dg = this.dust.geometry; dg.instanceCount = nd; this.dust.visible = nd > 0; if (nd) for (const k of ['iR', 'iU', 'iF', 'iP', 'iC']) up(dg.attributes[k], nd);
    this.canvas.style.transform = `translate3d(0,${scroll - this.margin}px,0)`; this.r.render(this.s, this.cam);
  }
}
