// Scrapyard Orbit - the drone bays (Yard, Drones): fills the big picture. A launch shaft runs up the middle to a big door open
// onto space; on each side of it, a flight bay for every kind of drone (two per deck, six decks). A bay you own drones in is lit,
// its drones waiting on the pad with a fuel line plugged in and the count on its plate. Now and then one slides out into the
// shaft, rises and flies out through the door, and others come home and drop back into their bays. The next kind you can buy
// is a shut bay with a ? on it; the rest are shut. Tap a bay to find that drone in the list below.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const BaysView = (() => {
  const W = 160, H = 200, TOP = 16, DOOR = 46, Y0 = 52, BH = 22, GAP = 2, SX0 = 70, SX1 = 90, MID = 80;
  const SHORT = { claw: 'CLAW', drone: 'DRONE', tug: 'TUG', net: 'NET', crew: 'CREW', barge: 'BARGE', swarm: 'SWARM', tether: 'TETHER', crawl: 'CRAWL', rake: 'RAKE', hive: 'HIVE', forge: 'FORGE' };
  let hits = [];
  const ROOMS = [[4, 36], [120, 36]]; // the control rooms either side of the door (fixed size: wider screens get more hangar, not stretched rooms)
  let deco = { workers: [], screens: [], boards: [], lifts: [], gauges: [] }; // the moving bits of the wider screens' side areas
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
    for (const [x, w] of ROOMS) {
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
    for (let d = 0; d <= 6; d++) { const y = Y0 + d * (BH + GAP) - 2; P('#0b0d1a', L, y, SX0 - L, 2); P('#0b0d1a', SX1, y, R - SX1, 2); P('#3b4252', L, y, SX0 - L, 1); P('#3b4252', SX1, y, R - SX1, 1); }
    // the wider screens' sides (a computer, a book-style foldable): more hangar, not stretched rooms. Up top a launch board;
    // down the outer edge a lift carrying drones between the decks; on each deck racks, fuel tanks, crates, barrels,
    // consoles and a mechanic at a bench.
    deco = { workers: [], screens: [], boards: [], lifts: [], gauges: [] };
    const crate = (x, y, w, h, col) => { P('#0b0d1a', x - 1, y - h - 1, w + 2, h + 1); P(col, x, y - h, w, h); P('#ffffff33', x, y - h, w, 1); P('#00000055', x, y - 1, w, 1); if (w > 5 && h > 4) { P('#e8e0c8', x + 1, y - h + 2, Math.min(3, w - 2), 1); for (let yy = y - h + 4; yy < y - 1; yy += 2) P('#00000033', x + 1, yy, w - 2, 1); } };
    const ITEMS = {
      crates: (x, fy) => { crate(x, fy, 8, 7, '#8a6a3a'); crate(x + 9, fy, 8, 9, '#5a6b7a'); crate(x + 2, fy - 8, 6, 5, '#3e6b8a'); return 18; },
      tank: (x, fy) => { P('#0b0d1a', x - 1, fy - 19, 11, 19); P('#7a4a3a', x, fy - 18, 9, 18); P('#a8664a', x + 1, fy - 18, 2, 18); P('#00000044', x + 6, fy - 18, 3, 18); P('#c9d1e0', x, fy - 14, 9, 1); P('#c9d1e0', x, fy - 5, 9, 1); P('#f0c020', x + 2, fy - 11, 5, 3); P('#0b0d1a', x + 3, fy - 10, 3, 1); P('#6b7387', x + 9, fy - 8, 3, 2); deco.gauges.push({ x: x + 2, y: fy - 17 }); return 13; },
      rack: (x, fy) => { P('#3b4252', x, fy - 19, 1, 19); P('#3b4252', x + 15, fy - 19, 1, 19); for (const sy of [fy - 19, fy - 10, fy - 1]) { P('#6b7387', x, sy, 16, 1); } for (let k = 0; k < 3; k++) { P('#c9d1e0', x + 2 + k * 5, fy - 12, 3, 1); P('#4fd6e8', x + 2 + k * 5, fy - 4, 2, 2); P('#8a93a8', x + 1 + k * 5, fy - 3, 4, 2); } P('#e2453c', x + 6, fy - 13, 2, 2); return 18; },
      bench: (x, fy) => { P('#0b0d1a', x - 1, fy - 8, 18, 3); P('#6b7387', x, fy - 8, 16, 1); P('#4a5266', x, fy - 7, 16, 1); P('#3b4252', x + 1, fy - 6, 1, 6); P('#3b4252', x + 14, fy - 6, 1, 6); P('#8a93a8', x + 4, fy - 10, 5, 2); P('#f0c020', x + 10, fy - 10, 2, 2); deco.workers.push({ x: x + 16, fy, sx: x + 7, sy: fy - 10 }); return 26; },
      barrels: (x, fy) => { for (const [bx, col] of [[x, '#3e6b8a'], [x + 8, '#7a4a3a']]) { P('#0b0d1a', bx - 1, fy - 12, 8, 12); P(col, bx, fy - 11, 6, 11); P('#ffffff44', bx + 1, fy - 11, 1, 11); P('#c9d1e0', bx, fy - 12, 6, 1); P('#00000055', bx, fy - 8, 6, 1); P('#00000055', bx, fy - 4, 6, 1); P('#f0c020', bx + 2, fy - 7, 2, 2); } return 16; },
      console: (x, fy) => { P('#0b0d1a', x - 1, fy - 17, 14, 11); P('#2a2f3d', x, fy - 16, 12, 9); P('#050611', x + 1, fy - 15, 10, 7); P('#3b4252', x + 5, fy - 6, 2, 6); P('#4a5266', x + 2, fy - 1, 8, 1); deco.screens.push({ x: x + 1, y: fy - 15, w: 10, h: 7 }); return 15; },
    };
    const KINDS = Object.keys(ITEMS);
    if (pad >= 10) for (const side of [-1, 1]) {
      const x0 = side < 0 ? L + 1 : W + 1, w = pad - 2;
      // the side wall behind the decks
      P('#11151f', x0, Y0 - 2, w, H - Y0 + 2); for (let x = x0 + 4; x < x0 + w; x += 12) P('#161b28', x, Y0, 1, H - Y0);
      // a lift on the outer edge: rails and a cable
      let ix0 = x0, iw = w;
      if (w >= 30) {
        const lx = side < 0 ? x0 + 1 : x0 + w - 13; P('#0b0d1a', lx, Y0 - 2, 12, H - Y0 + 2); P('#3b4252', lx, Y0 - 2, 1, H - Y0 + 2); P('#3b4252', lx + 11, Y0 - 2, 1, H - Y0 + 2);
        for (let y = Y0; y < H; y += 5) { P('#262d42', lx + 1, y, 10, 1); }
        deco.lifts.push({ x: lx + 1, w: 10 }); if (side < 0) ix0 += 14; iw -= 14;
      }
      // the decks: things standing on each floor, packed in while they fit
      for (let d = 0; d < 6; d++) {
        const fy = Y0 + d * (BH + GAP) + BH - 1; let x = side < 0 ? ix0 + 1 : ix0 + 2, j = 0, n = 0;
        P('#3b4252', ix0, fy, iw, 1);
        while (n++ < 6) {
          const kind = KINDS[(d + j + (side > 0 ? 3 : 0)) % KINDS.length], need = { crates: 18, tank: 13, rack: 18, bench: 26, barrels: 16, console: 15 }[kind];
          if (x + need > ix0 + iw - 1) { j++; if (j > 12) break; continue; }
          x += ITEMS[kind](x, fy) + 2; j++;
        }
      }
      // up top beside the control rooms: a launch board and a hazard sign
      const tx0 = side < 0 ? L + 2 : 158, tw = side < 0 ? 2 - (L + 2) : R - 2 - 158;
      if (tw >= 12) {
        const bw = Math.min(tw - 2, 40), bx = side < 0 ? tx0 + tw - bw - 1 : tx0 + 1;
        P('#0b0d1a', bx, TOP + 4, bw, 22); P('#262d42', bx + 1, TOP + 5, bw - 2, 20); P('#050611', bx + 2, TOP + 6, bw - 4, 18);
        deco.boards.push({ x: bx + 2, y: TOP + 6, w: bw - 4, h: 18 });
        if (tw >= bw + 12) { const sx = side < 0 ? bx - 10 : bx + bw + 2; for (let k = 0; k < 8; k++) P(k % 2 ? '#0b0d1a' : '#f0c020', sx, TOP + 6 + k * 2, 8, 2); }
      }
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
      for (let y = b.y + 2; y < b.y + b.h - 2; y += 3) P('#1d2232', b.x, y, b.w, 1);
      for (let x = b.x; x < b.x + b.w - 2; x += 6) { P('#f0c020', x, b.y + b.h - 3, 3, 3); P('#0b0d1a', x + 3, b.y + b.h - 3, 3, 3); }
      if (state === 'next') { const s = '?', cx = b.x + b.w / 2; P('#0b0d1a', cx - 6, b.y + 4, 12, 11); P(blink(t, 1.2) ? '#ffd34d' : '#8a6a20', cx - 5, b.y + 5, 10, 9); drawText(c, s, Math.round(cx - 1), b.y + 7, '#0b0d1a', null); drawText(c, 'SIGNAL', b.x + (b.left ? 3 : b.w - 26), b.y + 2, '#8a6a20', null); }
      else { P('#3b4252', b.x + b.w / 2 - 3, b.y + 8, 6, 5); P('#3b4252', b.x + b.w / 2 - 2, b.y + 5, 4, 3); P('#262d42', b.x + b.w / 2 - 1, b.y + 6, 2, 2); }
      return;
    }
    // inside: back wall, a light strip on the ceiling, the pad
    P('#1b2133', b.x, b.y, b.w, b.h); P('#232a40', b.x, b.y, b.w, 1);
    for (let x = b.x + 4; x < b.x + b.w; x += 10) P('#202740', x, b.y + 2, 1, b.h - 6);
    P('#c9d1e0', b.x + 6, b.y + 1, b.w - 12, 1); c.save(); c.globalAlpha = 0.12; P('#c9d1e0', b.x + 4, b.y + 2, b.w - 8, 8); c.restore();
    P('#3b4252', b.x, b.y + b.h - 3, b.w, 3); P('#6b7387', b.x, b.y + b.h - 3, b.w, 1);
    const edge = b.left ? b.x + b.w - 3 : b.x; // the open side, onto the shaft
    for (let y = b.y; y < b.y + b.h; y += 4) { P('#f0c020', edge, y, 3, 2); P('#0b0d1a', edge, y + 2, 3, 2); }
    P(blink(t + i * 0.3, 1) ? '#a6f06a' : '#2e8a3e', b.left ? edge - 2 : edge + 3, b.y + 3, 1, 2);
    // the plate: name and how many
    const lvl = upLevel(S, h.id), name = SHORT[h.id] || h.id.toUpperCase(), n = 'x' + fmt(own), tx = s => (b.left ? b.x + 3 : b.x + b.w - 3 - textWidth(s)); // on the back wall
    drawText(c, name, tx(name), b.y + 3, '#8a93a8', null); drawText(c, n, tx(n), b.y + 9, '#ffd34d', null);
    // the drones on the pad: a couple more behind when you have them, the front one bigger, bobbing on its thrusters
    // placed by its hull (the sprite has room around it for every upgrade part), so parts stick out without moving the drone
    const spr = bayUp(h.id, lvl), [sw, sh] = sprSize('bay_' + h.id), [W] = sprSize(spr), k = 1, padY = b.y + b.h - 3, fx = b.left ? b.x + b.w - 4 - sw * k : b.x + 4;
    const bob = Math.round(Math.sin(t * 3 + i) * 1), hx = b.left ? BAY_PAD.L : W - BAY_PAD.L - sw;
    c.save(); c.translate(Math.round(fx) - hx, Math.max(b.y + 1, padY - sh * k - 1 + bob) - BAY_PAD.T); drawSprite(c, spr, 0, 0, !b.left); c.restore();
    if (blink(t * 2 + i, 2)) P('#4fd6e8', Math.round(fx + sw * k / 2 - 1), padY - 1 + bob, 2, 1); // thruster glow
    // a fuel line along the floor from a tank on the back wall up to the drone
    const tx0 = b.left ? b.x + 2 : b.x + b.w - 6; P('#0b0d1a', tx0 - 1, padY - 5, 6, 5); P('#7a4a3a', tx0, padY - 4, 4, 4); P('#ffffff33', tx0, padY - 4, 1, 4); P('#f0c020', tx0, padY - 3, 4, 1);
    const hx0 = b.left ? tx0 + 4 : tx0 - 1, hx1 = Math.round(b.left ? fx + 2 : fx + sw * k - 3);
    for (let x = Math.min(hx0, hx1); x <= Math.max(hx0, hx1); x++) P('#5a2a2a', x, padY, 1, 1);
    
    // its upgrades: a pip each (8), lit for the ones it has
    { const px0 = b.left ? b.x + 3 : b.x + b.w - 18; P('#0b0d1a', px0 - 1, b.y + 15, 17, 3); for (let k = 0; k < 8; k++) P(k < lvl ? '#4fd6e8' : '#3b4252', px0 + k * 2, b.y + 16, 1, 1); }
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
    for (const [x, w] of ROOMS) {
      for (let k = 0; k < 3; k++) { const row = Math.floor(t * 1.5) + k + x; px(c, '#2e8a3e', x + 4, TOP + 8 + k * 3, 4 + (row * 7 % 9), 1); }
      px(c, blink(t + x, 1.5) ? '#e2453c' : '#5a2a2a', x + w - 5, TOP + 8, 2, 2);
      drawSprite(c, 'person', x + Math.round(w / 2) + 2, TOP + 12, x > 80);
    }
    // a warning beacon over the door, turning while drones fly
    { const on = (t * 2) % 1 < 0.5; px(c, 'k', 78, TOP - 0, 5, 3); px(c, on ? '#ffd34d' : '#8a6a20', 79, TOP, 3, 2); }
    list.forEach((h, i) => {
      const own = E.own(S, h.id), state = own ? 'open' : i === firstLocked ? 'next' : i === 0 ? 'next' : 'shut';
      if (own) open.push(i);
      drawBay(c, i, h, own, state, t, sel === h.id);
    });
    flyTick(c, S, t, open);
    // the wider screens' sides: the lift, mechanics at work, screens, gauges and the launch boards
    deco.lifts.forEach((l, li) => {
      const ph = (t * 0.12 + li * 0.5) % 2, f = ph < 1 ? ph : 2 - ph, ly = Math.round(Y0 + f * (H - Y0 - 12));
      for (let y = Y0 - 2; y < ly; y += 2) px(c, '#6b7387', l.x + 5, y, 1, 1);
      px(c, 'k', l.x, ly, l.w, 10); px(c, '#4a5266', l.x, ly + 8, l.w, 2); px(c, '#f0c020', l.x, ly + 9, l.w, 1);
      drawSprite(c, E.D.helpers[li * 3 % 6].id, l.x + 1, ly + 3, li > 0);
      px(c, blink(t, 3) ? '#ffd34d' : '#8a6a20', l.x + 1, ly + 1, 1, 1);
    });
    deco.workers.forEach((w, wi) => {
      drawSprite(c, 'person', w.x, w.fy - 7, true);
      if (Math.sin(t * 4 + wi * 2) > 0.3) { px(c, '#ffffff', w.sx, w.sy, 1, 1); if (blink(t, 10)) px(c, '#ffd34d', w.sx + (Math.random() < 0.5 ? -1 : 1), w.sy - 1, 1, 1); }
    });
    deco.screens.forEach((s, si) => { for (let k = 0; k < s.w - 2; k++) px(c, si % 2 ? '#4fd6e8' : '#a6f06a', s.x + 1 + k, s.y + s.h - 2 - Math.round((Math.sin(t * 2.5 + k * 0.9 + si) * 0.5 + 0.5) * (s.h - 3)), 1, 1); });
    deco.gauges.forEach((g, gi) => { px(c, '#c9d1e0', g.x, g.y, 4, 3); px(c, '#e2453c', g.x + 1 + Math.round(Math.sin(t * 2 + gi) + 1), g.y + 1, 1, 1); });
    deco.boards.forEach((b, bi) => {
      if (b.w >= 27) drawText(c, 'LAUNCH', b.x + 2, b.y + 1, '#f08a24', null); else px(c, blink(t, 2) ? '#f08a24' : '#8a4a20', b.x + 2, b.y + 2, b.w - 4, 2);
      const rows = Math.floor((b.h - 8) / 3);
      for (let k = 0; k < rows; k++) {
        const r = Math.floor(t * 0.8) + k + bi * 5, on = k === 0 && blink(t, 2);
        px(c, on ? '#a6f06a' : '#2e8a3e', b.x + 2, b.y + 8 + k * 3, Math.min(b.w - 12, 6 + (r * 7) % 14), 1);
        px(c, (r % 3) ? '#4fd6e8' : '#ffd34d', b.x + b.w - 6, b.y + 8 + k * 3, 4, 1);
      }
    });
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
