// Scrapyard Orbit - the scene: starfield, planet, the ship you cut up, the station that grows, drones at work.
// which board the trade hall shows: the day's bounties (Trade, Daily) or the contracts
const boardMode = () => (typeof sub !== 'undefined' && sub.trade === 'daily' ? 'daily' : 'contracts');
const Scene = (() => {
  const W = 160, H0 = 200, HX = 104, HY = 104, WX = 54, WY = 36;
  let H = H0; // the world's height: 200, taller on the Home screen of a phone (more sky between the ship, the station and the planet)
  let cv, ctx, cb, t = 0;
  let art = null, enter = 1, shake = 0, picked = -1, look = '';
  const parts = [], floats = [];
  let pod = null;
  // a slot on the station for each module: where it sits relative to the hub
  const SLOT = { solar: [[-54, 0], [54, 0]], scanner: [[0, -15]], beacon: [[28, -4]], hab: [[0, 9]], foundry: [[30, 12]], fab: [[-43, 5]], dock: [[22, 17]], drive: [[-36, 19]],
    hangar: [[0, 17]], turret: [[-43, -4], [43, -4]], shield: [[-21, 14]], shuttle: [[0, 0]],
    gate: [[-35, -46]], core: [[0, -50]], vault: [[-68, -6]], anchor: [[68, -3]] }; // the Rift parts (end game): the gate on a mast on the truss where the Fab Lab used to be, the core above the hub, vault and anchor on the ends of the main beam (moved out as the solar wings grow) // the last four: the defense and colony parts (Station, Outside, once raids begin) // laid out so no module runs into another as it grows: Beacon and the Rift Gate mast on top of the truss; the Fab Lab hangs below it sitting on the Drive, and the Foundry hangs below on the right
  const TRUSS = 55;
  // ---- every planet's station is built to its own plan, to suit the planet below it. The modules, upgrades, paint and
  // decorations are the same everywhere; the beams, the hub's shape, where each module sits and the planet's own fittings
  // differ. Rustbelt keeps the first design. The hub with its scanner, hab ring and hangar stays in the middle (the
  // drones and the shuttle use it), and the whole station is measured with its wings fully grown, so it always fits.
  // beams: [x0, x1, y] trusses (the first runs through the hub); struts: [x, y0, y1] upright trusses joining them;
  // at: where modules go (a module hung under a beam sits 12 to 19 below it, one standing on it 4 above);
  // rows: solar panels per column (6 makes tall wings that never grow sideways); hub: its outline;
  // back / front: the planet's own fittings, drawn behind everything or just in front of the beams; ext: their outline.
  const LAYOUTS = [
    { id: 'spar', n: 'Spar', at: { fab: [[-35, -21]] } }, // Rustbelt: the first station, one long beam
    { id: 'frost', n: 'Icebreaker', hub: 'hex', rows: 6, beams: [[-52, 52, 0]], front: 'ice', // Frostline: tall wings rimed with frost, icicles hanging off the beam
      at: { solar: [[-52, 0], [52, 0]], turret: [[-39, -4], [39, -4]], beacon: [[22, -4]] } },
    { id: 'verd', n: 'Greenhouse', hub: 'ball', beams: [[-52, 52, 0], [-61, -47, 22], [47, 61, 22]], struts: [[-50, 0, 22], [50, 0, 22]], front: 'garden', // Verdance: glass domes of jungle plants on the beam, vines off the low wings
      at: { solar: [[-56, 22], [56, 22]], turret: [[-47, -4], [47, -4]], beacon: [[22, -4]] } },
    { id: 'cind', n: 'Heat Sink', hub: 'drum', beams: [[-54, 54, 0], [-60, -44, -22], [44, 60, -22]], struts: [[-48, -22, 0], [48, -22, 0]], front: 'heat', // Cinder: wings held up out of the heat, glowing radiator fins underneath
      at: { solar: [[-54, -22], [54, -22]], turret: [[-37, -4], [37, -4]], beacon: [[22, -4]] }, ext: [[-58, 4, 58, 26]] },
    { id: 'umbra', n: 'Breaker Crane', hub: 'spool', beams: [[-52, 50, 0], [-62, -48, -21], [-62, -48, 21]], struts: [[-50, -21, 21]], front: 'crane', // Umbral: both wings stacked on one end, a big crane on the other for the capital ships
      at: { solar: [[-56, -21], [-56, 21]], turret: [[24, -4], [36, -4]], beacon: [[-36, -4]] }, ext: [[40, -36, 62, 24]] },
    { id: 'salt', n: 'Trade Post', hub: 'drum', beams: [[-52, 52, 0], [-62, -48, -22], [48, 62, 22]], struts: [[-50, -22, 0], [50, 0, 22]], front: 'cargo', // Saltmere: cargo containers stacked on the beam, wings staggered like a harbour crane
      at: { solar: [[-56, -22], [56, 22]], turret: [[-42, -4], [40, -4]], beacon: [[24, -4]] } },
    { id: 'glass', n: 'Prism', hub: 'ball', rows: 6, beams: [[-52, 52, 0]], back: 'wheel', front: 'crystal', // Glasshollow: a shrine wheel behind, crystals growing on the beam
      at: { solar: [[-52, 0], [52, 0]], turret: [[-39, -4], [39, -4]], beacon: [[-24, -4]], foundry: [[-46, 12]], drive: [[38, 19]], fab: [[31, 5]] } },
    { id: 'gale', n: 'Stormcatcher', hub: 'spool', beams: [[-52, 52, 0], [48, 62, -22], [-62, -48, 22]], struts: [[50, -22, 0], [-50, 0, 22]], back: 'rail', front: 'storm', // Galeheart: lightning rods crackling on the beam
      at: { solar: [[56, -22], [-56, 22]], turret: [[-38, -4], [38, -4]], beacon: [[-24, -4]] } },
    { id: 'bone', n: 'Ossuary', hub: 'hex', beams: [[-50, 52, 0], [48, 62, -21], [48, 62, 21]], struts: [[50, -21, 21]], back: 'ribs', // Bonefield: bone-white ribs arching over the hub, both wings on one end
      at: { solar: [[56, -21], [56, 21]], turret: [[-28, -4], [30, -4]], beacon: [[-44, -4]] } },
    { id: 'last', n: 'Lighthouse', hub: 'drum', rows: 6, beams: [[-54, 54, 0]], front: 'lamps', // Lastlight: tall wings, warm lamps hung all along the beam for the dark out here
      at: { solar: [[-54, 0], [54, 0]], turret: [[-40, -4], [40, -4]], beacon: [[24, -4]], gate: [[-26, -46]], vault: [[-70, -6]], anchor: [[70, -3]] } },
  ];
  const layoutOf = S => LAYOUTS[Math.min(LAYOUTS.length - 1, Math.max(0, (S && S.at) || 0))];
  const rowsOf = S => layoutOf(S).rows || SOLAR_ROWS;
  const slotsOf = (S, id) => (layoutOf(S).at || {})[id] || SLOT[id];
  const FRONT = new Set(['scanner', 'beacon', 'dock']); // drawn over the hub

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  // ---- how each planet and galaxy looks ----
  const PLANET_LOOK = [
    { bands: ['#b5733f', '#8a5034', '#6a3a2a'], storm: '#d8955a', limb: '#f0b070', night: '#3a2230', ring: ['#f0c890', '#b5733f', '#d8b48a'] },
    { bands: ['#d8eef8', '#a8d0e8', '#7aa8cc'], storm: '#ffffff', limb: '#ffffff', night: '#2a3a5a', ring: ['#e0f4ff', '#8ab8d8', '#c0e0f0'], cracks: '#5a88b0' },
    { bands: ['#6fbf5a', '#3f8f4a', '#2a6a3a'], storm: '#e8f4e0', limb: '#c8f0a0', night: '#15301f', clouds: '#e8f4e0' },
    { bands: ['#4a2a22', '#3a2020', '#2a1515'], storm: '#f08a24', limb: '#ff9a3a', night: '#140a0a', lava: ['#f08a24', '#ffd34d'], ring: ['#8a4a32', '#5a2a20', '#7a3a2a'] },
    { bands: ['#9b5cff', '#6a3ab0', '#4a2a8a'], storm: '#e0c8ff', limb: '#e0c8ff', night: '#1a1040', ring: ['#e0c8ff', '#9b5cff', '#c0a0ff'] },
    { bands: ['#8a9aa8', '#6a7a8a', '#4a5a6a'], storm: '#d0dce6', limb: '#e0ecf4', night: '#1a2430', clouds: '#b8c8d6' },
    { bands: ['#c8f0f0', '#8ad8e0', '#5ab0c8'], storm: '#ffffff', limb: '#ffffff', night: '#1a3040', cracks: '#ffffff', ring: ['#ffffff', '#8ad8e0', '#c8f0f0'] },
    { bands: ['#5a8acb', '#3a6aa8', '#2a4a80'], storm: '#e0f0ff', limb: '#a0d0ff', night: '#101a35', clouds: '#c8e0ff' },
    { bands: ['#d8d0c0', '#b0a898', '#8a8478'], storm: '#f0ece0', limb: '#fffaf0', night: '#2a2620', cracks: '#6a6458', ring: ['#a09888', '#6a6458', '#8a8478'] },
    { bands: ['#5a2a3a', '#40202e', '#2a1420'], storm: '#ff6a4a', limb: '#ff8a6a', night: '#0a0508', lava: ['#ff6a4a', '#ffb08a'] },
  ];
  const NEBULA = [['#17143a', '#2a1d4d'], ['#0f2a2e', '#1a4a48'], ['#2e1420', '#4d1d30'], ['#2a2410', '#4a3e1a'], ['#101a3a', '#1d2d5a'], ['#241030', '#3d1a4d']];
  const SUN = [['#3a2a40', '#7a4a40', '#f0a050', '#fff3c4'], ['#203040', '#406070', '#80d0f0', '#f0ffff'], ['#402020', '#803030', '#f06050', '#ffe0d0'], ['#403820', '#807040', '#f0e080', '#fffff0']];

  let bg, PAD = 0, CW = W; // the world is drawn CW wide; the 160-wide play area sits in the middle, PAD from the left
  // the camera: outside, the screen shows a VW x VH window of the world starting at (CX0, CY0), so zooming in makes every
  // pixel bigger; inside the station the whole world height is shown. PY = where the planet sits (it moves up when zoomed).
  let VW = W, VH = H, CX0 = 0, CY0 = 0, PY = 282, Z = { ship: 1, station: 1, pod: 1, drone: 1 }, WIDE = 0, kIn = 1, kOut = 1, dprNow = 1, viewIn = null, wcv, vctx;
  let dust = null;
  const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // purple space dust: three slow waves added together; where they pile up high enough there is dust (dithered).
  // Redrawn a few times a second so it drifts and changes shape in small pixel steps.
  // Every wave below is sin(a(x) + b(y)) = sin a cos b + cos a sin b, so the sines are worked out once per column and once
  // per row and each pixel only multiplies them: the same picture as before at a fraction of the cost (phones stuttered).
  const trig = (n, f) => { const S = new Float64Array(n), C = new Float64Array(n); for (let i = 0; i < n; i++) { const v = f(i); S[i] = Math.sin(v); C[i] = Math.cos(v); } return [S, C]; };
  const pack = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; // RGBA bytes as one 32-bit word (little-endian)
  function drawDust() {
    const step = Math.floor(t * 6); // 6 updates a second
    if (!dust.c || dust.c.width !== CW) { dust.c = document.createElement('canvas'); dust.c.width = CW; dust.c.height = H; dust.at = -1; dust.g = dust.c.getContext('2d'); dust.img = dust.g.createImageData(CW, H); dust.u = new Uint32Array(dust.img.data.buffer); }
    if (step !== dust.at) {
      dust.at = step;
      const u32 = dust.u, T = step / 6, ph = dust.ph; u32.fill(0);
      const [c0, c1] = dust.cols.map(pack), bend = 1 + 0.25 * Math.sin(T * 0.11), drift = T * 1.6;
      const X = x => x - PAD + drift;
      const [a1s, a1c] = trig(CW, x => X(x) * .05 * bend), [a2s, a2c] = trig(CW, x => X(x) * .021), [a3s, a3c] = trig(CW, x => X(x) * .013), [a4s, a4c] = trig(CW, x => X(x) * .09);
      const [b1s, b1c] = trig(H, y => y * .03 + ph + T * .23), [b2s, b2c] = trig(H, y => -y * .04 * bend + 2 + ph - T * .17), [b3s, b3c] = trig(H, y => y * .013 + ph * .5 + T * .09), [b4s, b4c] = trig(H, y => -y * .07 + T * .4);
      for (let y = 0; y < H; y++) {
        const s1 = b1s[y], k1 = b1c[y], s2 = b2s[y], k2 = b2c[y], s3 = b3s[y], k3 = b3c[y], s4 = b4s[y] * .35, k4 = b4c[y] * .35, row = y * CW;
        for (let x = (y & 1); x < CW; x += 2) {
          const n = a1s[x] * k1 + a1c[x] * s1 + a2s[x] * k2 + a2c[x] * s2 + a3s[x] * k3 + a3c[x] * s3 + a4s[x] * k4 + a4c[x] * s4;
          if (n >= 1.3 - 0.3 * WIDE) u32[row + x] = n > 2.05 - 0.2 * WIDE ? c1 : c0;
        }
      }
      dust.g.putImageData(dust.img, 0, 0);
    }
    ctx.drawImage(dust.c, 0, 0);
  }
  // the sun, the planet and its ring: repainted 8 times a second so the planet turns, the ring's dust flows and the sun pulses.
  // Everything that does not move (which pixels are sun, planet, night side, rim, ring) is worked out once in makeBg.
  let world = null, bgStep = -1, fk = 1; // fk: this frame's length in 60ths of a second, so motion is the same at 60 or 120 Hz
  const rgbCache = {}, rgbOf = h => rgbCache[h] || (rgbCache[h] = hexRgb(h)), pk = {}, P = h => pk[h] || (pk[h] = pack(rgbOf(h)));
  function makeBg(planet, galaxy) {
    const L = PLANET_LOOK[planet % PLANET_LOOK.length], neb = NEBULA[galaxy % NEBULA.length], sun = planet === 9 ? ['#201418', '#402028', '#803040', '#c06050'] : SUN[galaxy % SUN.length];
    bg = document.createElement('canvas'); bg.width = CW; bg.height = H;
    // the space dust is drawn on its own layer (drawDust) so it can drift and change shape
    dust = { cols: neb.map(hexRgb), ph: galaxy * 1.7, at: -1, c: null };
    const img = bg.getContext('2d').createImageData(CW, H), inside = (x, y) => x >= 0 && x < CW && y >= 0 && y < H;
    // sun: every point of its rings (later points paint over earlier ones, as before)
    const sR = 1 + 0.55 * WIDE, sx = CX0 + VW - 14 - Math.round(4 * WIDE), sy = CY0 + 14 + Math.round(4 * WIDE), sunPts = [];
    for (let rr = Math.ceil(28 * sR * 1.15); rr > 0; rr -= 1) for (let a = 0; a < 360; a += 1 + (rr < 30)) {
      const x = Math.round(sx + Math.cos(a * Math.PI / 180) * rr), y = Math.round(sy + Math.sin(a * Math.PI / 180) * rr);
      if (inside(x, y)) sunPts.push(y * CW + x, rr / sR, (x + y) & 1, x - sx, y - sy);
    }
    if (inside(sx, sy)) sunPts.push(sy * CW + sx, 0, (sx + sy) & 1, 0, 0); // the very middle (no ring lands on it)
    // the sun's face: a ramp of its own colours from the dim edge to a white-hot middle
    const mix = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return pack(A.map((v, j) => Math.round(v + (B[j] - v) * k))); };
    const sunRamp = [mix(sun[1], sun[2], 0.45), mix(sun[1], sun[2], 0.8), sun[2], mix(sun[2], sun[3], 0.35), mix(sun[2], sun[3], 0.7), sun[3], mix(sun[3], '#ffffff', 0.55)].map(c => typeof c === 'string' ? pack(hexRgb(c)) : c);
    // planet: rim and night pixels keep one colour; day pixels get their surface worked out each repaint
    const px_ = 80 + PAD, py_ = PY, pr = 112, rim = [], night = [], day = [], y0 = Math.max(0, PY - 132);
    for (let y = y0; y < H; y++) for (let x = 0; x < CW; x++) {
      const dx = x - px_, dy = y - py_, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd > pr) continue;
      const lit = (dx * .55 - dy * .2) / pr;
      if (dd > pr - 1.2) rim.push(y * CW + x); else if (lit > .35 || (lit > .2 && (x + y) % 2)) night.push(y * CW + x); else day.push(x, y);
    }
    const rows = n => trig(H, y => y * n);
    // ring: the pixels of each ellipse, each once
    const ringPts = (rx, ry) => {
      const tilt = -0.09, seen = new Set(), out = [];
      for (let a = Math.PI; a <= 2 * Math.PI; a += 0.002) {
        const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
        const x = Math.round(px_ + ex * Math.cos(tilt) - ey * Math.sin(tilt)), y = Math.round(py_ + ex * Math.sin(tilt) + ey * Math.cos(tilt));
        const k = y * CW + x; if (!inside(x, y) || seen.has(k)) continue; seen.add(k); out.push(k, x);
      }
      return out;
    };
    world = { L, sun, sunRamp, sR, img, u32: new Uint32Array(img.data.buffer), sunPts, rim, night, day, px_,
      r45: rows(.45), r7: rows(.7), r4: rows(.4), r5: rows(.5), r3: rows(.3), r9: rows(.9),
      rings: L.ring ? [ringPts(150, 124), ringPts(151, 125), ringPts(156, 129)] : null };
    bgStep = -1;
  }
  function paintBg(T) {
    const { L, sun, sunRamp, sR, img, u32, sunPts, rim, night, day, px_, r45, r7, r4, r5, r3, r9, rings } = world; u32.fill(0);
    // sun: slowly breathes bigger and smaller, its glow ring shimmering
    const pulse = 1 + (0.07 + 0.06 * WIDE) * Math.sin(T * 0.9) + (0.025 + 0.02 * WIDE) * Math.sin(T * 2.3), shim = Math.floor(T * 2) % 2, sc = sun.map(P);
    // its face is boiling plasma: slow turning swirls, fine bright grains, a few dark spots, darker toward the rim
    const ca = Math.cos(T * 0.1), sa = Math.sin(T * 0.1), nR = sunRamp.length - 1;
    for (let i = 0; i < (sunShown ? sunPts.length : 0); i += 5) {
      const q = sunPts[i + 1] / pulse;
      if (q > 26 || (q > 18 && (sunPts[i + 2] + shim) % 2)) continue;
      if (q > 10) { u32[sunPts[i]] = q > 18 ? sc[0] : sc[1]; continue; }
      const dx = sunPts[i + 3] / sR, dy = sunPts[i + 4] / sR, x = dx * ca - dy * sa, y = dx * sa + dy * ca, k = q / 10;
      const swirl = Math.sin(x * 0.55 + Math.sin(y * 0.4 + T * 0.5) * 1.6 + T * 0.35) * Math.cos(y * 0.5 - x * 0.2 - T * 0.3);
      const grain = Math.sin(sunPts[i + 3] * 1.9 + sunPts[i + 4] * 0.7 + T * 1.7) * Math.sin(sunPts[i + 4] * 1.7 - sunPts[i + 3] * 0.9 - T * 1.3);
      const spot = Math.sin(x * 0.33 + 1.3) * Math.sin(y * 0.36 - 0.6);
      let b = 1.02 - k * k * 0.8 + swirl * 0.16 + grain * 0.1 + (sunPts[i + 2] ? 0.035 : -0.035);
      if (spot > 0.82 && k < 0.85) b -= 0.32;
      u32[sunPts[i]] = sunRamp[Math.max(0, Math.min(nR, Math.floor(b * nR + 0.5)))];
    }
    // planet: the surface slides sideways as it turns (the light and the edge stay put)
    const spin = T * 1.2, nightC = P(L.night), limbC = P(L.limb), B = L.bands.map(P);
    for (const o of night) u32[o] = nightC;
    for (const o of rim) u32[o] = limbC;
    const [bks, bkc] = trig(CW, x => Math.sin((x + spin) * .06) * 1.6);
    const cr = L.cracks && [trig(CW, x => (x + spin) * .3), trig(CW, x => (x + spin) * .11)], crC = L.cracks && P(L.cracks);
    const lv = L.lava && [trig(CW, x => (x + spin) * .25), trig(CW, x => (x + spin) * .09)], lvC = L.lava && L.lava.map(P), lt = Math.floor(T * 3);
    const cl = L.clouds && [trig(CW, x => (x + spin * 1.8) * .12), trig(CW, x => (x + spin * 1.8) * .05)], clC = L.clouds && P(L.clouds);
    const stormX = ((20 + spin * 0.9 + 140) % 280) - 140, stormY = PY - 104, stormC = P(L.storm), cloudC = P(L.clouds || '#dfe6f0');
    for (let i = 0; i < day.length; i += 2) {
      const x = day[i], y = day[i + 1];
      // near the storm the stripes swirl round it: sample the bands from a point turned about the storm's centre
      let bx = x, by = y;
      const wdx = x - px_ - stormX, wdy = y - stormY, wr = (wdx / 24) ** 2 + (wdy / 9) ** 2;
      if (wr < 1) {
        const a = (1 - wr) ** 2 * 2.6, ca = Math.cos(a), sa = Math.sin(a), u = wdx / 2.7;
        bx = Math.min(CW - 1, Math.max(0, Math.round(x - wdx + (u * ca - wdy * sa) * 2.7)));
        by = Math.min(H - 1, Math.max(0, Math.round(y - wdy + u * sa + wdy * ca)));
      }
      const band = r45[0][by] * bkc[bx] + r45[1][by] * bks[bx];
      let c = band > .5 ? B[0] : band > -.3 ? B[1] : B[2];
      if (cr && Math.abs(cr[0][0][x] * r7[1][y] + cr[0][1][x] * r7[0][y] + cr[1][0][x] * r4[1][y] - cr[1][1][x] * r4[0][y]) < .08) c = crC;
      if (lv && Math.abs((lv[0][0][x] * r5[1][y] + lv[0][1][x] * r5[0][y]) * (lv[1][1][x] * r3[1][y] + lv[1][0][x] * r3[0][y])) < .07) c = (x + y + lt) % 3 ? lvC[0] : lvC[1];
      if (cl && cl[0][0][x] * r9[1][y] + cl[0][1][x] * r9[0][y] + cl[1][0][x] * r3[1][y] - cl[1][1][x] * r3[0][y] > 1.5) c = clC;
      // the storm: a soft oval with a dithered rim (not a block), squashed and swirling a little as it turns
      const sdx = (x - px_ - stormX) / 11, sdy = (y - stormY + Math.round(sdx * 1.2)) / 4, sd = sdx * sdx + sdy * sdy;
      if (sd < 1 && Math.min(1, (1 - Math.sqrt(sd)) * 1.7) > BAYER[y & 3][x & 3]) c = stormC; // thins out into the bands
      // a thin layer of clouds drifting faster than the surface, dithered at their edges
      const cx_ = x + spin * 0.8, cf = Math.sin(cx_ * 0.07 + Math.sin(y * 0.29 + x * 0.013) * 1.8) + Math.sin(y * 0.41 - cx_ * 0.023) * 0.6;
      if ((cf - 1.05) * 1.6 > BAYER[(y + 2) & 3][(x + 1) & 3]) c = cloudC;
      u32[y * CW + x] = c;
    }
    // ring: its dashes flow round, with a few bright rocks riding along
    if (rings) {
      const flow = Math.floor(T * 4), rock = P('#e8e8e8'), RC = L.ring.map(P);
      rings.forEach((pts, r) => {
        for (let i = 0; i < pts.length; i += 2) {
          const x = pts[i + 1];
          if (r && (x + flow) % 4 === 0) continue;
          u32[pts[i]] = r === 0 && (x + flow * 2) % 23 === 0 ? rock : RC[r];
        }
      });
    }
    bg.getContext('2d').putImageData(img, 0, 0);
  }
  const stars = [];
  function makeStars() { stars.length = 0; const r = rng(3); for (let i = 0; i < Math.round(90 * CW / W); i++) stars.push({ x: r() * CW, y: r() * (H - 40), z: 1 + Math.floor(r() * 3), ph: r() * 6 }); }

  // ---- ships: each section is its own little pixel picture, laid out back (left) to front (right) ----
  // Every height is even so all the sections share one middle line, and each is built on the same hull band (BAND rows through
  // its middle, in the ship's paint) so a ship reads as one hull from engine to bridge, its sections butted together at riveted seams.
  const SEC_SIZE = { hull: [14, 12], cargo: [14, 14], engine: [12, 12], reactor: [12, 14], turret: [12, 14], bridge: [14, 12], armor: [14, 14], tank: [12, 12], sensor: [12, 16], solar: [14, 16], habitat: [14, 14], hangar: [16, 14] };
  const BAND = 8;
  // paint = { c: [hull, shadow, highlight], gold, clean }
  function sectionPixels(type, seed, paint, fins, joint) {
    const gold = paint.gold;
    const r = rng(seed), [w, h0] = SEC_SIZE[type], FT = fins ? 4 : 0, h = h0 + FT * 2, g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill(null));
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; };
    const box = (x0, y0, bw, bh, c) => { for (let y = y0; y < y0 + bh; y++) for (let x = x0; x < x0 + bw; x++) set(x, y, c); };
    const hullC = paint.c;
    const rust = () => { if (paint.clean) return; for (let i = 0; i < 4; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) if (g[y + dy] && g[y + dy][x + dx] && g[y + dy][x + dx] !== 'k') set(x + dx, y + dy, (x + y) % 2 ? 'n' : 'N'); } };
    const cy = Math.floor(h / 2);
    // tail fins (on the back section of a 'fins' ship): the section's own picture is drawn FT rows lower
    if (fins) for (let j = 0; j < FT; j++) for (let x = 0; x <= j * 2 + 1 && x < w; x++) { set(x, j, j === 0 ? hullC[2] : hullC[1]); set(x, h - 1 - j, hullC[1]); }
    // the hull band through the middle (the bridge makes its own, tapering to the nose)
    const b0 = h0 / 2 - BAND / 2 + FT;
    if (type !== 'bridge') { box(0, b0, w, BAND, hullC[0]); box(0, b0, w, 1, hullC[2]); box(0, b0 + BAND - 1, w, 1, hullC[1]); }
    // the section's own picture, FT rows down when there are fins
    drawSec(type, w, h0, hullC, gold, r, (x, y, c) => set(x, y + FT, c), (x0, y0, bw, bh, c) => box(x0, y0 + FT, bw, bh, c));
    // the seam where it joins the section behind: a darker ring round the band with two rivets
    if (joint) { for (let y = b0 - 1; y <= b0 + BAND; y++) if (g[y] && g[y][0]) set(0, y, hullC[1]); set(0, b0 + 2, 'w'); set(0, b0 + BAND - 3, 'w'); }
    return finish();
    function finish() {
    rust();
    // outline
    const out = [];
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      const v = g[y] && g[y][x];
      if (v) { out.push({ x, y, c: v }); continue; }
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx])) out.push({ x, y, c: 'k', o: 1 });
    }
    return { w, h, pix: out, order: out.map((_, i) => i).filter(i => !out[i].o).sort(() => r() - .5) };
    }
  }
  // the picture of one section type, w x h, drawn with set(x, y, c) and box(x, y, w, h, c)
  function drawSec(type, w, h, hullC, gold, r, set, box) {
    const cy = Math.floor(h / 2);
    if (type === 'hull') { box(0, 2, w, h - 4, hullC[0]); box(0, 2, w, 1, hullC[2]); box(0, h - 3, w, 1, hullC[1]); for (let x = 3; x < w; x += 5) box(x, 3, 1, h - 6, hullC[1]); for (let x = 1; x < w - 1; x += 3) set(x, cy, r() < .6 ? 'c' : 'k'); }
    if (type === 'cargo') { box(0, cy - 1, w, 2, hullC[1]); const cols = ['r', 'b', 'y', 'l', 'o']; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const c = gold ? 'y' : cols[Math.floor(r() * cols.length)]; box(1 + i * 6, 1 + j * 6, 6, 6, c); box(1 + i * 6, 1 + j * 6, 6, 1, 'W'); box(1 + i * 6 + 5, 1 + j * 6, 1, 6, 'k'); box(1 + i * 6, 1 + j * 6 + 5, 6, 1, 'k'); } }
    if (type === 'engine') { box(4, 1, w - 4, h - 2, hullC[0]); box(4, 1, w - 4, 1, hullC[2]); for (const ny of [2, h - 6]) { box(0, ny, 5, 4, 'g'); box(0, ny + 1, 2, 2, 's'); } box(7, 4, 3, h - 8, hullC[1]); }
    if (type === 'reactor') { box(0, 3, w, h - 6, hullC[1]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - w / 2 + .5, (y - h / 2 + .5) * 1.1); if (d < 5.5) set(x, y, d < 2.5 ? 'L' : d < 3.6 ? 'l' : hullC[0]); } }
    if (type === 'turret') { box(0, 5, w, h - 6, hullC[0]); box(0, 5, w, 1, hullC[2]); box(3, 2, 6, 4, hullC[1]); box(8, 1, w - 8, 2, 'g'); box(w - 2, 0, 2, 1, 'k'); }
    if (type === 'bridge') { for (let y = 1; y < h - 1; y++) { const span = w - Math.round(Math.abs(y - cy + .5) * 1.4); box(0, y, span, 1, hullC[0]); } box(0, 1, w - 7, 1, hullC[2]); for (let x = 4; x < w - 4; x++) set(x, cy - 2, 'c'); set(w - 5, cy - 2, 'W'); }
    // heavy armour: thick plates with seams and rivets, corners cut
    if (type === 'armor') { box(0, 1, w, h - 2, hullC[0]); box(1, 0, w - 2, 1, hullC[2]); box(1, h - 1, w - 2, 1, hullC[1]); box(0, 1, w, 1, hullC[2]); for (const y of [4, 8, 12]) if (y < h - 1) box(0, y, w, 1, hullC[1]); for (let y = 2; y < h - 1; y += 4) for (const x of [1, w - 2]) set(x, y, 'w'); box(w - 2, 1, 2, h - 2, hullC[1]); }
    // fuel tanks: two round tanks with a hazard band
    if (type === 'tank') { for (const ty of [1, 6]) { box(1, ty, w - 2, 5, hullC[0]); box(2, ty, w - 4, 1, hullC[2]); box(1, ty + 4, w - 2, 1, hullC[1]); set(0, ty + 1, hullC[1]); set(0, ty + 2, hullC[1]); set(0, ty + 3, hullC[1]); set(w - 1, ty + 1, hullC[1]); set(w - 1, ty + 2, hullC[1]); set(w - 1, ty + 3, hullC[1]); for (let y = ty; y < ty + 5; y++) set(5, y, (y + 1) % 2 ? 'y' : 'k'); } box(3, 11, 6, 1, 'g'); }
    // sensor mast: a block with a tall antenna and a dish, light at the tip
    if (type === 'sensor') { box(0, 8, w, h - 8, hullC[0]); box(0, 8, w, 1, hullC[2]); for (let x = 2; x < w - 1; x += 3) set(x, 11, 'c'); box(5, 2, 2, 6, 'g'); box(2, 3, 8, 1, hullC[2]); set(1, 2, hullC[2]); set(10, 2, hullC[2]); set(6, 0, 'r'); set(6, 1, 'g'); set(9, 5, 'g'); set(10, 4, 'g'); set(11, 3, 'w'); }
    // solar wing: blue cells in a frame, sticking up and down
    if (type === 'solar') { box(2, 0, w - 4, h, hullC[1]); box(3, 1, w - 6, h - 2, 'B'); for (let y = 1; y < h - 1; y++) for (let x = 3; x < w - 3; x++) if ((x - 3) % 3 === 2 || (y - 1) % 3 === 2) set(x, y, 'b'); box(0, cy - 2, w, 4, hullC[0]); box(0, cy - 2, w, 1, hullC[2]); set(4, 2, 'c'); set(w - 5, h - 4, 'c'); }
    // habitat: a rounded module with rows of lit windows
    if (type === 'habitat') { for (let y = 0; y < h; y++) { const inset = y === 0 || y === h - 1 ? 2 : y === 1 || y === h - 2 ? 1 : 0; box(inset, y, w - inset * 2, 1, hullC[0]); } box(2, 0, w - 4, 1, hullC[2]); box(1, h - 2, w - 2, 1, hullC[1]); for (const y of [3, 7]) for (let x = 2; x < w - 2; x += 3) { set(x, y, r() < .75 ? 'y' : 'k'); set(x + 1, y, r() < .75 ? 'y' : 'k'); } }
    // hangar: a big dark bay with hazard stripes and a little shuttle parked inside
    if (type === 'hangar') { box(0, 0, w, h, hullC[0]); box(0, 0, w, 1, hullC[2]); box(0, h - 1, w, 1, hullC[1]); box(2, 3, w - 4, h - 5, 's'); for (let x = 2; x < w - 2; x++) { set(x, 2, (x % 4 < 2) ? 'y' : 'k'); set(x, h - 2, (x % 4 < 2) ? 'y' : 'k'); } box(5, 6, 5, 2, 'G'); set(10, 6, 'w'); set(4, 7, 'o'); }
  }
  // the shuttle is one ragged hull, like the first wrecks
  function shuttlePixels(seed, paint, shape) {
    const gold = paint.gold;
    const r = rng(seed * 977 + 13), GWd = shape === 'long' ? 40 : 30, GH = shape === 'wings' ? 26 : shape === 'twin' ? 24 : 20, grid = [];
    for (let y = 0; y < GH; y++) grid.push(new Array(GWd).fill(0));
    const fill = (x0, y0, w, h, v) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < GWd && y < GH) grid[y][x] = v; };
    const bw = 14 + Math.floor(r() * 6) + (shape === 'long' ? 9 : 0), bh = shape === 'twin' ? 5 : shape === 'long' ? 6 + Math.floor(r() * 2) : 7 + Math.floor(r() * 3), bx = 5, by = (shape === 'wings' ? 9 : 6) + Math.floor(r() * 2);
    fill(bx, by, bw, bh, 1);
    // shapes: swept wings above and below, a second hull under the first (joined by struts), or just longer
    if (shape === 'wings') for (let j = 0; j < 6; j++) { const x0 = bx + 3 + j, len = Math.max(2, 8 - j); fill(x0, by - 1 - j, len, 1, 2); fill(x0, by + bh + j, len, 1, 2); }
    if (shape === 'twin') { fill(bx + 2, by + bh + 5, bw - 4, 5, 1); fill(bx + 5, by + bh, 2, 5, 3); fill(bx + bw - 8, by + bh, 2, 5, 3); fill(bx + bw - 2, by + bh + 6, 3, 3, 1); }
    for (let i = 0; i < bh; i++) fill(bx + bw, by + i, Math.max(0, 5 - Math.abs(i - bh / 2) * 1.2 | 0), 1, 1);
    for (let i = 0; i < 1 + Math.floor(r() * 2); i++) { const w = 4 + Math.floor(r() * 5), h = 3 + Math.floor(r() * 3); fill(bx + Math.floor(r() * (bw - w)), r() < .5 ? by - h : by + bh, w, h, 2); }
    fill(bx - 4, by + 2, 4, bh - 4, 3);
    for (let i = 0; i < 3; i++) { const cx = bx + Math.floor(r() * bw), cy = r() < .5 ? by : by + bh - 1, rad = 1 + Math.floor(r() * 2); fill(cx - rad, cy - rad, rad * 2, rad * 2, 0); }
    const hull = paint.c, pix = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GWd; x++) {
      const v = grid[y][x];
      if (!v) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy] && grid[y + dy][x + dx])) pix.push({ x, y, c: 'k', o: 1 }); continue; }
      let c = v === 3 ? 'g' : v === 2 ? hull[1] : hull[0];
      if (y === by && v === 1) c = hull[2];
      if (!paint.clean && Math.sin(x * .7 + seed) + Math.sin(y * 1.3 + seed * 2) > 1.3) c = (x + y) % 2 ? 'n' : 'N';
      if (v === 1 && y === by + 2 && x % 4 === 0 && x > bx + 2 && x < bx + bw - 2) c = r() < .7 ? 'c' : 'k';
      if (v === 3 && y === by + 3) c = 'r';
      pix.push({ x, y, c });
    }
    return { w: GWd, h: GH, pix, order: pix.map((_, i) => i).filter(i => !pix[i].o).sort(() => r() - .5) };
  }
  function buildShipArt(ship) {
    if (!ship) return null;
    let secs;
    const m = E.MODEL[ship.model], paint = ship.gold ? { c: ['y', 'o', 'N'], gold: true, clean: true } : { c: ship.paint || (m && m.paint) || ['G', 'g', 'w'], clean: !!(m && m.d) };
    const shape = ship.shape || (m && m.shape) || '';
    if (ship.cls === 0) secs = [shuttlePixels(ship.seed, paint, shape)];
    else secs = ship.secs.map((sc, i) => sectionPixels(sc.t, ship.seed * 31 + i * 7, paint, i === 0 && shape.includes('fins'), i > 0));
    // the ship's shape: sections stepped up and down, arched, or sagging in the middle
    const n = secs.length, lift = i => shape.includes('stagger') ? (i % 2 ? 1 : -1) : shape.includes('arch') ? -Math.round(Math.sin(Math.PI * (i + .5) / n) * 2) : shape.includes('sag') ? Math.round(Math.sin(Math.PI * (i + .5) / n) * 2) : 0;
    const gap = 0, total = secs.reduce((a, s) => a + s.w, 0) + gap * (n - 1);
    let x = -Math.round(total / 2);
    secs.forEach((s, i) => { s.dx = x; s.dy = -Math.round(s.h / 2) + (n > 1 ? lift(i) : 0); x += s.w + gap; });
    if (n > 1) { // where one section's outline falls on its neighbour's hull, leave it out (kept in seam, drawn if that neighbour is cut off)
      const body = new Map(); secs.forEach((s, i) => s.pix.forEach(p => { if (!p.o) body.set((s.dx + p.x) + ',' + (s.dy + p.y), i); }));
      secs.forEach((s, i) => {
        const keep = [], seam = [];
        s.pix.forEach(p => { const j = p.o ? body.get((s.dx + p.x) + ',' + (s.dy + p.y)) : undefined; if (j !== undefined && j !== i) seam.push({ x: p.x, y: p.y, nb: j }); else keep.push(p); });
        const rr = rng(ship.seed * 131 + i * 17); s.pix = keep; s.seam = seam; s.order = keep.map((_, k) => k).filter(k => !keep[k].o).sort(() => rr() - .5);
      });
    }
    const hmax = Math.max(...secs.map(s => Math.max(-s.dy, s.h + s.dy) * 2));
    return { seed: ship.seed, secs, total, hmax, cls: ship.cls };
  }

  let shipFoot = null, staDrop = 0, staShrink = 1, solo = false; // solo: the Station, Outside picture (the station alone, with its empty slots blinking)
  function drawShip(S) {
    const ship = E.P(S).ship;
    shipFoot = null;
    if (!ship) return;
    if (!art || art.seed !== ship.seed || art.at !== S.at) { art = buildShipArt(ship); art.at = S.at; enter = 0; picked = -1; }
    const k = enter < 1 ? 1 - (1 - enter) ** 3 : 1;
    const cx = Math.max(WX - Math.round(28 * WIDE), CX0 - PAD + Math.ceil(art.total / 2) + 4), boss = ship.boss !== undefined;
    const ox = Math.round(cx - (1 - k) * 110 + Math.sin(t * .4) * 1.5), oy = Math.round(WY + 4 + Math.sin(t * .6) * 1.5);
    art.cx = cx;
    art.ox = ox; art.oy = oy;
    // grown ships stay inside the picture: pushed right off the left edge and down off the top
    const hw = art.total / 2 + 4, top = art.hmax / 2 + (boss ? 11 : 4), cy0 = WY + 4;
    const zs = Z.ship * (1 + 0.35 * WIDE), gx = cx - hw * zs < viewL() + 1 ? viewL() + 1 + hw * zs - cx : 0, gy = cy0 - top * zs < CY0 + 2 ? CY0 + 2 + top * zs - cy0 : 0;
    shipM = { ax: cx, ay: cy0, bx: cx + gx, by: cy0 + gy, z: zs };
    shipFoot = { y: shipM.by + (art.hmax / 2 + 8) * zs, l: shipM.bx - hw * zs, r: shipM.bx + hw * zs }; // the station keeps below this
    mapped(shipM, () => drawShipArt(S, ship, art, ox, oy, cx, k, boss));
  }
  function drawShipArt(S, ship, art, ox, oy, cx, k, boss) {
    const frenzy = E.buff(S, 'tap') > 1;
    // spine joining the sections
    if (art.secs.length > 1) { px(ctx, 'k', ox + art.secs[0].dx + 3, oy - 2, art.total - 6, 4); px(ctx, 'g', ox + art.secs[0].dx + 3, oy - 1, art.total - 6, 2); }
    art.secs.forEach((s, i) => {
      const sec = ship.secs[i]; if (sec.hp <= 0) return;
      const sh = (i === picked && shake > 0) ? Math.round((Math.random() - .5) * 2) : 0;
      const gone = new Set(s.order.slice(0, Math.floor((1 - sec.hp / sec.max) * .5 * s.order.length)));
      if (s.seam) s.seam.forEach(p => { const nb = ship.secs[p.nb]; if (!nb || nb.hp <= 0) px(ctx, 'k', ox + s.dx + p.x + sh, oy + s.dy + p.y); });
      s.pix.forEach((p, j) => { if (gone.has(j)) return; let c = p.c; if (p.o && boss && blink(t, 2)) c = 'R'; if (p.o && (frenzy && blink(t, 6) || (i === picked && blink(t, 3)))) c = i === picked ? 'y' : 'o'; if (c === 'L' && blink(t, 2)) c = 'l'; px(ctx, c, ox + s.dx + p.x + sh, oy + s.dy + p.y); });
      // health bar under each section
      const bw = s.w - 2, f = sec.hp / sec.max, by = oy + Math.round(art.hmax / 2) + 3;
      px(ctx, 'k', ox + s.dx, by, bw + 2, 3); px(ctx, 's', ox + s.dx + 1, by + 1, bw, 1); px(ctx, f > .3 ? 'L' : 'o', ox + s.dx + 1, by + 1, Math.ceil(bw * f), 1);
    });
    if (k >= 1) {
      // no name over the ship (it is in the Codex); a boss shows only its timer
      const ty = oy - Math.round(art.hmax / 2) - 4;
      if (boss) { // time left before it drifts away
        const f = Math.max(0, (ship.until - Date.now()) / (E.D.boss.time * 1000)), bw = 60;
        px(ctx, 'k', cx - bw / 2 - 1, ty - 5, bw + 2, 3); px(ctx, 's', cx - bw / 2, ty - 4, bw, 1); px(ctx, f > .3 ? 'y' : 'r', cx - bw / 2, ty - 4, Math.ceil(bw * f), 1);
      }
    }
  }
  // which section a tap lands on
  function sectionAt(x, y) {
    if (!art || enter < .6) return -1;
    if (y < art.oy - art.hmax / 2 - 8 || y > art.oy + art.hmax / 2 + 8) return -1;
    let best = -1, bd = 1e9;
    art.secs.forEach((s, i) => { const cx = art.ox + s.dx + s.w / 2, d = Math.abs(x - cx); if (d < bd && d < s.w / 2 + 5) { bd = d; best = i; } });
    return best;
  }
  const secCenter = i => art && art.secs[i] ? [art.ox + art.secs[i].dx + art.secs[i].w / 2, art.oy] : [WX, WY];

  // ---- the cutter drone: once the Auto-Cutter is researched it circles the ship and fires at whatever it cuts ----
  const cutter = { x: WX, y: WY - 20, beam: 0, tx: 0, ty: 0 };
  function drawCutter(S) {
    if (!E.autoCutRate(S) || !art || art.ox === undefined) return;
    mapped(shipM, () => drawCutterArt());
  }
  function drawCutterArt() {
    const rx = art.total / 2 + 9, ry = art.hmax / 2 + 9, a = t * 1.3;
    const x = art.ox + Math.cos(a) * rx, y = art.oy + Math.sin(a) * ry;
    { const e = 1 - Math.pow(.8, fk); cutter.x += (x - cutter.x) * e; cutter.y += (y - cutter.y) * e; }
    if (cutter.beam > 0) {
      cutter.beam -= fk / 60;
      const n = 14; for (let i = 0; i <= n; i++) { const q = i / n; px(ctx, i % 2 ? 'W' : 'r', cutter.x + 2 + (cutter.tx - cutter.x - 2) * q, cutter.y + 2 + (cutter.ty - cutter.y - 2) * q); }
      px(ctx, 'W', cutter.tx - 1, cutter.ty - 1, 3, 3);
    }
    { const st = lastS ? E.styleOf(lastS) : {}, p = (E.D.style.dpaints.find(q => q.id === st.drone) || {}).c, keep = p && [PAL.G, PAL.g, PAL.w]; if (p) [PAL.G, PAL.g, PAL.w] = p; drawSprite(ctx, 'cutbot', cutter.x - 2, cutter.y - 1, Math.cos(a) < 0); if (keep) [PAL.G, PAL.g, PAL.w] = keep; }
    px(ctx, blink(t, 4) ? 'r' : 'R', cutter.x + 2, cutter.y);
  }


  // ---- object sizes (the Sizes setting): the ships, station, pods and drones each have their own size, each grown
  // around its own spot, while the sky, planet and sun stay as they are. A map m = { ax, ay, bx, by } sends a point
  // (x, y) of normal-size art to (bx + (x - ax) * z, by + (y - ay) * z).
  const ID = { ax: 0, ay: 0, bx: 0, by: 0, z: 1 };
  let shipM = ID, staM = ID, podM = ID;
  const mapPt = (m, x, y) => [m.bx + (x - m.ax) * m.z, m.by + (y - m.ay) * m.z];
  const unmap = (m, x, y) => [m.ax + (x - m.bx) / m.z, m.ay + (y - m.by) / m.z];
  // a stand-in for the canvas that moves and grows every pixel rectangle; edges land on whole pixels so nothing blurs
  function mapCtx(real, m) {
    const X = x => Math.round(m.bx + (x - m.ax) * m.z), Y = y => Math.round(m.by + (y - m.ay) * m.z);
    const rect = (x, y, w, h) => { const x0 = X(x), y0 = Y(y); return [x0, y0, Math.max(1, X(x + w) - x0), Math.max(1, Y(y + h) - y0)]; };
    return {
      set fillStyle(v) { real.fillStyle = v; }, get fillStyle() { return real.fillStyle; },
      set globalAlpha(v) { real.globalAlpha = v; }, get globalAlpha() { return real.globalAlpha; },
      set imageSmoothingEnabled(v) { real.imageSmoothingEnabled = v; }, get imageSmoothingEnabled() { return real.imageSmoothingEnabled; },
      fillRect(x, y, w, h) { real.fillRect(...rect(x, y, w, h)); },
      drawImage(img, ...a) {
        if (a.length === 2) real.drawImage(img, ...rect(a[0], a[1], img.width, img.height));
        else if (a.length === 4) real.drawImage(img, ...rect(...a));
        else real.drawImage(img, a[0], a[1], a[2], a[3], ...rect(a[4], a[5], a[6], a[7]));
      },
    };
  }
  function mapped(m, fn) {
    if (m.z === 1 && m.ax === m.bx && m.ay === m.by) return fn();
    const keep = ctx; ctx = mapCtx(keep, m); try { fn(); } finally { ctx = keep; }
  }
  // the station's outline (from its module boxes), so it can be kept inside the picture when grown
  let staBox = null;
  function stationBox(S) {
    const b = { ...baseBox(S) }, L = E.lv(S, 'solar'), rows = rowsOf(S), w = solarReach(L, rows), xs = slotsOf(S, 'solar');
    if (L) for (const [x, y] of xs) { const n = 1 + L, cols = Math.ceil(n / rows), h = Math.min(rows, n) * 7 + 2, out = (cols - 1) * SOLAR_STEP; b.l = Math.min(b.l, x - 7 - (x < 0 ? out : 0)); b.r = Math.max(b.r, x + 7 + (x > 0 ? out : 0)); b.t = Math.min(b.t, y - h); b.b = Math.max(b.b, y + h); }
    if (S && (E.riftOpen(S) || (S.at === E.LAST && S.rift)) && w) { if (xs.some(([x]) => x < 0)) b.l -= w; if (xs.some(([x]) => x > 0)) b.r += w; } // the beam-end Rift parts move out with the wings
    return b;
  }
  // only the parts that can show count: the defense parts once raids begin, the Rift parts once they open
  // ---- where the decorations that stand up go. Never on the solar wings, never on or through anything else: first the free
  // stretches of the main beam's top, nearest the hub; the rest on little shelves (a pole up from the beam with a plank
  // on top) put where there is open sky. Every module, upgrade and Rift part counts with its outline (built or not, so
  // the spots don't jump about), the solar wings with everything from their mast outwards, and the planet's own
  // fittings with FIT_OCC. Spots are [x, y, shelf]: y is the surface the decoration stands on, shelf [its mast's x] or false.
  const FIT_OCC = {
    garden: [[-43, -13, -25, -4], [25, -13, 43, -4]], cargo: [[-37, -13, -12, -4]],
    crane: [[42, -40, 50, -3], [35, -39, 61, -32], [54, -33, 60, 17]],
    crystal: [[-38, -17, -26, -4], [20, -19, 36, -4]],
    storm: [[-38, -18, -34, -4], [18, -18, 32, -4]],
    rail: [[-38, -16, 38, -12], [-38, -13, -34, -4], [-14, -13, -10, -4], [10, -13, 14, -4], [34, -13, 38, -4]],
  };
  const DECO_H = 16, DECO_HW = 6, SHELF_HW = 7;
  const spotCache = {};
  function topSpots(S, n) {
    const lay = layoutOf(S), key = lay.id + ':' + (S.at === E.LAST) + ':' + n;
    if (spotCache[key]) return spotCache[key];
    const mb = (lay.beams || [[-TRUSS, TRUSS, 0]])[0], busy = [[-12, -36, 11, 11]]; // the hub, with the scanner on it
    for (const id in SLOT) { const a = MOD_ART[id]; if (!a || !a.box || id === 'solar' || (RPART.has(id) && S.at !== E.LAST)) continue; const [bx, by, bw, bh] = a.box;
      for (const [dx, dy] of slotsOf(S, id)) { busy.push([dx + bx, dy + by, dx + bx + bw - 1, dy + by + bh - 1]); if (id === 'gate') busy.push([dx - 2, dy, dx + 2, -3]); } }
    for (const [dx, dy] of slotsOf(S, 'solar')) busy.push(dx < 0 ? [-999, -999, dx + 6, dy + 40] : [dx - 7, -999, 999, dy + 40]); // a wing, all it grows outwards and the sky above it
    for (const [x, y0, y1] of lay.struts || []) busy.push([x - 2, Math.min(y0, y1), x + 2, Math.max(y0, y1)]);
    for (const [x0, x1, y] of (lay.beams || []).slice(1)) busy.push([x0, y - 3, x1, y + 3]);
    for (const k of [lay.front, lay.back]) for (const r of FIT_OCC[k] || []) busy.push(k === lay.back ? [...r, 1] : r); // a mast may pass in front of the fittings at the back
    const clear = (x0, y0, x1, y1, pole, mm) => busy.every(([a, b, c, d, bk, own]) => (pole && (bk || (own !== undefined && own === mm))) || x1 < a || x0 > c || y1 < b || y0 > d); // a mast may also pass through its own lower deck
    const out = [], take = (x, y, sh) => { out.push([x, y, sh]); const w = sh ? SHELF_HW + 1 : DECO_HW; busy.push([x - w, y - DECO_H - 1, x + w, sh ? y + 3 : y, 0, sh ? sh[0] : undefined]); if (sh) busy.push([sh[0] - 3, y, sh[0] + 3, -4, 0, sh[0]]); };
    const onBeam = x => x - SHELF_HW >= mb[0] + 1 && x + SHELF_HW <= mb[1] - 1;
    for (let d = 0; d <= 70 && out.length < n; d++) for (const x of d ? [-d, d] : [0]) // on the beam itself
      if (out.length < n && onBeam(x) && clear(x - DECO_HW, -4 - DECO_H, x + DECO_HW, -5)) take(x, -4, false);
    // on a shelf: the deck may sit a little to one side of its mast, so a mast can rise through a narrow gap and the deck
    // lean out over the parts below it. A deck holds two or three decorations side by side when there is sky for them.
    // (first decks for two or three on a stout mast, low ones first, then decks for one; then the same on a slim mast; only if there is still no room, higher ones, which may stand on a lower deck's mast)
    for (const [pair, hi, mh] of [[true, -48, 2], [false, -48, 2], [true, -48, 1], [false, -48, 1], [false, -70, 1]]) for (let y = -22; y >= hi && out.length < n; y--) for (let d = 0; d <= 70 && out.length < n; d++) for (const x of d ? [-d, d] : [0]) for (const off of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6, -7, 7]) {
      const m = x - off, room = xx => clear(xx - SHELF_HW, y - DECO_H, xx + SHELF_HW, y + 3);
      if (out.length >= n || (pair && n - out.length < 2) || !onBeam(m) || !room(x) || !clear(m - mh, y + 3, m + mh, -5, true, hi < -48 ? m : undefined)) continue;
      // a deck grows sideways (up to three on it) while there is sky; a deck for two or more is tried first
      const deck = [x], away = Math.sign(x) || 1;
      if (pair) for (const dir of [away, -away]) { let x2 = x; for (;;) { x2 += dir * DECO_PAIR; if (deck.length >= Math.min(3, n - out.length) || Math.abs(x2 - m) > DECO_PAIR * 2 || !room(x2)) break; deck.push(x2); } }
      if (pair && deck.length < 2) continue;
      for (const xx of deck) take(xx, y, [m]);
      break;
    }
    // each mast is made as stout as the room around it allows (7 wide, else 5, else 3)
    for (const m of new Set(out.filter(o => o[2]).map(o => o[2][0]))) {
      const mine = out.filter(o => o[2] && o[2][0] === m), y0 = Math.max(...mine.map(o => o[1])) + 3, top = Math.min(...mine.map(o => o[1])) + 3;
      const w = [3, 2].find(h => clear(m - h, top, m + h, -5, true, m) && clear(m - h, y0, m + h, -5, true, m)); mine.forEach(o => { o[2][1] = w ? w * 2 + 1 : 3; });
    }
    return (spotCache[key] = out);
  }
  const DECO_PAIR = 14; // how far apart two decorations on one deck stand
  // a shelf: a stout lattice mast bolted to the beam (as wide as there is room for: two rails with cross bracing between),
  // a collar under the deck, knee braces out towards both ends of the deck, a riveted deck with a low rail, and a lamp
  // blinking on its outer corner (all in the station's paint)
  function shelf(x0, x1, y, m, w = 3) {
    const L = x0 - SHELF_HW, R = x1 + SHELF_HW, x = (x0 + x1) / 2, top = y + 3, foot = HY - 4, side = Math.sign(x - m) || (x < HX ? -1 : 1), h = (w - 1) >> 1;
    // the mast
    px(ctx, 'k', m - h, top, w, foot - top);
    if (w >= 5) {
      for (let yy = top; yy < foot; yy++) { px(ctx, 'G', m - h + 1, yy); px(ctx, 'G', m + h - 1, yy); } // the rails
      const seg = w + 1; // cross bracing: an X in every section, a rung between sections
      for (let yy = top + 2; yy < foot - 1; yy++) { const k = (yy - top - 2) % seg; if (k === seg - 1) { px(ctx, 'w', m - h + 1, yy, w - 2, 1); continue; } const d = Math.round(k * (w - 5) / Math.max(1, seg - 2)); px(ctx, 'g', m - h + 2 + d, yy); px(ctx, 'g', m + h - 2 - d, yy); }
    } else for (let yy = top + 1; yy < foot - 1; yy++) px(ctx, (yy - top) % 3 ? 'g' : 'G', m, yy);
    // a heavy foot plate with bolts, and a collar under the deck
    px(ctx, 'k', m - h - 3, foot - 3, w + 6, 3); px(ctx, 'G', m - h - 2, foot - 3, w + 4, 1); px(ctx, 'g', m - h - 2, foot - 2, w + 4, 1); px(ctx, 'k', m - h - 1, foot - 2); px(ctx, 'k', m + h + 1, foot - 2);
    px(ctx, 'k', m - h - 2, top, w + 4, 3); px(ctx, 'G', m - h - 1, top + 1, w + 2, 1);
    // knee braces from the mast out under each side of the deck
    for (const sd of [-1, 1]) {
      const reach = Math.min(9, (sd < 0 ? m - h - L : R - m - h) - 2); if (reach < 3) continue;
      for (let i = 0; i < reach; i++) { const bx = m + sd * (h + 1 + i), by = top + 2 + reach - i; px(ctx, 'k', bx, by - 1, 1, 3); px(ctx, 'g', bx, by); }
    }
    // the deck: dark outline, a lit top edge, rivets underneath
    px(ctx, 'k', L - 1, y - 1, R - L + 3, 4); px(ctx, 'w', L, y - 1, R - L + 1, 1); px(ctx, 'G', L, y, R - L + 1, 1); px(ctx, 'g', L, y + 1, R - L + 1, 1);
    for (let xx = L + 1; xx < R; xx += 3) px(ctx, 'k', xx, y + 1);
    // a low rail with posts at the corners
    for (const cx of [L, R]) { px(ctx, 'k', cx - 1, y - 5, 3, 5); px(ctx, 'G', cx, y - 4, 1, 3); }
    px(ctx, 'k', L, y - 5, R - L + 1, 1); px(ctx, 'g', L + 1, y - 4, R - L - 1, 1);
    // the lamp on the outer corner
    const lx = side < 0 ? L : R; px(ctx, blink(t, 0.8, x * 0.1) ? 'y' : 'o', lx, y - 6);
  }


  const BEAM_END = new Set(['vault', 'anchor']); // these sit on the ends of the main beam, which reach further out as the solar wings grow
  const GPART = new Set(['hangar', 'turret', 'shield', 'shuttle']), RPART = new Set(['gate', 'core', 'vault', 'anchor']);
  let staBoxKey = '';
  function baseBox(S) {
    const g = !!(S && S.feat && S.feat.defense), rf = !!(S && (E.riftOpen(S) || (S.at === E.LAST && S.rift && Object.values(S.rift).some(v => v > 0)))), key = g + ':' + rf + ':' + layoutOf(S).id;
    if (staBox && key === staBoxKey) return staBox;
    staBoxKey = key;
    let l = -14, r = 14, tp = -18, b = 18;
    for (const id in SLOT) { const a = MOD_ART[id]; if (!a || !a.box || (GPART.has(id) && !g) || (RPART.has(id) && !rf)) continue; const [bx, by, bw, bh] = a.box; for (const [dx, dy] of slotsOf(S, id)) { l = Math.min(l, dx + bx); r = Math.max(r, dx + bx + bw); tp = Math.min(tp, dy + by); b = Math.max(b, dy + by + bh); } }
    for (const [x, y] of topSpots(S, E.D.style.topSlots)) { l = Math.min(l, x - DECO_HW); r = Math.max(r, x + DECO_HW); tp = Math.min(tp, y - DECO_H - 2); }
    for (const [el, et, er, eb] of layoutOf(S).ext || []) { l = Math.min(l, el); tp = Math.min(tp, et); r = Math.max(r, er); b = Math.max(b, eb); }
    l = Math.min(l, -41); r = Math.max(r, 41);
    return (staBox = { l, r, t: tp, b });
  }
  const viewL = () => CX0 - PAD + 1, viewR = () => CX0 - PAD + VW - 1, viewB = () => CY0 + VH - 1;

  // ---- the Attack Hangar under the hab ring: where a tap opens Station, Hangar, and where the picture zooms to ----
  let platM = null;
  function drawPlatform(S) {
    platM = null; if (!S.feat || !S.feat.defense || !E.gLv(S, 'hangar')) return;
    const [hx, hy] = mapPt(staM, HX, HY + 24); platM = { ax: 0, ay: 0, bx: Math.round(hx), by: Math.round(hy), z: staM.z };
  }
  // ---- the station ----
  function drawStation(S) {
    // grown station stays inside the picture and below the ship
    const bx_ = stationBox(S); let sx = HX + Math.round(26 * WIDE), sy = HY + 8 + Math.round(4 * WIDE) + Math.round((H - H0) * 0.6); // a taller picture: the station sits lower, with room above it for the drones
    const zt = Math.min(Z.station * (1 + 0.35 * WIDE), (viewR() - viewL() - 2) / (bx_.r - bx_.l)); // a bigger size grows it only as far as the screen is wide, so the solar wings never go off the edge
    if (sx + bx_.r * zt > viewR() - 1) sx = viewR() - 1 - bx_.r * zt; if (sx + bx_.l * zt < viewL() + 1) sx = viewL() + 1 - bx_.l * zt;
    if (sy + bx_.b * zt > viewB() - 2) sy = viewB() - 2 - bx_.b * zt;
    // never under the ship: if they would overlap, slide down (and if there is no room below, shrink a little); eased so it glides
    let drop = 0, shrink = 1;
    const f = shipFoot;
    if (f && Math.min(f.r, sx + bx_.r * zt) > Math.max(f.l, sx + bx_.l * zt)) {
      const need = f.y - (sy + bx_.t * zt);
      if (need > 0) {
        const room = Math.max(0, viewB() - 2 - (sy + bx_.b * zt));
        drop = Math.min(need, room);
        if (need > room) { const z2 = Math.max(0.6 * zt, (viewB() - 2 - f.y) / (bx_.b - bx_.t)); shrink = z2 / zt; drop = viewB() - 2 - bx_.b * z2 - sy; }
      }
    }
    const ease = 1 - Math.pow(0.88, fk); staDrop += (drop - staDrop) * ease; staShrink += (shrink - staShrink) * ease;
    const z3 = zt * staShrink; sy += staDrop; staM = { ax: HX, ay: HY, bx: Math.round(sx), by: Math.round(sy), z: z3 };
    mapped(staM, () => drawStationArt(S));
  }
  const solarTop = S => { const n = 1 + Math.max(1, E.lv(S, 'solar')); return Math.min(rowsOf(S), n) * 7 + 2; }; // how high the main solar mast reaches
  function drawStationArt(S) {
    // paint job: the station's metal (G, g, w) in other colours while it is drawn
    const st = E.styleOf(S), paint = (E.D.style.paints.find(p => p.id === st.paint) || {}).c, keep = paint && [PAL.G, PAL.g, PAL.w];
    if (paint) [PAL.G, PAL.g, PAL.w] = paint;
    const lay = layoutOf(S), mb = (lay.beams || [[-TRUSS, TRUSS, 0]])[0], { out } = E.decorSlots(S), TOP = topSpots(S, E.D.style.topSlots);
    try { stationBody(S); recruitShuttle(S); const decks = {}; for (const d of E.D.style.decor) { const k = out[d.id], sp = k !== undefined && (d.at || 'top') === 'top' && TOP[k]; if (sp && sp[2]) { const g = decks[sp[2][0] + ':' + sp[1]] || (decks[sp[2][0] + ':' + sp[1]] = [sp[0], sp[0], sp[1], sp[2][0], sp[2][1] || 3]); g[0] = Math.min(g[0], sp[0]); g[1] = Math.max(g[1], sp[0]); } } for (const [a, b, y, m, w] of Object.values(decks).sort((p, q) => p[2] - q[2])) shelf(HX + a, HX + b, HY + y, HX + m, w); } finally { if (keep) [PAL.G, PAL.g, PAL.w] = keep; }
    // decorations, in front
    // each one that is up takes the next free spot of its kind
    for (const d of E.D.style.decor) {
      const k = out[d.id]; if (k === undefined) continue;
      const at = d.at || 'top';
      if (at === 'line') drawDecor(ctx, d.id, HX, HY - 5, t, Math.min(-mb[0], mb[1]) - 2);
      else if (at === 'hang') { if (!k) drawDecor(ctx, d.id, HX, HY + 2, t); } // on the front of the hub
      else if (at === 'cap') drawDecor(ctx, d.id, HX, HY - 17, t);
      else if (TOP[k]) drawDecor(ctx, d.id, HX + TOP[k][0], HY + TOP[k][1], t); // on the beam or a shelf
    }
  }
  // the recruit shuttle: docked at the hub's docking port (windows lit while recruits are on board).
  // When sent it drops away towards the planet and fades; the last few seconds of the trip it climbs back in.
  function recruitShuttle(S) {
    if (!S.feat || !S.feat.crew) return;
    // docked nose-in at the hub's docking port on the right, lying along the truss
    const sh = S.shuttle, now = Date.now(), FLY = 4, f = -1, dx = HX + 15, dy = HY + 1;
    let x = dx, y = dy, a = 1, burn = 0;
    if (sh) {
      const go = (now - sh.sent) / 1000, left = (sh.back - now) / 1000;
      const q = go < FLY ? go / FLY : left < FLY ? left / FLY : -1; if (q < 0) return;
      x = dx - f * q * q * 46; y = dy + q * q * 34; a = 1 - q * 0.9; burn = go < FLY ? 1 : -1;
    }
    const P = (c, lx, ly, w = 1, h = 1) => px(ctx, c, f < 0 ? x + lx : x + 10 - lx - w, y + ly, w, h); // drawn facing left, or mirrored
    ctx.globalAlpha = a;
    P('k', -1, -1, 12, 6); P('w', 0, 0, 10, 4); P('G', 0, 3, 10, 1); // hull
    P('k', -2, 1, 2, 2); P('c', -1, 1); // the nose and cockpit
    const lit = !sh && S.recruits.length; for (let i = 0; i < 3; i++) P(lit && blink(t, 0.8, i * 0.3) ? 'y' : '#1a2440', 2 + i * 3, 1, 2, 1); // windows
    P('o', 4, -2, 3, 1); P(sh ? 'k' : blink(t, 1.5) ? 'y' : 'o', 5, -1); // the top fin and its lamp
    if (burn) { P(blink(t, 8) ? 'y' : 'o', 11, 1, 2, 2); P('r', 13, 2); }
    ctx.globalAlpha = 1;
  }
  // the Rift Gate stands on a lattice mast bolted to the top of the main truss, a power line glowing up it into the ring
  function riftMast(x, y0, y1) {
    const n = y1 - y0; if (n <= 0) return;
    px(ctx, 'k', x - 3, y0, 7, n); px(ctx, 'g', x - 2, y0, 1, n); px(ctx, 'g', x + 2, y0, 1, n);
    for (let i = 0; i < n; i++) { const k = i % 6; px(ctx, 'G', x - 2 + (k < 3 ? k : 5 - k), y0 + i); }
    for (let i = 0; i < n; i += 6) px(ctx, 'G', x - 2, y0 + i, 5, 1);
    const q = (t * 14) % n; px(ctx, 'p', x, y0 + n - 1 - q, 1, 2); px(ctx, 'P', x, y0, 1, n - 1 - q);
    px(ctx, 'k', x - 5, y1 - 2, 11, 3); px(ctx, 'G', x - 4, y1 - 2, 9, 2); px(ctx, 'w', x - 4, y1 - 2, 9, 1); // the clamp on the truss
    px(ctx, 'k', x - 4, y0, 9, 2); px(ctx, 'G', x - 3, y0, 7, 1); // the collar under the gate
  }
  // a truss from x0 to x1 at height y (like the first station's beam), and an upright one from y0 to y1
  function hBeam(x0, x1, y) {
    const w = x1 - x0; px(ctx, 'k', x0, y - 4, w, 8); px(ctx, 's', x0 + 1, y - 2, w - 2, 4); px(ctx, 'w', x0 + 1, y - 3, w - 2, 1); px(ctx, 'g', x0 + 1, y + 2, w - 2, 1);
    for (let x = x0 + 1; x < x1 - 1; x++) { const k = (x - HX + 64) % 6; if (k < 4) { px(ctx, 'g', x, y - 2 + k); px(ctx, 'g', x, y + 1 - k); } }
    const nodes = [x0 + 1, x1 - 4]; for (let x = x0 + 13; x < x1 - 10; x += 12) if (Math.abs(x - HX) > 12) nodes.push(x);
    for (const x of nodes) { px(ctx, 'k', x - 1, y - 5, 5, 10); px(ctx, 'G', x, y - 4, 3, 8); px(ctx, 'w', x, y - 4, 3, 1); }
  }
  function vBeam(x, y0, y1) {
    const a = Math.min(y0, y1), h = Math.abs(y1 - y0); px(ctx, 'k', x - 4, a, 8, h); px(ctx, 's', x - 2, a + 1, 4, h - 2); px(ctx, 'w', x - 3, a + 1, 1, h - 2); px(ctx, 'g', x + 2, a + 1, 1, h - 2);
    for (let y = a + 1; y < a + h - 1; y++) { const k = (y - HY + 64) % 6; if (k < 4) { px(ctx, 'g', x - 2 + k, y); px(ctx, 'g', x + 1 - k, y); } }
  }
  // each planet's own fittings on its station
  function fitting(kind) {
    const P = (c, x, y, w = 1, h = 1) => px(ctx, c, HX + x, HY + y, w, h);
    if (kind === 'wheel') { // a big shrine wheel round the hub on four spokes
      const RX = 34, RY = 22, N = 150;
      for (const a of [0.75, 2.39, 3.89, 5.53]) { for (let q = 0.3; q < 1; q += 0.03) P('k', Math.round(Math.cos(a) * RX * q) - 1, Math.round(Math.sin(a) * RY * q) - 1, 3, 3); for (let q = 0.3; q < 1; q += 0.03) P('g', Math.round(Math.cos(a) * RX * q), Math.round(Math.sin(a) * RY * q)); }
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; P('k', Math.round(Math.cos(a) * RX) - 1, Math.round(Math.sin(a) * RY) - 1, 3, 4); }
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, x = Math.round(Math.cos(a) * RX), y = Math.round(Math.sin(a) * RY); P(Math.sin(a) < 0 ? 'w' : 'G', x, y); P('g', x, y + 1); if (i % 10 === 0) P(blink(t, 0.7, i * 0.13) ? 'c' : 'b', x, y); }
    }
    if (kind === 'rail') { // a thin rail above the beam on four posts, red lamps on top
      const y = -13, half = 36;
      P('k', -half, y - 1, half * 2 + 1, 3); for (let x = -half; x <= half; x++) P(x % 4 ? 'G' : 'g', x, y);
      for (const dx of [-half, -12, 12, half]) { P('k', dx - 1, y, 3, 9); P('g', dx, y + 1, 1, 8); P(blink(t, 1.2, dx * 0.05) ? 'r' : 'R', dx, y - 2); }
    }
    if (kind === 'ribs') { // bone-white ribs arching up over the hub from the beam
      for (const r of [28, 36, 44]) for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60, x = Math.round(-Math.cos(a) * r), y = Math.round(-4 - Math.sin(a) * r * 0.7); P('k', x - 1, y - 1, 3, 3); }
      for (const r of [28, 36, 44]) for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60, x = Math.round(-Math.cos(a) * r), y = Math.round(-4 - Math.sin(a) * r * 0.7); P(i % 12 < 2 ? '#b8ab90' : '#e8dcc0', x, y); }
    }
    if (kind === 'ice') { // frost along the top of the beam, icicles hanging off its ends
      for (let x = -51; x < 51; x += 2) if (Math.abs(x) > 11) P(x % 6 ? 'W' : 'c', x, -4);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (42 + i * 2), n = 2 + ((i * 7) % 4); P('c', x, 4, 1, n); P('W', x, 4); if (blink(t, 0.3, i * 0.7 + s)) P('W', x, 3 + n); }
    }
    if (kind === 'garden') { // glass domes full of jungle plants on the beam; vines trailing off the low wings
      for (const cx of [-34, 34]) {
        P('k', cx - 8, -5, 17, 2); P('g', cx - 7, -5, 15, 1);
        for (let a = 0; a <= 24; a++) { const q = Math.PI * a / 24, dx = Math.round(Math.cos(q) * 7), dy = Math.round(-Math.sin(q) * 7); P(a % 4 ? 'c' : 'W', cx + dx, -5 + dy); }
        [[-4, 3, 'l'], [-2, 5, 'L'], [0, 4, 'l'], [2, 6, 'L'], [4, 3, 'l'], [-1, 2, 'R']].forEach(([dx, h, c]) => P(c, cx + dx, -5 - h, 1, h));
        P(blink(t, 0.6, cx) ? 'y' : 'o', cx + 3, -11);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (48 + i * 3), n = 3 + ((i * 5) % 5); for (let k = 0; k < n; k++) P(k % 2 ? 'L' : 'l', x + Math.round(Math.sin(t * 1.5 + i + k * 0.6) * 0.6), 26 + k); }
    }
    if (kind === 'heat') { // radiator fins hanging under both ends of the beam, glowing with the planet's heat
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = s * (49 + i * 3) - 1;
        P('k', x - 1, 4, 3, 18); P('g', x, 4, 1, 17);
        const glow = 0.5 + 0.5 * Math.sin(t * 2 + i * 0.8); for (let y = 6; y < 20; y += 2) P(glow > 0.6 && y > 12 ? 'y' : y > 10 ? 'o' : 'r', x, y);
      }
    }
    if (kind === 'crane') { // a big salvage crane on the right end: a lattice tower, a jib out over space and a hook swinging on its cable
      const x0 = 46; P('k', x0 - 3, -34, 7, 31); for (let y = -33; y < -4; y++) { P('G', x0 - 2, y); P('G', x0 + 2, y); P(((y + 40) % 6 < 3) ? 'g' : 'k', x0 - 1 + ((y + 40) % 6 < 3 ? 0 : 2), y); }
      P('k', x0 - 10, -37, 24, 4); for (let x = x0 - 9; x < x0 + 13; x++) P((x >> 1) % 2 ? 'y' : 'k', x, -36, 1, 2); // jib with hazard stripes
      P('#4a5262', x0 - 10, -38, 5, 6); // counterweight
      const sw = Math.round(Math.sin(t * 0.9) * 2), hx = x0 + 11 + sw; for (let y = -33; y < 12; y++) P('w', x0 + 11 + Math.round(sw * (y + 33) / 45), y);
      P('k', hx - 2, 12, 5, 4); P('y', hx - 1, 13, 3, 2); P(blink(t, 1.4) ? 'r' : 'R', x0, -38);
    }
    if (kind === 'cargo') { // shipping containers stacked on the beam, waiting for the trade lanes
      [[-36, -8, 'r'], [-28, -8, 'b'], [-20, -8, 'y'], [-32, -12, 'o'], [-24, -12, 'L']].forEach(([x, y, c]) => { P('k', x, y, 8, 4); P(c, x + 1, y + 1, 6, 2); P('W', x + 1, y + 1, 6, 1); });
      for (const x of [-52, 52]) P(blink(t, 1, x) ? 'L' : 'l', x, -5);
    }
    if (kind === 'crystal') { // crystals growing out of the beam, catching the light
      [[24, 9], [28, 13], [32, 7], [-30, 8], [-34, 11]].forEach(([x, h], i) => {
        for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round((h - k) / h * 3)); P('k', x - w, -4 - k, w * 2 + 1, 1); P(k > h - 3 ? 'W' : (k + i) % 3 ? 'c' : 'b', x - w + 1, -4 - k, Math.max(1, w * 2 - 1), 1); }
        if (blink(t, 0.4, i * 0.9)) P('W', x, -4 - h);
      });
    }
    if (kind === 'storm') { // lightning rods on the beam with sparks jumping between them
      for (const x of [20, 30, -36]) { P('k', x - 1, -16, 3, 12); P('w', x, -15, 1, 11); P('y', x, -17); }
      if (Math.floor(t * 6) % 5 === 0) { let y = -15; for (let x = 21; x < 30; x++) { y += Math.random() < 0.5 ? -1 : 1; y = Math.max(-17, Math.min(-12, y)); P('W', x, y); } }
    }
    if (kind === 'lamps') { // warm lamps hung all along the beam
      for (let x = -50; x <= 50; x += 6) { if (Math.abs(x) < 14) continue; P('k', x, 4, 1, 2); P('k', x - 1, 6, 3, 3); P(blink(t, 0.25, x * 0.1) ? 'y' : 'o', x, 7); }
    }
  }
  function stationBody(S) {
    const L = id => E.lv(S, id), unlocked = m => E.moduleUnlocked(S, m.id);
    const ghost = (id, x, y) => { const [bx, by, bw, bh] = MOD_ART[id].box; if (!blink(t, 1)) return; for (let i = 0; i < bw; i += 2) { px(ctx, 'G', x + bx + i, y + by); px(ctx, 'G', x + bx + i, y + by + bh - 1); } for (let j = 0; j < bh; j += 2) { px(ctx, 'G', x + bx, y + by + j); px(ctx, 'G', x + bx + bw - 1, y + by + j); } };
    const gOn = S.feat && S.feat.defense, GL = id => E.gLv(S, id);
    const lay = layoutOf(S), solarSide = new Set(slotsOf(S, 'solar').map(([dx]) => Math.sign(dx)));
    const each = (fn) => E.D.modules.forEach(m => slotsOf(S, m.id).forEach(([dx, dy]) => fn(m, HX + dx, HY + dy)));
    const rOn = E.riftOpen(S);
    const rEnd = solarReach(E.lv(S, 'solar'), rowsOf(S));
    const rmod = () => E.D.rift.mods.forEach(g => slotsOf(S, g.id).forEach(([dx, dy]) => { const x = HX + dx + (BEAM_END.has(g.id) && solarSide.has(Math.sign(dx)) ? Math.sign(dx) * rEnd : 0), y = HY + dy, l = S.at === E.LAST ? E.riftLv(S, g.id) : 0; if (l && g.id === 'gate') riftMast(x, y + 16, HY - 4); if (l) MOD_ART[g.id].draw(ctx, x, y, l, t, Math.sign(dx)); else if (solo && rOn) ghost(g.id, x, y); }));
    const gmod = () => E.D.defense.mods.forEach(g => g.id !== 'shuttle' && slotsOf(S, g.id).forEach(([dx, dy]) => { const x = HX + dx, y = HY + dy; if (GL(g.id)) MOD_ART[g.id].draw(ctx, x, y, GL(g.id), t, Math.sign(dx)); else if (solo && gOn) ghost(g.id, x, y); }));
    fitting(lay.back);
    if (L('hab')) MOD_ART.hab.back(ctx, HX, HY + 9, L('hab'), t);
    if (lay.beams) { (lay.struts || []).forEach(([x, y0, y1]) => vBeam(HX + x, HY + y0, HY + y1)); lay.beams.forEach(([x0, x1, y]) => hBeam(HX + x0, HX + x1, HY + y)); } else drawTruss(ctx, HX, HY, TRUSS);
    fitting(lay.front);
    const mod = (front, only) => each((m, x, y) => { if (m.id === 'hab' || FRONT.has(m.id) !== front || (m.id === 'fab') !== !!only) return; if (L(m.id)) MOD_ART[m.id].draw(ctx, x, y, L(m.id), t, Math.sign(x - HX), rowsOf(S)); else if (solo && unlocked(m)) ghost(m.id, x, y); });
    mod(false); mod(false, true); gmod(); rmod(); // the Fab Lab after the Drive, so the Drive's mast runs behind it
    drawHub(ctx, HX, HY, t, E.buff(S, 'mult') > 1, lay.hub);
    if (GL('shuttle')) MOD_ART.shuttle.draw(ctx, HX, HY, GL('shuttle'), t); else if (solo && gOn) ghost('shuttle', HX, HY); // the Shuttle Port is a band on the hub's face
    mod(true);
    if (L('hab')) MOD_ART.hab.draw(ctx, HX, HY + 9, L('hab'), t);
    else if (solo && unlocked(E.M.hab)) ghost('hab', HX, HY + 9);
  }

  // ---- drones flying salvage runs ----
  const PERIOD = { claw: 5, drone: 6, tug: 8, net: 9, crew: 7, barge: 14, tether: 0, swarm: 0, crawl: 0, rake: 0, hive: 16, forge: 20 };
  // a drone between the station (w = 0) and the ship (w = 1) is placed by a blend of the two maps
  const blendM = (x, y, w) => { const [a, b] = mapPt(staM, x, y), [c, d] = mapPt(shipM, x, y); return { ax: x, ay: y, bx: a + (c - a) * w, by: b + (d - b) * w, z: Z.drone }; };
  // drone paint (Station, Style): the drones' metal in other colours while they are drawn
  function drawDrones(S) {
    const st = E.styleOf(S), paint = (E.D.style.dpaints.find(p => p.id === st.drone) || {}).c, keep = paint && [PAL.G, PAL.g, PAL.w];
    if (paint) [PAL.G, PAL.g, PAL.w] = paint;
    try { droneBody(S, E.D.style.trails.find(x => x.id === st.trail) || E.D.style.trails[0]); } finally { if (keep) [PAL.G, PAL.g, PAL.w] = keep; }
  }
  function droneBody(S, trail) {
    const keep = ctx;
    const dot = (c, x, y, w) => mapped(blendM(x, y, w), () => px(ctx, c, x, y));
    const spr = (name, x, y, flip, w) => mapped(blendM(x, y, w), () => drawSprite(ctx, name, x, y, flip));
    const wx = art && art.ox !== undefined ? art.ox : WX, wy = art && art.oy !== undefined ? art.oy : WY, half = art ? art.total / 2 : 12;
    E.D.helpers.forEach((h, hi) => {
      const n = E.own(S, h.id); if (!n) return;
      if (h.id === 'tether') { for (let i = 0; i < 40; i++) { const q = ((i / 40) + t * .3) % 1; if (i % 3) continue; dot('c', HX - 22 + (wx + 6 - (HX - 22)) * q, HY - 19 + (wy + 4 - (HY - 19)) * q, q); } spr('tether', HX - 25, HY - 22, false, 0); return; }
      if (['swarm', 'crawl', 'rake'].includes(h.id)) { shipHelper(h, n, wx, wy, half); return; }
    });
    function shipHelper(h, n, wx, wy, half) {
      if (h.id === 'swarm') { const cnt = Math.min(40, n * 4); for (let i = 0; i < cnt; i++) { const a = t * (1 + i % 3 * .3) + i * 2.4, r = half * .7 + (i * 7) % 10; dot(i % 4 ? 'p' : 'L', wx + Math.cos(a) * r, wy + Math.sin(a * 1.3) * r * .4, 1); } return; }
      if (h.id === 'crawl') { const k = Math.min(3, n), span = half * 2 - 8; for (let i = 0; i < k; i++) { const q = (t * 3 + i * 9) % span; spr('crawl', wx - half + 4 + q, wy - 12 + (i % 2) * 18, Math.floor((t * 3 + i * 9) / span) % 2 === 1, 1); } return; }
      if (h.id === 'rake') { const a = t * .9, rx = half + 8; const x = wx + Math.cos(a) * rx, y = wy + Math.sin(a) * 9; spr('rake', x - 4, y - 2, Math.cos(a) > 0, 1); for (let i = 1; i < 6; i++) dot('P', wx + Math.cos(a - i * .12) * rx, wy + Math.sin(a - i * .12) * 9, 1); return; }
    }
    E.D.helpers.forEach((h, hi) => {
      const n = E.own(S, h.id); if (!n || ['tether', 'swarm', 'crawl', 'rake'].includes(h.id)) return;
      const k = Math.min(3, n), per = PERIOD[h.id], [sw, sh] = sprSize(h.id);
      const ax = HX - 13, ay = HY + 2 + (hi % 3 - 1) * 2, by = wy + 6 + (hi % 3 - 1) * 3;
      // where drone i is at time tt (centre, facing, station-to-ship blend): a pure function of time, so its past path is known
      const at = (i, tt) => {
        const p = (((tt / per + i / k + hi * .137) % 1) + 1) % 1, back = p >= .5, q = back ? (p - .5) * 2 : p * 2, e = q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
        const bx = wx + ((hi * 7 + i * 13) % 20 - 10) * half / 12;
        const x0 = back ? bx : ax, y0 = back ? by : ay, x1 = back ? ax : bx, y1 = back ? ay : by;
        const arc = (hi % 2 ? -1 : 1) * (8 + hi * 2) * Math.sin(Math.PI * q);
        return { x: x0 + (x1 - x0) * e, y: y0 + (y1 - y0) * e + arc, flip: x1 > x0, w: back ? 1 - e : e };
      };
      for (let i = 0; i < k; i++) {
        const now = at(i, t), x = now.x - sw / 2, y = now.y - sh / 2;
        // exhaust trail: drawn along where the drone has just been, so it bends and swings round behind it like smoke
        const n = trail.puff ? 5 : 7, step = trail.puff ? 0.08 : 0.045;
        let lx = null, ly = null;
        for (let j = n; j >= 1; j--) {
          const was = at(i, t - j * step), age = j / n;
          let tx = was.x + (was.flip ? -sw / 2 : sw / 2) * 0.6, ty = was.y + 1;
          if (Math.hypot(tx - now.x, ty - now.y) < sw / 2 - 1) continue; // still under the drone
          if (trail.twinkle && !blink(t, 5, j * 0.3 + i * 0.5)) continue;
          if (age > 0.6 && (j + Math.floor(t * 20)) % 3 === 0) continue; // the old end thins out
          const ci = trail.rainbow ? (j + i + Math.floor(t * 8)) % trail.c.length : Math.min(trail.c.length - 1, Math.floor(age * trail.c.length));
          const c = trail.c[ci];
          if (trail.zig) ty += (j + Math.floor(t * 12)) % 2 ? 1 : -1;
          if (trail.puff) { ty -= age * 3; const sz = 1 + Math.round(age * 2); mapped(blendM(tx, ty, was.w), () => px(ctx, c, Math.round(tx - sz / 2), Math.round(ty - sz / 2), sz, sz)); continue; }
          tx = Math.round(tx); ty = Math.round(ty);
          // join the dots so a fast leg still reads as one line
          if (lx !== null && Math.abs(tx - lx) > 1) { const mx = Math.round((tx + lx) / 2), my = Math.round((ty + ly) / 2); dot(c, mx, my, was.w); }
          dot(c, tx, ty, was.w); lx = tx; ly = ty;
        }
        spr(h.id, x, y, !now.flip, now.w);
      }
    });
  }

  // ---- pods drifting by ----
  let podArt = null;
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + 0.5) / 16));
  function drawPod() {
    if (!pod) return;
    pod.x += pod.vx * fk / 60;
    if (pod.x > W + PAD + 10) { pod = null; return; }
    const y = pod.y + Math.sin(t * 2) * 2;
    const pcx = pod.x + 7, pcy = pod.y + 5; podM = { ax: pcx, ay: pcy, bx: pcx, by: Math.max(pcy, CY0 + 4 + 8 * Z.pod), z: Z.pod };
    mapped(podM, () => drawPodArt(y));
    pod.cy = y;
  }
  function drawPodArt(y) {
    if (!podArt) podArt = makePodArt();
    // a soft dithered glow that breathes: an oval of yellow/orange dots, thinner towards the edge (4x4 ordered dither)
    const pulse = 0.55 + 0.45 * Math.sin(t * 6), X0 = Math.round(pod.x), Y0 = Math.round(y);
    for (let dy = -7; dy <= 16; dy++) for (let dx = -8; dx <= 21; dx++) {
      const nx = (dx - 7.5) / 14, ny = (dy - 4.5) / 11, d = Math.hypot(nx, ny); if (d >= 1) continue;
      const k = pulse * (1 - d) * 1.6; if (k <= BAYER[dy & 3][dx & 3]) continue;
      px(ctx, k > 0.9 ? 'W' : k > 0.55 ? 'y' : 'o', X0 + dx, Y0 + dy);
    }
    // thruster flame flickering out of the back
    const fl = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < fl; i++) { px(ctx, i === 0 ? 'W' : i === 1 ? 'y' : 'o', X0 - 1 - i, Y0 + 4); if (i < fl - 1) px(ctx, i === 0 ? 'y' : 'o', X0 - 1 - i, Y0 + 5); }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(podArt, X0, Y0 - 3, 16, 13);
    // the beacon on the antenna
    px(ctx, blink(t, 4) ? 'W' : 'r', X0 + 6, Y0 - 3);
  }
  // the salvage pod at full detail (16 x 13, the hull is 14 x 10 under a 3-pixel antenna): a shaded capsule lit from the
  // top left like the station, a porthole, a hazard stripe, panel seams, rivets, rust and a thruster bell at the back
  function makePodArt() {
    const c = document.createElement('canvas'); c.width = 16; c.height = 13; const g = c.getContext('2d');
    const W2 = 16, H2 = 13, grid = Array.from({ length: H2 }, () => new Array(W2).fill(null)), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W2 && y < H2) grid[y][x] = v; };
    const ecx = 8, ecy = 7.5, erx = 6.4, ery = 4.4;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const nx = (x + .5 - ecx) / erx, ny = (y + .5 - ecy) / ery; if (nx * nx + ny * ny > 1) continue;
      const lit = -nx * .55 - ny * .85; // light from the top left
      set(x, y, lit > .55 ? 'w' : lit > -.2 ? 'G' : lit > -.65 ? 'g' : 's');
    }
    // thruster bell at the back
    for (let y = 5; y <= 9; y++) set(1, y, y === 5 || y === 9 ? null : 'g'); set(0, 6, 'g'); set(0, 7, 's'); set(0, 8, 'g'); set(1, 7, 's');
    // panel seam and a hazard stripe
    for (let y = 4; y <= 11; y++) if (grid[y][5]) set(5, y, 'g');
    for (let y = 4; y <= 11; y++) if (grid[y][7]) set(7, y, (y % 2) ? 'y' : 'k');
    // porthole with glass and a glint
    for (const [x, y, v] of [[10, 5, 'b'], [11, 5, 'b'], [9, 6, 'b'], [12, 6, 'B'], [9, 7, 'B'], [12, 7, 'B'], [10, 8, 'B'], [11, 8, 'B'], [10, 6, 'W'], [11, 6, 'c'], [10, 7, 'c'], [11, 7, 'b']]) set(x, y, v);
    // rivets, rust and a dent
    for (const [x, y, v] of [[4, 5, 'w'], [4, 9, 'g'], [13, 9, 'n'], [12, 10, 'N'], [3, 10, 'n'], [6, 10, 'N'], [9, 10, 's']]) if (grid[y][x]) set(x, y, v);
    // antenna
    set(6, 1, 'G'); set(6, 2, 'g'); set(6, 0, 'r');
    // dark outline around everything
    const out = grid.map(r => r.slice());
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (!grid[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy] && grid[y + dy][x + dx])) out[y][x] = 'k';
    out.forEach((r, y) => r.forEach((v, x) => { if (v) { g.fillStyle = PAL[v]; g.fillRect(x, y, 1, 1); } }));
    return c;
  }

  function drawFx() {
    // bits fly in normal-size space and are drawn through the map they were made with (mostly the ship's)
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * fk; p.y += p.vy * fk; p.vy += (p.g || 0) * fk; if ((p.life -= fk) <= 0) { parts.splice(i, 1); continue; } const m = p.m || shipM, [x, y] = mapPt(m, p.x, p.y), z = Math.max(1, Math.round(m.z)); px(ctx, p.c, x, y, z, z); }
    // floating numbers stay normal size (they are easy to read) and are kept inside the picture
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.y -= .35 * fk; if ((f.life -= fk) <= 0) { floats.splice(i, 1); continue; } const [fx, fy] = f.m === false ? [f.x, f.y] : mapPt(f.m || shipM, f.x, f.y), L0 = Math.max(viewL(), 1 - PAD), R0 = viewR(); drawText(ctx, f.text, Math.round(Math.max(L0, Math.min(R0 - textWidth(f.text), fx - textWidth(f.text) / 2))), Math.round(Math.max(CY0 + 1, fy)), f.col); }
  }

  function frame(S, dt) {
    fk = Math.min(4, dt * 60); t += dt; if (shake > 0) shake -= dt; if (enter < 1) enter = Math.min(1, enter + dt * 1.1);
    const want = S.at + ':' + S.galaxy; if (want !== look) { if (look) art = null; look = want; makeBg(S.at, S.galaxy); } // a new planet or galaxy brings a new ship; a resize only redraws the sky
    ctx.fillStyle = '#070816'; ctx.fillRect(0, 0, CW, H); drawDust();
    const st = Math.floor(t * 8); if (st !== bgStep || !sunShown) { bgStep = st; sunShown = true; paintBg(st / 8); } ctx.drawImage(bg, 0, 0);
    stars.forEach(s => { s.x -= .02 * s.z * fk; if (s.x < 0) s.x += CW; px(ctx, Math.sin(t * 2 + s.ph) > .7 ? 'W' : s.z === 3 ? 'w' : s.z === 2 ? 'G' : 'g', s.x, s.y); });
    ctx.save(); ctx.translate(PAD, 0);
    drawShip(S); drawStation(S); drawPlatform(S); drawDrones(S); drawCutter(S); drawPod(); drawThings(fk); drawZaps(fk); drawFx();
    ctx.restore();
    if (S.buffs.some(b => b.ev === 'flare')) { ctx.globalAlpha = 0.1 + 0.06 * Math.sin(t * 3); ctx.fillStyle = '#ff9a40'; ctx.fillRect(0, 0, CW, H); ctx.globalAlpha = 1; } // solar flare: the sky glows orange
  }
  // Station, Outside: the station alone, big and in the middle, floating above the planet; nothing else flies about.
  // Only here do the empty module slots blink, to show where the next part can go.
  // the moving sky of this planet: space dust, the sun, the turning planet and its ring, drifting stars
  // planet = false: deep space only (the expedition chart), dust and stars without the sun and planet
  let sunShown = true; // the Shipyard docks look down at the planet, with the sun out of sight
  function sky(S, planet = true, sun = true) {
    const want = S.at + ':' + S.galaxy; if (want !== look) { if (look) art = null; look = want; makeBg(S.at, S.galaxy); } // the sky and planet for this picture size (a resize clears it)
    ctx.fillStyle = '#070816'; ctx.fillRect(0, 0, CW, H); drawDust();
    const st = Math.floor(t * 8); if (planet) { if (st !== bgStep || sun !== sunShown) { bgStep = st; sunShown = sun; paintBg(st / 8); } ctx.drawImage(bg, 0, 0); }
    stars.forEach(s => { s.x -= .02 * s.z * fk; if (s.x < 0) s.x += CW; px(ctx, Math.sin(t * 2 + s.ph) > .7 ? 'W' : s.z === 3 ? 'w' : s.z === 2 ? 'G' : 'g', s.x, s.y); });
  }
  function soloFrame(S) {
    sky(S);
    ctx.save(); ctx.translate(PAD, 0);
    const b = stationBox(S), z = Math.max(1, Math.min(2.5, (CW - 10) / (b.r - b.l), H * 0.55 / (b.b - b.t))), bob = Math.round(Math.sin(t * 0.8) * 1.5);
    staM = { ax: HX, ay: HY, bx: Math.round(W / 2 - (b.l + b.r) / 2 * z), by: Math.round(H * 0.42 - (b.t + b.b) / 2 * z) + bob, z };
    solo = true; try { mapped(staM, () => drawStationArt(S)); } finally { solo = false; }
    ctx.restore();
  }
  // Station, Style: the station low in the middle of the picture, with no ships or pods, and the drones flying
  // loops above it in their paint and trails, so you can see how it all looks
  const SHOW_KINDS = ['claw', 'drone', 'tug', 'net', 'crew', 'barge', 'hive'];
  function showFrame(S) {
    const want = S.at + ':' + S.galaxy; if (want !== look) { if (look) art = null; look = want; makeBg(S.at, S.galaxy); }
    ctx.fillStyle = '#070816'; ctx.fillRect(0, 0, CW, H); drawDust();
    const st = Math.floor(t * 8); if (st !== bgStep || !sunShown) { bgStep = st; sunShown = true; paintBg(st / 8); } ctx.drawImage(bg, 0, 0);
    stars.forEach(s => { s.x -= .02 * s.z * fk; if (s.x < 0) s.x += CW; px(ctx, Math.sin(t * 2 + s.ph) > .7 ? 'W' : s.z === 3 ? 'w' : s.z === 2 ? 'G' : 'g', s.x, s.y); });
    ctx.save(); ctx.translate(PAD, 0);
    const b = stationBox(S), z = Math.max(0.6, Math.min(2.2, (CW - 10) / (b.r - b.l), H * 0.42 / (b.b - b.t))), bob = Math.round(Math.sin(t * 0.8) * 1.5);
    staM = { ax: HX, ay: HY, bx: Math.round(W / 2 - (b.l + b.r) / 2 * z), by: Math.round(H * 0.52 - (b.t + b.b) / 2 * z) + bob, z };
    mapped(staM, () => drawStationArt(S));
    const zd = Z.drone, dm = { ax: 0, ay: 0, bx: 0, by: 0, z: zd }; // the drones at the size they fly at while scrapping ships
    mapped(dm, () => showDrones(S, zd, (staM.by + b.t * staM.z) / zd));
    ctx.restore();
  }
  function showDrones(S, zd, staTop) {
    const st = E.styleOf(S), paint = (E.D.style.dpaints.find(p => p.id === st.drone) || {}).c, keep = paint && [PAL.G, PAL.g, PAL.w];
    const trail = E.D.style.trails.find(x => x.id === st.trail) || E.D.style.trails[0];
    let kinds = SHOW_KINDS.filter(id => E.own(S, id)); if (kinds.length < 3) kinds = ['claw', 'drone', 'tug'];
    kinds = kinds.concat(kinds).slice(0, 8);
    // the sky above the station (this layer's pixels are zd screen pixels each)
    const top = 8 / zd, bot = staTop - 6, cy = (top + bot) / 2, ry = Math.max(3, (bot - top) / 2 - 3), cxm = (W / 2) / zd, rx = (W / 2 - 16) / zd;
    if (paint) [PAL.G, PAL.g, PAL.w] = paint;
    try {
      kinds.forEach((id, i) => {
        const [sw, sh] = sprSize(id), sp = 0.35 + (i % 4) * 0.06, ph = i * 1.9;
        const at = tt => { const x = cxm + Math.sin(tt * sp + ph) * rx, y = cy + Math.sin(tt * sp * 2 + ph * 1.3) * ry; return { x, y, flip: Math.cos(tt * sp + ph) > 0 }; };
        const now = at(t), n = trail.puff ? 5 : 8, step = trail.puff ? 0.12 : 0.07;
        let lx = null, ly = null;
        for (let j = n; j >= 1; j--) { // the exhaust trail along where it has just been
          const was = at(t - j * step), age = j / n;
          let tx = was.x + (was.flip ? -sw / 2 : sw / 2) * 0.6, ty = was.y + 1;
          if (Math.hypot(tx - now.x, ty - now.y) < sw / 2 - 1) continue;
          if (trail.twinkle && !blink(t, 5, j * 0.3 + i * 0.5)) continue;
          if (age > 0.6 && (j + Math.floor(t * 20)) % 3 === 0) continue;
          const c = trail.c[trail.rainbow ? (j + i + Math.floor(t * 8)) % trail.c.length : Math.min(trail.c.length - 1, Math.floor(age * trail.c.length))];
          if (trail.zig) ty += (j + Math.floor(t * 12)) % 2 ? 1 : -1;
          if (trail.puff) { ty -= age * 3; const sz = 1 + Math.round(age * 2); px(ctx, c, Math.round(tx - sz / 2), Math.round(ty - sz / 2), sz, sz); continue; }
          tx = Math.round(tx); ty = Math.round(ty);
          if (lx !== null && Math.abs(tx - lx) > 1) px(ctx, c, Math.round((tx + lx) / 2), Math.round((ty + ly) / 2));
          px(ctx, c, tx, ty); lx = tx; ly = ty;
        }
        drawSprite(ctx, id, Math.round(now.x - sw / 2), Math.round(now.y - sh / 2), !now.flip);
      });
    } finally { if (keep) [PAL.G, PAL.g, PAL.w] = keep; }
  }
  // inside view and the zoom + fade between the two
  let mode = 'out', mt = 0, sel = null, buf, bctx, lastS, inKind = 'station'; // inKind: inside the station, or down at a colony
  const ZOOM_IN = 0.55, BLACK = 0.25, FADE = 0.45;
  // inside view (whole world height) or outside view (the zoomed window)? Switches during the black part of the fade.
  const showIn = () => mode === 'in' || (mode === 'zoomIn' && mt >= ZOOM_IN) || (mode === 'zoomOut' && mt < FADE + BLACK);
  function applyView(inside) {
    viewIn = inside;
    if (inside) { cv.width = CW; cv.height = H; cv.style.width = CW * kIn / dprNow + 'px'; cv.style.height = H * kIn / dprNow + 'px'; }
    else { cv.width = VW; cv.height = VH; cv.style.width = VW * kOut / dprNow + 'px'; cv.style.height = VH * kOut / dprNow + 'px'; }
    vctx = cv.getContext('2d'); vctx.imageSmoothingEnabled = false;
  }
  function render(S, dt) {
    draw(S, dt);
    const inside = showIn(); if (inside !== viewIn) applyView(inside);
    if (inside) vctx.drawImage(wcv, 0, 0); else vctx.drawImage(wcv, CX0, CY0, VW, VH, 0, 0, VW, VH);
  }
  function draw(S, dt) {
    lastS = S;
    if (mode === 'out') return frame(S, dt);
    mt += dt;
    if (mode === 'in') { t += dt; inner(S); return; }
    if (!buf) { buf = document.createElement('canvas'); buf.width = CW; buf.height = H; bctx = buf.getContext('2d'); }
    const goingIn = mode === 'zoomIn', total = ZOOM_IN + BLACK + FADE;
    // the outside part: zoom towards the hub (or back out of it)
    if (goingIn) {
      if (mt < ZOOM_IN) zoomOut(S, dt, mt / ZOOM_IN);
      else if (mt < ZOOM_IN + BLACK) black(1);
      else { t += dt; inner(S); black(1 - (mt - ZOOM_IN - BLACK) / FADE); }
      if (mt >= total) mode = 'in';
    } else {
      if (mt < FADE) { t += dt; inner(S); black(mt / FADE); }
      else if (mt < FADE + BLACK) black(1);
      else { const q = (mt - FADE - BLACK) / ZOOM_IN; zoomOut(S, dt, 1 - q, true); }
      if (mt >= total) { mode = 'out'; }
    }
  }
  function inner(S) {
    if (inKind === 'exterior') { fk = 1; soloFrame(S); return; }
    if (inKind === 'showcase') { fk = 1; showFrame(S); return; }
    if (inKind === 'colony') { ctx.save(); ctx.translate(PAD, 0); Colony.draw(ctx, S, t, sel, PAD, CW); ctx.restore(); return; }
    if (inKind === 'galaxy') { ctx.save(); ctx.translate(PAD, 0); Galaxy.draw(ctx, S, t, PAD, CW); ctx.restore(); return; }
    if (inKind === 'exps') { fk = 1; sky(S, false); ctx.save(); ctx.translate(PAD, 0); ExpMap.draw(ctx, S, t, PAD, CW); ctx.restore(); return; }
    if (inKind === 'refit') { ctx.save(); ctx.translate(PAD, 0); RefitView.draw(ctx, S, t, PAD, CW, cb.refitSel ? cb.refitSel() : null); ctx.restore(); return; }
    if (inKind === 'routes') { ctx.save(); ctx.translate(PAD, 0); RouteMap.draw(ctx, S, t, PAD, CW, typeof routeSel === 'undefined' ? null : routeSel); ctx.restore(); return; }
    if (inKind === 'cantina') { ctx.save(); ctx.translate(PAD, 0); Cantina.draw(ctx, S, t, PAD, CW, typeof facSel === 'undefined' ? null : facSel); ctx.restore(); return; }
    if (inKind === 'exchange') { ctx.save(); ctx.translate(PAD, 0); Exchange.draw(ctx, S, t, PAD, CW, typeof mkSel === 'undefined' ? null : mkSel); ctx.restore(); return; }
    if (inKind === 'board') { ctx.save(); ctx.translate(PAD, 0); Board.draw(ctx, S, t, PAD, CW, typeof conSel === 'undefined' ? null : conSel, boardMode()); ctx.restore(); return; }
    if (inKind === 'weekly') { fk = 1; sky(S, false); ctx.save(); ctx.translate(PAD, 0); wkPaint(ctx, PAD, CW); ctx.restore(); return; }
    if (inKind === 'ops') { if (OpsRoom.inSpace(S)) { fk = 1; sky(S, false); } ctx.save(); ctx.translate(PAD, 0); OpsRoom.draw(ctx, S, t, PAD, CW); ctx.restore(); return; }
    if (inKind === 'docks') { fk = 1; sky(S, true, false); ctx.save(); ctx.translate(PAD, 0); DockView.draw(ctx, S, t, PAD, CW); ctx.restore(); return; }
    if (inKind === 'bays') { ctx.save(); ctx.translate(PAD, 0); BaysView.draw(ctx, S, t, PAD, CW, cb.baySel ? cb.baySel() : null); ctx.restore(); return; }
    if (inKind === 'shop') { ctx.save(); ctx.translate(PAD, 0); ShopView.draw(ctx, S, t, PAD, CW, cb.shopSel ? cb.shopSel() : null); ctx.restore(); return; }
    if (inKind === 'lab') { ctx.save(); ctx.translate(PAD, 0); LabTree.draw(ctx, S, t, PAD, CW, cb.labSel ? cb.labSel() : null); ctx.restore(); return; }
    if (inKind === 'defense') { ctx.save(); ctx.translate(PAD, 0); Dogfight.drawHangar(ctx, S, t, sel, PAD, CW); ctx.restore(); return; }
    if (inKind === 'fight') { Dogfight.setHeight(H); ctx.save(); ctx.translate(PAD, 0); Dogfight.draw(ctx, S, t, PAD, CW); ctx.restore(); return; }
    if (PAD) { ctx.fillStyle = '#070816'; ctx.fillRect(0, 0, CW, H); stars.forEach(s => px(ctx, s.z === 3 ? 'w' : 'g', s.x, s.y)); }
    if (inKind === 'rec') { ctx.save(); ctx.translate(PAD, 0); Interior.drawRec(ctx, S, t, PAD, CW, H); ctx.restore(); return; }
    ctx.save(); ctx.translate(PAD, 0); Interior.draw(ctx, S, t, sel); ctx.restore();
  }
  function black(a) { ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CW, H); ctx.globalAlpha = 1; }
  // draw the outside into a buffer, then scale it up around the hub; q = 0 normal, 1 fully zoomed
  function zoomOut(S, dt, q, fadeIn) {
    const keep = ctx; ctx = bctx; frame(S, dt); ctx = keep;
    const e = q * q * (3 - 2 * q), z = 1 + e * 7;
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CW, H);
    const pm = (inKind === 'defense' || inKind === 'fight') && platM, cx = (inKind === 'colony' ? 80 : pm ? platM.bx : staM.bx) + PAD, cy = inKind === 'colony' ? H - 6 : pm ? platM.by : staM.by; // the station hub, the platform, or down to the planet
    ctx.drawImage(buf, cx - cx / z, cy - cy / z, CW / z, H / z, 0, 0, CW, H);
    black(fadeIn ? e * 1.2 : Math.max(0, (q - .55) / .45));
  }


  // ---- things you can tap that float through the picture: salvage crates, meteors (space event), debris (hazard) ----
  // All in world coordinates; each is drawn through its own little map so the Ships size setting grows it about its centre.
  const things = [], zaps = [];
  const thingM = o => ({ ax: o.x, ay: o.y, bx: o.x, by: o.y, z: Z.ship });
  function drawCrate(o) {
    const X = Math.round(o.x) - 4, Y = Math.round(o.y + Math.sin(o.age * 2.5) * 1.5) - 4, pulse = 0.55 + 0.45 * Math.sin(o.age * 6);
    for (let dy = -4; dy <= 11; dy++) for (let dx = -4; dx <= 12; dx++) { // dithered glow, like the pod's
      const d = Math.hypot((dx - 4) / 8.5, (dy - 3.5) / 7.5); if (d >= 1) continue;
      const k = pulse * (1 - d) * 1.5; if (k > BAYER[dy & 3][dx & 3]) px(ctx, k > 0.8 ? 'y' : 'o', X + dx, Y + dy);
    }
    px(ctx, 'k', X - 1, Y - 1, 11, 10); px(ctx, 'G', X, Y, 9, 8); px(ctx, 'w', X, Y, 9, 1); px(ctx, 'g', X, Y + 7, 9, 1);
    for (let i = 0; i < 9; i++) px(ctx, (i + Math.floor(o.age * 3)) % 4 < 2 ? 'y' : 'k', X + i, Y + 3, 1, 2); // hazard stripe
    px(ctx, 'g', X + 4, Y + 1, 1, 6); px(ctx, 'k', X - 1, Y - 1); px(ctx, 'k', X + 9, Y - 1); px(ctx, 'k', X - 1, Y + 8); px(ctx, 'k', X + 9, Y + 8);
    if (blink(o.age, 1.5)) px(ctx, 'W', X + 1, Y + 1);
  }
  function drawMeteor(o) {
    const X = Math.round(o.x), Y = Math.round(o.y), n = Math.hypot(o.vx, o.vy), ux = -o.vx / n, uy = -o.vy / n;
    for (let i = 2; i < 12; i++) if (i < 5 || (i + Math.floor(o.age * 20)) % 2) px(ctx, i < 4 ? 'y' : i < 8 ? 'o' : 'R', X + Math.round(ux * i), Y + Math.round(uy * i));
    px(ctx, 'k', X - 2, Y - 1, 5, 3); px(ctx, 'k', X - 1, Y - 2, 3, 5); px(ctx, 'n', X - 1, Y - 1, 3, 3); px(ctx, 'N', X - 1, Y - 1); px(ctx, 'f', X, Y);
  }
  function drawDebris(o) {
    const X = Math.round(o.x), Y = Math.round(o.y), a = Math.floor(o.age * 4) % 2;
    // a tumbling chunk of hull: two shapes swapped as it spins
    const sh = a ? [[-3, -1, 6, 3], [-1, -3, 3, 7]] : [[-3, -2, 5, 4], [0, -3, 3, 6]];
    sh.forEach(([x, y, w, h]) => px(ctx, 'k', X + x - 1, Y + y - 1, w + 2, h + 2));
    sh.forEach(([x, y, w, h]) => { px(ctx, 'G', X + x, Y + y, w, h); px(ctx, 'g', X + x, Y + y + h - 1, w, 1); });
    px(ctx, 'w', X - 2, Y - 2);
    if (blink(o.age, 3)) { px(ctx, 'r', X, Y); px(ctx, 'r', X + 1, Y); }
    // a dotted red warning line towards the station
    if (o.tx !== undefined) for (let q = 0.15; q < 1; q += 0.08) { const x = o.x + (o.tx - o.x) * q, y = o.y + (o.ty - o.y) * q; if (blink(o.age + q * 3, 2)) px(ctx, 'R', x, y); }
  }
  function drawThings(fk) {
    for (let i = things.length - 1; i >= 0; i--) {
      const o = things[i]; o.age += fk / 60;
      if (o.kind === 'debris') { // homes in on the station
        const [hx, hy] = mapPt(staM, HX, HY); o.tx = hx; o.ty = hy;
        if (o.doom && o.age > o.doom) { // Point Defense: the station's turret shoots it down
          zaps.push({ x0: hx, y0: hy - 14 * Z.station, x1: o.x, y1: o.y, life: 0.18 }); things.splice(i, 1); burst(o.x, o.y, 16, ['c', 'W', 'G'], 1.5, ID); cb.onThing && cb.onThing('auto', o.x, o.y); continue;
        }
        const dx = hx - o.x, dy = hy - o.y, d = Math.hypot(dx, dy);
        if (d < 6) { things.splice(i, 1); burst(o.x, o.y, 26, ['o', 'r', 'G', 'y'], 1.8, ID); shake = .35; cb.onThingHit && cb.onThingHit('debris'); continue; }
        o.x += dx / d * o.sp * fk / 60; o.y += dy / d * o.sp * fk / 60;
      } else {
        if (o.kind === 'crate') { const k = Math.min(1, 2.5 * fk / 60); o.vy += (3 - o.vy) * k; o.vx *= 1 - k * 0.5; } // pops out below the wreck, then drifts
        o.x += o.vx * fk / 60; o.y += o.vy * fk / 60;
      }
      if (o.age > o.life || o.y > viewB() + 12 || o.x < viewL() - 20 || o.x > viewR() + 20) { things.splice(i, 1); continue; }
      if (o.kind === 'crate' && o.life - o.age < 3 && blink(o.age, 6)) continue; // blinks before it drifts off
      mapped(thingM(o), () => (o.kind === 'crate' ? drawCrate : o.kind === 'meteor' ? drawMeteor : drawDebris)(o));
    }
  }
  function drawZaps(fk) {
    for (let i = zaps.length - 1; i >= 0; i--) {
      const z = zaps[i]; z.life -= fk / 60; if (z.life <= 0) { zaps.splice(i, 1); continue; }
      const n = Math.ceil(Math.hypot(z.x1 - z.x0, z.y1 - z.y0)); for (let k = 0; k <= n; k += 1) px(ctx, k % 3 ? 'c' : 'W', z.x0 + (z.x1 - z.x0) * k / n, z.y0 + (z.y1 - z.y0) * k / n);
    }
  }
  function thingAt(x, y) {
    for (let i = things.length - 1; i >= 0; i--) { const o = things[i], r = (o.kind === 'crate' ? 9 : 8) * Math.max(1, Z.ship); if (Math.abs(x - o.x) < r && Math.abs(y - o.y) < r) return i; }
    return -1;
  }

  // ---- events from the game ----
  function burst(x, y, n, cols, spd = 1.2, m = shipM) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * spd; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 20 + Math.random() * 25, c: cols[i % cols.length], m }); } }
  function explodeSection(i, strength = 1) {
    if (!art || !art.secs[i]) return;
    const s = art.secs[i];
    s.pix.forEach((p, j) => { if (j % 2) return; const x = art.ox + s.dx + p.x, y = art.oy + s.dy + p.y, a = Math.atan2(y - art.oy, x - (art.ox + s.dx + s.w / 2)) + (Math.random() - .5); const v = (Math.random() * 1.4 + .3) * strength; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 35 + Math.random() * 30, c: p.c }); });
  }
  const api = { time: () => t, topSpots: (S, n) => topSpots(S, n),
    W, H, pad: () => PAD,
    init(canvas, callbacks) {
      cv = canvas; wcv = document.createElement('canvas'); wcv.width = W; wcv.height = H; ctx = wcv.getContext('2d'); cb = callbacks; makeStars(); applyView(false);
      // screen point to world point
      const toWorld = e => { const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; return [viewIn ? fx * CW - PAD : CX0 + fx * VW - PAD, viewIn ? fy * H : CY0 + fy * VH]; };
      // hold to tap (the Grip Servos research): keep a finger on the ship and it keeps tapping
      let hold = null;
      const stopHold = () => { if (hold) { clearTimeout(hold.timer); hold = null; } };
      cv.addEventListener('contextmenu', e => e.preventDefault()); // a long press must not open the phone's menu
      // the globe (galaxy view, a planet zoomed in): drags turn it, a lift that hardly moved is a tap
      let globeId = null, fightId = null;
      // the research tree: drag to look around; a press that hardly moved is a tap
      let labP = null; const routeP = new Set();
      // the route map: drag to spin it round, a press that hardly moved is a tap
      cv.addEventListener('pointermove', e => { if (routeP.has(e.pointerId)) { const [x, y] = toWorld(e); RouteMap.move(x, y, e.pointerId); } });
      ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => { if (!routeP.has(e.pointerId)) return; routeP.delete(e.pointerId); const [x, y] = toWorld(e), h = RouteMap.up(ev === 'pointerup' ? x : -999, y, e.pointerId); if (h && ev === 'pointerup' && mode === 'in' && inKind === 'routes') cb.onRouteMap(h.tap); }));
      cv.addEventListener('wheel', e => { if (mode === 'in' && inKind === 'routes') { e.preventDefault(); const [x, y] = toWorld(e); RouteMap.wheel(x, y, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY); } }, { passive: false });
      cv.addEventListener('pointermove', e => {
        if (!labP || labP.id !== e.pointerId) return;
        const [x, y] = toWorld(e), dx = x - labP.x, dy = y - labP.y;
        if (!labP.moved && Math.abs(x - labP.x0) + Math.abs(y - labP.y0) > 4) labP.moved = true;
        if (labP.moved) { LabTree.drag(dx, dy); labP.x = x; labP.y = y; }
      });
      ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => {
        if (!labP || labP.id !== e.pointerId) return;
        const p = labP; labP = null;
        if (ev === 'pointerup' && !p.moved && mode === 'in' && inKind === 'lab') { const h = LabTree.hit(p.x0, p.y0); if (h !== null) cb.onLab(h); }
      }));
      cv.addEventListener('wheel', e => { if (mode === 'in' && inKind === 'lab') { e.preventDefault(); LabTree.drag(-(e.deltaX + e.deltaY) * 0.25); } }, { passive: false });
      // the dogfight: the lead fighter follows a held finger or mouse button
      cv.addEventListener('pointermove', e => { if (fightId === e.pointerId && mode === 'in' && inKind === 'fight') { const [x, y] = toWorld(e); Dogfight.point(x, y, 'move', e.pointerType !== 'mouse'); } });
      ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => { if (fightId === e.pointerId) { fightId = null; Dogfight.point(0, 0, 'up'); } }));
      cv.addEventListener('pointermove', e => {
        if (globeId === e.pointerId) { const [x, y] = toWorld(e); Galaxy.move(x, y); }
        // a mouse gets a hint of what it is over: a hand on planets, a grab hand on the globe
        if (e.pointerType === 'mouse') { let cur = ''; if (mode === 'in' && inKind === 'galaxy') { const [x, y] = toWorld(e); cur = Galaxy.focused() !== null || Galaxy.station() === 'zoom' ? (globeId !== null ? 'grabbing' : 'grab') : Galaxy.hit(x, y) !== null ? 'pointer' : ''; } if (cv.style.cursor !== cur) cv.style.cursor = cur; }
      });
      cv.addEventListener('wheel', e => { if (mode === 'in' && inKind === 'galaxy' && (Galaxy.focused() !== null || Galaxy.station() === 'zoom')) { e.preventDefault(); Galaxy.nudge((e.shiftKey ? 0 : e.deltaY + e.deltaX) * 0.004, e.shiftKey ? e.deltaY * 0.004 : 0); } }, { passive: false });
      const globeUp = e => { if (globeId !== e.pointerId) return; globeId = null; const [x, y] = toWorld(e), h = Galaxy.up(x, y); if (h !== null) cb.onGalaxy(h); };
      cv.addEventListener('pointerup', globeUp); cv.addEventListener('pointercancel', e => { if (globeId === e.pointerId) { globeId = null; Galaxy.up(-99, -99); } });
      cv.addEventListener('pointermove', e => { if (hold && e.pointerId === hold.id) hold.e = e; });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => cv.addEventListener(ev, e => { if (hold && e.pointerId === hold.id) stopHold(); }));
      cv.addEventListener('pointerdown', e => {
        const [x, y] = toWorld(e);
        if (mode !== 'out') { if (mode === 'in' && lastS) { if (inKind === 'colony') { const h = Colony.hit(lastS, x, y); cb.onColony(h === null ? 'miss' : h); } else if (inKind === 'routes') { routeP.add(e.pointerId); RouteMap.down(x, y, e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch (_) { } } else if (inKind === 'lab') { const h = LabTree.hit(x, y); if (h === 'back') { cb.onLab(h); return; } labP = { id: e.pointerId, x0: x, y0: y, x, y, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } } else if (inKind === 'exps') { const h = ExpMap.hit(x, y); if (h !== null) cb.onExp(h); } else if (inKind === 'shop') { const h = ShopView.hit(x, y); if (h !== null) cb.onShop(h); } else if (inKind === 'bays') { const h = BaysView.hit(x, y); if (h !== null) cb.onBays(h); } else if (inKind === 'docks') cb.onDocks(DockView.hit(x, y)); else if (inKind === 'refit') { const h = RefitView.hit(x, y); if (h !== null) cb.onRefit(h); } else if (inKind === 'galaxy') { if (Galaxy.down(x, y)) { globeId = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) { } return; } const h = Galaxy.hit(x, y); if (h !== null) cb.onGalaxy(h); } else if (inKind === 'fight') { fightId = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) { } Dogfight.point(x, y, 'down', e.pointerType !== 'mouse'); } else if (inKind === 'ops') { const h = OpsRoom.hit(lastS, x, y); if (h) cb.onOps(h); } else if (inKind === 'weekly') cb.onWeekly({ x, y }); else if (inKind === 'exchange') cb.onExchange(Exchange.hit(x, y)); else if (inKind === 'cantina') cb.onCantina(Cantina.hit(x, y)); else if (inKind === 'board') cb.onBoard(Board.hit(lastS, x, y, boardMode())); else if (inKind === 'showcase') { /* just for looking at */ } else if (inKind === 'rec') { const h = Interior.hitRec(lastS, x, y); if (h !== null) cb.onInside(h); } else if (inKind === 'exterior') { const [hx, hy] = unmap(staM, x, y); if (Math.abs(hx - HX) < 14 && Math.abs(hy - HY) < 16) cb.onStation(); } else if (inKind === 'defense') { const h = Dogfight.hitHangar(lastS, x, y); if (h !== null) cb.onDefense(h); } else { const h = Interior.hit(lastS, x, y); if (h !== null) cb.onInside(h); } } return; }
        const ti = thingAt(x, y);
        if (ti >= 0) { const o = things.splice(ti, 1)[0]; burst(o.x, o.y, o.kind === 'crate' ? 28 : 16, o.kind === 'crate' ? ['y', 'o', 'W', 'G'] : ['n', 'N', 'o', 'G'], 1.5, ID); cb.onThing && cb.onThing(o.kind, o.x, o.y); return; }
        const [qx, qy] = unmap(podM, x, y);
        if (pod && Math.abs(qx - (pod.x + 7)) < 15 && Math.abs(qy - (pod.cy + 5)) < 13) { burst(pod.x + 7, pod.cy + 5, 30, ['y', 'o', 'W'], 1.6, podM); const k = pod.kind; pod = null; cb.onPod(k, x, y); return; }
        const [sx, sy] = unmap(shipM, x, y);
        const i = sectionAt(sx, sy);
        if (i >= 0) {
          cb.onTap(sx, sy, i);
          const rate = cb.holdRate ? cb.holdRate() : 0;
          if (rate > 0) {
            stopHold(); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
            hold = { id: e.pointerId, e };
            const again = () => {
              if (!hold || mode !== 'out') return stopHold();
              const [wx, wy] = toWorld(hold.e), [ux, uy] = unmap(shipM, wx, wy), j = sectionAt(ux, uy); if (j >= 0) cb.onTap(ux, uy, j);
              if (hold) hold.timer = setTimeout(again, 1000 / Math.max(1, cb.holdRate ? cb.holdRate() : 0));
            };
            hold.timer = setTimeout(again, 1000 / rate);
          }
        }
        else burst(x, y, 7, ['W', 'c', 'b'], 0.7, ID); // anywhere else (the station too) only shows a little sparkle where you tapped: on Home only the ships break
      });
    },
    frame: render,
    // fit the screen: h = picture height and sw = stage width in device pixels; zoom 1 = whole scene, 1.5 = everything 50% bigger.
    // Every art pixel gets a whole number of screen pixels when that costs little, so pixels stay even.
    setView(h, sw, dpr, sizes = {}, hTall = 0) {
      Object.assign(Z, { ship: 1, station: 1, pod: 1, drone: 1 }, sizes);
      const snap = k => { const w = Math.floor(k); return w >= 1 && (k - w) / k <= 0.12 ? w : k; };
      dprNow = dpr;
      kIn = snap(h / H0); kOut = kIn; const Hwas = H; H = hTall ? Math.max(H0, Math.floor(hTall / kIn / 2) * 2) : H0; // the camera never zooms; sizes only grow the objects
      const cw = Math.max(W, Math.round(Math.min(Math.ceil(sw / kIn), 720) / 2) * 2);
      VH = Math.min(H, Math.round(H * kIn / kOut)); VW = Math.min(cw, Math.ceil(sw / kOut)); // same picture height at every zoom
      CY0 = Math.max(0, Math.min(6, H - VH)); PY = 282 - Math.round((H - CY0 - VH) * 0.6) + (H - H0); // the planet stays at the bottom
      const cwWas = CW; CW = cw; PAD = (CW - W) / 2; CX0 = Math.round((CW - VW) / 2);
      WIDE = Math.max(0, Math.min(1, (VW - 200) / 90)); // 0 on a phone, 1 on a wide computer screen: more room, so bigger sun, station and ships
      wcv.width = CW; wcv.height = H; ctx = wcv.getContext('2d');
      look = null; buf = null; if (CW !== cwWas || H !== Hwas) makeStars(); viewIn = null; // the ship stays where it is (switching tabs resizes the picture)
    },
    enter(kind = 'station') {
      if (mode === 'out') { mode = 'zoomIn'; mt = 0; sel = null; inKind = kind; }
      else if (mode === 'zoomOut') { // turned round on the way out: zoom back in from where the picture is now
        const q = (mt - FADE - BLACK) / ZOOM_IN; mt = q > 0 && inKind === kind ? ZOOM_IN * (1 - Math.min(1, q)) : ZOOM_IN; mode = 'zoomIn'; inKind = kind; sel = null;
      }
      else if (inKind !== kind) { inKind = kind; sel = null; mode = 'zoomIn'; mt = ZOOM_IN; } // from one inside view to the other: a quick fade
    },
    // what the picture shows: 'out' (space), 'station' (inside it), 'colony' (a town on the ground), 'galaxy' (the whole galaxy), 'exps' (the expedition map), 'lab' (the research tree), 'shop' (the workshop), 'bays' (the drone bays), 'refit' (the refit bay)
    view: () => (mode === 'out' || mode === 'zoomOut' ? 'out' : inKind),
    look: p => PLANET_LOOK[p % PLANET_LOOK.length],
    // the planet as the outside picture paints it (kept turning), for the rec room's window: the canvas, its centre and radius
    planetPic(S, t) {
      if (!S || !wcv) return null;
      const want = S.at + ':' + S.galaxy; if (want !== look) { if (look) art = null; look = want; makeBg(S.at, S.galaxy); }
      const st = Math.floor(t * 8); if (st !== bgStep || !sunShown) { bgStep = st; sunShown = true; paintBg(st / 8); }
      return { c: bg, x: 80 + PAD, y: PY, r: 112, ring: !!(world && world.rings) };
    },
    leave() {
      if (mode === 'in') { mode = 'zoomOut'; mt = 0; }
      else if (mode === 'zoomIn') { mt = mt < ZOOM_IN ? FADE + BLACK + ZOOM_IN * (1 - mt / ZOOM_IN) : FADE; mode = 'zoomOut'; } // turned round on the way in
    },
    inside: () => mode === 'in' || mode === 'zoomIn',
    select(v) { sel = v; },
    selected: () => sel,
    autoCutFx(i) {
      if (!art || !art.secs[i]) return;
      const [x, y] = secCenter(i); cutter.tx = x + (Math.random() - .5) * 6; cutter.ty = y + (Math.random() - .5) * 6; cutter.beam = .12;
      burst(cutter.tx, cutter.ty, 3, ['y', 'o', 'W']);
    },
    pick(i) { picked = i; },
    picked: () => picked,
    tapFx(x, y, text) { shake = .12; burst(x, y, 5, ['o', 'G', 'w']); floats.push({ x, y: y - 6, text, col: '#ffd34d', life: 45 }); },
    sectionFx(i, text, col = '#a6f06a') { const [x, y] = secCenter(i); explodeSection(i); floats.push({ x, y: y - 10, text, col, life: 90 }); if (picked === i) picked = -1; },
    shipDoneFx(text, col = '#ffd34d') { if (art) art.secs.forEach((_, i) => explodeSection(i, 1.6)); floats.push({ x: art ? art.cx || WX : WX, y: WY - 12, text, col, life: 110 }); art = null; },
    resetShip() { art = null; },
    spawnPod(kind) { pod = { x: CX0 - PAD - 16, y: CY0 + 4 + Math.random() * 10, vx: 10 + Math.random() * 4, kind }; },
    hasPod: () => !!pod,
    clearPod() { pod = null; },
    // a crate pops out of a section that broke off (it drifts slowly and waits about 12 seconds)
    spawnCrate(i) { const [sx, sy] = secCenter(i), [x, y] = mapPt(shipM, sx, sy); things.push({ kind: 'crate', x, y, vx: (Math.random() - .5) * 14, vy: 30, age: 0, life: 12 }); },
    // meteor shower: a rock streaks down across the picture
    spawnMeteor() { const L = viewL(), R = viewR(), x = L + Math.random() * (R - L + 40), sp = 34 + Math.random() * 18, a = Math.PI * (0.62 + Math.random() * 0.1); things.push({ kind: 'meteor', x, y: CY0 - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 12 }); },
    // hazard: a chunk of debris comes in from a side and heads for the station; tap it before it hits
    spawnDebris(sec = 9, doom = 0) { const left = Math.random() < .5, x = left ? viewL() - 4 : viewR() + 4, y = CY0 + 10 + Math.random() * 40, [hx, hy] = mapPt(staM, HX, HY); things.push({ kind: 'debris', x, y, sp: Math.hypot(hx - x, hy - y) / sec, age: 0, life: 60, doom }); },
    // Point Defense: a turret shoots the lowest meteor in the picture (true if it shot one)
    shootMeteor(S) {
      let best = -1; things.forEach((o, i) => { if (o.kind === 'meteor' && o.y > CY0 + 4 && o.x > viewL() && o.x < viewR() && (best < 0 || o.y > things[best].y)) best = i; });
      if (best < 0) return false;
      const o = things.splice(best, 1)[0], L = E.gLv(S, 'turret'), ts = slotsOf(S, 'turret'), [tx, ty] = L >= 2 && o.x > staM.bx ? ts[1] : ts[0], [gx, gy] = mapPt(staM, HX + tx, HY + ty - 6);
      zaps.push({ x0: gx, y0: gy, x1: o.x, y1: o.y, life: 0.18 }); burst(o.x, o.y, 16, ['n', 'N', 'o', 'G'], 1.5, ID); cb.onThing && cb.onThing('meteor', o.x, o.y, true);
      return true;
    },
    thingCount: kind => things.filter(o => !kind || o.kind === kind).length,
    clearThings() { things.length = 0; },
    float(text, x = 80, y = 60, col = '#ffffff') { floats.push({ x, y, text, col, life: 80, m: false }); },
    secCenter,
    // little pictures for the lists
    // clsId is a class ('freight') or a model ('freight.ice', 'u.snack')
    shipIcon(clsId) {
      const m = E.MODEL[clsId], cid = m ? m.cls || clsId : clsId;
      const cls = E.D.ships.findIndex(c => c.id === cid), a = buildShipArt({ cls, model: m ? m.id : undefined, seed: 5 + cls, gold: false, secs: ((m && m.secs) || E.D.ships[cls].secs).map(t => ({ t })) });
      const c = document.createElement('canvas'); c.width = a.total + 2; c.height = a.hmax + 2; const g = c.getContext('2d');
      a.secs.forEach(s => s.pix.forEach(p => { g.fillStyle = PAL[p.c] || p.c; g.fillRect(1 + a.total / 2 + s.dx + p.x, 1 + a.hmax / 2 + s.dy + p.y, 1, 1); }));
      return c;
    },
    // a ship from the shipyard: its fitted sections in its chosen paint and shape; empty slots show as faint outlines
    yardPic(sh) {
      const a = buildShipArt({ cls: Math.max(1, sh.cls), model: sh.model || undefined, seed: 11 + sh.id, gold: false, secs: sh.secs.map(t => ({ t: t || 'hull' })) });
      const c = document.createElement('canvas'); c.width = a.total + 2; c.height = a.hmax + 2; const g = c.getContext('2d');
      a.secs.forEach((s, i) => { const empty = !sh.secs[i]; s.pix.forEach(p => { if (empty && (p.x + p.y) % 2) return; g.fillStyle = empty ? '#3b4252' : PAL[p.c] || p.c; g.fillRect(1 + a.total / 2 + s.dx + p.x, 1 + a.hmax / 2 + s.dy + p.y, 1, 1); }); });
      return c;
    },
    // a salvage operation's hulk: the art (pixel lists per section) for the operation screen to draw with its damage
    hulkArt(h) { return buildShipArt({ cls: 3, seed: h.seed || 77 + h.id.length * 13, paint: h.paint, shape: h.shape, secs: h.secs.map(t => ({ t })) }); },
    planetIcon(i) {
      if (typeof Galaxy !== 'undefined') return Galaxy.icon(i); // the galaxy view's own look for each planet
      const L = PLANET_LOOK[i % PLANET_LOOK.length], c = document.createElement('canvas'); c.width = c.height = 22; const g = c.getContext('2d');
      for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) {
        const dx = x - 10.5, dy = y - 10.5, d = Math.hypot(dx, dy); if (d > 9.5) continue;
        const band = Math.sin(y * 1.1 + Math.sin(x * .4) * 1.4); let col = band > .5 ? L.bands[0] : band > -.3 ? L.bands[1] : L.bands[2];
        if ((dx * .6 - dy * .3) / 9.5 > .35) col = L.night; if (d > 8.6) col = L.limb; g.fillStyle = col; g.fillRect(x, y, 1, 1);
      }
      if (L.ring) { g.fillStyle = L.ring[0]; for (let x = 0; x < 22; x++) { const y = Math.round(11 + (x - 11) * .25); if (Math.abs(x - 11) > 6 || y > 12) g.fillRect(x, y, 1, 1); } }
      return c;
    },
  };
  return api;
})();
