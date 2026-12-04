// Scrapyard Orbit - a colony in 3D: the town as a little floating chunk of its planet, seen from a raised, isometric camera.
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
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const AZ = Math.PI / 4, EL = 0.6; // the camera looks from the street side, half way round the corner, a little above
  cam.position.set(Math.sin(AZ) * Math.cos(EL) * 40, Math.sin(EL) * 40, Math.cos(AZ) * Math.cos(EL) * 40); cam.lookAt(0, 0, 0);
  const hemi = new THREE.HemisphereLight(0xdcebff, 0x3a3050, 1.3), sun = new THREE.DirectionalLight(0xfff0d6, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(512, 512); sun.shadow.bias = -0.001; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  scene.add(hemi, sun, sun.target);

  // ---- shapes ----
  const G = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    cone: new THREE.ConeGeometry(0.5, 1, 6), dome: new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), ball: new THREE.IcosahedronGeometry(0.5, 0),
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

  // ---- the ground: a slab of the planet, its rock in layers, the street in front and the plots along it ----
  const X0 = -3.5, NPLOT = 8, ROAD_Z = 1.2, SLAB = { x0: -4.6, x1: 4.6, z0: -1.9, z1: 1.9 };
  const plotX = i => X0 + i;
  let ground = null, groundKey = '';
  const KIND = ['scrap', 'ice', 'jungle', 'lava', 'dusk', 'ocean', 'crystal', 'storm', 'dead', 'dying'];
  function makeGround(p, L) {
    if (ground) scene.remove(ground);
    ground = new THREE.Group(); scene.add(ground);
    const kind = KIND[p % KIND.length], r = rng(p + 3), top = L.bands[1], dark = k => mixc(L.bands[2], '#070816', k);
    const w = SLAB.x1 - SLAB.x0, d = SLAB.z1 - SLAB.z0, cx = (SLAB.x0 + SLAB.x1) / 2, cz = (SLAB.z0 + SLAB.z1) / 2;
    // rock layers, each a little narrower, then a ragged bottom of hanging stones
    box(ground, top, cx, -0.25, cz, w, 0.25, d, { shadow: false });
    box(ground, dark(0.35), cx, -0.6, cz, w, 0.35, d, { shadow: false });
    box(ground, dark(0.55), cx, -0.95, cz, w - 0.3, 0.35, d - 0.3, { shadow: false });
    box(ground, dark(0.7), cx, -1.25, cz, w - 0.9, 0.3, d - 0.9, { shadow: false });
    for (let k = 0; k < 9; k++) { const s = 0.3 + r() * 0.5; add(ground, 'cone', dark(0.6 + r() * 0.2), SLAB.x0 + 0.8 + r() * (w - 1.6), -1.25 - s / 2, SLAB.z0 + 0.6 + r() * (d - 1.2), s, s, s, { rx: Math.PI, shadow: false }); }
    // veins of the planet's colour on the two faces you can see
    const vein = L.lava ? L.lava[0] : L.cracks || L.storm;
    for (let k = 0; k < 14; k++) { const y = -0.35 - r() * 0.8, len = 0.2 + r() * 0.5; if (k % 2) box(ground, vein, SLAB.x0 + 0.3 + r() * (w - 0.6), y, SLAB.z1 + 0.01, len, 0.06, 0.02, { glow: L.lava ? 1 : 0, shadow: false }); else box(ground, vein, SLAB.x1 + 0.01, y, SLAB.z0 + 0.3 + r() * (d - 0.6), 0.02, 0.06, len, { glow: L.lava ? 1 : 0, shadow: false }); }
    // the street, with dashes, and a kerb
    box(ground, '#2a2e3c', cx, 0, ROAD_Z, w, 0.04, 0.8, { shadow: false });
    for (let x = SLAB.x0 + 0.3; x < SLAB.x1 - 0.2; x += 0.6) box(ground, '#8a8f9e', x + 0.15, 0.04, ROAD_Z, 0.25, 0.01, 0.05, { shadow: false });
    box(ground, '#555b6e', cx, 0, ROAD_Z - 0.44, w, 0.06, 0.08, { shadow: false });
    // plots: a paved square each
    for (let i = 0; i < NPLOT; i++) box(ground, mixc(top, '#3b4252', 0.55), plotX(i), 0, 0, 0.92, 0.03, 0.92, { shadow: false });
    // the back of the slab: the planet's own landscape
    const back = (n, fn) => { for (let k = 0; k < n; k++) fn(SLAB.x0 + 0.3 + r() * (w - 0.6), SLAB.z0 + 0.2 + r() * 0.95, r); };
    const rock = (x, z, s, col) => add(ground, 'ball', col, x, s * 0.3, z, s, s * 0.8, s, { ry: r() * 3 });
    if (kind === 'ice') back(14, (x, z) => { const h = 0.3 + r() * 0.7; add(ground, 'cone', r() < 0.5 ? '#e8f6ff' : '#a8d0e8', x, h / 2, z, 0.25, h, 0.25, { ry: r() }); });
    else if (kind === 'jungle') back(16, (x, z) => { const h = 0.4 + r() * 0.5; box(ground, '#5a3a22', x, 0, z, 0.07, h, 0.07); add(ground, 'ball', r() < 0.5 ? '#3f8f4a' : '#6fbf5a', x, h + 0.12, z, 0.45, 0.35, 0.45); });
    else if (kind === 'lava') { back(10, (x, z) => rock(x, z, 0.3 + r() * 0.4, '#2a1515')); for (let k = 0; k < 6; k++) box(ground, L.lava[k % 2], SLAB.x0 + 0.5 + r() * (w - 1), 0.0, SLAB.z0 + 0.3 + r() * 1.2, 0.5 + r() * 0.6, 0.02, 0.06, { glow: 1.2, ry: r() * 3, shadow: false }); }
    else if (kind === 'ocean') { box(ground, '#2a4060', cx, -0.35, SLAB.z0 - 0.6, w + 1.4, 0.3, 1.2, { shadow: false, m: { transparent: true, opacity: 0.85 } }); back(6, (x, z) => { box(ground, '#7a5a3a', x, 0, z, 0.06, 0.6, 0.06); add(ground, 'cone', '#3f8f4a', x, 0.62, z, 0.5, 0.18, 0.5); }); }
    else if (kind === 'crystal') back(12, (x, z) => { const h = 0.4 + r() * 0.9; add(ground, 'cone', r() < 0.5 ? '#c8f0f0' : '#5ab0c8', x, h / 2, z, 0.22, h, 0.22, { glow: 0.3, rz: (r() - 0.5) * 0.5 }); });
    else if (kind === 'storm') back(10, (x, z) => { const h = 0.5 + r() * 0.5; box(ground, '#6a7a8a', x, 0, z, 0.06, h, 0.06, { rz: 0.3 }); });
    else if (kind === 'dead') { back(8, (x, z) => rock(x, z, 0.3 + r() * 0.3, '#8a8478')); for (let k = 0; k < 3; k++) add(ground, 'cyl', '#6a6458', SLAB.x0 + 1 + r() * (w - 2), 0.0, SLAB.z0 + 0.5 + r() * 1, 0.6, 0.02, 0.6, { shadow: false }); }
    else if (kind === 'dying') back(9, (x, z) => { const h = 0.4 + r() * 0.4; box(ground, '#3a2028', x, 0, z, 0.06, h, 0.06); box(ground, '#3a2028', x + 0.08, h * 0.6, z, 0.18, 0.04, 0.04, { rz: 0.6 }); });
    else back(10, (x, z) => rock(x, z, 0.3 + r() * 0.5, mixc(L.bands[0], '#3b4252', 0.4))); // scrap heaps and dusk rock
    // plot hit boxes (invisible), for taps
    hits.length = 0;
    for (let i = 0; i < NPLOT; i++) { const m = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ visible: false })); m.position.set(plotX(i), 0.6, 0); m.scale.set(0.98, 1.3, 1.1); m.userData.plot = i; ground.add(m); hits.push(m); }
  }
  const hits = [];

  // ---- buildings: one group per plot, rebuilt when its type, level or state changes ----
  const plots = Array.from({ length: NPLOT }, () => ({ key: '', g: null, anim: null }));
  function windows(g, n, y0, z, w, col = '#ffd34d') { for (let k = 0; k < n; k++) box(g, col, -w / 2 + (k + 0.5) * w / n, y0, z, 0.07, 0.08, 0.02, { glow: 1, shadow: false }); }
  function lattice(g, h, w, col) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = box(g, col, a * w / 2, 0, b * w / 2, 0.04, h, 0.04); m.rotation.set(b * 0.08, 0, -a * 0.08); } for (let y = 0.2; y < h; y += 0.25) { box(g, col, 0, y, w / 2 - y * 0.04, w - y * 0.08, 0.03, 0.03); box(g, col, w / 2 - y * 0.04, y, 0, 0.03, 0.03, w - y * 0.08); } }
  function tug(g) { const s = new THREE.Group(); box(s, '#6b7387', 0, 0, 0, 0.32, 0.14, 0.2); box(s, '#4fd6e8', 0.12, 0.06, 0, 0.08, 0.06, 0.12, { glow: 0.4 }); box(s, '#f08a24', -0.17, 0.03, 0, 0.04, 0.06, 0.1, { glow: 1 }); g.add(s); return s; }
  function build(id, l, i, p) {
    const g = new THREE.Group(); let anim = null;
    if (id === 'pad') {
      add(g, 'cyl', '#6b7387', 0, 0.04, 0, 0.82, 0.06, 0.82); add(g, 'cyl', '#ffd34d', 0, 0.075, 0, 0.5, 0.01, 0.5, { shadow: false }); add(g, 'cyl', '#3b4252', 0, 0.08, 0, 0.4, 0.01, 0.4, { shadow: false });
      const a = box(g, '#e2453c', -0.38, 0.07, 0.38, 0.05, 0.05, 0.05, { glow: 1 }), b = box(g, '#ffd34d', 0.38, 0.07, 0.38, 0.05, 0.05, 0.05, { glow: 1 });
      const sh = tug(g);
      anim = t => { a.visible = Math.floor(t * 1.5) % 2 === 0; b.visible = !a.visible; const k = (t + i * 7) % 24; let y = null; if (k < 4) y = (1 - k / 4) ** 2 * 4; else if (k < 14) y = 0; else if (k < 18) y = ((k - 14) / 4) ** 2 * 4; sh.visible = y !== null; if (y !== null) sh.position.set(0, 0.17 + y, 0); };
    }
    if (id === 'dome') {
      add(g, 'cyl', '#6b7387', 0, 0.04, 0, 0.84, 0.08, 0.84);
      const r = 0.5 + 0.07 * l; add(g, 'dome', '#4fd6e8', 0, 0.08, 0, r, r * 0.9, r, { m: { transparent: true, opacity: 0.75 } });
      box(g, '#3fbf5a', 0, 0.08, 0, r * 0.6, 0.06, r * 0.6, { shadow: false }); add(g, 'ball', '#a6f06a', 0.05, 0.18, -0.05, 0.16, 0.14, 0.16);
      box(g, '#0b0d1a', 0, 0.08, 0.3, 0.1, 0.15, 0.06); windows(g, 2, 0.12, 0.33, 0.45);
      if (l >= 3) { add(g, 'dome', '#4fd6e8', 0.3, 0.08, -0.28, 0.26, 0.24, 0.26, { m: { transparent: true, opacity: 0.75 } }); add(g, 'dome', '#4fd6e8', -0.3, 0.08, -0.28, 0.22, 0.2, 0.22, { m: { transparent: true, opacity: 0.75 } }); }
      if (l >= 4) { box(g, '#3b4252', 0, r * 0.9, 0, 0.03, 0.25, 0.03); const lt = box(g, '#e2453c', 0, r * 0.9 + 0.25, 0, 0.05, 0.05, 0.05, { glow: 1 }); anim = t => { lt.visible = Math.floor(t + i) % 2 === 0; }; }
    }
    if (id === 'farm') {
      const h = 0.35 + l * 0.1;
      box(g, '#2a3048', -0.12, 0, 0, 0.55, h, 0.7); box(g, '#3b4252', -0.12, h, 0, 0.6, 0.04, 0.75);
      for (let y = 0.08; y < h - 0.04; y += 0.12) { box(g, '#9b5cff', -0.12, y, 0.351, 0.5, 0.03, 0.01, { glow: 0.8, shadow: false }); box(g, '#a6f06a', -0.12, y + 0.03, 0.352, 0.46, 0.02, 0.01, { shadow: false }); }
      const th = 0.45 + l * 0.08; for (const [a, b] of [[0.25, -0.15], [0.38, -0.15], [0.25, 0.0], [0.38, 0.0]]) box(g, '#3b4252', a, 0, b, 0.03, th, 0.03);
      add(g, 'cyl', '#4fd6e8', 0.315, th + 0.1, -0.075, 0.25, 0.2, 0.25); add(g, 'cone', '#6b7387', 0.315, th + 0.25, -0.075, 0.28, 0.1, 0.28);
    }
    if (id === 'mine') {
      const h = 0.7 + l * 0.15, col = GOOD[p % GOOD.length];
      box(g, '#0b0d1a', 0, 0, 0, 0.3, 0.02, 0.3, { shadow: false }); lattice(g, h, 0.5, '#3b4252');
      box(g, '#6b7387', 0, h, 0, 0.22, 0.08, 0.22); const lt = box(g, '#e2453c', 0, h + 0.08, 0, 0.05, 0.04, 0.05, { glow: 1 });
      const wheel = add(g, 'cyl', '#6b7387', 0, h - 0.1, 0.12, 0.2, 0.03, 0.2, { rx: Math.PI / 2 });
      const lift = box(g, '#c9d1e0', 0, 0.05, 0, 0.12, 0.1, 0.12); box(lift, col, 0, 0.5, 0, 0.8, 0.3, 0.8, { glow: 0.3 });
      box(g, '#7a4a32', 0.3, 0, 0.3, 0.2, 0.1, 0.14); box(g, col, 0.3, 0.1, 0.3, 0.16, 0.04, 0.1, { glow: 0.3 });
      anim = t => { lt.visible = Math.floor(t * 1.2 + i) % 2 === 0; wheel.rotation.y = t * 2; lift.position.y = 0.05 + (Math.sin(t * 1.3 + i) + 1) / 2 * (h - 0.35); };
    }
    if (id === 'post') {
      box(g, '#b5733f', 0, 0, -0.05, 0.8, 0.42, 0.6);
      for (let k = 0; k < 6; k++) box(g, k % 2 ? '#ffffff' : '#e2453c', -0.35 + k * 0.14, 0.4, 0.33, 0.14, 0.03, 0.18, { rx: 0.35 });
      box(g, '#7a4a32', 0, 0, 0.26, 0.16, 0.26, 0.02); windows(g, 2, 0.17, 0.26, 0.6, '#f08a24');
      for (let k = 0; k < Math.min(2, l); k++) box(g, '#7a4a32', k ? 0.34 : -0.34, 0, 0.38, 0.12, 0.12, 0.12);
      if (l >= 3) { box(g, '#7a4a32', 0, 0.42, -0.12, 0.6, 0.3, 0.42); windows(g, 2, 0.55, 0.1, 0.4, '#ffd34d'); }
      if (l >= 2) { const sg = box(g, '#ffd34d', 0, l >= 3 ? 0.78 : 0.48, -0.05, 0.5, 0.1, 0.03, { glow: 0.8 }); anim = t => { sg.material = mat(Math.floor(t * 0.7 + i) % 2 ? '#ffd34d' : '#f08a24', 0.8); }; }
      if (l >= 4) box(g, '#3b4252', 0.36, 0.4, -0.3, 0.03, 0.6, 0.03);
    }
    if (id === 'cantina') {
      const h = 0.45 + l * 0.08;
      box(g, '#4d2a8a', 0, 0, 0, 0.75, h, 0.65); box(g, '#2a1a4a', 0, h, 0, 0.8, 0.04, 0.7);
      box(g, '#f08a24', 0, 0, 0.33, 0.16, 0.24, 0.01, { glow: 0.8 }); windows(g, 2, h * 0.55, 0.33, 0.55, '#f08a24');
      const sign = new THREE.Group(); g.add(sign); sign.position.set(0, h + 0.05, 0.1);
      box(sign, '#0b0d1a', 0, 0, 0, 0.5, 0.22, 0.04); const cup = box(sign, '#9b5cff', -0.04, 0.05, 0.03, 0.18, 0.1, 0.02, { glow: 1.2 }); const steam = box(sign, '#e2453c', 0.12, 0.12, 0.03, 0.04, 0.06, 0.02, { glow: 1.2 });
      anim = t => { const on = Math.floor(t * 9 + i) % 17 !== 0; cup.visible = on; steam.visible = on; steam.position.x = 0.1 + (Math.floor(t * 2) % 2) * 0.05; };
    }
    if (id === 'sun') {
      const rows = l >= 3 ? 2 : 1, n = Math.min(4, 2 + Math.ceil(l / 2)), panels = [];
      for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
        const x = -0.33 + k * 0.66 / (n - 1), z = rows > 1 ? (r ? -0.22 : 0.18) : 0;
        box(g, '#3b4252', x, 0, z, 0.03, 0.18, 0.03);
        const pn = new THREE.Group(); pn.position.set(x, 0.2, z); g.add(pn); box(pn, '#173a7a', 0, 0, 0, 0.16, 0.02, 0.3); box(pn, '#4fd6e8', 0, 0.021, 0, 0.12, 0.004, 0.26, { glow: 0.2, shadow: false }); panels.push(pn);
      }
      anim = (t, s) => panels.forEach(pn => { pn.rotation.z = s.up ? (s.a - 0.5) * 1.6 : 0; });
    }
    if (id === 'store') {
      const h = 0.4 + l * 0.05;
      box(g, '#3b4252', 0, 0, -0.05, 0.85, h, 0.6); add(g, 'halfCyl', '#6b7387', 0, h, -0.05, 0.6, 0.85, 0.3, { rz: Math.PI / 2, rx: Math.PI / 2 });
      for (let k = 0; k < 6; k++) box(g, '#6b7387', -0.38 + k * 0.15, 0, 0.251, 0.02, h, 0.01, { shadow: false });
      box(g, '#141826', 0, 0, 0.255, 0.36, 0.3, 0.01); const lamp = box(g, '#ffd34d', 0, 0.34, 0.27, 0.08, 0.03, 0.04, { glow: 1 });
      for (let k = 0; k < l; k++) box(g, k % 3 ? '#7a4a32' : '#b5733f', k % 2 ? 0.34 : -0.34, Math.floor(k / 2) * 0.12, 0.38, 0.12, 0.12, 0.12);
      if (l >= 3) box(g, '#f08a24', 0, h + 0.18, -0.05, 0.5, 0.1, 0.03, { glow: 0.8 });
      anim = t => { lamp.visible = Math.floor(t * 0.5 + i) % 2 === 0; };
    }
    if (id === 'hub') {
      const th = 0.9 + l * 0.12;
      add(g, 'cyl', '#6b7387', -0.12, 0.03, 0.05, 0.6, 0.06, 0.6); add(g, 'cyl', '#ffd34d', -0.12, 0.065, 0.05, 0.4, 0.01, 0.4, { shadow: false });
      box(g, '#3b4252', 0.32, 0, -0.25, 0.04, th, 0.04); box(g, '#3b4252', 0.32, 0, -0.05, 0.04, th, 0.04);
      for (let y = 0.15; y < th; y += 0.2) box(g, '#6b7387', 0.32, y, -0.15, 0.03, 0.03, 0.2);
      const lt = box(g, '#e2453c', 0.32, th, -0.15, 0.08, 0.05, 0.08, { glow: 1 });
      const sh = new THREE.Group(); g.add(sh); box(sh, '#6b7387', 0, 0, 0, 0.36, 0.16, 0.24); box(sh, '#f08a24', 0, 0.06, 0.121, 0.3, 0.04, 0.01, { glow: 0.3 }); box(sh, '#4fd6e8', 0.15, 0.1, 0, 0.06, 0.05, 0.14, { glow: 0.4 });
      const fl = box(sh, '#ffd34d', 0, -0.08, 0, 0.12, 0.08, 0.12, { glow: 1.5, shadow: false });
      if (l >= 2) box(g, '#7a4a32', -0.38, 0, -0.32, 0.12, 0.12, 0.12); if (l >= 4) box(g, '#b5733f', -0.38, 0, 0.36, 0.12, 0.12, 0.12);
      anim = t => { lt.visible = Math.floor(t * 1.3 + i) % 2 === 0; const k = (t * 0.8 + i * 3) % 14; let y = null; if (k < 6) y = 0; else if (k < 8) y = ((k - 6) / 2) ** 2 * 5; else if (k >= 11) y = (1 - (k - 11) / 3) ** 2 * 5; sh.visible = y !== null; fl.visible = y > 0.01; if (y !== null) sh.position.set(-0.12, 0.15 + y, 0.05); };
    }
    return { g, anim };
  }
  // the yellow frame round the chosen plot, and the blinking + on empty ones
  const frame = new THREE.Group(); scene.add(frame);
  for (const [x, z, w, d] of [[0, -0.49, 1, 0.04], [0, 0.49, 1, 0.04], [-0.49, 0, 0.04, 1], [0.49, 0, 0.04, 1]]) box(frame, '#ffd34d', x, 0.03, z, w, 0.04, d, { glow: 1, shadow: false });
  const pluses = Array.from({ length: NPLOT }, () => { const g = new THREE.Group(); box(g, '#c9d1e0', 0, 0.05, 0, 0.36, 0.05, 0.08, { glow: 0.3 }); box(g, '#c9d1e0', 0, 0.05, 0, 0.08, 0.05, 0.36, { glow: 0.3 }); scene.add(g); return g; });

  // ---- people: little colonists walking up and down the street, and huts behind the town (one for every 3 colonists) ----
  const SKIN = ['#f2c9a0', '#d9a066', '#a86b3c', '#6b4226', '#ffd9b8'], SUIT = ['#f08a24', '#ffd34d', '#2a6fdb', '#3fbf5a', '#c9d1e0', '#9b5cff', '#e2453c', '#4fd6e8'];
  const walkers = []; let walkN = -1, hutN = -1, huts = null;
  function setWalkers(n) {
    if (n === walkN) return; walkN = n;
    walkers.forEach(w => scene.remove(w.g)); walkers.length = 0;
    for (let j = 0; j < n; j++) { const g = new THREE.Group(); box(g, SUIT[(j * 5) % SUIT.length], 0, 0, 0, 0.08, 0.12, 0.06); box(g, SKIN[(j * 3) % SKIN.length], 0, 0.12, 0, 0.07, 0.07, 0.07); scene.add(g); walkers.push({ g, j }); }
  }
  function setHuts(n, p) {
    if (n === hutN && huts) return; hutN = n; if (huts) scene.remove(huts);
    huts = new THREE.Group(); scene.add(huts); const r = rng(p * 7 + 1), roofs = ['#7a4a32', '#8c2232', '#173a7a', '#3b4252'];
    for (let k = 0; k < n; k++) { const x = SLAB.x0 + 0.4 + r() * (SLAB.x1 - SLAB.x0 - 0.8), z = -0.75 - r() * 0.95, s = 0.8 + r() * 0.3; box(huts, '#6b7387', x, 0, z, 0.28 * s, 0.2 * s, 0.24 * s); add(huts, 'cone', roofs[k % 4], x, 0.2 * s + 0.07, z, 0.3 * s, 0.14, 0.3 * s, { ry: Math.PI / 4 }); box(huts, '#ffd34d', x, 0.06, z + 0.121 * s, 0.05, 0.06, 0.01, { glow: 1, shadow: false }); }
  }

  // ---- drawing ----
  let w0 = 0, h0 = 0;
  const _v = new THREE.Vector3();
  function size(cw) {
    if (cw === w0) return; w0 = cw; h0 = H; R.setSize(cw, H, false);
    PXU = Math.max(14, Math.min(22, cw * 0.95 / ((SLAB.x1 - SLAB.x0 + SLAB.z1 - SLAB.z0) * Math.SQRT1_2))); // the whole slab fits across
    const hh = H / 2 / PXU, hw = cw / 2 / PXU; Object.assign(cam, { left: -hw, right: hw, top: hh, bottom: -hh }); cam.updateProjectionMatrix();
  }
  // S: state; col: the colony (or null); p: planet; t: time; s: sky (up, a, light); sel: chosen plot; cw, pad: picture width and left margin
  function draw(c, col, p, L, t, s, sel, pad, cw) {
    size(cw);
    cam.position.set(Math.sin(AZ) * Math.cos(EL) * 40, Math.sin(EL) * 40 + 0, Math.cos(AZ) * Math.cos(EL) * 40); cam.lookAt(0, 0, 0);
    cam.position.y -= 0.9; // the slab sits a little below the middle (the header and sky above)
    const gk = p + ':' + L.bands.join(); if (gk !== groundKey) { groundKey = gk; makeGround(p, L); hutN = -1; plots.forEach(pl => { pl.key = ''; }); }
    // light: the sun swings over by day; at night a dim blue moonlight and every window lit
    const night = 1 - s.light;
    sun.intensity = 0.8 + 1.5 * s.light; hemi.intensity = 1.0 + 0.4 * s.light; // nights stay readable: moonlight, not black
    hemi.color.set(s.light > 0.3 ? 0xdcebff : 0x7a8ac8); hemi.groundColor.set(new THREE.Color(L.night));
    const sa = s.up ? Math.PI * s.a : Math.PI * 0.5; sun.position.set(Math.cos(sa) * 12, 6 + Math.sin(sa) * 10, 6); sun.color.set(s.up ? (s.light < 0.6 ? 0xffb878 : 0xfff0d6) : 0x9ab0ff);
    for (const k in MATS) { const m = MATS[k]; if (m.userData.glow) m.emissiveIntensity = m.userData.glow * (0.25 + night * 1.1); }
    // buildings
    for (let i = 0; i < NPLOT; i++) {
      const b = col && col.b[i], pl = plots[i], key = b ? b.t + ':' + b.l + ':' + (col.dmg === i) : '';
      if (key !== pl.key) {
        pl.key = key; if (pl.g) scene.remove(pl.g); pl.g = null; pl.anim = null;
        if (b) { const o = build(b.t, b.l, i, p); pl.g = o.g; pl.anim = o.anim; pl.g.position.set(plotX(i), 0.03, 0); if (col.dmg === i) { pl.g.rotation.z = 0.08; pl.g.traverse(m => { if (m.isMesh && m.material.color) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.55); } }); } scene.add(pl.g); }
      }
      if (pl.anim && col.dmg !== i) pl.anim(t, s);
      const empty = !!col && !b; pluses[i].visible = empty && Math.floor(t * 1.2 + i * 0.3) % 2 === 0; pluses[i].position.set(plotX(i), 0.03, 0);
    }
    frame.visible = typeof sel === 'number' && Math.floor(t * 3) % 2 === 0; if (frame.visible) frame.position.set(plotX(sel), 0.03, 0);
    // people: fewer out at night
    const n = col ? Math.min(16, col.pop) : 0, out = night > 0.6 ? Math.ceil(n / 4) : n;
    setWalkers(n); setHuts(col ? Math.min(24, Math.floor(col.pop / 3)) : 0, p);
    walkers.forEach(({ g, j }) => {
      if (j >= out) { g.visible = false; return; } g.visible = true;
      const sp = 0.3 + ((j * 7) % 6) * 0.06, span = SLAB.x1 - SLAB.x0 - 0.6, ph = j * 3.77;
      let k = (t * sp + ph) % (span * 2); const back = k > span; if (back) k = span * 2 - k;
      const pause = Math.sin(t * 0.6 + j * 1.7) > 0.75, x = SLAB.x0 + 0.3 + (j % 2 ? k : span - k);
      g.position.set(x, 0.04 + (pause ? 0 : Math.abs(Math.sin(t * 9 + j)) * 0.025), ROAD_Z + ((j % 3) - 1) * 0.22);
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
    if (ray.ray.intersectPlane(plane, hitP)) { const i = Math.round(hitP.x - X0); if (i >= 0 && i < NPLOT && Math.abs(hitP.z) < 0.7) return i; }
    return null;
  }
  return { draw, screen, pick, plotX, ROAD_Z };
})();
window.Colony3D = C3;
