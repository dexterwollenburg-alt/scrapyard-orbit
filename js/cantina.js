// Scrapyard Orbit - the cantina (Trade, Factions): fills the big picture. The Rusty Anchor, a smoky bar where each
// faction keeps its own table under its own hanging lamp: the Free Traders sit up straight round a tidy table counting
// coins over a ledger; the Red Corsairs arm-wrestle on barrels while a mate cheers them on; the Salvage Guild hunch on
// crates round a cable drum, one welding, one reading plans, one asleep. Every so often a trader and a corsair get up and
// have it out in the middle of the floor while a Guild cutter tells them to take it outside. Tap a table: its lamp takes
// the faction's colour, its name shows, and the panel below tells its story.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const Cantina = (() => {
  const W = 160, H = 200, FLOOR = 62; // the back wall ends at FLOOR; everything below is floor
  const blinkOn = (t, rate, ph = 0) => Math.floor(t / rate + ph) % 2 === 0;
  // each faction's table: its centre, the table top, the feet line of whoever sits there, the lamp, and the tap area
  const AREA = {
    traders:  { tx: 28,  top: 129, feet: 136, lamp: 92,  hit: [2, 96, 52, 50],    col: '#ffd34d', tag: 'FREE TRADERS' },
    corsairs: { tx: 132, top: 129, feet: 136, lamp: 92,  hit: [106, 96, 52, 50],  col: '#e2453c', tag: 'RED CORSAIRS' },
    guild:    { tx: 80,  top: 160, feet: 167, lamp: 126, hit: [54, 138, 52, 42],  col: '#4fd6e8', tag: 'SALVAGE GUILD' },
  };
  const SKIN = ['#f2c29b', '#c98e5f', '#8d5a3b', '#f7d7b5', '#a86b45', '#6a4028'];
  const HAIR = ['#3a2a20', '#c8a050', '#1b1b1b', '#8a4a2a', '#d8d0c0', '#c04a2a'];
  // [coat, trim, hat, skin, hair]
  const LOOK = {
    traders:  [['#c8a050', '#ffd34d', 'cap', 0, 0], ['#8a6a3a', '#ffffff', 'brim', 4, 2], ['#e0c080', '#8a6a10', 'none', 3, 1]],
    corsairs: [['#8a1a1a', '#e2453c', 'band', 1, 2], ['#2a2030', '#e2453c', 'patch', 5, 3], ['#5a1a1a', '#ffd34d', 'band', 2, 5]],
    guild:    [['#2a5a66', '#4fd6e8', 'mask', 4, 3], ['#3a4a52', '#ffd34d', 'helmet', 1, 0], ['#4a3a2a', '#4fd6e8', 'goggles', 3, 4]],
  };
  const lk = (fac, i) => { const [coat, trim, hat, s, h] = LOOK[fac][i]; return { coat, trim, hat, skin: SKIN[s], hair: HAIR[h] }; };

  // ---- the room, drawn once per width ----
  let bg = null, bgKey = '';
  function room(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); }, L = -pad;
    // the back wall: dark wood panels, a brass rail along the bottom
    P('#120c14', L, 0, cw, FLOOR);
    for (let x = L + 3; x < W + pad; x += 12) { P('#1c1218', x, 0, 10, FLOOR - 6); P('#24161e', x, 0, 10, 1); }
    P('#2a1a1e', L, FLOOR - 6, cw, 6); P('#a8783a', L, FLOOR - 6, cw, 1); P('#0a070c', L, FLOOR - 1, cw, 1);
    // the floor: worn planks running back to the wall
    P('#2a1a14', L, FLOOR, cw, H - FLOOR);
    for (let y = FLOOR + 3, k = 0; y < H; y += 4 + k, k++) P('#22140f', L, y, cw, 1);
    for (let x = L + 8; x < W + pad; x += 19) P('#22140f', x, FLOOR, 1, H - FLOOR);
    // the shelves of bottles behind the bar, on the wall
    P('#0a070c', 48, 13, 64, 44); P('#1a1014', 49, 14, 62, 42);
    for (let s = 0; s < 3; s++) { P('#4a2c1c', 49, 26 + s * 13, 62, 2);
      for (let i = 0; i < 14; i++) { const col = ['#5fd35f', '#e2453c', '#ffd34d', '#4fd6e8', '#c86ad8', '#e8e8f0'][(i * 7 + s * 3) % 6], hgt = 5 + (i + s) % 3;
        P('k', 51 + i * 4, 26 + s * 13 - hgt - 1, 3, hgt + 1); P(col, 52 + i * 4, 26 + s * 13 - hgt, 1, hgt); P(col, 52 + i * 4, 26 + s * 13 - hgt - 2, 1, 1); } }
    // the faction banners on the wall
    banner(P, 2, '#ffd34d', '#8a6a10', 'coin'); banner(P, 136, '#e2453c', '#6a1a16', 'skull');
    // a dartboard and a WANTED poster at the ends
    P('k', 34, 16, 10, 13); P('#e8dcc0', 35, 17, 8, 11); P('#8a6a3a', 37, 18, 4, 4); P('k', 36, 23, 6, 1); P('k', 36, 25, 5, 1); P('k', 36, 27, 4, 1); // a WANTED poster
    P('k', 116, 18, 11, 11); P('#3a5a3a', 117, 19, 9, 9); P('#e2453c', 119, 21, 5, 5); P('#ffd34d', 121, 23, 1, 1); P('#c8d8e8', 123, 20, 1, 3); // a dartboard with a dart in it
    // the bar counter, standing out on the floor in front of the shelves
    P('#0a070c', 40, 73, 80, 17); P('#8a5a30', 41, 74, 78, 1); P('#5a3420', 41, 75, 78, 2); P('#3a2214', 41, 77, 78, 12);
    for (let x = 45; x < 118; x += 9) P('#2a160e', x, 78, 1, 10);
    P('#a8783a', 41, 87, 78, 1); P('#0a070c', 40, 90, 80, 1);
    // the Guild's corner: a work lamp on a pole, a toolbox
    P('#3a3a42', 107, 142, 1, 25); P('k', 104, 140, 7, 3); P('#4fd6e8', 105, 141, 5, 1); P('k', 110, 162, 9, 5); P('#e2453c', 111, 163, 7, 3); P('#ffd34d', 113, 162, 3, 1);
    // rugs under the faction tables: the Traders' good one, the Corsairs' burnt one, the Guild's oily deck plate
    P('k', 4, 133, 50, 8); P('#5a1a24', 5, 134, 48, 6); P('#c8a050', 6, 135, 46, 1); P('#c8a050', 6, 138, 46, 1); for (let x = 9; x < 50; x += 6) P('#8a2a34', x, 136, 3, 2);
    P('k', 108, 133, 50, 8); P('#3a1a14', 109, 134, 48, 6); P('#6a2a1a', 110, 135, 46, 4); P('#1a0a08', 118, 135, 5, 3); P('#1a0a08', 140, 136, 4, 2); P('#e2453c', 111, 135, 2, 1); P('#e2453c', 153, 138, 2, 1);
    P('k', 56, 164, 48, 6); P('#4a5058', 57, 165, 46, 4); for (let x = 60; x < 102; x += 8) P('#6a7078', x, 165, 1, 4); P('#141418', 66, 166, 8, 2); P('#141418', 86, 167, 5, 1);
    // things on the floor: peanut shells, a puddle, a dropped card, broken glass, a spittoon by the bar
    for (let i = 0; i < 26; i++) { const x = (i * 53 + 11) % 156 + 2, y = 98 + (i * 37) % 98; if (!(y > 130 && y < 142) && !(y > 160 && y < 171)) P(i % 3 ? '#c8a070' : '#8a6a3a', x, y, 1, 1); }
    P('#1a2a3a', 68, 150, 12, 2); P('#2a4a5a', 70, 150, 6, 1); P('#1a2a3a', 70, 152, 7, 1);
    P('#e8e8f0', 102, 145, 3, 4); P('#e2453c', 103, 146, 1, 1); P('#e8e8f0', 150, 190, 3, 4); P('k', 151, 191, 1, 1);
    P('#2a6a2a', 64, 192, 2, 1); P('#5fd35f', 67, 190, 1, 1); P('#2a6a2a', 69, 193, 2, 1); P('#5fd35f', 66, 194, 1, 1);
    P('k', 33, 92, 7, 6); P('#a8783a', 34, 93, 5, 4); P('#ffd34d', 34, 93, 5, 1); P('k', 35, 93, 3, 1);
    // filling out the bar: a jukebox, a stack of kegs, potted plants against the wall
    P('k', 22, 66, 14, 25); P('#6a2a4a', 23, 67, 12, 23); P('#3a1424', 25, 70, 8, 7); P('#c8a050', 23, 67, 12, 2); P('#2a1018', 25, 80, 8, 8); for (let x = 26; x < 32; x += 2) P('#8a6a3a', x, 81, 1, 6);
    for (const [kx, ky] of [[122, 82], [131, 82], [126, 74]]) { P('k', kx, ky, 9, 9); P('#6a3a1a', kx + 1, ky + 1, 7, 7); P('#a8783a', kx + 1, ky + 2, 7, 1); P('#a8783a', kx + 1, ky + 6, 7, 1); P('#c8c8d0', kx + 4, ky + 4, 1, 1); }
    for (const px0 of [4, 146]) { P('k', px0, 80, 9, 9); P('#8a4a2a', px0 + 1, 81, 7, 8); P('#a85a3a', px0 + 1, 81, 7, 1);
      for (const [dx, dy, w, h] of [[3, 62, 2, 18], [0, 68, 3, 6], [6, 66, 3, 7], [1, 73, 2, 4], [6, 72, 3, 3]]) P('#2a6a3a', px0 + dx, dy, w, h);
      P('#3a8a4a', px0 + 3, 62, 2, 4); P('#3a8a4a', px0, 68, 1, 3); P('#3a8a4a', px0 + 8, 66, 1, 3); }
    return bg;
  }
  function banner(P, x, col, dark, mark) { // 22 wide, 34 tall, with a ragged bottom
    const y = 10;
    P('k', x - 1, y - 1, 24, 38); P(dark, x, y, 22, 34); P(col, x, y, 22, 2); P(col, x, y + 32, 22, 2);
    for (let i = 0; i < 3; i++) P(dark, x + 2 + i * 7, y + 34, 4, 3 - (i % 2));
    if (mark === 'coin') { P('k', x + 5, y + 9, 12, 14); P(col, x + 6, y + 10, 10, 12); P('#a8781a', x + 8, y + 12, 6, 8); P(col, x + 10, y + 13, 2, 6); P(col, x + 9, y + 14, 4, 1); P(col, x + 9, y + 18, 4, 1); }
    else { P('#e8e0d0', x + 6, y + 7, 10, 9); P('#e8e0d0', x + 8, y + 16, 6, 3); P('k', x + 8, y + 10, 2, 3); P('k', x + 12, y + 10, 2, 3); P('k', x + 10, y + 14, 2, 1);
      for (let i = 0; i < 8; i++) { P('#e8e0d0', x + 3 + i * 2, y + 21 + (i % 2), 2, 2); P('#e8e0d0', x + 3 + i * 2, y + 26 - (i % 2), 2, 2); } }
  }

  // ---- people ----
  // a hat or hair on a head whose top-left is (hx, hy); f is the facing (the face is on the right when f > 0)
  function headwear(c, hx, hy, f, L) {
    const fr = f > 0 ? hx + 3 : hx, bk = f > 0 ? hx : hx + 3;
    if (L.hat !== 'helmet' && L.hat !== 'band' && L.hat !== 'mask') { px(c, L.hair, hx, hy - 1, 4, 1); px(c, L.hair, bk, hy, 1, 2); }
    if (L.hat === 'cap') { px(c, L.trim, hx, hy - 2, 4, 2); px(c, L.trim, fr + (f > 0 ? 1 : -1), hy - 1, 1, 1); }
    if (L.hat === 'brim') { px(c, '#5a3a1a', hx - 1, hy - 1, 6, 1); px(c, '#5a3a1a', hx, hy - 3, 4, 2); }
    if (L.hat === 'band') { px(c, '#e2453c', hx, hy - 1, 4, 1); px(c, '#e2453c', bk + (f > 0 ? -1 : 1), hy, 1, 2); }
    if (L.hat === 'patch') px(c, 'k', fr, hy + 1, 1, 1);
    if (L.hat === 'goggles') { px(c, 'k', hx, hy + 1, 4, 1); px(c, '#4fd6e8', f > 0 ? hx + 2 : hx, hy + 1, 2, 1); }
    if (L.hat === 'helmet') { px(c, '#ffd34d', hx - 1, hy - 2, 6, 2); px(c, '#c8a020', hx, hy - 3, 4, 1); }
    if (L.hat === 'mask') { px(c, '#3a3a42', hx, hy - 1, 4, 5); px(c, '#1b2a1b', f > 0 ? hx + 2 : hx, hy + 1, 2, 1); }
  }
  // sitting side-on on a seat, facing f, feet on the floor at y. Body x..x+2, the arms reach out front.
  // act: rest, drink, count, write, sleep, weld, read
  function sitter(c, x, y, f, L, t, act, ph) {
    const X = dx => (f > 0 ? x + dx : x + 2 - dx), P = (col, dx, dy, w = 1, h = 1) => px(c, col, f > 0 ? x + dx : x + 2 - dx - (w - 1), y + dy, w, h);
    const hunch = act === 'sleep' || act === 'weld' || act === 'read' ? 1 : 0, bob = Math.round(Math.sin(t * 1.5 + ph) * 0.4);
    if (act !== 'sleep' || true) { P('k', 3, -1, 2, 1); P('#1b1b2a', 3, -4, 1, 3); P('#1b1b2a', 0, -5, 4, 1); } // shoe, shin, thigh
    P(L.coat, hunch, -10 + hunch, 3, 5 - hunch); P(L.trim, 2 + hunch, -10 + hunch, 1, 5 - hunch);
    let hx = (f > 0 ? x + hunch : x - 1 - hunch), hy = y - 14 + hunch + bob;
    if (act === 'sleep') { hx = f > 0 ? x + 3 : x - 4; hy = y - 11; }
    // arms
    if (act === 'drink' && Math.floor(t / 2.5 + ph) % 3 === 0) { P(L.coat, 3, -9, 1, 2); P('#c8a050', 3, -12, 2, 3); P('#ffffff', 3, -12, 2, 1); }
    else if (act === 'count') { const k = Math.floor(t * 2 + ph) % 4; P(L.coat, 3, -7, 2, 1); P(L.skin, 5, -7 - (k === 1 ? 1 : 0)); if (k === 1) px(c, '#ffd34d', X(6), y - 10 - Math.round(Math.abs(Math.sin(t * 6)) * 2), 1, 1); }
    else if (act === 'write') { P(L.coat, 3, -7, 2, 1); P(L.skin, 5, -7); P('#e8e8f0', 6, -8 + (Math.floor(t * 5) % 2), 1, 1); }
    else if (act === 'read') { P(L.coat, 3, -9, 2, 1); P('#2a5ad8', 4, -14, 4, 5); P('#9ff4ff', 5, -13, 2, 1); P('#9ff4ff', 5, -11, 1, 1); }
    else if (act === 'weld') { P(L.coat, 3, -7, 3, 1); P('#5a5a66', 6, -7, 1, 1); if (blinkOn(t, 0.15, ph)) { P('#ffffff', 7, -8); P('#ffd34d', 8, -9 + (Math.floor(t * 9) % 3)); P('#ff8a3c', 7 + (Math.floor(t * 7) % 3), -10); } }
    else if (act === 'sleep') P(L.coat, 3, -8, 3, 1);
    else if (act === 'grip') { /* the arms are drawn with the table, locked with the other one */ }
    else { P(L.coat, 3, -7, 2, 1); P(L.skin, 5, -7); }
    // the head
    px(c, L.skin, hx, hy, 4, 4); if (act !== 'sleep') px(c, 'k', f > 0 ? hx + 3 : hx, hy + 1, 1, 1);
    headwear(c, hx, hy, f, L);
    if (act === 'sleep') { const z = (t * 0.8 + ph) % 3; c.globalAlpha = 1 - z / 3; drawText(c, 'Z', Math.round(hx + 2 + z * 2), Math.round(hy - 7 - z * 3), '#c9d1e0', null); c.globalAlpha = 1; }
  }
  // a seat under a sitter: a chair (with a back), a barrel or a crate
  function seat(c, x, y, f, kind, col) {
    const bx = f > 0 ? x - 1 : x + 3;
    if (kind === 'chair') { px(c, 'k', bx, y - 13, 1, 13); px(c, col, bx, y - 12, 1, 7); px(c, col, x - 1, y - 4, 5, 1); px(c, 'k', x - 1, y - 3, 1, 3); px(c, 'k', x + 3, y - 3, 1, 3); }
    if (kind === 'barrel') { px(c, 'k', x - 2, y - 5, 7, 5); px(c, '#6a3a1a', x - 1, y - 4, 5, 4); px(c, '#a8783a', x - 1, y - 3, 5, 1); px(c, '#a8783a', x - 1, y - 1, 5, 1); }
    if (kind === 'crate') { px(c, 'k', x - 2, y - 5, 7, 5); px(c, '#8a6a3a', x - 1, y - 4, 5, 4); px(c, '#5a4020', x, y - 3, 3, 1); }
  }
  // standing, facing f, feet at y: idle, shouting (arms waving) or cheering with a mug
  function stander(c, x, y, f, L, t, mode, ph) {
    const P = (col, dx, dy, w = 1, h = 1) => px(c, col, f > 0 ? x + dx : x + 4 - dx - (w - 1), y + dy, w, h);
    const st = Math.floor(t * 6 + ph) % 2;
    const lw = mode === 'walk' ? Math.floor(t * 8) % 2 : 0;
    P('#1b1b2a', 1 - lw, -4, 1, 3); P('#1b1b2a', 3 + lw, -4, 1, 3); P('k', 1 - lw, -1); P('k', 3 + lw, -1);
    P(L.coat, 0, -9, 5, 5); P(L.trim, 2, -9, 1, 5);
    if (mode === 'shout') { P(L.coat, -1, -11 + st, 1, 3); P(L.coat, 5, -12 + (1 - st), 1, 3); P(L.skin, -1, -12 + st); P(L.skin, 5, -13 + (1 - st)); }
    else if (mode === 'cheer') { P(L.coat, 5, -12 + st, 1, 3); P('#c8a050', 5, -15 + st, 2, 3); P('#ffffff', 5, -15 + st, 2, 1); P(L.coat, -1, -8, 1, 3); }
    else { P(L.coat, -1, -8, 1, 3); P(L.coat, 5, -8, 1, 3); P(L.skin, -1, -5); P(L.skin, 5, -5); }
    const hx = x + 1, hy = y - 13; px(c, L.skin, hx, hy, 4, 4); px(c, 'k', f > 0 ? hx + 3 : hx, hy + 1, 1, 1);
    if (mode === 'shout' || mode === 'cheer') px(c, '#5a1a1a', f > 0 ? hx + 3 : hx, hy + 3, 1, 1);
    headwear(c, hx, hy, f, L);
  }
  // somebody on a bar stool, seen from behind
  function backSitter(c, x, y, L, t, ph) {
    px(c, 'k', x + 2, y, 1, 9); px(c, 'k', x, y + 8, 5, 1); px(c, '#a8783a', x - 1, y - 1, 7, 2);   // the stool
    const lean = Math.round(Math.sin(t * 0.7 + ph) * 0.6);
    px(c, L.coat, x, y - 7, 5, 6); px(c, L.hair, x + 1 + lean, y - 11, 4, 4); px(c, L.skin, x + 1 + lean, y - 8, 4, 1);
    if (Math.floor(t / 3 + ph) % 3 === 0) px(c, L.skin, x + 5, y - 6, 1, 2);
  }
  // a side-on table: a top, a pedestal and a foot
  function table(c, x, top, w, feet, col, edge) { const l = x - w / 2; px(c, 'k', l - 1, top - 1, w + 2, 4); px(c, col, l, top, w, 2); px(c, edge, l, top, w, 1); px(c, 'k', x - 1, top + 3, 2, feet - top - 3); px(c, 'k', x - 5, feet - 1, 10, 1); }
  // a hanging lamp and the light it throws down on its table
  function lamp(c, x, ly, to, col, a, t) {
    px(c, '#0a070c', x, 0, 1, ly); px(c, 'k', x - 4, ly, 9, 3); px(c, '#5a4020', x - 3, ly, 7, 2); px(c, col, x - 2, ly + 3, 5, 1);
    c.globalAlpha = a * (0.92 + 0.08 * Math.sin(t * 7 + x)); for (let y = ly + 4; y < to; y++) { const r = Math.round(3 + (y - ly) * 0.45); px(c, col, x - r, y, r * 2 + 1, 1); } c.globalAlpha = 1;
  }
  function bubble(c, s, x, y, pad, col) {
    const w = textWidth(s) + 2, bx = Math.max(-pad + 1, Math.min(W + pad - w - 1, Math.round(x - w / 2)));
    px(c, 'k', bx - 1, y - 1, w + 2, 9); px(c, '#ffffff', bx, y, w, 7); px(c, '#ffffff', Math.max(bx, Math.min(bx + w - 1, Math.round(x))), y + 7);
    drawText(c, s, bx + 1, y + 1, col, null);
  }
  // a point a fraction u of the way along a path of points
  function along(pts, u) {
    const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = seg.reduce((a, b) => a + b, 0);
    let d = Math.max(0, Math.min(1, u)) * tot;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 0; return { x: Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k), y: Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k) }; } d -= seg[i]; }
  }
  const ARGUE = [['PIRATE!', 'THIEF!'], ['PAY UP!', 'MAKE ME!'], ['YOU SANK MY HAULER!', 'IT WAS IN MY WAY!'], ['CHEAT!', 'LIAR!'], ['TOLL THIS!', 'OH YEAH?']];

  function draw(c, S, t, pad, cw, sel) {
    c.drawImage(room(pad, cw), -pad, 0);
    for (let x = -pad + 2, i = 0; x < W + pad; x += 6, i++) { if (x > 44 && x < 112) continue; px(c, '#0a070c', x, 1, 6, 1); px(c, ['#e2453c', '#ffd34d', '#5fd35f', '#4fd6e8'][(i + Math.floor(t * 2)) % 4], x + 2, 2, 2, 2); } // string lights
    Interior.neon(c, 'THE RUSTY ANCHOR', 80 - Math.round(textWidth('THE RUSTY ANCHOR') / 2), 3, '#ff8a3c', Math.floor(t * 1.7) % 31 !== 5);
    const cyc = t % 14, round = Math.floor(t / 14), lines = ARGUE[round % ARGUE.length];
    const OUT = 1.8, BACK = 5.2, END = 7, arguing = cyc < END, shouting = cyc >= OUT && cyc < BACK;
    const u = cyc < OUT ? cyc / OUT : cyc < BACK ? 1 : cyc < END ? 1 - (cyc - BACK) / (END - BACK) : 0;
    // out from behind their tables, round the end of the table (behind whoever sits there), then down to the middle
    const fa = along([[26, 130], [48, 130], [56, 142], [64, 142]], u), fc = along([[150, 138], [147, 144], [100, 144], [92, 142]], u);
    fa.f = shouting ? 1 : cyc < OUT ? 1 : -1; fc.f = shouting ? -1 : cyc < OUT ? -1 : 1;
    const tr = AREA.traders, co = AREA.corsairs, gu = AREA.guild;
    // the lamps over the bar, then the bartender robot behind the counter (its legs hidden by the counter top redrawn over it)
    px(c, '#ffd890', 50, 56, 60, 1); c.globalAlpha = 0.06; px(c, '#ffd890', 46, 57, 68, 17); c.globalAlpha = 1; // a strip light under the shelves
    const bx = 80 + Math.round(Math.sin(t * 0.5) * 26);
    px(c, 'k', bx - 4, 57, 9, 7); px(c, '#8a93a8', bx - 3, 58, 7, 5); px(c, blinkOn(t, 0.4) ? '#4fd6e8' : 'k', bx - 2, 59, 5, 1); px(c, 'k', bx - 4, 64, 9, 10); px(c, '#5a6070', bx - 3, 65, 7, 9);
    px(c, '#c8d8e8', bx + 4, 66 + (Math.floor(t * 4) % 2), 2, 3);
    px(c, '#0a070c', 40, 73, 80, 1); px(c, '#8a5a30', 41, 74, 78, 1); px(c, '#5a3420', 41, 75, 78, 2);
    for (const x of [60, 64, 68]) { px(c, 'k', x, 69, 2, 5); px(c, '#ffd34d', x, 68, 2, 1); }   // beer taps
    for (const x of [86, 92, 112]) { px(c, '#bfe8ff', x, 71, 2, 3); px(c, '#ffffff', x, 71, 2, 1); } // glasses
    // regulars on the stools, backs to the room
    px(c, 'k', 96, 92, 1, 9); px(c, 'k', 94, 100, 5, 1); px(c, '#a8783a', 93, 91, 7, 2); // an empty stool
    backSitter(c, 46, 92, { coat: '#4a4a56', hair: HAIR[2], skin: SKIN[1] }, t, 0);
    backSitter(c, 62, 92, { coat: '#3a5a3a', hair: HAIR[4], skin: SKIN[3] }, t, 1.7);
    backSitter(c, 78, 92, { coat: '#6a4a2a', hair: HAIR[0], skin: SKIN[0] }, t, 2.4);
    backSitter(c, 110, 92, { coat: '#5a4a6a', hair: HAIR[3], skin: SKIN[5] }, t, 3.1);
    px(c, '#bfe8ff', 44, 70, 4, 4); px(c, '#ffd34d', 45, 72, 2, 1); px(c, '#ffffff', 44, 70, 4, 1);                              // the tip jar
    px(c, '#bfe8ff', 98, 70, 9, 4); px(c, '#8a93a8', 100, 71, 5, 2); px(c, '#e2453c', 102, 70, 1, 1); px(c, '#5a3a1a', 107, 71, 2, 2); // a ship in a bottle
    px(c, '#5a3420', 74, 72, 6, 2); px(c, '#c8a070', 75, 71, 4, 1);                                                               // a bowl of peanuts
    for (let i = 0; i < 4; i++) px(c, ['#e2453c', '#ffd34d', '#4fd6e8', '#c86ad8'][(i + Math.floor(t * 3)) % 4], 25 + i * 2, 72 + (i % 2) * 2, 1, 1);
    px(c, ['#ff5fd2', '#4fd6e8', '#ffd34d'][Math.floor(t * 1.5) % 3], 23, 77, 12, 1);
    if (Math.floor(t * 1.2) % 2) { const nq = (t * 1.2) % 2; c.globalAlpha = 1 - nq / 2; px(c, '#ffd34d', 37 + Math.round(nq * 2), 64 - Math.round(nq * 4), 1, 3); px(c, '#ffd34d', 36 + Math.round(nq * 2), 66 - Math.round(nq * 4), 2, 1); c.globalAlpha = 1; }
    // a waiter bot crossing the room between the bar and the tables
    const wx = 80 + Math.round(Math.sin(t * 0.37) * 44), wy = 112;
    px(c, 'k', wx - 3, wy - 9, 7, 9); px(c, '#8a93a8', wx - 2, wy - 8, 5, 7); px(c, blinkOn(t, 0.5) ? '#ff8a3c' : '#5a2a10', wx - 1, wy - 7, 3, 1); px(c, 'k', wx - 2, wy, 5, 1);
    px(c, '#c8d8e8', wx - 5, wy - 11, 11, 1); px(c, '#c8a050', wx - 4, wy - 14, 2, 3); px(c, '#5fd35f', wx + 1, wy - 14, 2, 3);
    if (!sel && !arguing && blinkOn(t, 0.8)) { const s = 'TAP A TABLE'; drawText(c, s, 80 - Math.round(textWidth(s) / 2), 122, '#ff8a3c', '#0a070c'); }
    // the lamps over the faction tables: warm and dim, or in the faction's colour when picked
    for (const id of ['traders', 'corsairs']) { const a = AREA[id]; lamp(c, a.tx, a.lamp, a.feet + 2, sel === id ? a.col : '#ffd890', sel === id ? 0.2 : 0.08, t); }
    { const a = AREA.guild, col = sel === 'guild' ? a.col : '#bfefff', al = sel === 'guild' ? 0.2 : 0.07; px(c, col, 105, 143, 5, 1);
      c.globalAlpha = al * (0.92 + 0.08 * Math.sin(t * 11)); for (let y = 144; y < a.feet + 2; y++) { const k = (y - 144) / (a.feet + 2 - 144), cx = Math.round(107 + (a.tx - 107) * k), r = Math.round(3 + k * 16); px(c, col, cx - r, y, r * 2 + 1, 1); } c.globalAlpha = 1; }
    // ---- the Free Traders: upright in proper chairs, a ledger, stacks of coin, one counting, one writing ----
    const t0 = lk('traders', 0), t1 = lk('traders', 1), t2 = lk('traders', 2);
    if (!arguing) stander(c, tr.tx - 2, tr.top + 1, 1, t2, t, 'idle', 0); // the third stands behind, keeping an eye on the Corsairs
    else if (fa.y <= 131) stander(c, fa.x, fa.y, fa.f, t2, t, 'walk', 0);
    seat(c, 12, tr.feet, 1, 'chair', '#6a2a2a'); sitter(c, 12, tr.feet, 1, t0, t, 'count', 0);
    seat(c, 42, tr.feet, -1, 'chair', '#6a2a2a'); sitter(c, 42, tr.feet, -1, t1, t, 'write', 1);
    table(c, tr.tx, tr.top, 22, tr.feet, '#5a3420', '#8a5a30');
    px(c, '#e8e8f0', tr.tx - 2, tr.top - 2, 7, 2); px(c, '#8a93a8', tr.tx - 1, tr.top - 2, 5, 1); // the ledger
    for (let i = 0; i < 3; i++) px(c, '#ffd34d', tr.tx - 7, tr.top - 1 - i, 3, 1);
    for (let i = 0; i < 2; i++) px(c, '#ffd34d', tr.tx + 6, tr.top - 1 - i, 3, 1);
    // ---- the Red Corsairs: two arm-wrestling across the table on barrels, a third on his feet cheering ----
    const c0 = lk('corsairs', 0), c1 = lk('corsairs', 1), c2 = lk('corsairs', 2);
    seat(c, 118, co.feet, 1, 'barrel'); sitter(c, 118, co.feet, 1, c1, t, 'grip', 3);
    seat(c, 144, co.feet, -1, 'barrel'); sitter(c, 144, co.feet, -1, c2, t, 'grip', 4);
    table(c, co.tx, co.top, 22, co.feet, '#4a2a1a', '#6a4028');
    // the locked hands, swaying one way and the other
    const sw = Math.round(Math.sin(t * 1.3) * 3 + Math.sin(t * 4.1)), hx = co.tx + sw;
    if (!arguing) stander(c, 150, 138, -1, c0, t, 'cheer', 2); // the third stands at the end of the table, cheering them on
    const T = co.top;
    px(c, c1.coat, 121, T - 2, hx - 3 - 121, 1); px(c, c1.coat, hx - 3, T - 2, 1, 2); px(c, c1.skin, hx - 2, T - 3, 1, 1); px(c, c1.skin, hx - 1, T - 4, 1, 2); // upper arm, elbow on the table, forearm up
    px(c, c2.coat, hx + 5, T - 2, 143 - hx - 4, 1); px(c, c2.coat, hx + 4, T - 2, 1, 2); px(c, c2.skin, hx + 3, T - 3, 1, 1); px(c, c2.skin, hx + 2, T - 4, 1, 2);
    px(c, c1.skin, hx, T - 6, 2, 2); px(c, c2.skin, hx + 1, T - 6, 2, 2); px(c, 'k', hx + 1, T - 6, 1, 1);                       // the locked hands
    if (Math.floor(t * 5) % 3 === 0) { px(c, '#9ff4ff', 121, T - 15, 1, 1); px(c, '#9ff4ff', 141, T - 14, 1, 1); }                 // sweat
    px(c, '#c8d8e8', co.tx + 8, co.top - 6, 1, 5); px(c, '#5a3a1a', co.tx + 8, co.top - 8, 1, 2); // a knife stuck in the table
    px(c, '#2a6a2a', co.tx - 9, co.top - 5, 2, 4); px(c, '#2a6a2a', co.tx - 9, co.top - 7, 1, 2); // a bottle
    // ---- the fight in the middle of the floor ----
    if (arguing) {
      if (fa.y > 131) stander(c, fa.x, fa.y, fa.f, t2, t, shouting ? 'shout' : 'walk', 1);
      stander(c, fc.x, fc.y, fc.f, c0, t, shouting ? 'shout' : 'walk', 2);
      if (shouting) { const who = Math.floor((cyc - OUT) / 1.2) % 2; if (who === 0) bubble(c, lines[0], fa.x + 2, 118, pad, '#8a6a10'); else bubble(c, lines[1], fc.x + 2, 118, pad, '#e2453c'); }
    } else if (cyc > 10 && cyc < 12.5) bubble(c, ['HMPH.', 'SAY THAT AGAIN.', 'NEXT ROUND!', 'BEST OF THREE!'][round % 4], co.tx, co.top - 34, pad, '#e2453c');
    // ---- the Salvage Guild: on crates round a cable drum, one welding a part, one reading plans, one asleep ----
    const g0 = lk('guild', 0), g1 = lk('guild', 1), g2 = lk('guild', 2);
    seat(c, gu.tx - 3, gu.feet - 2, 1, 'crate'); sitter(c, gu.tx - 3, gu.feet - 2, 1, g1, t, 'sleep', 5); // dozing behind the drum
    seat(c, 62, gu.feet, 1, 'crate'); sitter(c, 62, gu.feet, 1, g0, t, 'weld', 6);
    seat(c, 96, gu.feet, -1, 'crate'); sitter(c, 96, gu.feet, -1, g2, t, 'read', 7);
    px(c, 'k', gu.tx - 10, gu.top - 1, 20, gu.feet - gu.top + 1); px(c, '#4a5a62', gu.tx - 9, gu.top, 18, gu.feet - gu.top - 1); px(c, '#6a7a82', gu.tx - 9, gu.top, 18, 1);
    for (let y = gu.top + 2; y < gu.feet - 1; y += 2) px(c, '#3a4a52', gu.tx - 9, y, 18, 1);
    px(c, '#8a93a8', gu.tx - 8, gu.top - 3, 5, 3); px(c, '#5a5a66', gu.tx - 7, gu.top - 4, 3, 1); // the engine part being welded
    px(c, '#ffd34d', gu.tx + 4, gu.top - 3, 2, 3); px(c, '#ffffff', gu.tx + 4, gu.top - 3, 2, 1);  // a mug
    if (shouting && cyc > 3.6) bubble(c, 'TAKE IT OUTSIDE', 92, 145, pad, '#1a5a66');
    // ---- high tables in the front corners: drifters with no colours, cheering whenever there is a fight ----
    for (const [htx, side] of [[20, 0], [140, 1]]) {
      px(c, 'k', htx - 6, 173, 13, 3); px(c, '#5a3420', htx - 5, 174, 11, 1); px(c, 'k', htx, 176, 1, 12); px(c, 'k', htx - 3, 187, 7, 1);
      for (const [dx, f, i] of [[-12, 1, 0], [7, -1, 1]]) {
        const k = side * 2 + i, L = { coat: ['#4a4a56', '#3a5a3a', '#5a4a6a', '#6a5a3a'][k], trim: ['#8a93a8', '#c8a050', '#c86ad8', '#8a93a8'][k], hat: ['none', 'brim', 'none', 'cap'][k], skin: SKIN[(k * 2 + 3) % 6], hair: HAIR[(k + 4) % 6] };
        stander(c, htx + dx, 188, f, L, t, shouting ? 'cheer' : 'idle', k + 20);
      }
      px(c, '#c8a050', htx - 3, 171, 2, 2); px(c, '#e2453c', htx + 2, 171, 2, 2);
    }
    // the picked table: its name and your rank with them, just under it
    if (sel && AREA[sel]) {
      const a = AREA[sel], rank = E.D.facCfg.names[E.rankOf(S, sel)].toUpperCase(), w = Math.max(textWidth(a.tag), textWidth(rank)) + 6;
      const x0 = Math.max(-pad + 1, Math.min(W + pad - w - 1, a.tx - Math.round(w / 2))), y0 = a.feet + 3;
      px(c, 'k', x0 - 1, y0 - 1, w + 2, 16); px(c, '#120c14', x0, y0, w, 14); px(c, a.col, x0, y0, w, 1); px(c, a.col, x0, y0 + 13, w, 1);
      drawText(c, a.tag, x0 + Math.round((w - textWidth(a.tag)) / 2), y0 + 2, a.col, null); drawText(c, rank, x0 + Math.round((w - textWidth(rank)) / 2), y0 + 8, '#c9d1e0', null);
    }
  }
  // what a tap lands on: a faction id, or null
  function hit(x, y) { for (const [id, a] of Object.entries(AREA)) { const [hx, hy, hw, hh] = a.hit; if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) return id; } return null; }
  return { draw, hit };
})();
