// Scrapyard Orbit - the operations room (Fleet, Operation): fills the big picture. The station's busy briefing room: a waist-high
// holo-table in the middle shows the day's derelict as a turning blue hologram (the parts already cut away flicker as an
// outline) with crew round it pointing things out; a bank of monitors along the back wall with people at it; consoles and
// their operators at the sides; a printer churning out paper and a coffee machine; and people hurrying across the floor with
// clipboards and stacks of paper. Wall screens show the four stages and a radar sweep, and the target hangs out the window.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const OpsRoom = (() => {
  const W = 160, H = 200, CEIL = 22, WALL = 100, WX0 = 42, WX1 = 118, WY0 = 27, WY1 = 60, TX = 80, TY = 146;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  // stand-ins so the room is always busy (the station's own crew come first)
  const ROLES = ['pilot', 'cutter', 'scav', 'engineer', 'scientist', 'trader'];
  const STAND = Array.from({ length: 34 }, (_, i) => ({ id: 900 + i, role: ROLES[i % 6], skin: ['#f2c29b', '#c98e5f', '#8d5a3b', '#f7d7b5', '#a86b45'][i % 5], hair: ['#3a2a20', '#c8a050', '#1b1b1b', '#8a4a2a', '#d8d0c0', '#5a3a6a'][(i * 5) % 6] }));
  // where people are: [x, feet y, facing, what they do, layer] - layer 1 at the table's far side, 2 in front of everything
  const SEATS = [[50, 97], [78, 97], [106, 97]]; // sitting at the monitor bank, seen from behind
  const SPOTS = [[66, 147, 1, 'point', 1], [90, 147, -1, 'chat', 1], [21, 118, -1, 'arcade', 2], [134, 118, 1, 'arcade', 2], [50, 164, 1, 'chat', 2], [107, 164, -1, 'point', 2]];
  // the work trenches sunk in the floor beside and in front of the table: consoles along their far wall, people seated at
  // them, and a technician at an open electronics rack (sparks, loose wires). [x, y, w, h, seats, rack x]
  const TRENCH = [[3, 127, 46, 22, [9, 25], 38], [111, 127, 46, 22, [128, 145], 114], [16, 176, 128, 22, [23, 41, 59, 96, 114, 132], 74]];
  // people crossing the floor: [feet y, speed, start, what they carry]
  const LANES = [[121, 13, 0, 'clip'], [124, -16, 70, 'papers'], [122, 9, 200, 'crate'], [169, -17, 40, 'papers'], [171, 12, 130, 'mug'], [170, 20, 260, 'clip']];

  // ---- the room itself: drawn once per width ----
  let bg = null, bgKey = '';
  function room(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); };
    const L = -pad, R = W + pad;
    // ceiling with strip lights, the back wall with panel seams, a pipe and warning stripes, the floor plates
    P('#0b0d1a', L, 0, cw, CEIL); for (let x = L + 4; x < R; x += 24) { P('#3b4252', x, CEIL - 3, 16, 2); P('#fff4c0', x + 1, CEIL - 2, 14, 1); }
    P('#1a2033', L, CEIL, cw, WALL - CEIL); P('#141a2b', L, CEIL, cw, 2);
    for (let x = L + 4; x < R; x += 20) P('#141a2b', x, CEIL + 2, 1, 40);
    P('#2a3044', L, 63, cw, 2); P('#3b4252', L, 63, cw, 1); for (let x = L + 9; x < R; x += 30) P('#141a2b', x, 62, 2, 4);
    for (let x = L; x < R; x += 6) { P('#f0c020', x, WALL - 3, 3, 2); P('#0b0d1a', x + 3, WALL - 3, 3, 2); }
    P('#0b0d1a', L, WALL - 1, cw, 2); P('#232838', L, WALL + 1, cw, H - WALL - 1);
    for (let y = WALL + 7, k = 0; y < H; y += 7 + k, k++) P('#1b2030', L, y, cw, 1);
    for (let x = L + 10; x < R; x += 22) P('#1b2030', x, WALL + 1, 1, H - WALL - 1);
    // the window's frame (the glass is live)
    P('#0b0d1a', WX0 - 3, WY0 - 3, WX1 - WX0 + 6, WY1 - WY0 + 6); P('#4a5266', WX0 - 2, WY0 - 2, WX1 - WX0 + 4, 1); P('#2a3044', WX0 - 2, WY1 + 1, WX1 - WX0 + 4, 1);
    for (const x of [WX0 - 2, WX1 + 1]) P('#3b4252', x, WY0 - 1, 1, WY1 - WY0 + 2);
    // wall screens beside the window, and a pinboard of charts and notes at each end on wide screens
    for (const x of [8, 130]) { P('#0b0d1a', x - 1, 26, 24, 34); P('#3b4252', x, 27, 22, 32); P('#070816', x + 1, 28, 20, 30); }
    for (const x of [L + 2, R - 22]) if (x + 20 < 7 || x > 153) {
      P('#0b0d1a', x, 30, 20, 24); P('#8a6a40', x + 1, 31, 18, 22);
      for (const [nx, ny, c] of [[2, 2, 'W'], [9, 3, 'y'], [3, 11, 'W'], [11, 12, 'c'], [6, 17, 'W']]) { P(c, x + nx, ny + 30, 6, 5); P('k', x + nx + 1, ny + 32, 4, 1); P('r', x + nx + 2, ny + 30); }
    }
    // the monitor bank along the back: five screens on arms over a long desk
    P('#0b0d1a', 28, 66, 104, 2);
    for (let i = 0; i < 5; i++) { const x = 30 + i * 20; P('#0b0d1a', x, 67, 18, 14); P('#3b4252', x + 1, 68, 16, 12); P('#070816', x + 2, 69, 14, 10); P('#3b4252', x + 8, 81, 2, 4); }
    P('#0b0d1a', 26, 84, 108, 14); P('#4a5266', 27, 85, 106, 2); P('#6b7387', 27, 85, 106, 1); P('#2a3044', 27, 87, 106, 10);
    for (let x = 32; x < 130; x += 9) P('#1b2133', x, 90, 5, 4);
    // the side consoles: a tall cabinet of lights on each side
    for (const x0 of [2, 140]) { P('#0b0d1a', x0, 98, 18, 22); P('#3b4252', x0 + 1, 99, 16, 3); P('#4a5266', x0 + 1, 99, 16, 1); P('#2a3044', x0 + 1, 102, 16, 17); P('#070816', x0 + 3, 104, 12, 6); }
    // a printer on a stand (left) and a coffee machine on a cabinet (right), in the back aisle
    P('#0b0d1a', 23, 106, 13, 14); P('#2a3044', 24, 112, 11, 7); P('#0b0d1a', 23, 104, 13, 8); P('#c8ccd8', 24, 105, 11, 6); P('#8a93a8', 24, 109, 11, 1); P('#0b0d1a', 26, 110, 7, 1);
    P('#0b0d1a', 125, 100, 13, 20); P('#3b4252', 126, 101, 11, 10); P('#6b7387', 126, 101, 11, 1); P('#0b0d1a', 129, 105, 5, 4); P('#2a3044', 126, 112, 11, 7); P('#4a5266', 128, 114, 7, 1);
    // the trenches: a dark rim, the far wall lined with console housings, a deep floor, a lit step on the near edge
    for (const [x, y, w, h, , rk] of TRENCH) {
      P('#0b0d1a', x - 1, y - 1, w + 2, h + 2); P('#6b7387', x, y - 1, w, 1); P('#141a2b', x, y, w, 11); P('#0c0f1a', x, y + 11, w, h - 11);
      for (let cx = x + 2; cx < x + w - 7; cx += 9) if (Math.abs(cx + 3 - rk - 3) > 6) { P('#2a3044', cx, y + 1, 8, 8); P('#3b4252', cx, y + 1, 8, 1); P('#070816', cx + 1, y + 2, 6, 4); }
      P('#0b0d1a', rk - 1, y + 1, 10, h - 4); P('#2a3044', rk, y + 1, 8, h - 5); P('#163a24', rk + 1, y + 3, 6, h - 9); for (let yy = y + 4; yy < y + h - 7; yy += 3) { P('#5fd35f', rk + 2, yy, 2, 1); P('#ffd34d', rk + 5, yy + 1); } // the open rack, a circuit board inside
      P('#0b0d1a', x - 1, y + h - 4, w + 2, 1); P('#3b4252', x - 1, y + h - 3, w + 2, 2); P('#6b7387', x - 1, y + h - 3, w + 2, 1); for (let xx = x; xx < x + w; xx += 6) P('#f0c020', xx, y + h - 1, 3, 1);
      for (const px_ of [x - 1, x + w]) P('#4a5266', px_, y - 4, 1, 4); P('#4a5266', x - 1, y - 4, w + 2, 1); // a rail along the far edge
    }
    return bg;
  }
  // the holo-table: a low, wide table at waist height, with a glowing projector set in its top
  function table(c) {
    px(c, '#0b0d1a', TX - 24, TY - 1, 48, 9); px(c, '#4a5266', TX - 23, TY, 46, 2); px(c, '#6b7387', TX - 22, TY, 44, 1);
    px(c, '#2a3044', TX - 23, TY + 2, 46, 5); for (let x = TX - 19; x <= TX + 17; x += 6) px(c, '#1b2133', x, TY + 4, 2, 1);
    px(c, '#0b0d1a', TX - 20, TY + 8, 4, 5); px(c, '#0b0d1a', TX + 16, TY + 8, 4, 5); px(c, '#3b4252', TX - 19, TY + 8, 2, 4); px(c, '#3b4252', TX + 17, TY + 8, 2, 4);
    px(c, '#0b0d1a', TX - 8, TY + 8, 16, 3); px(c, '#3b4252', TX - 7, TY + 8, 14, 1);
  }

  // ---- the hologram: the derelict's own pixels, tinted blue; cut-away sections only as a broken outline ----
  const HOLO = new Map();
  function holo(h, cut, red) {
    const key = h.id + ':' + cut + (red ? 'r' : ''); let c = HOLO.get(key); if (c) return c;
    const a = Scene.hulkArt(h); c = document.createElement('canvas'); c.width = a.total + 2; c.height = a.hmax + 2; const g = c.getContext('2d');
    a.secs.forEach((s, i) => s.pix.forEach(p => {
      const x = 1 + a.total / 2 + s.dx + p.x, y = 1 + a.hmax / 2 + s.dy + p.y, gone = i < cut;
      if (gone && (p.c !== 'k' || (x + y) % 2)) return;
      g.fillStyle = red ? (gone ? '#7a2a2a' : p.c === 'k' ? '#ffc0b0' : (y % 3 ? '#ff5a4a' : '#c8302a')) : gone ? '#2b6f80' : p.c === 'k' ? '#9ff4ff' : (y % 3 ? '#4fd6e8' : '#2fa6c0'); g.fillRect(x, y, 1, 1);
    }));
    HOLO.set(key, c); return c;
  }
  // the target out of the window: the same ship, dark against space
  const FAR = new Map();
  function far(h) {
    let c = FAR.get(h.id); if (c) return c;
    const a = Scene.hulkArt(h); c = document.createElement('canvas'); c.width = a.total + 2; c.height = a.hmax + 2; const g = c.getContext('2d');
    a.secs.forEach(s => s.pix.forEach(p => { g.fillStyle = p.c === 'k' ? '#0b0d1a' : '#3b4252'; g.fillRect(1 + a.total / 2 + s.dx + p.x, 1 + a.hmax / 2 + s.dy + p.y, 1, 1); }));
    FAR.set(h.id, c); return c;
  }
  const STARS = []; { let q = 77; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 30; i++) STARS.push([r() * (WX1 - WX0), WY0 + 1 + Math.floor(r() * (WY1 - WY0 - 2)), r() < 0.2]); }

  // someone hurrying along, 5 wide and 12 tall like everyone else, legs going, carrying something in front
  function walker(c, x, y, cm, f, t, k, carry) {
    const suit = PAL[ROLE_COL[cm.role]] || PAL.b, skin = cm.skin || PAL.f, hair = cm.hair || PAL.h, top = y - 12, st = Math.floor(t * 9 + k) % 2, bob = st;
    px(c, hair, x, top + bob, 5, 2); px(c, skin, x, top + 2 + bob, 5, 3); px(c, hair, f > 0 ? x : x + 4, top + 2 + bob, 1, 2); px(c, 'k', f > 0 ? x + 3 : x + 1, top + 3 + bob);
    px(c, suit, x, top + 5 + bob, 5, 4); px(c, '#00000033', x, top + 8 + bob, 5, 1); px(c, '#ffffff33', x, top + 5 + bob, 5, 1);
    px(c, 'm', x + (st ? 0 : 1), top + 9, 1, 2); px(c, 'm', x + (st ? 4 : 3), top + 9, 1, 2); px(c, 'k', x + (st ? -1 : 0), y - 1, 2, 1); px(c, 'k', x + (st ? 4 : 3), y - 1, 2, 1);
    const hx = f > 0 ? x + 5 : x - 2;
    if (carry === 'clip') { px(c, 'n', hx, top + 4 + bob, 3, 5); px(c, 'W', hx, top + 5 + bob, 3, 3); px(c, 'k', hx + 1, top + 4 + bob); px(c, skin, f > 0 ? hx - 1 : hx + 3, top + 7 + bob); }
    else if (carry === 'papers') { px(c, 'W', hx - (f > 0 ? 1 : 0), top + 5 + bob, 4, 3); px(c, '#c8ccd8', hx - (f > 0 ? 1 : 0), top + 6 + bob, 4, 1); px(c, skin, hx + (f > 0 ? 2 : 0), top + 8 + bob); }
    else if (carry === 'crate') { px(c, 'k', hx - (f > 0 ? 1 : 1), top + 4 + bob, 5, 5); px(c, 'n', hx - (f > 0 ? 0 : 0), top + 5 + bob, 3, 3); px(c, 'N', hx, top + 6 + bob, 3, 1); }
    else if (carry === 'mug') { px(c, 'W', hx, top + 6 + bob, 2, 2); px(c, 'n', hx, top + 6 + bob, 2, 1); if (blink(t, 0.5, k)) px(c, '#8a93a8', hx, top + 4 + bob); }
  }

  // a trench's live parts: its console screens, the people down in it, the technician's sparks, then the near step over them
  function trench(c, [x, y, w, h, seats, rk], t, who, n) {
    for (let cx = x + 2; cx < x + w - 7; cx += 9) if (Math.abs(cx + 3 - rk - 3) > 6) {
      const q = hash(cx * 7 + Math.floor(t * 2.5)), col = ['#4fd6e8', '#5fd35f', '#ffd34d', '#4fd6e8'][q % 4];
      px(c, col, cx + 1, y + 2 + (q >> 3) % 3, 2 + (q >> 5) % 5, 1); px(c, col, cx + 1, y + 4 + (q >> 7) % 2, 1 + (q >> 9) % 6, 1);
      px(c, blink(t, 0.5 + (cx % 5) * 0.1, cx) ? 'L' : 'r', cx + 6, y + 7);
    }
    seats.forEach((sx, i) => { const cm = who[n + i]; Interior.hangout(c, sx, y + h - 2, cm, 0, 'sit', t, cm.id); });
    // the technician, facing the open rack and reaching in; now and then the board sparks
    const tc = who[n + seats.length], f = rk > x + w / 2 ? 1 : -1, tx = f > 0 ? rk - 6 : rk + 9;
    Interior.hangout(c, tx, y + h - 1, tc, f, 'arcade', t, tc.id);
    const burst = (t * 0.9 + rk * 0.13) % 2.2; if (burst < 0.5) {
      const sx = rk + 4, sy = y + 6; c.globalAlpha = 0.3; px(c, '#ffd34d', sx - 3, sy - 3, 7, 7); c.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { const a = hash(i * 31 + Math.floor(t * 20)) % 628 / 100, r = 1 + burst * 8; px(c, i % 2 ? 'W' : 'y', Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.abs(Math.sin(a)) * r * 0.8)); }
    }
    px(c, 'r', rk + 7, y + h - 6, 1, 3); px(c, 'y', rk + 1, y + h - 5, 1, 2); // loose wires hanging out
    // the near step hides everyone from the waist down
    px(c, '#0b0d1a', x - 1, y + h - 4, w + 2, 1); px(c, '#3b4252', x - 1, y + h - 3, w + 2, 2); px(c, '#6b7387', x - 1, y + h - 3, w + 2, 1);
    for (let xx = x; xx < x + w; xx += 6) px(c, '#f0c020', xx, y + h - 1, 3, 1);
  }

  // once an operation starts: RED seconds of red alert in the room, a fade to black, then the derelict out in space (where
  // you tap it) for the rest of the day; a cleared one stays out there until tomorrow
  const RED = 1.6, DARK = 0.6, BACK = 0.7;
  const onToday = S => !!S.op && (E.opLive(S.op) || (E.opDone(S.op) && S.opDay === E.dayKey(Date.now())));
  const phase = S => (onToday(S) ? (Date.now() - S.op.start) / 1000 : -1);
  const inSpace = S => { const p = phase(S); return p < 0 ? false : p >= RED + DARK; };
  const hit = (S, x, y) => (inSpace(S) && phase(S) >= RED + DARK + BACK * 0.5 ? { x, y } : null);

  function draw(c, S, t, pad = 0, cw = W) {
    const ph = phase(S);
    if (ph >= RED + DARK) { // out in space: the derelict, fading in from black
      opPaint(c, pad, cw);
      const k = 1 - Math.min(1, (ph - RED - DARK) / BACK); if (k > 0) { c.globalAlpha = k; px(c, '#000', -pad, 0, cw, H); c.globalAlpha = 1; }
      return;
    }
    const alert = ph >= 0; // red alert while it starts
    drawRoom(c, S, t, pad, cw, alert);
    if (alert) {
      c.globalAlpha = 0.1 + 0.08 * Math.sin(t * 12); px(c, '#ff2a1a', -pad, 0, cw, H); c.globalAlpha = 1;
      for (const x of [20, 140]) px(c, blink(t, 0.25) ? '#ff3b2a' : '#5a1010', x - 2, CEIL - 4, 5, 3);
      const k = Math.max(0, (ph - RED) / DARK); if (k > 0) { c.globalAlpha = Math.min(1, k); px(c, '#000', -pad, 0, cw, H); c.globalAlpha = 1; }
    }
  }
  function drawRoom(c, S, t, pad, cw, alert) {
    c.drawImage(room(pad, cw), -pad, 0);
    const now = Date.now(), op = S.op, live = E.opLive(op, now), done = op && E.opDone(op) && S.opDay === E.dayKey(now);
    const h = live || done ? E.hulkOf(op) : E.todaysHulk(now), prog = live ? E.opProgress(op) : done ? 4 : 0;
    const cut = Math.floor((prog / 4) * h.secs.length);

    // the sign and the briefing line in the ceiling
    Interior.neon(c, 'OPERATIONS', 80 - Math.round(textWidth('OPERATIONS') / 2), 3, '#ffd34d', Math.floor(t * 2.7) % 29 !== 3);
    const line = h.n.toUpperCase() + ' - ' + (live ? `STAGE ${Math.min(4, op.stage + 1)} OF 4  ${Math.floor((prog % 1) * 100)}%` : done ? 'CLEARED' : E.opReady(S, now) ? 'READY' : 'NEXT');
    drawText(c, line, Math.round(W / 2 - textWidth(line) / 2), 12, live ? '#4fd6e8' : '#8a93a8', null);

    // through the window: drifting stars and the target, dark, with its marker light
    c.save(); c.beginPath(); c.rect(WX0, WY0, WX1 - WX0, WY1 - WY0); c.clip();
    px(c, '#070816', WX0, WY0, WX1 - WX0, WY1 - WY0);
    for (const [x0, y, big] of STARS) { const x = WX0 + ((x0 - t * 1.2) % (WX1 - WX0) + (WX1 - WX0)) % (WX1 - WX0); px(c, big ? 'W' : '#8a93a8', Math.floor(x), y); }
    const f = far(h), fs = Math.min(0.55, 62 / f.width), fx = 80 - f.width * fs / 2 + Math.sin(t * 0.15) * 3, fy = 43 - f.height * fs / 2 + Math.sin(t * 0.21) * 1.5;
    c.drawImage(f, Math.round(fx), Math.round(fy), Math.round(f.width * fs), Math.round(f.height * fs));
    if (blink(t, 1.1)) px(c, 'r', Math.round(fx + f.width * fs * 0.8), Math.round(fy + 1));
    c.globalAlpha = 0.05; for (let i = 0; i < 22; i++) px(c, 'W', WX0 + 6 + i, WY1 - 3 - i, 3, 1); c.globalAlpha = 1;
    c.restore(); px(c, '#0b0d1a', 79, WY0, 2, WY1 - WY0);

    // the left screen: the four stages; the right: a radar sweep with the target's blip
    for (let i = 0; i < 4; i++) {
      const y = 31 + i * 7, f1 = Math.max(0, Math.min(1, prog - i));
      drawText(c, String(i + 1), 11, y, f1 >= 1 ? '#5fd35f' : f1 > 0 ? '#ffd34d' : '#3b4252', null);
      px(c, '#1b2133', 16, y + 1, 12, 3); if (f1 > 0) px(c, f1 >= 1 ? 'L' : (blink(t, 0.6) ? 'y' : 'o'), 16, y + 1, Math.max(1, Math.round(12 * f1)), 3);
    }
    { const cx = 141, cy = 43, r = 8, a = t * 2;
      for (let k = 0; k < 24; k++) { const q = k / 24 * Math.PI * 2; px(c, '#1f5f3a', Math.round(cx + Math.cos(q) * r), Math.round(cy + Math.sin(q) * r)); }
      px(c, '#1f5f3a', cx - r, cy, r * 2 + 1, 1); px(c, '#1f5f3a', cx, cy - r, 1, r * 2 + 1);
      for (let i = 0; i <= r; i++) px(c, 'L', Math.round(cx + Math.cos(a) * i), Math.round(cy + Math.sin(a) * i));
      const ba = 0.9, near = ((a - ba) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); c.globalAlpha = Math.max(0.25, 1 - near / 3);
      px(c, 'y', Math.round(cx + Math.cos(ba) * 5), Math.round(cy + Math.sin(ba) * 5), 2, 2); c.globalAlpha = 1; }

    // the monitor bank: a graph, scrolling text, a schematic, a route map, a camera on the target
    const M = i => 32 + i * 20;
    for (let x = 0; x < 14; x++) px(c, 'L', M(0) + x, 76 - Math.round(3 + 3 * Math.sin(x * 0.7 + t * 2)));
    for (let r = 0; r < 4; r++) { const w = 4 + (hash(r + Math.floor(t * 2)) % 9); px(c, '#4fd6e8', M(1), 70 + r * 2, w, 1); }
    px(c, '#ffd34d', M(2) + 2, 71, 10, 1); px(c, '#ffd34d', M(2) + 2, 71, 1, 6); px(c, '#ffd34d', M(2) + 11, 71, 1, 6); px(c, '#ffd34d', M(2) + 2, 77, 10, 1); px(c, blink(t, 0.7) ? 'r' : '#ffd34d', M(2) + 6, 74, 2, 1);
    for (let i = 0; i < 5; i++) px(c, '#3b4252', M(3) + 1 + i * 3, 74 + (i % 2), 2, 1); { const q = Math.floor(t * 3) % 5; px(c, 'y', M(3) + 1 + q * 3, 74 + (q % 2), 2, 1); }
    c.drawImage(f, M(4), 71, 13, Math.max(3, Math.round(13 * f.height / f.width))); if (blink(t, 0.5)) px(c, 'r', M(4) + 12, 70);
    // desk lights and a few things left on the desk
    for (let i = 0; i < 10; i++) px(c, ['L', 'y', 'c', 'r', 'L'][(i + Math.floor(t * 2)) % 5], 33 + i * 10, 88, 1, 1);
    px(c, 'W', 62, 83, 4, 1); px(c, 'W', 93, 83, 3, 1); px(c, 'n', 120, 82, 2, 2);
    // the side consoles' screens and lights
    for (const x0 of [5, 143]) { const q = Math.floor(t * 4 + x0) % 10; px(c, 'L', x0 + q, 106, 2, 1); px(c, '#4fd6e8', x0, 108, 2 + (hash(x0 + Math.floor(t * 3)) % 9), 1);
      for (let i = 0; i < 4; i++) px(c, ['r', 'y', 'L', 'c'][(i + Math.floor(t * 2 + x0)) % 4], x0 + i * 3, 113, 2, 1); }
    // the printer churning out paper; steam off the coffee machine
    { const q = (t % 5) / 5; if (q < 0.6) px(c, 'W', 26, 110 + Math.round(q * 6), 7, Math.max(1, Math.round(q * 7))); px(c, blink(t, 0.4) ? 'L' : 'l', 34, 105); }
    for (let i = 0; i < 3; i++) { const q = ((t * 0.8 + i / 3) % 1); c.globalAlpha = 0.5 * (1 - q); px(c, 'W', 131 + Math.round(Math.sin(q * 6 + i) * 1.5), 103 - Math.round(q * 8), 1, 1); } c.globalAlpha = 1;
    px(c, 'W', 130, 109, 3, 2); px(c, blink(t, 1) ? 'r' : 'o', 135, 102);

    // the people: this station's crew first, then stand-ins, a new mix now and then
    const here = S.crew.filter(cm => cm.at === S.at), seg = Math.floor(t / 40);
    const mixed = here.map(cm => [hash(cm.id * 17 + seg * 5 + S.at), cm]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    const who = [...mixed, ...STAND];
    let n = 0;
    // seated at the monitor bank, then the chairs' backs
    SEATS.forEach(([x, y]) => { const cm = who[n++]; Interior.hangout(c, x, y, cm, 0, 'sit', t, cm.id); px(c, '#0b0d1a', x - 1, y - 1, 7, 2); px(c, '#3b4252', x, y - 1, 5, 1); px(c, '#0b0d1a', x + 2, y + 1, 1, 2); });
    const spots = SPOTS.map(sp => [sp, who[n++]]), lanes = LANES.map(ln => [ln, who[n++]]);
    const walkAt = ([, sp, off]) => { const span = cw + 24, q = ((t * Math.abs(sp) + off) % span + span) % span; return sp > 0 ? -pad - 12 + q : W + pad + 12 - q; };
    // someone crossing behind the table, then the two standing at its far side, then the table
    lanes.filter(([ln]) => ln[0] < TY).forEach(([ln, cm]) => walker(c, Math.round(walkAt(ln)), ln[0], cm, Math.sign(ln[1]), t, cm.id, ln[3]));
    trench(c, TRENCH[0], t, who, n); n += TRENCH[0][4].length + 1; trench(c, TRENCH[1], t, who, n); n += TRENCH[1][4].length + 1;
    spots.filter(([sp]) => sp[4] === 1).forEach(([sp, cm]) => Interior.hangout(c, sp[0], sp[1], cm, sp[2], sp[3], t, cm.id));
    table(c);

    // the light up from the projector and the hologram turning (squashing side to side) above the table
    const fl = 0.85 + 0.15 * Math.sin(t * 13) * (Math.sin(t * 0.7) > 0.9 ? 1 : 0.2);
    c.globalAlpha = 0.07 * fl; c.fillStyle = alert ? '#ff5a4a' : '#4fd6e8';
    c.beginPath(); c.moveTo(TX - 8, TY); c.lineTo(TX + 8, TY); c.lineTo(TX + 44, TY - 36); c.lineTo(TX - 44, TY - 36); c.closePath(); c.fill(); c.globalAlpha = 1;
    px(c, alert ? '#ff5a4a' : blink(t, 0.4) ? '#9ff4ff' : '#4fd6e8', TX - 6, TY, 12, 1);
    const hp = holo(h, cut, alert), turn = Math.cos(t * 0.6), sc = Math.min(1.5, 92 / hp.width, 26 / hp.height), hw = Math.max(2, Math.round(hp.width * sc * Math.abs(turn))), hh = Math.round(hp.height * sc);
    const hy = TY - 22 - Math.round(hh / 2) + Math.round(Math.sin(t * 1.3)), hxl = TX - Math.round(hw / 2);
    c.globalAlpha = 0.8 * fl;
    if (turn < 0) { c.save(); c.translate(hxl + hw, hy); c.scale(-1, 1); c.drawImage(hp, 0, 0, hw, hh); c.restore(); } else c.drawImage(hp, hxl, hy, hw, hh);
    c.globalAlpha = 0.35; const sy = hy + Math.floor((t * 14) % (hh + 4)) - 2; px(c, alert ? '#ffc0b0' : '#9ff4ff', hxl - 2, sy, hw + 4, 1); c.globalAlpha = 1;

    // everyone in front, back to front: the console operators, the two at the table's near corners, people hurrying past
    const front = [...spots.filter(([sp]) => sp[4] === 2).map(([sp, cm]) => [sp[1], () => Interior.hangout(c, sp[0], sp[1], cm, sp[2], sp[3], t, cm.id)]),
      ...lanes.filter(([ln]) => ln[0] >= TY).map(([ln, cm]) => [ln[0], () => walker(c, Math.round(walkAt(ln)), ln[0], cm, Math.sign(ln[1]), t, cm.id, ln[3])])];
    front.sort((p, q) => p[0] - q[0]).forEach(([, fn]) => fn());
    trench(c, TRENCH[2], t, who, n);
    // a little cargo drone humming across over everyone's heads
    { const span = cw + 30, q = ((t * 11) % span), dx = -pad - 15 + q, dy = 104 + Math.round(Math.sin(t * 2.3) * 2); px(c, 'k', dx - 1, dy - 1, 9, 5); px(c, 'G', dx, dy, 7, 3); px(c, blink(t, 0.3) ? 'r' : 'o', dx + 6, dy + 1); px(c, 'k', dx - 2, dy - 2, 3, 1); px(c, 'k', dx + 6, dy - 2, 3, 1); px(c, 'n', dx + 2, dy + 4, 3, 3); }
    // whoever is talking at the table takes a turn
    const talk = spots.filter(([sp]) => sp[3] === 'chat');
    if (talk.length) { const [sp] = talk[Math.floor(t / 3) % talk.length], bx = sp[0] - 2, by = sp[1] - 21; px(c, 'W', bx, by, 9, 6); px(c, 'W', bx + (sp[2] > 0 ? 6 : 2), by + 6); for (let i = 0; i < 3; i++) if (Math.floor(t * 3) % 4 > i) px(c, 'k', bx + 2 + i * 2, by + 3); }
  }
  return { draw, inSpace, hit };
})();
