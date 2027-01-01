// ---------------------------------------------------------------------------
// SL Groups Marine Pvt. Ltd. 3D: the Earth (hero, global presence, routes, any port worldwide, India close-up).
// ---------------------------------------------------------------------------
(() => {
'use strict';
const SLG = window.SLG;
const { wait, pause, calm, DEG, clamp, lerp, sstep, ease, easeOut, damp, wrap180, llv, slerpUnit, keyParam, toScreen, makeStars } = SLG;
const { HQ, OFFICES, PORTS, PORT_LABELS, ROUTES, STRAITS, WORLD_PORTS, WORLD_LANES } = SLG;

// Earth pictures, stored with the site in js/earth-images/. They were made for this site from public-domain
// data: NASA Blue Marble (land) and Black Marble (city lights), AWS Terrain Tiles (mountains and seabed),
// Natural Earth (coastlines, lakes, clouds). They load in steps, so a picture is up quickly and then sharpens.
// Each one is stored as a small script: that way the globe also works when index.html is opened straight from a folder.
const PICTURES = document.currentScript.src.replace(/[^/]*$/, 'earth-images/');
SLG.pictures = {};
const FILES = {
  day: 'earth-2k', region: 'region-2k', clouds: 'clouds-2k', lights: 'lights-2k',      // the light version, shown first
  // the sharp version: each picture is stored in cols × rows pieces of w × h pixels
  sharp: {
    computer: { files: [1, 2, 3, 4, 5, 6, 7, 8].map(n => `earth-8k-${n}`), cols: 4, rows: 2, w: 2048, h: 2048 },
    phone: { files: ['earth-4k'], cols: 4, rows: 2, w: 1024, h: 1024 },
    region: { files: ['region-4k'], cols: 2, rows: 2, w: 2048, h: 1536 },              // close-ups: the Gulf, India, Malacca
    clouds: { files: ['clouds-4k'], cols: 4, rows: 2, w: 1024, h: 1024, grey: true },
    lights: { files: ['lights-4k'], cols: 4, rows: 2, w: 1024, h: 1024, grey: true }
  }
};
const REGION_BOX = [30, -15, 80, 60];                                       // west longitude, south latitude, width, height (degrees)

// One keyframe per step of the Earth story (index.html, #voyage).
// lon/lat = the point facing the camera; r = Earth radius as a share of the smaller
// screen side (mr on phones); ox = shift right (desktop); moy = shift up (phones).
const EARTH_KEYS = [
  { lon: 56, lat: 13, r: 0.43, mr: 0.56, ox: 0.215, moy: 0.2, sunAz: 47, sunEl: 20, roll: 0.2, clouds: 1, lanes: 0.8, beacons: 0, arcs: 0, ports: 0, straits: 0, focus: -1 },
  { lon: 68, lat: 20, r: 0.47, mr: 0.62, ox: 0.2, moy: 0.2, sunAz: 34, sunEl: 20, roll: 0.1, clouds: 0.75, lanes: 0, beacons: 1, arcs: 1, ports: 0, straits: 0, focus: 9 },
  { lon: 51.5, lat: 25.3, r: 0.74, mr: 0.88, ox: 0.2, moy: 0.2, sunAz: 26, sunEl: 22, roll: 0.05, clouds: 0.55, lanes: 0, beacons: 1, arcs: 1, ports: 0, straits: 0, focus: 1 },
  { lon: 103.8, lat: 1.3, r: 0.74, mr: 0.88, ox: 0.2, moy: 0.2, sunAz: 26, sunEl: 22, roll: 0.05, clouds: 0.35, lanes: 0, beacons: 1, arcs: 1, ports: 0, straits: 0, focus: 2 },
  { lon: 258, lat: 50, r: 0.72, mr: 0.86, ox: 0.2, moy: 0.2, sunAz: 26, sunEl: 22, roll: 0.05, clouds: 0.4, lanes: 0, beacons: 1, arcs: 1, ports: 0, straits: 0, focus: 3 },
  { lon: 422, lat: -3, r: 0.5, mr: 0.64, ox: 0.2, moy: 0.2, sunAz: 32, sunEl: 20, roll: 0.08, clouds: 0.55, lanes: 1, beacons: 0, arcs: 0, ports: 0, straits: 1, focus: -1 },
  { lon: 330, lat: 20, r: 0.45, mr: 0.6, ox: 0.2, moy: 0.2, sunAz: 40, sunEl: 24, roll: 0.06, clouds: 0.6, lanes: 0.75, beacons: 0, arcs: 0, ports: 0, straits: 0, focus: -1 },
  { lon: 440, lat: 17, r: 1.36, mr: 1.3, ox: 0.2, moy: 0.27, sunAz: 20, sunEl: 26, roll: 0, clouds: 0, lanes: 0, beacons: 0, arcs: 0, ports: 1, straits: 0, focus: -1 }
];

// ---- shaders ----
const EARTH_VS = /* glsl */`
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vL;
void main(){
  vUv = uv; vL = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const EARTH_FS = /* glsl */`
uniform sampler2D uDay, uSharp, uReg, uLights, uClouds; uniform float uSharpAmt;
uniform vec3 uSun, uSunL, uFocusDir;
uniform vec4 uRegBox;
uniform float uRegAmt, uCloudAmt, uCloudRot, uFocusAmt, uGlint;
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vL;
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(vL);
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);

  // surface, with the sharper close-up image blended in where it exists
  vec3 day = mix(texture2D(uDay, uv, -0.5).rgb, texture2D(uSharp, uv, -0.5).rgb, uSharpAmt);
  if (uRegAmt > 0.001) {
    vec2 q = (vec2(vUv.x * 360.0 - 180.0, vUv.y * 180.0 - 90.0) - uRegBox.xy) / uRegBox.zw;
    vec2 e = smoothstep(vec2(0.0), vec2(0.1), q) * smoothstep(vec2(0.0), vec2(0.1), 1.0 - q);
    day = mix(day, texture2D(uReg, vec2(q.x, 1.0 - q.y), -0.5).rgb, e.x * e.y * uRegAmt);
  }
  float lum = dot(day, vec3(0.2126, 0.7152, 0.0722));
  float water = smoothstep(0.012, 0.045, day.b - day.r * 1.08) * (1.0 - smoothstep(0.35, 0.6, lum));

  // daylight: an even, bright day side and a soft edge into the night
  float mu = dot(N, uSun), diff = max(mu, 0.0);
  float sunl = smoothstep(-0.09, 0.2, mu);
  vec3 col = day * (0.1 * sunl + 1.36 * pow(diff, 0.66)) * vec3(1.0, 0.985, 0.955);
  col += day * vec3(0.95, 0.4, 0.14) * exp(-pow((mu - 0.03) / 0.1, 2.0)) * 0.3;

  // sunlight on the sea
  float nh = max(dot(N, normalize(uSun + V)), 0.0);
  col += (vec3(0.2, 0.52, 0.86) * pow(nh, 20.0) * 0.055 + vec3(0.7, 0.88, 1.0) * pow(nh, 200.0) * 0.07) * water * sunl * uGlint;

  // clouds with their shadows on the ground. A lower amount leaves fewer clouds, not fainter ones.
  float cover = 0.0;
  if (uCloudAmt > 0.001) {
    vec3 E = normalize(vec3(L.z, 0.0, -L.x) + vec3(1e-5, 0.0, 0.0)), Nn = cross(L, E);
    float cosLat = max(length(L.xz), 0.12), lo = mix(0.62, 0.05, uCloudAmt);
    vec2 cuv = vec2(uv.x + uCloudRot, uv.y);
    vec2 off = vec2(dot(uSunL, E) / (6.2832 * cosLat), -dot(uSunL, Nn) / 3.1416) * 0.01;
    float c = texture2D(uClouds, cuv, -0.6).r, s = texture2D(uClouds, cuv + off).r;
    cover = smoothstep(lo, lo + 0.62, c) * smoothstep(0.0, 0.2, uCloudAmt);
    col *= 1.0 - smoothstep(lo, lo + 0.6, s) * 0.5 * smoothstep(0.0, 0.2, uCloudAmt) * sunl;
    vec3 cloud = mix(vec3(0.02, 0.03, 0.06), vec3(1.0, 1.0, 0.99) * clamp(0.8 + 0.2 * c + (c - s) * 1.3, 0.55, 1.25), sunl) * (0.12 + 1.0 * pow(diff, 0.5));
    col = mix(col, cloud, cover * 0.96);
  }

  // night side: moonlit ground and city lights
  float night = 1.0 - smoothstep(-0.16, 0.06, mu);
  float city = texture2D(uLights, uv).r;
  col += day * vec3(0.05, 0.08, 0.15) * night;
  col += vec3(1.0, 0.74, 0.42) * city * (0.35 + 1.5 * city) * night * (1.0 - cover * 0.75);

  // the place being talked about is lifted out of its surroundings
  float spot = smoothstep(0.955, 0.998, dot(L, uFocusDir));
  col *= 1.0 + uFocusAmt * (spot * 0.34 - 0.16);

  // air: a blue veil towards the edge of the globe only, so the middle stays clear
  float nv = max(dot(N, V), 0.0);
  vec3 sky = mix(vec3(0.008, 0.024, 0.075), vec3(0.2, 0.47, 0.98), smoothstep(-0.22, 0.5, mu));
  col = mix(col, sky, pow(1.0 - nv, 3.6) * 0.62);
  col += sky * pow(1.0 - nv, 9.0) * 0.6;

  col = col * (1.0 + col * 0.06) / (1.0 + col * 0.2);       // soft shoulder, so deserts and clouds keep their detail
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const ATMO_VS = /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const ATMO_FS = /* glsl */`
uniform vec3 uSun; uniform float uAmt;
varying vec3 vW;
void main(){
  vec3 ro = cameraPosition, rd = normalize(vW - ro);
  vec3 p = ro + rd * max(-dot(ro, rd), 0.0);
  float d = length(p), h = max(d - 1.0, 0.0);
  float g = exp(-h * 62.0) * 0.95 + exp(-h * 13.0) * 0.2;
  float sd = dot(p / max(d, 1e-4), uSun);
  vec3 col = mix(vec3(0.016, 0.04, 0.12), vec3(0.3, 0.6, 1.0), smoothstep(-0.36, 0.5, sd));
  col += vec3(1.0, 0.42, 0.16) * exp(-sd * sd * 16.0) * 0.16;
  gl_FragColor = vec4(col * g * uAmt, 1.0);
}`;

// Lines on the globe. Each path is a ribbon that keeps the same width in screen pixels at every zoom level:
// a solid core, a thin dark edge that separates it from the map, a glow, and light travelling along it.
const LINE_VS = /* glsl */`
attribute vec3 aPrev, aNext; attribute vec4 aUse; attribute float aCount;   // aUse: side, position 0..1, length, phase
uniform vec2 uRes; uniform float uPx, uHalf;
varying float vS, vT, vLen, vPh, vN, vFace;
void main(){
  mat4 M = projectionMatrix * modelViewMatrix;
  vec4 c = M * vec4(position, 1.0), a = M * vec4(aPrev, 1.0), b = M * vec4(aNext, 1.0);
  vec2 d = (b.xy / b.w - a.xy / a.w) * uRes;
  d /= max(length(d), 1e-5);
  c.xy += vec2(-d.y, d.x) * aUse.x * uHalf * uPx * 2.0 / uRes * c.w;
  vS = aUse.x; vT = aUse.y; vLen = aUse.z; vPh = aUse.w; vN = aCount;
  vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
  vFace = dot(normalize(w), normalize(cameraPosition - w));
  gl_Position = c;
}`;
const LINE_FS = /* glsl */`
uniform vec3 uCol, uLight; uniform float uReveal, uAlpha, uTime, uSpeed, uCore, uHalf, uPx, uTail, uHead;
varying float vS, vT, vLen, vPh, vN, vFace;
void main(){
  float d = abs(vS) * uHalf, aa = 0.7 / uPx;
  float core = 1.0 - smoothstep(uCore - aa, uCore + aa, d);
  float edge = 1.0 - smoothstep(uCore + 0.3, uCore + 2.2, d);
  float glow = exp(-d * d / (uHalf * uHalf * 0.17));
  // lights running along the line: a round bright head with a tail behind it, sized in screen pixels
  float px = max(fwidth(vT * vLen), 1e-6) * uPx, gap = vLen / vN;
  float behind = fract((fract(uTime * uSpeed / vLen + vPh) - vT) * vN) * gap, near = min(behind, gap - behind);
  float tail = exp(-behind / (uTail * px)), spot = exp(-near * near / (22.0 * px * px)) * uHead;
  // the tip while the line is being drawn: a round light just behind the end, so the line never ends in a hard cut
  float toTip = (uReveal - vT) * vLen / px, drawing = 1.0 - smoothstep(0.985, 1.0, uReveal);
  float rev = smoothstep(0.0, 9.0, toTip);
  tail = max(tail, exp(-max(toTip - 9.0, 0.0) / uTail) * drawing);
  spot = max(spot, exp(-(toTip - 9.0) * (toTip - 9.0) / 24.0) * drawing);
  float a = uAlpha * rev * smoothstep(0.02, 0.2, vFace);
  if (a < 0.004) discard;
  vec3 hot = mix(uCol, uLight, clamp(tail * 0.85 + spot, 0.0, 1.0));
  vec3 col = hot * core + hot * glow * (0.2 + 0.4 * tail + 1.1 * spot) * (1.0 - core);
  gl_FragColor = vec4(col * a, max(core, edge * 0.42) * a);
}`;
// Small ships on the sea lanes: a hull seen from above, always the same size on screen.
const SHIP_VS = /* glsl */`
attribute vec3 iPos, iFwd; attribute float iA;
uniform vec2 uRes; uniform float uPx, uAlpha, uSize;
varying vec2 vP; varying float vA;
void main(){
  mat4 M = projectionMatrix * modelViewMatrix;
  vec4 c = M * vec4(iPos, 1.0), f = M * vec4(iPos + iFwd * 0.02, 1.0);
  vec2 d = (f.xy / f.w - c.xy / c.w) * uRes;
  float sl = length(d);
  d /= max(sl, 1e-5);
  vP = position.xy * vec2(13.0, 8.0);
  vec2 o = (d * vP.x + vec2(-d.y, d.x) * vP.y) * uSize * uPx * 2.0 / uRes;
  vec3 w = (modelMatrix * vec4(iPos, 1.0)).xyz;
  vA = iA * uAlpha * smoothstep(0.12, 0.34, dot(normalize(w), normalize(cameraPosition - w)));
  c.xy += o * c.w;
  gl_Position = c;
}`;
const SHIP_FS = /* glsl */`
uniform float uPx, uSize;
varying vec2 vP; varying float vA;
float hull(vec2 p){ float w = 2.7 * (1.0 - pow(clamp((p.x - 1.5) / 7.5, 0.0, 1.0), 1.9)) * (1.0 - 0.2 * pow(clamp((-p.x - 6.5) / 2.5, 0.0, 1.0), 2.0)); return max(abs(p.y) - w, -p.x - 9.0); }
void main(){
  float d = hull(vP), aa = 0.8 / (uPx * uSize);
  float body = 1.0 - smoothstep(-aa, aa, d), line = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d), glow = exp(-max(d, 0.0) * 0.62) * 0.4;
  float house = (1.0 - smoothstep(1.55 - aa, 1.55 + aa, abs(vP.y))) * (1.0 - smoothstep(1.5 - aa, 1.5 + aa, abs(vP.x + 6.0)));
  vec3 col = mix(vec3(1.0), vec3(1.0, 0.44, 0.18), house) * body;
  col += vec3(0.62, 0.86, 1.0) * glow * (1.0 - line);
  if (vA < 0.004) discard;
  gl_FragColor = vec4(col * vA, max(line * 0.92, glow * 0.25) * vA);
}`;
const BEAM_VS = /* glsl */`varying float vY; varying vec3 vN; varying vec3 vW; void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const BEAM_FS = /* glsl */`
uniform vec3 uColor; uniform float uAmt, uTime;
varying float vY; varying vec3 vN; varying vec3 vW;
void main(){
  float core = pow(abs(dot(normalize(vN), normalize(cameraPosition - vW))), 2.0);
  gl_FragColor = vec4(uColor * core * pow(1.0 - vY, 1.8) * (0.9 + 0.1 * sin(uTime * 3.0 + vY * 12.0)) * uAmt * 1.3, 0.0);
}`;
// location marker lying on the ground: a solid dot, rings that spread from it, and a turning reticle when it is in focus
const RING_VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_FS = /* glsl */`
uniform vec3 uColor; uniform float uAmt, uTime, uPhase, uFocus;
varying vec2 vUv;
void main(){
  vec2 q = vUv * 2.0 - 1.0; float r = length(q), aa = fwidth(r) * 1.1, a = 0.0;
  for (int k = 0; k < 2; k++) {
    float ph = fract(uTime * 0.32 + uPhase + float(k) * 0.5);
    float rr = 0.09 + ph * 0.62;
    a += (1.0 - smoothstep(aa * 0.7, aa * 1.7, abs(r - rr))) * (1.0 - ph) * (1.0 - ph);
  }
  float dot0 = 1.0 - smoothstep(0.075 - aa, 0.075 + aa, r), rim = 1.0 - smoothstep(0.115 - aa, 0.115 + aa, r);
  float an = atan(q.y, q.x) + uTime * 0.35;
  float seg = smoothstep(0.1, 0.16, abs(fract(an / 1.5708) - 0.5));
  a += (1.0 - smoothstep(aa * 0.8, aa * 1.8, abs(r - 0.86))) * seg * uFocus * 0.95;
  vec3 col = uColor * a * (1.0 - rim) + vec3(1.0) * dot0 + uColor * 0.55 * (rim - dot0) + uColor * exp(-r * r * 16.0) * 0.22;
  gl_FragColor = vec4(col * uAmt, clamp(rim * 0.9 + a * 0.35, 0.0, 1.0) * uAmt);
}`;
const PT_VS = /* glsl */`
attribute float aSize; attribute vec3 aColor; attribute float aSeed;
uniform float uPx, uAlpha;
varying vec3 vColor; varying float vA; varying float vSeed; varying float vR;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * w;
  vR = aSize * uPx; gl_PointSize = vR;
  vColor = aColor; vSeed = aSeed;
  vA = uAlpha * smoothstep(0.04, 0.3, dot(normalize(w.xyz), normalize(cameraPosition - w.xyz)));
}`;
const PT_FS = /* glsl */`
uniform float uTime;
varying vec3 vColor; varying float vA; varying float vSeed; varying float vR;
void main(){
  float r = length(gl_PointCoord * 2.0 - 1.0), aa = 2.4 / vR;
  float ph = fract(uTime * 0.45 + vSeed * 0.37);
  float dot0 = 1.0 - smoothstep(0.2 - aa, 0.2 + aa, r), rim = 1.0 - smoothstep(0.32 - aa, 0.32 + aa, r);
  float ring = (1.0 - smoothstep(aa * 0.6, aa * 1.5, abs(r - 0.3 - ph * 0.6))) * (1.0 - ph);
  if (vA < 0.004) discard;
  gl_FragColor = vec4((vec3(1.0) * dot0 + vColor * (rim - dot0) + vColor * ring * 0.9 * (1.0 - rim)) * vA, max(rim, ring * 0.3) * vA);
}`;

// lines, markers and ships are drawn over the map, with light added where wanted
const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

async function buildEarth(ctx) {
  const { renderer, labels, mobile0, lowPower } = ctx;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 400);
  camera.position.set(0, 0, 4);

  const world = new THREE.Group();
  world.rotation.order = 'ZXY';
  scene.add(world);

  const stars = makeStars(lowPower ? 1600 : mobile0 ? 2600 : 4600, 140);
  const sky = new THREE.Group();
  sky.rotation.order = 'ZXY';
  sky.add(stars.points);
  scene.add(sky);

  const flat = (r, g, b, srgb) => {
    const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const navy = flat(10, 44, 88, true), black = flat(0, 0, 0, false);

  const U = {
    uDay: { value: navy }, uSharp: { value: navy }, uSharpAmt: { value: 0 }, uReg: { value: navy }, uLights: { value: black }, uClouds: { value: black },
    uRegAmt: { value: 0 }, uRegBox: { value: new THREE.Vector4(...REGION_BOX) },
    uSun: { value: new THREE.Vector3(0.6, 0.3, 0.7).normalize() }, uSunL: { value: new THREE.Vector3(0, 0, 1) },
    uCloudAmt: { value: 0 }, uCloudRot: { value: 0 },
    uFocusDir: { value: new THREE.Vector3(0, 0, 1) }, uFocusAmt: { value: 0 }, uGlint: { value: 1 }
  };
  const seg = lowPower ? 128 : mobile0 ? 160 : 256;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: EARTH_VS, fragmentShader: EARTH_FS }));
  world.add(earth);

  const atmoU = { uSun: U.uSun, uAmt: { value: 1 } };
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.25, 96, 48), new THREE.ShaderMaterial({ uniforms: atmoU, vertexShader: ATMO_VS, fragmentShader: ATMO_FS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  atmo.renderOrder = 2;
  scene.add(atmo);

  await pause();

  // ---- lines: shipping lanes, office links, port links ----
  const uRes = { value: new THREE.Vector2(1, 1) }, uPx = { value: 1 }, uTime = { value: 0 };
  const lineSet = (paths, o) => {
    const P = [], A = [], B = [], use = [], cnt = [], idx = [];
    const info = paths.map((pts, k) => {
      const n = pts.length, acc = [0], base = P.length / 3;
      for (let i = 1; i < n; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
      const len = acc[n - 1], count = Math.max(1, Math.round(len * o.per)), phase = (k * 0.618) % 1;
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        for (const s of [-1, 1]) { P.push(p.x, p.y, p.z); A.push(a.x, a.y, a.z); B.push(b.x, b.y, b.z); use.push(s, acc[i] / len, len, phase); cnt.push(count); }
        if (i < n - 1) { const v = base + i * 2; idx.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
      });
      return { pts, acc, len, count, phase };
    });
    const g = new THREE.BufferGeometry(), at = (name, arr, size) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr), size));
    at('position', P, 3); at('aPrev', A, 3); at('aNext', B, 3); at('aUse', use, 4); at('aCount', cnt, 1);
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      uniforms: { uRes, uPx, uTime, uCol: { value: new THREE.Vector3(...o.col) }, uLight: { value: new THREE.Vector3(...o.light) }, uReveal: { value: 0 }, uAlpha: { value: 0 }, uSpeed: { value: o.speed }, uCore: { value: o.core }, uHalf: { value: o.half }, uTail: { value: o.tail }, uHead: { value: o.head } },
      vertexShader: LINE_VS, fragmentShader: LINE_FS, side: THREE.DoubleSide, ...OVER
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    world.add(mesh);
    return { mesh, u: m.uniforms, info };
  };
  // a sea lane as one smooth curve through its waypoints
  const seaPath = (wps, alt) => {
    const c = new THREE.CatmullRomCurve3(wps.map(w => llv(w[0], w[1])), false, 'centripetal');
    const n = Math.max(24, Math.round(c.getLength() * 110));
    return c.getSpacedPoints(n).map(p => p.normalize().multiplyScalar(1 + alt));
  };
  const arcPoints = (la1, lo1, la2, lo2, alt0, bumpK, n = 96) => {
    const a = llv(la1, lo1), b = llv(la2, lo2), bump = a.angleTo(b) * bumpK, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(slerpUnit(a, b, t).multiplyScalar(1 + alt0 + bump * Math.sin(Math.PI * t))); }
    return pts;
  };
  const LANE = { col: [0.62, 0.86, 1.0], light: [1, 1, 1], speed: 0.034, core: 0.85, half: 7, tail: 26, head: 0, per: 1.5 };
  const lanes = lineSet(ROUTES.map(r => seaPath(r, 0.0035)), LANE);
  const globals = lineSet(WORLD_LANES.map(r => seaPath(r, 0.0035)), LANE);
  const office = lineSet(OFFICES.slice(1).map(o => arcPoints(HQ.lat, HQ.lon, o.lat, o.lon, 0.003, 0.12)), { col: [0.36, 0.95, 0.82], light: [1, 1, 1], speed: 0.4, core: 1.25, half: 11, tail: 60, head: 1, per: 0.01 });
  const portl = lineSet(PORT_LABELS.map(p => arcPoints(HQ.lat, HQ.lon, p.lat, p.lon, 0.0015, 0.22, 56)), { col: [1.0, 0.62, 0.34], light: [1, 1, 1], speed: 0.1, core: 1.1, half: 10, tail: 34, head: 1, per: 0.01 });

  await pause();

  // ---- ships on the lanes ----
  const fleet = set => {
    const list = set.info.flatMap(r => Array.from({ length: r.count }, (_, j) => ({ r, j }))), n = list.length;
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
    g.index = q.index; g.setAttribute('position', q.attributes.position);
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), fwd = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), al = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    for (const a of [pos, fwd, al]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', pos); g.setAttribute('iFwd', fwd); g.setAttribute('iA', al);
    g.instanceCount = n;
    const u = { uRes, uPx, uAlpha: { value: 0 }, uSize: { value: 1 } };
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SHIP_VS, fragmentShader: SHIP_FS, side: THREE.DoubleSide, ...OVER }));
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    world.add(mesh);
    const step = time => {
      list.forEach(({ r, j }, k) => {
        let s = (time * LANE.speed / r.len + r.phase + j / r.count) % 1;
        const reveal = set.u.uReveal.value, d = s * r.len, a = r.acc;
        let lo = 0, hi = a.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= d) lo = m; else hi = m; }
        const f = (d - a[lo]) / Math.max(1e-6, a[hi] - a[lo]), p = r.pts[lo], q2 = r.pts[hi];
        pos.setXYZ(k, lerp(p.x, q2.x, f), lerp(p.y, q2.y, f), lerp(p.z, q2.z, f));
        const l = Math.max(1e-6, a[hi] - a[lo]);
        fwd.setXYZ(k, (q2.x - p.x) / l, (q2.y - p.y) / l, (q2.z - p.z) / l);
        al.setX(k, sstep(0, 0.03, s) * (1 - sstep(0.97, 1, s)) * (s < reveal ? 1 : 0));
      });
      pos.needsUpdate = fwd.needsUpdate = al.needsUpdate = true;
    };
    return { u, step };
  };
  const laneShips = fleet(lanes), globalShips = fleet(globals);

  await pause();

  // ---- offices ----
  const beaconGeo = new THREE.CylinderGeometry(0.0009, 0.0042, 0.15, 14, 1, true).translate(0, 0.075, 0);
  const ringGeo = new THREE.PlaneGeometry(1, 1);
  const up = new THREE.Vector3(0, 1, 0), zAxis = new THREE.Vector3(0, 0, 1);
  const beacons = OFFICES.map((o, i) => {
    const n = llv(o.lat, o.lon, 1);
    const color = { value: new THREE.Color().setRGB(0.36, 1.0, 0.86, THREE.LinearSRGBColorSpace) };
    const bu = { uColor: color, uAmt: { value: 0 }, uTime };
    const beam = new THREE.Mesh(beaconGeo, new THREE.ShaderMaterial({ uniforms: bu, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, ...OVER }));
    beam.position.copy(n);
    beam.quaternion.setFromUnitVectors(up, n);
    beam.renderOrder = 4;
    const ru = { uColor: color, uAmt: { value: 0 }, uTime, uPhase: { value: i * 0.27 }, uFocus: { value: 0 } };
    const ring = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({ uniforms: ru, vertexShader: RING_VS, fragmentShader: RING_FS, ...OVER }));
    ring.position.copy(n).multiplyScalar(1.003);
    ring.quaternion.setFromUnitVectors(zAxis, n);
    ring.renderOrder = 5;
    world.add(beam, ring);
    return { o, n, bu, ru, ring, lb: labels.add(o.name, o.sub, 'office'), at: n.clone().multiplyScalar(1.003) };
  });

  // ---- port markers ----
  const dots = list => {
    const g = new THREE.BufferGeometry(), at = (name, arr, size) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr), size));
    at('position', list.flatMap(q => q.p.toArray()), 3); at('aColor', list.flatMap(q => q.c), 3); at('aSize', list.map(q => q.s), 1); at('aSeed', list.map((q, i) => i * 1.7), 1);
    const u = { uPx, uTime, uAlpha: { value: 0 } };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: PT_VS, fragmentShader: PT_FS, ...OVER }));
    pts.renderOrder = 7;
    pts.frustumCulled = false;
    world.add(pts);
    return u;
  };
  const ORANGE = [1.0, 0.42, 0.16];
  const portU = dots(PORTS.map(p => ({ p: llv(p.lat, p.lon, 1.0015), c: ORANGE, s: 24 })).concat([{ p: llv(HQ.lat, HQ.lon, 1.0015), c: [0.2, 0.78, 0.66], s: 40 }]));
  // major ports worldwide ("any port" chapter)
  const worldU = dots(WORLD_PORTS.map(p => ({ p: llv(p.lat, p.lon, 1.0015), c: ORANGE, s: p.hub ? 27 : 17 })));

  await pause();

  // ---- labels ----
  const portLabels = PORT_LABELS.map(p => ({ p: llv(p.lat, p.lon, 1.002), side: p.side, lb: labels.add(p.t, p.s, 'port') }));
  const hqLabel = { p: llv(HQ.lat, HQ.lon, 1.002), lb: labels.add(HQ.name, HQ.sub, 'hq') };
  const straitLabels = STRAITS.map(s => ({ p: llv(s.lat, s.lon, 1.004), lb: labels.add(s.t, s.s, 'strait') }));
  const hubLabels = WORLD_PORTS.filter(p => p.hub).map(p => ({ p: llv(p.lat, p.lon, 1.002), lb: labels.add(p.n.split(' / ')[0], p.c, 'port hubport') }));
  const allLabels = [...beacons.map(b => b.lb), ...portLabels.map(l => l.lb), hqLabel.lb, ...straitLabels.map(l => l.lb), ...hubLabels.map(l => l.lb)];

  // ---- images ----
  const maxAniso = lowPower ? 1 : Math.min(16, renderer.capabilities.getMaxAnisotropy());
  // a picture file holds one picture, or the pieces of a large one
  const loadPieces = name => new Promise((done, fail) => {
    const file = document.createElement('script');
    file.src = PICTURES + name + '.js';
    file.onerror = () => fail(new Error('could not load ' + name));
    file.onload = () => {
      done([].concat(SLG.pictures[name]));
      delete SLG.pictures[name];
      file.remove();
    };
    document.head.appendChild(file);
  });
  const loadImage = async name => decode((await loadPieces(name))[0]);
  // unpacked by a background worker, so the page itself never has to wait for a picture
  const jobs = new Map();
  let worker = null, job = 0;
  try {
    worker = new Worker(URL.createObjectURL(new Blob([`onmessage = async e => {
      const [id, text] = e.data;
      try {
        let bytes;
        if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(text);
        else { const raw = atob(text); bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); }
        const img = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
        postMessage([id, img], [img]);
      } catch (err) { postMessage([id, null]); }
    };`], { type: 'text/javascript' })));
    worker.onmessage = e => { const [id, img] = e.data; jobs.get(id)(img); jobs.delete(id); };
    worker.onerror = () => { worker = null; jobs.forEach(done => done(null)); jobs.clear(); };
  } catch (e) { worker = null; }
  async function decode(url) {
    if (worker) {
      const img = await new Promise(done => { jobs.set(++job, done); worker.postMessage([job, url.slice(url.indexOf(',') + 1)]); });
      if (img) return img;
    }
    const img = new Image();                                                // no worker, or an older browser
    img.src = url;
    await img.decode();
    return img;
  }
  const makeTex = (img, { srgb = true, single = false, mips = true } = {}) => {
    const t = new THREE.Texture(img);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (single) t.format = THREE.RedFormat;                                 // clouds and lights need one channel only
    t.flipY = false;                                                        // row 0 = north; the shader accounts for it
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = maxAniso;
    t.generateMipmaps = mips;
    if (!mips) t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  // puts a picture on the globe; the copy in ordinary memory is no longer needed after that
  const swap = (slot, t) => {
    renderer.initTexture(t);
    if (t.image && t.image.close) t.image.close();
    const old = slot.value;
    slot.value = t;
    if (old !== navy && old !== black) old.dispose();
  };
  const single = { srgb: false, single: true };
  const setRegion = img => { const t = makeTex(img); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; swap(U.uReg, t); regOn = true; };
  const setClouds = img => { swap(U.uClouds, makeTex(img, single)); cloudsOn = true; };
  const setLights = img => swap(U.uLights, makeTex(img, single));

  let first = null, opened = false, regOn = false, cloudsOn = false, sharpOn = false;
  // Before anything is shown: a complete, light version of the globe. On a slow connection the clouds and
  // the finer region follow a moment later and fade in.
  async function load() {
    const get = (name, use) => loadImage(name).then(async img => { await pause(); use(img); }).catch(() => {});
    const rest = Promise.all([get(FILES.region, setRegion), get(FILES.clouds, setClouds), get(FILES.lights, setLights)]);
    try { const t = makeTex(await loadImage(FILES.day)); swap(U.uDay, t); first = t; }
    catch (e) { console.warn('Earth pictures could not be loaded; showing a plain globe.', e); }
    await Promise.race([rest, wait(120)]);                                  // the Earth shows at once; what is still on its way fades in
    if (regOn) U.uRegAmt.value = 1;
    if (cloudsOn) cloudFade = 1;
  }

  // One large picture, filled on the graphics chip piece by piece while nobody is scrolling, so no step takes long.
  async function assemble({ files, cols, rows, w, h, grey }) {
    const gl = renderer.getContext(), T = gl.TEXTURE_2D, chip = gl.createTexture();
    const use = () => { renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(T, chip); };
    const pieces = (await Promise.all(files.map(loadPieces))).flat();
    await calm();
    use();
    gl.texStorage2D(T, Math.floor(Math.log2(cols * w)) + 1, grey ? gl.R8 : gl.SRGB8_ALPHA8, cols * w, rows * h);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, files[0].startsWith('region') ? gl.CLAMP_TO_EDGE : gl.REPEAT);
    gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso && maxAniso > 1) gl.texParameterf(T, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    for (let k = 0; k < pieces.length; k++) {
      const img = await decode(pieces[k]);
      pieces[k] = null;
      await calm();
      use();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texSubImage2D(T, 0, (k % cols) * w, Math.floor(k / cols) * h, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (img.close) img.close();
    }
    await calm();
    use();
    gl.generateMipmap(T);
    const t = new THREE.Texture();                                          // hand it to three.js as a finished texture
    Object.assign(renderer.properties.get(t), { __webglTexture: chip, __webglInit: true });
    return t;
  }
  const replace = (slot, t) => { const old = slot.value; slot.value = t; if (old !== navy && old !== black) old.dispose(); };

  // After the opening: the sharp pictures, one after the other.
  // small = phone-sized screen; lite = no graphics chip or data saver
  async function sharpen({ small, lite }) {
    if (!first || lite && !lowPower) return;
    const S = FILES.sharp, big = !small && !lowPower && renderer.capabilities.maxTextureSize >= 8192 && !(navigator.deviceMemory < 4);
    const later = async (what, done) => { try { done(await assemble(what)); } catch (e) { /* keep the light one */ } };
    if (!small && !lite) await later(S.region, t => { replace(U.uReg, t); regOn = true; });
    await later(big ? S.computer : S.phone, t => { U.uSharp.value = t; sharpOn = true; });
    if (!small && !lite) {
      await later(S.clouds, t => { replace(U.uClouds, t); cloudsOn = true; });
      await later(S.lights, t => replace(U.uLights, t));
    }
    if (worker) worker.terminate();
  }

  // ---- per frame ----
  let sE = 0, spin = 0, intro = 0, revealT = 0, cloudFade = 0, placed = false;
  const sun = new THREE.Vector3(), wp = new THREE.Vector3(), toCam = new THREE.Vector3(), nrm = new THREE.Vector3(), qInv = new THREE.Quaternion(), buf = new THREE.Vector2();

  function update(dt, time, P, mouse, W, H, mobile, reduce) {
    if (opened) { intro = Math.min(1, intro + dt / (reduce ? 0.01 : 3.4)); revealT += dt; }
    const n = EARTH_KEYS.length, target = keyParam(P, n);
    if (!placed) { placed = true; sE = target; }                            // a page opened further down starts at the right chapter
    const gap = target - sE;
    sE += gap * damp(Math.abs(gap) > 1.2 ? 6.5 : 3.8, dt);
    if (Math.abs(target - sE) < 1e-4) sE = target;
    const i = Math.min(Math.floor(sE), n - 2), t = clamp(sE - i, 0, 1);
    const A = EARTH_KEYS[i], B = EARTH_KEYS[i + 1], L = k => lerp(A[k], B[k], t);
    if (!reduce && sE < 0.04) spin += dt * 1.5;
    let lonA = A.lon;
    if (i === 0) lonA = B.lon + wrap180(A.lon + spin - B.lon);
    // the opening: the globe turns and comes a little closer, starting and ending gently
    const away = 1 - intro * intro * intro * (intro * (intro * 6 - 15) + 10);
    const lon = lerp(lonA, B.lon, t) - away * 24, lat = L('lat');
    const hop = Math.sin(Math.PI * t) * clamp((Math.abs(B.lon - lonA) - 25) / 110, 0, 1);

    // camera distance from the wanted on-screen size of the Earth
    const fov = camera.fov * DEG, minDim = Math.min(W, H);
    const rs = mobile ? L('mr') : L('r');
    const tanA = 2 * rs * (minDim / H) * Math.tan(fov / 2);
    let dist = 1 / Math.sin(Math.atan(tanA));
    dist *= (1 + hop * 0.6) * (1 + away * 0.3);
    camera.position.set(mouse.x * 0.05 * dist, -mouse.y * 0.035 * dist, dist);
    camera.lookAt(0, 0, 0);
    const ox = mobile ? 0 : L('ox'), oy = mobile ? L('moy') : -0.012;
    camera.setViewOffset(W, H, -ox * W, oy * H, W, H);
    camera.updateMatrixWorld();

    world.rotation.set(lat * DEG, -(lon + 90) * DEG, L('roll'));
    world.updateMatrixWorld();
    sky.rotation.set(lat * DEG * 0.35, -(lon + 90) * DEG * 0.35, L('roll'));
    const az = L('sunAz') * DEG, el = L('sunEl') * DEG;
    sun.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    U.uSun.value.copy(sun);
    U.uSunL.value.copy(sun).applyQuaternion(qInv.copy(world.quaternion).invert());
    U.uCloudRot.value = 0.575 + (reduce ? 0 : Math.sin(time * 0.02) * 0.012); // turned so that India and the Gulf stay clear; the clouds drift slowly
    if (cloudsOn) cloudFade = Math.min(1, cloudFade + dt / 1.6);
    U.uCloudAmt.value = L('clouds') * cloudFade;
    if (regOn) U.uRegAmt.value = Math.min(1, U.uRegAmt.value + dt / 0.9);
    if (sharpOn) U.uSharpAmt.value = Math.min(1, U.uSharpAmt.value + dt / 1.2);        // the sharp globe fades in over the light one

    const pr = renderer.getPixelRatio();
    renderer.getDrawingBufferSize(buf);
    uRes.value.copy(buf);
    uPx.value = pr;
    uTime.value = time;
    stars.u.uTime.value = time;
    stars.u.uPx.value = pr;
    stars.u.uAmt.value = 0.3 + 0.7 * easeOut(intro);

    // lanes: drawn in at load, redrawn when the routes chapter starts
    let laneRev = reduce ? 1 : ease(clamp((revealT - 0.9) / 3.4, 0, 1));
    if (sE > 4 && sE < 5) laneRev = sstep(4.2, 4.98, sE);
    const laneA = i === 4 ? sstep(4.15, 4.4, sE) : L('lanes');
    lanes.u.uAlpha.value = laneA;
    lanes.u.uReveal.value = laneRev * 1.04;
    lanes.mesh.visible = laneA > 0.01;
    laneShips.u.uAlpha.value = laneA;
    laneShips.u.uSize.value = mobile ? 0.72 : 0.92;
    const now = reduce ? 4 : time;
    if (laneA > 0.01) laneShips.step(now);
    office.u.uAlpha.value = L('arcs');
    office.u.uReveal.value = sstep(0.12, 0.92, sE) * 1.04;
    office.mesh.visible = office.u.uAlpha.value > 0.01;
    const ports = L('ports');
    U.uGlint.value = 1 - 0.75 * ports;
    portl.u.uAlpha.value = ports;
    portl.u.uReveal.value = sstep(6.4, 6.98, sE) * 1.04;
    portl.mesh.visible = ports > 0.01;
    portU.uAlpha.value = sstep(0.35, 0.8, ports);
    // worldwide chapter: the major ports light up as the globe turns, then fade for the India close-up
    const wAmt = sstep(5.02, 5.45, sE) * (1 - sstep(6.35, 6.75, sE));
    const wLab = wAmt * (1 - clamp(Math.abs(sE - 6) / 0.35, 0, 1));
    globals.u.uAlpha.value = wAmt;
    globals.u.uReveal.value = sstep(5.2, 5.98, sE) * 1.04;
    globals.mesh.visible = wAmt > 0.01;
    globalShips.u.uAlpha.value = wAmt;
    globalShips.u.uSize.value = mobile ? 0.68 : 0.86;
    if (wAmt > 0.01) globalShips.step(now);
    worldU.uAlpha.value = wAmt;

    // offices: markers keep their size on screen; the one being talked about gets the reticle and a brighter surrounding
    const bAmt = L('beacons') * easeOut(intro);
    const fA = A.focus, fB = B.focus;
    const camPos = camera.position;
    const pxWorld = 2 * Math.tan(fov / 2) * (dist - 0.9) / H;                // size of one CSS pixel at the surface
    const safeLeft = mobile ? 0 : W * 0.44, safeBottom = mobile ? H * 0.6 : H;
    let focusAmt = 0;
    for (let k = 0; k < beacons.length; k++) {
      const b = beacons[k];
      const fa = fA === 9 || fA === k ? 1 : 0.62, fb = fB === 9 || fB === k ? 1 : 0.62;
      const amt = bAmt * lerp(fa, fb, t);
      const lf = lerp(fA === k ? 1 : 0, fB === k ? 1 : 0, t);
      b.bu.uAmt.value = amt * 0.8; b.ru.uAmt.value = amt; b.ru.uFocus.value = lf;
      b.ring.scale.setScalar(pxWorld * (mobile ? 92 : 124) * (1 + lf * 0.35));
      if (lf > focusAmt) { focusAmt = lf; U.uFocusDir.value.copy(b.n); }
      wp.copy(b.at).applyMatrix4(world.matrixWorld);
      const facing = toCam.copy(camPos).sub(wp).normalize().dot(nrm.copy(wp).normalize());
      const s = amt > 0.02 && facing > 0.06 ? toScreen(wp, camera, W, H) : null;
      if (!s) { labels.show(b.lb, 0); continue; }
      const a = sstep(0.4, 0.6, amt) * sstep(0.08, 0.2, facing)
        * sstep(safeLeft - 10, safeLeft + 60, s[0]) * (1 - sstep(safeBottom - 80, safeBottom, s[1])) * sstep(84, 116, s[1]) * (1 - sstep(W - 24, W, s[0]));
      labels.show(b.lb, a, s[0], s[1], b.o.side === 'l' && s[0] > safeLeft + 190 || s[0] > W - 230);
    }
    U.uFocusAmt.value = focusAmt;
    // ports (on phones the card lists them, so the globe keeps only the dots)
    for (const pl of portLabels) {
      wp.copy(pl.p).applyMatrix4(world.matrixWorld);
      const facing = toCam.copy(camPos).sub(wp).normalize().dot(nrm.copy(wp).normalize());
      const s = !mobile && ports > 0.3 && facing > 0.15 ? toScreen(wp, camera, W, H) : null;
      if (!s) { labels.show(pl.lb, 0); continue; }
      labels.show(pl.lb, sstep(0.6, 0.95, ports) * sstep(0.12, 0.2, facing) * (1 - sstep(safeBottom - 60, safeBottom, s[1])) * sstep(safeLeft - 40, safeLeft + 20, s[0]), s[0], s[1], pl.side === 'l' || s[0] > W - 200);
    }
    {
      wp.copy(hqLabel.p).applyMatrix4(world.matrixWorld);
      const s = ports > 0.3 ? toScreen(wp, camera, W, H) : null;
      labels.show(hqLabel.lb, s ? sstep(0.6, 0.95, ports) * (1 - sstep(safeBottom - 60, safeBottom, s[1])) : 0, s ? s[0] : 0, s ? s[1] : 0);
    }
    const st = L('straits');
    for (const sl of straitLabels) {
      wp.copy(sl.p).applyMatrix4(world.matrixWorld);
      const facing = toCam.copy(camPos).sub(wp).normalize().dot(nrm.copy(wp).normalize());
      const s = st > 0.2 && facing > 0.12 ? toScreen(wp, camera, W, H) : null;
      if (!s) { labels.show(sl.lb, 0); continue; }
      labels.show(sl.lb, sstep(0.4, 0.9, st) * sstep(0.14, 0.24, facing) * sstep(safeLeft - 10, safeLeft + 60, s[0]) * (1 - sstep(safeBottom - 60, safeBottom, s[1])) * (1 - sstep(W - 30, W, s[0])), s[0], s[1], s[0] > W - 200);
    }
    // hub ports in the worldwide chapter (on phones the card says it, so only the dots show)
    for (const hl of hubLabels) {
      wp.copy(hl.p).applyMatrix4(world.matrixWorld);
      const facing = toCam.copy(camPos).sub(wp).normalize().dot(nrm.copy(wp).normalize());
      const s = !mobile && wLab > 0.05 && facing > 0.16 ? toScreen(wp, camera, W, H) : null;
      if (!s) { labels.show(hl.lb, 0); continue; }
      labels.show(hl.lb, sstep(0.3, 0.8, wLab) * sstep(0.16, 0.28, facing) * sstep(safeLeft - 10, safeLeft + 60, s[0]) * sstep(84, 116, s[1]) * (1 - sstep(H - 40, H, s[1])) * (1 - sstep(W - 30, W, s[0])), s[0], s[1], s[0] > W - 210);
    }
  }

  return { scene, camera, update, load, sharpen, open() { opened = true; }, labels: allLabels };
}

Object.assign(SLG, { buildEarth });
})();
