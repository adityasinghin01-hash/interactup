// The crowd. A few hundred of InteractUp's speech bubbles living on the page itself:
// page pixels are the ground, every card and line of text is a wall they walk around, and they all look at you.
import { WebGLRenderer, Scene, OrthographicCamera, InstancedMesh, SphereGeometry, MeshPhysicalMaterial, MeshStandardMaterial, MeshPhongMaterial, MeshDepthMaterial, RGBADepthPacking, ShadowMaterial, PlaneGeometry, Mesh, DirectionalLight, HemisphereLight, PMREMGenerator, Color, PCFShadowMap, NoToneMapping, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, BufferGeometry, BufferAttribute, Points, ShaderMaterial } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // Math.hypot is several times slower in Safari

// ---------- the faces: lit like a 3D emoji, and able to crumble into dust ----------
// one cheap "noise" made of sines, written twice (GLSL and JS) so the dust leaves exactly where the body is eaten away
const DN = `float dn(vec3 p){return .5+.17*sin(5.1*p.x+1.7+p.z*2.3)*cos(4.3*p.y-.6)+.15*sin(6.7*p.z+2.1*p.x+p.y)+.11*sin(9.3*p.y+3.1*p.z+.5)+.07*sin(13.7*p.x-7.9*p.y+4.);}`;
const dn = (x, y, z) => .5 + .17 * Math.sin(5.1 * x + 1.7 + z * 2.3) * Math.cos(4.3 * y - .6) + .15 * Math.sin(6.7 * z + 2.1 * x + y) + .11 * Math.sin(9.3 * y + 3.1 * z + .5) + .07 * Math.sin(13.7 * x - 7.9 * y + 4);
const WD = [.72, .58, .38], WL = hyp(...WD); const sweep = (x, y, z, sd) => { const l = hyp(x, y, z) || 1; return .5 * (1 - ((x * WD[0] + y * WD[1] + z * WD[2]) / l / WL * .5 + .5)) + .2 * dn(x * 2.6 + sd, y * 2.6 + sd, z * 2.6 + sd) + .3 * Math.random(); };
const CUT = d => d * 1.5 - .06; // how far the dust has eaten in: the body is gone at d≈.7, the last dust settles at d=1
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
function eatDepth() { // the shadow is eaten away with the body
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.onBeforeCompile = s => { s.vertexShader = VERT_IN(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLoc; varying vec2 vDis;\n${DN}`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + EAT); };
  return m;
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

export class Crowd {
  constructor(canvas, { max = 220, low = false, still = false, accent = '#FF4B1F' } = {}) {
    this.N = max; this.low = low; this.still = still; this.canvas = canvas; const N = max;
    const R = this.r = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(0, 0); R.toneMapping = NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = PCFShadowMap;
    const S = this.s = new Scene(); if (!low) { const pm = new PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .34; pm.dispose(); }
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 10, 6000);
    this.key = new DirectionalLight('#fff', low ? 1.9 : 1.75); this.key.castShadow = true; this.key.shadow.mapSize.setScalar(low ? 1024 : 2048); this.key.shadow.bias = -.0006; this.key.shadow.normalBias = 1.2; this.key.shadow.radius = 5; S.add(this.key, this.key.target); this.sky = new HemisphereLight('#ffffff', '#2A5CFF', low ? 1.5 : 1.15); this.tc = new Color('#2A5CFF'); S.add(this.sky);
    this.floor = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#1a1420', opacity: .2 })); this.floor.receiveShadow = true; S.add(this.floor);
    const bm = low ? new MeshPhongMaterial({ shininess: 46, specular: '#3a3a44' }) : new MeshPhysicalMaterial({ roughness: .4, clearcoat: .6, clearcoatRoughness: .22, sheen: .3, sheenRoughness: .5, sheenColor: new Color('#dfe7ff') });
    bm.side = DoubleSide; this.rim = { value: new Color('#b9c8ff') }; emojify(bm, this.rim);
    const em = low ? new MeshPhongMaterial({ color: '#ffffff', shininess: 90, specular: '#777' }) : new MeshStandardMaterial({ color: '#ffffff', roughness: .22 }); glossEyes(em);
    this.body = new InstancedMesh(bubbleGeometry(low ? 20 : 30, low ? 14 : 22), bm, N); this.dot = new InstancedMesh(new SphereGeometry(1, low ? 10 : 18, low ? 8 : 12), em, N * 3);
    this.dis = new Float32Array(N * 2); this.body.geometry.setAttribute('aDis', new InstancedBufferAttribute(this.dis, 2).setUsage(DynamicDrawUsage)); this.body.customDepthMaterial = eatDepth();
    for (const m of [this.body, this.dot]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; S.add(m); } this.body.castShadow = true; this.body.receiveShadow = true;
    // the dust: K grains per body, sitting on its skin until the body crumbles, then carried off by the wind
    const K = this.K = low ? 52 : 120, NP = N * K, ga = Math.PI * (3 - Math.sqrt(5)), sk = [-.52, -.84, .12], skl = hyp(...sk); this.gl = new Float32Array(K * 4);
    for (let j = 0; j < K; j++) { const y = 1 - (j + .5) / K * 2, rr = Math.sqrt(1 - y * y), a = j * ga; let x = Math.cos(a) * rr, z = Math.sin(a) * rr; const dd = (x * sk[0] + y * sk[1] + z * sk[2]) / skl, an = Math.acos(clamp(dd, -1, 1)), k = .46 * Math.exp(-(an * an) / .05); this.gl.set([x * 1.13 * (1 + k * .9), y * (1 + k), z * .84 * (1 + k * .4), Math.random()], j * 4); }
    const dg = new BufferGeometry(); this.dp = new Float32Array(NP * 3); this.da = new Float32Array(NP); this.dc = new Float32Array(NP * 3); const dsz = new Float32Array(NP); for (let i = 0; i < NP; i++) dsz[i] = .55 + Math.random() * .9;
    dg.setAttribute('position', new BufferAttribute(this.dp, 3).setUsage(DynamicDrawUsage)); dg.setAttribute('aA', new BufferAttribute(this.da, 1).setUsage(DynamicDrawUsage)); dg.setAttribute('aC', new BufferAttribute(this.dc, 3).setUsage(DynamicDrawUsage)); dg.setAttribute('aS', new BufferAttribute(dsz, 1)); dg.setDrawRange(0, 0);
    this.dustU = { uPx: { value: 1 }, uS: { value: low ? 2.1 : 2.15 } };
    this.dust = new Points(dg, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.dustU,
      vertexShader: 'attribute float aA; attribute vec3 aC; attribute float aS; varying float vA; varying vec3 vC; uniform float uPx, uS; void main(){ vA = aA; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = uS * uPx * aS; }',
      fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(vC, vA * smoothstep(.5, .12, r)); }' }));
    this.dust.frustumCulled = false; this.dust.renderOrder = 2; S.add(this.dust); this.disFn = null; this.dis[0] = .5; try { this.r.compile(S, this.cam); } catch (e) { } this.dis[0] = 0; /* build every shader now, so the first crumble never freezes a frame */
   
    this.accent = new Color(accent); this.white = new Color('#ffffff');
    this.m = Array.from({ length: N }, (_, i) => ({ i, x: -400, y: 0, h: 0, vx: 0, vy: 0, vh: 0, r: 30, k: rnd(.86, 1.16), tx: 0, ty: 0, th: 0, on: false, s: 0, vs: 0, ts: 0, fx: 0, fy: .6, fz: .8, ph: rnd(0, 6), bl: rnd(1, 5), b: 0, mo: 0, sq: 0, vq: 0, d: 0, c: this.white.clone(), tc: this.white, look: null, wait: 0, lx: rnd(-.16, .16), lz: rnd(-.12, .12) }));
    for (let i = 0; i < N; i++) this.body.setColorAt(i, this.white); const ink = new Color('#16131a'); for (let i = 0; i < N * 3; i++) this.dot.setColorAt(i, ink);
    this.gn = new Float32Array(N * this.K); for (const o of this.m) for (let j = 0; j < this.K; j++) this.gn[o.i * this.K + j] = sweep(this.gl[j * 4], this.gl[j * 4 + 1], this.gl[j * 4 + 2], o.ph);
    this.obs = []; this.you = this.m[0]; this.you.tc = this.accent; this.you.k = 1; this.cell = new Map(); this.gaze = null; this.night = () => 1;
    this.margin = 90; this.w = 0;
  }
  size(w, vh) {
    this.w = w; this.H = Math.round(vh + this.margin * 2); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, (this.tier || 0) >= 3 ? .9 : this.tier ? 1.15 : this.low ? 1.6 : 1.5)); this.r.setSize(w, this.H, false); this.dustU.uPx.value = this.r.getPixelRatio(); this.canvas.style.width = w + 'px'; this.canvas.style.height = this.H + 'px';
    const c = this.cam; c.left = -w / 2; c.right = w / 2; c.top = this.H / 2; c.bottom = -this.H / 2; c.position.set(0, SE * 2500, CE * 2500); c.lookAt(0, 0, 0); c.updateProjectionMatrix();
    const g = this.H / SE + 500; this.floor.scale.set(w + 600, 1, g); this.key.position.set(-420, 1100, 420); const k = this.key.shadow.camera, e = hyp(w, g) / 2 + 40; k.left = -Math.max(w / 2 + 160, 400); k.right = -k.left; k.top = g / 2 + 60; k.bottom = -k.top; k.near = 10; k.far = 3200; k.updateProjectionMatrix();
  }
  // called with the real time between frames; three slow seconds in a row and it gives something up
  pace(ms) {
    if (ms > 250) return; this.ema = (this.ema ?? 16) * .97 + ms * .03; this.slow = this.ema > 27 ? (this.slow || 0) + ms : 0; if (this.slow < 1400 || (this.tier || 0) >= 3) return; this.slow = 0; this.ema = 16; this.tier = (this.tier || 0) + 1;
    if (this.tier === 1) this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.15)); if (this.tier === 2) { this.r.shadowMap.autoUpdate = false; this.key.castShadow = false; this.floor.visible = false; } if (this.tier === 3) this.r.setPixelRatio(.9); this.r.setSize(this.w, this.H, false); this.dustU.uPx.value = this.r.getPixelRatio();
  }
  dim(v) { if (Math.abs(v - (this.dv ?? -1)) < .004) return; this.dv = v; this.key.intensity = (this.low ? 1.9 : 1.75) * (1 - .42 * v); this.sky.intensity = (this.low ? 1.5 : 1.15) * (1 - .78 * v); this.s.environmentIntensity = .34 * (1 - .85 * v); }
  tint(c, o = .2) { this.tc.set(c); this.to = o; this.rim.value.copy(this.tc).lerp(this.white, .5); } // light bounces up off whatever colour they stand on
  // send the first n members to a list of places. Anyone far away ducks and pops up over there.
  form(pts, { r = 30, look = null, keep = false, stagger = .5, reach = 420 } = {}) {
    const M = this.m, used = new Set(), n = Math.min(pts.length, this.N - 1); this.gaze = look;
    const free = M.slice(1).filter(o => o.on); const order = pts.slice(0, n).map((p, i) => i);
    const take = []; for (const i of order) { const p = pts[i]; let best = null, q = reach * reach; for (const o of free) { if (used.has(o.i)) continue; const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2; if (d < q) { q = d; best = o; } } if (best) used.add(best.i); take.push(best); }
    const rest = M.slice(1).filter(o => !used.has(o.i)); let j = 0;
    for (const i of order) {
      const p = pts[i]; let o = take[i]; const walk = !!o; if (!o) o = rest[j++];
      o.ro = r * (p.k ?? o.k); o.tx = p.x; o.ty = p.y; o.th = p.h || 0; o.look = p.look || null; o.tc = p.c ? new Color(p.c) : this.white; o.on = true; o.lock = !!p.lock; o.fix = !!p.fix; o.say = p.say || 0;
      if (walk && p.delay == null) { o.ts = 1; o.wait = 0; } else { o.ts = 0; o.jump = true; o.wait = p.delay ?? .12 + Math.random() * stagger; }
    }
    for (; j < rest.length; j++) { const o = rest[j]; o.on = false; o.ts = 0; o.jump = false; o.fix = false; }
  }
  shift(dy) { for (const o of this.m) if (o.fix && o.on) { o.y += dy; o.ty += dy; } }
  cheer(x, y, a = 1) { for (const o of this.m) if (o.s > .3) { const d = hyp(o.x - x, o.y - y); o.hop = { t: d / 900, v: a * rnd(260, 430) }; } }
  hit(x, y) { let b = null, q = 1e9; for (const o of this.m) { if (o.s < .5 || o === this.you) continue; const cy = o.y - (o.h + o.r * 1.15) * CE, d = hyp(x - o.x, (y - cy)); if (d < o.r * 1.2 && o.y > (b?.y ?? -1e9)) { b = o; q = d; } } return b; }
  blocked(x, y, r) { const po = this.pinOff || 0; for (const b of this.obs) { const dy = b.pin ? po : 0; if (x > b.x0 - r * 1.2 - GAP && x < b.x1 + r * 1.2 + GAP && y > b.y0 + dy - r * .5 - GAP && y < b.y1 + dy + r * 1.95 + GAP) return dy ? { x0: b.x0, x1: b.x1, y0: b.y0 + dy, y1: b.y1 + dy } : b; } return null; } // things in the pinned hero move with it
  step(dt, scroll, vh, t) {
    const M = this.m, cs = 96, G = this.cell; for (const a of G.values()) a.length = 0; const gm = new Map(); const y0 = scroll - 500, y1 = scroll + vh + 500, you = this.you; let mvx = 0, busy = false; // is anything near the screen still moving?
    for (const o of M) { if (o.s < .05) continue; const k = (o.x / cs | 0) * 4096 + (o.y / SE / cs | 0); let a = G.get(k); if (!a) G.set(k, a = []); a.push(o); }
    for (const o of M) {
      if (o.wait > 0) { o.wait -= dt; if (o.wait <= 0 && o.jump) { o.ts = 1; } else if (o.s > .04) { /* still ducking */ } }
      // duck / pop
      const gone = o.jump && o.s < .05 && o.wait <= 0; if (gone && o.on) { o.x = o.tx; o.y = o.ty; o.h = o.th; o.vx = o.vy = 0; o.r = o.ro; o.jump = false; o.ts = 1; o.vs = 7; }
      if (o.jump) o.ts = 0; const T = o.ts; o.vs += ((T - o.s) * (T ? 210 : 420) - o.vs * (T ? 15 : 34)) * dt; o.s = Math.max(0, o.s + o.vs * dt); if (o.s <= 0 && !T) { o.vs = 0; if (!o.on) continue; if (o.jump && o.wait > 0) continue; }
      if (!o.jump) o.r += ((o.ro ?? o.r) - o.r) * Math.min(1, dt * 6);
      if (o !== you && !o.jump) {
        const dx = o.tx - o.x, dy = o.ty - o.y, d = hyp(dx, dy), v = Math.min(620, d * 4.2); const ax = d > 1 ? dx / d * v : 0, ay = d > 1 ? dy / d * v : 0; o.vx += (ax - o.vx) * Math.min(1, dt * 9); o.vy += (ay - o.vy) * Math.min(1, dt * 9);
        // you walk up, they shuffle back
        if (!o.lock) { const ex = o.x - you.x, ez = (o.y - you.y) / SE, q = hyp(ex, ez), w = (you.r + o.r) * 1.9; if (q < w && you.s > .4) { const f = (1 - q / w) * 2600; o.vx += ex / (q || 1) * f * dt; o.vy += ez / (q || 1) * SE * f * dt; } }
      }
      const far = o.y < y0 || o.y > y1;
      if (!far && o.th < 1 && o.h < 6 && !o.lock) { // elbow room (only near the screen)
        const cx = o.x / cs | 0, cz = o.y / SE / cs | 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = G.get((cx + a) * 4096 + cz + b); if (!L) continue; for (const p of L) { if (p === o || p.th > 1) continue; const ex = o.x - p.x, ez = (o.y - p.y) / SE, q = ex * ex + ez * ez, w = (o.r * o.s + p.r * p.s) * 1.06; if (q < w * w && q > .01) { const l = Math.sqrt(q), f = (w - l) * (p === you ? 9 : 7); o.vx += ex / l * f; o.vy += ez / l * SE * f; } } }
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (!o.lock && !o.fly && !far) { const b = this.blocked(o.x, o.y, o.r); if (!b) o.st = 0; if (b) { if (o !== you && !o.jump && (o.st = (o.st || 0) + dt) > .22 && hyp(o.tx - o.x, o.ty - o.y) > 36) { o.jump = true; o.ts = 0; o.wait = .05; o.st = 0; } // stuck behind something: duck, and come up where you belong
        const L = o.x - (b.x0 - o.r * 1.2 - GAP), Rr = b.x1 + o.r * 1.2 + GAP - o.x, U = o.y - (b.y0 - o.r * .5 - GAP), D = b.y1 + o.r * 1.95 + GAP - o.y, m = Math.min(L, Rr, U, D); const g = Math.min(1, dt * 22); if (m === L) { o.x -= L * g; o.vx = Math.min(0, o.vx); } else if (m === Rr) { o.x += Rr * g; o.vx = Math.max(0, o.vx); } else if (m === U) { o.y -= U * g; o.vy = Math.min(0, o.vy); } else { o.y += D * g; o.vy = Math.max(0, o.vy); } } }
      if (this.still) { o.hop = null; if (o !== you && !o.jump && o.on) { o.x = o.tx; o.y = o.ty; o.h = o.th; o.vx = o.vy = o.vh = 0; } o.s = o.ts; } // reduced motion: they simply stand where they belong
      // hops: from walking, from cheering, from being poked
      const sp = hyp(o.vx, o.vy); if (!far && o.s > .05) { if (sp > mvx) mvx = sp; if (o.hop || o.vh > 1 || o.vh < -1 || o.jump || Math.abs(o.s - o.ts) > .02) busy = true; } if (o.hop) { o.hop.t -= dt; if (o.hop.t <= 0) { if (o.h <= o.th + 2) { o.vh = o.hop.v; o.vq = -6; } o.hop = null; } }
      if (!this.still && sp > 55 && o.h <= o.th + .5 && o.vh <= 0) { o.vh = Math.min(250, 90 + sp * .34); o.vq = -3.5; }
      o.vh -= 1500 * dt; o.h += o.vh * dt; const fl = o.th; if (o === you && o.h < fl - 2) { o.h += (fl - o.h) * Math.min(1, dt * 9); o.vh = 0; } else if (o.h < fl) { if (o.vh < -60) { o.vq += Math.min(9, -o.vh * .022); } o.h = fl; o.vh = 0; } else if (o.th > 0 && o.h > fl && o.vh > -10 && Math.abs(o.h - fl) < 1) o.h = fl;
      o.vq += (-o.sq * 260 - o.vq * 13) * dt; o.sq += o.vq * dt;
      if (far) continue; // off screen: nobody sees where it looks or its colour
      // where to look
      const L = o.look || this.gaze; let GP = you; if (L) { if (L.x != null) GP = L; else { GP = gm.get(L); if (!GP) { GP = L(); gm.set(L, GP); } } } const gx = GP.x, gy = GP.y; let dx = gx - o.x + o.lx * 60, dz = (gy - o.y) / SE + o.lz * 60; const dl = hyp(dx, dz) || 1, near = Math.min(1, dl / 70);
      let fx = dx / dl * .95 * near, fz = dz / dl * .72 * near + .62, fy = .66; if (o === you) { fx = clamp(o.vx / 420, -.8, .8) + (o.lookx || 0); fz = .9 + clamp(o.vy / 700, -.5, .3); } const fl_ = hyp(fx, fy, fz), g = Math.min(1, dt * 7.5); o.fx += (fx / fl_ - o.fx) * g; o.fy += (fy / fl_ - o.fy) * g; o.fz += (fz / fl_ - o.fz) * g;
      o.bl -= dt; if (o.bl < 0) { o.b = 1; o.bl = rnd(1.8, 6); } o.b = Math.max(0, o.b - dt * 6.5); const mt = typeof o.say === 'function' ? o.say() : o.say || 0; o.mo += (mt - o.mo) * Math.min(1, dt * 20);
      o.c.lerp(o.tc, Math.min(1, dt * 6));
    }
    this.calm = mvx < 5 && !busy;
  }
  draw(scroll, t) {
    this.sky.groundColor.lerp(this.tc, .08); this.floor.material.opacity += ((this.to ?? .2) - this.floor.material.opacity) * .08;
    const yc = scroll - this.margin + this.H / 2, B = this.body.instanceMatrix.array, D = this.dot.instanceMatrix.array, col = this.body.instanceColor, ec = this.dot.instanceColor, DI = this.dis;
    const G = this.gl, GN = this.gn, K = this.K, P = this.dp, A = this.da, C = this.dc; let n = 0, np = 0;
    for (const o of this.m) {
      if (o.s < .03 || o.y < scroll - this.margin - 260 || o.y > scroll + this.H + 200) { o.dd = 0; continue; }
      const dd = this.disFn ? this.disFn(o) : 0; o.dd = dd; if (dd >= .999) continue;
      const r = o.r * o.s * (1 - dd * .1), sy = 1 - o.sq * .09 + (this.still ? 0 : Math.sin(t * 2.2 + o.ph) * .012), sx = 1 + o.sq * .05;
      const fx = o.fx, fy = o.fy, fz = o.fz; let ux = clamp(-o.vx * .00035, -.35, .35) + (this.still ? 0 : Math.sin(t * 1.4 + o.ph) * .02), uy = 1, uz = 0; // lean into the walk
      let rx = uy * fz - uz * fy, ry = uz * fx - ux * fz, rz = ux * fy - uy * fx; const rl = hyp(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl; const vx = fy * rz - fz * ry, vy = fz * rx - fx * rz, vz = fx * ry - fy * rx;
      const X = o.x - this.w / 2, Y = o.h + r * 1.2 * sy, Z = (o.y - yc) / SE, a = r * sx, b = r * sy;
      const q = this.night(o), cr = o.c.r * q, cg = o.c.g * q, cb = o.c.b * (q + (1 - q) * .12);
      if (dd > .001) { // crumbling: grains leave exactly where the skin is eaten, and the wind takes them up and to the right
        const cut = CUT(dd), gi = o.i * K, wht = Math.abs(cr - cb) < .2;
        for (let j = 0; j < K; j++) { const lx = G[j * 4], ly = G[j * 4 + 1], lz = G[j * 4 + 2], rj = G[j * 4 + 3], e = (cut - GN[gi + j]) / .42; if (e <= 0 || e >= 1) continue;
          const w = .55 + rj * .9, sw = Math.sin(e * 7 + rj * 40) * 30 * e, k = np * 3;
          P[k] = X + rx * a * lx + vx * b * ly + fx * a * lz + e * e * 330 * w + sw; P[k + 1] = Y + ry * a * lx + vy * b * ly + fy * a * lz + e * 220 * w + Math.cos(e * 5 + rj * 30) * 18 * e; P[k + 2] = Z + rz * a * lx + vz * b * ly + fz * a * lz - e * e * 130 * w;
          A[np] = Math.min(1, e * 14) * (1 - e) ** 1.05; const sh = rj < .3 ? .78 : 1; C[k] = cr * sh * (wht ? .84 : 1); C[k + 1] = cg * sh * (wht ? .88 : 1); C[k + 2] = cb * sh; np++; }
      }
      if (dd > .7) continue; // nothing left of the body itself
      const k = n * 16;
      B[k] = rx * a; B[k + 1] = ry * a; B[k + 2] = rz * a; B[k + 3] = 0; B[k + 4] = vx * b; B[k + 5] = vy * b; B[k + 6] = vz * b; B[k + 7] = 0; B[k + 8] = fx * a; B[k + 9] = fy * a; B[k + 10] = fz * a; B[k + 11] = 0; B[k + 12] = X; B[k + 13] = Y; B[k + 14] = Z; B[k + 15] = 1;
      col.setXYZ(n, cr, cg, cb); DI[n * 2] = dd; DI[n * 2 + 1] = o.ph; const gl = q < .7 ? Math.min(1, (.7 - q) / .45) : 0;
      // the logo's three dots: two eyes and a mouth, glossy, and gone first when the body crumbles
      const bl = 1 - Math.sin(Math.min(1, o.b) * Math.PI) * .9, ef = 1 - Math.min(1, Math.max(0, (dd - .06) / .3));
      for (let e = 0; e < 3; e++) { const mid = e === 1, px = (e - 1) * .4, py = mid ? -.2 - o.mo * .06 : .12, pz = .84 * Math.sqrt(Math.max(0, 1 - (px / 1.13) ** 2 - py * py)), w = (mid ? .1 + o.mo * .09 : .125) * ef, hh = (mid ? .1 + o.mo * .2 : .165 * bl) * ef, j = (n * 3 + e) * 16;
        D[j] = rx * a * w; D[j + 1] = ry * a * w; D[j + 2] = rz * a * w; D[j + 3] = 0; D[j + 4] = vx * b * hh; D[j + 5] = vy * b * hh; D[j + 6] = vz * b * hh; D[j + 7] = 0; D[j + 8] = fx * a * .07; D[j + 9] = fy * a * .07; D[j + 10] = fz * a * .07; D[j + 11] = 0;
        ec.setXYZ(n * 3 + e, .086 + gl * (mid ? .55 : .91), .075 + gl * (mid ? .5 : .83), .1 + gl * (mid ? .35 : .55)); D[j + 12] = X + rx * a * px + vx * b * py + fx * a * pz; D[j + 13] = Y + ry * a * px + vy * b * py + fy * a * pz; D[j + 14] = Z + rz * a * px + vz * b * py + fz * a * pz; D[j + 15] = 1; }
      n++;
    }
    this.body.count = n; this.dot.count = n * 3; this.body.instanceMatrix.needsUpdate = this.dot.instanceMatrix.needsUpdate = col.needsUpdate = ec.needsUpdate = true; this.body.geometry.attributes.aDis.needsUpdate = true;
    const dg = this.dust.geometry; if (np || this.np) { dg.setDrawRange(0, np); dg.attributes.position.needsUpdate = dg.attributes.aA.needsUpdate = dg.attributes.aC.needsUpdate = true; } this.np = np;
    this.canvas.style.transform = `translate3d(0,${scroll - this.margin}px,0)`; if (this.key.castShadow) { this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = (this.sf = (this.sf || 0) + 1) % 2 === 1; } this.r.render(this.s, this.cam); // shadows refresh every other frame: half the cost, no visible difference
  }
}
