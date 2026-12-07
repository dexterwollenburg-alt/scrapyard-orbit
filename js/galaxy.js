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
    // the Breaker's Yard: inside (a quick flash of the station growing past you, then the counter), zoomed in, or zooming back out
    if (ST.inside) { const q = (performance.now() - ST.in0) / 420; if (q < 1) { drawStation(c, S, t, pad, cw, 1); c.globalAlpha = q; drawInside(c, S, t, pad, cw); c.globalAlpha = 1; } else drawInside(c, S, t, pad, cw); return; }
    if (ST.out0) { const q = (performance.now() - ST.out0) / 360; if (q < 1) { drawInside(c, S, t, pad, cw); c.globalAlpha = q; drawStation(c, S, t, pad, cw, 1); c.globalAlpha = 1; return; } ST.out0 = 0; }
    if (ST.on) { const q = Math.min(1, (performance.now() - ST.t0) / 380); if (q < 1) drawMap(c, S, t, pad, cw); drawStation(c, S, t, pad, cw, q); return; }
    if (ST.leave) { const q = 1 - (performance.now() - ST.leave) / 560; if (q > 0) { drawMap(c, S, t, pad, cw); drawStation(c, S, t, pad, cw, q); return; } ST.leave = 0; }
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
    lastPad = pad; stShown = !pick && !!S.feat.expeditions; if (stShown) drawStationMap(c, S, t, pad);
  }
  // what a tap means: 'station', a planet number, or null
  let lastPad = 0;
  function hit(x, y) {
    if (ST.on || ST.inside) return null;
    const [sx, sy] = stAt(lastPad); if (!routePick && stShown && Math.hypot(x - sx, y - sy) < 14) return 'station';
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
  // (left alone it turns and its clouds drift, so it is redrawn at most about 7 times a second then; dragging stays smooth)
  function globeImg(i, R, t = 0) {
    const step = 0.7 / R, cloudA = Math.round(t * 0.05 / step) * step, key = i + ':' + R + ':' + Math.round(G.rot / step) + ':' + Math.round(G.tilt / step) + ':' + cloudA;
    if (G.img && G.key === key) return G.img;
    if (G.img && G.imgR === R && G.imgI === i && !G.drag && t - (G.imgT || 0) < 0.14 && t >= (G.imgT || 0)) return G.img;
    G.imgR = R; G.imgI = i; G.imgT = t;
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
    // zooming: the full-size globe, drawn smaller (it used to be redrawn at every size on the way)
    const img = globeImg(i, q < 1 ? geo.R : R, t); if (q < 1) c.globalAlpha = G.leave ? Math.min(1, q / 0.3) : Math.min(1, Math.max(0, (q - 0.08) / 0.5)) ** 1.5; c.drawImage(img, X - R, Y - R, R * 2 + 1, R * 2 + 1); c.globalAlpha = 1; // going back it stays solid longer and fades only at the end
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
  // ================= the Breaker's Yard: a shipbreaking station in the open space below the planets =================
  // Tap it on the map and it zooms in like a planet (drag to turn it). Trade flies you inside, where Rusk runs the counter.
  // The station is a cloud of little surface points (each with a normal) turned in 3D, drawn with a depth buffer and lit
  // like the globes. On the map the same model is drawn tiny, so the zoom grows the very same picture.
  const ST = { on: false, t0: 0, leave: 0, inside: false, in0: 0, out0: 0, img: null, key: '' };
  let stShown = false; // Rusk's station is on the map (expeditions are open)
  const stAt = pad => [Math.round(-pad + 22), H - 26]; // the bottom-left corner, outside every orbit
  let MODEL = null; const CRANE = [], LOAD = [], SHIPA = [], SHIPB = [];
  function model() {
    if (MODEL) return MODEL;
    const P = [], st = 1 / 95, TAU = Math.PI * 2; let tgt = P;
    const add = (x, y, z, nx, ny, nz, c, glow) => Array.isArray(c) ? tgt.push([x, y, z, nx, ny, nz, c[0], c[1] ? 1 : 0]) : tgt.push([x, y, z, nx, ny, nz, c, glow ? 1 : 0]);
    // a box of panels; col is a colour or fn(x, y, z) giving [colour, glow]
    const box = (x0, x1, y0, y1, z0, z1, col) => {
      const put = (x, y, z, nx, ny, nz) => { const r = typeof col === 'function' ? col(x, y, z) : col; Array.isArray(r) ? add(x, y, z, nx, ny, nz, r[0], r[1]) : add(x, y, z, nx, ny, nz, r); };
      for (let a = x0; a <= x1 + 1e-9; a += st) for (let b = y0; b <= y1 + 1e-9; b += st) { put(a, b, z0, 0, 0, -1); put(a, b, z1, 0, 0, 1); }
      for (let a = x0; a <= x1 + 1e-9; a += st) for (let b = z0; b <= z1 + 1e-9; b += st) { put(a, y0, b, 0, -1, 0); put(a, y1, b, 0, 1, 0); }
      for (let a = y0; a <= y1 + 1e-9; a += st) for (let b = z0; b <= z1 + 1e-9; b += st) { put(x0, a, b, -1, 0, 0); put(x1, a, b, 1, 0, 0); }
    };
    // a cylinder along x, y or z
    const cyl = (ax, a0, a1, r, c1, c2, col) => {
      for (let a = a0; a <= a1 + 1e-9; a += st) for (let th = 0; th < TAU; th += st / Math.max(r, st)) {
        const u = Math.cos(th), v = Math.sin(th), cc = typeof col === 'function' ? col(a, th) : col;
        if (ax === 'x') add(a, c1 + u * r, c2 + v * r, 0, u, v, cc); else if (ax === 'y') add(c1 + u * r, a, c2 + v * r, u, 0, v, cc); else add(c1 + u * r, c2 + v * r, a, u, v, 0, cc);
      }
      for (let rr = 0; rr < r; rr += st) for (let th = 0; th < TAU; th += st / Math.max(rr, st)) { // end caps
        const u = Math.cos(th) * rr, v = Math.sin(th) * rr, cc = typeof col === 'function' ? col(a0, th) : col;
        if (ax === 'x') { add(a0, c1 + u, c2 + v, -1, 0, 0, cc); add(a1, c1 + u, c2 + v, 1, 0, 0, cc); }
        else if (ax === 'y') { add(c1 + u, a0, c2 + v, 0, -1, 0, cc); add(c1 + u, a1, c2 + v, 0, 1, 0, cc); }
        else { add(c1 + u, c2 + v, a0, 0, 0, -1, cc); add(c1 + u, c2 + v, a1, 0, 0, 1, cc); }
      }
    };
    const stripe = (k, a, b) => (Math.floor(k / 0.05) % 2 ? a : b); // hazard stripes and truss bands
    // ---- the hub: an upright drum of panels with window bands, a tapered base and docking ports ----
    const HR = 0.22;
    for (let a = 0; a < TAU; a += st / HR) for (let y = -0.5; y <= 0.5; y += st) {
      const band = Math.abs(((y + 0.5) * 10) % 2.5 - 1.2) < 0.18, win = band && Math.floor(a * 9) % 3 === 0, seam = Math.floor(a / TAU * 24 + 0.5) !== Math.floor(a / TAU * 24 + 0.5 + st / HR * 3.8);
      add(Math.cos(a) * HR, y, Math.sin(a) * HR, Math.cos(a), 0, Math.sin(a), win ? '#ffd34d' : band ? '#4a5262' : seam ? '#5e6678' : Math.floor(y * 6 + 9) % 2 ? '#8a93a8' : '#7d869a', win);
    }
    // the top deck: radial panels with seams, a hazard ring round the mast's base, a raised rim, four equipment boxes and a lit hatch
    for (let r = 0; r <= HR; r += st) for (let a = 0; a < TAU; a += st / Math.max(r, st)) {
      const seam = Math.abs(((a / TAU * 8) % 1) - 0.5) > 0.46 || Math.abs(r - 0.13) < 0.006, haz = r > 0.055 && r < 0.08;
      add(Math.cos(a) * r, 0.5, Math.sin(a) * r, 0, 1, 0, haz ? (Math.floor(a / TAU * 16) % 2 ? '#ffd34d' : '#1a1420') : seam ? '#4a5262' : Math.floor(a / TAU * 8) % 2 ? '#7a8296' : '#6b7387');
    }
    for (let y = 0.5; y <= 0.53; y += st) for (let a = 0; a < TAU; a += st / HR) { add(Math.cos(a) * HR, y, Math.sin(a) * HR, Math.cos(a), 0, Math.sin(a), '#4a5262'); add(Math.cos(a) * (HR - 0.02), y, Math.sin(a) * (HR - 0.02), -Math.cos(a), 0, -Math.sin(a), '#2a2f40'); } // the rim
    for (let a = 0; a < TAU; a += st / HR) add(Math.cos(a) * (HR - 0.01), 0.53, Math.sin(a) * (HR - 0.01), 0, 1, 0, Math.floor(a * 6) % 2 ? '#8a93a8' : '#6b7387');
    cyl('y', 0.5, 0.58, 0.05, 0, 0, (a) => (a > 0.57 ? '#ffd34d' : '#5e6678')); // the mast's base
    for (const a of [0.785, 2.356, 3.927, 5.498]) { const cx = Math.cos(a) * 0.14, cz = Math.sin(a) * 0.14; box(cx - 0.035, cx + 0.035, 0.5, 0.56, cz - 0.03, cz + 0.03, (x, y, z) => (y > 0.555 ? '#8a93a8' : Math.abs(((y - 0.5) % 0.015)) < 0.005 ? '#2a2f40' : '#6b7387')); } // vent boxes
    box(-0.03, 0.03, 0.5, 0.505, 0.09, 0.13, (x, y, z) => (Math.abs(x) < 0.022 && Math.abs(z - 0.11) < 0.013 ? ['#4fd6e8', 1] : '#2a2f40')); // a hatch, lit from inside
    for (let y = -0.5; y >= -0.62; y -= st) { const r = HR * (1 - (-0.5 - y) * 4.5); for (let a = 0; a < TAU; a += st / Math.max(r, st)) add(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * 0.7, -0.7, Math.sin(a) * 0.7, Math.floor(a * 4) % 2 ? '#5e6678' : '#4a5262'); } // tapered base
    for (const a of [0.785, 2.356, 3.927, 5.498]) { const cx = Math.cos(a), cz = Math.sin(a); for (let r = HR; r <= HR + 0.08; r += st) for (let th = 0; th < TAU; th += st / 0.045) { const u = Math.cos(th) * 0.045, v = Math.sin(th) * 0.045; add(cx * r - cz * u, 0.2 + v, cz * r + cx * u, -cz * Math.cos(th), Math.sin(th), cx * Math.cos(th), r > HR + 0.07 ? '#ffd34d' : '#c9d1e0'); } } // docking ports
    for (const s of [1, -1]) box(-0.006, 0.006, -0.42, -0.08, s > 0 ? HR : -HR - 0.12, s > 0 ? HR + 0.12 : -HR, (x, y) => stripe(y, '#e3e8f2', '#c9d1e0')); // radiator fins
    // ---- on top: the mast with a dish, a solar array either side, and the crane ----
    box(-0.015, 0.015, 0.5, 0.82, -0.015, 0.015, '#c9d1e0');
    for (let r = 0; r <= 0.12; r += st) for (let a = 0; a < TAU; a += st / Math.max(r, st)) add(Math.cos(a) * r, 0.76 + r * r * 3, Math.sin(a) * r, 0, 1, 0, '#c9d1e0');
    box(-0.012, 0.012, 0.62, 0.64, -0.62, 0.62, '#4a5262'); // the solar boom
    for (const s of [1, -1]) box(-0.13, 0.13, 0.625, 0.635, s > 0 ? 0.1 : -0.6, s > 0 ? 0.6 : -0.1, (x, y, z) => (Math.abs(x) < 0.006 || Math.abs((Math.abs(z) - 0.1) % 0.1) < 0.008 ? '#c9d1e0' : Math.floor((x + 1) / 0.04) % 2 ? '#2a5aa0' : '#3a7ab0'));
    // the crane's track: a yellow ring round the hub just under the top deck
    for (let a = 0; a < TAU; a += st / (HR + 0.03)) for (let b = 0; b < TAU; b += st / 0.025) { const rr = HR + 0.025 + Math.cos(b) * 0.022; add(Math.cos(a) * rr, 0.44 + Math.sin(b) * 0.022, Math.sin(a) * rr, Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b), Math.floor(a / TAU * 48) % 2 ? '#ffd34d' : '#c08a20'); }
    // the crane, pointing along +x (turned round the track as it works): a trolley on the ring, a little mast, the jib and a tie wire
    tgt = CRANE;
    box(HR + 0.02, HR + 0.08, 0.4, 0.49, -0.05, 0.05, '#2a2f40'); box(HR + 0.04, HR + 0.07, 0.49, 0.62, -0.015, 0.015, (x, y) => stripe(y, '#ffd34d', '#1a1420'));
    box(HR + 0.04, 0.64, 0.47, 0.51, -0.02, 0.02, (x) => stripe(x, '#ffd34d', '#c08a20')); box(0.6, 0.65, 0.44, 0.47, -0.03, 0.03, '#4a5262'); // jib and its pulley head
    for (let k = 0; k <= 1; k += st * 2.5) add(HR + 0.055 + k * (0.62 - HR - 0.055), 0.62 - k * 0.11, 0, 0, 1, 0, '#c9d1e0'); // tie wire
    tgt = LOAD; box(-0.035, 0.035, -0.03, 0.03, -0.035, 0.035, (x, y, z) => (Math.abs(x) < 0.008 || Math.abs(z) < 0.008 ? '#5e3a26' : Math.abs(y) > 0.025 ? '#8a5a3a' : '#c08a20')); // a salvage crate, strapped
    // the cargo ships that come and go: a boxy hauler with an open hatch on its back, a cockpit up front and two engines
    const hauler = (paint, dark) => {
      box(-0.12, 0.1, -0.035, 0.03, -0.05, 0.05, (x, y, z) => (Math.abs(y + 0.005) < 0.006 && Math.abs(z) > 0.045 ? '#ffd34d' : Math.abs(((x + 1) % 0.05) - 0.025) < 0.004 ? dark : y < -0.03 ? dark : paint));
      for (let x = 0.1, k = 0; x < 0.16; x += st, k++) { const q = 1 - (x - 0.1) / 0.075; box(x, x + st, -0.035 * q, 0.03 * q, -0.05 * q, 0.05 * q, (a, y) => (y > 0.006 * q && x > 0.115 ? ['#4fd6e8', 1] : paint)); } // nose and cockpit
      box(-0.075, 0.055, 0.03, 0.034, -0.038, 0.038, (x, y, z) => (Math.abs(x + 0.01) > 0.058 || Math.abs(z) > 0.032 ? '#ffd34d' : '#14161f')); // the open cargo hatch
      for (const z of [-0.028, 0.028]) cyl('x', -0.155, -0.12, 0.019, -0.005, z, (a) => (a < -0.15 ? ['#f08a24', 1] : '#4a5262')); // engines
      for (const s of [1, -1]) box(-0.12, -0.07, -0.004, 0.004, s > 0 ? 0.05 : -0.085, s > 0 ? 0.085 : -0.05, dark); // fins
    };
    tgt = SHIPA; hauler('#4f7ab0', '#2a3a5a'); tgt = SHIPB; hauler('#c0702a', '#5e3a26');
    tgt = P;
    box(0.57, 0.68, 0.035, 0.06, -0.06, 0.06, (x, y, z) => (Math.abs(x - 0.625) > 0.045 || Math.abs(z) > 0.05 ? stripe(x + z, '#ffd34d', '#1a1420') : '#4a5262')); // the crane's set-down pad on the +x spoke
    // ---- the ring: a fat tube round the hub, with segment collars, lit windows and four little habitat pods ----
    const RR = 0.86, TR = 0.085;
    for (let a = 0; a < TAU; a += st / RR) {
      const collar = Math.abs(((a / TAU * 16) % 1) - 0.5) > 0.44, tr = collar ? TR * 1.25 : TR;
      for (let b = 0; b < TAU; b += st / tr) {
        const nx = Math.cos(a) * Math.cos(b), ny = Math.sin(b), nz = Math.sin(a) * Math.cos(b), win = !collar && Math.cos(b) > 0.6 && Math.abs(ny) < 0.35 && Math.floor(a * 40) % 3 === 0;
        add(Math.cos(a) * (RR + tr * Math.cos(b)), tr * ny, Math.sin(a) * (RR + tr * Math.cos(b)), nx, ny, nz, win ? '#ffd34d' : collar ? '#4a5262' : Math.sin(b) > 0.7 ? '#8a93a8' : Math.floor(a * 8) % 2 ? '#6b7387' : '#7a8296', win);
      }
    }
    for (const a of [0.785, 2.356, 3.927, 5.498]) { const cx = Math.cos(a) * RR, cz = Math.sin(a) * RR; box(cx - 0.07, cx + 0.07, 0.07, 0.16, cz - 0.07, cz + 0.07, (x, y, z) => (Math.abs(y - 0.12) < 0.012 && Math.floor((x + z) * 60) % 2 ? ['#a6f06a', 1] : y > 0.155 ? '#8a93a8' : '#6b7387')); } // greenhouse pods
    // ---- four spokes, built as trusses: two rails and cross bands ----
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of [-0.035, 0.035]) {
      const lo = HR, hi = RR - TR;
      if (dx) box(Math.min(dx * lo, dx * hi), Math.max(dx * lo, dx * hi), o - 0.012, o + 0.012, -0.02, 0.02, (x) => stripe(Math.abs(x), '#4a5262', '#6b7387'));
      else box(-0.02, 0.02, o - 0.012, o + 0.012, Math.min(dz * lo, dz * hi), Math.max(dz * lo, dz * hi), (x, y, z) => stripe(Math.abs(z), '#4a5262', '#6b7387'));
    }
    // ---- the breaking dock: a pylon down from the hub's base to a long gantry, with three clamps holding the freighter ----
    box(-0.04, 0.04, -0.8, -0.6, -0.04, 0.04, (x, y) => stripe(y, '#ffd34d', '#2a2f40')); // pylon
    for (const z of [-0.09, 0.09]) box(-0.62, 0.78, -0.84, -0.8, z - 0.02, z + 0.02, (x) => stripe(x, '#ffd34d', '#c08a20')); // the two gantry rails
    for (let x = -0.6; x <= 0.78; x += 0.14) box(x - 0.012, x + 0.012, -0.84, -0.8, -0.09, 0.09, '#8a6a20'); // cross ties
    for (const s of [-1, 1]) for (let k = 0; k <= 1; k += st * 1.4) { const x = s * k * 0.45, y = -0.62 - k * 0.2; box(x - 0.012, x + 0.012, y - 0.012, y + 0.012, -0.012, 0.012, '#4a5262'); } // diagonal braces up to the hub
    for (const x of [-0.44, 0.12, 0.58]) { box(x - 0.025, x + 0.025, -0.97, -0.84, -0.05, 0.05, (a, y) => stripe(y, '#2a2f40', '#4a5262')); box(x - 0.04, x + 0.04, -0.99, -0.97, -0.15, 0.15, (a, b, z) => stripe(Math.abs(z), '#ffd34d', '#1a1420')); } // clamps
    // ---- the freighter being cut up: cockpit nose, plated hull with cargo pods, cut back to bare ribs, then its engine block ----
    const SY = -1.1;
    const prof = x => x < -0.5 ? [0.02 + (x + 0.72) / 0.22 * 0.09, 0.03 + (x + 0.72) / 0.22 * 0.08] : x < 0.5 ? [0.11, 0.11] : [0.13, 0.12]; // half width, half height
    const sup = t => Math.sign(t) * Math.pow(Math.abs(t), 0.55); // boxy, rounded cross-section
    for (let x = -0.72; x <= 0.74; x += st) {
      const [w, h] = prof(x), cut = x > -0.02 && x < 0.5, rib = Math.abs(((x + 0.02) % 0.07)) < 0.012, edge = Math.abs(x + 0.02) < 0.012;
      for (let th = 0; th < TAU; th += st / Math.max(w, h)) {
        const c = Math.cos(th), s = Math.sin(th), y = SY + sup(s) * h, z = sup(c) * w;
        if (cut && !rib && !(Math.abs(s) > 0.93 && (Math.floor(x / 0.09) % 3 !== 1))) continue; // bare ribs, a keel and a spine, a few plates left on top
        let col;
        if (edge) col = ['#f08a24', 1];
        else if (cut) col = rib ? '#4a5262' : '#5e3a26';
        else if (x < -0.56) col = s > 0.2 && Math.abs(c) < 0.75 && x > -0.68 ? ['#4fd6e8', 1] : '#c9d1e0'; // the cockpit and its windows
        else if (x >= 0.5) col = Math.abs(x - 0.62) < 0.01 ? '#2a2f40' : stripe(x, '#6b7387', '#5e6678');
        else col = Math.abs(s) < 0.2 && Math.floor(x / 0.06) % 2 ? '#ffd34d' : Math.floor((x + 1) / 0.09) % 2 ? '#8a5a3a' : '#a06a44'; // rusty plates, a running stripe
        if (!cut && !edge && Math.floor((x + 1) * 47) % 7 === 0 && Math.floor(th * 5) % 3 === 0) col = '#5e3a26'; // rust patches
        Array.isArray(col) ? add(x, y, z, 0, s, c, col[0], col[1]) : add(x, y, z, 0, s, c, col);
      }
    }
    for (let y = SY - 0.11; y <= SY + 0.11; y += st) for (let z = -0.11; z <= 0.11; z += st) add(-0.02, y, z, -1, 0, 0, Math.hypot(y - SY, z) < 0.06 ? '#2a1a12' : '#5e3a26'); // the open cut face
    box(-0.36, -0.08, SY + 0.1, SY + 0.17, -0.08, 0.08, (x, y, z) => (Math.abs(((x + 1) % 0.09) - 0.045) < 0.008 ? '#2a2f40' : Math.floor((x + 1) / 0.09) % 2 ? '#4fd6e8' : '#e2453c')); // cargo pods on its back
    for (const [y, z] of [[SY, 0], [SY + 0.06, 0.07], [SY + 0.06, -0.07], [SY - 0.06, 0.07], [SY - 0.06, -0.07]]) cyl('x', 0.74, 0.82, 0.035, y, z, (a, th) => (a > 0.81 ? ['#f08a24', 1] : '#4a5262')); // engine bells, still warm
    for (const s of [1, -1]) box(0.52, 0.7, SY - 0.006, SY + 0.006, s > 0 ? 0.13 : -0.24, s > 0 ? 0.24 : -0.13, '#8a5a3a'); // fins
    // ---- loose plates drifting off the cut ----
    for (const [x, y, z, w] of [[0.24, -1.3, 0.1, 0.05], [0.4, -1.26, -0.12, 0.04], [0.06, -1.33, -0.04, 0.035]]) box(x - w, x + w, y - 0.008, y + 0.008, z - w * 0.7, z + w * 0.7, '#a06a44');
    MODEL = P; return P;
  }
  // ---- the yard's routine, 48 seconds round: the blue ship brings a crate, the crane lifts it off and sets it on the pad;
  // the orange ship comes in, the crane takes the crate from the pad and lowers it into its hatch, and off it goes. The ships
  // hover under the ring, so the cable drops down through the gap between the hub and the ring ----
  const PAD = 0, D1 = 2.3, D2 = 4.0, UP = 0.08, SHIP_Y = -0.3, L_SHIP = 0.64, L_PAD = 0.315, LOOP = 58;
  const KEYS = [[0, PAD, UP], [1, PAD, UP], [7, D1, UP], [8, D1, UP], [11.5, D1, L_SHIP], [12.5, D1, L_SHIP], [16, D1, UP], [17, D1, UP], [23, PAD, UP], [25.5, PAD, L_PAD], [26.5, PAD, L_PAD], [29, PAD, UP],
    [31, PAD, UP], [33.5, PAD, L_PAD], [34.5, PAD, L_PAD], [37, PAD, UP], [43, D2, UP], [46.5, D2, L_SHIP], [47.5, D2, L_SHIP], [51, D2, UP], [57, PAD, UP], [58, PAD, UP]];
  const sm = f => f * f * (3 - 2 * f);
  function yardAt(t) {
    const u = ((t % LOOP) + LOOP) % LOOP; let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1][0] <= u) k++;
    const [t0, a0, l0] = KEYS[k], [t1, a1, l1] = KEYS[k + 1], f = sm(Math.min(1, Math.max(0, (u - t0) / (t1 - t0))));
    let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const crate = u < 12 ? 'A' : u < 26 ? 'hook' : u < 34 ? 'pad' : u < 47 ? 'hook' : 'B';
    return { a: a0 + d * f, L: l0 + (l1 - l0) * f, crate, u, A: shipAt(u, 1.5, 8, 16.5, 22.5, D1), B: shipAt(u, 36, 42.5, 51.5, 57.5, D2) };
  }
  // a ship flying in to hover under the crane's spot, waiting there, then flying off the other way (null when away)
  function shipAt(u, tIn, tDock, tOut, tGone, D) {
    if (u < tIn || u > tGone) return null;
    const fade = Math.min(1, (u - tIn) / 1.6, (tGone - u) / 1.6); // dithers in at the start, out at the end
    const dock = [0.625 * Math.cos(D), SHIP_Y, 0.625 * Math.sin(D)], far = (a, y) => [1.9 * Math.cos(a), y, 1.9 * Math.sin(a)];
    const fin = far(D + 0.9, -0.5), fout = far(D - 0.9, -0.6), hd = (p, q) => Math.atan2(q[2] - p[2], q[0] - p[0]);
    const hIn = hd(fin, dock), hOut = hd(dock, fout), mix = (p, q, e) => p.map((v, i) => v + (q[i] - v) * e);
    if (u < tDock) { const e = 1 - (1 - (u - tIn) / (tDock - tIn)) ** 2; return { p: mix(fin, dock, e), h: hIn, burn: 1, fade }; }
    if (u < tOut) { let d = hOut - hIn; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return { p: dock, h: hIn + d * sm((u - tDock) / (tOut - tDock)), burn: 0, fade }; }
    const e = ((u - tOut) / (tGone - tOut)) ** 2; return { p: mix(dock, fout, e), h: hOut, burn: 1, fade };
  }
  // every moving thing's points for this moment: the crane turned to its angle, the hook let down by L, the crate, the ships
  function yardPts(cs) {
    const out = [], ca = Math.cos(cs.a), sa = Math.sin(cs.a);
    const put = (h, dx, dy, dz, fade = 1) => { const c = Math.cos(h), s = Math.sin(h); return ([x, y, z, nx, ny, nz, col, gl]) => out.push([x * c - z * s + dx, y + dy, x * s + z * c + dz, nx * c - nz * s, ny, nx * s + nz * c, col, gl, fade]); };
    model(); CRANE.forEach(put(cs.a, 0, 0, 0));
    const hy = 0.44 - cs.L, tip = put(cs.a, 0, 0, 0); for (let y = 0.44; y > hy; y -= 1 / 95) tip([0.625, y, 0, 1, 0, 0, '#c9d1e0', 0]);
    if (cs.crate === 'hook') LOAD.forEach(put(cs.a, 0.625 * ca, hy - 0.035, 0.625 * sa));
    if (cs.crate === 'pad') LOAD.forEach(put(0, 0.625, 0.09, 0));
    for (const [S_, M, key] of [[cs.A, SHIPA, 'A'], [cs.B, SHIPB, 'B']]) if (S_) {
      M.forEach(put(S_.h, ...S_.p, S_.fade));
      if (cs.crate === key) LOAD.forEach(put(S_.h, S_.p[0], S_.p[1] + 0.065, S_.p[2], S_.fade));
    }
    return out;
  }
  const LIT = [-0.45, -0.55, 0.75].map((v, _, a) => v / Math.hypot(...a));
  const SHADE = {}; const shade = (hex, f) => { const k = hex + f; if (SHADE[k]) return SHADE[k]; const c = rgb(hex).map(v => Math.round(v * f)); return (SHADE[k] = c); };
  // the station's picture at radius R (pixels) turned to rot / tilt; blinking lights are drawn on top, live
  function paintPts(pts, R, rot, tilt, S2, d, zb) {
    const o = S2 / 2, cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), stl = Math.sin(tilt);
    for (const [x, y, z, nx, ny, nz, c, glow, fade] of pts) {
      const x1 = x * cr - z * sr, z1 = x * sr + z * cr, y2 = y * ct - z1 * stl, z2 = y * stl + z1 * ct; // turn round the upright axis, then lean towards you
      const sx = Math.round(o + x1 * R), sy = Math.round(o - y2 * R); if (sx < 0 || sy < 0 || sx >= S2 || sy >= S2) continue;
      if (fade !== undefined && fade < 1 && fade <= BAYER[sy & 3][sx & 3]) continue; // fading in or out: dithered
      const i = sy * S2 + sx; if (zb[i] >= z2) continue; zb[i] = z2;
      const nx1 = nx * cr - nz * sr, nz1 = nx * sr + nz * cr, ny2 = ny * ct - nz1 * stl, nz2 = ny * stl + nz1 * ct;
      const l = nx1 * LIT[0] - ny2 * LIT[1] + nz2 * LIT[2], b = BAYER[sy & 3][sx & 3];
      const f = glow ? 1 : l > 0.55 ? 1.05 : l > 0.15 ? (l - 0.15) / 0.4 > b ? 1.05 : 0.78 : l > -0.25 ? (l + 0.25) / 0.4 > b ? 0.78 : 0.5 : 0.5;
      const col = shade(c, f); d[i * 4] = Math.min(255, col[0]); d[i * 4 + 1] = Math.min(255, col[1]); d[i * 4 + 2] = Math.min(255, col[2]); d[i * 4 + 3] = 255;
    }
  }
  // The cached picture is redrawn when the station has turned by about a pixel, but while it only turns by itself at
  // most about 8 times a second (dragging stays smooth), and its buffers are kept and reused: phones stuttered when a new
  // canvas, image and depth buffer were made almost every frame. The moving crane and hulks on top are redrawn 15 times a second.
  function stationImg(R, rot, tilt, cache, cs, t = 0) {
    const key = R + ':' + Math.round(rot * R / 0.8) + ':' + Math.round(tilt * R / 0.8), S2 = Math.ceil(R * 4.2) + 2;
    let B = cache ? ST.base : null;
    const stale = !B || B.S2 !== S2 || (ST.key !== key && (G.drag || t - (ST.baseT || 0) > 0.12 || t < (ST.baseT || 0)));
    if (!cache || stale) {
      if (!B || B.S2 !== S2) { const cv = document.createElement('canvas'); cv.width = cv.height = S2; B = { cv, g: cv.getContext('2d'), S2 }; B.id = B.g.createImageData(S2, S2); B.zb = new Float32Array(S2 * S2); }
      B.id.data.fill(0); B.zb.fill(-9);
      paintPts(model(), R, rot, tilt, S2, B.id.data, B.zb); B.g.putImageData(B.id, 0, 0);
      if (cache) { ST.base = B; ST.key = key; ST.baseT = t; ST.topT = -1; }
    }
    if (!cs) return B.cv;
    if (!ST.top || ST.top.width !== S2) { ST.top = document.createElement('canvas'); ST.top.width = ST.top.height = S2; ST.topG = ST.top.getContext('2d'); ST.topId = ST.topG.createImageData(S2, S2); ST.topZb = new Float32Array(S2 * S2); ST.topT = -1; }
    const tk = Math.floor(t * 15);
    if (tk !== ST.topT) {
      ST.topT = tk; ST.topId.data.set(B.id.data); ST.topZb.set(B.zb);
      paintPts(yardPts(cs), R, rot, tilt, S2, ST.topId.data, ST.topZb); ST.topG.putImageData(ST.topId, 0, 0);
    }
    return ST.top;
  }
  let mapStation = null, mapKey = '';
  // the station on the galaxy map: small, turning slowly, with a name tag
  function drawStationMap(c, S, t, pad) {
    const [x, y] = stAt(pad), r = 7, rot = t * 0.15, k = Math.round(rot / 0.12);
    if (!mapStation || mapKey !== k) { mapStation = stationImg(r, k * 0.12, 0.45, false); mapKey = k; }
    c.drawImage(mapStation, Math.round(x - mapStation.width / 2), Math.round(y - mapStation.height / 2));
    if (blink(t, 1.2)) px(c, '#e2453c', x - 7, y); else px(c, '#a6f06a', x + 6, y);
    const nm = "BREAKER'S YARD"; drawText(c, nm, Math.max(-pad + 2, Math.round(x - textWidth(nm) / 2)), y + 11, S.dealer ? '#8a93a8' : '#ffd34d');
    if (!S.dealer) { // you haven't met Rusk yet: a yellow "!" badge bobbing over his station
      const bx = x - 3, by = y - 20 + (Math.sin(t * 4) > 0 ? 0 : 1);
      px(c, '#1a1420', bx - 1, by - 1, 8, 11); px(c, '#ffd34d', bx, by, 6, 9); px(c, '#1a1420', bx + 2, by + 1, 2, 5); px(c, '#1a1420', bx + 2, by + 7, 2, 1);
      px(c, '#1a1420', bx + 2, by + 9, 2, 2); px(c, '#ffd34d', bx + 2, by + 9, 2, 1); // a little point underneath
    }
  }
  // zoomed in on the station: q runs 0 to 1 over the zoom; drag turns it, as with the globes
  function drawStation(c, S, t, pad, cw, q) {
    const geo = globeAt(cw), e = q * q * (3 - 2 * q), [fx, fy] = stAt(pad), R = Math.round(7 + (geo.R - 7) * e), X = Math.round(fx + (geo.x - fx) * e), Y = Math.round(fy + (geo.y - 10 - fy) * e); // a little above the globes' middle, so the dock underneath shows
    if (q >= 1) { c.drawImage(background(pad, cw, S.galaxy || 0), -pad, 0); sky(c, t, pad, cw, S.galaxy || 0); }
    else { c.globalAlpha = e; c.drawImage(background(pad, cw, S.galaxy || 0), -pad, 0); sky(c, t, pad, cw, S.galaxy || 0); c.globalAlpha = 1; }
    const dt = Math.min(0.1, (t - (G.lastT || t))); G.lastT = t;
    if (!G.drag) { if (Math.abs(G.vel) > 0.01) { G.rot += G.vel * dt; G.vel *= Math.pow(0.04, dt); } else { G.vel = 0; if (t - G.idle > 4) G.rot += 0.1 * dt; } }
    const RS = Math.max(6, Math.round(R * 0.82)), RF = Math.max(6, Math.round(geo.R * 0.82)), cs = yardAt(t);
    if (q >= 1) { const img = stationImg(RS, G.rot, G.tilt, true, cs, t); c.drawImage(img, Math.round(X - img.width / 2), Math.round(Y - img.height / 2)); }
    else { const img = stationImg(RF, G.rot, G.tilt, true, null, t), w = Math.max(1, Math.round(img.width * RS / RF)); c.drawImage(img, Math.round(X - w / 2), Math.round(Y - w / 2), w, w); } // zooming: the full-size picture, drawn smaller // drawn a bit smaller than a globe: the dock hangs well below
    lastGeo = { x: X, y: Y, R };
    if (q < 1) return;
    // blinking lights (only the ones on the near side), and sparks flying off the cut in the freighter
    const ct = Math.cos(G.tilt), stl = Math.sin(G.tilt), cr = Math.cos(G.rot), sr = Math.sin(G.rot);
    const pr = (x, y, z) => { const x1 = x * cr - z * sr, z1 = x * sr + z * cr; return [Math.round(X + x1 * RS), Math.round(Y - (y * ct - z1 * stl) * RS), y * stl + z1 * ct]; };
    const LIGHTS = [[0.97, 0, 0, '#e2453c'], [-0.97, 0, 0, '#a6f06a'], [0, 0, 0.97, '#ffd34d'], [0, 0, -0.97, '#ffd34d'], [0, 0.63, 0.62, '#e2453c'], [0, 0.63, -0.62, '#a6f06a'], [0, 0.83, 0, '#ffffff'], [-0.62, -0.82, 0.09, '#e2453c'], [0.78, -0.82, 0.09, '#e2453c'], [-0.62, -0.82, -0.09, '#e2453c'], [0.78, -0.82, -0.09, '#e2453c']];
    LIGHTS.push([0.625 * Math.cos(cs.a), 0.48, 0.625 * Math.sin(cs.a), '#ffd34d']); // the crane's tip, wherever it is
    for (const s of [cs.A, cs.B]) if (s && s.burn && s.fade > 0.6) for (const z of [-0.028, 0.028]) { const bx = s.p[0] - Math.cos(s.h) * 0.17 - Math.sin(s.h) * -z, bz = s.p[2] - Math.sin(s.h) * 0.17 + Math.cos(s.h) * z, [a, b] = pr(bx, s.p[1] - 0.005, bz); px(c, blink(t, 0.08) ? '#ffd34d' : '#f08a24', a, b); } // engine flames
    LIGHTS.forEach(([x, y, z, col], k) => { if (!blink(t, 1.1 + (k % 3) * 0.3, k * 0.7)) return; const [a, b, d] = pr(x, y, z); if (d > -0.15) { px(c, col, a, b); if (k === 6) { px(c, '#5a6478', a - 1, b); px(c, '#5a6478', a + 1, b); } } });
    const front = pr(-0.02, -1.1, 0.11)[2] > pr(-0.02, -1.1, -0.11)[2] ? 0.11 : -0.11; // the side of the cut facing you
    for (let k = 0; k < 7; k++) { const f = (t * 2.2 + k * 0.29) % 1, [a, b] = pr(-0.02, -1.1 + 0.09 * Math.sin(k * 7), front * Math.cos(k)); px(c, f < 0.35 ? '#ffffff' : f < 0.7 ? '#ffd34d' : '#f08a24', a + Math.round(Math.cos(k * 2.1) * f * 7), b + Math.round(f * f * 8 - f * 3)); }
    if (blink(t, 0.35)) { const [a, b] = pr(-0.02, -1.04, front); px(c, '#ffffff', a, b, 2, 2); } // the cutting torch
    const name = "BREAKER'S YARD", sub = 'DRAG TO TURN';
    drawText(c, name, Math.round(W / 2 - textWidth(name) / 2), 4, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 12, '#8a93a8');
  }
  // inside: Rusk's shop. Drawn in layers so nothing outside can cross the window bars:
  //   1. the room (cached): walls, pipes, shelves of salvage, the price board, the parts racks;
  //   2. through the big window (clipped to the glass): a gutted freighter in clamps, crews in suits cutting it up with torches,
  //      a crane swinging a cut plate clear, a tug hauling a section away, floodlights, drifting scrap;
  //   3. the window frame, bars and glare (cached), over whatever is outside;
  //   4. the shop at work: hanging lamps, a cleaning drone, the OPEN sign, a sleeping cat, the TV;
  //   5. Rusk, then the counter in front of him with the till and his steaming mug.
  let insideBg = null, insideWin = null, insideTop = null, insideKey = '';
  const WY = 20, WH = 74; // the window's top and height (its sides follow the picture's width)
  function insideArt(cw) {
    const mk = () => { const b = document.createElement('canvas'); b.width = cw; b.height = H; return b; };
    let r = 7; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const wx = 8, ww = cw - 16, mid = Math.round(cw / 2);
    // ---- 1. the room ----
    const B = mk(), g = B.getContext('2d'), P = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    P('#14161f', 0, 0, cw, H);
    for (let y = 0; y < 150; y += 12) P('#191c28', 0, y, cw, 1);
    for (let x = 0; x < cw; x += 20) { P('#191c28', x, 0, 1, 150); for (let y = 6; y < 150; y += 12) P('#262a3a', x + 2, y, 1, 1); } // panels and rivets
    P('#0e1018', 0, 96, cw, 3); P('#3a3f52', 0, 99, cw, 2); P('#2a2f40', 0, 101, cw, 1); // a pipe run under the window
    for (let x = 14; x < cw; x += 46) { P('#e2453c', x, 97, 3, 3); P('#ff7a6a', x + 1, 97, 1, 1); } // valves
    P('#0e1018', 0, 18, cw, 2); // the window ledge above
    // left wall: shelves of salvage
    const shelf = (x, y, w) => { P('#0b0d1a', x, y, w, 2); P('#6b7387', x, y, w, 1); P('#2a2f40', x + 1, y + 2, 1, 4); P('#2a2f40', x + w - 2, y + 2, 1, 4); };
    shelf(3, 112, 44); shelf(3, 130, 44);
    for (let i = 0; i < 4; i++) { const hx = 5 + i * 10; P('#0b0d1a', hx - 1, 104, 9, 8); P(['#c9d1e0', '#f08a24', '#ffd34d', '#a6f06a'][i], hx, 105, 7, 7); P('#4fd6e8', hx + 2, 107, 4, 3); P('#ffffff', hx + 2, 107, 1, 1); } // helmets
    for (let i = 0; i < 3; i++) { const bx = 4 + i * 14; P('#0b0d1a', bx, 120, 12, 10); P(['#6b4a2a', '#7a5a34', '#5e3a26'][i], bx + 1, 121, 10, 9); P('#a06a44', bx + 1, 121, 10, 1); P('#2a1a12', bx + 5, 123, 2, 5); } // crates
    P('#0b0d1a', 4, 136, 18, 14); P('#4a5262', 5, 137, 16, 12); for (let k = 0; k < 4; k++) P('#2a2f40', 6 + k * 4, 138, 2, 10); P('#e2453c', 7, 140, 3, 2); // an old thruster on the floor
    for (let k = 0; k < 3; k++) { P('#0b0d1a', 26 + k * 6, 138, 5, 12); P(k === 1 ? '#ffd34d' : '#e2453c', 27 + k * 6, 139, 3, 11); P('#ffffff', 27 + k * 6, 140, 1, 3); } // gas canisters
    // the price board and the TV, left of Rusk
    const bx = mid + 30, by = 104, bw = cw - 46 - 2 - bx; // to the right of his head, up to the racks
    P('#5e3a26', bx, by, bw, 22); P('#0b0d1a', bx + 1, by + 1, bw - 2, 20); P('#1e3a2a', bx + 2, by + 2, bw - 4, 18); P('#2a2f40', bx + Math.round(bw / 2), by - 4, 1, 4); // on a nail
    for (let k = 0; k < 4; k++) { P('#c9d1e0', bx + 4, by + 4 + k * 4, 3 + (k * 5) % (bw - 14), 1); P('#ffd34d', bx + bw - 8, by + 4 + k * 4, 4, 1); }
    // right wall: racks and bins, a barrel, a hanging coil
    const rx = cw - 46;
    shelf(rx, 110, 42); shelf(rx, 126, 42);
    for (let i = 0; i < 5; i++) { const x = rx + 2 + i * 8; P('#0b0d1a', x, 102, 7, 8); P(['#4fd6e8', '#ffd34d', '#a6f06a', '#e2453c', '#c9d1e0'][i], x + 1, 103, 5, 7); P('#0b0d1a', x + 2, 104, 3, 1); } // parts bins
    for (let i = 0; i < 6; i++) { const x = rx + 2 + i * 7; P('#6b7387', x, 118 + (i % 2), 5, 8 - (i % 2)); P('#8a93a8', x, 118 + (i % 2), 5, 1); } // engine parts
    P('#0b0d1a', rx + 2, 132, 13, 18); P('#4a6a3a', rx + 3, 133, 11, 17); P('#2a3a20', rx + 3, 137, 11, 1); P('#2a3a20', rx + 3, 145, 11, 1); P('#ffd34d', rx + 6, 139, 5, 4); // a barrel
    for (let k = 0; k < 5; k++) { P('#0b0d1a', rx + 18 + k * 5, 134, 4, 16); P('#8a5a3a', rx + 19 + k * 5, 134, 2, 16); } // hull plates leant on the wall
    // ---- 2. the view (static part: space, a far planet, the hull in its clamps) ----
    const Wn = mk(), w2 = Wn.getContext('2d'), Q = (col, x, y, w = 1, h = 1) => { w2.fillStyle = col; w2.fillRect(x, y, w, h); };
    Q('#070816', wx, WY, ww, WH);
    for (let i = 0; i < ww * 0.6; i++) Q(rnd() > 0.85 ? '#c9d1e0' : rnd() > 0.5 ? '#3b4252' : '#2a3150', wx + Math.floor(rnd() * ww), WY + Math.floor(rnd() * WH));
    for (let y = 0; y < 22; y++) for (let x = 0; x < 30; x++) { const dx = x - 30, dy = y - 26; if (dx * dx + dy * dy < 30 * 30) Q(((x + y) & 3) ? '#3a2a5a' : '#4a3a6a', wx + ww - 30 + x, WY + y); } // a far planet in the corner
    // the freighter: a long rusty hull, the front still plated, the back stripped to its ribs, a section already gone
    const hx = wx + Math.round(ww * 0.1), hy = WY + 34, hl = Math.round(ww * 0.8), hh = 20, plated = Math.round(hl * 0.5);
    Q('#0b0d1a', hx - 1, hy - 1, plated + 2, hh + 2);
    for (let x = 0; x < plated; x++) for (let y = 0; y < hh; y++) {
      const top = y < 5, bot = y > hh - 5, seam = (x % 9 === 0) || (y === 7) || (y === 13), rust = ((x * 7 + y * 13) % 11) < 2;
      Q(seam ? '#4a2e1e' : rust ? '#6e4a30' : top ? '#a06a44' : bot ? '#5e3a26' : '#8a5a3a', hx + x, hy + y);
    }
    for (let k = 0; k < 6; k++) Q('#ffd890', hx + 6 + k * 7, hy + 9, 2, 2); // portholes, a few still lit
    Q('#0b0d1a', hx - 7, hy + 4, 7, 12); Q('#c9d1e0', hx - 6, hy + 5, 5, 10); Q('#4fd6e8', hx - 5, hy + 7, 3, 4); // the old bridge
    for (let x = plated; x < hl; x += 5) { if (x > plated + 12 && x < plated + 22) continue; Q('#4a5262', hx + x, hy + 1, 2, hh - 2); Q('#6b7387', hx + x, hy + 1, 1, hh - 2); Q('#4a5262', hx + x - 3, hy + 1, 5, 1); Q('#4a5262', hx + x - 3, hy + hh - 2, 5, 1); } // bare ribs, a gap where a section is gone
    Q('#3a3f52', hx + plated, hy + 9, hl - plated, 2); // the keel
    for (let x = plated + 24; x < hl - 4; x += 3) if (((x * 5) % 7) < 3) Q('#8a5a3a', hx + x, hy + 2, 2, 3); // scraps of plate left on the ribs
    Q('#4a5262', hx + hl - 8, hy + 4, 8, 12); Q('#2a2f40', hx + hl - 2, hy + 6, 4, 8); // the engine block, last to go
    // the clamps and the gantry across the top
    Q('#3a3f52', wx, WY + 8, ww, 3); Q('#4a5262', wx, WY + 8, ww, 1);
    for (const cx of [hx + 10, hx + plated + 6, hx + hl - 10]) { Q('#ffd34d', cx, WY + 11, 2, hy - WY - 13); Q('#c08a20', cx - 2, hy - 3, 6, 3); Q('#0b0d1a', cx - 2, hy - 1, 6, 1); }
    // ---- 3. the window frame over the view ----
    const T = mk(), g3 = T.getContext('2d'), R3 = (col, x, y, w = 1, h = 1) => { g3.fillStyle = col; g3.fillRect(x, y, w, h); };
    R3('#2a2f40', wx - 3, WY - 3, ww + 6, 3); R3('#2a2f40', wx - 3, WY + WH, ww + 6, 3); R3('#2a2f40', wx - 3, WY, 3, WH); R3('#2a2f40', wx + ww, WY, 3, WH);
    R3('#3a3f52', wx - 3, WY - 3, ww + 6, 1);
    for (let x = wx + 24; x < wx + ww - 4; x += 24) { R3('#1e2230', x - 1, WY, 3, WH); R3('#3a3f52', x - 1, WY, 1, WH); } // bars
    R3('#1e2230', wx, WY + 46, ww, 2); R3('#3a3f52', wx, WY + 46, ww, 1); // a cross bar
    for (let x = wx - 2; x < wx + ww + 2; x += 12) { R3('#6b7387', x, WY - 2, 1, 1); R3('#6b7387', x, WY + WH + 1, 1, 1); } // bolts
    g3.globalAlpha = 0.07; for (let k = 0; k < 3; k++) for (let y = 0; y < WH; y++) R3('#ffffff', wx + 20 + k * 52 + Math.round(y * 0.5), WY + y, 4 - k, 1); g3.globalAlpha = 1; // glare on the glass
    // the sign
    const sg = "BREAKER'S YARD", sw = textWidth(sg) + 8, sx = Math.round(cw / 2 - sw / 2); R3('#0b0d1a', sx - 1, 5, sw + 2, 11); R3('#3a2a20', sx, 6, sw, 9); drawText(g3, sg, sx + 4, 8, '#ffd34d');
    for (const lx of [sx - 4, sx + sw + 2]) { R3('#2a2f40', lx, 0, 1, 6); }
    // ---- 5. the counter (drawn over Rusk) ----
    P('#2a1a12', 0, 151, cw, 1); P('#5e3a26', 0, 152, cw, 8); P('#8a5a3a', 0, 152, cw, 2); P('#3a2a20', 0, 160, cw, H - 160);
    for (let x = 6; x < cw; x += 16) P('#2a1a12', x, 162, 1, H - 162);
    P('#6b7387', 0, 160, cw, 1); for (let x = 3; x < cw; x += 10) P('#8a93a8', x, 160, 1, 1); // a steel trim along the front, riveted
    // its front: panels with rivets, a kick plate, stickers from all sorts of crews, a plaque
    for (let x = 4; x < cw - 8; x += 32) { P('#2a1a12', x, 165, 28, 24); P('#4a2e1e', x + 1, 166, 26, 22); P('#5a3824', x + 1, 166, 26, 1); for (const [rx, ry] of [[2, 2], [24, 2], [2, 20], [24, 20]]) P('#8a93a8', x + rx, 166 + ry, 1, 1); }
    P('#0b0d1a', 0, 191, cw, 1); P('#4a5262', 0, 192, cw, 8); for (let x = 0; x < cw; x += 6) P('#3a3f52', x, 193, 3, 6); // the kick plate
    const pl = 'NO REFUNDS', plw = textWidth(pl) + 6, plx = Math.round(cw / 2 - plw / 2); P('#c08a20', plx - 2, 170, plw + 4, 13); P('#ffd34d', plx - 2, 170, plw + 4, 1); P('#1a1420', plx, 172, plw, 9); for (const [bx2, by2] of [[-1, 171], [plw, 171], [-1, 181], [plw, 181]]) P('#ffd34d', plx + bx2, by2, 1, 1); drawText(g, pl, plx + 3, 174, '#ffd34d');
    const stick = (x, y, col, mark) => { P('#0b0d1a', x - 1, y - 1, 10, 9); P(col, x, y, 8, 7); P(mark, x + 3, y + 1, 2, 5); P(mark, x + 1, y + 3, 6, 1); };
    stick(14, 170, '#2a6a3a', '#ffd34d'); stick(cw - 28, 168, '#6a1a1a', '#e8e8e8'); stick(cw - 46, 176, '#1a3a6a', '#4fd6e8'); stick(30, 178, '#3a2a5a', '#ff6ad0');
    P('#2a1a12', 50, 183, 9, 2); P('#2a1a12', cw - 62, 170, 2, 8); // scuffs
    // things on the counter (in the top layer, so they sit in front of Rusk and his apprentice)
    const tx = mid - 50; R3('#0b0d1a', tx, 140, 20, 12); R3('#4a5262', tx + 1, 141, 18, 10); R3('#1e3a2a', tx + 3, 142, 10, 4); R3('#2a2f40', tx + 14, 142, 4, 8); for (let k = 0; k < 3; k++) R3('#c9d1e0', tx + 3 + k * 4, 148, 2, 2); // the till
    R3('#0b0d1a', mid + 34, 144, 8, 8); R3('#e2453c', mid + 35, 145, 6, 7); R3('#ffffff', mid + 36, 146, 4, 1); R3('#e2453c', mid + 41, 147, 2, 3); // his mug
    R3('#0b0d1a', mid + 46, 142, 12, 10); R3('#c9d1e0', mid + 47, 143, 10, 9); R3('#4fd6e8', mid + 49, 145, 6, 4); R3('#ffffff', mid + 50, 145, 2, 1); // a helmet for sale
    R3('#ffd34d', mid + 48, 152, 6, 3); R3('#0b0d1a', mid + 49, 153, 4, 1); // its price tag
    for (let k = 0; k < 7; k++) R3(k % 2 ? '#8a93a8' : '#6b7387', mid - 24 + ((k * 13) % 19), 153 + (k % 2), 2, 1); // loose bolts on the counter top
    insideBg = B; insideWin = Wn; insideTop = T;
  }
  function drawInside(c, S, t, pad, cw) {
    const key = pad + ':' + cw; if (insideKey !== key) { insideArt(cw); insideKey = key; }
    const L = -pad, wx = 8 + L, ww = cw - 16, mid = Math.round(cw / 2) + L;
    c.drawImage(insideBg, 0, 0, cw, 151, L, 0, cw, 151);
    // ---- the view, clipped to the glass ----
    c.save(); c.beginPath(); c.rect(wx, WY, ww, WH); c.clip();
    c.drawImage(insideWin, L, 0);
    const hx = wx + Math.round(ww * 0.1), hy = WY + 34, hl = Math.round(ww * 0.8), plated = Math.round(hl * 0.5);
    // floodlights on the hull
    for (const [fx, dir] of [[wx + 4, 1], [wx + ww - 5, -1]]) { c.globalAlpha = 0.08 + (Math.sin(t * 7 + fx) > 0.95 ? 0.04 : 0); for (let y = 0; y < 34; y++) px(c, '#fff4c0', Math.round(fx + dir * y * 1.2) - (dir < 0 ? Math.round(y * 0.6) : 0), WY + 12 + y, Math.round(2 + y * 0.6), 1); c.globalAlpha = 1; px(c, '#fff4c0', fx - 1, WY + 11, 3, 2); }
    // the crane: a cut plate swinging on its cable, being lifted clear
    const cx = hx + plated + 16, lift = (t * 0.08) % 1, sw = Math.sin(t * 0.9) * 3, cy = hy - 2 - Math.round(lift * 12);
    px(c, '#8a93a8', cx, WY + 11, 1, cy - WY - 11); px(c, '#3a3f52', cx - 3, WY + 10, 7, 2);
    px(c, '#0b0d1a', cx - 6 + Math.round(sw), cy, 13, 6); px(c, '#8a5a3a', cx - 5 + Math.round(sw), cy + 1, 11, 4); px(c, '#a06a44', cx - 5 + Math.round(sw), cy + 1, 11, 1);
    // the tug hauling a cut section away to the left, on a tow line
    const tw = (t / 14) % 1, tgx = Math.round(wx + ww * 0.85 - tw * (ww + 40)), tgy = WY + 62 + Math.round(Math.sin(t * 0.7) * 2);
    px(c, '#6b7387', tgx + 10, tgy + 2, 14, 1); px(c, '#0b0d1a', tgx + 23, tgy - 2, 14, 8); px(c, '#8a5a3a', tgx + 24, tgy - 1, 12, 6); px(c, '#4a5262', tgx + 28, tgy - 1, 2, 6); // the section on its line
    px(c, '#0b0d1a', tgx - 1, tgy - 1, 12, 7); px(c, '#ffd34d', tgx, tgy, 10, 5); px(c, '#c08a20', tgx, tgy + 4, 10, 1); px(c, '#4fd6e8', tgx + 1, tgy + 1, 3, 2); if (blink(t, 1)) px(c, '#e2453c', tgx + 9, tgy - 1, 1, 1);
    for (let k = 0; k < 3; k++) px(c, k ? '#ffb040' : '#ffffff', tgx + 10 + k, tgy + 2, 1, 1); // its thruster
    // crews in suits on the hull, each cutting a seam with a torch: sparks fall away from the cut
    const CREW = [[hx + 18, hy - 4, 0], [hx + plated - 10, hy + 21, 1], [hx + plated + 30, hy + 4, 2], [hx + hl - 14, hy - 4, 3], [hx + 32, hy + 21, 4]];
    for (const [x0, y0, k] of CREW) {
      const bob = Math.round(Math.sin(t * 1.3 + k) * 1), x = x0, y = y0 + bob, cut = Math.sin(t * 0.6 + k * 1.7) > -0.3;
      px(c, '#6b7387', x + 1, y + 5, 1, 2 + (k % 2)); // tether
      px(c, '#0b0d1a', x - 1, y - 1, 5, 7); px(c, '#e8ecf4', x, y, 3, 5); px(c, '#4fd6e8', x + 1, y + 1, 2, 1); px(c, '#f08a24', x, y + 3, 3, 1); // suit, visor, stripe
      px(c, '#8a93a8', x + 3, y + 3, 2, 1); // the torch
      if (cut) {
        const tx = x + 5, ty = y + 3; px(c, blink(t, 0.08) ? '#ffffff' : '#9ff4ff', tx, ty, 1, 1);
        for (let s2 = 0; s2 < 5; s2++) { const f = (t * 2.2 + s2 * 0.21 + k * 0.37) % 1; px(c, f < 0.3 ? '#ffffff' : f < 0.6 ? '#ffd34d' : '#f08a24', tx + Math.round(Math.cos(s2 * 1.7 + k) * f * 6), ty + Math.round(f * f * 9 - f * 2), 1, 1); }
      }
    }
    // scrap drifting off, slowly turning
    for (let k = 0; k < 7; k++) { const u = (t * 0.02 + k * 0.143) % 1, x = Math.round(hx + plated + 10 + Math.cos(k * 2.3) * 30 + u * (k % 2 ? 30 : -24)), y = Math.round(hy + 10 + Math.sin(k * 1.7) * 18 + u * (k % 3 - 1) * 14), turn = Math.floor(t * 0.8 + k) % 2;
      px(c, k % 3 ? '#6b7387' : '#8a5a3a', x, y, turn ? 3 : 1, turn ? 1 : 3); }
    // the clamps' nav lights
    if (blink(t, 1.6)) for (const lx of [hx + 10, hx + plated + 6, hx + hl - 10]) px(c, '#e2453c', lx, WY + 11, 2, 1);
    c.restore();
    // ---- the window frame, bars and sign, over all of that ----
    c.drawImage(insideTop, 0, 0, cw, 100, L, 0, cw, 100);
    // ---- the shop at work ----
    // hanging lamps in front of the window, swaying a touch
    for (const [lx, ph] of [[mid - 40, 0], [mid + 40, 1.4]]) { const s3 = Math.round(Math.sin(t * 0.8 + ph) * 1.5); px(c, '#2a2f40', lx, 0, 1, 24); px(c, '#0b0d1a', lx - 4 + s3, 24, 9, 4); px(c, '#3a3f52', lx - 3 + s3, 24, 7, 3); px(c, '#ffd890', lx - 2 + s3, 27, 5, 1);
      c.globalAlpha = 0.06; for (let y = 0; y < 18; y++) px(c, '#ffd890', lx - 2 - Math.round(y * 0.5) + s3, 28 + y, 5 + y, 1); c.globalAlpha = 1; }
    // the TV on the wall showing the scrap price, a line scrolling past
    const vx = mid - 46, vy = 106; px(c, '#4a5262', vx + 9, 101, 2, 5); px(c, '#3a3f52', vx + 6, 104, 8, 2); px(c, '#2a2f40', vx - 2, vy + 15, 24, 2); px(c, '#2a2f40', vx, vy + 17, 1, 3); px(c, '#2a2f40', vx + 19, vy + 17, 1, 3); px(c, '#0b0d1a', vx, vy, 20, 15); px(c, '#10202a', vx + 1, vy + 1, 18, 13);
    for (let k = 0; k < 16; k++) { const v = Math.sin((k + t * 3) * 0.6) * 3 + Math.sin((k + t * 3) * 0.23) * 2; px(c, '#a6f06a', vx + 2 + k, vy + 7 - Math.round(v), 1, 1); }
    if (blink(t, 0.7)) px(c, '#e2453c', vx + 16, vy + 2, 1, 1);
    // OPEN, in flickering neon
    const nx = Math.round(cw - 46) + L, on = !(Math.sin(t * 9) > 0.97 || (t % 7) < 0.15);
    Interior.neon(c, 'OPEN', nx + 10, 88 - 0, '#ff6ad0', on);
    // a little cleaning drone humming about the racks
    const dx = Math.round(cw - 26 + L + Math.sin(t * 0.5) * 14), dy = 118 + Math.round(Math.sin(t * 1.7) * 3);
    px(c, '#0b0d1a', dx - 1, dy - 1, 8, 5); px(c, '#8a93a8', dx, dy, 6, 3); px(c, '#4fd6e8', dx + 2, dy + 1, 2, 1); px(c, '#3a3f52', dx - 2, dy - 2, 10, 1);
    if (blink(t, 0.5)) px(c, '#a6f06a', dx + 5, dy, 1, 1); px(c, '#4fd6e8', dx + 2, dy + 3 + (Math.floor(t * 8) % 2), 2, 1);
    // the shop cat, asleep on the barrel, its tail flicking now and then
    const kx = Math.round(cw - 44) + L, ky = 128; px(c, '#0b0d1a', kx - 1, ky - 1, 13, 6); px(c, '#e8a050', kx, ky, 11, 4); px(c, '#c07a30', kx + 2, ky + 1, 1, 3); px(c, '#c07a30', kx + 5, ky + 1, 1, 3);
    px(c, '#e8a050', kx + 8, ky - 2, 4, 3); px(c, '#e8a050', kx + 8, ky - 3, 1, 1); px(c, '#e8a050', kx + 11, ky - 3, 1, 1); px(c, '#0b0d1a', kx + 9, ky - 1, 2, 1);
    const tail = Math.sin(t * 3) > 0.6 ? -2 : 0; px(c, '#e8a050', kx - 3, ky + 2 + tail, 3, 1); px(c, '#e8a050', kx - 4, ky + 1 + tail, 1, 1);
    if ((t % 5) < 2.5) drawText(c, 'z', kx + 12, ky - 9 - Math.round((t % 2.5) * 2), '#8a93a8');
    drawRusk(c, Math.round(W / 2) - 28, 106, t); // low enough that his overalls run on behind the counter top
    c.drawImage(insideBg, 0, 151, cw, H - 151, L, 151, cw, H - 151); // the counter in front of him, with what's on it
    c.drawImage(insideTop, 0, 136, cw, H - 136, L, 136, cw, H - 136); // what sits on the counter
    // steam off his mug
    for (let k = 0; k < 3; k++) { const f = (t * 0.6 + k / 3) % 1; c.globalAlpha = 0.5 * (1 - f); px(c, '#c9d1e0', mid + 37 + Math.round(Math.sin(f * 6 + k) * 1.5), 143 - Math.round(f * 10), 1, 1); } c.globalAlpha = 1;
  }
  // Rusk: a big shipbreaker with welding goggles up on his forehead, a grey beard and orange overalls, drawn at 2x
  const RUSK = [
    '..........kkkkkkk...........',
    '........kkNNNNNNNkk.........',
    '.......kNNNNNNNNNNNk........',
    '......kkkkkkkkkkkkkkk.......',
    '......kbbBkkkkkkkbbBk.......',
    '......kkkkkttttkkkkkk.......',
    '......kttttttttttttttk......',
    '.....kttkkttttttkkttttk.....',
    '.....kttwkttttttwktttk......',
    '.....ktttttttnttttttttk.....',
    '......kttttttnnttttttk......',
    '......kWWWWWWWWWWWWWWk......',
    '.....kWWWWkkkkkkkWWWWWk.....',
    '.....kWWWWWWWWWWWWWWWWk.....',
    '......kWWWWWWWWWWWWWWk......',
    '.......kkWWWWWWWWWWkk.......',
    '...kkkkkookWWWWWWkookkkkk...',
    '..kooooooookkkkkkooooooook..',
    '.kooooooooooooooooooooooook.',
    '.koooyoooooooooooooooyoook..',
    'kooooyoooooonnnnooooooyoooo.',
    'kooooyooooonnkknnooooyooook.',
    'kttooooooooonnnnoooooootttk.',
    'kttkoooooooooooooooooookttk.',
  ];
  const RUSK_PAL = { k: '#1a1420', N: '#5e3a26', b: '#4fd6e8', B: '#2a6a80', t: '#d8a070', n: '#b07a4a', w: '#ffffff', W: '#c9d1e0', o: '#f08a24', y: '#ffd34d' };
  function drawRusk(c, x, y, t) {
    const blinkNow = (t % 4) < 0.15, nod = Math.round(Math.sin(t * 1.3) * 0.6);
    RUSK.forEach((row, j) => { for (let i = 0; i < row.length; i++) { let ch = row[i]; if (ch === '.') continue; if (blinkNow && j === 8 && ch === 'w') ch = 't'; c.fillStyle = RUSK_PAL[ch]; c.fillRect(x + i * 2, y + j * 2 + (j < 16 ? nod : 0), 2, 2); } });
  }
  function focusStation() { G.leave = null; G.p = null; ST.on = true; ST.inside = false; ST.t0 = performance.now(); G.rot = 0.5; G.tilt = 0.22; G.vel = 0; G.idle = -10; ST.base = null; }
  function enterStation() { if (ST.on) { ST.inside = true; ST.in0 = performance.now(); } }
  function focus(i) { ST.on = false; ST.inside = false; if (G.p !== i) { G.leave = null; G.p = i; G.pick = null; G.rot = 0.6; G.tilt = 0.35; G.vel = 0; G.key = ''; G.idle = -10; } G.t0 = performance.now(); }
  function unfocus() {
    if (ST.inside) { ST.inside = false; ST.out0 = performance.now(); return; } // leaving Rusk's counter: back to the station outside
    if (ST.on) { ST.on = false; ST.leave = performance.now(); G.drag = null; return; }
    if (G.p !== null) G.leave = { p: G.p, t0: performance.now() }; G.p = null; G.pick = null; G.drag = null;
  }
  // touch on the globe: press, drag to turn, lift; a lift that barely moved is a tap
  function down(x, y) {
    if (ST.inside || (G.p === null && !ST.on)) return false;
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
    const nx = (x - g.x) / g.R, ny = (y - g.y) / g.R, r2 = nx * nx + ny * ny;
    if (ST.on) return r2 > 1.5 ? 'back' : null; // the station: a tap well clear of it goes back to the map
    if (r2 > 1.15) return 'back'; if (r2 > 1) return null; // a tap in space beside the globe goes back to the galaxy map
    const v = unproject(nx, ny, Math.sqrt(1 - r2)); G.vel = 0;
    G.pick = { lon: Math.atan2(v[0], v[2]), lat: Math.asin(Math.max(-1, Math.min(1, v[1]))) };
    return { spot: G.pick };
  }
  // keys and the mouse wheel on desktop: turn it a step
  function nudge(dr, dt) { if (G.p === null && !(ST.on && !ST.inside)) return; G.rot += dr; G.tilt = Math.max(-1.2, Math.min(1.2, G.tilt + dt)); G.vel = 0; G.idle = Scene.time(); }
  return { draw, hit, icon, shape: i => SHAPE[i % SHAPE.length], spots: () => pos, nudge, dragging: () => !!G.drag, focus, unfocus, focused: () => G.p, pick: () => G.pick, clearPick: () => { G.pick = null; }, scout: () => G.scout, toggleScout: () => { G.scout = !G.scout; }, down, move, up, focusStation, enterStation, station: () => (ST.inside ? 'inside' : ST.on ? 'zoom' : null) };
})();
