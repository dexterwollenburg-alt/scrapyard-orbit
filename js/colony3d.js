// Scrapyard Orbit - a colony in 3D: the town on its planet's surface, seen from a raised, isometric camera.
// The ground fills the picture; day and night are a sun (and a moon) moving over it, so the shadows swing round.
// Built from simple flat-shaded shapes (like Emberhollow's world) and drawn at the game's own pixel size, then copied into
// the 160 x 200 picture so it keeps the chunky pixel look. Loaded only when a colony is first shown (three.js is big).
// Colony.draw paints the sky behind it and the labels on top; this file draws the ground, buildings, people and ships.
import * as THREE from '../lib/three.module.js';

const C3 = (() => {
  const H = 200; let PXU = 18; // picture height; pixels per tile (fitted to the picture's width, see size)
  const cv = document.createElement('canvas');
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, preserveDrawingBuffer: true }); } catch (e) { return null; }
  R.setPixelRatio(1); R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(0x000000, 0);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap; // hard-edged shadows suit the pixels
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const AZ = Math.PI / 4, EL = 0.6; // the camera looks from the street side, half way round the corner, a little above
  cam.position.set(Math.sin(AZ) * Math.cos(EL) * 40, Math.sin(EL) * 40, Math.cos(AZ) * Math.cos(EL) * 40); cam.lookAt(0, 0, 0);
  const hemi = new THREE.HemisphereLight(0xdcebff, 0x3a3050, 1.3), sun = new THREE.DirectionalLight(0xfff0d6, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.001; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 50 });
  scene.add(hemi, sun, sun.target);

  // ---- shapes ----
  const G = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    cone: new THREE.ConeGeometry(0.5, 1, 6), cone4: new THREE.ConeGeometry(0.5, 1, 4), plane: new THREE.PlaneGeometry(1, 1), dome: new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ball: new THREE.IcosahedronGeometry(0.5, 0),
    halfCyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, false, 0, Math.PI) };
  const MATS = {};
  // a flat material; glow > 0 makes it light up at night (windows, lamps, neon)
  function mat(col, glow = 0, extra) {
    const k = col + ':' + glow + (extra ? JSON.stringify(extra) : '');
    if (MATS[k]) return MATS[k];
    const m = new THREE.MeshLambertMaterial({ color: col, flatShading: true, ...(extra || {}) });
    if (glow) { m.emissive = new THREE.Color(col); m.userData.glow = glow; }
    return (MATS[k] = m);
  }
  function add(g, geo, col, x, y, z, sx, sy, sz, o = {}) {
    const m = new THREE.Mesh(G[geo], typeof col === 'string' ? mat(col, o.glow || 0, o.m) : col);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = o.shadow !== false; m.receiveShadow = true; g.add(m); return m;
  }
  const box = (g, col, x, y, z, w, h, d, o) => add(g, 'box', col, x, y + h / 2, z, w, h, d, o); // y = bottom
  let q = 1; const rng = seed => { q = seed * 9301 + 49297; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mixc = (a, b, f) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString();
  const PAL = { k: '#0b0d1a', g: '#3b4252', G: '#6b7387', w: '#c9d1e0', W: '#ffffff', o: '#f08a24', y: '#ffd34d', r: '#e2453c', R: '#8c2232', b: '#2a6fdb', B: '#173a7a', c: '#4fd6e8', p: '#9b5cff', P: '#4d2a8a', n: '#7a4a32', N: '#b5733f', l: '#3fbf5a', L: '#a6f06a', s: '#1d2135', m: '#2a3048', t: '#141826' };
  const GOOD = ['#b5733f', '#c8f0f0', '#a6f06a', '#f08a24', '#9b5cff', '#ffffff', '#4fd6e8', '#ffd34d', '#c9d1e0', '#ff6a4a'];

  // ---- static scenery is merged: every mesh of one material in a group becomes one mesh (one draw call) ----
  function bake(grp) {
    grp.updateMatrixWorld(true);
    const buckets = new Map(), dead = [];
    grp.traverse(m => {
      if (!m.isMesh || m.userData.keep || !m.material.visible) return;
      const key = m.material.uuid + (m.castShadow ? 's' : ''); let b = buckets.get(key); if (!b) buckets.set(key, (b = { mat: m.material, cast: m.castShadow, pos: [], nor: [] }));
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
      b.pos.push(g.attributes.position.array); b.nor.push(g.attributes.normal.array); g.dispose(); dead.push(m);
    });
    dead.forEach(m => m.parent.remove(m));
    const cat = list => { const n = list.reduce((a, x) => a + x.length, 0), out = new Float32Array(n); let o = 0; for (const x of list) { out.set(x, o); o += x.length; } return out; };
    for (const b of buckets.values()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(b.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat(b.nor), 3));
      const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = true; m.userData.baked = true; grp.add(m);
    }
  }
  // dispose what a baked group made when it is thrown away
  const drop = grp => { if (!grp) return; scene.remove(grp); grp.traverse(m => { if (m.isMesh && m.userData.baked) m.geometry.dispose(); }); };
  // ---- the ground: the planet's surface right out to the edges; a plaza and two crossing streets; the plots round them ----
  // plots sit in the four corners the streets make, the first ones close in, the later ones further out (not in a row)
  const NPLOT = 8, ROAD_Z = 0;
  const PLOTS = [[1.0, 1.0], [-1.0, -1.05], [-1.05, 1.1], [1.1, -1.0], [2.35, 1.35], [-1.4, 2.4], [-2.35, -1.35], [1.4, -2.4]];
  const plotAt = i => PLOTS[i];
  const plotX = i => PLOTS[i][0];
  const TOWN_R = 3.7, WALL_R = 3.98; // homes inside TOWN_R, the town wall round it, scenery outside
  let ground = null, town = null, ferry = null, groundKey = '';
  const KIND = ['scrap', 'ice', 'jungle', 'lava', 'dusk', 'ocean', 'crystal', 'storm', 'dead', 'dying'];
  const nearRoad = (x, z, m) => Math.abs(x) < m || Math.abs(z) < m;
  // the short drive from a plot to the nearer street: [x, z, w, d]
  function drive(i) { const [x, z] = PLOTS[i]; return Math.abs(z) < Math.abs(x) ? [x, z / 2 + Math.sign(z) * 0.1, 0.26, Math.abs(z) - 0.2] : [x / 2 + Math.sign(x) * 0.1, z, Math.abs(x) - 0.2, 0.26]; }
  function inPlot(x, z, m) { for (let i = 0; i < NPLOT; i++) { const [px, pz] = PLOTS[i]; if (Math.abs(x - px) < 0.45 + m && Math.abs(z - pz) < 0.45 + m) return true; const [dx, dz, dw, dd] = drive(i); if (Math.abs(x - dx) < dw / 2 + m && Math.abs(z - dz) < dd / 2 + m) return true; } return false; }
  function makeGround(p, L) {
    drop(ground);
    ground = new THREE.Group(); scene.add(ground);
    const kind = KIND[p % KIND.length], r = rng(p + 3), top = L.bands[1];
    R.setClearColor(new THREE.Color(top), 1);
    // the surface, with big flat patches of lighter and darker ground so it is not one flat colour
    const fl = new THREE.Mesh(G.plane, mat(top)); fl.rotation.x = -Math.PI / 2; fl.scale.set(90, 90, 1); fl.receiveShadow = true; ground.add(fl);
    const shades = [mixc(top, L.bands[0], 0.35), mixc(top, L.bands[2], 0.3), mixc(top, '#ffffff', 0.08), mixc(top, '#000000', 0.12)];
    for (let k = 0; k < 70; k++) { const s = 0.8 + r() * 2.6; add(ground, 'cyl6', shades[k % shades.length], (r() - 0.5) * 34, 0.001 + k * 0.00002, (r() - 0.5) * 34, s, 0.002, s * (0.5 + r() * 0.6), { ry: r() * 3, shadow: false }); }
    // scenery: the planet's own landscape, all round, but not in the town
    const spots = (n, fn) => { let k = 0, tries = 0; while (k < n && tries++ < n * 20) { const x = (r() - 0.5) * 22, z = (r() - 0.5) * 22; if (Math.hypot(x, z) < WALL_R + 0.3) continue; fn(x, z); k++; } };
    const rock = (x, z, s, col) => add(ground, 'ball', col, x, s * 0.3, z, s, s * 0.8, s, { ry: r() * 3 });
    if (kind === 'ice') spots(70, (x, z) => { const h = 0.3 + r() * 0.8; add(ground, 'cone', r() < 0.5 ? '#e8f6ff' : '#a8d0e8', x, h / 2, z, 0.3, h, 0.3, { ry: r() }); });
    else if (kind === 'jungle') spots(90, (x, z) => { const h = 0.4 + r() * 0.6; box(ground, '#5a3a22', x, 0, z, 0.08, h, 0.08); add(ground, 'ball', r() < 0.5 ? '#3f8f4a' : '#6fbf5a', x, h + 0.14, z, 0.55, 0.42, 0.55); });
    else if (kind === 'lava') { spots(40, (x, z) => rock(x, z, 0.3 + r() * 0.5, '#2a1515')); spots(24, (x, z) => box(ground, L.lava[Math.floor(r() * 2)], x, 0.003, z, 0.8 + r() * 1.2, 0.01, 0.08, { glow: 1.2, ry: r() * 3, shadow: false })); }
    else if (kind === 'ocean') { spots(7, (x, z) => { const s = 2 + r() * 3; add(ground, 'cyl6', '#e8d8a8', x, 0.002, z, s + 0.4, 0.004, s * 0.7 + 0.4, { shadow: false }); add(ground, 'cyl6', '#2a6a9a', x, 0.004, z, s, 0.006, s * 0.7, { shadow: false, glow: 0.05 }); }); spots(30, (x, z) => { box(ground, '#7a5a3a', x, 0, z, 0.07, 0.7, 0.07); add(ground, 'cone', '#3f8f4a', x, 0.72, z, 0.6, 0.2, 0.6); }); }
    else if (kind === 'crystal') spots(60, (x, z) => { const h = 0.4 + r() * 1.1; add(ground, 'cone', r() < 0.5 ? '#c8f0f0' : '#5ab0c8', x, h / 2, z, 0.25, h, 0.25, { glow: 0.3, rz: (r() - 0.5) * 0.5 }); });
    else if (kind === 'storm') spots(50, (x, z) => { const h = 0.5 + r() * 0.6; box(ground, '#6a7a8a', x, 0, z, 0.07, h, 0.07, { rz: 0.3 }); if (r() < 0.4) rock(x + 0.3, z, 0.4, '#4a5260'); });
    else if (kind === 'dead') { spots(40, (x, z) => rock(x, z, 0.3 + r() * 0.4, '#8a8478')); spots(14, (x, z) => { const s = 0.8 + r() * 1.4; add(ground, 'cyl', '#6a6458', x, 0.003, z, s, 0.004, s, { shadow: false }); add(ground, 'cyl', '#7a7468', x, 0.006, z, s * 0.7, 0.004, s * 0.7, { shadow: false }); }); }
    else if (kind === 'dying') spots(50, (x, z) => { const h = 0.4 + r() * 0.5; box(ground, '#3a2028', x, 0, z, 0.07, h, 0.07); box(ground, '#3a2028', x + 0.1, h * 0.6, z, 0.22, 0.05, 0.05, { rz: 0.6 }); });
    else spots(55, (x, z) => rock(x, z, 0.3 + r() * 0.6, mixc(L.bands[0], '#3b4252', 0.4))); // scrap heaps and dusk rock
    // finer detail everywhere outside the wall: craters, pebbles, cracks, boulders, wreckage, and each planet's own small things
    const dk = mixc(top, '#000000', 0.25), lt = mixc(top, '#ffffff', 0.18), stone = mixc(L.bands[2], '#3b4252', 0.3);
    spots(16, (x, z) => { const s = 0.5 + r() * 1.3; add(ground, 'cyl', dk, x, 0.004, z, s, 0.006, s * 0.8, { shadow: false }); add(ground, 'cyl', lt, x - s * 0.08, 0.006, z - s * 0.06, s * 0.72, 0.006, s * 0.55, { shadow: false }); add(ground, 'cyl', dk, x, 0.008, z, s * 0.55, 0.006, s * 0.42, { shadow: false }); });
    spots(260, (x, z) => { const s = 0.04 + r() * 0.07; box(ground, r() < 0.5 ? stone : dk, x, 0, z, s, s * 0.6, s, { ry: r() * 3, shadow: false }); });
    spots(40, (x, z) => box(ground, dk, x, 0.003, z, 0.4 + r() * 0.9, 0.004, 0.03, { ry: r() * 3, shadow: false }));
    spots(26, (x, z) => { const s = 0.15 + r() * 0.25; rock(x, z, s, stone); if (r() < 0.5) rock(x + s * 0.7, z + s * 0.3, s * 0.6, stone); });
    spots(10, (x, z) => { // old wreckage: hull plates half buried, a ribbed girder
      box(ground, '#6b7387', x, 0, z, 0.4, 0.05, 0.25, { rz: 0.3, ry: r() * 3 }); box(ground, '#3b4252', x + 0.2, 0, z + 0.1, 0.05, 0.22, 0.05, { rz: 0.5 }); box(ground, '#9aa3bd', x - 0.15, 0, z - 0.1, 0.18, 0.04, 0.12, { ry: r() * 3 }); });
    if (kind === 'ice') { spots(30, (x, z) => add(ground, 'cyl6', '#f4faff', x, 0.006, z, 0.6 + r() * 1.4, 0.01, 0.4 + r() * 0.8, { ry: r() * 3, shadow: false })); spots(12, (x, z) => add(ground, 'cyl6', '#8ac8e8', x, 0.008, z, 0.6 + r(), 0.01, 0.5 + r() * 0.5, { shadow: false, glow: 0.05 })); }
    if (kind === 'jungle') { spots(120, (x, z) => add(ground, 'ball', r() < 0.5 ? '#2f7a3a' : '#5aaa4a', x, 0.06, z, 0.18 + r() * 0.14, 0.14, 0.18 + r() * 0.14)); spots(60, (x, z) => box(ground, ['#ff6ad8', '#ffd34d', '#ffffff'][Math.floor(r() * 3)], x, 0, z, 0.04, 0.05, 0.04, { shadow: false })); }
    if (kind === 'lava') { spots(10, (x, z) => { const s = 0.6 + r() * 0.9; add(ground, 'cyl6', '#1a0c0c', x, 0.004, z, s + 0.2, 0.01, s * 0.7 + 0.2, { shadow: false }); add(ground, 'cyl6', L.lava[0], x, 0.008, z, s, 0.01, s * 0.7, { glow: 1.2, shadow: false }); }); spots(14, (x, z) => { add(ground, 'cone', '#2a1515', x, 0.15, z, 0.35, 0.3, 0.35); box(ground, L.lava[1], x, 0.28, z, 0.08, 0.03, 0.08, { glow: 1.4, shadow: false }); }); }
    if (kind === 'dusk') { spots(60, (x, z) => { const h = 0.1 + r() * 0.2; box(ground, '#c8a0e0', x, 0, z, 0.03, h, 0.03); add(ground, 'dome', r() < 0.5 ? '#9b5cff' : '#ff6ad8', x, h, z, 0.14, 0.08, 0.14, { glow: 0.6 }); }); }
    if (kind === 'ocean') { spots(70, (x, z) => box(ground, '#5a8a5a', x, 0, z, 0.02, 0.12 + r() * 0.12, 0.02, { rz: (r() - 0.5) * 0.4, shadow: false })); spots(30, (x, z) => add(ground, 'dome', '#f0e0d0', x, 0, z, 0.06, 0.04, 0.06)); }
    if (kind === 'crystal') spots(70, (x, z) => { for (let k = 0; k < 3; k++) { const h = 0.08 + r() * 0.2; add(ground, 'cone', r() < 0.5 ? '#c8f0f0' : '#9ad8f0', x + (r() - 0.5) * 0.15, h / 2, z + (r() - 0.5) * 0.15, 0.07, h, 0.07, { glow: 0.3, rz: (r() - 0.5) * 0.6 }); } });
    if (kind === 'storm') { spots(30, (x, z) => box(ground, mixc(top, '#ffffff', 0.15), x, 0.004, z, 1.2 + r() * 1.5, 0.006, 0.08, { ry: 0.6, shadow: false })); spots(20, (x, z) => { box(ground, '#3b4252', x, 0, z, 0.03, 0.5, 0.03); box(ground, '#ffe066', x, 0.5, z, 0.04, 0.04, 0.04, { glow: 1, shadow: false }); }); }
    if (kind === 'dead') spots(24, (x, z) => { const ry = r() * 3; for (let k = 0; k < 4; k++) box(ground, '#ece4d4', x + Math.cos(ry) * k * 0.08, 0, z - Math.sin(ry) * k * 0.08, 0.025, 0.12 - k * 0.015, 0.14, { ry, rx: 0.3 }); });
    if (kind === 'dying') spots(40, (x, z) => { box(ground, '#2a1818', x, 0, z, 0.03, 0.16, 0.03); box(ground, '#ffb050', x, 0.005, z + 0.05, 0.05, 0.01, 0.05, { glow: 0.8, shadow: false }); });
    if (kind === 'scrap') spots(26, (x, z) => { const s = 0.2 + r() * 0.3; add(ground, 'cone', ['#6b7387', '#8a7a6a', '#b5733f'][Math.floor(r() * 3)], x, s / 2, z, s * 1.6, s, s * 1.4, { ry: r() * 3 }); box(ground, '#9aa3bd', x, s * 0.5, z, 0.25, 0.03, 0.05, { rz: 0.5, ry: r() * 3 }); });
    bake(ground);
    // plot hit boxes (invisible), for taps
    hits.length = 0;
    for (let i = 0; i < NPLOT; i++) { const m = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ visible: false })); m.position.set(PLOTS[i][0], 0.6, PLOTS[i][1]); m.scale.set(0.98, 1.3, 0.98); m.userData.plot = i; ground.add(m); hits.push(m); }
  }
  // the streets, the plaza, lamps, the plots' paving and drives: only once there is a town
  function makeTown(p, L) {
    drop(town); if (ferry) scene.remove(ferry);
    town = new THREE.Group(); scene.add(town);
    const top = L.bands[1], pave = mixc(top, '#3b4252', 0.55), RL = TOWN_R - 0.2, st = styleOf(p);
    for (const [w, d] of [[RL * 2, 0.5], [0.5, RL * 2]]) { box(town, '#2a2e3c', 0, 0, 0, w, 0.02, d, { shadow: false }); }
    // the streets stop at the edge of town in a round turning space: nobody drives off-world, ships do that
    for (const [x, z] of [[RL, 0], [-RL, 0], [0, RL], [0, -RL]]) { add(town, 'cyl', '#2a2e3c', x, 0.01, z, 0.8, 0.02, 0.8, { shadow: false }); add(town, 'cyl', st.glow, x, 0.022, z, 0.2, 0.006, 0.2, { glow: 0.8, shadow: false }); }
    for (let a = -RL + 0.3; a < RL; a += 0.6) { if (Math.abs(a) < 0.8) continue; box(town, '#8a8f9e', a, 0.02, 0, 0.25, 0.005, 0.04, { shadow: false }); box(town, '#8a8f9e', 0, 0.02, a, 0.04, 0.005, 0.25, { shadow: false }); }
    add(town, 'cyl', pave, 0, 0.012, 0, 1.4, 0.03, 1.4, { shadow: false }); add(town, 'cyl', '#555b6e', 0, 0.02, 0, 0.6, 0.02, 0.6, { shadow: false });
    // the plaza is the town's landing field: a glowing ring, four light posts; a passenger shuttle lands now and then
    add(town, 'cyl', st.glow, 0, 0.026, 0, 0.95, 0.006, 0.95, { glow: 0.8, shadow: false }); add(town, 'cyl', '#555b6e', 0, 0.03, 0, 0.88, 0.006, 0.88, { shadow: false });
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62; box(town, st.trim, x, 0, z, 0.04, 0.22, 0.04); box(town, st.glow, x, 0.22, z, 0.06, 0.05, 0.06, { glow: 1.3, shadow: false }); }
    ferry = shuttle(scene, st, 1.25);
    for (let i = 0; i < NPLOT; i++) { const [x, z] = PLOTS[i], [dx, dz, dw, dd] = drive(i); box(town, pave, x, 0, z, 0.94, 0.025, 0.94, { shadow: false }); box(town, pave, dx, 0, dz, dw, 0.022, dd, { shadow: false }); }
    // street lamps along both streets
    for (let a = -RL + 0.5; a < RL; a += 1.3) {
      if (Math.abs(a) < 0.9) continue;
      for (const [x, z] of [[a, a > 0 ? 0.36 : -0.36], [a > 0 ? -0.36 : 0.36, a]]) { if (inPlot(x, z, 0.05)) continue; box(town, '#3b4252', x, 0, z, 0.03, 0.42, 0.03); box(town, '#fff3c4', x, 0.42, z, 0.07, 0.04, 0.07, { glow: 1.4, shadow: false }); }
    }
    // the town wall: panels between towers, all the way round; lights on the towers; the streets end at gates
    const NW = 20, pts = Array.from({ length: NW }, (_, k) => { const a = (k + 0.5) / NW * Math.PI * 2; return [Math.cos(a) * WALL_R, Math.sin(a) * WALL_R]; });
    const wallC = mixc(st.wall, st.trim, 0.35);
    for (let k = 0; k < NW; k++) {
      const [x0, z0] = pts[k], [x1, z1] = pts[(k + 1) % NW], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0);
      const gate = Math.abs(mx) < 0.5 || Math.abs(mz) < 0.5; // a street meets the wall here
      if (gate) { for (const s of [-1, 1]) box(town, wallC, mx + Math.cos(ry) * s * len * 0.38, 0, mz - Math.sin(ry) * s * len * 0.38, len * 0.24, 0.3, 0.1, { ry }); box(town, st.trim, mx, 0.3, mz, len, 0.06, 0.12, { ry }); box(town, st.glow, mx, 0.25, mz, len * 0.5, 0.025, 0.13, { ry, glow: 1, shadow: false }); }
      else { box(town, wallC, mx, 0, mz, len + 0.02, 0.26, 0.09, { ry }); box(town, st.trim, mx, 0.26, mz, len + 0.04, 0.03, 0.12, { ry }); box(town, st.glow, mx, 0.12, mz, len * 0.7, 0.02, 0.095, { ry, glow: 0.7, shadow: false }); }
      const tp = hull(town, { ...st, stilts: false }, x0, 0, z0, 0.2, 0.42, 0.2); roof(town, st, x0, tp, z0, 0.2, 0.2);
      if (k % 2 === 0) box(town, st.glow, x0, tp + 0.02, z0, 0.05, 0.05, 0.05, { glow: 1.4, shadow: false });
    }
    bake(town);
  }
  const hits = [];
  // ---- buildings: one group per plot, rebuilt when its type, level or state changes ----
  const plots = Array.from({ length: NPLOT }, () => ({ key: '', g: null, anim: null }));
  function windows(g, n, y0, z, w, col = '#ffd34d') { for (let k = 0; k < n; k++) box(g, col, -w / 2 + (k + 0.5) * w / n, y0, z, 0.07, 0.08, 0.02, { glow: 1, shadow: false }); }
  function lattice(g, h, w, col) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = box(g, col, a * w / 2, 0, b * w / 2, 0.04, h, 0.04); m.rotation.set(b * 0.08, 0, -a * 0.08); } for (let y = 0.2; y < h; y += 0.25) { box(g, col, 0, y, w / 2 - y * 0.04, w - y * 0.08, 0.03, 0.03); box(g, col, w / 2 - y * 0.04, y, 0, 0.03, 0.03, w - y * 0.08); } }
  function tug(g) { const s = new THREE.Group(); box(s, '#6b7387', 0, 0, 0, 0.32, 0.14, 0.2); box(s, '#4fd6e8', 0.12, 0.06, 0, 0.08, 0.06, 0.12, { glow: 0.4 }); box(s, '#f08a24', -0.17, 0.03, 0, 0.04, 0.06, 0.1, { glow: 1 }); g.add(s); return s; }
  // ---- architecture: each kind of planet has its own style of building (shape, roof, walls, lights); every building and
  // home there is made from the same kit, so a town looks of a piece, while each building keeps its own silhouette ----
  const STYLE = {
    scrap:   { body: 'box',   roof: 'flat',  wall: '#b8aa98', wall2: '#d0803a', trim: '#5a5048', glow: '#f08a24', glass: '#7ec8d8', note: 'salvage plates, hazard stripes, pipes' },
    ice:     { body: 'hex',   roof: 'dome',  wall: '#e8f0f8', wall2: '#b8d0e0', trim: '#6a8aa8', glow: '#4fd6e8', glass: '#a8e8ff', note: 'white insulated hex pods' },
    jungle:  { body: 'cyl',   roof: 'leaf',  wall: '#d8d0b0', wall2: '#8ab070', trim: '#4a6a3a', glow: '#a6f06a', glass: '#80e0a0', note: 'bio-shells under leaf canopies' },
    lava:    { body: 'frust', roof: 'slope', wall: '#3a3438', wall2: '#5a4a48', trim: '#1e1a1e', glow: '#ff7a2a', glass: '#ffb060', note: 'heat-shielded basalt wedges with vents' },
    dusk:    { body: 'cyl',   roof: 'spire', wall: '#5a3a7a', wall2: '#8a5aaa', trim: '#2a1a40', glow: '#ff6ad8', glass: '#c8a0ff', note: 'sleek violet towers and spires' },
    ocean:   { body: 'cyl',   roof: 'flatr', wall: '#e8ecef', wall2: '#5ab0b8', trim: '#3a5a68', glow: '#5af0e0', glass: '#90d8f0', stilts: true, note: 'white pods on stilts' },
    crystal: { body: 'prism', roof: 'facet', wall: '#d8e8f0', wall2: '#8ac8d8', trim: '#4a6a80', glow: '#9af0ff', glass: '#c8f8ff', note: 'faceted prisms, glass tips' },
    storm:   { body: 'hex',   roof: 'rod',   wall: '#6a7480', wall2: '#ffd34d', trim: '#3a4048', glow: '#ffe066', glass: '#c0d8ff', note: 'low armoured bunkers with lightning rods' },
    dead:    { body: 'box',   roof: 'flat',  wall: '#d8d0c0', wall2: '#a8a090', trim: '#6a6458', glow: '#7ae8d0', glass: '#a0c8c0', note: 'pale monoliths' },
    dying:   { body: 'frust', roof: 'spire', wall: '#5a3030', wall2: '#8a4a3a', trim: '#2a1818', glow: '#ffb050', glass: '#ffc890', note: 'warm red shelters with heater beacons' },
  };
  G.frust = new THREE.CylinderGeometry(0.36, 0.5, 1, 4, 1); G.prism = new THREE.CylinderGeometry(0.5, 0.5, 1, 5); G.hexf = new THREE.CylinderGeometry(0.42, 0.5, 1, 6);
  const styleOf = p => STYLE[KIND[p % KIND.length]];
  // the body of a building: w x h x d, standing at y0, in the planet's shape; a glowing band round its foot; returns its top
  function hull(g, st, x, y0, z, w, h, d, col) {
    col = col || st.wall;
    if (st.stilts && y0 === 0) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, st.trim, x + a * w * 0.32, 0, z + b * d * 0.32, 0.035, 0.12, 0.035); y0 = 0.12; }
    const shape = { box: 'box', hex: 'cyl6', cyl: 'cyl', frust: 'frust', prism: 'prism' }[st.body];
    const s = st.body === 'frust' ? 1.414 : 1, ry = st.body === 'frust' ? Math.PI / 4 : st.body === 'prism' ? Math.PI / 10 : 0;
    add(g, shape, col, x, y0 + h / 2, z, w * s, h, d * s, { ry });
    add(g, shape, st.glow, x, y0 + 0.02, z, w * s * 1.04, 0.025, d * s * 1.04, { ry, glow: 0.9, shadow: false });
    if (h > 0.3 && st.body !== 'frust') add(g, shape, st.wall2, x, y0 + h * 0.62, z, w * s * 1.02, 0.04, d * s * 1.02, { ry, shadow: false });
    return y0 + h;
  }
  // the roof that goes on a hull of width w at height y
  function roof(g, st, x, y, z, w, d) {
    const r = st.roof;
    if (r === 'flat') { box(g, st.trim, x, y, z, w * 1.04, 0.035, d * 1.04); box(g, st.wall2, x - w * 0.2, y + 0.035, z - d * 0.15, w * 0.25, 0.06, d * 0.25); box(g, st.trim, x + w * 0.28, y, z - d * 0.2, 0.025, 0.18, 0.025); }
    else if (r === 'flatr') { add(g, 'cyl', st.wall2, x, y + 0.02, z, w * 1.08, 0.04, d * 1.08); add(g, 'cyl', st.trim, x, y + 0.05, z, w * 0.4, 0.03, d * 0.4); }
    else if (r === 'dome') add(g, 'dome', st.glass, x, y, z, w * 0.96, Math.min(w, d) * 0.7, d * 0.96, { m: { transparent: true, opacity: 0.85 } });
    else if (r === 'leaf') { add(g, 'cone', st.wall2, x, y + 0.06, z, w * 1.35, 0.12, d * 1.35); add(g, 'ball', '#3f8f4a', x, y + 0.13, z, w * 0.4, 0.08, d * 0.4); }
    else if (r === 'slope') { add(g, 'frust', st.trim, x, y + 0.06, z, w * 1.0, 0.12, d * 1.0, { ry: Math.PI / 4 }); box(g, st.glow, x, y + 0.12, z, w * 0.3, 0.03, 0.03, { glow: 1.3, shadow: false }); }
    else if (r === 'spire') { const h = 0.18 + w * 0.4; add(g, 'cone', st.wall2, x, y + h / 2, z, w * 0.7, h, d * 0.7); box(g, st.glow, x, y + h, z, 0.04, 0.04, 0.04, { glow: 1.4, shadow: false }); }
    else if (r === 'facet') { const h = 0.14 + w * 0.35; add(g, 'cone', st.glass, x, y + h / 2, z, w * 0.9, h, d * 0.9, { glow: 0.35, ry: Math.PI / 10 }); }
    else if (r === 'rod') { add(g, 'cyl6', st.trim, x, y + 0.02, z, w * 0.9, 0.04, d * 0.9); box(g, st.trim, x + w * 0.2, y, z, 0.02, 0.28, 0.02); box(g, st.glow, x + w * 0.2, y + 0.28, z, 0.035, 0.035, 0.035, { glow: 1.4, shadow: false }); }
  }
  // a lit window on the front face of a hull of depth d
  const win = (g, st, x, y, z, w = 0.07, h = 0.06, col) => box(g, col || st.glass, x, y, z, w, h, 0.012, { glow: 1, shadow: false });
  const door = (g, st, x, y0, z) => { box(g, st.trim, x, y0, z, 0.09, 0.13, 0.012, { shadow: false }); box(g, st.glow, x, y0 + 0.13, z, 0.1, 0.015, 0.014, { glow: 1, shadow: false }); };
  // a passenger shuttle (also the one that lands in the plaza)
  function shuttle(g, st, s = 1) {
    const h = new THREE.Group(); g.add(h); h.scale.setScalar(s);
    box(h, '#dfe6f2', 0, 0, 0, 0.5, 0.12, 0.24); box(h, '#dfe6f2', 0.06, 0.12, 0, 0.3, 0.07, 0.18); box(h, st.glow, 0, 0.06, 0.121, 0.44, 0.025, 0.01, { glow: 1, shadow: false });
    box(h, '#4fd6e8', 0.22, 0.08, 0, 0.08, 0.06, 0.16, { glow: 0.4 }); box(h, '#9aa3bd', -0.04, 0.03, 0.2, 0.2, 0.02, 0.18); box(h, '#9aa3bd', -0.04, 0.03, -0.2, 0.2, 0.02, 0.18);
    for (const zz of [-0.07, 0.07]) box(h, '#3b4252', -0.27, 0.02, zz, 0.06, 0.08, 0.08);
    const fl = new THREE.Group(); h.add(fl); for (const zz of [-0.07, 0.07]) box(fl, '#ffd34d', -0.32, 0.03, zz, 0.06, 0.06, 0.06, { glow: 1.6, shadow: false });
    for (const [a, b] of [[-0.15, -0.09], [-0.15, 0.09], [0.15, -0.09], [0.15, 0.09]]) box(h, '#3b4252', a, -0.06, b, 0.02, 0.06, 0.02);
    h.userData.flame = fl; return h;
  }
  function build(id, l, i, p) {
    const g = new THREE.Group(), st = styleOf(p); let anim = null;
    const plat = () => add(g, st.body === 'box' || st.body === 'frust' ? 'box' : st.body === 'prism' ? 'prism' : 'cyl6', st.trim, 0, 0.02, 0, 0.86, 0.04, 0.86, { ry: st.body === 'frust' ? Math.PI / 4 : 0 });
    if (id === 'pad') { // a landing pad: a glowing ring, landing lights and a little control tower; a tug comes and goes
      plat(); add(g, 'cyl', st.glow, 0.05, 0.045, 0.05, 0.56, 0.01, 0.56, { glow: 0.8, shadow: false }); add(g, 'cyl', st.trim, 0.05, 0.05, 0.05, 0.46, 0.01, 0.46, { shadow: false });
      const top = hull(g, st, -0.3, 0.04, -0.3, 0.2, 0.3, 0.2); roof(g, st, -0.3, top, -0.3, 0.2, 0.2); win(g, st, -0.3, top - 0.1, -0.19);
      const lights = [[0.38, 0.38], [-0.28, 0.38], [0.38, -0.28]].map(([a, b], k) => box(g, k ? st.glow : '#e2453c', a, 0.04, b, 0.05, 0.04, 0.05, { glow: 1.2 }));
      const sh = tug(g);
      anim = t => { lights.forEach((m, k) => { m.visible = Math.floor(t * 2 + k * 0.7) % 3 !== 0; }); const k = (t + i * 7) % 24; let y = null; if (k < 4) y = (1 - k / 4) ** 2 * 4; else if (k < 14) y = 0; else if (k < 18) y = ((k - 14) / 4) ** 2 * 4; sh.visible = y !== null; if (y !== null) sh.position.set(0.05, 0.16 + y, 0.05); };
    }
    if (id === 'dome') { // habitat: a wide hull under a big glass bubble, more pods and tubes as it grows
      plat(); const w = 0.5 + 0.04 * l, top = hull(g, st, 0, 0.04, 0.02, w, 0.18, w);
      const r = 0.42 + 0.06 * l; add(g, 'dome', st.glass, 0, top, 0.02, r, r * 0.85, r, { m: { transparent: true, opacity: 0.75 } });
      add(g, 'ball', '#6fbf5a', 0.05, top + 0.06, -0.02, 0.18, 0.14, 0.18); door(g, st, 0, 0.04, 0.02 + w / 2 + 0.01); win(g, st, -0.15, 0.12, 0.02 + w / 2 + 0.01); win(g, st, 0.15, 0.12, 0.02 + w / 2 + 0.01);
      const pods = [[0.3, -0.3], [-0.3, -0.3], [-0.32, 0.28]];
      for (let k = 0; k < Math.min(3, l - 1); k++) { const [a, b] = pods[k], tp = hull(g, st, a, 0.04, b, 0.2, 0.14, 0.2); roof(g, st, a, tp, b, 0.2, 0.2); box(g, st.wall2, a / 2, 0.08, b / 2, Math.abs(a) * 0.9 + 0.04, 0.05, 0.05, { ry: Math.atan2(-b, a) }); }
      if (l >= 4) { box(g, st.trim, 0, top + r * 0.85, 0.02, 0.025, 0.2, 0.025); const lt = box(g, st.glow, 0, top + r * 0.85 + 0.2, 0.02, 0.05, 0.05, 0.05, { glow: 1.4 }); anim = t => { lt.visible = Math.floor(t + i) % 2 === 0; }; }
    }
    if (id === 'farm') { // hydro farm: a long glass greenhouse over glowing grow racks, and a water tank
      plat(); const len = 0.55 + l * 0.05;
      for (let k = 0; k < 3; k++) box(g, '#3fbf5a', -0.1, 0.04, -0.2 + k * 0.17, len - 0.08, 0.05, 0.08, { shadow: false });
      for (let k = 0; k < 3; k++) box(g, '#c070ff', -0.1, 0.16, -0.2 + k * 0.17, len - 0.1, 0.012, 0.03, { glow: 1, shadow: false });
      add(g, 'halfCyl', st.glass, -0.1, 0.04, 0, 0.6, len, 0.6, { rz: Math.PI / 2, rx: 0, m: { transparent: true, opacity: 0.55 } }).rotation.set(0, Math.PI / 2, Math.PI / 2);
      const th = 0.35 + l * 0.08, tp = hull(g, { ...st, body: 'cyl', stilts: false }, 0.32, 0.04, -0.3, 0.18, th, 0.18); roof(g, st, 0.32, tp, -0.3, 0.18, 0.18);
      box(g, st.wall2, 0.32, 0.04, -0.06, 0.04, 0.04, 0.3, { shadow: false });
    }
    if (id === 'mine') { // extractor: a drill derrick over the shaft, a machine house and a hopper of the planet's good
      plat(); const h = 0.75 + l * 0.15, col = GOOD[p % GOOD.length];
      box(g, '#0b0d1a', 0.08, 0.04, 0.05, 0.3, 0.01, 0.3, { shadow: false }); const lat = new THREE.Group(); lat.position.set(0.08, 0.04, 0.05); g.add(lat); lattice(lat, h, 0.42, st.trim);
      box(lat, st.wall2, 0, h, 0, 0.22, 0.08, 0.22); const lt = box(lat, st.glow, 0, h + 0.08, 0, 0.05, 0.05, 0.05, { glow: 1.4 });
      const drill = box(lat, '#c9d1e0', 0, 0.05, 0, 0.08, 0.3, 0.08); add(drill, 'cone', '#6b7387', 0, -0.6, 0, 1.4, 0.5, 1.4, { rx: Math.PI });
      const tp = hull(g, st, -0.28, 0.04, -0.25, 0.26, 0.22, 0.26); roof(g, st, -0.28, tp, -0.25, 0.26, 0.26); win(g, st, -0.28, 0.16, -0.11);
      box(g, st.trim, 0.32, 0.04, 0.32, 0.2, 0.1, 0.16); box(g, col, 0.32, 0.14, 0.32, 0.16, 0.04, 0.12, { glow: 0.4 });
      anim = t => { lt.visible = Math.floor(t * 1.2 + i) % 2 === 0; drill.position.y = 0.05 + (Math.sin(t * 1.3 + i) + 1) / 2 * (h - 0.45); drill.rotation.y = t * 4; };
    }
    if (id === 'post') { // trading post: a market hall with a hologram sign and crates
      plat(); const tp = hull(g, st, 0, 0.04, -0.08, 0.7, 0.3 + 0.03 * l, 0.48); roof(g, st, 0, tp, -0.08, 0.7, 0.48);
      box(g, st.wall2, 0, 0.26, 0.2, 0.72, 0.025, 0.14, { rx: 0.3 }); door(g, st, 0, 0.04, 0.17); win(g, st, -0.22, 0.16, 0.17, 0.12); win(g, st, 0.22, 0.16, 0.17, 0.12);
      for (let k = 0; k < Math.min(4, l + 1); k++) box(g, k % 2 ? '#7a4a32' : '#b5733f', -0.34 + (k % 2) * 0.68, 0.04 + Math.floor(k / 2) * 0.1, 0.33, 0.1, 0.1, 0.1);
      const holo = new THREE.Group(); holo.position.set(0, tp + 0.22, -0.08); g.add(holo); box(holo, st.glow, 0, 0, 0, 0.16, 0.16, 0.02, { glow: 1.2, shadow: false }); box(holo, '#ffffff', 0, 0.04, 0.012, 0.06, 0.06, 0.01, { glow: 1, shadow: false });
      anim = t => { holo.rotation.y = t * 1.2; holo.position.y = tp + 0.22 + Math.sin(t * 2 + i) * 0.03; };
    }
    if (id === 'cantina') { // cantina: round windows, a neon cup sign on the roof
      plat(); const tp = hull(g, st, 0, 0.04, 0, 0.66, 0.38 + l * 0.06, 0.56); roof(g, st, 0, tp, 0, 0.66, 0.56);
      door(g, st, 0, 0.04, 0.29); for (const a of [-0.2, 0.2]) add(g, 'cyl', '#ff6ad8', a, tp * 0.55, 0.285, 0.1, 0.02, 0.1, { rx: Math.PI / 2, glow: 1, shadow: false });
      const sign = new THREE.Group(); g.add(sign); sign.position.set(0, tp * 0.82, 0.3);
      box(sign, '#0b0d1a', 0, 0, 0, 0.46, 0.18, 0.03); const cup = box(sign, '#9b5cff', -0.05, 0.04, 0.02, 0.16, 0.09, 0.02, { glow: 1.3 }); const steam = box(sign, '#ff6ad8', 0.11, 0.1, 0.02, 0.04, 0.05, 0.02, { glow: 1.3 });
      anim = t => { const on = Math.floor(t * 9 + i) % 17 !== 0; cup.visible = on; steam.visible = on; steam.position.x = 0.09 + (Math.floor(t * 2) % 2) * 0.05; };
    }
    if (id === 'sun') { // sun field: mirror panels that follow the sun, a little power hut
      plat(); const rows = l >= 3 ? 2 : 1, n = Math.min(4, 2 + Math.ceil(l / 2)), panels = [];
      for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
        const x = -0.3 + k * 0.6 / (n - 1), z = rows > 1 ? (r ? -0.22 : 0.16) : 0.05;
        box(g, st.trim, x, 0.04, z, 0.03, 0.16, 0.03);
        const pn = new THREE.Group(); pn.position.set(x, 0.22, z); g.add(pn); box(pn, '#173a7a', 0, 0, 0, 0.15, 0.02, 0.28); box(pn, st.glass, 0, 0.021, 0, 0.12, 0.004, 0.24, { glow: 0.3, shadow: false }); panels.push(pn);
      }
      const tp = hull(g, st, 0.33, 0.04, 0.33, 0.14, 0.14, 0.14); box(g, st.glow, 0.33, tp, 0.33, 0.04, 0.04, 0.04, { glow: 1.2, shadow: false });
      anim = (t, s) => panels.forEach(pn => { pn.rotation.z = s.up ? (s.a - 0.5) * 1.6 : 0; });
    }
    if (id === 'store') { // warehouse: the biggest hull in town, a lit rolling door, stacked crates
      plat(); const tp = hull(g, st, 0, 0.04, -0.06, 0.8, 0.36 + l * 0.05, 0.56); roof(g, st, 0, tp, -0.06, 0.8, 0.56);
      box(g, st.trim, 0, 0.04, 0.225, 0.34, 0.26, 0.012, { shadow: false }); for (let y = 0.08; y < 0.3; y += 0.05) box(g, st.wall2, 0, y, 0.233, 0.32, 0.012, 0.006, { shadow: false });
      const lamp = box(g, st.glow, 0, 0.33, 0.235, 0.1, 0.025, 0.02, { glow: 1.3, shadow: false });
      for (let k = 0; k < l; k++) box(g, k % 3 ? '#7a4a32' : st.wall2, k % 2 ? 0.34 : -0.34, 0.04 + Math.floor(k / 2) * 0.11, 0.34, 0.11, 0.11, 0.11);
      anim = t => { lamp.visible = Math.floor(t * 0.5 + i) % 2 === 0; };
    }
    if (id === 'hub') { // freight port: a launch tower and a pad; little freighters lift off and come back
      plat(); const th = 0.9 + l * 0.12;
      add(g, 'cyl', st.glow, -0.1, 0.045, 0.08, 0.5, 0.01, 0.5, { glow: 0.8, shadow: false }); add(g, 'cyl', st.trim, -0.1, 0.05, 0.08, 0.42, 0.01, 0.42, { shadow: false });
      const tp = hull(g, st, 0.3, 0.04, -0.25, 0.18, th, 0.18); roof(g, st, 0.3, tp, -0.25, 0.18, 0.18);
      for (let y = 0.2; y < th; y += 0.22) box(g, st.wall2, 0.13, y, -0.25, 0.16, 0.025, 0.03); const lt = box(g, '#e2453c', 0.3, tp + 0.02, -0.12, 0.05, 0.05, 0.05, { glow: 1.3 });
      const sh = new THREE.Group(); g.add(sh); box(sh, '#9aa3bd', 0, 0, 0, 0.34, 0.15, 0.22); box(sh, st.glow, 0, 0.06, 0.111, 0.3, 0.03, 0.01, { glow: 0.6 }); box(sh, '#4fd6e8', 0.14, 0.09, 0, 0.06, 0.05, 0.14, { glow: 0.4 });
      const fl = box(sh, '#ffd34d', 0, -0.08, 0, 0.12, 0.08, 0.12, { glow: 1.6, shadow: false });
      if (l >= 2) box(g, '#7a4a32', -0.38, 0.04, -0.34, 0.11, 0.11, 0.11); if (l >= 4) box(g, st.wall2, -0.38, 0.04, 0.36, 0.11, 0.11, 0.11);
      anim = t => { lt.visible = Math.floor(t * 1.3 + i) % 2 === 0; const k = (t * 0.8 + i * 3) % 14; let y = null; if (k < 6) y = 0; else if (k < 8) y = ((k - 6) / 2) ** 2 * 5; else if (k >= 11) y = (1 - (k - 11) / 3) ** 2 * 5; sh.visible = y !== null; fl.visible = y > 0.01; if (y !== null) sh.position.set(-0.1, 0.13 + y, 0.08); };
    }
    return { g, anim };
  }
  // the yellow frame round the chosen plot, and the blinking + on empty ones
  const frame = new THREE.Group(); scene.add(frame);
  for (const [x, z, w, d] of [[0, -0.49, 1, 0.04], [0, 0.49, 1, 0.04], [-0.49, 0, 0.04, 1], [0.49, 0, 0.04, 1]]) box(frame, '#ffd34d', x, 0.03, z, w, 0.04, d, { glow: 1, shadow: false });
  const pluses = Array.from({ length: NPLOT }, () => { const g = new THREE.Group(); box(g, '#c9d1e0', 0, 0.05, 0, 0.36, 0.05, 0.08, { glow: 0.3 }); box(g, '#c9d1e0', 0, 0.05, 0, 0.08, 0.05, 0.36, { glow: 0.3 }); scene.add(g); return g; });

  // ---- people: little colonists walking the streets; homes and habitats fill in round the buildings as the town grows ----
  const SKIN = ['#f2c9a0', '#d9a066', '#a86b3c', '#6b4226', '#ffd9b8'], SUIT = ['#f08a24', '#ffd34d', '#2a6fdb', '#3fbf5a', '#c9d1e0', '#9b5cff', '#e2453c', '#4fd6e8'];
  const walkers = []; let walkN = -1, homeN = -1, homesG = null, homeSpots = null;
  function setWalkers(n) {
    if (n === walkN) return; walkN = n;
    walkers.forEach(w => scene.remove(w.g)); walkers.length = 0;
    for (let j = 0; j < n; j++) { const g = new THREE.Group(); box(g, SUIT[(j * 5) % SUIT.length], 0, 0, 0, 0.08, 0.12, 0.06); box(g, SKIN[(j * 3) % SKIN.length], 0, 0.12, 0, 0.07, 0.07, 0.07); scene.add(g); walkers.push({ g, j }); }
  }
  // every free spot in town, nearest the plaza first (with a little shuffle so it grows in clumps, not rings)
  function spotsFor(p) {
    const r = rng(p * 7 + 1), out = [];
    for (let gx = -TOWN_R; gx <= TOWN_R; gx += 0.4) for (let gz = -TOWN_R; gz <= TOWN_R; gz += 0.4) {
      const x = gx + (r() - 0.5) * 0.08, z = gz + (r() - 0.5) * 0.08, d = Math.hypot(x, z);
      if (d > TOWN_R || d < 0.9 || nearRoad(x, z, 0.42) || inPlot(x, z, 0.16)) continue;
      out.push({ x, z, k: d * (0.8 + r() * 0.4), t: r(), c: r(), u: r(), v: r(), ry: Math.floor(r() * 4) * Math.PI / 2 });
    }
    return out.sort((a, b) => a.k - b.k);
  }
  // homes are built in the planet's style too: a pod, a pair joined by a tube, a two-storey stack, a pod with a garden,
  // and (once the town is big) a tall tower; the colours shift a little from home to home
  function home(g, o, big, p) {
    const base = styleOf(p), h = new THREE.Group(); h.position.set(o.x, 0, o.z); h.rotation.y = o.ry; h.scale.setScalar(0.78 + o.v * 0.2); g.add(h);
    const st = { ...base, wall: mixc(base.wall, o.c < 0.5 ? '#ffffff' : '#000000', Math.abs(o.c - 0.5) * 0.35), wall2: o.c > 0.8 ? base.glow : base.wall2 };
    const lit = o.c < 0.85 ? st.glass : '#ffd34d';
    if (o.v > 0.55) { const s = o.v > 0.8; box(h, s ? '#7a4a32' : st.trim, 0.17, 0, 0.1, 0.07, s ? 0.07 : 0.12, 0.07); if (!s) box(h, st.glow, 0.17, 0.12, 0.1, 0.03, 0.03, 0.03, { glow: 1, shadow: false }); }
    const t = big && o.t > 0.75 ? 4 : Math.floor(o.t * 4);
    if (t === 0) { const tp = hull(h, st, 0, 0, 0, 0.28, 0.2, 0.26); roof(h, st, 0, tp, 0, 0.28, 0.26); win(h, st, 0.07, 0.09, 0.135, 0.06, 0.05, lit); door(h, st, -0.06, st.stilts ? 0.12 : 0, 0.135); }
    else if (t === 1) { const a = hull(h, st, -0.12, 0, 0, 0.2, 0.18, 0.2); roof(h, st, -0.12, a, 0, 0.2, 0.2); const b = hull(h, st, 0.15, 0, -0.04, 0.17, 0.15, 0.17); roof(h, st, 0.15, b, -0.04, 0.17, 0.17); box(h, st.wall2, 0.02, (st.stilts ? 0.12 : 0) + 0.05, -0.02, 0.12, 0.05, 0.05); win(h, st, -0.12, 0.09, 0.105, 0.06, 0.05, lit); }
    else if (t === 2) { const a = hull(h, st, 0, 0, 0, 0.3, 0.17, 0.26); const b = hull(h, { ...st, stilts: false }, 0.03, a, -0.02, 0.22, 0.15, 0.2); roof(h, st, 0.03, b, -0.02, 0.22, 0.2); win(h, st, -0.07, a - 0.09, 0.135, 0.06, 0.05, lit); win(h, st, 0.06, b - 0.08, 0.085, 0.06, 0.05, lit); }
    else if (t === 3) { const tp = hull(h, st, 0, 0, -0.05, 0.3, 0.18, 0.2); roof(h, st, 0, tp, -0.05, 0.3, 0.2); box(h, '#3fbf5a', 0, 0, 0.13, 0.3, 0.025, 0.1, { shadow: false }); box(h, '#6fbf5a', -0.08, 0.025, 0.13, 0.06, 0.05, 0.06); win(h, st, 0.06, 0.09, 0.055, 0.08, 0.05, lit); }
    else { const tp = hull(h, st, 0, 0, 0, 0.26, 0.62, 0.26); roof(h, st, 0, tp, 0, 0.26, 0.26); for (let y = 0.12; y < tp - 0.08; y += 0.13) { win(h, st, -0.06, y, 0.135, 0.05, 0.05, lit); if (o.c < 0.6) win(h, st, 0.06, y, 0.135, 0.05, 0.05, lit); } }
  }
  // the small stuff between the buildings: crates, tanks, aerials, rovers, planters, kiosks, pipes, dishes
  function clutter(g, o, p) {
    const st = styleOf(p), h = new THREE.Group(); h.position.set(o.x, 0, o.z); h.rotation.y = o.ry + o.v; g.add(h);
    const t = Math.floor(o.c * 8), crate = c => ['#7a4a32', '#b5733f', st.wall2, '#6b7387'][c % 4];
    if (t === 0) { for (let k = 0; k < 4; k++) box(h, crate(k), (k % 2) * 0.12 - 0.06, Math.floor(k / 3) * 0.1, (k > 1 ? 0.1 : -0.05), 0.1, 0.1, 0.1); }
    else if (t === 1) { for (const [a, b] of [[-0.08, 0], [0.08, 0.04]]) { add(h, 'cyl', st.wall, a, 0.1, b, 0.13, 0.2, 0.13); add(h, 'dome', st.trim, a, 0.2, b, 0.13, 0.05, 0.13); } box(h, st.trim, 0, 0.05, 0.02, 0.18, 0.03, 0.03); }
    else if (t === 2) { box(h, st.trim, 0, 0, 0, 0.03, 0.45, 0.03); box(h, st.trim, 0, 0.3, 0, 0.16, 0.02, 0.02); box(h, st.trim, 0, 0.38, 0, 0.1, 0.02, 0.02); box(h, st.glow, 0, 0.45, 0, 0.04, 0.04, 0.04, { glow: 1.3, shadow: false }); }
    else if (t === 3) { box(h, st.wall2, 0, 0.03, 0, 0.26, 0.08, 0.14); box(h, st.glass, 0.06, 0.11, 0, 0.1, 0.05, 0.12, { glow: 0.3 }); for (const [a, b] of [[-0.09, -0.08], [-0.09, 0.08], [0.09, -0.08], [0.09, 0.08]]) add(h, 'cyl', '#22263a', a, 0.035, b, 0.06, 0.03, 0.06, { rx: Math.PI / 2 }); }
    else if (t === 4) { box(h, st.trim, 0, 0, 0, 0.3, 0.06, 0.12); for (let k = 0; k < 3; k++) add(h, 'ball', ['#3fbf5a', '#6fbf5a', '#a6f06a'][k], -0.1 + k * 0.1, 0.09, 0, 0.09, 0.08, 0.09); }
    else if (t === 5) { const tp = hull(h, { ...st, stilts: false }, 0, 0, 0, 0.16, 0.16, 0.14); box(h, st.glow, 0, tp, 0.0, 0.2, 0.03, 0.18, { glow: 0.8 }); box(h, st.glass, 0, 0.08, 0.075, 0.1, 0.05, 0.01, { glow: 1, shadow: false }); }
    else if (t === 6) { box(h, st.trim, 0, 0.06, 0, 0.36, 0.035, 0.035); box(h, st.trim, 0, 0.11, 0, 0.36, 0.035, 0.035); for (const a of [-0.16, 0.16]) box(h, st.trim, a, 0, 0, 0.04, 0.13, 0.06); box(h, st.glow, 0.06, 0.08, 0.02, 0.03, 0.06, 0.01, { glow: 1, shadow: false }); }
    else { box(h, st.trim, 0, 0, 0, 0.04, 0.16, 0.04); add(h, 'dome', st.wall, 0, 0.2, 0, 0.22, 0.08, 0.22, { rx: Math.PI * 0.8 }); box(h, st.glow, 0, 0.17, 0, 0.03, 0.03, 0.03, { glow: 1.2, shadow: false }); }
  }
  function setHomes(n, p, big) {
    const key = n + ':' + p + ':' + big; if (key === homeN && homesG) return; homeN = key; drop(homesG);
    if (!homeSpots || homeSpots.p !== p) { homeSpots = spotsFor(p); homeSpots.p = p; }
    homesG = new THREE.Group(); scene.add(homesG);
    for (let k = 0; k < Math.min(n, homeSpots.length); k++) { const o = homeSpots[k]; if (o.u < 0.22) clutter(homesG, o, p); else home(homesG, o, big, p); }
    bake(homesG);
  }
  // ---- drawing ----
  let w0 = 0, h0 = 0;
  const _v = new THREE.Vector3();
  function size(cw) {
    if (cw === w0) return; w0 = cw; h0 = H; R.setSize(cw, H, false);
    PXU = Math.max(15, Math.min(24, cw * 0.95 / 8.4)); // the town fits across
    const hh = H / 2 / PXU, hw = cw / 2 / PXU; Object.assign(cam, { left: -hw, right: hw, top: hh, bottom: -hh }); cam.updateProjectionMatrix();
  }
  // S: state; col: the colony (or null); p: planet; t: time; s: sky (up, a, light); sel: chosen plot; cw, pad: picture width and left margin
  function draw(c, col, p, L, t, s, sel, pad, cw) {
    size(cw);
    cam.position.set(Math.sin(AZ) * Math.cos(EL) * 80, Math.sin(EL) * 80, Math.cos(AZ) * Math.cos(EL) * 80); cam.lookAt(0, 0, 0);
    cam.position.y -= 0.55; // a little room at the top for the header
    const gk = p + ':' + L.bands.join(); if (gk !== groundKey) { groundKey = gk; makeGround(p, L); if (town) { drop(town); town = null; if (ferry) scene.remove(ferry); ferry = null; } homeN = ''; plots.forEach(pl => { pl.key = null; }); }
    if (col && !town) makeTown(p, L); if (!col && town) { drop(town); town = null; if (ferry) scene.remove(ferry); ferry = null; }
    // the ferry: comes down out of the sky onto the plaza, waits while people get on and off, and lifts off again
    if (town && ferry) {
      const k = t % 40; let y = null, dx = 0;
      if (k < 5) { const q = 1 - k / 5; y = q * q * 7; dx = -q * q * 3; } else if (k < 17) y = 0; else if (k < 22) { const q = (k - 17) / 5; y = q * q * 7; dx = q * q * 3; }
      ferry.visible = y !== null; ferry.userData.flame.visible = y > 0.02;
      if (y !== null) ferry.position.set(dx, 0.11 + y, dx * 0.4);
    }
    // light: by day the sun climbs from one side, crosses and sets on the other, so the shadows swing round and stretch at
    // dawn and dusk; by night a cool moon does the same, dimmer, and every window and lamp is lit
    const night = 1 - s.light, dusk = s.up ? Math.max(0, 1 - s.light * 1.6) : 0;
    const arc = Math.PI * Math.max(0.04, Math.min(0.96, s.a)), lx = -Math.cos(arc) * 12, ly = 1.5 + Math.sin(arc) * 11, lz = -4 + Math.sin(arc) * 2;
    sun.position.set(lx, ly, lz); sun.target.position.set(0, 0, 0);
    if (s.up) { sun.intensity = 0.9 + 1.5 * s.light; sun.color.set(new THREE.Color(0xfff0d6).lerp(new THREE.Color(0xff9a50), dusk)); }
    else { sun.intensity = 0.9; sun.color.set(0x9ab0ff); }
    hemi.intensity = s.up ? 0.85 + 0.5 * s.light : 1.05;
    hemi.color.set(s.up ? new THREE.Color(0xdcebff).lerp(new THREE.Color(0xffc8a0), dusk) : new THREE.Color(0x7a88c0)); hemi.groundColor.set(new THREE.Color(L.night));
    for (const k in MATS) { const m = MATS[k]; if (m.userData.glow) m.emissiveIntensity = m.userData.glow * (0.2 + night * 1.2); }
    for (const pl of plots) for (const m of pl.mats || []) if (m.userData.glow) m.emissiveIntensity = m.userData.glow * (0.2 + night * 1.2); // a damaged building's own copies
    // buildings
    for (let i = 0; i < NPLOT; i++) {
      const b = col && col.b[i], pl = plots[i], key = b ? b.t + ':' + b.l + ':' + (col.dmg === i) : '';
      if (key !== pl.key) {
        pl.key = key; if (pl.g) scene.remove(pl.g); pl.g = null; pl.anim = null; (pl.mats || []).forEach(m => m.dispose()); pl.mats = [];
        if (b) { const o = build(b.t, b.l, i, p); pl.g = o.g; pl.anim = o.anim; pl.g.position.set(PLOTS[i][0], 0.03, PLOTS[i][1]); if (col.dmg === i) { pl.g.rotation.z = 0.08; pl.g.traverse(m => { if (m.isMesh && m.material.color) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.55); pl.mats.push(m.material); } }); } scene.add(pl.g); }
      }
      if (pl.anim && col && col.dmg !== i) pl.anim(t, s);
      const empty = !!col && !b; pluses[i].visible = empty && Math.floor(t * 1.2 + i * 0.3) % 2 === 0; pluses[i].position.set(PLOTS[i][0], 0.03, PLOTS[i][1]);
    }
    frame.visible = typeof sel === 'number' && Math.floor(t * 3) % 2 === 0; if (frame.visible) frame.position.set(PLOTS[sel][0], 0.03, PLOTS[sel][1]);
    // homes: two for each building level, and one more for every three colonists; tall blocks once the town is big
    const lv = col ? col.b.reduce((a, b) => a + (b ? b.l : 0), 0) : 0;
    setHomes(col ? Math.min(200, 4 + lv * 4 + Math.floor(col.pop / 2)) : 0, p, lv >= 12);
    // people walk the two streets: fewer out at night
    const n = col ? Math.min(18, col.pop) : 0, out = night > 0.6 ? Math.ceil(n / 4) : n;
    setWalkers(n);
    walkers.forEach(({ g, j }) => {
      if (j >= out) { g.visible = false; return; } g.visible = true;
      const sp = 0.3 + ((j * 7) % 6) * 0.06, span = TOWN_R * 2 - 0.6, ph = j * 3.77;
      let k = (t * sp + ph) % (span * 2); if (k > span) k = span * 2 - k;
      const pause = Math.sin(t * 0.6 + j * 1.7) > 0.75, a = -span / 2 + (j % 2 ? k : span - k), side = ((j % 3) - 1) * 0.15, bob = pause ? 0 : Math.abs(Math.sin(t * 9 + j)) * 0.025;
      if (j % 4 < 2) g.position.set(a, 0.03 + bob, side); else g.position.set(side, 0.03 + bob, a);
    });
    R.render(scene, cam);
    c.drawImage(cv, -pad, 0);
  }
  // world point (x, y, z) to a point in the picture (left edge at -pad)
  function screen(x, y, z, pad, cw) { _v.set(x, y, z).project(cam); return [(_v.x + 1) / 2 * cw - pad, (1 - _v.y) / 2 * H]; }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  // the plot under a tap at picture point (x, y), or null
  function pick(x, y, pad, cw) {
    if (!w0) return null;
    ndc.set((x + pad) / cw * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, cam);
    const h = ray.intersectObjects(hits, false); if (h.length) return h[0].object.userData.plot;
    if (ray.ray.intersectPlane(plane, hitP)) { for (let i = 0; i < NPLOT; i++) if (Math.abs(hitP.x - PLOTS[i][0]) < 0.6 && Math.abs(hitP.z - PLOTS[i][1]) < 0.6) return i; }
    return null;
  }
  return { draw, screen, pick, plotX, plotAt, ROAD_Z };
})();
window.Colony3D = C3;
