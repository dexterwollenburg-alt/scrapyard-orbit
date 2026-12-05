// Scrapyard Orbit - inside the station: a cut-away of the decks, the rooms you place, and your crew walking about.
// Same 160 x 200 canvas and pixel style as the outside view.
const Interior = (() => {
  const W = 160, H = 200, TOP = 26, DECK_H = 32, ROOM_W = 44, ROOM_H = 22, ROOM_X0 = 9, ROOM_GAP = 4;
  const PER = () => E.D.interior.perDeck, DECKS = () => E.D.interior.decks;
  const roomX = c => ROOM_X0 + c * (ROOM_W + ROOM_GAP), deckY = d => TOP + d * DECK_H;
  const floorY = d => deckY(d) + 2 + ROOM_H, LIFT_X = W - 1; // where crew stand on a deck; the lift shaft runs down outside the right wall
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
      const dark = opts.powered === 0, on = !dark && (!blink(t, .13, x * .01) || id !== 'storage');
      px(c, on ? look[0] : 'g', x + 8, y + 1, ROOM_W - 16, 1);
      if (on) { c.globalAlpha = .12; px(c, look[0], x + 4, y + 2, ROOM_W - 8, 6); c.globalAlpha = 1; }
      furniture(c, id, x, y, room.l, t, S);
      for (let i = 0; i < E.D.interior.roomMax; i++) px(c, i < room.l ? 'y' : 't', x + 2 + i * 3, y + ROOM_H - 2, 2, 1);
      // no power: the room goes dim, the ceiling light is off and a red lamp blinks now and then
      if (dark) { c.globalAlpha = .55; px(c, '#05060c', x, y + 1, ROOM_W, ROOM_H - 1); c.globalAlpha = 1; for (let i = 0; i < E.D.interior.roomMax; i++) px(c, i < room.l ? 'y' : 't', x + 2 + i * 3, y + ROOM_H - 2, 2, 1); if (blink(t, .7, x * .03)) drawSprite(c, 'bolt', x + ROOM_W - 6, y + 2); }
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
    for (const side of [-1]) { // the right side has the lift shaft instead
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
    // the lift: a glass shaft on the outside of the right wall, with a doorway onto every open deck
    const open = E.P(S).decks;
    px(c, 'k', LIFT_X - 1, 17, 10, bottom - 11); px(c, '#0f1a2e', LIFT_X, 18, 8, bottom - 13);
    px(c, 'G', LIFT_X, 18, 1, bottom - 13); px(c, 'G', LIFT_X + 7, 18, 1, bottom - 13); // rails
    for (let y = 22; y < bottom + 4; y += 4) { c.globalAlpha = .35; px(c, 'c', LIFT_X + 1 + ((y >> 2) % 3) * 2, y, 1, 2); c.globalAlpha = 1; } // glass glints
    px(c, 'k', LIFT_X - 2, 15, 12, 3); px(c, 'o', LIFT_X - 1, 16, 10, 1); px(c, 'G', LIFT_X + 3, 15, 2, 1); // the winch housing on top
    for (let d = 0; d < open; d++) { const fy = floorY(d); px(c, 'k', W - 11, fy - 10, LIFT_X - W + 11, 11); px(c, '#1e2a48', W - 10, fy - 9, LIFT_X - W + 10, 9); px(c, 'o', W - 10, fy - 10, LIFT_X - W + 10, 1); px(c, 'G', W - 10, fy, LIFT_X - W + 10, 1); px(c, blink(t, 1.5, d) ? 'L' : 'l', W - 7, fy - 12, 2, 1); } // a lit doorway and walkway onto each open deck
    // the engine skirt: tapered, with a stripe and three engine bells
    for (let j = 0; j < 7; j++) { const inset = 18 + j * 4, w = W - inset * 2; px(c, 'k', inset - 1, bottom + 5 + j, w + 2, 1); px(c, j < 2 ? HI : PLATE, inset, bottom + 5 + j, w, 1); }
    hazard(c, 22, bottom + 7, W - 44, 1);
    for (const ex of [52, 76, 100]) {
      px(c, 'k', ex - 1, bottom + 11, 10, 4); px(c, 'G', ex, bottom + 11, 8, 3); px(c, 'w', ex, bottom + 11, 8, 1);
      const fl = 2 + (Math.floor(t * 12 + ex) % 3); px(c, 'c', ex + 2, bottom + 15, 4, fl); px(c, 'W', ex + 3, bottom + 15, 2, 1);
    }
  }

  // ---- crew life: each one walks to a room, works at its station for a while, then goes somewhere else.
  // Rooms on another deck mean a ride in the lift. Kept per crew member between frames (not saved).
  // three places to stand and work in each room, each at a piece of its furniture (bunks and lockers, consoles and the core, vats, shelves, ...)
  const SPOTS = { bunk: [5, 17, 34], reactor: [6, 20, 35], refinery: [6, 20, 34], storage: [6, 17, 32], mess: [10, 22, 38], workbay: [8, 18, 33], hangar: [6, 22, 32], science: [6, 19, 34], trade: [6, 19, 32], gallery: [6, 20, 34] };
  const walkers = new Map(); let walkAt = -1, walkT = 0, car = null;
  const rnd = () => Math.random();
  // one worker per spot: a spot someone else is heading to or working at is taken. With none free, they stroll instead.
  function pickGoal(w, pl, built) {
    const taken = new Set([...walkers.values()].filter(o => o !== w && o.goal && o.goal.work).map(o => o.room + ':' + o.spot));
    const free = []; built.forEach(i => (SPOTS[pl.rooms[i].t] || [18]).forEach((_, k) => { if (!taken.has(i + ':' + k) && !(i === w.room && k === w.spot)) free.push([i, k]); }));
    w.room = -1; w.spot = -1;
    if (!free.length) { // every spot is taken: stroll to a place on some deck, clear of where everyone else is standing or heading
      const d = built.length ? E.deckOf(built[Math.floor(rnd() * built.length)]) : 0;
      const busy = [...walkers.values()].filter(o => o !== w && o.goal).flatMap(o => [o.goal.d === d ? o.goal.x : null, o.d === d ? o.x : null]).filter(v => v !== null);
      let x = 0; for (let k = 0; k < 12; k++) { x = roomX(0) + 4 + rnd() * (ROOM_W * 3); if (busy.every(b => Math.abs(b - x) >= 6)) break; }
      w.goal = { d, x, work: 0 }; return;
    }
    const [i, k] = free[Math.floor(rnd() * free.length)];
    w.room = i; w.spot = k; w.goal = { d: E.deckOf(i), x: roomX(E.colOf(i)) + (SPOTS[pl.rooms[i].t] || [18])[k], work: 1 };
  }
  // ---- the lift: one car for everyone. Crew going to another deck wait at its door; the car sweeps up and down,
  // stopping at every deck where someone is waiting or a rider wants off. At a stop the doors stay open a moment:
  // riders for that deck step out, and everyone waiting there steps in, so it carries several people at once.
  const LIFT_SPEED = 28, DOOR_TIME = 0.9;
  function liftTick(dt, list) {
    const at = d => Math.abs(car.y - floorY(d)) < 0.5;
    const stops = new Set();
    list.forEach(([w]) => { if (w.ride) stops.add(w.goal.d); else if (w.call) stops.add(w.d); });
    if (car.open > 0) {
      car.open -= dt;
      list.forEach(([w]) => {
        if (w.ride && w.goal.d === car.d) { w.ride = false; w.d = car.d; w.x = LIFT_X + 1; w.f = -1; }
        else if (w.call && w.d === car.d) { w.call = false; w.ride = true; }
      });
      return;
    }
    if (!stops.size) return; // nobody needs it: parked where it last stopped
    for (const d of stops) if (at(d)) { car.d = d; car.open = DOOR_TIME; return; }
    // keep going the way it was going while there is a stop that way, else turn round
    const ahead = dir => [...stops].filter(d => Math.sign(floorY(d) - car.y) === dir);
    if (!car.dir || !ahead(car.dir).length) car.dir = ahead(1).length ? 1 : -1;
    const next = ahead(car.dir).reduce((b, d) => (Math.abs(floorY(d) - car.y) < Math.abs(floorY(b) - car.y) ? d : b));
    const ty = floorY(next); car.y += Math.sign(ty - car.y) * Math.min(Math.abs(ty - car.y), LIFT_SPEED * dt);
  }
  function crewWalk(c, S, t, pl) {
    const dt = Math.max(0, Math.min(0.1, t - walkT)); walkT = t;
    if (walkAt !== S.at || !car) { walkers.clear(); walkAt = S.at; car = { y: floorY(0), d: 0, dir: 0, open: 0 }; }
    const here = S.crew.filter(cm => cm.at === S.at), built = pl.rooms.map((r, i) => (r && E.deckOf(i) < pl.decks ? i : -1)).filter(i => i >= 0);
    for (const id of [...walkers.keys()]) if (!here.some(cm => cm.id === id)) walkers.delete(id);
    const list = [];
    here.forEach(cm => {
      let w = walkers.get(cm.id);
      if (!w) { w = { room: -1, wait: 1 + rnd() * 4 }; walkers.set(cm.id, w); pickGoal(w, pl, built); w.d = w.goal.d; w.x = w.goal.x; }
      if (w.goal.work && !pl.rooms[w.room]) pickGoal(w, pl, built); // the room was cleared
      if (w.call && w.d === w.goal.d) w.call = false; // plans changed while waiting
      list.push([w, cm]);
      if (w.ride) return; // drawn inside the car
      const sp = 9 + (cm.id % 4) * 1.5;
      let moving = false, working = false;
      if (w.call) { w.f = 1; } // waiting at the lift door
      else if (w.wait > 0) { w.wait -= dt; working = w.goal.work && w.d === w.goal.d && Math.abs(w.x - w.goal.x) < 1; if (w.wait <= 0) pickGoal(w, pl, built); }
      else {
        const tx = w.d === w.goal.d ? w.goal.x : LIFT_X - 1 - (cm.id % 3) * 3; // another deck: walk to the lift door and wait there
        const dx = tx - w.x; moving = Math.abs(dx) > 0.5; if (moving) w.f = dx >= 0 ? 1 : -1;
        w.x += Math.sign(dx) * Math.min(Math.abs(dx), sp * dt);
        if (!moving) {
          if (w.d !== w.goal.d) w.call = true;
          else w.wait = w.goal.work ? 5 + rnd() * 9 : 1 + rnd() * 3;
        }
      }
      const y = floorY(w.d) - 6, x = Math.round(w.x);
      person(c, x, y, cm, moving ? t : 0, cm.id);
      if (working) { // busy at the station: a hand moving and now and then a spark or a blink of light
        const k = Math.floor(t * 4 + cm.id) % 4; px(c, PAL.f, x + (k < 2 ? 3 : -1), y + 3); if (k === 0) px(c, 'y', x + 4, y + 2);
      }
    });
    liftTick(dt, list);
    // the car, with its doors lit while open, and whoever is riding
    const cy = car.y;
    px(c, 'k', LIFT_X, cy - 9, 8, 10); px(c, 'G', LIFT_X + 1, cy - 8, 6, 8); px(c, car.open > 0 ? '#3a4a70' : '#1a2440', LIFT_X + 2, cy - 7, 4, 6); px(c, car.open > 0 ? 'w' : 'y', LIFT_X + 1, cy - 9, 6, 1);
    px(c, 'k', LIFT_X + 3, 18, 1, Math.max(0, cy - 27)); // the cable
    list.filter(([w]) => w.ride).slice(0, 3).forEach(([, cm], k) => person(c, LIFT_X + 1 + k * 2, Math.round(cy) - 6, cm, 0, cm.id));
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
          drawRoom(c, rx, ry, pl.rooms[i], t, S, { powered: pl.rooms[i] && pl.rooms[i].t !== 'reactor' ? E.powered(pl, i) : null });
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
    crewWalk(c, S, t, pl);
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
  // ---- Station, Crew: the rec room. Some of this station's crew hang out here (never all of them): on the couch in
  // front of the TV, at the bar with a drink, round the pool table, chatting, or at the arcade cabinet. Every so often
  // a new bunch drifts in. The pet wanders the floor (tap it to collect its finds, as inside).
  const REC_SPOTS = [ // feet at (x, y); f: faces right 1 / left -1 / away 0; in the order they fill
    { k: 'tv', x: 14, y: 146, f: 0 }, { k: 'bar', x: 114, y: 163, f: 1 }, { k: 'pool', x: 45, y: 176, f: 1 }, { k: 'pool', x: 106, y: 176, f: -1 },
    { k: 'chat', x: 62, y: 196, f: 1 }, { k: 'chat', x: 74, y: 196, f: -1 }, { k: 'tv', x: 25, y: 146, f: 0 }, { k: 'bar', x: 146, y: 163, f: -1 },
    { k: 'arcade', x: 132, y: 196, f: 1 }, { k: 'tv', x: 36, y: 146, f: 0 },
  ];
  const REC_SEG = 45; // seconds before a new bunch drifts in
  let recPet = null;
  // a crew member at 2x the size they are in the rooms: 5 wide, 12 tall, feet at y
  function hangout(c, x, y, cm, f, kind, t, k) {
    const suit = PAL[ROLE_COL[cm.role]] || PAL.b, skin = cm.skin || PAL.f, hair = cm.hair || PAL.h, top = y - 12;
    if (f === 0) { px(c, hair, x, top + 2, 5, 4); px(c, hair, x + 1, top + 1, 3, 1); px(c, suit, x - 1, top + 6, 7, 5); return; } // seen from behind, on the couch
    const bob = kind === 'chat' && Math.floor(t * 3 + k) % 4 === 0 ? 1 : 0;
    px(c, hair, x, top + bob, 5, 2); px(c, skin, x, top + 2 + bob, 5, 3); px(c, hair, f > 0 ? x : x + 4, top + 2 + bob, 1, 2);
    px(c, 'k', f > 0 ? x + 3 : x + 1, top + 3 + bob); // eye
    px(c, suit, x, top + 5, 5, 4); px(c, '#00000033', x, top + 8, 5, 1);
    px(c, 'm', x + 1, top + 9, 1, 2); px(c, 'm', x + 3, top + 9, 1, 2); px(c, 'k', x, y - 1, 2, 1); px(c, 'k', x + 3, y - 1, 2, 1); // legs and boots
    const hx = f > 0 ? x + 5 : x - 1; // the hand in front
    if (kind === 'bar') { const up = Math.sin(t * 0.7 + k * 2) > 0.55; px(c, skin, hx, top + (up ? 3 : 6)); px(c, 'y', f > 0 ? hx + 1 : hx - 1, top + (up ? 1 : 4), 1, 3); px(c, 'W', f > 0 ? hx + 1 : hx - 1, top + (up ? 1 : 4)); }
    else if (kind === 'pool') { const pull = Math.max(0, Math.sin(t * 1.6 + k)) * 3; px(c, skin, hx, top + 6); for (let i = 0; i < 14; i++) px(c, i < 3 ? 'n' : 'N', f > 0 ? hx - 2 + i - pull : hx + 2 - i + pull, top + 6 + Math.round(i * 0.15)); }
    else if (kind === 'chat') { const wave = Math.floor(t * 2 + k) % 3; px(c, skin, hx, top + 4 + wave); }
    else if (kind === 'arcade') { px(c, skin, hx, top + 6 + (Math.floor(t * 8 + k) % 2)); }
  }
  function drawRec(c, S, t) {
    const pl = E.P(S);
    // back wall, ceiling and lamps
    px(c, '#1c2236', 0, 0, W, 122); px(c, '#151a2a', 0, 0, W, 10); px(c, '#2a3150', 0, 10, W, 1);
    for (let x = 0; x < W; x += 16) px(c, '#202740', x, 11, 1, 108);
    px(c, '#161b2c', 0, 100, W, 22); px(c, '#3a4466', 0, 100, W, 1); // the lower wall panels
    // a big window onto space, with the planet below
    const wx = 54, wy = 26, ww = 52, wh = 56;
    px(c, 'k', wx - 2, wy - 2, ww + 4, wh + 4); px(c, '#3a4466', wx - 1, wy - 1, ww + 2, wh + 2); px(c, '#070816', wx, wy, ww, wh);
    for (let i = 0; i < 26; i++) { const sx = (i * 37 + Math.floor(t * (1 + i % 3))) % ww, sy = (i * 23) % (wh - 14); px(c, i % 5 ? 'g' : 'W', wx + sx, wy + sy); }
    for (let i = 0; i < ww; i++) { const h = Math.round(10 - Math.pow((i - ww / 2) / (ww / 2), 2) * 7); px(c, i % 7 < 4 ? 'N' : 'n', wx + i, wy + wh - h, 1, h); }
    px(c, '#3a4466', wx + ww / 2 - 1, wy, 2, wh); px(c, '#3a4466', wx, wy + wh / 2 - 1, ww, 2); // the frame bars
    // the neon sign
    const sign = 'REC ROOM', sw = textWidth(sign) + 8, sx = Math.round(80 - sw / 2), on = !(Math.floor(t * 3) % 23 === 0);
    px(c, 'k', sx, 13, sw, 10); drawText(c, sign, sx + 4, 15, on ? '#ff5fd2' : '#5a2a50', null);
    for (const lx of [24, 80, 136]) { px(c, 'k', lx, 0, 1, 4); px(c, 'G', lx - 3, 4, 7, 2); px(c, 'y', lx - 2, 6, 5, 1); c.globalAlpha = .06; px(c, 'y', lx - 14, 7, 29, 112); c.globalAlpha = 1; }
    // the TV on the left wall, showing something lively
    px(c, 'k', 6, 50, 42, 28); px(c, '#2a3150', 7, 51, 40, 26); const tv = Math.floor(t * 2);
    px(c, ['#16407a', '#1f5c3a', '#5a1f4a', '#4a3a14'][Math.floor(t / 6) % 4], 8, 52, 38, 24);
    for (let i = 0; i < 5; i++) px(c, ['y', 'r', 'c', 'L', 'W'][(i + tv) % 5], 10 + ((i * 9 + tv * 3) % 32), 56 + ((i * 7 + tv) % 16), 3, 3);
    c.globalAlpha = .08 + .04 * Math.sin(t * 9); px(c, 'c', 4, 78, 46, 70); c.globalAlpha = 1; // its glow on the floor
    px(c, 'k', 24, 78, 6, 4);
    // the bar: shelves of bottles, a robot bartender polishing a glass, the counter
    px(c, '#2a1d14', 112, 40, 46, 4); px(c, '#2a1d14', 112, 60, 46, 4);
    for (let i = 0; i < 9; i++) for (const sy of [32, 52]) px(c, ['l', 'r', 'y', 'c', 'p', 'o'][(i + sy) % 6], 115 + i * 5, sy + (i % 2), 2, 8 - (i % 2));
    const bt = Math.sin(t * 1.2); px(c, 'G', 128, 106, 10, 9); px(c, 'k', 129, 108, 8, 3); px(c, blink(t, 0.3) ? 'c' : 'k', 130, 109, 6, 1); px(c, 'g', 127, 115, 12, 12); px(c, 'G', 132 + Math.round(bt * 3), 118, 3, 2); px(c, 'W', 133 + Math.round(bt * 3), 116, 1, 2);
    // the floor
    px(c, '#2b2438', 0, 122, W, 78); for (let y = 126; y < 200; y += 8) px(c, '#241e30', 0, y, W, 1); for (let x = 0; x < W; x += 20) px(c, '#241e30', x + ((x / 20) % 2) * 10, 122, 1, 78);
    px(c, '#3a2450', 40, 152, 76, 30); px(c, '#4a2c60', 42, 154, 72, 26); // a rug under the pool table
    // the bar counter
    px(c, 'k', 110, 126, 50, 3); px(c, 'N', 110, 126, 50, 2); px(c, '#4a2c1c', 111, 129, 48, 22); for (let x = 114; x < 158; x += 8) px(c, '#3a2214', x, 131, 1, 18); px(c, 'k', 110, 151, 50, 1);
    // who is here: a few of this station's crew, a new bunch every REC_SEG seconds
    const here = S.crew.filter(cm => cm.at === S.at), seg = Math.floor(t / REC_SEG);
    const n = here.length <= 3 ? here.length : Math.min(REC_SPOTS.length, Math.ceil(here.length * 0.6));
    const who = here.map(cm => [hash(cm.id * 31 + seg * 7 + S.at), cm]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
    const fade = Math.min(1, (t % REC_SEG) / 1.2);
    const at = who.map((cm, i) => [REC_SPOTS[i], cm]);
    c.globalAlpha = fade; at.filter(([sp]) => sp.k === 'tv').forEach(([sp, cm]) => hangout(c, sp.x, sp.y, cm, 0, 'tv', t, cm.id)); c.globalAlpha = 1;
    // the couch, its back towards us
    px(c, 'k', 6, 141, 42, 12); px(c, '#6a2e3a', 7, 142, 40, 8); px(c, '#8c3a4a', 7, 142, 40, 2); px(c, '#4a1e28', 7, 150, 40, 2); px(c, 'k', 8, 153, 2, 2); px(c, 'k', 44, 153, 2, 2);
    // the pool table, its balls rolling after each shot
    px(c, 'k', 52, 150, 54, 18); px(c, 'n', 53, 151, 52, 16); px(c, '#1f6a3a', 55, 153, 48, 11); px(c, '#4a2c1c', 53, 164, 52, 3);
    for (const [lx] of [[55], [100]]) px(c, '#2a1d14', lx, 167, 3, 8);
    const shot = Math.floor(t / 4), roll = Math.min(1, (t % 4) / 1.5);
    for (let i = 0; i < 6; i++) { const h0 = hash(shot * 13 + i), h1 = hash((shot + 1) * 13 + i), bx = 57 + (h0 % 42), by = 154 + (h0 >> 8) % 8, ex = 57 + (h1 % 42), ey = 154 + (h1 >> 8) % 8;
      px(c, ['W', 'r', 'y', 'b', 'p', 'k'][i], Math.round(bx + (ex - bx) * roll), Math.round(by + (ey - by) * roll), 2, 2); }
    // the arcade cabinet
    px(c, 'k', 139, 168, 16, 29); px(c, '#3a2a6a', 140, 169, 14, 27); px(c, '#070816', 142, 172, 10, 8); const ab = Math.floor(t * 6) % 10; px(c, 'L', 143 + ab, 176, 1, 1); px(c, 'r', 151 - ab, 174, 1, 1); px(c, 'y', 142, 182, 10, 2); px(c, 'r', 145, 183); px(c, 'c', 148, 183);
    // everyone else, back to front
    c.globalAlpha = fade;
    at.filter(([sp]) => sp.k !== 'tv').sort((a, b) => a[0].y - b[0].y).forEach(([sp, cm]) => hangout(c, sp.x, sp.y, cm, sp.f, sp.k, t, cm.id));
    // the chatters take turns talking
    const chat = at.filter(([sp]) => sp.k === 'chat');
    if (chat.length === 2) { const [sp] = chat[Math.floor(t / 2.5) % 2], bx = sp.x - 2, by = sp.y - 21; px(c, 'W', bx, by, 9, 6); px(c, 'W', bx + (sp.f > 0 ? 6 : 2), by + 6); for (let i = 0; i < 3; i++) if (Math.floor(t * 3) % 4 > i) px(c, 'k', bx + 2 + i * 2, by + 3); }
    c.globalAlpha = 1;
    // a plant in the corner, and the pet
    px(c, '#4a2c1c', 2, 188, 8, 10); px(c, 'l', 1, 178, 10, 10); px(c, 'L', 3, 176, 4, 4); px(c, 'l', 6, 172, 3, 6);
    recPet = null;
    const p = S.pet;
    if (p) {
      const love = t - loveT < 2.5, span = 100, q = (t * 5 + 30) % (span * 2), back = q > span, nap = !love && !p.box.length && Math.floor(t / 30) % 4 === 3 && !E.happy(S);
      const x = Math.round(14 + (nap ? 40 : back ? span * 2 - q : q)), y = 187, f = back ? -1 : 1;
      critter(c, p.sp, x, y, f, nap ? 0 : Math.floor(t * 6) % 2, nap);
      if (nap) { const z = (t * 1.5) % 3; px(c, 'w', x + 7 + z, y - 1 - z * 2, 2, 1); }
      if (p.box.length) { const by = y - 7 + Math.round(Math.sin(t * 4)); px(c, 'k', x + 3, by - 1, 3, 7); px(c, 'y', x + 4, by, 1, 3); px(c, 'y', x + 4, by + 4); }
      if (love || E.happy(S) && (t % 4) < 0.6) { const k = love ? (t - loveT) : (t % 4); heart(c, x + 3 + Math.sin(k * 5) * 2, y - 4 - k * 4); }
      recPet = { x, y };
    }
    if (!here.length) { px(c, 'k', 30, 92, 100, 12); drawText(c, 'NO CREW HERE YET', 35, 95, '#c9d1e0', null); }
  }
  function hitRec(S, x, y) { return recPet && Math.abs(x - (recPet.x + 4)) <= 8 && y >= recPet.y - 9 && y <= recPet.y + 7 ? 'pet' : null; }

  return { draw, hit, roomIcon, drawRoom, love, petIcon, drawRec, hitRec };
})();
