// Scrapyard Orbit - the operations room (Fleet, Operation): fills the big picture. The station's briefing room: a holo-table
// in the middle shows the day's derelict as a turning blue hologram (the parts already cut away flicker as an outline), the
// crew stand round it pointing things out, two more work the consoles at the walls, wall screens show the four stages and a
// radar sweep, and through the big window the target hangs out in space.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const OpsRoom = (() => {
  const W = 160, H = 200, WALL = 118, WX0 = 36, WX1 = 124, WY0 = 20, WY1 = 72, TX = 80, TY = 148;
  // stand-ins when nobody lives at this station yet
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  const STAND = [{ id: 901, role: 'pilot' }, { id: 902, role: 'cutter' }, { id: 903, role: 'scav' }, { id: 904, role: 'engineer' }, { id: 905, role: 'scientist' }, { id: 906, role: 'trader' }];
  // where people stand: [x, feet y, facing, what they do, behind the table?]
  const SPOTS = [[63, 151, 1, 'point', 1], [93, 151, -1, 'chat', 1], [44, 174, 1, 'chat', 0], [112, 174, -1, 'point', 0], [23, 120, -1, 'arcade', 0], [133, 120, 1, 'arcade', 0]];

  // ---- the room itself: drawn once per width ----
  let bg = null, bgKey = '';
  function room(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); };
    const L = -pad, R = W + pad;
    // ceiling with strip lights, back wall with panel seams and a pipe, the floor with its plates
    P('#0b0d1a', L, 0, cw, 16); for (let x = L + 6; x < R; x += 26) { P('#3b4252', x, 12, 16, 2); P('#fff4c0', x + 1, 13, 14, 1); }
    P('#1a2033', L, 16, cw, WALL - 16); P('#141a2b', L, 16, cw, 3); P('#232a40', L, WALL - 14, cw, 1);
    for (let x = L + 4; x < R; x += 20) P('#141a2b', x, 19, 1, WALL - 33);
    P('#2a3044', L, 86, cw, 2); P('#3b4252', L, 86, cw, 1); for (let x = L + 9; x < R; x += 30) { P('#141a2b', x, 85, 2, 4); }
    P('#0b0d1a', L, WALL, cw, 2); P('#232838', L, WALL + 2, cw, H - WALL - 2);
    for (let y = WALL + 8, k = 0; y < H; y += 8 + k, k++) P('#1b2030', L, y, cw, 1);
    for (let x = L + 10; x < R; x += 24) P('#1b2030', x, WALL + 2, 1, H - WALL - 2);
    // the big window's frame (the glass is drawn live)
    P('#0b0d1a', WX0 - 3, WY0 - 3, WX1 - WX0 + 6, WY1 - WY0 + 6); P('#4a5266', WX0 - 2, WY0 - 2, WX1 - WX0 + 4, 1); P('#2a3044', WX0 - 2, WY1 + 1, WX1 - WX0 + 4, 1);
    for (const x of [WX0 - 2, WX1 + 1]) P('#3b4252', x, WY0 - 1, 1, WY1 - WY0 + 2);
    P('#0b0d1a', 79, WY0, 2, WY1 - WY0); // the mullion down the middle
    // wall screens left and right of the window
    for (const x of [6, 132]) { P('#0b0d1a', x - 1, 27, 24, 40); P('#3b4252', x, 28, 22, 38); P('#070816', x + 1, 29, 20, 36); }
    // the consoles along the walls
    for (const [x0, w] of [[2, 18], [138, 20]]) { P('#0b0d1a', x0, 104, w, 16); P('#3b4252', x0 + 1, 104, w - 2, 3); P('#2a3044', x0 + 1, 107, w - 2, 12); P('#4a5266', x0 + 1, 104, w - 2, 1); }
    // the holo-table: a round-cornered top on a pedestal
    P('#0b0d1a', TX - 13, TY + 4, 26, 22); P('#2a3044', TX - 12, TY + 5, 24, 20); P('#3b4252', TX - 12, TY + 5, 3, 20);
    P('#0b0d1a', TX - 26, TY - 2, 52, 10); P('#4a5266', TX - 25, TY - 1, 50, 3); P('#6b7387', TX - 24, TY - 1, 48, 1); P('#2a3044', TX - 25, TY + 2, 50, 5);
    for (let x = TX - 21; x <= TX + 20; x += 6) P('#1b2133', x, TY + 4, 2, 1);
    P('#0b0d1a', TX - 16, TY + 26, 32, 3); P('#3b4252', TX - 15, TY + 26, 30, 1);
    return bg;
  }

  // ---- the hologram: the derelict's own pixels, tinted blue; cut-away sections only as a broken outline ----
  const HOLO = new Map();
  function holo(h, cut) {
    const key = h.id + ':' + cut; let c = HOLO.get(key); if (c) return c;
    const a = Scene.hulkArt(h); c = document.createElement('canvas'); c.width = a.total + 2; c.height = a.hmax + 2; const g = c.getContext('2d');
    a.secs.forEach((s, i) => s.pix.forEach(p => {
      const x = 1 + a.total / 2 + s.dx + p.x, y = 1 + a.hmax / 2 + s.dy + p.y, gone = i < cut;
      if (gone && (p.c !== 'k' || (x + y) % 2)) return;
      g.fillStyle = gone ? '#2b6f80' : p.c === 'k' ? '#9ff4ff' : (y % 3 ? '#4fd6e8' : '#2fa6c0'); g.fillRect(x, y, 1, 1);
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

  const STARS = []; { let q = 77; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 34; i++) STARS.push([r() * (WX1 - WX0), WY0 + 1 + Math.floor(r() * (WY1 - WY0 - 2)), r() < 0.2]); }

  function draw(c, S, t, pad = 0, cw = W) {
    c.drawImage(room(pad, cw), -pad, 0);
    const now = Date.now(), op = S.op, live = E.opLive(op, now), done = op && E.opDone(op) && S.opDay === E.dayKey(now);
    const h = live || done ? E.hulkOf(op) : E.todaysHulk(now), prog = live ? E.opProgress(op) : done ? 4 : 0;
    const cut = Math.floor((prog / 4) * h.secs.length);

    // through the window: drifting stars and the target, small and dark, with its marker light
    c.save(); c.beginPath(); c.rect(WX0, WY0, WX1 - WX0, WY1 - WY0); c.clip();
    px(c, '#070816', WX0, WY0, WX1 - WX0, WY1 - WY0);
    for (const [x0, y, big] of STARS) { const x = WX0 + ((x0 - t * 1.2) % (WX1 - WX0) + (WX1 - WX0)) % (WX1 - WX0); px(c, big ? 'W' : '#8a93a8', Math.floor(x), y); }
    const f = far(h), fs = Math.min(0.6, 70 / f.width), fx = 80 - f.width * fs / 2 + Math.sin(t * 0.15) * 3, fy = 44 - f.height * fs / 2 + Math.sin(t * 0.21) * 1.5;
    c.drawImage(f, Math.round(fx), Math.round(fy), Math.round(f.width * fs), Math.round(f.height * fs));
    if (blink(t, 1.1)) px(c, 'r', Math.round(fx + f.width * fs * 0.8), Math.round(fy + 1));
    c.globalAlpha = 0.05; for (let i = 0; i < 26; i++) px(c, 'W', WX0 + 8 + i, WY1 - 4 - i, 3, 1); c.globalAlpha = 1;
    c.restore();
    px(c, '#0b0d1a', 79, WY0, 2, WY1 - WY0);
    Interior.neon(c, 'OPERATIONS', 80 - Math.round(textWidth('OPERATIONS') / 2), 3, '#ffd34d', Math.floor(t * 2.7) % 29 !== 3);

    // the left screen: the four stages, done ones green, the current one filling in yellow
    for (let i = 0; i < 4; i++) {
      const y = 32 + i * 8, f1 = Math.max(0, Math.min(1, prog - i));
      drawText(c, String(i + 1), 9, y, f1 >= 1 ? '#5fd35f' : f1 > 0 ? '#ffd34d' : '#3b4252', null);
      px(c, '#1b2133', 14, y + 1, 12, 3); if (f1 > 0) px(c, f1 >= 1 ? 'L' : (blink(t, 0.6) ? 'y' : 'o'), 14, y + 1, Math.max(1, Math.round(12 * f1)), 3);
    }
    // the right screen: a radar sweep with the target's blip
    { const cx = 143, cy = 47, r = 8, a = t * 2;
      for (let k = 0; k < 24; k++) { const q = k / 24 * Math.PI * 2; px(c, '#1f5f3a', Math.round(cx + Math.cos(q) * r), Math.round(cy + Math.sin(q) * r)); }
      px(c, '#1f5f3a', cx - r, cy, r * 2 + 1, 1); px(c, '#1f5f3a', cx, cy - r, 1, r * 2 + 1);
      for (let i = 0; i <= r; i++) px(c, 'L', Math.round(cx + Math.cos(a) * i), Math.round(cy + Math.sin(a) * i));
      const ba = 0.9, near = ((a - ba) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); c.globalAlpha = Math.max(0.25, 1 - near / 3);
      px(c, 'y', Math.round(cx + Math.cos(ba) * 5), Math.round(cy + Math.sin(ba) * 5), 2, 2); c.globalAlpha = 1; }
    // console lights
    for (const [x0, n] of [[3, 4], [140, 4]]) for (let i = 0; i < n; i++) px(c, ['L', 'y', 'c', 'r'][(i + Math.floor(t * 2 + x0)) % 4], x0 + 2 + i * 4, 109, 2, 1);
    for (const x0 of [4, 141]) { px(c, '#070816', x0, 112, 13, 5); const q = Math.floor(t * 5 + x0) % 11; px(c, 'L', x0 + q, 114, 2, 1); }

    // the crew: those at this station (or stand-ins), a new mix now and then
    const here = S.crew.filter(cm => cm.at === S.at), pool = here.length ? here : STAND, seg = Math.floor(t / 40);
    const who = pool.map(cm => [hash(cm.id * 17 + seg * 5 + S.at), cm]).sort((p, q) => p[0] - q[0]).slice(0, SPOTS.length).map(x => x[1]);
    const at = who.map((cm, i) => [SPOTS[i], cm]);
    at.filter(([sp]) => sp[4]).forEach(([sp, cm]) => Interior.hangout(c, sp[0], sp[1], cm, sp[2], sp[3], t, cm.id));
    c.drawImage(room(pad, cw), TX - 26 + pad, TY - 2, 52, 31, TX - 26, TY - 2, 52, 31); // the table again, in front of the people behind it

    // the light up from the projector and the hologram turning (squashing side to side) above the table
    const fl = 0.85 + 0.15 * Math.sin(t * 13) * (Math.sin(t * 0.7) > 0.9 ? 1 : 0.2);
    c.globalAlpha = 0.07 * fl; c.fillStyle = '#4fd6e8';
    c.beginPath(); c.moveTo(TX - 8, TY - 1); c.lineTo(TX + 8, TY - 1); c.lineTo(TX + 50, TY - 46); c.lineTo(TX - 50, TY - 46); c.closePath(); c.fill(); c.globalAlpha = 1;
    px(c, blink(t, 0.4) ? '#9ff4ff' : '#4fd6e8', TX - 6, TY - 1, 12, 1);
    const hp = holo(h, cut), turn = Math.cos(t * 0.6), sc = Math.min(1.5, 104 / hp.width, 34 / hp.height), hw = Math.max(2, Math.round(hp.width * sc * Math.abs(turn))), hh = Math.round(hp.height * sc);
    const hy = TY - 32 - Math.round(hh / 2) + Math.round(Math.sin(t * 1.3)), hxl = TX - Math.round(hw / 2);
    c.globalAlpha = 0.8 * fl;
    if (turn < 0) { c.save(); c.translate(hxl + hw, hy); c.scale(-1, 1); c.drawImage(hp, 0, 0, hw, hh); c.restore(); } else c.drawImage(hp, hxl, hy, hw, hh);
    c.globalAlpha = 0.35; const sy = hy + Math.floor((t * 14) % (hh + 4)) - 2; px(c, '#9ff4ff', hxl - 2, sy, hw + 4, 1); c.globalAlpha = 1;

    at.filter(([sp]) => !sp[4]).sort((p, q) => p[0][1] - q[0][1]).forEach(([sp, cm]) => Interior.hangout(c, sp[0], sp[1], cm, sp[2], sp[3], t, cm.id));
    // the two at the table take turns explaining
    const talk = at.filter(([sp]) => sp[3] === 'chat');
    if (talk.length) { const [sp] = talk[Math.floor(t / 3) % talk.length], bx = sp[0] - 2, by = sp[1] - 21; px(c, 'W', bx, by, 9, 6); px(c, 'W', bx + (sp[2] > 0 ? 6 : 2), by + 6); for (let i = 0; i < 3; i++) if (Math.floor(t * 3) % 4 > i) px(c, 'k', bx + 2 + i * 2, by + 3); }

    // the briefing line along the bottom
    const name = h.n.toUpperCase(), sub = live ? `STAGE ${Math.min(4, op.stage + 1)} OF 4  ${Math.floor((prog % 1) * 100)}%` : done ? 'CLEARED. NEW TARGET TOMORROW' : E.opReady(S, now) ? 'READY TO LAUNCH' : 'NEXT TARGET';
    px(c, '#0b0d1a', -pad, H - 17, cw, 17);
    drawText(c, name, Math.round(W / 2 - textWidth(name) / 2), H - 15, '#4fd6e8', null);
    drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), H - 8, live ? '#ffd34d' : '#8a93a8', null);
  }
  return { draw };
})();
