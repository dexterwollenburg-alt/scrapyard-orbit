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
  const V = { yaw: 0.7, pitch: 0.62, vel: 0, drag: null, last: 0, idle: -10 };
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
    const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), x = p[0] * cy - p[1] * sy, y = p[0] * sy + p[1] * cy, z = p[2];
    const sp = Math.sin(V.pitch), cp = Math.cos(V.pitch), d = y * cp + z * sp, k = 1 / (1 - d / 320);
    return { x: CX + x * sc * k, y: CY + (y * sp - z * cp) * sc * k, d, k };
  }
  // a lane: an arc lifted over the disk from a to b, as a list of screen points
  function arc(a, b, n = 18) {
    const A = P3(a), B = P3(b), lift = 6 + Math.hypot(A[0] - B[0], A[1] - B[1]) * 0.18, M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2 + lift];
    return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return proj([v * v * A[0] + 2 * v * u * M[0] + u * u * B[0], v * v * A[1] + 2 * v * u * M[1] + u * u * B[1], v * v * A[2] + 2 * v * u * M[2] + u * u * B[2]]); });
  }
  function line(c, x0, y0, x1, y1, col, dash) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, k = 0;
    for (;;) { if (!dash || (k++ >> 1) % 2 === 0) px(c, col, x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function path(c, pts, col, dash, a = 1, thick = 0) { c.globalAlpha = a; for (let i = 1; i < pts.length; i++) { line(c, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, col, dash); if (thick) line(c, pts[i - 1].x, pts[i - 1].y + 1, pts[i].x, pts[i].y + 1, thick, dash); } c.globalAlpha = 1; }
  // the lanes where goods are wanted: a planet's own good sells for double at each known planet that wants it
  function wantLanes(S) {
    const N = E.D.planets.length, out = [];
    for (let p = 0; p < N; p++) { if (!seen(S, p)) continue; const g = E.ownGood(p); for (let q = 0; q < N; q++) if (q !== p && seen(S, q) && E.wantsAt(q).includes(g)) out.push({ p, q, g }); }
    return out;
  }
  let shown = []; // the planets as drawn this frame, for taps

  function draw(c, S, t, pad, cw, sel) {
    const N = E.D.planets.length, L = -pad, now = performance.now() / 1000;
    sc = Math.min((cw / 2 - 6) / 96, 1.1);
    // left alone it turns slowly; a flick keeps it spinning for a moment
    if (!V.drag) { if (Math.abs(V.vel) > 0.0005) { V.yaw += V.vel; V.vel *= 0.94; } else if (now - V.idle > 2.5) V.yaw += 0.0025; }
    // deep space and stars
    px(c, '#05060f', L, 0, cw, H);
    for (let k = 0; k < 90; k++) { const h = hash(k * 31 + 5), x = L + (h % cw), y = (h >>> 9) % H, tw = Math.sin(t * (1 + (h % 7) * 0.3) + k) > 0.6; px(c, tw ? '#ffffff' : ['#6a7088', '#a8b0c8', '#4a5068'][(h >>> 3) % 3], x, y, 1, 1); }
    // the star dust in the disk, back to front
    const dust = DUST.map(o => ({ o, q: proj(o.p) })).sort((a, b) => a.q.d - b.q.d);
    for (const { o, q } of dust) { c.globalAlpha = 0.35 + 0.35 * Math.min(1, Math.max(0, (q.d + 90) / 180)); px(c, o.c, Math.round(q.x), Math.round(q.y), q.k > 1.15 ? 2 : 1, 1); }
    c.globalAlpha = 1;
    // the sun
    const sun = proj([0, 0, 0]); for (let r = 9; r > 0; r -= 3) { c.globalAlpha = 0.12 + (9 - r) * 0.05; px(c, '#ffb040', Math.round(sun.x - r), Math.round(sun.y - r * 0.8), r * 2, Math.round(r * 1.6)); } c.globalAlpha = 1;
    px(c, '#ffe070', Math.round(sun.x - 2), Math.round(sun.y - 2), 4, 4); px(c, '#ffffff', Math.round(sun.x - 1), Math.round(sun.y - 1), 2, 2);
    // orbits of the planets you know
    for (let i = 0; i < N; i++) { if (!seen(S, i)) continue; const r = Math.hypot(P3(i)[0], P3(i)[1]), z = P3(i)[2]; c.globalAlpha = sel === i ? 0.45 : 0.14;
      for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, q = proj([Math.cos(a) * r, Math.sin(a) * r, z]); px(c, sel === i ? '#ffffff' : '#8a93c8', Math.round(q.x), Math.round(q.y), 1, 1); } }
    c.globalAlpha = 1;
    // the lanes: goods wanted (dotted), then your routes on top
    const pick = sel !== null && sel !== undefined;
    for (const l of wantLanes(S)) {
      const on = pick && (l.p === sel || l.q === sel), col = !pick ? '#5fd35f' : l.p === sel ? '#5fd35f' : '#4fd6e8';
      path(c, arc(l.p, l.q), col, true, on ? 0.9 : pick ? 0.08 : 0.28);
    }
    const rs = E.routes(S);
    rs.forEach((r, i) => {
      const on = !pick || r.p === sel || r.q === sel, pts = arc(r.p, r.q, 24);
      path(c, pts, '#ff8a3c', false, on ? 1 : 0.15, '#b04a1c');
      if (on && E.routeState(S, r) === 'ok') for (let k = 0; k < 2; k++) { const u = ((t * 0.18 + i * 0.37 + k * 0.5) % 1), q = pts[Math.min(pts.length - 1, Math.floor(u * (pts.length - 1)))]; px(c, '#ffffff', Math.round(q.x) - 1, Math.round(q.y) - 1, 2, 2); px(c, '#ffd34d', Math.round(q.x), Math.round(q.y), 1, 1); }
    });
    // the planets, back to front, bigger when nearer
    const order = Array.from({ length: N }, (_, i) => ({ i, q: proj(P3(i)) })).sort((a, b) => a.q.d - b.q.d);
    shown = [];
    for (const { i, q } of order) {
      const s = Math.max(9, Math.round(15 * q.k)), x = Math.round(q.x - s / 2), y = Math.round(q.y - s / 2), known = seen(S, i);
      const lit = !pick || i === sel || wantLanes(S).some(l => (l.p === sel && l.q === i) || (l.q === sel && l.p === i)) || rs.some(r => (r.p === sel && r.q === i) || (r.q === sel && r.p === i));
      c.globalAlpha = lit ? 1 : 0.35;
      if (known) { const prev = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(Galaxy.icon(i), x - Math.round(s * 0.2), y - Math.round(s * 0.2), Math.round(s * 1.4), Math.round(s * 1.4)); c.imageSmoothingEnabled = prev; }
      else { px(c, '#1a1c2a', x + 2, y + 2, s - 4, s - 4); px(c, '#2a2e44', x + 3, y + 3, s - 6, 1); drawText(c, '?', Math.round(q.x - 1), Math.round(q.y - 2), '#5a6088', null); }
      c.globalAlpha = 1;
      if (i === sel) { const r = Math.round(s * 0.75) + (Math.floor(t * 3) % 2); px(c, '#ffffff', Math.round(q.x) - r, Math.round(q.y) - r, 2, 1); px(c, '#ffffff', Math.round(q.x) + r - 1, Math.round(q.y) - r, 2, 1); px(c, '#ffffff', Math.round(q.x) - r, Math.round(q.y) + r, 2, 1); px(c, '#ffffff', Math.round(q.x) + r - 1, Math.round(q.y) + r, 2, 1); }
      if (i === S.at) { px(c, '#4fd6e8', Math.round(q.x) - 1, y - 6, 3, 3); px(c, '#ffffff', Math.round(q.x), y - 5, 1, 1); } // your station
      shown.push({ i, x: q.x, y: q.y, r: Math.max(7, s * 0.6), d: q.d, known, lit, s });
    }
    // names: the picked planet and its partners always; otherwise every known planet, nearest first, where there is room
    const boxes = shown.map(p => [p.x - p.s * 0.55, p.y - p.s * 0.55 - 1, p.s * 1.1 - 2, p.i]);
    for (const p of shown.slice().sort((a, b) => b.d - a.d)) {
      if (!p.known || (pick && !p.lit)) continue;
      const nm = nameOf(p.i), w = textWidth(nm), x = Math.round(Math.max(L + 1, Math.min(W + pad - w - 1, p.x - w / 2))), y = Math.round(p.y + p.s * 0.6 + 2);
      if (p.i !== sel && boxes.some(b => b[3] !== p.i && x < b[0] + b[2] + 2 && x + w + 2 > b[0] && y < b[1] + (b.length > 3 ? b[2] : 7) && y + 7 > b[1])) continue;
      boxes.push([x, y, w]); drawText(c, nm, x, y, p.i === sel ? '#ffffff' : p.i === S.at ? '#9ff4ff' : '#a8b0c8', '#05060f');
    }
    // the key along the bottom
    px(c, '#ff8a3c', 4, 192, 7, 1); drawText(c, 'YOUR ROUTES', 13, 190, '#ff8a3c', null);
    for (let k = 0; k < 7; k += 2) px(c, '#5fd35f', 70 + k, 192, 1, 1); drawText(c, 'GOODS WANTED', 79, 190, '#5fd35f', null);
    const hint = pick ? 'TAP SPACE TO LET GO' : 'DRAG TO SPIN - TAP A PLANET';
    drawText(c, hint, 80 - Math.round(textWidth(hint) / 2), 3, '#6a7088', null);
  }
  // dragging spins it (sideways) and tips it (up and down); a press that hardly moved is a tap
  function down(x, y) { V.drag = { x0: x, y0: y, x, y, moved: false }; V.vel = 0; }
  function move(x, y) {
    const g = V.drag; if (!g) return;
    if (!g.moved && Math.abs(x - g.x0) + Math.abs(y - g.y0) > 3) g.moved = true;
    if (g.moved) { const dyaw = (x - g.x) * 0.03; V.yaw += dyaw; V.vel = dyaw; V.pitch = Math.max(0.12, Math.min(1.45, V.pitch + (y - g.y) * 0.015)); g.x = x; g.y = y; V.idle = performance.now() / 1000; }
  }
  function up(x, y) {
    const g = V.drag; V.drag = null; V.idle = performance.now() / 1000; if (!g || g.moved) return null;
    let best = null, bd = 1e9; for (const p of shown) { const d = Math.hypot(p.x - x, p.y - y); if (d < p.r + 3 && d < bd) { bd = d; best = p.i; } }
    return { tap: best };
  }
  function nudge(dy, dp) { V.yaw += dy; V.pitch = Math.max(0.12, Math.min(1.45, V.pitch + dp)); V.vel = 0; V.idle = performance.now() / 1000; }
  return { draw, down, move, up, nudge, spots: () => shown, dragging: () => !!(V.drag && V.drag.moved) };
})();
