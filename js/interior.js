// Scrapyard Orbit - inside the station: a cut-away of the decks, the rooms you place, and your crew walking about.
// Same 160 x 200 canvas and pixel style as the outside view.
const Interior = (() => {
  const W = 160, H = 200, TOP = 26, DECK_H = 32, ROOM_W = 44, ROOM_H = 22, ROOM_X0 = 9, ROOM_GAP = 4;
  const PER = () => E.D.interior.perDeck, DECKS = () => E.D.interior.decks;
  const roomX = c => ROOM_X0 + c * (ROOM_W + ROOM_GAP), deckY = d => TOP + d * DECK_H;
  // ceiling light colour and back wall tint for each room type
  const LOOK = {
    bunk: ['b', '#232a44'], reactor: ['L', '#1d2a2a'], refinery: ['o', '#2e2420'], storage: ['c', '#22303a'], mess: ['y', '#30281e'],
    workbay: ['o', '#2a2a30'], hangar: ['y', '#1e2230'], science: ['L', '#1e2a30'], trade: ['c', '#1e2838'], gallery: ['p', '#2a2038'],
  };
  const stars = []; { let q = 91; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) stars.push([Math.floor(r() * W), Math.floor(r() * H), r() < 0.25 ? 2 : Math.floor(r() * 2)]); }
  let ctx;

  // ---- one room, drawn at (x, y) = top-left of its inside ----
  function furniture(c, id, x, y, L, t, S) {
    const P = (col, a, b, w = 1, h = 1) => px(c, col, x + a, y + b, w, h);
    const fl = ROOM_H; // floor line
    if (id === 'bunk') {
      const n = Math.min(3, 1 + Math.floor(L / 2));
      for (let i = 0; i < n; i++) {
        const bx = 2 + i * 12;
        P('k', bx, 5, 1, fl - 5); P('k', bx + 10, 5, 1, fl - 5);
        for (const by of [9, 16]) { P('k', bx, by, 11, 2); P('G', bx + 1, by, 9, 1); P('B', bx + 1, by - 2, 9, 2); P('b', bx + 1, by - 2, 6, 1); P('w', bx + 7, by - 2, 3, 2); }
      }
      P('k', 38, 6, 5, fl - 6); P('G', 39, 7, 3, fl - 8); P(blink(t, .5) ? 'c' : 'b', 40, 10);
    }
    if (id === 'reactor') {
      const g = ['L', 'l', 'W', 'l'][Math.floor(t * 4) % 4];
      P('k', 16, 2, 12, fl - 2); P('g', 17, 3, 10, fl - 4); P('c', 18, 4, 8, fl - 6);
      for (let j = 4; j < fl - 2; j++) P((j + Math.floor(t * 10)) % 4 ? 'L' : 'W', 20, j, 4, 1);
      P(g, 21, 6, 2, fl - 10);
      for (let r = 0; r < Math.min(5, L); r++) { P('k', 15, 5 + r * 3, 14, 1); P('G', 16, 5 + r * 3, 12, 1); }
      for (const sx of [3, 32]) { P('k', sx, fl - 9, 9, 9); P('G', sx + 1, fl - 8, 7, 7); hazard(c, x + sx + 1, y + fl - 3, 7, 1); P(blink(t, 1, sx) ? 'y' : 'o', sx + 3, fl - 6, 3, 2); }
      P('o', 12, 6, 4, 1); P('o', 28, 6, 4, 1);
    }
    if (id === 'refinery') {
      for (let i = 0; i < Math.min(3, 1 + Math.floor(L / 2)); i++) {
        const vx = 2 + i * 14;
        P('k', vx, 6, 12, fl - 6); P('n', vx + 1, 7, 10, fl - 8); P('N', vx + 1, 7, 10, 1);
        P('k', vx + 3, 10, 6, 5); P(['o', 'y'][Math.floor(t * 3 + i) % 2], vx + 4, 11, 4, 3);
        P('g', vx + 5, 2, 2, 4);
        const drip = Math.floor(t * 8 + i * 3) % 12; if (drip < fl - 8) P('o', vx + 10, 7 + drip);
      }
      P('g', 0, 2, ROOM_W, 1);
    }
    if (id === 'storage') {
      for (let sx = 0; sx < 2; sx++) { P('k', 2 + sx * 22, 3, 1, fl - 3); P('k', 20 + sx * 22, 3, 1, fl - 3); for (const sy of [9, 16]) P('G', 2 + sx * 22, sy, 19, 1); }
      const n = 2 + L * 2;
      for (let i = 0; i < n; i++) { const col = i % 6, row = Math.floor(i / 6); const cx = 3 + (col % 3) * 6 + (col >= 3 ? 22 : 0), cy = [10, 17, 3][row % 3]; P('k', cx, cy - 6, 5, 6); P('N', cx + 1, cy - 5, 3, 4); P('c', cx + 1, cy - 6, 3, 1); }
      if (blink(t, .7)) P('c', 30, 1, 1, 1);
    }
    if (id === 'mess') {
      P('k', 8, 14, 26, 2); P('N', 9, 14, 24, 1); P('k', 10, 16, 1, fl - 16); P('k', 31, 16, 1, fl - 16);
      for (let i = 0; i < 4; i++) P(['y', 'r', 'L', 'o'][i], 11 + i * 6, 13, 2, 1);
      P('k', 6, 18, 30, 1); P('g', 6, 19, 1, fl - 19); P('g', 35, 19, 1, fl - 19);
      P('k', 37, 6, 7, fl - 6); P('G', 38, 7, 5, 3); const st = Math.floor(t * 3) % 3; P('W', 39 + st % 2, 4 - st); P('w', 40, 3 - st % 2);
      for (let i = 0; i < L; i++) P('y', 3 + i * 3, 4);
    }
    if (id === 'workbay') {
      P('k', 4, 13, 22, 2); P('G', 5, 13, 20, 1); P('k', 6, 15, 1, fl - 15); P('k', 23, 15, 1, fl - 15);
      P('k', 10, 10, 5, 3); P('g', 11, 11, 3, 1);
      for (let i = 0; i < 6; i++) P(i % 2 ? 'G' : 'w', 4 + i * 4, 4, 1, 3);
      P('k', 32, 2, 2, 8); P('G', 30, 9, 8, 2); const a = Math.sin(t * 2) * 3; P('G', 34 + a, 11, 2, 3);
      if (blink(t, 6)) { P('y', 35 + a, 14); P('W', 34 + a, 15); P('o', 36 + a, 15); }
      if (L > 2) { P('k', 28, fl - 6, 6, 6); P('n', 29, fl - 5, 4, 4); }
    }
    if (id === 'hangar') {
      P('k', 36, 1, 8, fl - 1); for (let j = 2; j < fl; j += 3) P('g', 37, j, 7, 2); hazard(c, x + 36, y + fl - 2, 8, 1);
      drawSprite(c, 'tug', x + 10, y + fl - 8);
      P('y', 2, fl - 1, 30, 1); for (let i = 0; i < 30; i += 4) P('k', 2 + i, fl - 1, 2, 1);
      for (let i = 0; i < Math.min(3, L); i++) P(blink(t, 1, i) ? 'L' : 'l', 30, 4 + i * 4);
    }
    if (id === 'science') {
      for (let i = 0; i < 2; i++) { P('k', 2 + i * 14, 4, 12, 9); P('B', 3 + i * 14, 5, 10, 7); for (let k = 0; k < 9; k++) P('L', 3 + i * 14 + k, 9 - Math.round(Math.sin(t * 2 + k * .9 + i) * 2)); }
      P('k', 4, 14, 24, 2); P('G', 5, 14, 22, 1);
      P('k', 33, 2, 7, fl - 2); P('c', 34, 3, 5, fl - 5); P('l', 34, 10, 5, fl - 12);
      const b = Math.floor(t * 6) % 10; P('W', 35 + b % 3, 18 - b);
      P('k', 34, fl - 2, 5, 2);
    }
    if (id === 'trade') {
      for (let i = 0; i < 3; i++) { P('k', 2 + i * 13, 2, 12, 8); P('t', 3 + i * 13, 3, 10, 6); const up = Math.sin(t + i) > 0; P(up ? 'L' : 'r', 4 + i * 13, 4, 8, 1); P(up ? 'l' : 'R', 4 + i * 13, 6, 5, 1); }
      const tick = Math.floor(t * 12) % 40; P('y', 2 + tick, 11, 3, 1);
      P('k', 10, 15, 22, 2); P('n', 11, 15, 20, 1); P('k', 12, 17, 1, fl - 17); P('k', 29, 17, 1, fl - 17);
      P('k', 18, 13, 4, 2); P('c', 19, 13, 2, 1);
    }
    if (id === 'gallery') {
      const owned = S ? Object.keys(S.relics) : [];
      for (let i = 0; i < 3; i++) {
        const cx = 2 + i * 14;
        P('k', cx, 8, 12, fl - 8); P('G', cx + 1, fl - 6, 10, 6); P('c', cx, 4, 12, 1); P('c', cx, 4, 1, 4); P('c', cx + 11, 4, 1, 4);
        const r = owned[i]; if (r) drawSprite(c, r, x + cx + 2, y + 6); else P('g', cx + 5, 10, 2, 2);
        if (blink(t, .3, i)) { c.globalAlpha = .25; P('W', cx + 1, 1, 10, 7); c.globalAlpha = 1; }
      }
    }
  }
  function drawRoom(c, x, y, room, t, S, opts = {}) {
    const id = room && room.t, look = id ? LOOK[id] : ['g', '#161a2c'];
    px(c, look[1], x, y, ROOM_W, ROOM_H);
    for (let i = 11; i < ROOM_W; i += 11) px(c, 't', x + i, y, 1, ROOM_H);
    px(c, 'k', x, y, ROOM_W, 1);
    if (id) {
      const on = !blink(t, .13, x * .01) || id !== 'storage';
      px(c, on ? look[0] : 'g', x + 8, y + 1, ROOM_W - 16, 1);
      if (on) { c.globalAlpha = .12; px(c, look[0], x + 4, y + 2, ROOM_W - 8, 6); c.globalAlpha = 1; }
      furniture(c, id, x, y, room.l, t, S);
      for (let i = 0; i < E.D.interior.roomMax; i++) px(c, i < room.l ? 'y' : 't', x + 2 + i * 3, y + ROOM_H - 2, 2, 1);
      if (opts.powered) drawSprite(c, 'bolt', x + ROOM_W - 6, y + 2);
    } else {
      for (let i = 0; i < ROOM_W; i += 2) { px(c, 'g', x + i, y + 1); px(c, 'g', x + i, y + ROOM_H - 1); }
      for (let j = 0; j < ROOM_H; j += 2) { px(c, 'g', x, y + j); px(c, 'g', x + ROOM_W - 1, y + j); }
      const b = blink(t, 1.2); px(c, b ? 'w' : 'G', x + 21, y + 7, 2, 8); px(c, b ? 'w' : 'G', x + 18, y + 10, 8, 2);
    }
  }
  // the floor of a deck: a metal grating
  function floor(c, y) { px(c, 'k', 6, y, W - 12, 4); px(c, 'G', 7, y + 1, W - 14, 1); for (let x = 8; x < W - 8; x += 3) px(c, 'g', x, y + 2, 1, 1); }

  // ---- crew: tiny walking people ----
  function person(c, x, y, cm, t, k) {
    const suit = PAL[ROLE_COL[cm.role]] || PAL.b, step = Math.floor(t * 6 + k) % 2;
    px(c, cm.hair || PAL.h, x, y, 3, 1); px(c, cm.skin || PAL.f, x, y + 1, 3, 2); px(c, 'k', x + 1, y + 1, 1, 1);
    px(c, suit, x, y + 3, 3, 2); px(c, 'k', x + (step ? 0 : 2), y + 5, 1, 1); px(c, 'k', x + (step ? 2 : 0), y + 5, 1, 1);
  }

  // ---- the mascot: 9 x 5 critters facing right; the last row is the legs, two frames ----
  const PETS = {
    cat:  [['......p.p', 'p.....ppp', '.p....pyp', '.pPpPppp.'], ['.p.p..p.p', '..p.p.p..']],
    pup:  [['.....GG..', 'o....GkGG', '.GGGGGGG.', '.GoGGGoG.'], ['.k.k..k.k', '..k.k.k..']],
    slug: [['......W.W', '......l.l', '.....LLLL', '.LLLLLLLl'], ['lllllllll', '.llllllll']],
    crab: [['r.k...k.r', 'rr.r.r.rr', '.rrrrrrr.', '.rRrRrRr.'], ['r.r...r.r', '.r.r.r.r.']],
  };
  let petAt = null, loveT = -9;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  function critter(c, sp, x, y, f, step, sleep) {
    const [body, legs] = PETS[sp] || PETS.cat, rows = sleep ? [body[2], body[3], body[3].replace(/[^.]/g, body[3].trim()[0])] : [...body, legs[step]];
    const y0 = sleep ? y + 2 : y;
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') px(c, row[i], f > 0 ? x + i : x + 8 - i, y0 + j); });
  }
  function heart(c, x, y) { px(c, 'r', x, y); px(c, 'r', x + 2, y); px(c, 'r', x, y + 1, 3, 1); px(c, 'r', x + 1, y + 2); }
  function drawPet(c, S, t, pl) {
    const p = S.pet; petAt = null; if (!p) return;
    const built = pl.rooms.map((r, i) => (r ? i : -1)).filter(i => i >= 0 && E.deckOf(i) < pl.decks);
    // it visits a different room every so often, and naps sometimes (never while it has something to show you)
    const seg = Math.floor(t / 22), h = hash(seg + 7 * S.at), slot = built.length ? built[h % built.length] : 1;
    const d = E.deckOf(slot), col = E.colOf(slot), left = roomX(col) + 2, span = ROOM_W - 13;
    const love = t - loveT < 2.5, nap = !love && !p.box.length && h % 10 < 3 && !E.happy(S);
    const sp = 5, ph = (h % 97) / 3;
    let q = nap ? (h % span) : ((t * sp + ph) % (span * 2)); const back = q > span; if (back) q = span * 2 - q;
    const pause = !nap && Math.sin(t * .9 + h) > .7;
    const x = Math.round(left + q), y = deckY(d) + 2 + ROOM_H - 5, f = back ? -1 : 1;
    critter(c, p.sp, x, y, f, pause || nap ? 0 : Math.floor(t * 6) % 2, nap);
    if (nap) { const z = (t * 1.5) % 3; px(c, 'w', x + 7 + z, y - 1 - z * 2, 2, 1); px(c, 'w', x + 8 + z, y - z * 2); px(c, 'w', x + 7 + z, y + 1 - z * 2, 2, 1); }
    if (p.box.length) { const by = y - 7 + Math.round(Math.sin(t * 4)); px(c, 'k', x + 3, by - 1, 3, 7); px(c, 'y', x + 4, by, 1, 3); px(c, 'y', x + 4, by + 4); }
    if (love || E.happy(S) && (t % 4) < 0.6) { const k = love ? (t - loveT) : (t % 4); heart(c, x + 3 + Math.sin(k * 5) * 2, y - 4 - k * 4); }
    petAt = { x, y };
  }
  function love(t) { loveT = t; }

  // ---- the station shell around the decks ----
  const PLATE = '#2a3148', SEAM = '#1a1f33', HI = '#4a5370', LO = '#141826', RIVET = '#6b7387';
  function hull(c, S, t, nd, bottom) {
    // outrigger trusses just outside the hull (in the margin on wider screens), with an arm to each deck and nav lights
    for (const side of [-1, 1]) {
      const bx = side < 0 ? -9 : W + 4;
      px(c, 'k', bx, 22, 5, bottom - 18); px(c, 'g', bx + 1, 22, 3, bottom - 18);
      for (let y = 24; y < bottom + 2; y += 6) { px(c, 'k', bx + 1, y, 3, 1); px(c, 'G', bx + (((y / 6) | 0) % 2 ? 1 : 3), y + 2, 1, 2); }
      for (let d = 0; d < nd; d++) { const ay = deckY(d) + 12, ax = side < 0 ? bx + 4 : W - 3; px(c, 'k', ax, ay - 1, 8, 3); px(c, 'G', ax, ay, 8, 1); }
      const nav = side < 0 ? 'r' : 'l';
      px(c, 'k', bx, 18, 5, 4); px(c, blink(t, 1, side) ? nav : 'k', bx + 1, 19, 3, 2);
      px(c, 'k', bx, bottom + 4, 5, 4); px(c, blink(t, 1, side + 0.5) ? nav : 'k', bx + 1, bottom + 5, 3, 2);
    }
    // the roof: a sloped cap of plating
    for (let j = 0; j < 14; j++) { const inset = Math.round((13 - j) * 1.6), x0 = 3 + inset, w = W - 6 - inset * 2; px(c, 'k', x0 - 1, 5 + j, w + 2, 1); px(c, j === 0 ? HI : PLATE, x0, 5 + j, w, 1); px(c, HI, x0, 5 + j, 1, 1); px(c, LO, x0 + w - 1, 5 + j, 1, 1); }
    px(c, 'k', 24, 4, W - 48, 1);
    for (let x = 30; x < W - 28; x += 8) px(c, RIVET, x, 16);
    // antennas with blinking tips, and a small dish on the right
    for (const [ax, h, k] of [[22, 12, 0], [30, 8, 0.4]]) { px(c, 'k', ax - 1, 8 - h + 4, 3, h); px(c, 'G', ax, 8 - h + 4, 1, h); px(c, blink(t, 1.3, k) ? 'r' : 'R', ax, 8 - h + 3); }
    px(c, 'k', 134, 2, 2, 6); px(c, 'G', 134, 3, 1, 5); px(c, 'k', 129, 0, 11, 3); px(c, 'w', 130, 1, 9, 1); px(c, 'G', 131, 0, 7, 1); px(c, blink(t, 2) ? 'c' : 'b', 134, 1);
    // the name plate
    const name = (E.D.planets[S.at].n + ' station').toUpperCase(), nw = textWidth(name) + 10, nx = Math.round(80 - nw / 2);
    px(c, 'k', nx - 1, 6, nw + 2, 12); px(c, 'o', nx, 7, nw, 10); px(c, '#1a1208', nx + 1, 8, nw - 2, 8);
    drawText(c, name, nx + 5, 10, '#ffd34d', null);
    // the main walls: plating with a bevel, seams at each deck, rivets
    px(c, 'k', 2, 18, W - 4, bottom - 18 + 5); px(c, PLATE, 3, 19, W - 6, bottom - 19 + 3);
    px(c, HI, 3, 19, W - 6, 1); px(c, HI, 3, 19, 1, bottom - 19 + 3); px(c, LO, W - 4, 19, 1, bottom - 19 + 3); px(c, LO, 3, bottom + 4, W - 6, 1);
    for (let d = 0; d <= nd; d++) { const y = deckY(d); px(c, SEAM, 3, y, W - 6, 1); }
    px(c, 'k', 3, 18, W - 6, 3); px(c, 'o', 3, 19, W - 6, 1); for (let x = 6; x < W - 6; x += 10) px(c, 'y', x, 19, 2, 1); // orange trim under the roof
    for (const wx of [5, W - 7]) for (let y = 22; y < bottom; y += 5) px(c, RIVET, wx, y);
    for (let d = 0; d < nd; d++) for (const [lx, k] of [[3, 0], [W - 5, 1]]) { px(c, 'k', lx, deckY(d) + 11, 2, 3); px(c, blink(t, 0.7, d + k * 0.5) ? 'y' : 'o', lx, deckY(d) + 12, 2, 1); } // a lamp where each truss arm meets the hull
    // glowing coolant pipes down both walls: a pulse runs down them
    for (const px0 of [7, W - 9]) {
      px(c, 'k', px0 - 1, 20, 3, bottom - 18); px(c, 'B', px0, 20, 1, bottom - 18);
      for (let k = 0; k < 3; k++) { const y = 20 + ((t * 26 + k * 50 + (px0 > 80 ? 25 : 0)) % (bottom - 18)); px(c, 'c', px0, y, 1, 3); px(c, 'W', px0, y + 1); }
    }
    // the engine skirt: tapered, with a stripe and three engine bells
    for (let j = 0; j < 7; j++) { const inset = 18 + j * 4, w = W - inset * 2; px(c, 'k', inset - 1, bottom + 5 + j, w + 2, 1); px(c, j < 2 ? HI : PLATE, inset, bottom + 5 + j, w, 1); }
    hazard(c, 22, bottom + 7, W - 44, 1);
    for (const ex of [52, 76, 100]) {
      px(c, 'k', ex - 1, bottom + 11, 10, 4); px(c, 'G', ex, bottom + 11, 8, 3); px(c, 'w', ex, bottom + 11, 8, 1);
      const fl = 2 + (Math.floor(t * 12 + ex) % 3); px(c, 'c', ex + 2, bottom + 15, 4, fl); px(c, 'W', ex + 3, bottom + 15, 2, 1);
    }
  }

  // ---- the whole view ----
  function draw(c, S, t, sel) {
    ctx = c;
    const pl = E.P(S), I = E.D.interior;
    c.fillStyle = '#070816'; c.fillRect(0, 0, W, H);
    stars.forEach(([sx, sy, z]) => px(c, z === 2 ? 'w' : 'g', (sx - t * (z + 1) * 2 + W * 10) % W, sy));
    // the hull: outrigger trusses, plated walls with glowing pipes, a sloped roof with the name plate and antennas, an engine skirt
    hull(c, S, t, DECKS(), deckY(DECKS()));
    for (let d = 0; d < DECKS(); d++) {
      const y = deckY(d);
      if (d < pl.decks) {
        for (let k = 0; k < PER(); k++) {
          const i = d * PER() + k, rx = roomX(k), ry = y + 2;
          drawRoom(c, rx, ry, pl.rooms[i], t, S, { powered: pl.rooms[i] && pl.rooms[i].t !== 'reactor' && E.powered(pl, i) });
          if (sel === i && blink(t, 3)) { for (let a = 0; a < ROOM_W + 2; a++) { px(c, 'y', rx - 1 + a, ry - 1); px(c, 'y', rx - 1 + a, ry + ROOM_H); } for (let b = 0; b < ROOM_H + 2; b++) { px(c, 'y', rx - 1, ry - 1 + b); px(c, 'y', rx + ROOM_W, ry - 1 + b); } }
          // ladder between rooms on the left wall of each gap
          if (k < PER() - 1) { px(c, 'k', rx + ROOM_W, ry, ROOM_GAP, ROOM_H); for (let j = 1; j < ROOM_H; j += 3) px(c, 'g', rx + ROOM_W + 1, ry + j, 2, 1); }
        }
        floor(c, y + 2 + ROOM_H);
      } else {
        // a sealed deck: shutters
        px(c, 'k', 8, y + 2, W - 16, ROOM_H + 4);
        for (let j = 0; j < ROOM_H + 2; j += 3) px(c, j % 6 ? 'g' : 's', 9, y + 3 + j, W - 18, 2);
        hazard(c, 9, y + 3, W - 18, 1); hazard(c, 9, y + ROOM_H + 3, W - 18, 1);
        if (d === pl.decks) {
          const sel2 = sel === 'deck' && blink(t, 3);
          px(c, 'k', 46, y + 8, 68, 11); px(c, sel2 ? 'y' : 'o', 47, y + 9, 66, 9);
          drawText(c, 'OPEN DECK', 80 - textWidth('OPEN DECK') / 2, y + 11, '#0b0d1a', null);
        } else drawSprite(c, 'lock', 78, y + 10);
      }
    }
    // crew at this station walk around the rooms that are built (in the corridor if there are none)
    const here = S.crew.filter(cm => cm.at === S.at), built = pl.rooms.map((r, i) => (r ? i : -1)).filter(i => i >= 0);
    here.forEach((cm, k) => {
      const slot = built.length ? built[k % built.length] : -1;
      const d = slot >= 0 ? E.deckOf(slot) : 0, col = slot >= 0 ? E.colOf(slot) : 1;
      const left = roomX(col) + 3, span = ROOM_W - 9, sp = 3 + (cm.id % 4), ph = cm.id * 7.3;
      let q = ((t * sp + ph) % (span * 2)); if (q > span) q = span * 2 - q;
      const pause = Math.sin(t * .7 + cm.id) > .6 ? 0 : 1;
      person(c, Math.round(left + q * (pause ? 1 : 1)), deckY(d) + 2 + ROOM_H - 6, cm, t * pause, cm.id);
    });
    drawPet(c, S, t, pl);
  }

  // what a tap at (x, y) means: 'back', 'deck', a slot number, or null
  function hit(S, x, y) {
    if (petAt && Math.abs(x - (petAt.x + 4)) <= 8 && y >= petAt.y - 9 && y <= petAt.y + 7) return 'pet';
    const pl = E.P(S);
    for (let d = 0; d < DECKS(); d++) {
      const top = deckY(d) + 2;
      if (y < top - 1 || y > top + ROOM_H + 2) continue;
      if (d === pl.decks) return 'deck';
      if (d > pl.decks) return null;
      for (let k = 0; k < PER(); k++) { const rx = roomX(k); if (x >= rx - 2 && x <= rx + ROOM_W + 1) return d * PER() + k; }
    }
    return null;
  }

  // a 24 x 24 crop of a room for list icons
  function roomIcon(id) {
    const c = document.createElement('canvas'); c.width = ROOM_W; c.height = ROOM_H + 2;
    const g = c.getContext('2d'); drawRoom(g, 0, 0, { t: id, l: 3 }, 0.3, null);
    const o = document.createElement('canvas'); o.width = o.height = 24; const og = o.getContext('2d');
    og.fillStyle = '#0b0d1a'; og.fillRect(0, 0, 24, 24); og.drawImage(c, 10, 0, 24, ROOM_H, 0, 1, 24, ROOM_H);
    return o;
  }
  // a still portrait of a pet for list icons (24 x 24)
  function petIcon(sp) {
    const o = document.createElement('canvas'); o.width = o.height = 24; const g = o.getContext('2d');
    g.fillStyle = '#0b0d1a'; g.fillRect(0, 0, 24, 24); g.save(); g.scale(2, 2); critter(g, sp, 1.5, 4, 1, 0, false); g.restore();
    return o;
  }
  return { draw, hit, roomIcon, drawRoom, love, petIcon };
})();
