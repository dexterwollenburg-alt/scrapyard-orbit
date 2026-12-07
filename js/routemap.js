// Scrapyard Orbit - the trade map (Trade, Routes): fills the big picture. The galaxy in 3D: the sun in the middle, every
// planet on its own orbit in a tilted disk of star dust, and the lanes between them drawn as arcs over the disk. Drag to
// spin it round and tip it up or down; left alone it turns slowly by itself. Two kinds of lane:
//   - your trade routes (bright orange, cargo pods running along them), from a town with a Freight Port to where it sells;
//   - where goods are wanted (faint dotted): a planet's own good sells for double at the planets that want it.
// Tap a planet to pick it: its lanes light up (what it ships out, what comes in) and the rest fade; the panel below lists
// them. Tap empty space to let go.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const RouteMap = (() => {
  const W = 160, H = 200, CX = 80, CY = 100;
  const V = { T: [0, 0, 0], Tt: [0, 0, 0], zt: 1, yaw: 0.7, pitch: 0.62, vel: 0, drag: null, last: 0, idle: -10, z: 1, pinch: null };
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  const nameOf = i => (typeof planetName === 'function' ? planetName(i) : E.D.planets[i].n).toUpperCase();
  const seen = (S, i) => i < S.reached || !!E.colony(S, i);
  // every planet's place in the disk: further out the later it comes, spread round by the golden angle, a little above or below
  const P3 = i => { const r = 18 + i * 8.6, a = i * 2.39996 + 0.5; return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(i * 1.7) * 5]; };
  // the star dust: two spiral arms of points in the disk, so it reads as a galaxy when it turns
  const DUST = Array.from({ length: 260 }, (_, k) => { const h = hash(k + 7), arm = k % 2, f = (h % 1000) / 1000, r = 8 + f * 88, a = arm * Math.PI + f * 5.2 + ((h >>> 10) % 100) / 100 * 0.9 - 0.45;
    return { p: [Math.cos(a) * r, Math.sin(a) * r, (((h >>> 17) % 100) / 100 - 0.5) * (10 - f * 7)], c: ['#3a2a6a', '#2a3a7a', '#5a3a8a', '#6a8ad8', '#c8a0ff'][(h >>> 5) % 5] }; });
  let sc = 0.85;
  // world point -> screen point, with a depth (bigger is nearer) and a size factor for perspective
  function proj(p) {
    const px0 = p[0] - V.T[0], py0 = p[1] - V.T[1], cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), x = px0 * cy - py0 * sy, y = px0 * sy + py0 * cy, z = p[2] - V.T[2];
    const sp = Math.sin(V.pitch), cp = Math.cos(V.pitch), d = y * cp + z * sp, k = 1 / (1 - d / 320);
    return { x: CX + x * sc * k * V.z, y: CY + (y * sp - z * cp) * sc * k * V.z, d, k };
  }
  // a lane: an arc lifted over the disk from a to b, as a list of screen points
  function arc(a, b, n = 18) {
    const A = P3(a), B = P3(b), lift = 6 + Math.hypot(A[0] - B[0], A[1] - B[1]) * 0.18, M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 + lift];
    return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return proj([v * v * A[0] + 2 * v * u * M[0] + u * u * B[0], v * v * A[1] + 2 * v * u * M[1] + u * u * B[1], v * v * A[2] + 2 * v * u * M[2] + u * u * B[2]]); });
  }
  let dashK = 0; // counts along a whole dotted lane, so the dots stay evenly spaced from one piece of the arc to the next
  function line(c, x0, y0, x1, y1, col, dash) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { if (!dash || dashK++ % 4 === 0) px(c, col, x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function path(c, pts, col, dash, a = 1, thick = 0, side = null) { c.globalAlpha = a; dashK = 0; for (let i = 1; i < pts.length; i++) { if (side && !side((pts[i - 1].d + pts[i].d) / 2)) continue; line(c, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, col, dash); if (thick) line(c, pts[i - 1].x, pts[i - 1].y + 1, pts[i].x, pts[i].y + 1, thick, dash); } c.globalAlpha = 1; }
  // the lanes where goods are wanted: a planet's own good sells for double at each known planet that wants it
  function wantLanes(S) {
    const N = E.D.planets.length, out = [];
    for (let p = 0; p < N; p++) { if (!seen(S, p)) continue; const g = E.ownGood(p); for (let q = 0; q < N; q++) if (q !== p && seen(S, q) && E.wantsAt(q).includes(g)) out.push({ p, q, g }); }
    return out;
  }
  // a filled pixel circle
  function disc(c, cx, cy, r, col) { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy) + 0.25 * r)); px(c, col, cx - w, cy + dy, w * 2 + 1, 1); } }

  // ---- the planets, up close: each one a turning ball painted pixel by pixel, like the sun ----
  // Every pixel is a point on a sphere spun round its own axis; the surface is read off that turning sphere, so the
  // continents, storms, lava cracks and craters roll round and out of sight. The sun lights each planet from where it
  // really is, so the far side of the galaxy shows its day side and the near side a crescent. Rings, moons and wreck
  // debris come from each planet's own shape (Galaxy.shape), its colours from Scene.look.
  const BY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + 0.5) / 16));
  const h3 = (x, y, z, s) => { let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(s + 1, 0x27d4eb2d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function n3(x, y, z, s) { // smooth 3D value noise
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const H = (a, b, d) => h3(xi + a, yi + b, zi + d, s), L = (a, b, k) => a + (b - a) * k;
    return L(L(L(H(0, 0, 0), H(1, 0, 0), u), L(H(0, 1, 0), H(1, 1, 0), u), v), L(L(H(0, 0, 1), H(1, 0, 1), u), L(H(0, 1, 1), H(1, 1, 1), u), v), w);
  }
  const MIX = {};
  const mixc = (a, b, f) => { const key = a + b + f; if (MIX[key]) return MIX[key]; const A = [1, 3, 5].map(k => parseInt(a.slice(k, k + 2), 16)), B = [1, 3, 5].map(k => parseInt(b.slice(k, k + 2), 16));
    return (MIX[key] = '#' + A.map((v, k) => Math.round(v + (B[k] - v) * f).toString(16).padStart(2, '0')).join('')); };
  const SPIN = [0.42, 0.22, 0.3, 0.18, 0.36, 0.26, 0.32, 0.48, 0.14, 0.1]; // how fast each one turns
  // fixed spots on each sphere: crystal faces and craters
  const PTS = (i, n, salt) => Array.from({ length: n }, (_, k) => { const a = h3(i, k, salt, 1) * Math.PI * 2, z = h3(i, k, salt, 2) * 2 - 1, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, z, Math.sin(a) * r, h3(i, k, salt, 3)]; });
  const FACES = {}, CRATERS = {};
  // the surface colour at point (X, Y, Z) of planet i's own (turning) sphere: [colour, glows in the dark, light override]
  function surf(i, P, Lk, X, Y, Z, t) {
    const r = P.r, lon = () => Math.atan2(X, Z);
    switch (P.kind) {
      case 'bands': { const b = Math.sin(Y * r * 1.15 + Math.sin(lon() * 2 + Y * 2) * 1.1 + (n3(X * 3 + 9, Y * 3, Z * 3, i) - 0.5) * 1.8); return [b > 0.5 ? Lk.bands[0] : b > -0.3 ? Lk.bands[1] : Lk.bands[2]]; }
      case 'storm': {
        const b = Math.sin(Y * r * 0.9 + Math.sin(lon() * 2) * 1.4 + (n3(X * 3, Y * 3, Z * 3, i) - 0.5) * 1.6); let col = b > 0.4 ? Lk.bands[0] : b > -0.4 ? Lk.bands[1] : Lk.bands[2];
        const ex = X - 0.42, ey = Y + 0.3, ez = Z - 0.86, er = Math.hypot(ex, ey * 1.5, ez) * r, sw = Math.sin(Math.atan2(ey * 1.5, ex - ez * 0.3) * 2 + er * 1.4);
        if (er < 1.2) col = Lk.night; else if (er < 3.6 && sw > 0.2) col = Lk.storm; return [col];
      }
      case 'ice': {
        let col = Math.abs(Y) > 0.65 ? '#ffffff' : n3(X * 2.2, Y * 2.2, Z * 2.2, 3) > 0.55 ? Lk.bands[0] : Lk.bands[1];
        if (Math.abs(n3(X * 3.5 + 4, Y * 3.5, Z * 3.5, 4) - 0.5) < 0.035) col = Lk.cracks; return [col];
      }
      case 'jungle': {
        const n = n3(X * 2.2 + 3, Y * 2.2, Z * 2.2, 5) * 0.7 + n3(X * 5, Y * 5, Z * 5, 6) * 0.3;
        let col = n > 0.62 ? Lk.bands[2] : n > 0.52 ? Lk.bands[1] : n > 0.47 ? Lk.bands[0] : n > 0.4 ? '#3a7ab0' : '#24507e';
        if (Math.abs(Y) > 0.9) col = '#e8f4f0';
        const cw = t * 0.06, cx = X * Math.cos(cw) + Z * Math.sin(cw), cz = Z * Math.cos(cw) - X * Math.sin(cw); // clouds drift on their own
        if (n3(cx * 2.6 + 11, Y * 6, cz * 2.6, 7) > 0.7) col = Lk.clouds; return [col];
      }
      case 'ocean': {
        const n = n3(X * 2.8, Y * 2.8, Z * 2.8, 9); let col = n > 0.68 ? '#c8b890' : n > 0.6 ? Lk.bands[0] : n > 0.35 ? '#3a5a7a' : '#2a4060';
        const cw = t * 0.05, l2 = Math.atan2(X * Math.cos(cw) + Z * Math.sin(cw), Z * Math.cos(cw) - X * Math.sin(cw)); if (Math.sin(l2 * 3 - Y * 7 + 1) > 0.88) col = Lk.clouds; return [col];
      }
      case 'lava': {
        const n = n3(X * 3.2, Y * 3.2, Z * 3.2, 13), e = Math.abs(n - 0.48); if (e < 0.02) return [Lk.lava[1], true]; if (e < 0.05) return [Lk.lava[0], true];
        return [Lk.bands[n > 0.5 ? 0 : 1]];
      }
      case 'crystal': {
        const F = FACES[i] || (FACES[i] = PTS(i, 9, 7)); let b1 = -9, b2 = -9, bi = 0;
        F.forEach((f, k) => { const v = X * f[0] + Y * f[1] + Z * f[2]; if (v > b1) { b2 = b1; b1 = v; bi = k; } else if (v > b2) b2 = v; });
        if (b1 - b2 < 0.025) return [Lk.limb, false, 0.9];
        return [null, false, null, F[bi]]; // shaded by its face below
      }
      case 'dead': {
        let col = n3(X * 2.4, Y * 2.4, Z * 2.4, 21) > 0.5 ? Lk.bands[0] : Lk.bands[1];
        for (const [cx, cy, cz, k] of CRATERS[i] || (CRATERS[i] = PTS(i, 7, 9))) { const cr = 0.18 + k * 0.28, e = Math.hypot(X - cx, Y - cy, Z - cz); if (e < cr) col = e > cr * 0.72 ? Lk.limb : Lk.cracks; }
        return [col];
      }
      case 'dying': return [n3(X * 4, Y * 4, Z * 4, 31) > 0.5 ? Lk.bands[0] : Lk.bands[1]];
      default: return [Lk.bands[1]];
    }
  }
  // a little lit ball (moons)
  function ball(c, x0, y0, r, lv, col, mid, dark) {
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
      const qx = (dx + 0.5) / r, qy = (dy + 0.5) / r, q2 = qx * qx + qy * qy; if (q2 > 1) continue;
      const lt = qx * lv[0] + qy * lv[1] + Math.sqrt(1 - q2) * lv[2];
      px(c, (lt + 0.12) * 4 < BY[(dy + 64) & 3][(dx + 64) & 3] ? dark : lt > 0.6 ? col : mid, x0 + dx, y0 + dy, 1, 1);
    }
  }
  // ---- the planets and the sun are painted pixel by pixel into small pictures, about 12 times a second, and those are drawn
  // each frame: painting every pixel 60 times a second made phones drop frames. PB stands in for a canvas (fillStyle,
  // globalAlpha, fillRect) and writes straight into an image, so the painting code is the same either way.
  const RGBC = {};
  const rgbc = h => { let v = RGBC[h]; if (v) return v; const s = h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h; v = RGBC[h] = [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; return v; };
  function PB(n) { this.n = n; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = n; this.g = this.cv.getContext('2d'); this.id = this.g.createImageData(n, n); this.d = this.id.data; this.fillStyle = '#000000'; this.globalAlpha = 1; }
  PB.prototype.clear = function () { this.d.fill(0); this.globalAlpha = 1; };
  PB.prototype.fillRect = function (x, y, w, h) {
    const [r, g, b] = rgbc(this.fillStyle), a = Math.max(0, Math.min(1, this.globalAlpha)), n = this.n, d = this.d;
    for (let yy = Math.max(0, y); yy < Math.min(n, y + h); yy++) for (let xx = Math.max(0, x); xx < Math.min(n, x + w); xx++) {
      const o = (yy * n + xx) * 4;
      if (a >= 1 || !d[o + 3]) { d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = Math.round(a * 255); }
      else { const a0 = d[o + 3] / 255, ao = a + a0 * (1 - a), k = a / ao; d[o] += (r - d[o]) * k; d[o + 1] += (g - d[o + 1]) * k; d[o + 2] += (b - d[o + 2]) * k; d[o + 3] = Math.round(ao * 255); } // over what is there
    }
  };
  PB.prototype.done = function () { this.g.putImageData(this.id, 0, 0); return this.cv; };
  const pbs = {};
  const pbFor = (key, n) => { let p = pbs[key]; if (!p || p.n !== n) p = pbs[key] = new PB(n); p.clear(); return p; };
  const SPR = {};
  function planet(c, i, cx, cy, f, lv, t) {
    const fq = Math.max(1, Math.round(f * 24)) / 24, tk = Math.floor(t * 12), key = tk + ':' + fq + ':' + lv.map(v => Math.round(v * 8)).join();
    let sp = SPR[i];
    if (!sp || sp.key !== key) {
      const P = Galaxy.shape(i), R = Math.max(2, P.r * fq);
      let ext = R + 6 * Math.max(1, fq);
      if (P.ring) ext = Math.max(ext, P.ring.out * fq + 2);
      for (const m of [...(P.moons || []), ...(P.redMoon ? [P.redMoon] : [])]) ext = Math.max(ext, (m[0] + m[2]) * fq + 3);
      ext = Math.ceil(ext) + 2;
      const pb = pbFor('p' + i, ext * 2 + 1); planetRaw(pb, i, ext, ext, fq, lv, tk / 12);
      sp = SPR[i] = { key, ext, cv: pb.done() };
    }
    c.drawImage(sp.cv, Math.round(cx) - sp.ext, Math.round(cy) - sp.ext);
  }
  // the sun, painted into its own picture (centre sx, sy) about 12 times a second
  function paintSun(c, sx, sy, SR, t) {
    const fl = Math.sin(t * 2) * 0.04;
      for (let g = 3; g >= 1; g--) { c.globalAlpha = 0.07 + fl + (3 - g) * 0.04; disc(c, sx, sy, SR + g * 4, '#ff9a30'); }
      c.globalAlpha = 1;
      // the ball itself: every pixel is a spot on a turning sphere, coloured by swirling, slowly boiling plasma,
      // darker towards the rim and lit a little from the top left; an ordered dither keeps the shading pixel-art
      const ro = t * 0.45, SH = SUNPAL.length - 1;
      for (let dy = -SR; dy <= SR; dy++) for (let dx = -SR; dx <= SR; dx++) {
        if (dx * dx + dy * dy > SR * SR + 0.25 * SR) continue;
        const nx = dx / (SR + 0.5), ny = dy / (SR + 0.5), nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), lon = Math.atan2(nx, nz) + ro, lat = Math.asin(Math.max(-1, Math.min(1, ny)));
        const n = Math.sin(lon * 3 + Math.sin(lat * 4 + t * 0.3) * 1.6) * 0.5 + Math.sin(lat * 7 - lon * 2 + t * 0.5) * 0.3 + Math.sin(lon * 9 + lat * 5 - t * 0.8) * 0.2;
        const v = 0.2 + nz * 0.55 + n * 0.3 + (-nx - ny) * 0.12 + ((dx & 1) * 2 + (dy & 1) * 3 & 3) / 4 * 0.12 - 0.06;
        px(c, SUNPAL[Math.max(0, Math.min(SH, Math.floor(v * (SH + 1))))], sx + dx, sy + dy, 1, 1);
      }
      // its surface turns: sunspots, hot cells and flare bands ride round the ball and slip out of sight over the edge
      const rot = t * 0.45;
      for (let k = 0; k < 26; k++) {
        const h = hash(k * 13 + 3), lat = ((h % 1000) / 1000 - 0.5) * 2.2, lon = ((h >>> 10) % 628) / 100 + rot, cz = Math.cos(lon) * Math.cos(lat); if (cz < 0.15) continue;
        const x = Math.round(sx + Math.sin(lon) * Math.cos(lat) * (SR - 1)), y = Math.round(sy + Math.sin(lat) * (SR - 1) * 0.95), kind = k % 3;
        if (kind === 0) px(c, cz > 0.55 ? '#a03808' : '#c85818', x, y, 1, 1); // a sunspot
        else if (kind === 1) px(c, '#fff0a0', x, y, 1, 1); // a hot cell
        else { c.globalAlpha = 0.6; px(c, '#ff7a20', x, y, cz > 0.55 ? 2 : 1, 1); c.globalAlpha = 1; } // a streak of flare
      }
      // little flames licking off the rim
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + rot * 0.6, f = (Math.sin(t * 3 + k * 1.7) + 1) * 1.2; px(c, '#ffb040', Math.round(sx + Math.cos(a) * (SR + f)), Math.round(sy + Math.sin(a) * (SR + f)), 1, 1); }
  }
  function planetRaw(c, i, cx, cy, f, lv, t) {
    const P = Galaxy.shape(i), Lk = Scene.look(i), R = Math.max(2, P.r * f), Ri = Math.ceil(R), sp = t * SPIN[i % SPIN.length] + i * 1.3, cs = Math.cos(sp), sn = Math.sin(sp);
    cx = Math.round(cx); cy = Math.round(cy);
    const [lx, ly, lz] = lv;
    // the ring, in two halves round the ball: the far half first
    const ring = front => {
      const q = P.ring; if (!q) return; const ext = Math.ceil(q.out * f + 1), rc = Math.cos(q.tilt), rs = Math.sin(q.tilt);
      for (let y = -ext; y < ext; y++) for (let x = -ext; x < ext; x++) {
        const qx = x + 0.5, qy = y + 0.5, u = qx * rc + qy * rs, v = -qx * rs + qy * rc, d = Math.hypot(u, v / q.flat) / f;
        if (d < q.in || d > q.out || (v > 0) !== front) continue;
        if (!front && Math.hypot(qx, qy) < R) continue;
        if (q.thin && d > q.in + 1.2 && d < q.out - 1.2) continue;
        const band = d - q.in;
        if (q.junk) { const a = Math.atan2(v / q.flat, u) + t * 0.25, cell = h3(Math.floor(a * d * 0.9 / Math.max(0.6, f) * f), Math.floor(band * 1.5), 5, i); if (cell < 0.2) continue;
          px(c, cell > 0.88 ? '#8a93a8' : band < 1.3 ? Lk.ring[0] : band < 2.6 ? Lk.ring[1] : Lk.ring[2], cx + x, cy + y, 1, 1); }
        else px(c, Lk.ring[band < (q.out - q.in) / 2 ? 0 : 2], cx + x, cy + y, 1, 1);
      }
    };
    // moons on their own little orbits: behind the ball for the far half of the trip
    const moons = front => {
      if (P.moons) P.moons.forEach(([dist, a, r], k) => { const A = a + t * 0.35 + k, s = Math.sin(A); if ((s > 0) !== front) return; ball(c, cx + Math.round(Math.cos(A) * dist * f), cy + Math.round(s * dist * f * 0.4 - 1.5 * f), Math.max(1, r * f), lv, '#d0d8e8', '#9098a8', '#3a4252'); });
      if (P.redMoon) { const [dist, a, r] = P.redMoon, A = a + t * 0.28, s = Math.sin(A); if ((s > 0) === front) ball(c, cx + Math.round(Math.cos(A) * dist * f), cy + Math.round(s * dist * f * 0.45), Math.max(1, r * f), lv, '#f08a5a', '#c85a3a', '#3a1418'); }
    };
    ring(false); moons(false);
    const limb = Math.max(0.68, (1 - 1.3 / R) ** 2); // a bright rim one pixel or so wide, at any size
    for (let dy = -Ri; dy <= Ri; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
      const qx = (dx + 0.5) / R, qy = (dy + 0.5) / R, q2 = qx * qx + qy * qy; if (q2 > 1) continue;
      const qz = Math.sqrt(1 - q2), X = qx * cs + qz * sn, Z = qz * cs - qx * sn;
      let [col, glow, lo, face] = surf(i, P, Lk, X, qy, Z, t), lit = qx * lx + qy * ly + qz * lz;
      if (face) { const fx = face[0] * cs - face[2] * sn, fz = face[0] * sn + face[2] * cs, sh = fx * lx + face[1] * ly + fz * lz; col = sh > 0.45 ? Lk.bands[0] : sh > -0.05 ? Lk.bands[1] : Lk.bands[2]; lit = 0.3 + sh * 0.6; }
      else if (lo != null) lit = Math.max(lit, lo);
      if ((lit + 0.12) * 4 < BY[(dy + 64) & 3][(dx + 64) & 3]) { if (!glow) col = mixc(col, Lk.night, 0.72); }
      else if (q2 > limb && lit > 0.35) col = Lk.limb;
      if (P.kind === 'dying' && q2 > limb * 0.85 && lit > 0) col = Lk.limb;
      px(c, col, cx + dx, cy + dy, 1, 1);
    }
    ring(true); moons(true);
    if (P.debris) for (let n = 0; n < 9; n++) { const a = n * 0.7 + h3(n, 3, 1, 1) * 2 + t * 0.15, dd = R + (2 + h3(n, 4, 1, 1) * 3) * Math.max(1, f * 0.8); px(c, n % 3 ? '#a09888' : '#e8e8e8', cx + Math.round(Math.cos(a) * dd), cy + Math.round(Math.sin(a) * dd * 0.6), 1, 1); }
  }
  const SUNPAL = ['#8a2a08', '#b84010', '#e0601a', '#ff8a28', '#ffaa38', '#ffcc50', '#ffe890', '#fff8d8'];
  let shown = []; // the planets as drawn this frame, for taps

  function draw(c, S, t, pad, cw, sel) {
    const N = E.D.planets.length, L = -pad, now = performance.now() / 1000;
    // f = how many 60ths of a second this frame took, so it turns and eases at the same speed on a 60 Hz or 120 Hz screen
    const f = Math.min(6, Math.max(0.2, ((now - (V.frameT || now - 1 / 60)) * 60))); V.frameT = now;
    sc = Math.min((cw / 2 - 6) / 96, 1.1); settle(f);
    // left alone it turns slowly; a flick keeps it spinning for a moment
    if (!V.drag) { if (Math.abs(V.vel) > 0.0005) { V.yaw += V.vel * f; V.vel *= Math.pow(0.94, f); } else if (now - V.idle > 2.5 && V.z < 1.05) V.yaw += 0.0007 * f; }
    // deep space and stars
    px(c, '#05060f', L, 0, cw, H);
    for (let k = 0; k < 90; k++) { const h = hash(k * 31 + 5), x = L + (h % cw), y = (h >>> 9) % H, tw = Math.sin(t * (1 + (h % 7) * 0.3) + k) > 0.6; px(c, tw ? '#ffffff' : ['#6a7088', '#a8b0c8', '#4a5068'][(h >>> 3) % 3], x, y, 1, 1); }
    const pick = sel !== null && sel !== undefined, rs = E.routes(S), lanes = wantLanes(S);
    const dust = DUST.map(o => ({ o, q: proj(o.p) })).sort((a, b) => a.q.d - b.q.d);
    const orbits = []; for (let i = 0; i < N; i++) { if (!seen(S, i)) continue; const r = Math.hypot(P3(i)[0], P3(i)[1]), z = P3(i)[2]; const ON = Math.round(72 * Math.sqrt(V.z)); for (let k = 0; k < ON; k++) { const a = k / ON * Math.PI * 2; orbits.push({ i, q: proj([Math.cos(a) * r, Math.sin(a) * r, z]) }); } }
    const laneArcs = lanes.map(l => ({ l, pts: arc(l.p, l.q) })), routeArcs = rs.map(r => ({ r, pts: arc(r.p, r.q, 24) }));
    const order = Array.from({ length: N }, (_, i) => ({ i, q: proj(P3(i)) })).sort((a, b) => a.q.d - b.q.d);
    const sun = proj([0, 0, 0]), SR = Math.round(11 * sc * V.z);
    shown = [];
    // everything is drawn twice over: first what lies behind the sun, then the sun, then what lies in front of it
    for (const front of [false, true]) {
      const side = d => (d >= sun.d) === front;
      for (const { o, q } of dust) { if (!side(q.d)) continue; c.globalAlpha = 0.35 + 0.35 * Math.min(1, Math.max(0, (q.d + 90) / 180)); px(c, o.c, Math.round(q.x), Math.round(q.y), q.k > 1.15 ? 2 : 1, 1); }
      for (const { i, q } of orbits) { if (!side(q.d)) continue; c.globalAlpha = sel === i ? 0.45 : 0.14; px(c, sel === i ? '#ffffff' : '#8a93c8', Math.round(q.x), Math.round(q.y), 1, 1); }
      c.globalAlpha = 1;
      // the lanes: goods wanted (dotted), then your routes on top
      for (const { l, pts } of laneArcs) {
        const on = pick && (l.p === sel || l.q === sel), col = !pick ? '#5fd35f' : l.p === sel ? '#5fd35f' : '#4fd6e8';
        path(c, pts, col, true, on ? 0.95 : pick ? 0.1 : 0.55, 0, side);
      }
      routeArcs.forEach(({ r, pts }, i) => {
        const on = !pick || r.p === sel || r.q === sel;
        path(c, pts, '#ff8a3c', false, on ? 1 : 0.15, '#b04a1c', side);
        if (on && E.routeState(S, r) === 'ok') for (let k = 0; k < 2; k++) { const u = ((t * 0.18 + i * 0.37 + k * 0.5) % 1), q = pts[Math.min(pts.length - 1, Math.floor(u * (pts.length - 1)))]; if (!side(q.d)) continue; px(c, '#ffffff', Math.round(q.x) - 1, Math.round(q.y) - 1, 2, 2); px(c, '#ffd34d', Math.round(q.x), Math.round(q.y), 1, 1); }
      });
      // the planets, back to front, bigger when nearer
      for (const { i, q } of order) {
        if (!side(q.d)) continue;
        const s = Math.max(9, Math.round(15 * q.k * Math.pow(V.z, 0.7))), x = Math.round(q.x - s / 2), y = Math.round(q.y - s / 2), known = seen(S, i);
        const lit = !pick || i === sel || lanes.some(l => (l.p === sel && l.q === i) || (l.q === sel && l.p === i)) || rs.some(r => (r.p === sel && r.q === i) || (r.q === sel && r.p === i));
        c.globalAlpha = lit ? 1 : 0.35;
        if (known) { // lit from where the sun really is (towards it on screen, and nearer or further than it)
          let lx = (sun.x - q.x) / (sc * V.z), ly = (sun.y - q.y) / (sc * V.z), lz = (sun.d - q.d) * 0.8; const ln = Math.hypot(lx, ly, lz) || 1;
          planet(c, i, q.x, q.y, s / 15 * 0.9, [lx / ln, ly / ln, lz / ln], t);
        }
        else { // not found yet: a dark planet with a question mark on it
          const cx = Math.round(q.x), cy = Math.round(q.y), R = Math.round(s * 0.45);
          disc(c, cx, cy, R, '#3a3f5c'); disc(c, cx, cy, R - 1, '#1c1f30'); disc(c, cx - Math.round(R * 0.3), cy - Math.round(R * 0.3), Math.round(R * 0.45), '#262a40');
          px(c, '#4a5070', cx - R + 2, cy - 1, 1, 2); drawText(c, '?', cx - 1, cy - 2, '#8a93c8', null);
        }
        c.globalAlpha = 1;
        if (i === sel) { const r = Math.round(s * 0.75) + (Math.floor(t * 3) % 2); px(c, '#ffffff', Math.round(q.x) - r, Math.round(q.y) - r, 2, 1); px(c, '#ffffff', Math.round(q.x) + r - 1, Math.round(q.y) - r, 2, 1); px(c, '#ffffff', Math.round(q.x) - r, Math.round(q.y) + r, 2, 1); px(c, '#ffffff', Math.round(q.x) + r - 1, Math.round(q.y) + r, 2, 1); }
        if (i === S.at) { px(c, '#4fd6e8', Math.round(q.x) - 1, y - 6, 3, 3); px(c, '#ffffff', Math.round(q.x), y - 5, 1, 1); } // your station
        // a planet behind the sun is hidden by it: it can't be tapped or named there
        const hid = !front && Math.hypot(q.x - sun.x, q.y - sun.y) + s * 0.3 < SR;
        if (!hid) shown.push({ i, x: q.x, y: q.y, r: Math.max(7, s * 0.6), d: q.d, known, lit, s, behind: !front && Math.hypot(q.x - sun.x, q.y - sun.y) < SR + s * 0.5 });
      }
      if (!front) { // the sun: a soft glow, then a solid ball that covers whatever is behind it (see paintSun)
        const ext = SR + 16, skey = Math.floor(t * 12) + ':' + SR;
        if (!SPR.sun || SPR.sun.key !== skey) { const pb = pbFor('sun', ext * 2 + 1); paintSun(pb, ext, ext, SR, Math.floor(t * 12) / 12); SPR.sun = { key: skey, cv: pb.done() }; }
        c.drawImage(SPR.sun.cv, Math.round(sun.x) - ext, Math.round(sun.y) - ext);
      }
    }
    // names: the picked planet and its partners always; otherwise every known planet, nearest first, where there is room
    const boxes = shown.map(p => [p.x - p.s * 0.55, p.y - p.s * 0.55 - 1, p.s * 1.1 - 2, p.i]).concat([[sun.x - SR, sun.y - SR, SR * 2, -1]]);
    for (const p of shown.slice().sort((a, b) => b.d - a.d)) {
      if (!p.known || (pick && !p.lit) || p.behind || p.x < L - 2 || p.x > W + pad + 2 || p.y < 14 || p.y > H - 4) continue;
      const nm = nameOf(p.i), w = textWidth(nm), x = Math.round(Math.max(L + 1, Math.min(W + pad - w - 1, p.x - w / 2))), y = Math.round(p.y + p.s * 0.6 + 2);
      if (y < 18 || y > H - 8) continue; // keep clear of the key up top
      if (p.i !== sel && boxes.some(b => b[3] !== p.i && x < b[0] + b[2] + 2 && x + w + 2 > b[0] && y < b[1] + (b.length > 3 ? b[2] : 7) && y + 7 > b[1])) continue;
      boxes.push([x, y, w]); drawText(c, nm, x, y, p.i === sel ? '#ffffff' : p.i === S.at ? '#9ff4ff' : '#a8b0c8', '#05060f');
    }
    // the key along the bottom
    // the key, up top under the hint, where notices along the bottom can't cover it
    px(c, '#ff8a3c', 22, 13, 7, 1); drawText(c, 'YOUR ROUTES', 31, 11, '#ff8a3c', null);
    for (let k = 0; k < 7; k += 2) px(c, '#5fd35f', 82 + k, 13, 1, 1); drawText(c, 'GOODS WANTED', 91, 11, '#5fd35f', null);
    const hint = pick ? 'TAP SPACE TO LET GO' : 'DRAG TO SPIN - TAP A PLANET';
    drawText(c, hint, 80 - Math.round(textWidth(hint) / 2), 3, '#6a7088', null);
  }
  // dragging spins it (sideways) and tips it (up and down); a press that hardly moved is a tap
  // the camera: it looks at V.T (a spot in the disk, always in the middle of the picture, and what it all turns round)
  // from zoom V.z. Zooming sets where it is headed (Tt, zt) and the camera eases there every frame, so it never jumps.
  // Zooming in heads for the spot under your finger or mouse; zooming out always heads back to the whole galaxy.
  const ZMAX = 4;
  function diskAt(mx, my, T, z) { // the spot in the disk under a point on screen, for a camera at T and zoom z
    const s = sc * z, a = (mx - CX) / s, b = (my - CY) / s, sp = Math.sin(V.pitch), cp = Math.cos(V.pitch);
    const Y = b / Math.max(0.1, sp + b * cp / 320), k = 1 / (1 - Y * cp / 320), X = a / k, cy = Math.cos(V.yaw), sy = Math.sin(V.yaw);
    return [T[0] + X * cy + Y * sy, T[1] - X * sy + Y * cy];
  }
  function zoomBy(mx, my, f) {
    const nz = Math.max(1, Math.min(ZMAX, V.zt * f)); if (nz === V.zt) return;
    if (nz > V.zt) { const P = diskAt(mx, my, V.Tt, V.zt), r = V.zt / nz; V.Tt = [P[0] + (V.Tt[0] - P[0]) * r, P[1] + (V.Tt[1] - P[1]) * r, 0]; } // the spot under the finger stays put
    else { const g = V.zt > 1 ? (nz - 1) / (V.zt - 1) : 0; V.Tt = V.Tt.map(v => v * g); } // heading home: the sun back in the middle at the overview
    const r = Math.hypot(V.Tt[0], V.Tt[1]); if (r > 100) V.Tt = [V.Tt[0] * 100 / r, V.Tt[1] * 100 / r, 0];
    V.zt = nz; V.idle = performance.now() / 1000;
  }
  function settle(f = 1) { // each frame the camera eases towards where it is headed (f: the frame's length in 60ths of a second)
    const e = 1 - Math.pow(0.8, f);
    V.z += (V.zt - V.z) * e; if (Math.abs(V.zt - V.z) < 0.001) V.z = V.zt;
    V.T = V.T.map((v, k) => v + (V.Tt[k] - v) * e);
  }
  // one finger (or the mouse) drags to spin it round and tip it; two fingers pinch to zoom and slide to move about;
  // a press that hardly moved is a tap
  const fingers = new Map();
  const mid = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(4, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  function down(x, y, id = 0) {
    fingers.set(id, { x, y }); V.vel = 0;
    if (fingers.size === 2) { const m = mid(); V.pinch = { d0: m.d, z0: V.z, x: m.x, y: m.y }; if (V.drag) V.drag.moved = true; }
    else if (fingers.size === 1) V.drag = { x0: x, y0: y, x, y, moved: false };
  }
  function move(x, y, id = 0) {
    const f = fingers.get(id); if (!f) return; f.x = x; f.y = y;
    if (V.pinch && fingers.size >= 2) { const m = mid(); zoomBy(m.x, m.y, m.d / V.pinch.d0); V.pinch.d0 = m.d; return; }
    const g = V.drag; if (!g) return;
    if (!g.moved && Math.abs(x - g.x0) + Math.abs(y - g.y0) > 3) g.moved = true;
    if (g.moved) { const dyaw = (x - g.x) * 0.03 / Math.sqrt(V.z); V.yaw += dyaw; V.vel = dyaw; V.pitch = Math.max(0.12, Math.min(1.45, V.pitch + (y - g.y) * 0.015 / Math.sqrt(V.z))); g.x = x; g.y = y; V.idle = performance.now() / 1000; }
  }
  function up(x, y, id = 0) {
    if (!fingers.delete(id)) return null;
    V.idle = performance.now() / 1000;
    if (V.pinch) { if (fingers.size < 2) { V.pinch = null; const [r] = [...fingers.values()]; V.drag = r ? { x0: r.x, y0: r.y, x: r.x, y: r.y, moved: true } : null; V.vel = 0; } return null; }
    const g = V.drag; V.drag = null; if (!g || g.moved) return null;
    let best = null, bd = 1e9; for (const p of shown) { const d = Math.hypot(p.x - x, p.y - y); if (d < p.r + 3 && d < bd) { bd = d; best = p.i; } }
    return { tap: best };
  }
  // the mouse wheel zooms in and out where the mouse is
  function wheel(x, y, dy) { zoomBy(x, y, Math.exp(-dy * 0.0015)); }
  function nudge(dy, dp) { V.yaw += dy; V.pitch = Math.max(0.12, Math.min(1.45, V.pitch + dp)); V.vel = 0; V.idle = performance.now() / 1000; }
  return { paintPlanet: planetRaw, draw, down, move, up, wheel, nudge, zoom: () => V.z, spots: () => shown, dragging: () => !!(V.drag && V.drag.moved) };
})();
