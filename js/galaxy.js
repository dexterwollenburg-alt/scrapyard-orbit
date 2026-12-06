// Scrapyard Orbit - the galaxy view (the Galaxy tab): the whole star system in the big picture. A sun in the middle, and
// every planet on its own orbit round it (inner ones go round faster), lit from the sun's side. Your towns, your trade routes
// with freighters flying them, and a rush marker. Tap a planet to look at it; while you are picking where a new trade route
// goes, tapping a planet picks it. Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the
// screen is wider), like the colony view. Each planet has its own look: size, rings, moons, faceted crystal, craters, lava.
const Galaxy = (() => {
  const W = 160, H = 200;
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + 0.5) / 16));
  const SUNS = [['#3a2a40', '#7a4a40', '#f0a050', '#fff3c4'], ['#203040', '#406070', '#80d0f0', '#f0ffff'], ['#402020', '#803030', '#f06050', '#ffe0d0'], ['#403820', '#807040', '#f0e080', '#fffff0']];
  // how each planet looks: radius, surface kind, ring (tilt, flatness, inner, outer, gaps), moons, edge lumps
  const SHAPE = [
    { r: 8, kind: 'bands', ring: { tilt: -0.3, flat: 0.32, in: 10, out: 13, junk: 1 } },          // Rustbelt: gas giant ringed with junk
    { r: 5, kind: 'ice' },                                                                        // Frostline: small cracked ice ball
    { r: 6, kind: 'jungle', redMoon: [9.5, -2.45, 2.6] },                                        // Verdance: jungle world with a small red moon
    { r: 5, kind: 'lava', lump: 0.12 },                                                           // Cinder: lumpy, glowing cracks
    { r: 10, kind: 'bands', ring: { tilt: 0.55, flat: 0.22, in: 13, out: 16, thin: 1 } },        // Umbral: the biggest, a steep thin ring
    { r: 6, kind: 'ocean', moons: [[9, 0.8, 1]] },                                                // Saltmere: ocean world with a small moon
    { r: 5, kind: 'crystal' },                                                                    // Glasshollow: a faceted crystal moon
    { r: 9, kind: 'storm' },                                                                      // Galeheart: storm giant with a great eye
    { r: 5, kind: 'dead', lump: 0.08, debris: 1 },                                                // Bonefield: cratered, a scatter of wrecks round it
    { r: 3, kind: 'dying' },                                                                      // Lastlight: tiny and dim, far from the sun
  ];
  const hash = (a, b) => { let h = Math.imul(a + 0x9e37, 374761393) ^ Math.imul(b + 0x7f4a, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // smooth value noise, for continents, lava and craters
  function noise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const h = (a, b) => hash(a * 131 + s, b * 71 - s);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  }
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, f) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, k) => Math.round(v + (B[k] - v) * f).toString(16).padStart(2, '0')).join(''); };

  // one planet's picture, lit from direction (lx, ly) (towards the sun); k scales it down to fit an icon
  function paint(i, lx, ly, k = 1) {
    const N = E.D.planets.length, P = SHAPE[i % SHAPE.length], L = Scene.look(i % N), R = P.r * k;
    const ext = Math.ceil(Math.max(R + 1, P.ring ? P.ring.out * k + 1 : 0, P.moons ? (P.moons[0][0] + 2) * k : 0, P.redMoon ? (P.redMoon[0] + P.redMoon[2] + 1) * k : 0, P.debris ? R + 5 : 0));
    const S = ext * 2 + 2, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), o = S / 2;
    const ln = Math.hypot(lx, ly, 0.5), Lx = lx / ln, Ly = ly / ln, Lz = 0.5 / ln;
    const dot = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.floor(o + x), Math.floor(o + y), 1, 1); };
    // the ring: the back half before the planet, the front half after
    const ringPass = front => {
      const q = P.ring; if (!q) return;
      const cs = Math.cos(q.tilt), sn = Math.sin(q.tilt);
      for (let y = -ext; y < ext; y++) for (let x = -ext; x < ext; x++) {
        const px = x + 0.5, py = y + 0.5, u = px * cs + py * sn, v = -px * sn + py * cs, d = Math.hypot(u, v / q.flat) / k;
        if (d < q.in || d > q.out || (v > 0) !== front) continue;
        if (!front && Math.hypot(px, py) < R) continue;
        if (q.thin && d > q.in + 1.2 && d < q.out - 1.2) continue; // two thin bands
        const band = d - q.in, col = q.junk ? (hash(x + 40, y + 40) < 0.2 ? '#8a93a8' : band < 1.3 ? L.ring[0] : band < 2.6 ? L.ring[1] : L.ring[2]) : L.ring[band < (q.out - q.in) / 2 ? 0 : 2];
        if (q.junk && hash(x, y) < 0.18) continue; // gaps between the bits of junk
        dot(x, y, ((px * Lx + py * Ly) < -R * 0.4 && !front) ? mix(col, '#0b0d1a', 0.5) : col);
      }
    };
    ringPass(false);
    // facets for the crystal moon: which of six faces a point is on
    const face = (x, y) => { let best = -1e9, bi = 0; for (let f = 0; f < 6; f++) { const a = f * Math.PI / 3 + 0.3, v = x * Math.cos(a) + y * Math.sin(a); if (v > best) { best = v; bi = f; } } return [best, bi]; };
    for (let y = -ext; y < ext; y++) for (let x = -ext; x < ext; x++) {
      const px = x + 0.5, py = y + 0.5, ang = Math.atan2(py, px);
      let rr = R * (1 + (P.lump || 0) * (Math.sin(ang * 3 + i) + 0.6 * Math.sin(ang * 5 + i * 2)));
      let d, fi = 0;
      if (P.kind === 'crystal') { const [b, bi] = face(px, py); d = b / (R * 0.95); fi = bi; } else d = Math.hypot(px, py) / rr;
      if (d > 1) continue;
      const nx = px / rr, ny = py / rr, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      let lit = nx * Lx + ny * Ly + nz * Lz;
      const sx = px / k, sy = py / k; // surface coordinates, the same at any size
      let col, glow = false;
      switch (P.kind) {
        case 'bands': { const b = Math.sin(sy * 1.15 + Math.sin(sx * 0.45) * 1.3); col = b > 0.5 ? L.bands[0] : b > -0.3 ? L.bands[1] : L.bands[2]; break; }
        case 'storm': {
          const b = Math.sin(sy * 0.9 + Math.sin(sx * 0.35) * 1.6); col = b > 0.4 ? L.bands[0] : b > -0.4 ? L.bands[1] : L.bands[2];
          const ex = sx + 2.5, ey = sy - 2, er = Math.hypot(ex, ey * 1.6), sw = Math.sin(Math.atan2(ey * 1.6, ex) * 2 + er * 1.4);
          if (er < 1.2) col = L.night; else if (er < 3.6 && sw > 0.2) col = L.storm; break;
        }
        case 'ice': {
          col = Math.abs(sy) > P.r * 0.65 ? '#ffffff' : noise(sx * 0.6, sy * 0.6, 3) > 0.55 ? L.bands[0] : L.bands[1];
          if (Math.abs(Math.sin(sx * 1.1 + sy * 0.5) + Math.sin(sx * 0.3 - sy * 1.3)) < 0.14) col = L.cracks; break;
        }
        case 'jungle': { // green continents with lighter coasts, deep and shallow seas, small ice caps, drifting clouds
          const n = noise(sx * 0.55 + 3, sy * 0.55, 5) * 0.7 + noise(sx * 1.3, sy * 1.3, 6) * 0.3;
          col = n > 0.62 ? L.bands[2] : n > 0.52 ? L.bands[1] : n > 0.47 ? L.bands[0] : n > 0.4 ? '#3a7ab0' : '#24507e';
          if (Math.abs(sy) > P.r * 0.9) col = '#e8f4f0';
          if (noise(sx * 0.9 + 11, sy * 2.2, 7) > 0.76) col = L.clouds; break;
        }
        case 'ocean': { const n = noise(sx * 0.8, sy * 0.8, 9); col = n > 0.68 ? '#c8b890' : n > 0.6 ? L.bands[0] : n > 0.35 ? '#3a5a7a' : '#2a4060'; if (Math.sin(sx * 0.6 - sy * 1.9 + 1) > 0.9) col = L.clouds; break; }
        case 'lava': { const n = noise(sx * 0.9, sy * 0.9, 13); col = L.bands[n > 0.5 ? 0 : 1]; if (Math.abs(n - 0.48) < 0.05) { col = L.lava[0]; glow = true; } if (Math.abs(n - 0.48) < 0.02) col = L.lava[1]; break; }
        case 'crystal': { const sh = [0.9, 0.55, 0.2, 0.1, 0.35, 0.7][fi]; col = sh > 0.6 ? L.bands[0] : sh > 0.3 ? L.bands[1] : L.bands[2]; lit = 0.2 + sh; if (d > 0.88) col = L.limb; if (Math.abs(Math.sin(sx * 1.7 - sy * 0.9)) < 0.12) col = '#ffffff'; break; }
        case 'dead': {
          col = noise(sx * 0.5, sy * 0.5, 21) > 0.5 ? L.bands[0] : L.bands[1];
          for (let cI = 0; cI < 4; cI++) { const cx = (hash(cI, 8) - 0.5) * P.r * 1.4, cy = (hash(cI, 9) - 0.5) * P.r * 1.4, cr = 0.9 + hash(cI, 10) * 1.3, e = Math.hypot(sx - cx, sy - cy); if (e < cr) col = e > cr - 0.6 ? L.limb : L.cracks; }
          break;
        }
        case 'dying': { col = noise(sx, sy, 31) > 0.5 ? L.bands[0] : L.bands[1]; break; }
        default: col = L.bands[1];
      }
      // light and night: a dithered edge between them; lava glows on the night side too
      const th = (lit + 0.12) * 4;
      if (th < BAYER[(y + 8) & 3][(x + 8) & 3]) { if (!glow) col = mix(col, L.night, 0.75); }
      else if (d > 0.82 && lit > 0.35) col = L.limb;
      if (P.kind === 'dying' && d > 0.75 && lit > 0) col = L.limb;
      dot(x, y, col);
    }
    ringPass(true);
    // moons and debris
    const disc = (mx, my, r, col, night) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x, y) <= r + 0.2) dot(mx + x, my + y, (x * Lx + y * Ly) < -0.3 * r ? night : col); };
    if (P.moons) P.moons.forEach(([dist, a, r]) => disc(Math.cos(a) * dist * k, Math.sin(a) * dist * k - 2 * k, Math.max(1, Math.round(r * k)), '#b0b8c8', '#4a5262'));
    if (P.redMoon) { // a little red moon: a lit, dithered ball with a few dark craters
      const [dist, a, mr0] = P.redMoon, mr = mr0 * k, mx = Math.cos(a) * dist * k, my = Math.sin(a) * dist * k;
      for (let y = -Math.ceil(mr); y <= Math.ceil(mr); y++) for (let x = -Math.ceil(mr); x <= Math.ceil(mr); x++) {
        const qx = (x + 0.5) / mr, qy = (y + 0.5) / mr, q2 = qx * qx + qy * qy; if (q2 > 1) continue;
        const lt = qx * Lx + qy * Ly + Math.sqrt(1 - q2) * Lz, cr = noise((x + 9) * 0.9 / k, (y + 9) * 0.9 / k, 41) > 0.66;
        let col = lt > 0.75 ? '#f08a5a' : lt > 0.4 ? '#c85a3a' : '#8a3a28'; if (cr) col = mix(col, '#4a1a18', 0.5);
        if ((lt + 0.12) * 4 < BAYER[(y + 8) & 3][(x + 8) & 3]) col = '#2a1218';
        dot(Math.floor(mx) + x, Math.floor(my) + y, col);
      }
    }
    if (P.debris) for (let n = 0; n < 9; n++) { const a = n * 0.7 + hash(n, 3), dd = R + 2 + hash(n, 4) * 3; dot(Math.cos(a) * dd, Math.sin(a) * dd * 0.6, n % 3 ? '#a09888' : '#e8e8e8'); }
    return c;
  }
  // cached pictures: by planet and by which of 16 directions the sun is in
  const pics = {};
  function pic(i, lx, ly) {
    const dir = (Math.round(Math.atan2(ly, lx) / (Math.PI / 8)) + 16) % 16, key = i + ':' + dir;
    if (!pics[key]) { const a = dir * Math.PI / 8; pics[key] = paint(i, Math.cos(a), Math.sin(a)); }
    return pics[key];
  }
  // a 22 x 22 icon for cards and buttons, lit from the upper left
  const iconCache = {};
  function icon(i) {
    if (iconCache[i]) return iconCache[i];
    const P = SHAPE[i % SHAPE.length], ext = Math.max(P.r + 1, P.ring ? P.ring.out + 1 : 0, P.moons ? P.moons[0][0] + 2 : 0, P.redMoon ? P.redMoon[0] + P.redMoon[2] + 1 : 0, P.debris ? P.r + 5 : 0);
    const k = Math.min(10 / ext, 1.5), src = paint(i, -0.7, -0.7, k), c = document.createElement('canvas'); c.width = c.height = 22;
    c.getContext('2d').drawImage(src, Math.round(11 - src.width / 2), Math.round(11 - src.height / 2));
    return (iconCache[i] = c);
  }

  // ---- the layout: a sun in the middle and the orbits round it ----
  let pos = [], sun = [0, 0], orbit = [];
  const seen = (S, i) => i < S.reached || !!E.colony(S, i);
  // how much room each planet needs round its middle (rings, moons and debris included)
  const room = i => { const P = SHAPE[i % SHAPE.length]; return Math.max(P.r, P.ring ? P.ring.out : 0, P.moons ? P.moons[0][0] + 1 : 0, P.redMoon ? P.redMoon[0] + P.redMoon[2] : 0, P.debris ? P.r + 4 : 0); };
  // where on its orbit each planet starts: picked once per screen size so every planet stays as far from the others (and
  // the sun) as it can. They all turn together, slowly, so the gaps between them never close up.
  let spread = null, spreadKey = '';
  function spreadOut(N, rx, ry) {
    const key = rx.join() + '|' + ry.join(); if (spread && spreadKey === key) return spread;
    const ang = [], PH = [0, 1.05, 2.1, 3.14, 4.19, 5.24];
    for (let i = 0; i < N; i++) {
      let bestA = 0, bestS = -1e9;
      for (let s = 0; s < 96; s++) {
        const a = s / 96 * Math.PI * 2; let worst = 1e9;
        for (const ph of PH) {
          const x = Math.cos(a + ph) * rx[i], y = Math.sin(a + ph) * ry[i];
          worst = Math.min(worst, Math.hypot(x, y) - room(i) - 13);
          for (let j = 0; j < i; j++) worst = Math.min(worst, Math.hypot(x - Math.cos(ang[j] + ph) * rx[j], y - Math.sin(ang[j] + ph) * ry[j]) - room(i) - room(j));
        }
        if (worst > bestS) { bestS = worst; bestA = a; }
      }
      ang.push(bestA);
    }
    spread = ang; spreadKey = key; return ang;
  }
  function layout(pad, cw, now) {
    const N = E.D.planets.length, cx = Math.round(-pad + cw / 2), cy = 110, Rx = cw / 2 - 12, Ry = Math.min(Rx * 0.9, H / 2 - 16), r0 = 26;
    sun = [cx, cy]; orbit = []; pos = [];
    const rx = [], ry = [];
    for (let i = 0; i < N; i++) { const f = (r0 + i * (Rx - r0) / (N - 1)) / Rx; rx.push(Rx * f); ry.push(Ry * f); orbit.push([Rx * f, Ry * f]); }
    const ang = spreadOut(N, rx, ry), turn = (now / 1000) * (2 * Math.PI / 1200); // one slow turn every 20 minutes
    for (let i = 0; i < N; i++) pos.push([Math.round(cx + Math.cos(ang[i] + turn) * rx[i]), Math.round(cy + Math.sin(ang[i] + turn) * ry[i])]);
  }
  // the background: deep space and faint dust clouds (drawn once per size); the stars and drifting dust go on top, live
  let back = null, backKey = '';
  function background(pad, cw, gal) {
    const key = pad + ':' + cw + ':' + gal; if (back && backKey === key) return back;
    const b = document.createElement('canvas'); b.width = cw; b.height = H; const g = b.getContext('2d');
    g.fillStyle = '#070816'; g.fillRect(0, 0, cw, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < cw; x++) { const n = noise(x / 22, y / 22, 40 + gal) * 0.7 + noise(x / 7, y / 7, 50 + gal) * 0.3; if (n > 0.62 && n - 0.62 > BAYER[y & 3][x & 3] * 0.25) { g.fillStyle = n > 0.7 ? '#1d1838' : '#120f28'; g.fillRect(x, y, 1, 1); } }
    back = b; backKey = key; return b;
  }
  // far stars that twinkle (each at its own pace; the bright ones flash a little cross), and specks of dust drifting about
  function sky(c, t, pad, cw, gal) {
    for (let k = 0; k < 160; k++) {
      const x = Math.floor(hash(k, 1 + gal) * cw) - pad, y = Math.floor(hash(k, 2 + gal) * H);
      const tw = Math.sin(t * (0.5 + hash(k, 8 + gal) * 1.6) + hash(k, 7 + gal) * 6.28), big = k % 11 === 0, mid = !big && k % 4 === 0;
      let col = big ? '#c9d1e0' : mid ? '#5a6478' : '#2a3048';
      if (tw > 0.75) col = big ? '#ffffff' : mid ? '#b8c2d8' : '#6a7490'; else if (tw < -0.7) col = big ? '#7a849a' : mid ? '#323a50' : null;
      if (col) px(c, col, x, y);
      if (big && tw > 0.93) { px(c, '#5a6478', x - 1, y); px(c, '#5a6478', x + 1, y); px(c, '#5a6478', x, y - 1); px(c, '#5a6478', x, y + 1); }
    }
    for (let k = 0; k < 40; k++) {
      const a = hash(k, 21 + gal) * 6.28, v = 0.5 + hash(k, 22 + gal) * 1.5; // which way and how fast (pixels a second)
      let x = (hash(k, 23 + gal) * cw + Math.cos(a) * v * t + Math.sin(t * 0.31 + k) * 4) % cw; if (x < 0) x += cw;
      let y = (hash(k, 24 + gal) * H + Math.sin(a) * v * t + Math.cos(t * 0.23 + k * 1.7) * 4) % H; if (y < 0) y += H;
      const f = Math.sin(t * 0.7 + k * 2.3);
      if (f > -0.5) px(c, f > 0.55 ? '#6a5ea0' : '#3a3266', Math.floor(x) - pad, Math.floor(y));
    }
  }
  function drawSun(c, t, gal) {
    const [cx, cy] = sun, C = SUNS[gal % SUNS.length], pulse = Math.sin(t * 1.3) * 0.6;
    for (let dy = -13; dy <= 13; dy++) for (let dx = -13; dx <= 13; dx++) {
      const d = Math.hypot(dx, dy), b = BAYER[(dy + 16) & 3][(dx + 16) & 3];
      let col = null;
      if (d < 4.5 + pulse * 0.3) col = C[3]; else if (d < 6.5 + pulse * 0.5) col = C[2];
      else if (d < 9 + pulse) col = (9 + pulse - d) / 2.5 > b ? C[2] : C[1];
      else if (d < 12.5 + pulse) col = (12.5 + pulse - d) / 4 * 0.7 > b ? C[1] : (12.5 - d) / 4 * 0.5 > b ? C[0] : null;
      if (col) px(c, col, cx + dx, cy + dy);
    }
    // a few flares
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + t * 0.2, r = 9 + Math.sin(t * 2 + k) * 1.5; px(c, C[2], cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  }

  function draw(c, S, t, pad = 0, cw = W) {
    const now = Date.now(), N = E.D.planets.length; layout(pad, cw, now);
    if (G.p !== null) { const q = Math.min(1, (performance.now() - G.t0) / 380); if (q < 1) drawMap(c, S, t, pad, cw); drawGlobe(c, S, t, pad, cw, q); return; }
    if (G.leave) { // Back to galaxy: the zoom-in played backwards
      const q = 1 - (performance.now() - G.leave.t0) / 560; // a little slower than the zoom in
      if (q > 0) { drawMap(c, S, t, pad, cw); drawGlobe(c, S, t, pad, cw, q, G.leave.p); return; }
      G.leave = null;
    }
    drawMap(c, S, t, pad, cw);
  }
  const routeDir = {}; // trade route id: which way round the sun its lane goes (1 or -1)
  function drawMap(c, S, t, pad, cw) {
    const N = E.D.planets.length;
    c.drawImage(background(pad, cw, S.galaxy || 0), -pad, 0); sky(c, t, pad, cw, S.galaxy || 0);
    const sel = galSel === null ? S.at : galSel, F = !!S.feat.freight, rush = F ? E.rushAt(S) : null, pick = routePick && routePick.g ? routePick : null;
    // the orbits: dotted, brighter for planets you have reached, brightest for the one you are looking at
    const [cx, cy] = sun;
    orbit.forEach(([rx, ry], i) => {
      const n = Math.ceil((rx + ry) * Math.PI / 2), col = i === sel && !pick ? '#6a5a30' : seen(S, i) ? '#323a56' : '#1e2236', step = seen(S, i) ? 2 : 4;
      for (let k = 0; k < n; k += step) { const a = k / n * Math.PI * 2; px(c, col, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
    });
    drawSun(c, t, S.galaxy || 0);
    // trade routes: a bright green lane that sweeps round the sun along the orbits (never through it), dashes flowing to
    // the buyer, a green freighter dot going back and forth
    const e = orbit.length ? orbit[0][1] / orbit[0][0] : 1, polar = (x, y) => [Math.hypot(x - cx, (y - cy) / e), Math.atan2((y - cy) / e, x - cx)];
    E.routes(S).forEach(r => {
      const [x0, y0] = pos[r.p % N], [x1, y1] = pos[r.q % N], on = E.routeState(S, r) === 'ok', R = SHAPE[r.p % N].r;
      if (r.p === r.q) { if (on && blink(t, 1.5, r.id)) for (let a = 0; a < 24; a++) px(c, '#5dff6a', x0 + Math.cos(a / 3.82) * (R + 5), y0 + Math.sin(a / 3.82) * (R + 5)); return; }
      const [r0, a0] = polar(x0, y0), [r1, a1p] = polar(x1, y1); let da = a1p - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      // which way round: the side that passes the fewest other planets (planets nearly opposite each other with both sides
      // clear go round the right). Once picked, a route keeps its side, so it never flips as the planets drift; it only
      // changes when that way gets clearly long, or a planet drifts onto it while the other side is clear.
      const alt = da - Math.sign(da || 1) * 2 * Math.PI, keep = routeDir[r.id];
      const crowd = (d, m) => { let hits = 0; for (let j = 0; j < N; j++) { if (j === r.p % N || j === r.q % N) continue; const [px_, py_] = pos[j], lim = SHAPE[j % SHAPE.length].r + m;
        for (let k = 1; k < 24; k++) { const q = k / 24, rr = r0 + (r1 - r0) * q + Math.sin(Math.PI * q) * 5, a = a0 + d * q; if (Math.hypot(cx + Math.cos(a) * rr - px_, cy + Math.sin(a) * rr * e - py_) < lim) { hits++; break; } } } return hits; };
      if (keep) {
        const d = Math.sign(da) === keep ? da : alt, o = d === da ? alt : da;
        da = Math.abs(d) >= Math.PI + 0.7 ? o : Math.abs(o) < Math.PI + 0.7 && crowd(d, 3) > 0 && crowd(o, 9) === 0 ? o : d;
      } else if (Math.abs(da) > Math.PI - 1.2) {
        const cd = crowd(da, 6), ca = crowd(alt, 6);
        if (ca < cd || (ca === cd && Math.abs(da) > Math.PI - 0.7 && Math.cos(a0 + alt / 2) > Math.cos(a0 + da / 2))) da = alt;
      }
      routeDir[r.id] = Math.sign(da) || 1;
      const at = q => { const rr = r0 + (r1 - r0) * q + Math.sin(Math.PI * q) * 5, a = a0 + da * q; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * e]; };
      const n = Math.ceil((Math.abs(da) * Math.max(r0, r1) + Math.abs(r1 - r0)) / 1.1) + 2;
      for (let k = 0; k <= n; k++) { const [x, y] = at(k / n); px(c, !on ? '#1f4a26' : (k - Math.floor(t * 12)) % 6 < 2 ? '#e0ffd8' : '#4cf060', x, y); }
      if (on) { const f = (t * 0.16 + r.id * 0.37) % 2, [fx, fy] = at(f < 1 ? f : 2 - f); px(c, '#0b2a10', fx - 2, fy - 1, 4, 3); px(c, '#0b2a10', fx - 1, fy - 2, 2, 5); px(c, '#6cff7a', fx - 1, fy - 1, 2, 3); px(c, '#6cff7a', fx - 2, fy, 4, 1); px(c, '#e0ffd8', fx - 1, fy - 1, 1, 1); } // the freighter: a green dot a little thicker than the lane
    });
    // the planets, back ones first so nearer ones overlap them
    const order = pos.map((p, i) => i).sort((a, b) => pos[a][1] - pos[b][1]);
    for (const i of order) {
      const [x, y] = pos[i], ok = seen(S, i), R = SHAPE[i % SHAPE.length].r, im = pic(i, cx - x, cy - y);
      if (!ok) c.globalAlpha = 0.35;
      c.drawImage(im, x - im.width / 2, y - im.height / 2); c.globalAlpha = 1;
      if (!ok) drawText(c, '?', x - 1, y - 2, '#8a93a8');
      if (E.colony(S, i)) { const tx = x + R - 1, ty = y + R - 2; px(c, '#0b0d1a', tx, ty, 6, 5); px(c, '#a6f06a', tx + 1, ty + 1, 4, 3); px(c, '#0b0d1a', tx + 2, ty + 2, 2, 2); } // a town
      if (i === S.at) { const b = Math.floor(t * 3) % 2, ay = y - R - 9 + b; px(c, '#ffd34d', x - 2, ay, 5, 1); px(c, '#ffd34d', x - 1, ay + 1, 3, 1); px(c, '#ffd34d', x, ay + 2, 1, 1); }
      if (rush && rush.q === i && blink(t, 2)) drawText(c, '!', x + R + 2, y - R - 6, '#e2453c');
      if (pick && E.canReach(S, i)) { const idx = E.goodIdx(S, i, pick.g), s = Math.round(idx * 100) + '%'; drawText(c, s, x - Math.round(textWidth(s) / 2), y + R + 3, idx >= 1 ? '#a6f06a' : '#e2453c'); }
      if (i === sel && !pick) { const o = R + 4 + (blink(t, 2) ? 1 : 0), col = '#ffd34d'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(c, col, x + sx * o - (sx > 0 ? 3 : 0), y + sy * o, 4, 1); px(c, col, x + sx * o, y + sy * o - (sy > 0 ? 3 : 0), 1, 4); } }
    }
    if (!pick) { const nm = E.D.planets[sel].n.toUpperCase(), [sx, sy] = pos[sel], R = SHAPE[sel % SHAPE.length].r, lx = Math.max(-pad + 2, Math.min(W + pad - textWidth(nm) - 2, sx - textWidth(nm) / 2)); const ly = sy < sun[1] ? (sy - R - 13 < 22 ? sy + R + 6 : sy - R - 13) : (sy + R + 6 > H - 8 ? sy - R - 13 : sy + R + 6); px(c, '#070816', lx - 1, ly - 1, textWidth(nm) + 2, 8); drawText(c, nm, lx, ly, '#ffd34d'); } // on the side away from the sun
    // header: the galaxy's name
    const name = E.galaxyName(S.galaxy).toUpperCase(), sub = pick ? 'TAP WHERE TO SELL' : 'TAP A PLANET';
    drawText(c, name, Math.round(W / 2 - textWidth(name) / 2), 4, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 12, '#8a93a8');
  }
  // what a tap means: 'back', a planet number, or null
  function hit(x, y) {
    let best = null, bd = 1e9; pos.forEach(([px_, py], i) => { const d = Math.hypot(x - px_, y - py), reach = Math.max(14, room(i) + 4); if (d < reach && d - room(i) * 0.3 < bd) { bd = d - room(i) * 0.3; best = i; } });
    return best;
  }

  // ================= the globe: tap a planet on the map and it zooms in; drag to turn it, Scout shows its ore deposits =================
  // G.p: the planet looked at (null on the map). rot turns it round its axis, tilt leans it towards you.
  const G = { p: null, t0: 0, rot: 0, tilt: 0.35, scout: false, pick: null, drag: null, vel: 0, idle: 0, img: null, key: '' };
  const LIGHT = (() => { const v = [-0.45, -0.55, 0.75], l = Math.hypot(...v); return v.map(x => x / l); })();
  const hash3 = (a, b, c) => { let h = Math.imul(a + 0x9e37, 374761393) ^ Math.imul(b + 0x7f4a, 668265263) ^ Math.imul(c + 0x1b87, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise3(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), h = (a, b, c) => hash3(a + s * 17, b - s * 31, c + s * 7);
    const l = (a, b, f) => a + (b - a) * f;
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
      l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
  }
  const fbm = (x, y, z, s) => noise3(x, y, z, s) * 0.65 + noise3(x * 2.3, y * 2.3, z * 2.3, s + 9) * 0.35;
  const toV = (lon, lat) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  const wrapA = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  // a point on the planet to where it shows on the screen (nx, ny across the disc, nz > 0 faces you)
  function project(v) {
    const cr = Math.cos(G.rot), sr = Math.sin(G.rot), ct = Math.cos(G.tilt), st = Math.sin(G.tilt);
    const x1 = v[0] * cr - v[2] * sr, z1 = v[0] * sr + v[2] * cr, y1 = v[1];
    return [x1, y1 * ct - z1 * st, y1 * st + z1 * ct];
  }
  function unproject(nx, ny, nz) {
    const cr = Math.cos(G.rot), sr = Math.sin(G.rot), ct = Math.cos(G.tilt), st = Math.sin(G.tilt);
    const y1 = ny * ct + nz * st, z1 = -ny * st + nz * ct;
    return [nx * cr + z1 * sr, y1, -nx * sr + z1 * cr];
  }
  // the colour of the surface at a point v (unit vector), by the planet's kind
  const STORMS = { bands: [0.9, 0.3, 0.42, 0.16], storm: [0, 0.18, 0.7, 0.3] }; // lon, lat, half width, half height
  function surface(i, v, L, P, bay = 0.5) {
    const [x, y, z] = v; let lat = Math.asin(y), lon = Math.atan2(x, z);
    switch (P.kind) {
      case 'bands': case 'storm': {
        const st = STORMS[P.kind], dl = wrapA(lon - st[0]) * Math.cos(lat), dd = lat - st[1], r = Math.hypot(dl / st[2], dd / st[3]);
        let sl = lat;
        if (r < 1.7) { const a = Math.max(0, 1 - r / 1.7) ** 2 * 2.8, ca = Math.cos(a), sa = Math.sin(a), u = dl / st[2] * st[3]; sl = st[1] + u * sa + dd * ca; }
        if (P.kind === 'storm' && r < 0.16) return L.night;
        if (r < 0.95 && Math.min(1, (1 - r / 0.95) * 1.7) > bay) return L.storm; // the storm thins out into the bands round it
        const b = Math.sin(sl * (P.kind === 'storm' ? 8 : 10) + Math.sin(lon * 3) * 0.7 + fbm(x * 2, y * 2, z * 2, i) * 1.8);
        return b > 0.45 ? L.bands[0] : b > -0.35 ? L.bands[1] : L.bands[2];
      }
      case 'ice': {
        if (Math.abs(y) > 0.8 - fbm(x * 3, y * 3, z * 3, 4) * 0.15) return '#ffffff';
        if (Math.abs(fbm(x * 3, y * 3, z * 3, 7) - 0.5) < 0.025) return L.cracks;
        return fbm(x * 2.5, y * 2.5, z * 2.5, 3) > 0.52 ? L.bands[0] : L.bands[1];
      }
      case 'jungle': {
        if (fbm(x * 3 + 5, y * 6, z * 3, 11) > 0.68) return L.clouds;
        const n = fbm(x * 2.2, y * 2.2, z * 2.2, 5); return n > 0.6 ? L.bands[0] : n > 0.47 ? L.bands[1] : '#2a5a8a';
      }
      case 'ocean': {
        if (fbm(x * 3, y * 7, z * 3, 12) > 0.7) return L.clouds;
        const n = fbm(x * 2.2, y * 2.2, z * 2.2, 9); return n > 0.66 ? '#c8b890' : n > 0.6 ? L.bands[0] : n > 0.4 ? '#3a5a7a' : '#2a4060';
      }
      case 'lava': {
        const n = fbm(x * 2.6, y * 2.6, z * 2.6, 13), e = Math.abs(n - 0.5);
        return e < 0.015 ? L.lava[1] : e < 0.04 ? L.lava[0] : L.bands[n > 0.5 ? 0 : 1];
      }
      case 'crystal': {
        let best = -2, bi = 0; for (let f = 0; f < 14; f++) { const c = FACETS[f], d = c[0] * x + c[1] * y + c[2] * z; if (d > best) { best = d; bi = f; } }
        if (best < 0.93 && Math.abs(Math.sin(x * 9 - y * 5 + z * 3)) < 0.06) return '#ffffff';
        const sh = (bi * 0.37) % 1; // each facet keeps its own shade as the globe turns (shading by the light flipped whole facets)
        return sh > 0.62 ? L.bands[0] : sh > 0.25 ? L.bands[1] : L.bands[2];
      }
      case 'dead': {
        for (let k = 0; k < 14; k++) { const c = CRATERS[k], d = Math.acos(Math.max(-1, Math.min(1, c[0] * x + c[1] * y + c[2] * z))); if (d < c[3]) return d > c[3] * 0.75 ? L.limb : L.cracks; }
        return fbm(x * 2, y * 2, z * 2, 21) > 0.5 ? L.bands[0] : L.bands[1];
      }
      case 'dying': return fbm(x * 3, y * 3, z * 3, 31) > 0.5 ? L.bands[0] : L.bands[1];
      default: return L.bands[1];
    }
  }
  const FACETS = Array.from({ length: 14 }, (_, k) => toV(hash(k, 71) * 6.28, Math.asin(hash(k, 72) * 2 - 1)));
  const CRATERS = Array.from({ length: 14 }, (_, k) => [...toV(hash(k, 81) * 6.28, Math.asin(hash(k, 82) * 1.8 - 0.9)), 0.12 + hash(k, 83) * 0.2]);
  const RGB = {}; const rgbOf = h => RGB[h] || (RGB[h] = rgb(h));
  // the globe's picture, redrawn only when it has turned by about a pixel
  function globeImg(i, R, t = 0) {
    const step = 0.7 / R, cloudA = Math.round(t * 0.05 / step) * step, key = i + ':' + R + ':' + Math.round(G.rot / step) + ':' + Math.round(G.tilt / step) + ':' + cloudA;
    if (G.img && G.key === key) return G.img;
    const P = SHAPE[i % SHAPE.length], L = Scene.look(i % E.D.planets.length), S2 = R * 2 + 1;
    const cv = G.img && G.img.width === S2 ? G.img : Object.assign(document.createElement('canvas'), { width: S2, height: S2 });
    const g = cv.getContext('2d'), id = g.createImageData(S2, S2), d = id.data, night = rgbOf(L.night), limb = rgbOf(L.limb), cloudRGB = rgbOf(L.clouds || '#dfe6f0');
    for (let py = 0; py < S2; py++) for (let px_ = 0; px_ < S2; px_++) {
      const nx = (px_ - R) / R, ny = (py - R) / R, r2 = nx * nx + ny * ny; if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2), lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      const b = BAYER[py & 3][px_ & 3], v = unproject(nx, ny, nz);
      let col = rgbOf(surface(i, v, L, P, b));
      // a thin cloud layer that drifts round on its own, dithered at the edges and thinner towards the rim
      const cr_ = Math.cos(cloudA), sr_ = Math.sin(cloudA), cxv = v[0] * cr_ + v[2] * sr_, czv = -v[0] * sr_ + v[2] * cr_;
      const cn = fbm(cxv * 2.4, v[1] * 5, czv * 2.4, 77 + i), cd = (cn - 0.6) * 5 * (0.4 + 0.6 * nz);
      if (cd > BAYER[(py + 2) & 3][(px_ + 1) & 3]) col = col.map((x, k) => x + (cloudRGB[k] - x) * 0.8);
      if (lit < -0.05 || (lit < 0.2 && (lit + 0.05) / 0.25 < b)) col = col.map((v, k) => v + (night[k] - v) * 0.6);
      else if (r2 > 0.9 && lit > 0.45) col = limb;
      const o = (py * S2 + px_) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    g.putImageData(id, 0, 0); G.img = cv; G.key = key; return cv;
  }
  // where the globe sits: middle of the picture, as big as fits above the buttons
  const globeAt = cw => { const R = Math.max(30, Math.min(Math.floor((cw - 12) / 2), 70)); return { R, x: Math.round(W / 2), y: 100 }; };
  let lastGeo = null;
  function drawGlobe(c, S, t, pad, cw, q, i = G.p) {
    const geo = globeAt(cw), e = q * q * (3 - 2 * q), [fx, fy] = pos[i] || [geo.x, geo.y];
    const R = Math.max(3, Math.round(SHAPE[i % SHAPE.length].r + (geo.R - SHAPE[i % SHAPE.length].r) * e)), X = Math.round(fx + (geo.x - fx) * e), Y = Math.round(fy + (geo.y - fy) * e);
    if (q >= 1) { c.drawImage(background(pad, cw, S.galaxy || 0), -pad, 0); sky(c, t, pad, cw, S.galaxy || 0); }
    else { c.globalAlpha = e; c.drawImage(background(pad, cw, S.galaxy || 0), -pad, 0); sky(c, t, pad, cw, S.galaxy || 0); c.globalAlpha = 1; } // the same sky fades over the map, so the stars never jump
    // turning: dragging, then it coasts to a stop; left alone a while, it turns slowly by itself
    const dt = Math.min(0.1, (t - (G.lastT || t))); G.lastT = t;
    if (!G.drag) { if (Math.abs(G.vel) > 0.01) { G.rot += G.vel * dt; G.vel *= Math.pow(0.04, dt); } else { G.vel = 0; if (t - G.idle > 4 && !G.pick) G.rot += 0.07 * dt; } }
    // near the small end of the zoom the big globe melts into the map's own picture of the planet, so the swap never shows
    const img = globeImg(i, R, t); if (q < 1) c.globalAlpha = G.leave ? Math.min(1, q / 0.3) : Math.min(1, Math.max(0, (q - 0.08) / 0.5)) ** 1.5; c.drawImage(img, X - R, Y - R); c.globalAlpha = 1; // going back it stays solid longer and fades only at the end
    lastGeo = { x: X, y: Y, R };
    if (q < 1) return;
    const N = E.D.planets.length, pr = (v, dot) => { const [nx, ny, nz] = project(v); return nz > 0.08 ? [Math.round(X + nx * R), Math.round(Y + ny * R), nz] : null; };
    // the reach round the picked spot: a dotted ring
    const ring = (site, col) => {
      const v = toV(site.lon, site.lat), up = Math.abs(v[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const a = [v[1] * up[2] - v[2] * up[1], v[2] * up[0] - v[0] * up[2], v[0] * up[1] - v[1] * up[0]], al = Math.hypot(...a); a.forEach((_, k) => a[k] /= al);
      const b2 = [v[1] * a[2] - v[2] * a[1], v[2] * a[0] - v[0] * a[2], v[0] * a[1] - v[1] * a[0]], rr = E.D.depCfg.reach, cr = Math.cos(rr), sr = Math.sin(rr);
      for (let k = 0; k < 48; k += 2) { if ((k / 2 + Math.floor(t * 6)) % 3 === 0) continue; const th = k / 48 * Math.PI * 2, w = v.map((x, j) => x * cr + (a[j] * Math.cos(th) + b2[j] * Math.sin(th)) * sr), s2 = pr(w); if (s2) { px(c, '#0b0d1a', s2[0] - 1, s2[1] - 1, 3, 3); px(c, col, s2[0], s2[1]); } }
    };
    // deposits (Scout on)
    if (G.scout) E.depositsOf(i).forEach((dp, k) => {
      const s2 = pr(toV(dp.lon, dp.lat)); if (!s2) return; const [x, y] = s2, col = E.D.deposits[dp.k].c, big = dp.rich ? 3 : 2;
      for (let dy = -big - 1; dy <= big + 1; dy++) for (let dx = -big - 1; dx <= big + 1; dx++) { const m = Math.abs(dx) + Math.abs(dy); if (m <= big + 1) px(c, m <= big ? col : '#0b0d1a', x + dx, y + dy); }
      if (dp.rich && blink(t, 1.5, k)) px(c, '#ffffff', x, y - 1);
    });
    const col = E.colony(S, i);
    if (col && col.site) { ring(col.site, '#a6f06a'); const s2 = pr(toV(col.site.lon, col.site.lat)); if (s2) { const [x, y] = s2; px(c, '#0b0d1a', x - 3, y - 3, 7, 6); px(c, '#a6f06a', x - 2, y - 2, 5, 4); px(c, '#0b0d1a', x - 1, y - 1, 2, 3); px(c, '#a6f06a', x - 1, y - 4, 3, 1); px(c, '#a6f06a', x, y - 5, 1, 1); } }
    if (G.pick) { ring(G.pick, '#ffd34d'); const s2 = pr(toV(G.pick.lon, G.pick.lat)); if (s2) { // a little flag on a pole
      const [x, y] = s2, f = blink(t, 2) ? 0 : 1; px(c, '#0b0d1a', x - 1, y - 10, 3, 11); px(c, '#0b0d1a', x + 1, y - 11, 7, 6); px(c, '#e3e8f2', x, y - 9, 1, 10); px(c, '#ffd34d', x + 1, y - 10 + f, 5, 4); px(c, '#0b0d1a', x - 2, y, 5, 2); px(c, '#ffd34d', x - 1, y, 3, 1); } }
    // header and the Scout key (the Scout button is in the menu below)
    const name = E.D.planets[i].n.toUpperCase(), sub = col && col.site ? E.town(i).town.toUpperCase() : 'DRAG TO TURN';
    drawText(c, name, Math.round(W / 2 - textWidth(name) / 2), 4, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 12, '#8a93a8');
    if (G.scout) {
      const ks = (E.town(i).dep || []).map(k => E.D.deposits[k]), wsum = ks.reduce((a, D2) => a + textWidth(D2.n.toUpperCase()) + 12, -4);
      let lx = Math.round(W / 2 - wsum / 2); const ly = 21;
      ks.forEach(D2 => { const nm = D2.n.toUpperCase(); px(c, '#0b0d1a', lx, ly, 6, 6); px(c, D2.c, lx + 1, ly + 1, 4, 4); drawText(c, nm, lx + 8, ly + 1, '#e3e8f2'); lx += textWidth(nm) + 12; });
    }
  }
  function focus(i) { if (G.p !== i) { G.leave = null; G.p = i; G.pick = null; G.rot = 0.6; G.tilt = 0.35; G.vel = 0; G.key = ''; G.idle = -10; } G.t0 = performance.now(); }
  function unfocus() { if (G.p !== null) G.leave = { p: G.p, t0: performance.now() }; G.p = null; G.pick = null; G.drag = null; }
  // touch on the globe: press, drag to turn, lift; a lift that barely moved is a tap
  function down(x, y) {
    if (G.p === null) return false;
    G.drag = { x, y, x0: x, y0: y, moved: 0, t: performance.now() }; G.vel = 0; return true;
  }
  function move(x, y) {
    const d = G.drag; if (!d || !lastGeo) return;
    const dx = x - d.x, dy = y - d.y; d.moved += Math.abs(dx) + Math.abs(dy); d.x = x; d.y = y;
    if (d.moved < 3) return;
    const now = performance.now(), R = lastGeo.R;
    G.rot -= dx / R; G.tilt = Math.max(-1.2, Math.min(1.2, G.tilt - dy / R));
    G.vel = (-dx / R) / Math.max(0.016, (now - d.t) / 1000); d.t = now; G.idle = Scene.time();
  }
  function up(x, y) {
    const d = G.drag; G.drag = null; if (!d) return null;
    G.idle = Scene.time();
    if (d.moved >= 3) { if (performance.now() - d.t > 120) G.vel = 0; return null; }
    const g = lastGeo; if (!g) return null;
    const nx = (x - g.x) / g.R, ny = (y - g.y) / g.R, r2 = nx * nx + ny * ny; if (r2 > 1.15) return 'back'; if (r2 > 1) return null; // a tap in space beside the globe goes back to the galaxy map
    const v = unproject(nx, ny, Math.sqrt(1 - r2)); G.vel = 0;
    G.pick = { lon: Math.atan2(v[0], v[2]), lat: Math.asin(Math.max(-1, Math.min(1, v[1]))) };
    return { spot: G.pick };
  }
  // keys and the mouse wheel on desktop: turn it a step
  function nudge(dr, dt) { if (G.p === null) return; G.rot += dr; G.tilt = Math.max(-1.2, Math.min(1.2, G.tilt + dt)); G.vel = 0; G.idle = Scene.time(); }
  return { draw, hit, icon, spots: () => pos, nudge, dragging: () => !!G.drag, focus, unfocus, focused: () => G.p, pick: () => G.pick, clearPick: () => { G.pick = null; }, scout: () => G.scout, toggleScout: () => { G.scout = !G.scout; }, down, move, up };
})();
