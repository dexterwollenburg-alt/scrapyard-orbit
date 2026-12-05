// Scrapyard Orbit - the drone bays (Yard, Drones): fills the big picture. A launch shaft runs up the middle to a big door open
// onto space; on each side of it, a flight bay for every kind of drone (two per deck, five decks). A bay you own drones in is lit,
// its drones waiting on the pad with a fuel line plugged in and the count on its plate. Now and then one slides out into the
// shaft, rises and flies out through the door, and others come home and drop back into their bays. The next kind you can buy
// is a shut bay with a ? on it; the rest are shut. Tap a bay to find that drone in the list below.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const BaysView = (() => {
  const W = 160, H = 200, TOP = 16, DOOR = 46, Y0 = 52, BH = 27, GAP = 2, SX0 = 66, SX1 = 94, MID = 80;
  const SHORT = { claw: 'CLAW', drone: 'DRONE', tug: 'TUG', net: 'NET', crew: 'CREW', barge: 'BARGE', swarm: 'SWARM', tether: 'TETHER', crawl: 'CRAWL', rake: 'RAKE' };
  let hits = [];
  // where bay i sits: alternating left and right of the shaft, one deck per pair
  const bay = i => { const left = i % 2 === 0, y = Y0 + Math.floor(i / 2) * (BH + GAP); return { x: left ? 2 : SX1 + 2, y, w: SX0 - 4, h: BH, left }; };

  // ---- the hangar: drawn once per width ----
  let bg = null, bgKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => px(g, c, x + pad, y, w, h);
    let r = 777; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const L = -pad, R = W + pad;
    // hull plating everywhere
    P('#141927', L, 0, cw, H);
    for (let x = L - ((L % 20) + 20) % 20; x < R; x += 20) for (let y = TOP; y < H; y += 16) { P(rnd() < 0.2 ? '#181d2c' : '#1a2031', x + 1, y + 1, 18, 14); P('#222a3e', x + 1, y + 1, 18, 1); P('#0f131d', x + 1, y + 14, 18, 1); }
    // the launch door at the top: space beyond, the planet's edge, a frame with hazard stripes
    P('#0b0d1a', 44, TOP + 2, 72, DOOR - TOP - 1); P('#050611', 46, TOP + 4, 68, DOOR - TOP - 5);
    for (let k = 0; k < 30; k++) P(rnd() < 0.3 ? '#c9d1e0' : '#3b4252', 46 + Math.floor(rnd() * 68), TOP + 4 + Math.floor(rnd() * 22));
    for (let y = 0; y < 8; y++) { const w = Math.round(Math.sqrt(Math.max(0, 900 - (y - 9) ** 2 * 11))); P('#8a5034', 114 - w, DOOR - 9 + y, w, 1); } P('#f0b070', 92, DOOR - 9, 22, 1);
    for (let x = 44; x < 116; x += 6) { P('#f0c020', x, TOP + 1, 3, 2); P('#0b0d1a', x + 3, TOP + 1, 3, 2); }
    P('#3b4252', 42, TOP + 1, 3, DOOR - TOP); P('#3b4252', 115, TOP + 1, 3, DOOR - TOP); P('#6b7387', 42, TOP + 1, 1, DOOR - TOP); P('#6b7387', 115, TOP + 1, 1, DOOR - TOP);
    // control rooms either side of the door: windows with screens
    for (const [x, w] of [[L + 2, 40 + pad - 4], [118, 40 + pad - 4]]) {
      P('#0b0d1a', x, TOP + 4, w, 22); P('#2a2f3d', x + 1, TOP + 5, w - 2, 20); P('#0d1a2a', x + 2, TOP + 6, w - 4, 13);
      P('#1d3a52', x + 2, TOP + 6, w - 4, 1); P('#3b4252', x + 1, TOP + 19, w - 2, 6); P('#4a5266', x + 1, TOP + 19, w - 2, 1);
    }
    // a walkway under the door and the control rooms, with a rail
    P('#0b0d1a', L, DOOR, cw, 4); P('#4a5266', L, DOOR, cw, 1); P('#2a2f3d', L, DOOR + 1, cw, 3);
    for (let x = L; x < R; x += 3) P('#1b2133', x, DOOR + 2, 1, 2);
    P('#8a93a8', L, DOOR - 6, 42 + pad, 1); P('#8a93a8', 118, DOOR - 6, 42 + pad, 1);
    for (let x = L + 2; x < 42; x += 8) P('#6b7387', x, DOOR - 6, 1, 6); for (let x = 120; x < R; x += 8) P('#6b7387', x, DOOR - 6, 1, 6);
    // the shaft: a dark tube with rails, open at the top into the door
    P('#0b0d1a', SX0, DOOR + 4, SX1 - SX0, H - DOOR - 4); P('#0e1220', SX0 + 1, DOOR + 4, SX1 - SX0 - 2, H - DOOR - 4);
    for (const x of [SX0 + 2, SX1 - 4]) { P('#3b4252', x, DOOR + 4, 2, H - DOOR - 4); P('#6b7387', x, DOOR + 4, 1, H - DOOR - 4); }
    // the bays' outer frames: a deck girder between each pair
    for (let d = 0; d <= 5; d++) { const y = Y0 + d * (BH + GAP) - 2; P('#0b0d1a', L, y, SX0 - L, 2); P('#0b0d1a', SX1, y, R - SX1, 2); P('#3b4252', L, y, SX0 - L, 1); P('#3b4252', SX1, y, R - SX1, 1); }
    // the wider screens' sides: pipes and tanks beside the outer bays
    if (pad >= 6) for (const side of [-1, 1]) {
      const x0 = side < 0 ? L + 1 : W + 1, w = pad - 2;
      for (let y = Y0; y < H; y += 6) P('#2a2f3d', x0, y, w, 1);
      P('#3e6b8a', x0 + 1, Y0, 2, H - Y0); P('#5f8fb0', x0 + 1, Y0, 1, H - Y0);
      if (w >= 8) { P('#0b0d1a', x0 + 4, 120, w - 4, 26); P('#7a4a3a', x0 + 5, 122, w - 6, 22); P('#ffffff33', x0 + 5, 122, 1, 22); P('#f0c020', x0 + 5, 130, w - 6, 2); }
    }
    return bg;
  }

  // one bay: back wall, ceiling light, pad, fuel line, plate, and its drones (or a shut door)
  function drawBay(c, i, h, own, state, t, sel) {
    const b = bay(i), P = (col, x, y, w = 1, hh = 1) => px(c, col, x, y, w, hh), open = state === 'open';
    if (sel) P('#ffffff', b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    P('#0b0d1a', b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    if (!open) { // a shut door: hazard-striped shutter
      P('#262d42', b.x, b.y, b.w, b.h);
      for (let y = b.y + 2; y < b.y + b.h - 2; y += 4) P('#1d2232', b.x, y, b.w, 1);
      for (let x = b.x; x < b.x + b.w - 2; x += 6) { P('#f0c020', x, b.y + b.h - 4, 3, 3); P('#0b0d1a', x + 3, b.y + b.h - 4, 3, 3); }
      if (state === 'next') { const s = '?', cx = b.x + b.w / 2; P('#0b0d1a', cx - 6, b.y + 5, 12, 11); P(blink(t, 1.2) ? '#ffd34d' : '#8a6a20', cx - 5, b.y + 6, 10, 9); drawText(c, s, Math.round(cx - 1), b.y + 8, '#0b0d1a', null); drawText(c, 'SIGNAL', b.x + (b.left ? 3 : b.w - 26), b.y + 2, '#8a6a20', null); }
      else { P('#3b4252', b.x + b.w / 2 - 3, b.y + 8, 6, 5); P('#3b4252', b.x + b.w / 2 - 2, b.y + 5, 4, 3); P('#262d42', b.x + b.w / 2 - 1, b.y + 6, 2, 2); }
      return;
    }
    // inside: back wall, a light strip on the ceiling, the pad
    P('#1b2133', b.x, b.y, b.w, b.h); P('#232a40', b.x, b.y, b.w, 1);
    for (let x = b.x + 4; x < b.x + b.w; x += 10) P('#202740', x, b.y + 2, 1, b.h - 6);
    P('#c9d1e0', b.x + 6, b.y + 1, b.w - 12, 1); c.save(); c.globalAlpha = 0.12; P('#c9d1e0', b.x + 4, b.y + 2, b.w - 8, 8); c.restore();
    P('#3b4252', b.x, b.y + b.h - 4, b.w, 4); P('#6b7387', b.x, b.y + b.h - 4, b.w, 1);
    const edge = b.left ? b.x + b.w - 3 : b.x; // the open side, onto the shaft
    for (let y = b.y; y < b.y + b.h; y += 4) { P('#f0c020', edge, y, 3, 2); P('#0b0d1a', edge, y + 2, 3, 2); }
    P(blink(t + i * 0.3, 1) ? '#a6f06a' : '#2e8a3e', b.left ? edge - 2 : edge + 3, b.y + 3, 1, 2);
    // the plate: name and how many
    const name = SHORT[h.id] || h.id.toUpperCase(), n = 'x' + fmt(own), tx = s => (b.left ? b.x + 3 : b.x + b.w - 3 - textWidth(s)); // on the back wall
    drawText(c, name, tx(name), b.y + 3, '#8a93a8', null); drawText(c, n, tx(n), b.y + 9, '#ffd34d', null);
    // the drones on the pad: a couple more behind when you have them, the front one bigger, bobbing on its thrusters
    const [sw, sh] = sprSize(h.id), k = sw <= 8 && sh <= 6 ? 3 : 2, padY = b.y + b.h - 4, fx = b.left ? b.x + b.w - 8 - sw * k : b.x + 8;
    if (own > 1) { c.save(); c.globalAlpha = 0.45; drawSprite(c, h.id, Math.round(fx + sw * k / 2 - sw / 2 + (b.left ? -4 : 4)), b.y + 3, !b.left); c.restore(); } // another one parked up in the back
    const bob = Math.round(Math.sin(t * 3 + i) * 1);
    c.save(); c.translate(Math.round(fx), padY - sh * k - 2 + bob); c.scale(k, k); drawSprite(c, h.id, 0, 0, !b.left); c.restore();
    if (blink(t * 2 + i, 2)) P('#4fd6e8', Math.round(fx + sw * k / 2 - 1), padY - 2 + bob, 2, 1); // thruster glow
    // a fuel line along the floor from a tank on the back wall up to the drone
    const tx0 = b.left ? b.x + 2 : b.x + b.w - 6; P('#0b0d1a', tx0 - 1, padY - 9, 6, 9); P('#7a4a3a', tx0, padY - 8, 4, 8); P('#ffffff33', tx0, padY - 8, 1, 8); P('#f0c020', tx0, padY - 5, 4, 1);
    const hx0 = b.left ? tx0 + 4 : tx0 - 1, hx1 = Math.round(b.left ? fx + 2 : fx + sw * k - 3);
    for (let x = Math.min(hx0, hx1); x <= Math.max(hx0, hx1); x++) P('#5a2a2a', x, padY - 1, 1, 1);
    P('#5a2a2a', hx1, padY - 3 + bob, 1, 2);
    hits.push({ box: [b.x - 2, b.y - 2, b.w + 4, b.h + 4], h: { h: h.id } });
  }

  // ---- flights: drones leaving through the shaft and coming home ----
  const flights = [];
  let nextAt = 0;
  function flyTick(c, S, t, open) {
    if (t > nextAt && open.length) {
      nextAt = t + 0.7 + Math.random() * 1.2;
      const i = open[Math.floor(Math.random() * open.length)], b = bay(i), home = Math.random() < 0.4;
      flights.push({ id: E.D.helpers[i].id, i, sx: b.left ? b.x + b.w - 6 : b.x + 6, sy: b.y + b.h - 10, home, t0: t });
    }
    for (let k = flights.length - 1; k >= 0; k--) {
      const f = flights[k], age = t - f.t0, T1 = 0.6, T2 = T1 + 1.6 * (f.sy - DOOR) / 150 + 0.4;
      if (age > T2 + 0.4) { flights.splice(k, 1); continue; }
      let q = f.home ? T2 - age : age, x, y, a = 1;
      if (q < 0) q = 0;
      if (q < T1) { const e = q / T1; x = f.sx + (MID - f.sx) * e; y = f.sy; }
      else { const e = Math.min(1, (q - T1) / (T2 - T1)); x = MID; y = f.sy + (TOP + 6 - f.sy) * (e * e); a = 1 - Math.max(0, e - 0.8) * 5; }
      const [sw, sh] = sprSize(f.id);
      c.save(); c.globalAlpha = Math.max(0, a);
      drawSprite(c, f.id, Math.round(x - sw / 2), Math.round(y - sh / 2), f.sx > MID);
      if (q >= T1) for (let j = 1; j < 5; j++) px(c, j < 2 ? '#ffd34d' : '#f08a24', Math.round(x) - 1, Math.round(y + sh / 2) + j * (f.home ? -1 : 1) * 2 + (f.home ? -sh : 0), 2, 1); // thrust flame
      c.restore();
    }
  }

  function draw(c, S, t, pad, cw, sel) {
    hits = [];
    c.drawImage(background(pad, cw), -pad, 0);
    const list = E.D.helpers, firstLocked = list.findIndex((h, i) => !E.own(S, h.id) && i > 0 && !E.own(S, list[i - 1].id)), open = [];
    // the shaft's guide lights run upwards when anything is flying
    for (let y = DOOR + 6; y < H; y += 6) { const on = Math.floor(y / 6 + t * 8) % 6 === 0; px(c, on ? '#4fd6e8' : '#1d3a52', SX0 + 5, y, 2, 1); px(c, on ? '#4fd6e8' : '#1d3a52', SX1 - 7, y, 2, 1); }
    // the door's force field shimmers
    c.save(); c.globalAlpha = 0.15 + Math.sin(t * 2) * 0.05; for (let y = TOP + 4; y < DOOR - 1; y += 3) px(c, '#4fd6e8', 46, y + (Math.floor(t * 6) % 3), 68, 1); c.restore();
    // control rooms: blinking screens and someone at the desk
    for (const [x, w] of [[-pad + 2, 40 + pad - 4], [118, 40 + pad - 4]]) {
      for (let k = 0; k < 3; k++) { const row = Math.floor(t * 1.5) + k + x; px(c, '#2e8a3e', x + 4, TOP + 8 + k * 3, 4 + (row * 7 % 9), 1); }
      px(c, blink(t + x, 1.5) ? '#e2453c' : '#5a2a2a', x + w - 5, TOP + 8, 2, 2);
      drawSprite(c, 'person', x + Math.round(w / 2) + 2, TOP + 12, x > 80);
    }
    // a warning beacon over the door, turning while drones fly
    { const on = (t * 2) % 1 < 0.5; px(c, 'k', 78, TOP - 0, 5, 3); px(c, on ? '#ffd34d' : '#8a6a20', 79, TOP, 3, 2); }
    list.forEach((h, i) => {
      if (i >= 10) return;
      const own = E.own(S, h.id), state = own ? 'open' : i === firstLocked ? 'next' : i === 0 ? 'next' : 'shut';
      if (own) open.push(i);
      drawBay(c, i, h, own, state, t, sel === h.id);
    });
    flyTick(c, S, t, open);
    // a walker on the walkway under the door
    { const k = (t * 0.08) % 2, f = k < 1 ? k : 2 - k, x = -pad + 6 + f * (W + pad * 2 - 20), bob = Math.abs(Math.sin(t * 8)) < 0.5 ? 0 : 1; drawSprite(c, 'person', Math.round(x), DOOR - 7 - bob, k >= 1); }
    // the header: back out, the title, how many drones
    px(c, '#070816', -pad, 0, cw, TOP - 1); px(c, '#2a3150', -pad, TOP - 1, cw, 1);
    px(c, 'k', 1, 1, 26, 11); px(c, 'o', 2, 2, 24, 9); drawText(c, '<OUT', 5, 4, '#0b0d1a', null); hits.push({ box: [0, 0, 28, 13], h: 'back' });
    drawText(c, 'DRONE BAYS', 32, 4, '#ffd34d');
    const tot = list.reduce((a, h) => a + E.own(S, h.id), 0), st = fmt(tot) + ' DRONES'; drawText(c, st, cw - pad - 3 - textWidth(st), 4, '#4fd6e8');
  }
  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) { const [bx, by, bw, bh] = hits[i].box; if (x >= bx && x < bx + bw && y >= by && y < by + bh) return hits[i].h; }
    return y >= TOP ? 'none' : null;
  }
  return { draw, hit };
})();
