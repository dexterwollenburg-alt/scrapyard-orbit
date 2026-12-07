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
  const V = { T: [0, 0, 0], zt: 1, za: null, zoomed: 0, yaw: 0.7, pitch: 0.62, vel: 0, drag: null, last: 0, idle: -10, z: 1, ox: 0, oy: 0, pinch: null };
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
    return { x: CX + V.ox + x * sc * k * V.z, y: CY + V.oy + (y * sp - z * cp) * sc * k * V.z, d, k };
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
  const SUNPAL = ['#8a2a08', '#b84010', '#e0601a', '#ff8a28', '#ffaa38', '#ffcc50', '#ffe890', '#fff8d8'];
  let shown = []; // the planets as drawn this frame, for taps

  function draw(c, S, t, pad, cw, sel) {
    const N = E.D.planets.length, L = -pad, now = performance.now() / 1000;
    sc = Math.min((cw / 2 - 6) / 96, 1.1); settle();
    // left alone it turns slowly; a flick keeps it spinning for a moment
    if (!V.drag) { if (Math.abs(V.vel) > 0.0005) { V.yaw += V.vel; V.vel *= 0.94; } else if (now - V.idle > 2.5 && V.z < 1.05) V.yaw += 0.0007; }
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
        if (known) { const prev = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(Galaxy.icon(i), x - Math.round(s * 0.2), y - Math.round(s * 0.2), Math.round(s * 1.4), Math.round(s * 1.4)); c.imageSmoothingEnabled = prev; }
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
      if (!front) { // the sun: a soft glow, then a solid ball that covers whatever is behind it
        const sx = Math.round(sun.x), sy = Math.round(sun.y), fl = Math.sin(t * 2) * 0.04;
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
  // zoom: z from 1 (whole galaxy) to ZMAX, around a point on screen; (ox, oy) shifts the picture so that point stays put
  const ZMAX = 4;
  // the pivot (what it all turns round) is V.T, a spot in the disk, drawn at the middle of the picture plus (ox, oy).
  // Zooming moves the pivot to the spot under your finger or mouse, so spinning turns round what you zoomed into;
  // then that spot glides to the middle of the picture. Zoomed right out, the pivot goes back to the sun.
  function pivotTo(mx, my) {
    const s = sc * V.z, a = (mx - CX - V.ox) / s, b = (my - CY - V.oy) / s, sp = Math.sin(V.pitch), cp = Math.cos(V.pitch);
    const Y = b / (sp + b * cp / 320), k = 1 / (1 - Y * cp / 320), X = a / k, cy = Math.cos(V.yaw), sy = Math.sin(V.yaw);
    let tx = V.T[0] + X * cy + Y * sy, ty = V.T[1] - X * sy + Y * cy; const r = Math.hypot(tx, ty); if (r > 100) { tx *= 100 / r; ty *= 100 / r; }
    V.T = [tx, ty, 0]; V.ox = mx - CX; V.oy = my - CY;
  }
  // each frame: the wheel's zoom eases in, held to the spot under the mouse; once you stop zooming for a moment the
  // pivot drifts gently to the middle, and zoomed right out it slides back to the sun
  function settle() {
    const now = performance.now() / 1000;
    if (V.za) { const dz = V.zt - V.z; if (Math.abs(dz) < 0.002) { zoomAt(V.za[0], V.za[1], V.zt); V.za = null; } else zoomAt(V.za[0], V.za[1], V.z + dz * 0.25); V.zoomed = now; return; }
    if (V.pinch || V.drag || now - V.zoomed < 0.7) return;
    V.ox *= 0.94; V.oy *= 0.94; if (Math.abs(V.ox) < 0.05) V.ox = 0; if (Math.abs(V.oy) < 0.05) V.oy = 0;
    if (V.z < 1.05) { V.T = V.T.map(v => v * 0.9); }
  }
  function zoomAt(mx, my, z) {
    z = Math.max(1, Math.min(ZMAX, z));
    if (z >= V.z) pivotTo(mx, my); // zooming in: towards the spot under your finger or mouse
    else { // zooming out: always back towards the whole galaxy, the sun in the middle; the pivot heads home as the zoom drops
      const f = V.z > 1 ? (z - 1) / (V.z - 1) : 0; V.T = V.T.map(v => v * f); V.ox *= f; V.oy *= f;
    }
    V.z = z; V.idle = performance.now() / 1000;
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
    if (V.pinch && fingers.size >= 2) { const m = mid(); V.za = null; zoomAt(m.x, m.y, V.pinch.z0 * m.d / V.pinch.d0); V.zoomed = performance.now() / 1000; V.ox += m.x - V.pinch.x; V.oy += m.y - V.pinch.y; V.pinch.x = m.x; V.pinch.y = m.y; return; }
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
  function wheel(x, y, dy) { V.zt = Math.max(1, Math.min(ZMAX, (V.za ? V.zt : V.z) * Math.exp(-dy * 0.0015))); V.za = [x, y]; V.zoomed = performance.now() / 1000; }
  function nudge(dy, dp) { V.yaw += dy; V.pitch = Math.max(0.12, Math.min(1.45, V.pitch + dp)); V.vel = 0; V.idle = performance.now() / 1000; }
  return { draw, down, move, up, wheel, nudge, zoom: () => V.z, spots: () => shown, dragging: () => !!(V.drag && V.drag.moved) };
})();
