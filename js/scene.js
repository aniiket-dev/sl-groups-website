// ---------------------------------------------------------------------------
// SL Groups Marine Pvt. Ltd. 3D: renderer and per-frame controller. main.js works out which
// story is on screen from the scroll position and calls frame() every frame.
//   earth.js   the Earth (presence, routes, any port, India)
//   ship.js    the vessel at sea and alongside
//   shared.js  helpers for both, places.js  ports, offices and sea lanes
// ---------------------------------------------------------------------------
(() => {
'use strict';
const SLG = window.SLG;
const { Labels } = SLG;
const { buildEarth } = SLG;
const { buildShip } = SLG;

async function createScene({ canvas, labelsHost, onReady }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setClearColor(0x02050b, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;      // true, clear colours for the vessel's sky, sea and paint
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // what kind of graphics chip: software (no GPU), built-in (laptops, phones) or dedicated
  let gpu = '';
  try {
    const gl = renderer.getContext();
    gpu = String(gl.getParameter(gl.RENDERER) || '');          // Firefox reports the real chip here
    if (!gpu || /^WebKit/i.test(gpu)) { const ext = gl.getExtension('WEBGL_debug_renderer_info'); if (ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || ''); }
  } catch (e) { /* ignore */ }
  const lowPower = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  const mobile0 = Math.min(window.innerWidth, window.innerHeight) < 700;
  const integrated = mobile0 || /Intel|UHD|Iris|HD Graphics|Mali|Adreno|PowerVR|Vega \d|Radeon\(TM\) Graphics/i.test(gpu);
  const labels = new Labels(labelsHost);
  const ctx = { renderer, labels, mobile0, lowPower, integrated };

  // prepare shaders ahead of use (in parallel where the browser supports it; Firefox compiles them directly)
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
  const warm = (sc, cam) => (parallel ? renderer.compileAsync(sc, cam) : Promise.resolve().then(() => renderer.compile(sc, cam))).catch(() => {});
  const idle = (fn, timeout = 1500) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 250));

  const earth = buildEarth(ctx);
  warm(earth.scene, earth.camera);
  let ship = null;
  function ensureShip() {
    if (!ship) { ship = buildShip(ctx); ship.prepare(); }
    return ship;
  }
  const lite = lowPower || !!(navigator.connection && navigator.connection.saveData);
  earth.load({ small: mobile0, lite }, () => {
    onReady && onReady();
    // build the vessel scene in a quiet moment after the Earth is up, prepare its shaders, then draw it once
    // off-screen so its shadows and sea reflection are ready before anyone scrolls there
    setTimeout(() => idle(() => {
      ensureShip();
      warm(ship.scene, ship.camera).then(() => idle(() => {
        if (lastActive === 'ship') return;
        const rt = new THREE.WebGLRenderTarget(64, 64), prev = renderer.getRenderTarget();
        ship.update(0.016, 0, 0, { x: 0, y: 0 }, W, H, mobile, false);
        renderer.setRenderTarget(rt);
        renderer.render(ship.scene, ship.camera);
        renderer.setRenderTarget(prev);
        rt.dispose();
        labels.hideAll(ship.labels);   // the warm-up must not leave vessel labels on screen
      }));
    }), 1500);
  });

  // Sharpness per scene: the Earth is light to draw, so it keeps full resolution; the vessel (sea
  // reflections, shadows) is capped on built-in graphics chips so scrolling stays smooth.
  let W = 1, H = 1, mobile = false, lastActive = null, cur = 'earth', curPR = 0;
  const cap = { earth: lowPower ? 1 : 2, ship: lowPower ? 0.8 : integrated ? (mobile0 ? 1.75 : 1.5) : 2 };
  const Q = { earth: { q: 1, slow: 0, fast: 0 }, ship: { q: lowPower ? 0.8 : 1, slow: 0, fast: 0 } };
  const t0 = performance.now();

  function applySize(force) {
    const pr = Math.min(window.devicePixelRatio || 1, cap[cur]) * Q[cur].q;
    if (!force && Math.abs(pr - curPR) < 0.01) return;
    curPR = pr;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
  }
  function resize(w, h, isMobile) {
    W = Math.max(1, w); H = Math.max(1, h); mobile = isMobile;
    applySize(true);
  }

  function frame(dt, st) {
    const time = (performance.now() - t0) / 1000;
    const active = st.active;
    if (active !== lastActive) {
      if (active !== 'earth') labels.hideAll(earth.labels);
      if (active !== 'ship' && ship) labels.hideAll(ship.labels);
      lastActive = active;
    }
    if (!active) return;
    if (active !== cur) { cur = active; applySize(false); }
    if (active === 'earth') {
      earth.update(dt, time, st.earthP, st.mouse, W, H, mobile, st.reduce);
      renderer.render(earth.scene, earth.camera);
    } else {
      ensureShip().update(dt, time, st.shipP, st.mouse, W, H, mobile, st.reduce);
      renderer.render(ship.scene, ship.camera);
    }
    // adaptive quality, per scene: if frames stay slow (11–30 fps), render fewer pixels; recover when fast
    // again. Very long gaps are the browser pausing a background tab, not slowness, so they are ignored.
    const raw = st.rawDt || dt, A = Q[cur], floor = cur === 'earth' ? 0.75 : 0.55;
    if (raw > 0.034 && raw < 0.09) { A.slow++; A.fast = 0; } else if (raw < 0.02) { A.fast++; A.slow = Math.max(0, A.slow - 1); }
    if (A.slow > 45 && A.q > floor) { A.q = Math.max(floor, A.q - 0.15); A.slow = 0; applySize(false); }
    else if (A.fast > 400 && A.q < 1) { A.q = Math.min(1, A.q + 0.15); A.fast = 0; applySize(false); }
  }

  return { resize, frame, renderer, get quality() { return Q[cur].q; }, gpu };
}

Object.assign(SLG, { createScene });
})();
