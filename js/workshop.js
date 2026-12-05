// Scrapyard Orbit - the workshop (Yard, Workshop): fills the big picture. A busy workshop deep in the station, top to bottom:
// a crane running along the ceiling with a hull plate, vents and portholes, a catwalk with a welder at the rail, then three
// work bays: a robot arm welding a hull section, a stamping press feeding a conveyor that runs across the room, and a bank
// of consoles with someone at the controls. Your crafting benches are not things in the room: they are slots laid over the
// bottom of the picture (one per bench, up to 16), each with what it is making and a bar. A free slot blinks +; the dim
// slot after the last shows where the next Work Bay would add one. Tap a slot to pick it (the list below shows it).
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const ShopView = (() => {
  const W = 160, H = 200, TOP = 16, CAT = 46, FLOOR = 150, BELT = 132;
  let hits = [];

  // ---- the room: drawn once per width ----
  let bg = null, bgKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => px(g, c, x + pad, y, w, h);
    let r = 4242; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const L = -pad, R = W + pad;
    // the back wall: big steel panels with rivets and a few darker patches
    P('#141927', L, 0, cw, FLOOR);
    for (let x = L - ((L % 26) + 26) % 26; x < R; x += 26) for (let y = TOP; y < FLOOR; y += 24) {
      const shade = rnd() < 0.15 ? '#191f30' : '#1b2133';
      P(shade, x + 1, y + 1, 24, 22); P('#232a40', x + 1, y + 1, 24, 1); P('#10141f', x + 1, y + 22, 24, 1);
      P('#2c3550', x + 3, y + 3); P('#2c3550', x + 22, y + 3); P('#2c3550', x + 3, y + 20); P('#2c3550', x + 22, y + 20);
    }
    // the ceiling: an I-beam for the crane, pipes and cables
    P('#0d1019', L, TOP, cw, 4); P('#3b4252', L, TOP + 4, cw, 3); P('#6b7387', L, TOP + 4, cw, 1); P('#262d42', L, TOP + 7, cw, 1);
    P('#2a2f3d', L, TOP + 10, cw, 2); P('#4a5266', L, TOP + 10, cw, 1); P('#3e6b8a', L, TOP + 13, cw, 2); P('#5f8fb0', L, TOP + 13, cw, 1);
    for (let x = L + 6; x < R; x += 34) { P('#e2453c', x, TOP + 9, 3, 7); P('#ff8a7a', x, TOP + 9, 3, 1); }
    for (let x = L + 20; x < R; x += 30) for (let k = 0; k < 6; k++) P('#0b0d1a', x + Math.round(Math.sin(k * 0.8) * 2), TOP + 16 + k, 1, 1); // sagging cables
    // portholes on the upper wall, stars and a slice of a planet outside
    for (const ox of [10, 130]) {
      P('#0b0d1a', ox - 1, 25, 22, 14); P('#4a5266', ox, 26, 20, 12); P('#050611', ox + 2, 28, 16, 8);
      for (let k = 0; k < 6; k++) P(rnd() < 0.5 ? '#c9d1e0' : '#5a6380', ox + 3 + Math.floor(rnd() * 14), 29 + Math.floor(rnd() * 6));
      if (ox === 130) { P('#3e6b8a', ox + 11, 33, 7, 3); P('#5f8fb0', ox + 12, 33, 5, 1); }
      P('#8a93a8', ox, 26, 20, 1);
    }
    // vent grilles (the fans spin later)
    for (const vx of [44, 98]) { P('#0b0d1a', vx - 1, 24, 18, 18); P('#2a2f3d', vx, 25, 16, 16); P('#11151f', vx + 2, 27, 12, 12); }
    P('#f0c020', 70, 26, 18, 6); P('#0b0d1a', 71, 27, 16, 4); drawText(g, 'BAY 7', 72 + pad, 27, '#f0c020', null);
    // the catwalk: grating, a rail, and stairs down on the right
    P('#0b0d1a', L, CAT, cw, 5); P('#4a5266', L, CAT, cw, 2); P('#6b7387', L, CAT, cw, 1);
    for (let x = L; x < R; x += 3) P('#2a2f3d', x, CAT + 2, 1, 3);
    P('#8a93a8', L, CAT - 8, cw, 1); for (let x = L + 2; x < R; x += 12) P('#6b7387', x, CAT - 8, 1, 8);
    for (let k = 0; k < 8; k++) { P('#4a5266', 148 - k * 2, CAT + 5 + k * 4, 8, 1); P('#2a2f3d', 148 - k * 2, CAT + 6 + k * 4, 8, 1); }
    // pillars between the three bays, hazard stripes at their feet
    for (const x of [L + 1, 52, 106, R - 6]) {
      P('#0b0d1a', x - 1, CAT + 5, 7, FLOOR - CAT - 5); P('#3b4252', x, CAT + 5, 5, FLOOR - CAT - 5); P('#6b7387', x, CAT + 5, 1, FLOOR - CAT - 5);
      for (let y = FLOOR - 12; y < FLOOR; y += 4) { P('#f0c020', x, y, 5, 2); P('#0b0d1a', x, y + 2, 5, 2); }
    }
    // bay 1: a hull section on a cradle (the arm comes later)
    P('#0b0d1a', 10, 96, 36, 22); P('#4a5266', 11, 97, 34, 20); P('#6b7387', 11, 97, 34, 2); P('#3b4252', 11, 108, 34, 1);
    for (let x = 14; x < 44; x += 6) P('#2a2f3d', x, 99, 1, 16);
    P('#2e8a3e', 30, 100, 10, 6); P('#a6f06a', 31, 101, 3, 1);
    P('#3b4252', 14, 118, 4, BELT - 118); P('#3b4252', 38, 118, 4, BELT - 118); P('#262d42', 12, 117, 32, 2);
    // bay 2: the press frame (the ram moves later), a hopper feeding it
    P('#0b0d1a', 62, 58, 36, 64); P('#5a4a32', 63, 59, 34, 6); P('#7a6440', 63, 59, 34, 1);
    P('#3b4252', 63, 65, 5, 56); P('#3b4252', 92, 65, 5, 56); P('#262d42', 68, 116, 24, 5); P('#4a5266', 68, 116, 24, 1);
    for (let k = 0; k < 6; k++) { P('#f0c020', 63 + k * 6, 59, 3, 2); }
    P('#0b0d1a', 74, 50, 12, 8); P('#6b7387', 75, 51, 10, 6);
    // bay 3: consoles and shelves
    P('#0b0d1a', 112, 54, 38, 28); P('#262d42', 113, 55, 36, 26);
    for (const sy of [62, 72]) { P('#4a5266', 113, sy, 36, 1); let x = 114; while (x < 146) { const w = 3 + Math.floor(rnd() * 5), h = 3 + Math.floor(rnd() * 5); if (x + w > 148) break; P(['#8a6a3a', '#6b7387', '#3e6b8a', '#7a4a3a', '#5a7a3a'][Math.floor(rnd() * 5)], x, sy - h, w, h); x += w + 1; } }
    P('#0b0d1a', 110, 94, 42, 30); P('#3b4252', 111, 95, 40, 28); P('#4a5266', 111, 95, 40, 1); P('#262d42', 111, 112, 40, 11);
    // the conveyor's frame across the whole room
    P('#0b0d1a', L, BELT - 1, cw, 7); P('#2a2f3d', L, BELT + 5, cw, 2);
    for (let x = L + 4; x < R; x += 22) P('#3b4252', x, BELT + 6, 3, FLOOR - BELT - 6);
    // the floor
    P('#10131f', L, FLOOR, cw, H - FLOOR);
    for (let x = L - ((L % 20) + 20) % 20; x < R; x += 20) P('#0b0e18', x, FLOOR + 3, 1, H - FLOOR);
    for (let y = FLOOR + 16; y < H; y += 16) P('#0b0e18', L, y, cw, 1);
    for (let x = L; x < R; x += 6) { P('#f0c020', x, FLOOR, 3, 2); P('#0b0d1a', x + 3, FLOOR, 3, 2); }
    return bg;
  }

  // ---- everything that moves ----
  const sparks = [];
  function spark(x, y, n, up = 1.4) { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * up, life: 12 + Math.random() * 14 }); }
  const seg = (c, x1, y1, x2, y2, col) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1))); for (let i = 0; i <= n; i++) { const k = i / n; px(c, 'k', x1 + (x2 - x1) * k - 1, y1 + (y2 - y1) * k - 1, 4, 4); } for (let i = 0; i <= n; i++) { const k = i / n; px(c, col, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 2, 2); } };
  function action(c, t, pad, cw) {
    // the crane: a trolley running along the beam, a cable and a hull plate that sways
    const span = W + pad * 2 - 40, cx = -pad + 20 + (Math.sin(t * 0.25) * 0.5 + 0.5) * span, sway = Math.sin(t * 1.6) * 2, hy = 34 + Math.sin(t * 0.5) * 3;
    px(c, 'k', cx - 6, TOP + 2, 12, 6); px(c, '#f08a24', cx - 5, TOP + 3, 10, 4); px(c, '#ffb060', cx - 5, TOP + 3, 10, 1); px(c, '#0b0d1a', cx - 4, TOP + 7, 2, 1); px(c, '#0b0d1a', cx + 2, TOP + 7, 2, 1);
    for (let y = TOP + 8; y < hy; y++) px(c, '#8a93a8', cx + sway * (y - TOP) / (hy - TOP), y, 1, 1);
    px(c, 'k', cx + sway - 9, hy, 18, 7); px(c, '#6b7387', cx + sway - 8, hy + 1, 16, 5); px(c, '#8a93a8', cx + sway - 8, hy + 1, 16, 1); px(c, '#e2453c', cx + sway - 1, hy - 1, 2, 2);
    // vent fans
    for (const vx of [44, 98]) { const a = t * 6 + vx; for (let k = 0; k < 3; k++) { const q = a + k * 2.094; seg(c, vx + 8, 33, vx + 8 + Math.cos(q) * 5, 33 + Math.sin(q) * 5, '#4a5266'); } px(c, '#8a93a8', vx + 7, 32, 2, 2); }
    // a welder on the catwalk, fixing the rail
    const wx = 26; c.save(); c.translate(wx, CAT - 16); c.scale(2, 2); drawSprite(c, 'person', 0, 0); px(c, '#2a2f3d', 1, 0, 5, 3); px(c, '#4fd6e8', 2, 1, 3, 1); c.restore();
    if (Math.sin(t * 5 + 1) > 0.1) { px(c, '#ffffff', wx + 15, CAT - 6, 2, 2); if (blink(t, 9)) px(c, '#9fe8ff', wx + 14, CAT - 7, 4, 4); if (Math.random() < 0.5) spark(wx + 16, CAT - 5, 2); }
    // a warning beacon on the middle pillar
    const on = (t * 2) % 1 < 0.5; px(c, 'k', 52, CAT + 8, 5, 5); px(c, on ? '#ffd34d' : '#8a6a20', 53, CAT + 9, 3, 3); if (on) { c.save(); c.globalAlpha = 0.25; px(c, '#ffd34d', 46, CAT + 5, 17, 11); c.restore(); }
    // bay 1: the robot arm welding the hull section
    const bx = 28, by = 92, a = Math.sin(t * 1.3) * 0.22, l1 = 18, l2 = 14;
    const ex = bx + Math.sin(-0.6 + a) * l1, ey = by - Math.cos(-0.6 + a) * l1, tx = ex + Math.sin(2.4 - a * 1.6) * l2, ty = ey - Math.cos(2.4 - a * 1.6) * l2;
    px(c, 'k', bx - 6, by - 2, 13, 7); px(c, '#f08a24', bx - 5, by - 1, 11, 5); px(c, '#ffb060', bx - 5, by - 1, 11, 1); px(c, '#3b4252', bx - 2, by + 4, 5, 2);
    seg(c, bx, by, ex, ey, '#f08a24'); seg(c, ex, ey, tx, ty, '#f0a040'); px(c, '#3b4252', ex - 1, ey - 1, 4, 4); px(c, '#c9d1e0', tx, ty, 2, 3);
    if (Math.sin(t * 7) > -0.2) { px(c, '#ffffff', tx, ty + 3, 2, 2); if (blink(t, 9)) px(c, '#9fe8ff', tx - 1, ty + 2, 4, 4); if (Math.random() < 0.6) spark(tx + 1, ty + 4, 2); }
    // bay 2: the press stamps a plate, the conveyor carries the parts away
    const ph = (t * 0.8) % 1, down = ph < 0.15 ? ph / 0.15 : ph < 0.3 ? 1 : ph < 0.6 ? 1 - (ph - 0.3) / 0.3 : 0, ram = 66 + Math.round(down * 40);
    px(c, '#4a5266', 78, 65, 4, ram - 65); px(c, 'k', 68, ram, 24, 8); px(c, '#8a93a8', 69, ram + 1, 22, 6); px(c, '#c9d1e0', 69, ram + 1, 22, 1);
    px(c, '#e2453c', 66, 70, 2, 2); if (down >= 1) { px(c, '#ffd34d', 66, 70, 2, 2); if (Math.random() < 0.5) spark(80, 114, 3, 1.8); }
    const belt = (t * 14) % 6;
    for (let x = -pad - 6 + belt; x < W + pad; x += 6) px(c, '#3b4252', x, BELT, 3, 1);
    px(c, '#262d42', -pad, BELT + 1, cw, 4);
    for (let k = 0; k < 5; k++) { // parts riding the belt
      const x = ((t * 14 + k * 46) % (W + pad * 2 + 20)) - pad - 10, col = ['#8a93a8', '#6b7387', '#c9d1e0', '#8a6a3a', '#3e6b8a'][k];
      px(c, 'k', x - 1, BELT - 6, k % 2 ? 9 : 7, 6); px(c, col, x, BELT - 5, k % 2 ? 7 : 5, 4); px(c, '#ffffff33', x, BELT - 5, k % 2 ? 7 : 5, 1);
    }
    // bay 3: the consoles, their screens and someone at the controls
    const scr = [[114, 98, 11, 9], [127, 98, 11, 9], [140, 98, 9, 9]];
    scr.forEach(([x, y, w, h], i) => {
      px(c, '#050611', x, y, w, h);
      if (i === 0) for (let k = 0; k < w - 2; k++) px(c, '#a6f06a', x + 1 + k, y + h - 2 - Math.round((Math.sin(t * 3 + k * 0.8) * 0.5 + 0.5) * (h - 4)), 1, 1);
      if (i === 1) for (let k = 0; k < 3; k++) { const v = Math.round((Math.sin(t * 2 + k * 1.7) * 0.5 + 0.5) * (h - 3)); px(c, '#4fd6e8', x + 2 + k * 3, y + h - 1 - v, 2, v + 1); }
      if (i === 2) { const sw = (t * 1.5) % 1; px(c, '#3b4252', x + 4, y + 1, 1, h - 2); px(c, '#3b4252', x + 1, y + 4, w - 2, 1); px(c, '#e2453c', x + 1 + Math.round(sw * (w - 3)), y + 4, 1, 1); }
    });
    for (let k = 0; k < 8; k++) px(c, blink(t + k * 0.37, 1.5 + k * 0.2) ? ['#a6f06a', '#e2453c', '#ffd34d', '#4fd6e8'][k % 4] : '#2a2f3d', 114 + k * 4, 110, 2, 1);
    c.save(); c.translate(124, 106); c.scale(2, 2); drawSprite(c, 'person', 0, 0, true); c.restore();
    // sparks fall and bounce off whatever they land on
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life--;
      const ground = s.y > BELT - 8 && s.y < BELT ? BELT - 1 : s.y > CAT - 1 && s.y < CAT + 3 ? CAT - 1 : FLOOR - 1;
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
    // a dark band behind the slots, so they read over the busy room
    c.save(); c.globalAlpha = 0.72; px(c, '#070816', -pad, L.top - 11, cw, H - L.top + 11); c.restore();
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
