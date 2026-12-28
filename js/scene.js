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
const { Labels, pause, calm, quiet } = SLG;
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
  const lite = lowPower || !!(navigator.connection && navigator.connection.saveData);
  const kind = { small: mobile0, lite };

  // The opening. Everything the first view needs is prepared out of sight; only then does the globe appear and move.
  const earth = await buildEarth(ctx);
  let prepared = false, shown = 0, drawn = 0, waiting = false, sharpening = false;
  Promise.all([warm(earth.scene, earth.camera), earth.load()]).then(() => { prepared = true; });

  // true once the graphics chip has finished everything it was asked to do so far
  const chipDone = async (limit = 3000) => {
    const gl = renderer.getContext(), sign = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), start = performance.now();
    gl.flush();
    while (sign && performance.now() - start < limit) {
      await pause();
      if (gl.clientWaitSync(sign, 0, 0) !== gl.TIMEOUT_EXPIRED) break;
    }
    gl.deleteSync(sign);
  };

  // The vessel is built in small steps while the visitor is in the sections before it, where no 3D is on screen.
  let ship = null, shipAsked = false, shipSoon = false;
  async function prepareShip() {
    if (shipAsked) return;
    shipAsked = true;
    const rest = () => calm(5000, () => shipSoon);                          // no waiting once the ship is about to be on screen
    await rest();
    const s = await buildShip(ctx);
    await rest();
    s.prepare();
    await warm(s.scene, s.camera);
    await rest();
    // Draw it twice where nobody sees it (sailing, and with the tanks lit), so that shadows, sea reflection and shaders
    // are ready before anyone scrolls there. Between the stories the canvas itself is hidden and can be used for this.
    for (const at of [1.5, 0]) {
      const hidden = !lastActive, rt = hidden ? null : new THREE.WebGLRenderTarget(64, 64), prev = renderer.getRenderTarget();
      s.update(10, 0, at, { x: 0, y: 0 }, W, H, mobile, false);
      if (hidden) { cur = 'ship'; applySize(false); }
      renderer.setRenderTarget(rt);
      renderer.render(s.scene, s.camera);
      renderer.setRenderTarget(prev);
      if (rt) rt.dispose();
      await pause();
    }
    labels.hideAll(s.labels);
    await chipDone(shipSoon ? 400 : 3000);
    ship = s;
    canvas.style.opacity = '';
  }

  // Sharpness per scene: the Earth is light to draw, so it keeps full resolution; the vessel (sea
  // reflections, shadows) is capped on built-in graphics chips so scrolling stays smooth.
  let W = 1, H = 1, mobile = false, lastActive = null, cur = 'earth', curPR = 0, lastY = -1;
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
    w = Math.max(1, w); h = Math.max(1, h); mobile = isMobile;
    if (w === W && h === H) return;                                         // a phone's address bar came or went: the picture stays as it is
    W = w; H = h;
    applySize(true);
  }

  function frame(dt, st) {
    const now = performance.now(), time = (now - t0) / 1000, active = st.active;
    if (st.y !== lastY) { lastY = st.y; quiet.moved = now; }
    if (!prepared) return;
    if (!shown) {
      // the first frames are the slow ones, so they are drawn before the globe is shown
      if (drawn < 3) {
        drawn++;
        earth.update(0, time, st.earthP, st.mouse, W, H, mobile, st.reduce);
        renderer.render(earth.scene, earth.camera);
        labels.hideAll(earth.labels);
      } else if (!waiting) {
        waiting = true;
        chipDone().then(() => { shown = performance.now(); earth.open(); if (onReady) onReady(); });
      }
      return;
    }
    if (!sharpening && now - shown > 4000) { sharpening = true; earth.sharpen(kind); }
    shipSoon = active === 'ship' || st.shipSoon;
    if (shipSoon || !active && st.nearShip) prepareShip();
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
      if (!ship) { canvas.style.opacity = '0'; return; }                    // fades in as soon as it is ready
      ship.update(dt, time, st.shipP, st.mouse, W, H, mobile, st.reduce);
      renderer.render(ship.scene, ship.camera);
    }
    // adaptive quality, per scene: if frames stay slow (11–30 fps), render fewer pixels; recover when fast
    // again. Very long gaps are the browser pausing a background tab, not slowness, so they are ignored.
    // Frames during the opening, or next to a big job, say nothing about the device either.
    if (now - shown < 7000 || now - quiet.worked < 1500) return;
    const raw = st.rawDt || dt, A = Q[cur], floor = cur === 'earth' ? 0.75 : 0.55;
    if (raw > 0.034 && raw < 0.09) { A.slow++; A.fast = 0; } else if (raw < 0.02) { A.fast++; A.slow = Math.max(0, A.slow - 1); }
    if (A.slow > 45 && A.q > floor) { A.q = Math.max(floor, A.q - 0.15); A.slow = 0; applySize(false); }
    else if (A.fast > 400 && A.q < 1) { A.q = Math.min(1, A.q + 0.15); A.fast = 0; applySize(false); }
  }

  return { resize, frame, renderer, get quality() { return Q[cur].q; }, gpu };
}

Object.assign(SLG, { createScene });
})();
