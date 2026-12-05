// Scrapyard Orbit - the workshop (Yard, Workshop): fills the big picture. A workshop deep in the station: steel walls, pipes,
// shelves of parts, a robot arm and a welder throwing sparks at the back. In front stand your crafting benches, one for every
// Work Bay room (up to 16): 1 to 4 stand in one row and get bigger the fewer there are, more fill up to four rows of four.
// Each bench shows what it is making, a bar and the time left; a free bench blinks +. Tap a bench to pick it (the list below
// shows what it can make); the dim bench after the last one shows where the next Work Bay would add one.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const ShopView = (() => {
  const W = 160, H = 200, TOP = 16;
  let FLOOR = 112; // the floor line: it moves up as more rows of benches need the room, so every bench stands on the floor
  let hits = [];
  const durS = sec => sec >= 3600 ? Math.floor(sec / 3600) + 'H' + String(Math.floor(sec / 60) % 60).padStart(2, '0') : sec >= 60 ? Math.ceil(sec / 60) + 'M' : Math.max(0, Math.ceil(sec)) + 'S';

  // ---- the room: drawn once per width ----
  let bg = null, bgKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw + ':' + FLOOR; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => px(g, c, x + pad, y, w, h);
    let r = 777; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    // the back wall: steel panels with rivets
    P('#161b2b', -pad, 0, cw, FLOOR);
    for (let x = -pad - (pad % 24); x < W + pad; x += 24) for (let y = TOP + 2; y < FLOOR - 4; y += 22) {
      P('#1d2337', x + 1, y + 1, 22, 20); P('#232a40', x + 1, y + 1, 22, 1); P('#11151f', x + 1, y + 20, 22, 1);
      P('#2f3852', x + 3, y + 3); P('#2f3852', x + 20, y + 3); P('#2f3852', x + 3, y + 18); P('#2f3852', x + 20, y + 18);
    }
    // pipes along the top, with valves and a drip of steam later
    P('#3b4252', -pad, TOP + 4, cw, 3); P('#6b7387', -pad, TOP + 4, cw, 1); P('#2a2f3d', -pad, TOP + 9, cw, 2); P('#4a5266', -pad, TOP + 9, cw, 1);
    for (let x = 10; x < W; x += 46) { P('#e2453c', x, TOP + 2, 3, 7); P('#ff8a7a', x, TOP + 2, 3, 1); }
    // the big hatch at the back, hazard stripes round it
    const hx = 58, hy = 30, hw = 44, hh = 58;
    P('#0b0d1a', hx - 3, hy - 3, hw + 6, hh + 3);
    for (let i = 0; i < hw + 6; i += 4) { P('#f0c020', hx - 3 + i, hy - 3, 2, 2); }
    for (let j = 0; j < hh; j += 4) { P('#f0c020', hx - 3, hy + j, 2, 2); P('#f0c020', hx + hw + 1, hy + j, 2, 2); }
    P('#262d42', hx, hy, hw, hh); P('#2f3852', hx, hy, hw / 2 - 1, hh); P('#1d2337', hx + hw / 2, hy, 1, hh);
    P('#3b4252', hx + hw / 2 - 6, hy + 24, 4, 10); P('#3b4252', hx + hw / 2 + 3, hy + 24, 4, 10);
    P('#4fd6e8', hx + hw / 2 - 2, hy + 6, 4, 2);
    // shelves on the right with crates and parts
    for (const sy of [40, 62, 84]) {
      P('#4a5266', 112, sy, 44, 2); P('#2a2f3d', 112, sy + 2, 44, 1); P('#3b4252', 113, sy + 2, 2, 20); P('#3b4252', 153, sy + 2, 2, 20);
      let x = 116; while (x < 150) { const w = 5 + Math.floor(rnd() * 6), h = 4 + Math.floor(rnd() * 8), col = ['#8a6a3a', '#6b7387', '#3e6b8a', '#7a4a3a', '#5a7a3a'][Math.floor(rnd() * 5)];
        if (x + w > 152) break; P('k', x, sy - h, w, h); P(col, x + 1, sy - h + 1, w - 2, h - 1); P('#ffffff22', x + 1, sy - h + 1, w - 2, 1); x += w + 1; }
    }
    // a tool board on the left
    P('#262d42', 4, 34, 30, 26); P('#1d2337', 5, 35, 28, 24);
    [[8, 38, 2, 14], [13, 38, 2, 10], [18, 40, 6, 2], [18, 46, 7, 2], [27, 38, 2, 12]].forEach(([x, y, w, h], i) => P(['#c9d1e0', '#8a93a8', '#e2453c', '#f0c020', '#c9d1e0'][i], x, y, w, h));
    // hanging lamps
    for (const lx of [30, 80, 130]) { P('#3b4252', lx, TOP + 11, 1, 6); P('#6b7387', lx - 4, TOP + 17, 9, 3); P('#fff3c4', lx - 2, TOP + 20, 5, 1); }
    // the floor: plates, a hazard edge, and the glow from the lamps
    P('#121624', -pad, FLOOR, cw, H - FLOOR);
    for (let x = -pad - (pad % 20); x < W + pad; x += 20) P('#0d1019', x, FLOOR + 3, 1, H - FLOOR);
    for (let y = FLOOR + 22; y < H; y += 22) P('#0d1019', -pad, y, cw, 1);
    for (let x = -pad; x < W + pad; x += 6) { P('#f0c020', x, FLOOR, 3, 2); P('#0b0d1a', x + 3, FLOOR, 3, 2); }
    return bg;
  }

  // ---- what moves at the back: the robot arm welding a hull plate, a welder in a mask, sparks, steam ----
  const sparks = [];
  function spark(x, y, n) { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * 1.4, life: 12 + Math.random() * 14 }); }
  function backAction(c, t) {
    // robot arm on the left, swinging a little over a hull plate on a stand
    const bx = 26, by = FLOOR - 2, a = Math.sin(t * 1.3) * 0.18, l1 = 20, l2 = 16;
    const ex = bx + Math.sin(0.5 + a) * l1, ey = by - 8 - Math.cos(0.5 + a) * l1, tx = ex + Math.sin(2.1 - a * 1.5) * l2, ty = ey - Math.cos(2.1 - a * 1.5) * l2;
    px(c, '#3a3010', 32, FLOOR - 20, 22, 3); px(c, '#6b7387', 34, FLOOR - 32, 18, 12); px(c, '#8a93a8', 34, FLOOR - 32, 18, 1); px(c, '#3b4252', 42, FLOOR - 17, 2, 15); // the plate on its stand
    px(c, 'k', bx - 6, by - 7, 13, 8); px(c, '#f08a24', bx - 5, by - 6, 11, 6); px(c, '#ffb060', bx - 5, by - 6, 11, 1);
    const seg = (x1, y1, x2, y2, col) => { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)); for (let i = 0; i <= n; i++) { const k = i / n; px(c, 'k', x1 + (x2 - x1) * k - 1, y1 + (y2 - y1) * k - 1, 4, 4); } for (let i = 0; i <= n; i++) { const k = i / n; px(c, col, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 2, 2); } };
    seg(bx, by - 8, ex, ey, '#f08a24'); seg(ex, ey, tx, ty, '#f0a040'); px(c, '#3b4252', ex - 1, ey - 1, 4, 4); px(c, '#c9d1e0', tx, ty, 2, 3);
    const weld = Math.sin(t * 7) > -0.2;
    if (weld) { px(c, '#ffffff', tx, ty + 3, 2, 2); if (blink(t, 9)) px(c, '#9fe8ff', tx - 1, ty + 2, 4, 4); if (Math.random() < 0.6) spark(tx + 1, ty + 4, 2); }
    // a welder in a mask by the shelves
    const wx = 100, wy = FLOOR - 15;
    px(c, '#3b4252', wx + 10, wy - 8, 10, 14); px(c, '#6b7387', wx + 10, wy - 8, 10, 1); // a panel on a trestle
    c.save(); c.translate(wx - 8, wy - 2); c.scale(2, 2); drawSprite(c, 'person', 0, 0); px(c, '#2a2f3d', 1, 0, 5, 3); px(c, '#4fd6e8', 2, 1, 3, 1); c.restore(); // the welder, in a mask
    if (Math.sin(t * 5 + 1) > 0.1) { px(c, '#ffffff', wx + 9, wy - 2, 2, 2); if (Math.random() < 0.5) spark(wx + 10, wy - 1, 2); }
    // the sparks fall and bounce off the floor
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life--;
      if (s.y > FLOOR - 1) { s.y = FLOOR - 1; s.vy *= -0.35; s.vx *= 0.6; }
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      px(c, s.life > 16 ? '#fff3c4' : s.life > 8 ? '#ffd34d' : '#f08a24', s.x, s.y, 1, 1);
    }
    if (sparks.length > 120) sparks.splice(0, sparks.length - 120);
    // steam from a valve now and then
    const q = (t % 6) / 6; if (q < 0.4) for (let k = 0; k < 4; k++) px(c, '#8a93a855', 56 + k * 2 + Math.sin(t * 3 + k) * 2, TOP + 2 - q * 10 - k * 2 + 10, 2, 2);
  }

  // ---- the benches ----
  // where each bench goes: 1-4 in one big row, then rows of four (smaller as the rows grow), with a dim one after the last
  function layout(n) {
    const slots = n + (n < 16 && (n < 4 || n % 4) ? 1 : 0), cols = slots <= 4 ? slots : 4, rows = Math.ceil(slots / cols); // the dim next bench only where a row has room
    const size = rows === 1 ? (slots <= 3 ? [44, 56] : [36, 48]) : [null, null, [34, 40], [32, 34], [32, 30]][rows], [bw, bh] = size;
    const top = rows === 1 ? (slots <= 3 ? 122 : 128) : [0, 0, 90, 70, 54][rows], gap = [0, 0, 50, 40, 34][rows];
    FLOOR = [0, 112, 96, 78, 62][rows];
    const step = Math.min(rows === 1 && slots <= 3 ? 52 : 40, W / cols), out = [];
    for (let i = 0; i < slots; i++) {
      const row = Math.floor(i / cols), inRow = Math.min(cols, slots - row * cols), col = i % cols;
      const x = Math.round(W / 2 - (inRow * step) / 2 + col * step + (step - bw) / 2), y = top + row * gap;
      out.push({ x, y, w: bw, h: bh, ghost: i >= n });
    }
    return out;
  }
  function gearPic(c, rid, cx, cy, big) {
    const name = GEAR_SPR[rid] || 'wrench', [w, h] = sprSize(name), m = Math.max(w, h), k = big === 3 && m <= 8 ? 3 : big && m <= 9 ? 2 : 1;
    c.save(); c.translate(Math.round(cx - w * k / 2), Math.round(cy - h * k / 2)); c.scale(k, k); drawSprite(c, name, 0, 0); c.restore();
  }
  function bench(c, S, b, i, craft, t, sel, now) {
    const { x, y, w, h } = b, top = y + Math.round(h * 0.5); // the bench top is halfway down; what it makes sits above it
    if (sel) { px(c, '#ffffff', x - 3, y - 3, w + 6, h + 6); px(c, '#070816', x - 2, y - 2, w + 4, h + 4); }
    if (b.ghost) { // where the next Work Bay adds a bench
      for (let k = 0; k < w; k += 3) { px(c, '#2a3150', x + k, top, 2, 1); px(c, '#2a3150', x + k, y + h - 1, 2, 1); }
      for (let k = 0; k < h - (top - y); k += 3) { px(c, '#2a3150', x, top + k, 1, 2); px(c, '#2a3150', x + w - 1, top + k, 1, 2); }
      px(c, '#3b4252', x + w / 2 - 3, top - 9, 6, 5); px(c, '#3b4252', x + w / 2 - 2, top - 12, 4, 3); px(c, '#161b2b', x + w / 2 - 1, top - 11, 2, 2);
      hits.push({ box: [x - 3, y - 3, w + 6, h + 6], h: 'more' }); return;
    }
    // legs, the top, a vice and a lamp
    px(c, 'k', x + 2, top + 3, 3, y + h - top - 3); px(c, 'k', x + w - 5, top + 3, 3, y + h - top - 3);
    px(c, '#4a5266', x + 3, top + 3, 1, y + h - top - 4); px(c, '#4a5266', x + w - 4, top + 3, 1, y + h - top - 4);
    px(c, '#2a2f3d', x + 3, y + h - 6, w - 6, 2);
    px(c, 'k', x, top - 1, w, 5); px(c, craft ? '#8a6a3a' : '#5a4a32', x + 1, top, w - 2, 3); px(c, craft ? '#b08a50' : '#7a6440', x + 1, top, w - 2, 1);
    px(c, '#6b7387', x + 2, top - 3, 4, 2); px(c, '#3b4252', x + 3, top - 5, 2, 2);
    // the number
    drawText(c, String(i + 1), x + 1, y + 1, '#5a6380', null);
    if (craft) {
      const f = Math.min(1, (now - craft.start) / (craft.end - craft.start)), q = blink(t, 4);
      gearPic(c, craft.r, x + w / 2, top - (h >= 50 ? 14 : h >= 36 ? 10 : 7), h >= 50 ? 3 : h >= 30);
      if (q) { px(c, '#fff3c4', x + w / 2 + 4, top - 2, 1, 1); px(c, '#ffd34d', x + w / 2 - 5, top - 3, 1, 1); }
      px(c, 'k', x + 1, top + 5, w - 2, 4); px(c, '#2a3150', x + 2, top + 6, w - 4, 2); px(c, '#a6f06a', x + 2, top + 6, Math.round((w - 4) * f), 2);
      const ts = durS((craft.end - now) / 1000); if (h >= 30) drawText(c, ts, Math.round(x + w / 2 - textWidth(ts) / 2), top + 11, '#c9d1e0');
    } else {
      const on = blink(t, 1.4);
      px(c, on ? '#ffd34d' : '#8a6a20', x + w / 2 - 1, top - 10, 3, 9); px(c, on ? '#ffd34d' : '#8a6a20', x + w / 2 - 4, top - 7, 9, 3);
      if (h >= 30) drawText(c, 'FREE', Math.round(x + w / 2 - textWidth('FREE') / 2), top + 8, '#5a6380');
    }
    hits.push({ box: [x - 3, y - 3, w + 6, h + 6], h: { bench: i } });
  }

  function draw(c, S, t, pad, cw, sel) {
    hits = []; const now = Date.now();
    const n = E.benches(S), at = E.benchMap(S), L = layout(n);
    c.drawImage(background(pad, cw), -pad, 0);
    backAction(c, t);
    L.forEach((b, i) => bench(c, S, b, i, !b.ghost && at[i] >= 0 ? S.crafting[at[i]] : null, t, sel === i || (b.ghost && sel === 'more'), now));
    // the header: back out, the title, how many benches are busy, the storeroom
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
