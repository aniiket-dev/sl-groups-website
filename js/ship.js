// ---------------------------------------------------------------------------
// SL Groups Marine Pvt. Ltd. 3D: the vessel story. A product tanker on a clear afternoon: sailing in,
// at anchorage, alongside the quay, and sailing out. Chapters about work inside
// the ship light up the tanks through the hull ("x-ray").
// Units: 1 unit ≈ 15 m. Bow points to +x, waterline is y = 0, starboard is +z.
// ---------------------------------------------------------------------------
(() => {
'use strict';
const SLG = window.SLG;
const { pause, DEG, clamp, lerp, sstep, ease, damp, keyParam, mergeGeos, withAttr, toScreen, bake, glowPoints, NOISE } = SLG;
const { SHIP_HOTSPOTS } = SLG;

// ---- hull shape ----
const KEEL = -0.75;
const deckY = x => 0.45 + 0.24 * sstep(3.4, 6.2, x) + 0.05 * sstep(-4.6, -6.1, x);
const xFwd = v => 5.55 + 0.42 * Math.exp(-(((v - 0.2) / 0.12) ** 2)) + 0.65 * sstep(0.45, 1.0, v);
const xAft = v => -4.75 - 1.25 * sstep(0.12, 0.75, v);
const Bsec = v => (v >= 0.22 ? 1 : Math.pow(Math.max(0, 1 - Math.pow(1 - v / 0.22, 3)), 1 / 3));
function Wf(u, v) {
  if (u > 0.66) {
    const q = (u - 0.66) / 0.34, p = lerp(1.75, 2.7, sstep(0.3, 0.95, v)), e = lerp(1, 0.55, Math.exp(-(((v - 0.2) / 0.1) ** 2)));
    return Math.pow(Math.max(0, 1 - Math.pow(q, p)), e);
  }
  if (u < 0.3) {
    const q = (0.3 - u) / 0.3, pa = lerp(1.9, 2.8, sstep(0.2, 0.8, v)), mw = lerp(0, 0.72, sstep(0.45, 0.85, v));
    return mw + (1 - mw) * (1 - Math.pow(q, pa));
  }
  return 1;
}
const hullPt = (u, v) => { const x = lerp(xAft(v), xFwd(v), u); return [x, KEEL + v * (deckY(x) - KEEL), Bsec(v) * Wf(u, v)]; };
function hullHB(x, y) {
  const v = clamp((y - KEEL) / (deckY(x) - KEEL), 0, 1), xa = xAft(v), xf = xFwd(v);
  if (x <= xa || x >= xf) return 0;
  return Bsec(v) * Wf((x - xa) / (xf - xa), v);
}

// ---- one keyframe per chapter of the vessel story (index.html, #onboard) ----
// t = camera target relative to the ship; pos = ship position [x, z] (z 0 = alongside the quay);
// xray = tanks shown through the hull; comps = which compartments light up (ids below);
// mcap = how far phones may pull the camera back (default 2.8); sh = computers: moves the picture further
// right, away from the text (share of the screen width).
const KEYS = [
  { t: [0.4, 0.7, 0], az: 30, el: 5.5, dist: 15, pos: [-12, 14], yaw: 0, sail: 1, xray: 0, scan: 0, boat: 0, boom: 0, comps: {} },
  { t: [-0.35, 0.3, 0], az: 78, el: 13, dist: 20, sh: 0.03, pos: [0, 14], yaw: 0, sail: 0, xray: 1, scan: 0, boat: 0.55, boom: 0, comps: { 6: 1, 7: 1, 8: 1, 9: 1, 5: 1, 0: 0.15 } },
  { t: [-1.55, 0.3, -0.35], az: 122, el: 12, dist: 15.6, pos: [0, 14], yaw: 0, sail: 0, xray: 1, scan: 1, boat: 1, boom: 0, comps: { 10: 1, 11: 1, 0: 0.2 } },
  { t: [-4.0, 0.6, 0], az: 102, el: 12, dist: 11, pos: [0, 0], yaw: 0, sail: 0, xray: 1, scan: 0, boat: 0, boom: 0, comps: { 0: 0.2, 1: 1, 2: 1, 3: 1, 4: 1, 16: 0.15 } },
  { t: [0.8, 0.1, 0], az: 70, el: 50, dist: 18, sh: 0.035, pos: [0, 0], yaw: 0, sail: 0, xray: 1, scan: 0, boat: 0, boom: 0, comps: { 13: 1, 14: 1 } },
  { t: [-3.4, 0.9, 0], az: 124, el: 12, dist: 12.5, pos: [0, 0], yaw: 0, sail: 0, xray: 1, scan: 0, boat: 0, boom: 0, comps: { 19: 0.7, 15: 1, 12: 1, 17: 1, 18: 1, 16: 0.25 } },
  { t: [-4.15, 0.12, 0], az: 97, el: 10, dist: 7.6, sh: 0.03, mcap: 1.65, pos: [0, 0], yaw: 0, sail: 0, xray: 1, scan: 0, boat: 0, boom: 0, comps: { 0: 0.3, 16: 1, 20: 1, 21: 1, 22: 1, 17: 0.45 } },
  { t: [-0.2, 0, 0.6], az: 122, el: 37, dist: 25.5, sh: 0.075, pos: [0, 0], yaw: 0, sail: 0, xray: 0, scan: 0, boat: 0, boom: 1, comps: {} },
  { t: [2.0, 1.0, 0], az: 168, el: 7, dist: 18, sh: 0.09, pos: [14, 12], yaw: -0.25, sail: 1, xray: 0, scan: 0, boat: 0, boom: 0, comps: {} }
];
// 0 engine room, 1 sludge, 2 bilge, 3 sewage, 4 garbage, 5 BWTS, 6-9 ballast, 10-11 fuel, 12 pump room,
// 13 cargo tanks, 14 slop tanks, 15 fresh water, 16 main engine, 17 shaft, 18 VPMS unit, 19 accommodation,
// 20 boiler, 21 generators, 22 purifiers & oily water separator
const COMP_COLORS = ['#FF8A4C', '#FFB547', '#FFB547', '#5CE1C6', '#5CE1C6', '#FF7A3D', '#5CE1C6', '#5CE1C6', '#5CE1C6', '#5CE1C6', '#FFB547', '#FFB547', '#FF7A3D', '#FFD27A', '#FF8A4C', '#6FE3FF', '#FFD27A', '#FF7A3D', '#FF7A3D', '#FFB547', '#FF7A3D', '#FFB547', '#5CE1C6'];

// ---- shaders ----
// colour of the clear sky in direction d; the sea uses it too, for the haze at the horizon
const SKY_COLOR = /* glsl */`
uniform vec3 uSun;
vec3 skyColor(vec3 d){
  float y = max(d.y, 0.0), sd = dot(d, uSun), side = 0.5 + 0.5 * sd;
  vec3 c = mix(vec3(0.60, 0.80, 0.98), vec3(0.16, 0.44, 0.84), 1.0 - exp(-y * 7.0));
  c = mix(c, vec3(0.045, 0.2, 0.52), smoothstep(0.1, 0.8, y));
  return c + vec3(1.0, 0.72, 0.44) * (0.3 * pow(side, 6.0) * exp(-y * 4.0) + 0.5 * pow(max(sd, 0.0), 30.0));
}`;
const SKY_VS = /* glsl */`varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FS = /* glsl */`
uniform sampler2D uClouds; uniform float uDrift, uSunDisc;
varying vec3 vDir;
${SKY_COLOR}
void main(){
  vec3 d = normalize(vDir), c = skyColor(d);
  vec2 k = textureLod(uClouds, vec2(atan(d.z, d.x) / 6.2831853 + 0.5 + uDrift, sqrt(max(d.y, 0.0))), 0.0).rg;
  c = mix(c, mix(vec3(0.5, 0.62, 0.78), vec3(1.42, 1.36, 1.26), k.g), k.r * 0.92);
  c += vec3(1.0, 0.9, 0.75) * smoothstep(0.9994, 0.9998, dot(d, uSun)) * uSunDisc;
  c = mix(c, vec3(0.03, 0.1, 0.17), smoothstep(-0.02, -0.12, d.y));          // below the horizon: the sea, for reflections in the paint
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// cloud cover (red) and how sunlit it is (green), by compass direction and height; drawn once
const CLOUDS_FS = /* glsl */`
varying vec2 vUv;
${NOISE}
float cover(vec2 p){ return fbm(vec3(p * 0.62, 4.2)) + 0.34 * (0.5 - abs(snoise(vec3(p * 2.3, 1.3)))) + 0.13 * snoise(vec3(p * 6.5, 6.1)); }
void main(){
  float az = (vUv.x - 0.5) * 6.2831853, y = vUv.y * vUv.y, r = sqrt(max(1.0 - y * y, 0.0));
  vec2 p = vec2(cos(az), sin(az)) * r / (y + 0.2);
  float n = cover(p), m = cover(p + vec2(0.52, 0.85) * 0.2);
  float d = smoothstep(0.24, 0.52, n) * smoothstep(0.004, 0.06, y);
  gl_FragColor = vec4(d, clamp(0.6 + (n - m) * 1.1 - d * 0.12, 0.0, 1.0), 0.0, 1.0);
}`;
// the sea: ripples at four sizes, a real reflection of the ship and quay, deep blue where you look into it,
// and haze that lets it melt into the sky at the horizon
const SEA_FS = /* glsl */`
uniform sampler2D mirrorSampler, normalSampler;
uniform float time;
uniform vec3 sunColor, sunDirection, eye, waterColor;
varying vec4 mirrorCoord, worldPosition;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${SKY_COLOR}
vec2 slope(vec2 uv){ return texture2D(normalSampler, uv).xy * 2.0 - 1.0; }
void main(){
  vec3 toEye = eye - worldPosition.xyz;
  float dist = length(toEye);
  vec3 V = toEye / dist;
  vec2 p = worldPosition.xz;
  vec2 g = slope(p * 0.017 + vec2(0.0036, 0.0025) * time) * 0.26
         + slope(p * 0.066 + vec2(-0.0066, 0.0088) * time) * 0.34
         + slope(p * 0.23 + vec2(0.019, -0.013) * time) * 0.34
         + slope(p * 0.71 + vec2(-0.034, -0.041) * time) * 0.3;
  g *= 0.68 / (1.0 + dist * 0.004);
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec2 f = normalize(V.xz), side = vec2(-f.y, f.x);
  vec2 shift = vec2(dot(N.xz, side) * 0.45, dot(N.xz, f)) * (0.012 + 1.15 / dist);
  vec3 refl = texture2D(mirrorSampler, mirrorCoord.xy / mirrorCoord.w + shift).rgb;
  float nv = max(dot(N, V), 0.0), sh = getShadowMask();
  float F = (0.022 + 0.978 * pow(1.0 - nv, 5.0)) * mix(0.94, 0.6, smoothstep(12.0, 170.0, dist));
  float lit = 1.0 + (dot(N, sunDirection) / sunDirection.y - 1.0) * 0.85;      // wave faces turned to the sun are lighter
  vec3 body = waterColor * mix(0.55, 1.0, sh) * (0.75 + 0.6 * nv) * lit;
  vec3 H = normalize(V + sunDirection);
  vec3 col = mix(body, refl, F) + sunColor * pow(max(dot(N, H), 0.0), 380.0) * 5.0 * sh;
  col = mix(col, skyColor(vec3(-V.x, 0.012, -V.z)), 1.0 - exp(-pow(dist / 520.0, 1.6)));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// tileable ripple normals for the sea (baked once)
const WATER_NORMALS_FS = /* glsl */`
varying vec2 vUv;
float hash(float n){ return fract(sin(n) * 43758.5453123); }
void main(){
  const float TAU = 6.28318530718;
  vec2 g = vec2(0.0);
  for (int i = 0; i < 64; i++) {
    float fi = float(i);
    float ang = hash(fi * 1.71 + 0.3) * TAU;
    float k = 2.0 + floor(pow(hash(fi * 3.13 + 1.1), 1.6) * 26.0);
    vec2 kv = floor(vec2(cos(ang), sin(ang)) * k + 0.5);
    if (dot(kv, kv) < 0.5) kv = vec2(1.0, 0.0);
    float amp = 1.0 / pow(length(kv), 1.5);
    float arg = TAU * dot(kv, vUv) + hash(fi * 7.37 + 2.0) * TAU;
    g += amp * cos(arg) * TAU * kv;
  }
  vec3 n = normalize(vec3(-g * 0.02, 1.0));
  gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
}`;
// foam around the hull, bow wave and wake
const FOAM_VS = /* glsl */`varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FOAM_FS = /* glsl */`
uniform sampler2D uHB; uniform float uTime, uSail, uAmt;
varying vec2 vP;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm2(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.1; a *= 0.5; } return s; }
void main(){
  float x = vP.x, z = abs(vP.y);
  float hb = texture2D(uHB, vec2(clamp((x + 6.2) / 13.0, 0.0, 1.0), 0.5)).r * 1.1;
  float d = z - hb;
  vec2 q = vP * 3.2 + vec2(uTime * (0.25 + uSail * 1.8), 0.0);
  float n = fbm2(q);
  float inside = step(-6.1, x) * step(x, 6.45);
  float ring = (1.0 - smoothstep(0.0, 0.08 + 0.14 * uSail, d)) * step(-0.01, d) * inside;
  float foam = ring * smoothstep(0.35, 0.75, n + 0.15) * (0.45 + 0.55 * uSail);
  float bow = smoothstep(3.6, 6.3, x) * (1.0 - smoothstep(0.0, 0.3, abs(d - 0.08))) * step(-0.01, d) * uSail;
  foam += bow * smoothstep(0.3, 0.7, n);
  float ax = -x - 6.0;
  if (ax > 0.0) {
    float arm = abs(z - ax * 0.3 - 0.55);
    float kel = (1.0 - smoothstep(0.0, 0.12 + ax * 0.02, arm)) * exp(-ax * 0.07);
    float core = (1.0 - smoothstep(0.0, 0.4 + ax * 0.06, z)) * exp(-ax * 0.05);
    foam += (kel * smoothstep(0.3, 0.7, n) + core * smoothstep(0.25, 0.8, fbm2(q * 0.6))) * uSail;
  }
  float a = clamp(foam, 0.0, 1.0) * uAmt * 0.8;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.82, 0.86, 0.9, a);
}`;
// the part of the hull below the surface, as if the sea were clear: red paint that fades into the blue with depth
const UNDER_VS = /* glsl */`
varying vec3 vN; varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const UNDER_FS = /* glsl */`
uniform float uAmt; uniform mat4 projectionMatrix;
varying vec3 vN; varying vec3 vW;
void main(){
  float deep = -vW.y, a = smoothstep(0.0, 0.03, deep) * uAmt;
  if (a < 0.004) discard;
  // depth of the sea surface at this spot, so the hull shows through the water but not through the launch, the quay or the ship
  vec3 top = cameraPosition + (vW - cameraPosition) * ((cameraPosition.y - 0.01) / (cameraPosition.y + deep));
  vec4 clip = projectionMatrix * viewMatrix * vec4(top, 1.0);
  gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  vec3 c = vec3(0.60, 0.15, 0.13) * (0.62 + 0.38 * clamp(dot(N, vec3(0.46, 0.47, 0.75)), 0.0, 1.0));
  c = mix(c, vec3(0.05, 0.24, 0.40), clamp(deep * 0.85, 0.0, 0.62));
  c += vec3(0.30, 0.62, 0.78) * pow(1.0 - abs(dot(N, V)), 2.4) * 0.42;
  gl_FragColor = vec4(c, a);
}`;
// glowing compartments, drawn through the hull
const COMP_VS = /* glsl */`
attribute float aId;
uniform float uI[23]; uniform vec3 uC[23];
varying vec3 vN; varying vec3 vW; varying float vI; varying vec3 vCol;
void main(){
  int id = int(aId + 0.5);
  vI = uI[id]; vCol = uC[id];
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const COMP_FS = /* glsl */`
uniform float uTime, uAmt;
varying vec3 vN; varying vec3 vW; varying float vI; varying vec3 vCol;
void main(){
  if (vI < 0.003) discard;
  vec3 V = normalize(cameraPosition - vW);
  float F = pow(1.0 - abs(dot(normalize(vN), V)), 1.6);
  float scan = smoothstep(0.72, 1.0, 0.5 + 0.5 * sin(vW.y * 26.0 - uTime * 2.6 + vW.x * 1.4));
  float a = (0.1 + F * 0.3 + scan * 0.1) * vI * uAmt;
  gl_FragColor = vec4(vCol * a * (1.0 + 0.12 * sin(uTime * 3.0)), a * 0.8);
}`;
// outlines keep the same width on screen at any distance: bright core, dark edge, soft glow
const COMP_LINE_VS = /* glsl */`
attribute vec3 iA, iB; attribute float iId;
uniform float uI[23]; uniform vec3 uC[23]; uniform vec2 uRes; uniform float uPx;
varying float vI; varying vec3 vCol; varying float vS;
void main(){
  int id = int(iId + 0.5);
  vI = uI[id]; vCol = uC[id]; vS = position.y;
  mat4 M = projectionMatrix * modelViewMatrix;
  vec4 a = M * vec4(iA, 1.0), b = M * vec4(iB, 1.0);
  vec2 d = (b.xy / b.w - a.xy / a.w) * uRes;
  d /= max(length(d), 1e-5);
  vec4 c = position.x < 0.5 ? a : b;
  c.xy += (vec2(-d.y, d.x) * position.y * 5.0 + d * (position.x * 2.0 - 1.0) * 0.8) * uPx * 2.0 / uRes * c.w;
  gl_Position = vI < 0.003 ? vec4(2.0, 2.0, 2.0, 1.0) : c;
}`;
const COMP_LINE_FS = /* glsl */`
uniform float uAmt, uPx;
varying float vI; varying vec3 vCol; varying float vS;
void main(){
  float d = abs(vS) * 5.0, aa = 0.7 / uPx;
  float core = 1.0 - smoothstep(1.05 - aa, 1.05 + aa, d), glow = exp(-d * d * 0.2);
  float a = clamp(vI * 1.15, 0.0, 1.0) * uAmt;
  gl_FragColor = vec4((mix(vCol, vec3(1.0), 0.18) * core + vCol * glow * 0.34 * (1.0 - core)) * a, max(core, glow * 0.4) * a);
}`;

async function buildShip(ctx) {
  const { renderer, labels, mobile0, lowPower, integrated } = ctx;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.4, 9000);
  camera.layers.enable(1); // layer 1: overlays that the sea does not reflect

  // ---- sun, sky and sky light ----
  const sunDir = new THREE.Vector3(0.49, 0.5, 0.8).normalize();
  const cloudW = lowPower ? 1024 : mobile0 ? 2048 : 4096;
  const skyU = { uSun: { value: sunDir }, uClouds: { value: null }, uDrift: { value: 0 }, uSunDisc: { value: 6 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 32), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false }));
  sky.renderOrder = 5;             // after the ship and the sea, so only the visible part is drawn
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffefd8, 4.2);
  sun.castShadow = !lowPower;
  const shadowSize = integrated ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 120 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.autoUpdate = false;   // redrawn only while something moves (see update)
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xe6edf5, 0x57504a, 0.55));

  let envReady = false;
  function prepare() {           // sky reflections for the paint and glass (done once, before first use)
    if (envReady) return;
    skyU.uClouds.value = bake(renderer, cloudW, cloudW / 4, CLOUDS_FS).texture;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(sky);
    const rt = pmrem.fromScene(envScene, 0, 1, 9000);
    scene.add(sky);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.95;
    pmrem.dispose();
    envReady = true;
  }

  // ---- the sea ----
  const normalsRT = bake(renderer, 512, 512, WATER_NORMALS_FS, THREE.RepeatWrapping);
  normalsRT.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const reflSize = lowPower ? 256 : mobile0 ? 512 : integrated ? 768 : 1024;
  const water = new THREE.Water(new THREE.PlaneGeometry(6000, 6000), {
    textureWidth: reflSize, textureHeight: reflSize,
    waterNormals: normalsRT.texture,
    sunDirection: sunDir.clone(), sunColor: 0xfff0d8, waterColor: 0x06395f, fog: false
  });
  water.material.uniforms.mirrorSampler.value.type = THREE.HalfFloatType;    // smooth gradients and bright highlights in the reflection
  water.material.uniforms.uSun = { value: sunDir };
  water.material.fragmentShader = SEA_FS;
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  await pause();

  // ---- materials ----
  const std = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const M = {
    deck: std(0x648f70, 0.85, 0.05, { side: THREE.DoubleSide, shadowSide: THREE.BackSide }),
    white: std(0xe6ebee, 0.5, 0.1),
    grey: std(0xa3adb5, 0.45, 0.5),
    steel: std(0x6f7a84, 0.5, 0.6),
    dark: std(0x2a2f34, 0.55, 0.35),
    glass: std(0x0c1924, 0.08, 0.85),
    lit: std(0x18140e, 0.25, 0.0, { emissive: 0xffc58a, emissiveIntensity: 0.55 }),
    orange: std(0xf06a1d, 0.5, 0.05),
    azure: std(0x1d83de, 0.4, 0.2),
    red: std(0xa1312a, 0.55, 0.25),
    yellow: std(0xe2b21f, 0.55, 0.1),
    concrete: std(0x9a9c9b, 0.95, 0.0),
    rubber: std(0x16181a, 0.9, 0.0),
    roof: std(0x5d6b78, 0.7, 0.3),
    shed: std(0xb4bcc3, 0.8, 0.15),
    rust: std(0x8b3a2b, 0.7, 0.3),
    blue: std(0x2c5d8a, 0.6, 0.3),
    green: std(0x3d6b4f, 0.65, 0.3)
  };
  // weathering: no painted surface at sea is perfectly even. Patchy paint, slightly varied gloss, and on the
  // white superstructure rain and rust streaks, grime above each deck and soot around the funnel top.
  const NOISE3 = `
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}`;
  const weather = (mat, streaks) => {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOP;' + NOISE3)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float wn = vnoise(vOP * 3.1) * 0.6 + vnoise(vOP * 11.0) * 0.4;
          diffuseColor.rgb *= 0.93 + 0.14 * wn;` + (streaks ? `
          float wst = vnoise(vec3(vOP.x * 26.0, vOP.y * 2.6, vOP.z * 26.0));
          diffuseColor.rgb *= 1.0 - smoothstep(0.62, 0.95, wst) * 0.16;
          diffuseColor.rgb *= 0.9 + 0.1 * smoothstep(0.0, 0.3, fract((vOP.y - 0.47) / 0.24));
          diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(1.85, 2.3, vOP.y) * (1.0 - smoothstep(0.3, 0.42, length(vOP.xz - vec2(-5.33, 0.0))));` : ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (0.85 + 0.3 * wn), 0.03, 1.0);');
    };
    mat.customProgramCacheKey = () => 'wx' + (streaks ? '1' : '0');
  };
  for (const [k, m] of Object.entries(M)) if (k !== 'glass' && k !== 'lit') weather(m, k === 'white');

  // hull paint, chosen to stand out from the blue sea: white topsides with a blue stripe under the deck edge,
  // red antifouling that shows above the waterline, draft marks
  const hullU = { uScan: { value: 0 }, uScanX: { value: 0 }, uSweep: { value: 0 }, uSweepX: { value: -9 } };
  const BOTH = { side: THREE.DoubleSide, shadowSide: THREE.BackSide };        // seen from both sides, so there are no gaps from any angle or in the reflection
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.2, ...BOTH });
  hullMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, hullU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHP;\nuniform float uScan, uScanX, uSweep, uSweepX;' + NOISE3)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float y = vHP.y, x = vHP.x;
          float aa = fwidth(y) * 1.2 + 1e-4, ax = fwidth(x) * 1.2 + 1e-4;
          float dk = 0.45 + 0.24 * smoothstep(3.4, 6.2, x) + 0.05 * (1.0 - smoothstep(-6.1, -4.6, x));   // height of the deck edge, as deckY
          vec3 red = vec3(0.400, 0.026, 0.020), navy = vec3(0.012, 0.030, 0.070), white = vec3(0.760, 0.780, 0.800), blue = vec3(0.004, 0.170, 0.480);
          vec3 c = mix(red, navy, smoothstep(0.130 - aa, 0.130 + aa, y));
          c = mix(c, white, smoothstep(0.152 - aa, 0.152 + aa, y));
          c = mix(c, blue, smoothstep(dk - 0.135 - aa, dk - 0.135 + aa, y) * (1.0 - smoothstep(dk - 0.075 - aa, dk - 0.075 + aa, y)));
          float mk = 0.0;
          for (int k = 0; k < 2; k++) {
            float cx = k == 0 ? 5.62 : -5.78;
            float inX = 1.0 - smoothstep(0.035 - ax, 0.035 + ax, abs(x - cx));
            float tick = 1.0 - smoothstep(0.006 - aa, 0.006 + aa, abs(fract((y + 0.7) / 0.1) - 0.5) * 0.1);
            mk = max(mk, inX * tick * step(-0.68, y) * step(y, 0.12));
          }
          c = mix(c, vec3(0.75), mk * 0.9);
          float seam = (1.0 - smoothstep(0.0, ax * 1.5, abs(fract(x / 0.55 + 0.5) - 0.5) * 0.55)) * 0.5
                     + (1.0 - smoothstep(0.0, aa * 1.5, abs(fract(y / 0.17 + 0.5) - 0.5) * 0.17)) * 0.35;
          c *= 1.0 - seam * 0.16;
          float hn = vnoise(vec3(x * 1.7, y * 4.0, vHP.z * 1.7));
          float hst = vnoise(vec3(x * 24.0, y * 2.2, vHP.z * 6.0));
          float topside = smoothstep(0.02, 0.1, y);
          vec3 rust = vec3(0.09, 0.034, 0.018);
          c = mix(c, rust, smoothstep(0.68, 0.96, hst) * topside * 0.2);
          c = mix(c, rust, (1.0 - smoothstep(0.025, 0.07, abs(x - 5.32))) * smoothstep(0.02, 0.24, y) * (1.0 - smoothstep(0.24, 0.3, y)) * 0.6);
          c *= 0.92 + 0.16 * hn;
          c = mix(c, vec3(0.035, 0.04, 0.025), (1.0 - smoothstep(-0.01, 0.09, y)) * smoothstep(-0.15, -0.05, y) * 0.3);
          diffuseColor.rgb = c;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.82, 0.48, smoothstep(-0.06, 0.04, vHP.y));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float sx = abs(vHP.x - uScanX);
          totalEmissiveRadiance += vec3(0.3, 0.85, 1.0) * ((1.0 - smoothstep(0.0, 0.05, sx)) * 2.5 + exp(-sx * 5.0) * 0.25) * uScan;
          float wx = abs(vHP.x - uSweepX);
          totalEmissiveRadiance += vec3(0.35, 0.9, 1.0) * ((1.0 - smoothstep(0.0, 0.06, wx)) * 3.0 + exp(-wx * 3.0) * 0.4) * uSweep;
        }`);
  };

  // ---- geometry helpers: collect parts per material, then merge into one mesh per material ----
  const put = (bag, key, g) => { if (g.attributes.uv) g.deleteAttribute('uv'); (bag[key] || (bag[key] = [])).push(g); return g; };
  const box = (bag, key, cx, cy, cz, hx, hy, hz, m) => { const g = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2); if (m) g.applyMatrix4(m); g.translate(cx, cy, cz); return put(bag, key, g); };
  const cyl = (bag, key, p0, p1, r0, r1, seg = 12) => {
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return put(bag, key, g);
  };
  const realize = (bag, parent, shadows = true) => {
    for (const key of Object.keys(bag)) {
      const mesh = new THREE.Mesh(mergeGeos(bag[key]), M[key]);
      mesh.castShadow = shadows && key !== 'glass' && key !== 'lit';
      mesh.receiveShadow = shadows;
      parent.add(mesh);
    }
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  await pause();

  // ---- the ship ----
  const anchor = new THREE.Group();   // position and heading on the water
  scene.add(anchor);
  const ship = new THREE.Group();     // rocks gently
  anchor.add(ship);

  const underU = { uAmt: { value: 0 } };
  let under = null;
  const NU = 140, NV = 34, us = [], vs = [];
  for (let i = 0; i <= NU; i++) us.push(0.5 - 0.5 * Math.cos(Math.PI * i / NU));
  for (let j = 0; j <= NV; j++) { const s = j / NV; vs.push(s < 0.35 ? 0.35 * Math.pow(s / 0.35, 1.6) : s); }
  {
    const pos = [], idx = [];
    for (const side of [1, -1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const p = hullPt(us[i], vs[j]); pos.push(p[0], p[1], p[2] * side); }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const a = base + i * (NV + 1) + j, b = a + NV + 1;
        if (side > 0) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
    const tb = pos.length / 3;
    for (let j = 0; j <= NV; j++) { const p = hullPt(0, vs[j]); pos.push(p[0], p[1], p[2], p[0], p[1], -p[2]); }
    for (let j = 0; j < NV; j++) { const a = tb + j * 2; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }      // stern plate, facing aft
    const hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hull.setIndex(idx);
    hull.computeVertexNormals();
    // forecastle bulwark (same paint as the topsides)
    const bpos = [], bidx = [];
    for (const side of [1, -1]) {
      const base = bpos.length / 3, sel = us.filter(u => hullPt(u, 1)[0] > 4.1);
      sel.forEach(u => { const p = hullPt(u, 1); bpos.push(p[0], p[1] - 0.01, p[2] * side, p[0], p[1] + 0.13, p[2] * side * 0.985); });
      for (let k = 0; k < sel.length - 1; k++) { const a = base + k * 2; if (side > 0) bidx.push(a, a + 2, a + 3, a, a + 3, a + 1); else bidx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    }
    const bulwark = new THREE.BufferGeometry();
    bulwark.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
    bulwark.setIndex(bidx);
    bulwark.computeVertexNormals();
    const hullMesh = new THREE.Mesh(mergeGeos([hull, bulwark]), hullMat);
    hullMesh.castShadow = true; hullMesh.receiveShadow = true;
    ship.add(hullMesh);
    under = new THREE.Mesh(hullMesh.geometry, new THREE.ShaderMaterial({ uniforms: underU, vertexShader: UNDER_VS, fragmentShader: UNDER_FS, transparent: true, depthWrite: false }));
    under.renderOrder = 18;                                                   // over the sea, under the glowing tanks
    under.layers.set(1);
    ship.add(under);
  }
  const S = {}; // ship parts
  {
    const K = 10, pos = [], idx = [];
    for (let i = 0; i <= NU; i++) for (let k = 0; k <= K; k++) {
      const p = hullPt(us[i], 1), zz = lerp(-p[2], p[2], k / K), cam = 0.025 * (1 - (p[2] > 1e-3 ? (zz / p[2]) ** 2 : 1));
      pos.push(p[0], p[1] + cam - 0.002, zz);
    }
    for (let i = 0; i < NU; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, b + 1, b, a, a + 1, b + 1); }      // facing up
    const deck = new THREE.BufferGeometry();
    deck.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    deck.setIndex(idx);
    deck.computeVertexNormals();
    put(S, 'deck', deck);
  }
  // accommodation block: five tiers, deck edges, windows (some lit)
  const tiers = [[-5.55, -3.95, 0.47, 0.73, 0.76], [-5.5, -4.0, 0.73, 0.97, 0.74], [-5.45, -4.05, 0.97, 1.21, 0.72], [-5.4, -4.1, 1.21, 1.45, 0.7], [-5.2, -4.12, 1.45, 1.7, 0.78]];
  const win = (x, y, z, front) => {
    const key = rnd() < 0.12 ? 'lit' : 'glass';
    if (front) { box(S, 'dark', x - 0.0015, y, z, 0.003, 0.041, 0.039); box(S, key, x, y, z, 0.004, 0.034, 0.032); }
    else { box(S, 'dark', x, y, z - 0.0015 * Math.sign(z), 0.039, 0.041, 0.003); box(S, key, x, y, z, 0.032, 0.034, 0.004); }
  };
  tiers.forEach(([x0, x1, y0, y1, hz], ti) => {
    box(S, 'white', (x0 + x1) / 2, (y0 + y1) / 2, 0, (x1 - x0) / 2, (y1 - y0) / 2, hz);
    box(S, 'white', (x0 + x1) / 2 + 0.01, y1 - 0.007, 0, (x1 - x0) / 2 + 0.03, 0.007, hz + 0.03);
    if (ti < 4) {
      const wy = (y0 + y1) / 2 + 0.015;
      const n = Math.floor((hz * 2 - 0.2) / 0.13);
      for (let k = 0; k < n; k++) win(x1 + 0.004, wy, -hz + 0.12 + k * ((hz * 2 - 0.24) / Math.max(1, n - 1)), true);
      const m = Math.floor((x1 - x0 - 0.2) / 0.15);
      for (let k = 0; k < m; k++) { const x = x0 + 0.12 + k * ((x1 - x0 - 0.24) / Math.max(1, m - 1)); for (const s of [1, -1]) win(x, wy, s * (hz + 0.004), false); }
    }
  });
  box(S, 'glass', -4.114, 1.6, 0, 0.006, 0.055, 0.74);                            // bridge front windows
  for (let z = -0.7; z <= 0.701; z += 0.14) box(S, 'dark', -4.106, 1.6, z, 0.004, 0.057, 0.007);
  for (const s of [1, -1]) for (let x = -5.1; x <= -4.2; x += 0.15) box(S, 'dark', x, 1.6, s * 0.792, 0.007, 0.052, 0.004);
  for (const s of [1, -1]) box(S, 'glass', -4.66, 1.6, s * 0.786, 0.5, 0.05, 0.006); // bridge side windows
  box(S, 'white', -4.4, 1.66, 0, 0.18, 0.035, 0.98);                               // bridge wings
  for (const s of [1, -1]) box(S, 'white', -4.4, 1.72, s * 0.96, 0.18, 0.03, 0.012);
  box(S, 'white', -4.65, 1.73, 0, 0.42, 0.03, 0.55);                               // monkey island
  cyl(S, 'white', [-4.62, 1.75, 0], [-4.62, 2.62, 0], 0.03, 0.02, 10);             // main mast
  box(S, 'white', -4.62, 2.35, 0, 0.03, 0.012, 0.26);                              // yard
  box(S, 'white', -4.5, 2.1, 0, 0.12, 0.01, 0.16);                                 // radar platform
  for (const s of [1, -1]) cyl(S, 'white', [-4.7, 1.76, s * 0.4], [-4.7, 2.05, s * 0.4], 0.008, 0.006, 6); // antennas
  // funnel in company colours
  const funnel = (key, y0, y1, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 28, 1, false); g.scale(1, 1, 1.25); g.translate(-5.33, (y0 + y1) / 2, 0); put(S, key, g); };
  funnel('white', 1.45, 2.05, 0.25, 0.221);
  funnel('azure', 2.05, 2.17, 0.223, 0.219);
  funnel('white', 2.17, 2.24, 0.217, 0.213);
  funnel('dark', 2.24, 2.3, 0.213, 0.209);
  cyl(S, 'dark', [-5.38, 2.26, 0.05], [-5.38, 2.43, 0.05], 0.025, 0.025, 8);
  cyl(S, 'dark', [-5.27, 2.26, -0.05], [-5.27, 2.4, -0.05], 0.02, 0.02, 8);
  // free-fall lifeboat on its ramp at the stern
  {
    const tilt = new THREE.Matrix4().makeRotationZ(-0.52);
    box(S, 'steel', -5.92, 0.8, 0, 0.27, 0.012, 0.1, tilt);
    const g = new THREE.CapsuleGeometry(0.075, 0.34, 6, 14);
    g.rotateZ(Math.PI / 2 + 0.52);
    g.translate(-5.95, 0.9, 0);
    put(S, 'orange', g);
  }
  box(S, 'white', -5.82, 0.6, 0.52, 0.12, 0.1, 0.14);                              // garbage store
  {                                                                                 // rescue boat on its davit
    const g = new THREE.CapsuleGeometry(0.058, 0.3, 6, 12);
    g.rotateZ(Math.PI / 2); g.scale(1, 0.8, 1); g.translate(-4.56, 0.6, 0.86);
    put(S, 'orange', g);
    box(S, 'dark', -4.56, 0.5, 0.86, 0.15, 0.03, 0.045);
    cyl(S, 'white', [-4.24, 0.46, 0.9], [-4.24, 0.98, 0.9], 0.024, 0.02, 8);
    cyl(S, 'white', [-4.24, 0.96, 0.9], [-4.56, 0.85, 0.89], 0.017, 0.013, 8);
    cyl(S, 'dark', [-4.56, 0.85, 0.89], [-4.56, 0.66, 0.87], 0.004, 0.004, 4);
  }
  // deck piping, supports, catwalk
  for (const [z, r] of [[-0.42, 0.022], [-0.3, 0.03], [-0.18, 0.026], [0.18, 0.034], [0.3, 0.024], [0.42, 0.02]]) cyl(S, 'grey', [-3.85, 0.49 + r, z], [4.5, 0.49 + r, z], r, r, 10);
  for (let x = -3.6; x < 4.5; x += 0.7) box(S, 'grey', x, 0.49, 0, 0.012, 0.03, 0.48);
  box(S, 'grey', 0.3, 0.74, 0, 4.2, 0.008, 0.06);
  for (let x = -3.6; x < 4.5; x += 0.7) cyl(S, 'grey', [x, 0.46, 0], [x, 0.74, 0], 0.01, 0.01, 6);
  // manifold, valves, drip trays and hose cranes
  for (const x of [0.2, 0.35, 0.5, 0.65]) {
    cyl(S, 'grey', [x, 0.56, -0.9], [x, 0.56, 0.9], 0.028, 0.028, 10);
    for (const s of [1, -1]) cyl(S, 'red', [x, 0.6, s * 0.7], [x, 0.66, s * 0.7], 0.018, 0.018, 8);
  }
  for (const s of [1, -1]) {
    box(S, 'steel', 0.42, 0.47, s * 0.83, 0.32, 0.012, 0.1);
    cyl(S, 'white', [0.92, 0.46, s * 0.66], [0.92, 1.15, s * 0.66], 0.035, 0.03, 10);
    const J = new THREE.Matrix4().makeRotationY(s * 0.5).multiply(new THREE.Matrix4().makeRotationZ(0.32)).multiply(new THREE.Matrix4().makeTranslation(-0.36, 0, 0));
    box(S, 'white', 0.92, 1.12, s * 0.66, 0.38, 0.022, 0.022, J);
  }
  // tank hatches
  for (let k = 0; k < 6; k++) {
    const xc = -2.25 + (k + 0.5) * 1.117;
    for (const s of [1, -1]) { cyl(S, 'grey', [xc, 0.46, s * 0.58], [xc, 0.52, s * 0.58], 0.05, 0.05, 14); cyl(S, 'steel', [xc, 0.52, s * 0.58], [xc, 0.535, s * 0.58], 0.058, 0.058, 14); }
  }
  // forecastle: windlasses, bitts, foremast; stern: mooring winches
  for (const s of [1, -1]) {
    box(S, 'dark', 5.0, 0.72, s * 0.24, 0.1, 0.03, 0.14);
    { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.22, 14); g.rotateX(Math.PI / 2); g.translate(5.0, 0.8, s * 0.24); put(S, 'red', g); }
    for (const x of [4.6, 5.6]) cyl(S, 'dark', [x, 0.69, s * 0.55], [x, 0.78, s * 0.55], 0.03, 0.03, 10);
    { const g = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 14); g.rotateX(Math.PI / 2); g.translate(-5.75, 0.57, s * 0.32); put(S, 'red', g); }
    box(S, 'dark', 5.32, 0.25, s * (hullHB(5.32, 0.25) + 0.012), 0.05, 0.08, 0.016); // anchors
  }
  cyl(S, 'white', [5.55, 0.69, 0], [5.55, 1.55, 0], 0.03, 0.02, 10);
  realize(S, ship);

  // railings
  {
    const r = [];
    const line = pts => { for (let i = 0; i < pts.length - 1; i++) r.push(...pts[i], ...pts[i + 1]); };
    for (const s of [1, -1]) {
      const top = us.filter((u, i) => i % 2 === 0).map(u => { const p = hullPt(u, 1); return [p[0], p[1] + 0.075, p[2] * s * 0.985]; });
      line(top);
      line(top.map(p => [p[0], p[1] - 0.035, p[2]]));
      for (let i = 0; i < top.length; i += 3) r.push(top[i][0], top[i][1] - 0.075, top[i][2], ...top[i]);
    }
    tiers.forEach(([x0, x1, y0, y1, hz]) => { const y = y1 + 0.05; line([[x0, y, -hz], [x1 + 0.03, y, -hz], [x1 + 0.03, y, hz], [x0, y, hz], [x0, y, -hz]]); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(r, 3));
    ship.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd9dfe4, transparent: true, opacity: 0.55 })));
  }
  // radar scanners (spin)
  const radarA = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.42), M.dark);
  radarA.position.set(-4.62, 2.42, 0);
  const radarB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.016, 0.32), M.dark);
  radarB.position.set(-4.5, 2.14, 0);
  ship.add(radarA, radarB);
  // navigation and deck lights
  const lights = glowPoints([
    { p: [5.55, 1.57, 0], c: [1, 0.95, 0.85], s: 13 }, { p: [-4.62, 2.65, 0], c: [1, 0.95, 0.85], s: 13 },
    { p: [-4.36, 1.73, -0.99], c: [1, 0.22, 0.16], s: 15 }, { p: [-4.36, 1.73, 0.99], c: [0.3, 1, 0.5], s: 15 },
    { p: [-6.03, 0.98, 0], c: [1, 0.95, 0.85], s: 11 },
    ...[-3, -1, 1, 3].map(x => ({ p: [x, 0.9, 0], c: [1, 0.75, 0.45], s: 9 }))
  ]);
  lights.points.layers.set(1);
  ship.add(lights.points);

  // foam around the hull, bow wave and wake (on the water, follows the ship but does not rock)
  const hbData = new Uint8Array(256);
  for (let i = 0; i < 256; i++) hbData[i] = Math.round(clamp(hullHB(-6.2 + 13.0 * i / 255, 0.0) / 1.1, 0, 1) * 255);
  const hbTex = new THREE.DataTexture(hbData, 256, 1, THREE.RedFormat, THREE.UnsignedByteType);
  hbTex.minFilter = hbTex.magFilter = THREE.LinearFilter;
  hbTex.needsUpdate = true;
  const foamU = { uHB: { value: hbTex }, uTime: { value: 0 }, uSail: { value: 0 }, uAmt: { value: 1 } };
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(30, 10).rotateX(-Math.PI / 2).translate(-6, 0.012, 0), new THREE.ShaderMaterial({ uniforms: foamU, vertexShader: FOAM_VS, fragmentShader: FOAM_FS, transparent: true, depthWrite: false }));
  foam.layers.set(1);
  anchor.add(foam);

  await pause();

  // ---- quay (the ship berths here for the alongside chapters) ----
  const quay = new THREE.Group();
  scene.add(quay);
  const Q = {};
  box(Q, 'concrete', 0, -0.18, -5.07, 18, 0.42, 3.93);                 // quay slab, face at z = -1.14
  box(Q, 'yellow', 0, 0.245, -1.2, 18, 0.006, 0.06);                   // edge line
  for (let x = -16; x <= 16; x += 2.4) { cyl(Q, 'rubber', [x, -0.25, -1.06], [x, 0.18, -1.06], 0.07, 0.07, 12); }
  for (let x = -14.8; x <= 15; x += 2.4) { cyl(Q, 'dark', [x, 0.24, -1.4], [x, 0.31, -1.4], 0.045, 0.04, 10); cyl(Q, 'dark', [x, 0.31, -1.4], [x, 0.33, -1.4], 0.06, 0.06, 10); }
  for (const [x, rot] of [[-2.2, 0.15], [5.4, -0.2]]) {                // mobile harbour cranes
    box(Q, 'white', x, 0.55, -3.6, 0.62, 0.3, 0.52);
    for (const [dx, dz] of [[-0.75, -0.65], [0.75, -0.65], [-0.75, 0.65], [0.75, 0.65]]) box(Q, 'dark', x + dx, 0.28, -3.6 + dz, 0.08, 0.04, 0.08);
    box(Q, 'white', x, 1.55, -3.6, 0.14, 0.75, 0.14);
    box(Q, 'orange', x + 0.16, 2.02, -3.38, 0.12, 0.1, 0.1);
    box(Q, 'white', x - 0.12, 2.46, -3.6, 0.36, 0.16, 0.23);
    box(Q, 'orange', x - 0.12, 2.46, -3.36, 0.37, 0.03, 0.012);
    const B = new THREE.Matrix4().makeTranslation(x, 2.42, -3.6)
      .multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2 + rot))
      .multiply(new THREE.Matrix4().makeRotationZ(0.5))
      .multiply(new THREE.Matrix4().makeTranslation(2.25, 0, 0));
    box(Q, 'white', 0, 0, 0, 2.3, 0.05, 0.06, B);
  }
  for (const x of [-9, -3, 3, 9]) { cyl(Q, 'steel', [x, 0.24, -7.6], [x, 2.6, -7.6], 0.035, 0.025, 8); box(Q, 'steel', x, 2.62, -7.45, 0.08, 0.025, 0.18); }
  // waste reception truck near the stern
  box(Q, 'dark', -4.6, 0.31, -2.3, 0.55, 0.05, 0.17);
  box(Q, 'white', -3.98, 0.47, -2.3, 0.14, 0.15, 0.16);
  box(Q, 'glass', -3.835, 0.52, -2.3, 0.004, 0.05, 0.13);
  cyl(Q, 'grey', [-5.1, 0.5, -2.3], [-4.2, 0.5, -2.3], 0.14, 0.14, 18);
  for (const x of [-5.0, -4.5, -4.0]) for (const s of [1, -1]) { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12); g.rotateX(Math.PI / 2); g.translate(x, 0.3, -2.3 + s * 0.17); put(Q, 'rubber', g); }
  // warehouses and container stacks behind the quay
  for (const [cx, hx, hy, hz] of [[-11, 2.6, 0.7, 1.6], [-4, 3.2, 0.85, 1.8], [4.5, 2.8, 0.75, 1.6], [11.5, 2.4, 0.65, 1.5]]) {
    box(Q, 'shed', cx, 0.24 + hy, -12.5, hx, hy, hz);
    box(Q, 'roof', cx, 0.24 + hy * 2 + 0.03, -12.5, hx + 0.05, 0.03, hz + 0.05);
  }
  const ctr = ['rust', 'blue', 'white', 'green', 'rust', 'blue'];
  for (const sx of [-8.5, 7.5]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2 + ((i + j) % 2); k++) {
    box(Q, ctr[(i * 3 + j + k * 2) % ctr.length], sx + i * 0.84, 0.24 + 0.085 + k * 0.172, -6.6 - j * 0.34, 0.4, 0.085, 0.16);
  }
  realize(Q, quay);
  const quayLights = glowPoints([-9, -3, 3, 9].map(x => ({ p: [x, 2.58, -7.32], c: [1, 0.78, 0.5], s: 20 })));
  quayLights.points.layers.set(1);
  quay.add(quayLights.points);

  // mooring lines (shown when berthed)
  const moor = new THREE.Group();
  {
    const lines = [[[5.6, 0.72, -0.86], [8.6, 0.33, -1.4]], [[4.2, 0.6, -0.95], [1.4, 0.33, -1.4]], [[-4.8, 0.55, -0.95], [-2.0, 0.33, -1.4]], [[-5.95, 0.62, -0.7], [-8.9, 0.33, -1.4]]];
    const geos = lines.map(([a, b]) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().lerp(B, 0.5); mid.y -= 0.12;
      return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, mid, B), 24, 0.009, 5, false);
    });
    moor.add(new THREE.Mesh(mergeGeos(geos.map(g => { g.deleteAttribute('uv'); return g; })), std(0xd9cdb5, 0.9, 0)));
    // shore gangway from the quay up to the main deck
    const Gw = {}, top = new THREE.Vector3(-3.1, 0.5, -0.97), bot = new THREE.Vector3(-2.95, 0.25, -1.5);
    const mid = top.clone().lerp(bot, 0.5), len = top.distanceTo(bot);
    const side = new THREE.Vector3().crossVectors(bot.clone().sub(top).normalize(), new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(0.036);
    box(Gw, 'steel', mid.x, mid.y, mid.z, 0.038, 0.006, len / 2, new THREE.Matrix4().lookAt(top, bot, new THREE.Vector3(0, 1, 0)));
    for (const k of [1, -1]) {
      const a = top.clone().addScaledVector(side, k), b = bot.clone().addScaledVector(side, k);
      cyl(Gw, 'white', [a.x, a.y + 0.07, a.z], [b.x, b.y + 0.07, b.z], 0.004, 0.004, 5);
      for (let t = 0; t <= 1.001; t += 0.25) { const q = a.clone().lerp(b, t); cyl(Gw, 'white', [q.x, q.y, q.z], [q.x, q.y + 0.07, q.z], 0.003, 0.003, 4); }
    }
    realize(Gw, moor);
  }
  scene.add(moor);

  await pause();

  // ---- service launch (anchorage chapters) ----
  const boat = new THREE.Group();
  {
    const Bt = {};
    box(Bt, 'orange', 0, 0.03, 0, 0.55, 0.1, 0.19);
    box(Bt, 'white', -0.08, 0.21, 0, 0.22, 0.09, 0.15);
    box(Bt, 'glass', 0.146, 0.23, 0, 0.004, 0.03, 0.12);
    cyl(Bt, 'white', [-0.12, 0.3, 0], [-0.12, 0.56, 0], 0.012, 0.01, 6);
    realize(Bt, boat, false);
  }
  scene.add(boat);

  // ---- containment boom (oil spill chapter) ----
  const boomCtrl = [[-7.1, -1.3], [-7.6, -0.6], [-7.75, 0.4], [-7.1, 1.55], [-5.2, 2.05], [-2, 2.2], [1, 2.2], [4, 2.05], [6.6, 1.6], [7.65, 0.6], [7.9, -0.4], [7.6, -1.3]];
  const boomGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(boomCtrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), 220, 0.06, 8, false);
  {
    const uv = boomGeo.attributes.uv, col = new Float32Array(uv.count * 3), yel = new THREE.Color(0xf2c230), org = new THREE.Color(0xff6a2b);
    for (let i = 0; i < uv.count; i++) { const c = Math.floor(uv.getX(i) * 46) % 2 ? org : yel; col.set([c.r, c.g, c.b], i * 3); }
    boomGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const boom = new THREE.Mesh(boomGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }));
  boom.castShadow = true;
  anchor.add(boom);
  const boomIndexCount = boomGeo.index.count;

  await pause();

  // ---- glowing compartments (x-ray chapters) ----
  const compFaces = [], compEdges = [];
  const hexa = (id, C) => {
    const F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]];
    const pos = [];
    for (const f of F) { const q = f.map(i => C[i]); pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    compFaces.push(withAttr(g, 'aId', id));
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) compEdges.push([...C[a], ...C[b], id]);
  };
  const conform = (id, x0, x1, y0, y1, zin, side, m = 0.04) => {
    const zc = (x, y) => Math.max(0.05, hullHB(x, y) - m), C = [];
    for (const [zx, zy, zz] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]) {
      const x = zx ? x1 : x0, y = zy ? y1 : y0, zo = zc(x, y);
      C.push([x, y, zin === null ? (zz ? zo : -zo) : side * (zz ? Math.max(zo, zin + 0.03) : zin)]);
    }
    hexa(id, C);
  };
  const rb = (id, c, h) => {
    const [x, y, z] = c, [a, b, d] = h;
    hexa(id, [[x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y + b, z - d], [x - a, y + b, z - d], [x - a, y - b, z + d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x - a, y + b, z + d]]);
  };
  conform(0, -4.88, -3.45, -0.5, 0.42, null, 1, 0.05);
  rb(1, [-4.05, -0.4, 0.38], [0.16, 0.07, 0.13]);
  rb(2, [-3.68, -0.4, -0.36], [0.14, 0.07, 0.12]);
  rb(3, [-4.6, -0.3, -0.3], [0.12, 0.1, 0.12]);
  rb(4, [-5.82, 0.6, 0.52], [0.13, 0.11, 0.15]);
  rb(5, [-3.62, -0.1, 0.48], [0.08, 0.18, 0.08]);
  conform(6, -2.65, 4.45, -0.55, 0.43, 0.8, -1);
  conform(7, -2.65, 4.45, -0.55, 0.43, 0.8, 1);
  conform(8, -2.65, 4.45, -0.71, -0.57, null, 1, 0.05);
  conform(9, 4.55, 5.45, -0.5, 0.45, null, 1, 0.05);
  conform(10, -3.42, -3.02, -0.5, 0.42, 0.06, -1);
  conform(11, -3.42, -3.02, -0.5, 0.42, 0.06, 1);
  rb(12, [-2.82, -0.06, 0], [0.15, 0.46, 0.5]);
  for (let k = 0; k < 6; k++) { const x0 = -2.25 + k * 1.117, x1 = x0 + 1.08; for (const s of [1, -1]) rb(13, [(x0 + x1) / 2, -0.06, s * 0.4], [(x1 - x0) / 2, 0.47, 0.36]); }
  for (const s of [1, -1]) rb(14, [-2.46, -0.06, s * 0.4], [0.17, 0.47, 0.36]);
  conform(15, -5.55, -4.98, -0.05, 0.42, null, 1, 0.05);
  rb(16, [-4.15, -0.2, 0], [0.42, 0.24, 0.22]);
  rb(17, [-4.48, -0.38, 0], [0.76, 0.035, 0.035]);
  rb(18, [-4.55, 1.56, 0], [0.09, 0.05, 0.14]);
  conform(19, -5.45, -4.05, 0.5, 1.66, null, 1, 0.07);
  rb(20, [-3.66, 0.23, -0.36], [0.1, 0.15, 0.1]);
  rb(21, [-4.62, 0.1, 0.42], [0.18, 0.08, 0.1]);
  rb(22, [-3.98, 0.12, 0.42], [0.12, 0.08, 0.09]);
  const compI = new Float32Array(COMP_COLORS.length), compC = new Float32Array(COMP_COLORS.length * 3);
  COMP_COLORS.forEach((h, i) => { const c = new THREE.Color(h).convertLinearToSRGB(); compC.set([c.r, c.g, c.b], i * 3); });
  const compU = { uI: { value: compI }, uC: { value: compC }, uTime: { value: 0 }, uAmt: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 } };
  const overlay = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const comps = new THREE.Mesh(mergeGeos(compFaces), new THREE.ShaderMaterial({ uniforms: compU, vertexShader: COMP_VS, fragmentShader: COMP_FS, ...overlay }));
  const edgeGeo = new THREE.InstancedBufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  edgeGeo.setIndex([0, 1, 2, 0, 2, 3]);
  edgeGeo.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(compEdges.map(e => e.slice(0, 3)).flat()), 3));
  edgeGeo.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(compEdges.map(e => e.slice(3, 6)).flat()), 3));
  edgeGeo.setAttribute('iId', new THREE.InstancedBufferAttribute(new Float32Array(compEdges.map(e => e[6])), 1));
  edgeGeo.instanceCount = compEdges.length;
  const compLines = new THREE.Mesh(edgeGeo, new THREE.ShaderMaterial({ uniforms: compU, vertexShader: COMP_LINE_VS, fragmentShader: COMP_LINE_FS, ...overlay }));
  comps.renderOrder = 20; compLines.renderOrder = 21;
  comps.layers.set(1); compLines.layers.set(1);
  comps.frustumCulled = compLines.frustumCulled = false;
  ship.add(comps, compLines);

  // ---- labels ----
  const hot = SHIP_HOTSPOTS.map((arr, step) => arr.map(h => ({ ...h, step, v: new THREE.Vector3(...h.p), lb: labels.add(h.t, h.s, 'hot') })));
  const hotFlat = hot.flat();

  // ---- per frame ----
  let sS = 0, shadowKey = '', shadowAge = 0, low = 0, mid = 0, placed = false;
  const buf = new THREE.Vector2();
  const target = new THREE.Vector3(), eye = new THREE.Vector3(), tmp = new THREE.Vector3();
  const base = 0.03;

  function update(dt, time, P, mouse, W, H, mobile, reduce) {
    prepare();
    const n = KEYS.length, tgt = keyParam(P, n), gap = tgt - sS;
    sS += gap * damp(Math.abs(gap) > 1.2 ? 6.5 : 3.6, dt);
    if (Math.abs(tgt - sS) < 1e-4) sS = tgt;
    const i = Math.min(Math.floor(sS), n - 2), t = clamp(sS - i, 0, 1);
    const A = KEYS[i], B = KEYS[i + 1], L = k => lerp(A[k], B[k], t);
    const br = reduce ? 0 : 1;

    // where the ship is
    const tp = ease(t);
    anchor.position.set(lerp(A.pos[0], B.pos[0], tp), 0, lerp(A.pos[1], B.pos[1], tp));
    anchor.rotation.y = L('yaw');
    anchor.updateMatrixWorld();
    const berthed = 1 - clamp(Math.hypot(anchor.position.x, anchor.position.z) / 1.5, 0, 1);
    const rock = 1 - berthed * 0.75;
    ship.position.y = (Math.sin(time * 0.8) * 0.025 + Math.sin(time * 1.37) * 0.01) * br * rock;
    ship.rotation.x = (Math.sin(time * 0.55) * 0.8 + Math.sin(time * 1.1) * 0.25) * DEG * br * rock;
    ship.rotation.z = Math.sin(time * 0.43 + 1) * 0.3 * DEG * br * rock;
    radarA.rotation.y = reduce ? 0.6 : time * 1.7;
    radarB.rotation.y = reduce ? 2.1 : time * 2.3 + 1;

    // camera
    let az = (L('az') + mouse.x * 3 + Math.sin(time * 0.13) * 1.5 * br) * DEG;
    let el = (L('el') - mouse.y * 1.6 + Math.sin(time * 0.17 + 1) * 0.6 * br) * DEG;
    const asp = W / H;
    const mcap = lerp(A.mcap ?? 2.8, B.mcap ?? 2.8, t);   // phones pull back to fit the ship, except in close-ups
    const dist = L('dist') * (mobile ? clamp(1.25 / asp, 1.2, mcap) : 1) * (1 + Math.sin(time * 0.11) * 0.01 * br);
    target.set(lerp(A.t[0], B.t[0], t), lerp(A.t[1], B.t[1], t), lerp(A.t[2], B.t[2], t)).applyMatrix4(anchor.matrixWorld);
    eye.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(dist).add(target);
    eye.y = Math.max(eye.y, 0.45);
    camera.position.copy(eye);
    camera.lookAt(target);
    // Before the first chapter the ship waits below the title and comes up with the page. On phones it also moves
    // towards the middle between two chapters, while no text is over the lower half.
    const lead = clamp(0.5 - P, 0, 1.4), f = P - 0.5 - Math.floor(P - 0.5);
    const free = mobile && P > 0.5 && P < n - 0.5 ? sstep(0.1, 0.36, f) * (1 - sstep(0.58, 0.88, f)) : 0;
    const below = lead * (mobile ? 0.86 : 0.55);
    low = placed ? low + (below - low) * damp(12, dt) : below;
    mid = placed ? mid + (free * 0.1 - mid) * damp(2.8, dt) : 0;
    placed = true;
    const down = low + mid;
    camera.setViewOffset(W, H, mobile ? 0 : -(0.17 + lerp(A.sh ?? 0, B.sh ?? 0, t)) * W, ((mobile ? 0.19 : 0.02) - down) * H, W, H);
    camera.updateMatrixWorld();

    // light follows the ship so its shadows stay sharp
    sun.position.copy(anchor.position).addScaledVector(sunDir, 50);
    sun.target.position.copy(anchor.position);
    sun.target.updateMatrixWorld();
    const key = [anchor.position.x.toFixed(3), anchor.position.z.toFixed(3), L('boom').toFixed(2), berthed > 0.97, L('boat').toFixed(2)].join();
    if (key !== shadowKey || ++shadowAge > 20) { sun.shadow.needsUpdate = true; shadowKey = key; shadowAge = 0; }

    // sea, foam, exposure (a little darker while tanks glow through the hull)
    const xr = L('xray');
    water.material.uniforms.time.value = time * 0.7;
    foamU.uTime.value = time;
    foamU.uSail.value = L('sail');
    renderer.toneMappingExposure = lerp(0.7, 0.5, xr);
    skyU.uDrift.value = reduce ? 0 : time * 0.00018;

    // x-ray: compartments glow through the hull; a scan line sweeps across during the change
    for (let k = 0; k < compI.length; k++) compI[k] = lerp(A.comps[k] ?? base, B.comps[k] ?? base, t) * xr;
    compU.uTime.value = time;
    compU.uRes.value.copy(renderer.getDrawingBufferSize(buf));
    compU.uPx.value = renderer.getPixelRatio();
    underU.uAmt.value = 0.88 * xr;
    under.visible = xr > 0.01;
    hullU.uScan.value = L('scan');
    hullU.uScanX.value = -6.2 + 12.6 * ((time * 0.11) % 1);
    hullU.uSweep.value = 4 * xr * (1 - xr);
    hullU.uSweepX.value = lerp(-6.8, 6.8, xr);

    // launch, boom, mooring lines
    const ba = clamp(L('boat'), 0, 1), be = ease(ba);
    tmp.set(lerp(16, -0.9, be), 0.05 + Math.sin(time * 1.3) * 0.03 * br, lerp(11, 2.3, be)).add(anchor.position);
    boat.position.copy(tmp);
    boat.rotation.y = lerp(Math.atan2(8.7, -16.9), Math.PI, sstep(0.75, 1, be));
    boat.visible = ba > 0.02;
    const boomAmt = L('boom');
    boom.visible = boomAmt > 0.01;
    boom.position.y = lerp(-0.2, 0.02, sstep(0, 0.4, boomAmt)) + Math.sin(time * 0.9) * 0.015 * br;
    boomGeo.setDrawRange(0, Math.max(0, Math.floor(boomIndexCount * sstep(0.05, 0.95, boomAmt) / 3) * 3));
    moor.visible = berthed > 0.97;

    lights.u.uTime.value = time;
    lights.u.uPx.value = renderer.getPixelRatio();
    quayLights.u.uTime.value = time;
    quayLights.u.uPx.value = renderer.getPixelRatio();

    // labels for the chapter on screen
    const safeLeft = mobile ? 0 : W * 0.44, safeBottom = mobile ? H * 0.6 : H;
    ship.updateMatrixWorld();
    for (const h of hotFlat) {
      const a = (1 - Math.min(1, Math.abs(sS - h.step) * 2.6)) * (1 - sstep(0.12, 0.4, lead));
      if (a <= 0.02) { labels.show(h.lb, 0); continue; }
      tmp.copy(h.v).applyMatrix4(h.world ? anchor.matrixWorld : ship.matrixWorld);
      const s = toScreen(tmp, camera, W, H);
      if (!s) { labels.show(h.lb, 0); continue; }
      const edge = sstep(safeLeft - 10, safeLeft + 70, s[0]) * (1 - sstep(safeBottom - 70, safeBottom, s[1])) * sstep(60, 100, s[1]) * (1 - sstep(W - 30, W, s[0]));
      labels.show(h.lb, clamp(a * 1.3, 0, 1) * edge, s[0], s[1], h.left || s[0] > W - (mobile ? 130 : 230));
    }
  }
  return { scene, camera, update, prepare, labels: hotFlat.map(h => h.lb) };
}

Object.assign(SLG, { buildShip });
})();
