// ---------------------------------------------------------------------------
// SL Groups Marine Pvt. Ltd. 3D: shared helpers for the Earth and vessel scenes.
// ---------------------------------------------------------------------------
(() => {
'use strict';
const SLG = window.SLG;

// ---- timing: big jobs are done in small steps, and only when nobody is scrolling ----
const wait = ms => new Promise(done => setTimeout(done, ms));
const pause = () => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0)));      // lets the browser draw a frame first
const quiet = { moved: 0, worked: 0 };                                                          // when the page last moved, and when a big job last ran
async function calm(limit = 5000, hurry = () => false) {          // hurry: stop waiting, it is needed now
  const start = performance.now();
  while (!hurry() && performance.now() - quiet.moved < 350 && performance.now() - start < limit) await wait(60);
  if (hurry() || !('requestIdleCallback' in window)) await pause();
  else await new Promise(done => requestIdleCallback(done, { timeout: 400 }));
  quiet.worked = performance.now();
}

const DEG = Math.PI / 180;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const damp = (lambda, dt) => 1 - Math.exp(-lambda * dt);
const wrap180 = a => ((((a + 180) % 360) + 360) % 360) - 180;

// latitude/longitude → point on the sphere (matches THREE.SphereGeometry's texture mapping)
function llv(lat, lon, r = 1, out = new THREE.Vector3()) {
  const phi = (lon + 180) * DEG, th = (90 - lat) * DEG;
  return out.set(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
}
function slerpUnit(a, b, t) {
  const ang = a.angleTo(b);
  if (ang < 1e-6) return a.clone();
  const s = Math.sin(ang);
  return a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(b.clone().multiplyScalar(Math.sin(t * ang) / s));
}

// Scroll position inside a story (0..N, one unit per step) → keyframe index,
// holding still while each card is being read.
function keyParam(P, n, hold = 0.14) {
  const x = P - 0.5;
  if (x <= 0) return 0;
  if (x >= n - 1) return n - 1;
  const k = Math.floor(x), f = x - k;
  const h0 = k === 0 ? 0.04 : hold;
  return k + ease(clamp((f - h0) / (1 - h0 - hold), 0, 1));
}

// merge geometries that share the same attributes into one (one draw call)
function mergeGeos(list) {
  const names = Object.keys(list[0].attributes);
  let vCount = 0, iCount = 0;
  for (const g of list) { vCount += g.attributes.position.count; iCount += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const size = list[0].attributes[name].itemSize, arr = new Float32Array(vCount * size);
    let off = 0;
    for (const g of list) { arr.set(g.attributes[name].array, off); off += g.attributes[name].count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  let io = 0, vo = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[io++] = a[k] + vo; }
    else for (let k = 0; k < n; k++) idx[io++] = k + vo;
    vo += n;
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
function withAttr(g, name, value) {
  g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(value), 1));
  return g;
}

// HTML labels that follow points in 3D
class Labels {
  constructor(host) { this.host = host; this.items = []; }
  add(title, sub, cls) {
    const el = document.createElement('div');
    el.className = 'lb ' + (cls || '');
    el.innerHTML = '<i></i><span><b></b><em></em></span>';
    el.querySelector('b').textContent = title;
    const em = el.querySelector('em');
    if (sub) em.textContent = sub; else em.remove();
    this.host.appendChild(el);
    const it = { el, on: false, a: -1, x: -1e4, y: -1e4, left: false };
    this.items.push(it);
    return it;
  }
  show(it, a, x, y, left) {
    if (!(a > 0.02)) {
      if (it.on) { it.el.style.visibility = 'hidden'; it.on = false; it.a = -1; }
      return;
    }
    if (!it.on) { it.el.style.visibility = 'visible'; it.on = true; }
    const qa = Math.round(a * 40) / 40;
    if (qa !== it.a) { it.el.style.opacity = qa; it.a = qa; }
    if (Math.abs(x - it.x) > 0.3 || Math.abs(y - it.y) > 0.3) {
      it.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      it.x = x; it.y = y;
    }
    if (left !== undefined && left !== it.left) { it.el.classList.toggle('left', left); it.left = left; }
  }
  hideAll(list = this.items) { for (const it of list) this.show(it, 0); }
}
const _p = new THREE.Vector3();
function toScreen(v, camera, w, h) {
  _p.copy(v).project(camera);
  if (_p.z > 1 || _p.z < -1) return null;
  return [(_p.x * 0.5 + 0.5) * w, (0.5 - _p.y * 0.5) * h];
}

// Render a full-screen shader once into a texture (used for clouds and water ripples).
const BAKE_VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
function bake(renderer, w, h, fragmentShader, wrapT = THREE.ClampToEdgeWrapping) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    depthBuffer: false, stencilBuffer: false, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: BAKE_VS, fragmentShader, depthTest: false, depthWrite: false }));
  const sc = new THREE.Scene();
  sc.add(quad);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(sc, new THREE.Camera());
  renderer.setRenderTarget(prev);
  quad.geometry.dispose();
  quad.material.dispose();
  return rt;
}

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<6;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
`;

// twinkling stars (glow points)
const STAR_VS = /* glsl */`
attribute float aSize; attribute float aSeed; attribute vec3 aColor;
uniform float uTime, uPx, uAmt;
varying vec3 vColor; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPx;
  vColor = aColor;
  vA = (0.72 + 0.28 * sin(uTime * (0.5 + aSeed * 1.7) + aSeed * 40.0)) * uAmt;
}`;
const STAR_FS = /* glsl */`
varying vec3 vColor; varying float vA;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a = exp(-dot(q, q) * 4.2) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vColor * a, 1.0);
}`;
function glowPoints(points) { // points: [{ p:[x,y,z], c:[r,g,b], s:size, seed }]
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flatMap(q => q.p)), 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(points.flatMap(q => q.c)), 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(points.map(q => q.s)), 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(points.map((q, i) => q.seed ?? i * 0.37)), 1));
  const u = { uTime: { value: 0 }, uPx: { value: 1 }, uAmt: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: STAR_VS, fragmentShader: STAR_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return { points: pts, u };
}
function makeStars(count, radius, upperOnly = false) {
  let s = 12345;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const list = [];
  for (let i = 0; i < count; i++) {
    let u = rnd() * 2 - 1;
    if (upperOnly) u = 0.04 + rnd() * 0.96;
    let a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    if (!upperOnly && i % 5 < 2) {                              // two in five gather along a tilted band, like the Milky Way
      const h = (rnd() + rnd() + rnd() - 1.5) * 0.3, x = Math.cos(a), z = Math.sin(a), l = Math.hypot(1, h);
      const y = (h * 0.6 + z * 0.8) / l, z2 = (z * 0.6 - h * 0.8) / l;
      u = y; r = Math.sqrt(Math.max(0, 1 - y * y)); a = Math.atan2(z2, x / l);
    }
    const m = Math.pow(rnd(), 9);
    const warm = rnd();
    const c = warm < 0.2 ? [1.0, 0.85, 0.7] : warm < 0.55 ? [0.75, 0.85, 1.0] : [0.92, 0.95, 1.0];
    const b = 0.35 + 0.65 * Math.min(1, m * 3 + rnd() * 0.5);
    list.push({ p: [r * Math.cos(a) * radius, u * radius, r * Math.sin(a) * radius], c: c.map(v => v * b), s: (upperOnly ? 1.1 : 1.5) + m * 4.4 + rnd() * 0.6, seed: rnd() });
  }
  const st = glowPoints(list);
  st.points.renderOrder = -5;
  return st;
}

Object.assign(SLG, { wait, pause, quiet, calm, DEG, clamp, lerp, sstep, ease, easeOut, damp, wrap180, llv, slerpUnit, keyParam, mergeGeos, withAttr, Labels, toScreen, BAKE_VS, bake, NOISE, glowPoints, makeStars });
})();
