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
    { r: 4, kind: 'jungle', moonOf: 1 },                                                          // Verdance: a jungle moon with its parent
    { r: 5, kind: 'lava', lump: 0.12 },                                                           // Cinder: lumpy, glowing cracks
    { r: 10, kind: 'bands', ring: { tilt: 0.55, flat: 0.22, in: 13, out: 16, thin: 1 } },        // Umbral: the biggest, a steep thin ring
    { r: 6, kind: 'ocean', moons: [[9, 0.8, 1]] },                                                // Saltmere: ocean world with a small moon
    { r: 5, kind: 'crystal' },                                                                    // Glasshollow: a faceted crystal moon
    { r: 9, kind: 'storm' },                                                                      // Galeheart: storm giant with a great eye
    { r: 5, kind: 'dead', lump: 0.08, debris: 1 },                                                // Bonefield: cratered, a scatter of wrecks round it
    { r: 3, kind: 'dying' },                                                                      // Lastlight: tiny and dim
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
    const ext = Math.ceil(Math.max(R + 1, P.ring ? P.ring.out * k + 1 : 0, P.moons ? (P.moons[0][0] + 2) * k : 0, P.moonOf ? 9 * k : 0, P.debris ? R + 5 : 0));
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
        case 'jungle': { const n = noise(sx * 0.7 + 3, sy * 0.7, 5); col = n > 0.62 ? L.bands[0] : n > 0.4 ? L.bands[1] : '#2a5a8a'; if (Math.sin(sx * 0.8 + sy * 2.2) > 0.85) col = L.clouds; break; }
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
    if (P.moonOf) disc(-7 * k, -5 * k, Math.max(2, Math.round(3 * k)), '#c88a5a', '#5a3a2a'); // the gas giant it circles, peeking out behind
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
    const P = SHAPE[i % SHAPE.length], ext = Math.max(P.r + 1, P.ring ? P.ring.out + 1 : 0, P.moons ? P.moons[0][0] + 2 : 0, P.moonOf ? 9 : 0, P.debris ? P.r + 5 : 0);
    const k = Math.min(10 / ext, 1.5), src = paint(i, -0.7, -0.7, k), c = document.createElement('canvas'); c.width = c.height = 22;
    c.getContext('2d').drawImage(src, Math.round(11 - src.width / 2), Math.round(11 - src.height / 2));
    return (iconCache[i] = c);
  }

  // ---- the layout: a sun in the middle and the orbits round it ----
  let pos = [], sun = [0, 0], orbit = [];
  const seen = (S, i) => i < S.reached || !!E.colony(S, i);
  // how much room each planet needs round its middle (rings, moons and debris included)
  const room = i => { const P = SHAPE[i % SHAPE.length]; return Math.max(P.r, P.ring ? P.ring.out : 0, P.moons ? P.moons[0][0] + 1 : 0, P.moonOf ? 9 : 0, P.debris ? P.r + 4 : 0); };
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
  // the background: deep space, faint dust and far stars (drawn once per size)
  let back = null, backKey = '';
  function background(pad, cw, gal) {
    const key = pad + ':' + cw + ':' + gal; if (back && backKey === key) return back;
    const b = document.createElement('canvas'); b.width = cw; b.height = H; const g = b.getContext('2d');
    g.fillStyle = '#070816'; g.fillRect(0, 0, cw, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < cw; x++) { const n = noise(x / 22, y / 22, 40 + gal) * 0.7 + noise(x / 7, y / 7, 50 + gal) * 0.3; if (n > 0.62 && n - 0.62 > BAYER[y & 3][x & 3] * 0.25) { g.fillStyle = n > 0.7 ? '#1d1838' : '#120f28'; g.fillRect(x, y, 1, 1); } }
    for (let k = 0; k < 160; k++) { g.fillStyle = k % 11 === 0 ? '#c9d1e0' : k % 4 ? '#2a3048' : '#5a6478'; g.fillRect(Math.floor(hash(k, 1 + gal) * cw), Math.floor(hash(k, 2 + gal) * H), 1, 1); }
    back = b; backKey = key; return b;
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
    c.drawImage(background(pad, cw, S.galaxy || 0), -pad, 0);
    const sel = galSel === null ? S.at : galSel, F = !!S.feat.freight, rush = F ? E.rushAt(S) : null, pick = routePick && routePick.g ? routePick : null;
    // the orbits: dotted, brighter for planets you have reached, brightest for the one you are looking at
    const [cx, cy] = sun;
    orbit.forEach(([rx, ry], i) => {
      const n = Math.ceil((rx + ry) * Math.PI / 2), col = i === sel && !pick ? '#6a5a30' : seen(S, i) ? '#323a56' : '#1e2236', step = seen(S, i) ? 2 : 4;
      for (let k = 0; k < n; k += step) { const a = k / n * Math.PI * 2; px(c, col, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
    });
    drawSun(c, t, S.galaxy || 0);
    // trade routes: a curved orange lane bowing away from the sun, dashes flowing to the buyer, a freighter going back and forth
    E.routes(S).forEach(r => {
      const [x0, y0] = pos[r.p % N], [x1, y1] = pos[r.q % N], on = E.routeState(S, r) === 'ok', R = SHAPE[r.p % N].r;
      if (r.p === r.q) { if (on && blink(t, 1.5, r.id)) for (let a = 0; a < 24; a++) px(c, '#f08a24', x0 + Math.cos(a / 3.82) * (R + 5), y0 + Math.sin(a / 3.82) * (R + 5)); return; }
      const mxm = (x0 + x1) / 2, mym = (y0 + y1) / 2, ox = mxm - cx, oy = mym - cy, ol = Math.hypot(ox, oy), L = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [nx, ny] = ol > 4 ? [ox / ol, oy / ol] : [-(y1 - y0) / L, (x1 - x0) / L], mx = mxm + nx * 16, my = mym + ny * 16, n = Math.ceil(L / 1.2);
      const at = q => [(1 - q) ** 2 * x0 + 2 * (1 - q) * q * mx + q * q * x1, (1 - q) ** 2 * y0 + 2 * (1 - q) * q * my + q * q * y1];
      for (let k = 0; k <= n; k++) { const [x, y] = at(k / n); px(c, !on ? '#5a3410' : (k - Math.floor(t * 12)) % 6 < 2 ? '#ffd34d' : '#a8561a', x, y); }
      if (on) { const f = (t * 0.16 + r.id * 0.37) % 2, [fx, fy] = at(f < 1 ? f : 2 - f); px(c, '#0b0d1a', fx - 3, fy - 2, 7, 5); px(c, '#c9d1e0', fx - 2, fy - 1, 5, 3); px(c, '#f08a24', fx - 2, fy, 5, 1); px(c, '#4fd6e8', fx + 1, fy - 1, 1, 1); }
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
    // header: back button and the galaxy's name
    px(c, 'k', 1, 1, 26, 11); px(c, 'o', 2, 2, 24, 9); drawText(c, '<UP', 7, 4, '#0b0d1a', null);
    const name = E.galaxyName(S.galaxy).toUpperCase(), sub = pick ? 'TAP WHERE TO SELL' : 'TAP A PLANET';
    drawText(c, name, Math.round(W / 2 - textWidth(name) / 2), 4, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 12, '#8a93a8');
  }
  // what a tap means: 'back', a planet number, or null
  function hit(x, y) {
    if (x < 28 && y < 13) return 'back';
    let best = null, bd = 1e9; pos.forEach(([px_, py], i) => { const d = Math.hypot(x - px_, y - py), reach = Math.max(14, room(i) + 4); if (d < reach && d - room(i) * 0.3 < bd) { bd = d - room(i) * 0.3; best = i; } });
    return best;
  }
  return { draw, hit, icon, spots: () => pos };
})();
