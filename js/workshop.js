// Scrapyard Orbit - the workshop (Yard, Workshop): fills the big picture. A busy workshop deep in the station. Up top: a
// crane on the ceiling beam, a long window onto a ship's frame being built outside, wall screens, and a catwalk with a welder
// and someone walking it with a clipboard. Below, everything stands on one lit floor: a robot arm welding a hull section on
// its cradle, gas bottles and a stamping press, a console desk with an operator and a hologram, shelves of parts bins on the
// wall, crates and barrels, a worker carrying a crate and a repair drone floating about.
// Your crafting benches are not things in the room: they are slots laid over the bottom of the picture (one per bench, up
// to 16), each with what it is making and a bar. A free slot blinks +; the dim slot after the last shows where the next
// Work Bay would add one. Tap a slot to pick it (the list below shows it).
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const ShopView = (() => {
  const W = 160, H = 200, TOP = 16, CAT = 46, FLOOR = 128; // the catwalk and the floor line (things stand on y = FLOOR)
  let hits = [];
  const BOX = ['#8a6a3a', '#5a6b7a', '#3e6b8a', '#7a4a3a', '#5a7a3a', '#8a7a3a'];

  // a cargo crate standing with its bottom on y: frame, planks or an X brace, and a stencilled label
  function crate(P, x, y, w, h, col, kind) {
    P('#0b0d1a', x - 1, y - h - 1, w + 2, h + 1); P(col, x, y - h, w, h);
    P('#ffffff33', x, y - h, w, 1); P('#00000055', x, y - 1, w, 1); P('#00000044', x, y - h, 1, h); P('#00000044', x + w - 1, y - h, 1, h);
    if (kind === 'x' && w > 6 && h > 6) for (let k = 1; k < Math.min(w, h) - 1; k++) { P('#00000044', x + Math.round(k * (w - 1) / (h - 1 || 1)), y - h + k); P('#00000044', x + w - 1 - Math.round(k * (w - 1) / (h - 1 || 1)), y - h + k); }
    else for (let yy = y - h + 3; yy < y - 1; yy += 3) P('#00000033', x + 1, yy, w - 2, 1);
    if (w >= 6 && h >= 5) { P('#e8e0c8', x + 2, y - h + 2, Math.min(4, w - 4), 2); P('#0b0d1a', x + 2, y - h + 3, Math.min(3, w - 4), 1); }
  }
  // a drum standing on y, with ribs and a hazard mark
  function barrel(P, x, y, col) {
    P('#0b0d1a', x - 1, y - 13, 9, 13); P(col, x, y - 12, 7, 12); P('#ffffff44', x + 1, y - 12, 1, 12); P('#00000044', x + 5, y - 12, 2, 12);
    P('#c9d1e0', x, y - 13, 7, 1); P('#00000055', x, y - 9, 7, 1); P('#00000055', x, y - 4, 7, 1);
    P('#f0c020', x + 2, y - 8, 3, 3); P('#0b0d1a', x + 3, y - 7, 1, 1);
  }

  // ---- the room: drawn once per width ----
  let bg = null, bgKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => px(g, c, x + pad, y, w, h);
    let r = 4242; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const L = -pad, R = W + pad;
    // the back wall: steel panels with rivets
    P('#141927', L, 0, cw, FLOOR);
    for (let x = L - ((L % 26) + 26) % 26; x < R; x += 26) for (let y = TOP; y < FLOOR; y += 24) {
      P(rnd() < 0.15 ? '#191f30' : '#1b2133', x + 1, y + 1, 24, 22); P('#232a40', x + 1, y + 1, 24, 1); P('#10141f', x + 1, y + 22, 24, 1);
      P('#2c3550', x + 3, y + 3); P('#2c3550', x + 22, y + 3); P('#2c3550', x + 3, y + 20); P('#2c3550', x + 22, y + 20);
    }
    // the ceiling: an I-beam for the crane, pipes, chains
    P('#0d1019', L, TOP, cw, 4); P('#3b4252', L, TOP + 4, cw, 3); P('#6b7387', L, TOP + 4, cw, 1); P('#262d42', L, TOP + 7, cw, 1);
    P('#2a2f3d', L, TOP + 10, cw, 2); P('#4a5266', L, TOP + 10, cw, 1); P('#3e6b8a', L, TOP + 13, cw, 2); P('#5f8fb0', L, TOP + 13, cw, 1);
    for (let x = L + 6; x < R; x += 34) { P('#e2453c', x, TOP + 9, 3, 7); P('#ff8a7a', x, TOP + 9, 3, 1); }
    for (const cx of [40, 122]) { for (let y = TOP + 8; y < TOP + 24; y += 2) P('#6b7387', cx, y, 1, 1); P('#8a93a8', cx - 1, TOP + 24, 3, 2); P('#8a93a8', cx + 1, TOP + 26, 1, 2); }
    // a long window: stars, a planet's edge, and a ship's frame being built outside
    P('#0b0d1a', 35, 21, 90, 22); P('#050611', 36, 22, 88, 20);
    for (let k = 0; k < 40; k++) P(rnd() < 0.3 ? '#c9d1e0' : '#3b4252', 36 + Math.floor(rnd() * 88), 22 + Math.floor(rnd() * 20));
    for (let y = 0; y < 8; y++) P('#2e5a7a', 36, 34 + y, Math.round(26 - (y - 8) ** 2 * 0.35), 1);
    P('#6b7387', 52, 31, 64, 2); P('#8a93a8', 52, 31, 64, 1);
    for (let x = 54; x < 114; x += 5) { const h = 4 + Math.round(Math.sin((x - 54) / 60 * Math.PI) * 6); P('#4a5266', x, 31 - h, 1, h * 2 + 2); }
    P('#3b4252', 118, 22, 2, 20); P('#3b4252', 106, 23, 14, 1); P('#6b7387', 106, 23, 2, 5);
    for (let x = 36; x < 124; x += 22) P('#2a2f3d', x, 22, 1, 20); P('#4a5266', 35, 21, 90, 1); P('#2a2f3d', 35, 42, 90, 1);
    // wall screens on the left; a vent and gauges on the right
    P('#0b0d1a', 3, 22, 29, 17); P('#2a2f3d', 4, 23, 27, 15); P('#050611', 5, 24, 25, 13);
    P('#0b0d1a', 129, 22, 16, 16); P('#2a2f3d', 130, 23, 14, 14); P('#11151f', 131, 24, 12, 12);
    P('#0b0d1a', 147, 22, 11, 16); P('#262d42', 148, 23, 9, 14); for (const gy of [25, 31]) { P('#c9d1e0', 149, gy, 5, 4); P('#0b0d1a', 151, gy + 1, 1, 2); }
    // the catwalk: grating and a rail
    P('#0b0d1a', L, CAT, cw, 5); P('#4a5266', L, CAT, cw, 2); P('#6b7387', L, CAT, cw, 1);
    for (let x = L; x < R; x += 3) P('#2a2f3d', x, CAT + 2, 1, 3);
    P('#8a93a8', L, CAT - 8, cw, 1); for (let x = L + 2; x < R; x += 12) P('#6b7387', x, CAT - 8, 1, 8);
    // pillars down to the floor, a ladder up the middle one
    for (const x of [L + 1, 52, 106, R - 6]) {
      P('#0b0d1a', x - 1, CAT + 5, 7, FLOOR - CAT - 5); P('#3b4252', x, CAT + 5, 5, FLOOR - CAT - 5); P('#6b7387', x, CAT + 5, 1, FLOOR - CAT - 5);
      for (let y = FLOOR - 10; y < FLOOR; y += 4) { P('#f0c020', x, y, 5, 2); P('#0b0d1a', x, y + 2, 5, 2); }
    }
    for (let y = CAT + 7; y < FLOOR - 12; y += 4) P('#8a93a8', 107, y, 3, 1);
    // shelves on the wall in the right bay, bins of parts with labels
    for (const sy of [62, 76]) {
      P('#0b0d1a', 112, sy, 40, 3); P('#6b7387', 112, sy, 40, 1); P('#3b4252', 113, sy + 1, 38, 1);
      P('#4a5266', 114, sy + 3, 2, 3); P('#4a5266', 148, sy + 3, 2, 3); // brackets
      let x = 114; while (x < 148) { const w = 5 + Math.floor(rnd() * 4), h = 5 + Math.floor(rnd() * 4); if (x + w > 150) break; crate(P, x, sy, w, h, BOX[Math.floor(rnd() * BOX.length)]); x += w + 2; }
    }
    // the baseboard where wall meets floor
    P('#0b0d1a', L, FLOOR - 3, cw, 3); P('#2a2f3d', L, FLOOR - 3, cw, 1);
    // the floor: lighter plates in perspective, a lit front edge, a painted walkway
    P('#262c3e', L, FLOOR, cw, H - FLOOR); P('#4a5266', L, FLOOR, cw, 1);
    for (const y of [FLOOR + 5, FLOOR + 12, FLOOR + 21, FLOOR + 33, FLOOR + 48, FLOOR + 66]) if (y < H) P('#1d2232', L, y, cw, 1);
    for (let k = -12; k <= 12; k++) { const x0 = 80 + k * 14, x1 = 80 + k * 30; for (let y = FLOOR + 1; y < H; y++) P('#1d2232', Math.round(x0 + (x1 - x0) * (y - FLOOR) / (H - FLOOR)), y, 1, 1); }
    for (let x = L; x < R; x += 8) { P('#f0c020', x, FLOOR + 7, 4, 1); P('#8a6a20', x, FLOOR + 8, 4, 1); }
    // ---- things standing on the floor (bottoms at FLOOR) ----
    // bay 1: the robot's pedestal and a hull section on its cradle
    P('#0b0d1a', 5, 103, 13, FLOOR - 103); P('#3b4252', 6, 104, 11, FLOOR - 104); P('#6b7387', 6, 104, 11, 1); P('#f0c020', 6, FLOOR - 6, 11, 2); P('#0b0d1a', 8, FLOOR - 6, 2, 2); P('#0b0d1a', 13, FLOOR - 6, 2, 2);
    P('#0b0d1a', 23, 99, 27, 16); P('#4a5266', 24, 100, 25, 14); P('#6b7387', 24, 100, 25, 2); for (let x = 27; x < 48; x += 5) P('#2a2f3d', x, 102, 1, 12); P('#2e8a3e', 37, 104, 8, 5); P('#a6f06a', 38, 105, 3, 1);
    P('#0b0d1a', 25, 115, 4, FLOOR - 115); P('#3b4252', 26, 115, 2, FLOOR - 115); P('#0b0d1a', 44, 115, 4, FLOOR - 115); P('#3b4252', 45, 115, 2, FLOOR - 115); P('#262d42', 25, 120, 23, 2);
    // bay 2: gas bottles, then the press: two columns, a top beam, a hopper, the bed
    [[58, '#e2453c'], [63, '#2e8a3e']].forEach(([x, col]) => { P('#0b0d1a', x - 1, 101, 6, FLOOR - 101); P(col, x, 103, 4, FLOOR - 103); P('#ffffff44', x, 103, 1, FLOOR - 103); P('#8a93a8', x + 1, 100, 2, 3); P('#0b0d1a', x, 110, 4, 1); });
    P('#0b0d1a', 69, 58, 33, 7); P('#5a4a32', 70, 59, 31, 5); P('#7a6440', 70, 59, 31, 1); for (let k = 0; k < 5; k++) P('#f0c020', 71 + k * 6, 59, 3, 2);
    P('#0b0d1a', 80, 50, 11, 8); P('#6b7387', 81, 51, 9, 6); P('#8a93a8', 81, 51, 9, 1);
    for (const x of [70, 96]) { P('#0b0d1a', x - 1, 65, 6, FLOOR - 65); P('#3b4252', x, 65, 4, FLOOR - 65); P('#6b7387', x, 65, 1, FLOOR - 65); }
    P('#0b0d1a', 73, 117, 25, FLOOR - 117); P('#262d42', 74, 118, 23, FLOOR - 118); P('#4a5266', 74, 118, 23, 1);
    P('#2a2f3d', 101, 58, 2, FLOOR - 58); P('#4a5266', 101, 58, 1, FLOOR - 58); for (const gy of [72, 92]) { P('#0b0d1a', 102, gy, 5, 5); P('#c9d1e0', 103, gy + 1, 3, 3); }
    // bay 3: the console desk, its raised screen panel, a hologram projector
    P('#0b0d1a', 112, 93, 28, 15); P('#2a2f3d', 113, 94, 26, 13); P('#4a5266', 113, 94, 26, 1);
    P('#0b0d1a', 111, 107, 31, FLOOR - 107); P('#3b4252', 112, 108, 29, FLOOR - 108); P('#6b7387', 112, 108, 29, 1); P('#262d42', 112, 115, 29, FLOOR - 115);
    P('#0b0d1a', 124, 90, 5, 3); P('#4fd6e8', 125, 90, 3, 1);
    // crates and drums on the floor
    crate(P, 152, FLOOR, 7, 9, BOX[2], 'x');
    // the wider screens' sides: stacked crates and drums on the floor
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? L + 2 : W + 3, w = pad - 5; if (w < 8) continue;
      crate(P, x0, FLOOR, Math.min(14, w), 12, BOX[side < 0 ? 0 : 3], 'x');
      if (w >= 10) crate(P, x0 + 2, FLOOR - 13, Math.min(10, w - 2), 9, BOX[side < 0 ? 1 : 4]);
      if (w >= 18) barrel(P, x0 + Math.min(14, w) + 2, FLOOR, side < 0 ? '#3e6b8a' : '#7a4a3a');
    }
    return bg;
  }

  // ---- everything that moves ----
  const sparks = [];
  function spark(x, y, n, up = 1.4) { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * up, life: 12 + Math.random() * 14 }); }
  const seg = (c, x1, y1, x2, y2, col) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1))); for (let i = 0; i <= n; i++) { const k = i / n; px(c, 'k', x1 + (x2 - x1) * k - 1, y1 + (y2 - y1) * k - 1, 4, 4); } for (let i = 0; i <= n; i++) { const k = i / n; px(c, col, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 2, 2); } };
  const person = (c, x, feet, flip) => { c.save(); c.translate(Math.round(x), feet - 16); c.scale(2, 2); drawSprite(c, 'person', 0, 0, flip); c.restore(); };
  const P2 = c => (col, x, y, w = 1, h = 1) => px(c, col, x, y, w, h);
  function action(c, t, pad, cw) {
    // the crane on the ceiling beam, a hull plate swaying on its cable
    const span = W + pad * 2 - 40, cx = -pad + 20 + (Math.sin(t * 0.25) * 0.5 + 0.5) * span, sway = Math.sin(t * 1.6) * 2, hy = 34 + Math.sin(t * 0.5) * 3;
    px(c, 'k', cx - 6, TOP + 2, 12, 6); px(c, '#f08a24', cx - 5, TOP + 3, 10, 4); px(c, '#ffb060', cx - 5, TOP + 3, 10, 1); px(c, '#0b0d1a', cx - 4, TOP + 7, 2, 1); px(c, '#0b0d1a', cx + 2, TOP + 7, 2, 1);
    for (let y = TOP + 8; y < hy; y++) px(c, '#8a93a8', cx + sway * (y - TOP) / (hy - TOP), y, 1, 1);
    px(c, 'k', cx + sway - 9, hy, 18, 7); px(c, '#6b7387', cx + sway - 8, hy + 1, 16, 5); px(c, '#8a93a8', cx + sway - 8, hy + 1, 16, 1); px(c, '#e2453c', cx + sway - 1, hy - 1, 2, 2);
    // outside the window: welding flashes on the frame, a little drone
    if (Math.random() < 0.25) px(c, '#ffffff', 54 + Math.floor(Math.random() * 12) * 5, 25 + Math.floor(Math.random() * 12), 1, 1);
    { const dx = 80 + Math.sin(t * 0.7) * 30, dy = 27 + Math.sin(t * 1.3) * 4; px(c, '#c9d1e0', dx, dy, 3, 2); if (blink(t, 3)) px(c, '#e2453c', dx + 3, dy, 1, 1); }
    // wall screens: scrolling text and a radar; the vent fan; gauge needles
    for (let k = 0; k < 6; k++) { const row = Math.floor(t * 2) + k, w = 6 + ((row * 37) % 11); px(c, k === 5 && blink(t, 2) ? '#a6f06a' : '#2e8a3e', 6, 25 + k * 2, w, 1); }
    { const a2 = t * 2; px(c, '#0b2a1a', 22, 26, 7, 7); seg(c, 25, 29, 25 + Math.cos(a2) * 3, 29 + Math.sin(a2) * 3, '#2e8a3e'); px(c, '#a6f06a', 25, 29, 1, 1); }
    { const a = t * 6; for (let k = 0; k < 3; k++) { const q = a + k * 2.094; seg(c, 137, 30, 137 + Math.cos(q) * 4, 30 + Math.sin(q) * 4, '#4a5266'); } px(c, '#8a93a8', 136, 29, 2, 2); }
    for (const gy of [25, 31]) px(c, '#e2453c', 150 + Math.round(Math.sin(t * 3 + gy) * 1.5), gy + 1, 1, 2);
    for (const gy of [72, 92]) px(c, '#e2453c', 104 + Math.round(Math.sin(t * 2.3 + gy)), gy + 2, 1, 1);
    // on the catwalk: a welder at the rail, and someone walking it with a clipboard
    person(c, 18, CAT, false); px(c, '#2a2f3d', 20, CAT - 16, 10, 6); px(c, '#4fd6e8', 22, CAT - 14, 6, 2); // mask
    if (Math.sin(t * 5 + 1) > 0.1) { px(c, '#ffffff', 33, CAT - 8, 2, 2); if (blink(t, 9)) px(c, '#9fe8ff', 32, CAT - 9, 4, 4); if (Math.random() < 0.5) spark(34, CAT - 7, 2); }
    { const k = (t * 0.09) % 2, f = k < 1 ? k : 2 - k, x = 48 + f * 84, flip = k >= 1, bob = Math.abs(Math.sin(t * 8)) < 0.5 ? 0 : 1, stop = Math.sin(t * 0.6) > 0.85;
      person(c, x, CAT - bob * (stop ? 0 : 1), flip); px(c, '#c9d1e0', Math.round(x) + (flip ? -2 : 12), CAT - 10, 4, 5); px(c, '#3b4252', Math.round(x) + (flip ? -1 : 13), CAT - 9, 2, 1); }
    // a warning beacon on the middle pillar
    const on = (t * 2) % 1 < 0.5; px(c, 'k', 52, CAT + 8, 5, 5); px(c, on ? '#ffd34d' : '#8a6a20', 53, CAT + 9, 3, 3); if (on) { c.save(); c.globalAlpha = 0.25; px(c, '#ffd34d', 47, CAT + 6, 15, 9); c.restore(); }
    // bay 1: the robot arm on its pedestal, welding the top of the hull section
    const bx = 11, by = 103, a = Math.sin(t * 1.3) * 0.18, l1 = 16, l2 = 15;
    const ex = bx + Math.sin(0.45 + a) * l1, ey = by - Math.cos(0.45 + a) * l1, tx = ex + Math.sin(2.2 - a * 1.4) * l2, ty = ey - Math.cos(2.2 - a * 1.4) * l2;
    px(c, 'k', bx - 5, by - 3, 11, 5); px(c, '#f08a24', bx - 4, by - 2, 9, 3); px(c, '#ffb060', bx - 4, by - 2, 9, 1);
    seg(c, bx, by - 2, ex, ey, '#f08a24'); seg(c, ex, ey, tx, ty, '#f0a040'); px(c, '#3b4252', ex - 1, ey - 1, 4, 4); px(c, '#c9d1e0', tx, ty, 2, 3);
    if (Math.sin(t * 7) > -0.2) { px(c, '#ffffff', tx, ty + 2, 2, 2); if (blink(t, 9)) px(c, '#9fe8ff', tx - 1, ty + 1, 4, 4); if (Math.random() < 0.6) spark(tx + 1, ty + 3, 2); }
    // bay 2: the press ram slams down on the bed
    const ph = (t * 0.8) % 1, down = ph < 0.15 ? ph / 0.15 : ph < 0.3 ? 1 : ph < 0.6 ? 1 - (ph - 0.3) / 0.3 : 0, ram = 66 + Math.round(down * 43);
    px(c, '#4a5266', 84, 65, 3, ram - 65); px(c, 'k', 74, ram, 22, 8); px(c, '#8a93a8', 75, ram + 1, 20, 6); px(c, '#c9d1e0', 75, ram + 1, 20, 1);
    if (down >= 1 && Math.random() < 0.5) spark(85, 116, 3, 1.8);
    { const q = (t % 4) / 4; if (q < 0.5) for (let k = 0; k < 4; k++) { c.save(); c.globalAlpha = 0.35 * (1 - q * 2); px(c, '#c9d1e0', 84 + Math.sin(t * 3 + k) * 2 + k, 50 - q * 14 - k * 2, 3, 2); c.restore(); } }
    // bay 3: the screens, the operator, the hologram
    [[115, 96, 7, 9], [124, 96, 6, 9], [132, 96, 6, 9]].forEach(([x, y, w, h], i) => {
      px(c, '#050611', x, y, w, h);
      if (i === 0) for (let k = 0; k < w - 2; k++) px(c, '#a6f06a', x + 1 + k, y + h - 2 - Math.round((Math.sin(t * 3 + k * 0.8) * 0.5 + 0.5) * (h - 4)), 1, 1);
      if (i === 1) for (let k = 0; k < 2; k++) { const v = Math.round((Math.sin(t * 2 + k * 1.7) * 0.5 + 0.5) * (h - 3)); px(c, '#4fd6e8', x + 1 + k * 3, y + h - 1 - v, 2, v + 1); }
      if (i === 2) { const sw = (t * 1.5) % 1; px(c, '#3b4252', x + 2, y + 1, 1, h - 2); px(c, '#3b4252', x + 1, y + 4, w - 2, 1); px(c, '#e2453c', x + 1 + Math.round(sw * (w - 3)), y + 4, 1, 1); }
    });
    for (let k = 0; k < 6; k++) px(c, blink(t + k * 0.37, 1.5 + k * 0.2) ? ['#a6f06a', '#e2453c', '#ffd34d', '#4fd6e8'][k % 4] : '#2a2f3d', 115 + k * 4, 111, 2, 1);
    person(c, 141, FLOOR, true);
    { const hx = 126, hy = 83, a3 = t * 1.5; c.save(); c.globalAlpha = 0.65 + Math.sin(t * 7) * 0.1;
      const pts = [0, 1, 2, 3].map(k => [hx + Math.cos(a3 + k * Math.PI / 2) * 5, hy + Math.sin(a3 + k * Math.PI / 2) * 2]);
      pts.forEach((p, k) => { const q = pts[(k + 1) % 4]; for (let m = 0; m <= 5; m++) { px(c, '#4fd6e8', p[0] + (q[0] - p[0]) * m / 5, p[1] - 3 + (q[1] - p[1]) * m / 5, 1, 1); px(c, '#2e8aa0', p[0] + (q[0] - p[0]) * m / 5, p[1] + 3 + (q[1] - p[1]) * m / 5, 1, 1); } px(c, '#4fd6e8', p[0], p[1] - 3, 1, 6); });
      c.globalAlpha = 0.18; px(c, '#4fd6e8', hx - 6, hy - 5, 13, 15); c.restore(); }
    // on the floor: someone carrying a crate from the press to the shelves and back (the crate only one way)
    { const k = (t * 0.07 + 0.4) % 2, f = k < 1 ? k : 2 - k, x = 22 + f * 84, flip = k >= 1, bob = Math.abs(Math.sin(t * 8)) < 0.5 ? 0 : 1, feet = FLOOR + 4 - bob;
      person(c, x, feet, flip); if (!flip) crate(P2(c), Math.round(x) + 9, feet - 5, 7, 6, BOX[0]); }
    // a repair drone floating round the room, scanning now and then
    { const dx = 80 + Math.sin(t * 0.43) * 62, dy = 72 + Math.sin(t * 0.71) * 12;
      px(c, 'k', dx - 4, dy - 2, 9, 5); px(c, '#8a93a8', dx - 3, dy - 1, 7, 3); px(c, '#c9d1e0', dx - 3, dy - 1, 7, 1); px(c, blink(t, 2.5) ? '#e2453c' : '#5a2a2a', dx, dy, 1, 1);
      px(c, blink(t, 12) ? '#ffd34d' : '#f08a24', dx - 2, dy + 3, 1, 1); px(c, blink(t, 12) ? '#f08a24' : '#ffd34d', dx + 2, dy + 3, 1, 1);
      if ((t * 0.3) % 1 < 0.25) { c.save(); c.globalAlpha = 0.3; for (let y = 0; y < 14; y++) px(c, '#4fd6e8', dx - y / 3, dy + 4 + y, 1 + y * 2 / 3, 1); c.restore(); } }
    // crates and drums in front, on the floor
    const Pc = P2(c); barrel(Pc, 48, FLOOR + 10, '#3e6b8a'); barrel(Pc, 56, FLOOR + 11, '#7a4a3a'); crate(Pc, 100, FLOOR + 12, 12, 10, BOX[0], 'x'); crate(Pc, 102, FLOOR + 3, 8, 7, BOX[5]);
    // sparks fall and bounce off the catwalk or the floor
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life--;
      const ground = s.y > CAT - 2 && s.y < CAT + 3 ? CAT - 1 : s.y > 112 && s.y < 118 && s.x > 73 && s.x < 97 ? 117 : FLOOR + 1;
      if (s.y > ground && s.vy > 0) { s.y = ground; s.vy *= -0.35; s.vx *= 0.6; }
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      px(c, s.life > 16 ? '#fff3c4' : s.life > 8 ? '#ffd34d' : '#f08a24', s.x, s.y, 1, 1);
    }
    if (sparks.length > 140) sparks.splice(0, sparks.length - 140);
  }

  // ---- the bench slots, over the bottom of the picture ----
  // 1-5 in one row of big slots, 6-10 in two rows of five, 11-16 in two rows of eight; one dim slot after the last if a row has room
  function layout(n) {
    const per = n <= 9 ? 5 : 8, slots = n + (n < 16 && n % per ? 1 : 0);
    const rows = Math.ceil(slots / per), size = slots <= 5 ? 28 : slots <= 10 ? 22 : 17, gap = size >= 28 ? 5 : size >= 22 ? 4 : 2;
    const y0 = H - 4 - rows * size - (rows - 1) * gap, out = [];
    for (let i = 0; i < slots; i++) {
      const row = Math.floor(i / per), inRow = Math.min(per, slots - row * per), col = i % per, rw = inRow * size + (inRow - 1) * gap;
      out.push({ x: Math.round(W / 2 - rw / 2 + col * (size + gap)), y: y0 + row * (size + gap), s: size, ghost: i >= n });
    }
    return { slots: out, top: y0 };
  }
  function gearPic(c, rid, cx, cy, s) {
    const name = GEAR_SPR[rid] || 'wrench', [w, h] = sprSize(name), m = Math.max(w, h), k = Math.max(1, Math.min(3, Math.floor((s - 8) / m)));
    c.save(); c.translate(Math.round(cx - w * k / 2), Math.round(cy - h * k / 2)); c.scale(k, k); drawSprite(c, name, 0, 0); c.restore();
  }
  function slot(c, b, i, craft, t, sel, now) {
    const { x, y, s } = b;
    if (sel) px(c, '#ffffff', x - 2, y - 2, s + 4, s + 4);
    px(c, 'k', x - 1, y - 1, s + 2, s + 2);
    if (b.ghost) {
      px(c, '#0b0d1a', x, y, s, s); for (let k = 0; k < s; k += 3) { px(c, '#2a3150', x + k, y, 2, 1); px(c, '#2a3150', x + k, y + s - 1, 2, 1); px(c, '#2a3150', x, y + k, 1, 2); px(c, '#2a3150', x + s - 1, y + k, 1, 2); }
      const cx = Math.floor(x + s / 2), cy = Math.floor(y + s / 2); px(c, '#3b4252', cx - 3, cy - 1, 6, 5); px(c, '#3b4252', cx - 2, cy - 4, 4, 3); px(c, '#0b0d1a', cx - 1, cy - 3, 2, 2);
      hits.push({ box: [x - 2, y - 2, s + 4, s + 4], h: 'more' }); return;
    }
    const busy = !!craft, frame = busy ? '#4fd6e8' : blink(t, 1.4) ? '#ffd34d' : '#8a6a20';
    px(c, frame, x, y, s, s); px(c, busy ? '#10182a' : '#141927', x + 1, y + 1, s - 2, s - 2);
    if (s >= 22) drawText(c, String(i + 1), x + 2, y + 2, '#5a6380', null);
    if (busy) {
      const f = Math.min(1, (now - craft.start) / (craft.end - craft.start));
      gearPic(c, craft.r, x + s / 2, y + s / 2 - (s >= 22 ? 2 : 1), s);
      px(c, '#2a3150', x + 2, y + s - 4, s - 4, 2); px(c, '#a6f06a', x + 2, y + s - 4, Math.round((s - 4) * f), 2);
    } else {
      const on = blink(t, 1.4), cx = x + Math.floor(s / 2), cy = y + Math.floor(s / 2), a = Math.max(2, Math.floor(s / 5));
      px(c, on ? '#ffd34d' : '#8a6a20', cx - 1, cy - a, 2, a * 2); px(c, on ? '#ffd34d' : '#8a6a20', cx - a, cy - 1, a * 2, 2);
    }
    hits.push({ box: [x - 2, y - 2, s + 4, s + 4], h: { bench: i } });
  }

  function draw(c, S, t, pad, cw, sel) {
    hits = []; const now = Date.now();
    c.drawImage(background(pad, cw), -pad, 0);
    action(c, t, pad, cw);
    const n = E.benches(S), at = E.benchMap(S), L = layout(n);
    // a dark band behind the slots, so they read over the room
    c.save(); c.globalAlpha = 0.78; px(c, '#070816', -pad, L.top - 11, cw, H - L.top + 11); c.restore();
    px(c, '#2a3150', -pad, L.top - 11, cw, 1);
    drawText(c, `BENCHES ${S.crafting.length}/${n} BUSY`, 3, L.top - 8, '#8a93a8', null);
    L.slots.forEach((b, i) => slot(c, b, i, !b.ghost && at[i] >= 0 ? S.crafting[at[i]] : null, t, sel === i || (b.ghost && sel === 'more'), now));
    // the header: back out, the title, the storeroom
    px(c, '#070816', -pad, 0, cw, TOP - 1); px(c, '#2a3150', -pad, TOP - 1, cw, 1);
    px(c, 'k', 1, 1, 26, 11); px(c, 'o', 2, 2, 24, 9); drawText(c, '<OUT', 5, 4, '#0b0d1a', null); hits.push({ box: [0, 0, 28, 13], h: 'back' });
    drawText(c, 'WORKSHOP', 32, 4, '#ffd34d');
    const st = `${S.gear.length}/${E.GEAR_MAX} STORED`; drawText(c, st, cw - pad - 3 - textWidth(st), 4, S.gear.length + S.crafting.length >= E.GEAR_MAX ? '#e2453c' : '#4fd6e8');
  }
  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) { const [bx, by, bw, bh] = hits[i].box; if (x >= bx && x < bx + bw && y >= by && y < by + bh) return hits[i].h; }
    return y >= TOP ? 'none' : null;
  }
  return { draw, hit, layout };
})();
