// The room the crowd stands in. Soft haze drifts through the air, stage light falls in slow beams,
// and fine dust floats in the light. All of it moves with your scroll, so scrolling feels like walking through it.
// One small GPU layer drawn at half size behind everything; if the GPU says no, the page keeps its plain sky.
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 uR;uniform float uT,uS,uInk,uLit,uBeam,uV;uniform vec3 uHi,uLo,uMo;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){s+=a*vn(p);p=m*p;a*=.5;}return s;}
float beam(vec2 uv,float x0,float a,float w0,float n){vec2 d=vec2(sin(a),cos(a)),v=uv-vec2(x0,-.12);float al=dot(v,d),pe=dot(v,vec2(d.y,-d.x)),w=w0+al*.2;
  return exp(-pe*pe/(w*w))*smoothstep(0.,.3,al)*exp(-al*.85)*(.45+n);}
float motes(vec2 uv,float sc,float par,float t,float sz,float seed){vec2 g=uv*sc+vec2(sin(t*.05+seed)*.6,uS*par*sc-t*.03*sc);vec2 c=floor(g),f=fract(g)-.5;float r=h21(c+seed);
  if(r<.8)return 0.;vec2 o=(vec2(h21(c+3.1+seed),h21(c+7.7+seed))-.5)*.7+vec2(sin(t*.4+r*31.),cos(t*.33+r*17.))*.06;float d=length(f-o)/sc*uR.y;
  float tw=sin(t*(.5+r)+r*40.);return smoothstep(sz,sz*.2,d)*(.35+.65*tw*tw);}
void main(){vec2 fc=gl_FragCoord.xy;float asp=uR.x/uR.y;vec2 uv=vec2(fc.x,uR.y-fc.y)/uR.y;float t=uT;
  vec2 q=uv*1.15+vec2(0.,uS*.32);vec2 w=vec2(fbm(q+vec2(t*.021,0.)),fbm(q+vec2(4.7,1.3)-vec2(0.,t*.017)));float n=fbm(q*1.05+w*1.7+vec2(t*.012,-t*.006));float d=n-.5;
  float bm=uBeam*(beam(uv,asp*.16,.34+.05*sin(t*.11),.035,n)+beam(uv,asp*.58,-.12+.05*sin(t*.09+2.),.03,n)*.8+beam(uv,asp*.94,-.38+.04*sin(t*.13+4.),.04,n));
  float mo=motes(uv,14.,.55,t,1.6,0.)+motes(uv,8.,.95,t*1.1,2.2,11.)*.9;mo*=.12+bm*3.+uInk*.25;
  float hz=max(d,0.)*mix(.34,.12,uLit)+max(d+.05,0.)*uV*.1,sh=max(-d,0.)*mix(.22,.16,uLit);
  float vg=smoothstep(.35,1.25,length((uv-vec2(asp*.5,.5))*vec2(1./asp,1.)*1.6));
  float bL=bm*mix(.3,.08,uLit),mL=mo*mix(.55,.3,uLit);
  float aL=clamp(hz+bL+mL,0.,.8),aD=clamp(sh+vg*mix(.06,.03,uLit),0.,.6);
  vec3 col=uHi*(hz+bL)+uMo*mL+uLo*aD;
  gl_FragColor=vec4(col,clamp(aL+aD,0.,.9));}`;

export function bgfx(cv, { low = false, still = false } = {}) {
  let gl; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch { }
  if (!gl) { cv.remove(); return { step() { }, ok: false }; }
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return { step() { }, ok: false }; }
  gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const k of ['uR', 'uT', 'uS', 'uInk', 'uLit', 'uBeam', 'uV', 'uHi', 'uLo', 'uMo']) U[k] = gl.getUniformLocation(pr, k);
  let lost = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => location.reload());
  const scale = low ? .34 : .5; let w = 0, h = 0, last = -1; const S = { ink: 0, lit: 0, beam: 1, v: 0 };
  const ease = (k, v, e) => { S[k] += (v - S[k]) * e; return S[k]; };
  return {
    ok: true,
    // s = scroll in px, vh = screen height, th = the sky right now; beam = how much stage light this scene wants
    step(now, s, vw, vh, th, beam = 1, vel = 0, dt = .016) {
      if (lost || document.hidden) return; if (still && last > 0) return;
      if (low && now - last < 30) return; last = now; // phones: 30 frames a second is plenty for haze
      const W = Math.max(1, Math.round(vw * scale)), H = Math.max(1, Math.round(vh * scale)); if (W !== w || H !== h) { w = cv.width = W; h = cv.height = H; gl.viewport(0, 0, W, H); }
      const e = Math.min(1, dt * 3);
      const ink = ease('ink', th.ink, e), lit = ease('lit', th.lit, e), bm = ease('beam', beam * (1 - lit * .55), e), v = ease('v', Math.min(1, Math.abs(vel) / 2400), Math.min(1, dt * 4));
      gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uT, still ? 20 : now / 1000); gl.uniform1f(U.uS, s / vh); gl.uniform1f(U.uInk, ink); gl.uniform1f(U.uLit, lit); gl.uniform1f(U.uBeam, bm); gl.uniform1f(U.uV, v);
      // light: white; shade: deep brand blue (blue-black at night); dust: white in the dark, a soft blue-grey on paper
      gl.uniform3f(U.uHi, 1, 1, 1); gl.uniform3f(U.uLo, .03 + .02 * (1 - ink), .06 + .04 * (1 - ink), Math.max(.06, .32 - .2 * ink)); gl.uniform3f(U.uMo, 1 - lit * .45, 1 - lit * .38, 1 - lit * .1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
