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
  // curled up asleep: 9 wide, 4 tall (head on the right, eyes shut)
  const SLEEP = {
    cat:  ['..ppp.p.p', '.pppppppp', 'pPpPpppkp', 'Pppppppp.'],
    pup:  ['..GGG.GG.', '.GGGGGGGG', 'GoGGGGkGk', 'GGGGGGGG.'],
    slug: ['.......ll', '......LLl', '.LLLLLLLL', 'lllllllll'],
    crab: ['..k...k..', 'r.rrrrr.r', 'rrRrRrRrr', '.r.r.r.r.'],
  };
  let petAt = null, loveT = -9;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  function critter(c, sp, x, y, f, step, sleep) {
    const [body, legs] = PETS[sp] || PETS.cat, rows = sleep ? SLEEP[sp] || SLEEP.cat : [...body, legs[step]];
    const y0 = sleep ? y + 1 : y;
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') px(c, row[i], f > 0 ? x + i : x + 8 - i, y0 + j); });
  }
  function heart(c, x, y) { px(c, 'r', x, y); px(c, 'r', x + 2, y); px(c, 'r', x, y + 1, 3, 1); px(c, 'r', x + 1, y + 2); }
  function drawPet(c, S, t, pl) {
    const p = E.pet(S); petAt = null; if (!p) return;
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
    stars.forEach(([sx, sy, z]) => px(c, z === 2 ? 'w' : 'g', (((sx - t * (z + 1) * 2) % W) + W) % W, sy));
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
  // ---- Station, Crew: the rec room. It fills the whole picture, however wide. Some of this station's crew hang out
  // here (never all of them): on the couch and the beanbag in front of the TV, at the bar, round the pool table, at the
  // card table, on the window seat looking down at the planet, chatting, or at the arcade. Every so often a new bunch
  // drifts in. The pet wanders the floor (tap it to collect its finds, as inside). The still parts are drawn once into
  // two layers (the room behind everyone, and the furniture in front of the ones sitting down) and reused each frame.
  const REC_SEG = 45; // seconds before a new bunch drifts in
  let recPet = null, recCache = null;
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  // where everything goes: the room is laid out across DW (the picture's width, 160 to 300); past 300 the walls and
  // floor run on with an aquarium, a vending machine and plants
  function recGeo(pad, cw, h) {
    const L = -pad, R = cw - pad, DW = clampN(cw, 160, 300), a = Math.round(80 - DW / 2), b = Math.round(80 + DW / 2);
    const hw = Math.round(clampN(DW * 0.25, 36, 64)), wl = 80 - hw, wr = 80 + hw;
    const tvL = a + 4, tvR = wl - 6, tvW = tvR - tvL, barL = wr + 6, barR = b - 2;
    const stools = []; for (let x = barL + 3; x <= barR - 7 && stools.length < 3; x += 11) stools.push(x);
    const cabs = DW >= 200 ? [b - 15, b - 30] : [b - 15], juke = DW >= 230 ? a + 54 : null, cardX = a + 27;
    const aq = a - L >= 28 ? a - 24 : null, vend = R - b >= 22 ? b + 3 : null;
    const tv = [tvL + 4, tvL + Math.round(tvW / 2) - 2, tvR - 8].map(x => ({ k: 'tv', x, y: 136, f: 0 }));
    const bar = stools.map((x, i) => ({ k: 'bar', x, y: 150, f: i % 2 ? -1 : 1 }));
    const pool = [{ k: 'pool', x: 39, y: 165, f: 1 }, { k: 'pool', x: 116, y: 165, f: -1 }];
    const chat = [{ k: 'chat', x: 72, y: 187, f: 1 }, { k: 'chat', x: 83, y: 187, f: -1 }];
    const cards = [{ k: 'cards', x: cardX - 18, y: 187, f: 1 }, { k: 'cards', x: cardX + 13, y: 187, f: -1 }];
    const view = [{ k: 'view', x: 66, y: 116, f: 0 }, { k: 'view', x: 89, y: 116, f: 0 }];
    const arcade = { k: 'arcade', x: cabs[cabs.length - 1] - 7, y: 187, f: 1 };
    const spots = [tv[0], bar[0], pool[0], pool[1], chat[0], chat[1], cards[0], cards[1], view[0], bar[1], arcade, tv[1], bar[2], view[1], tv[2]].filter(Boolean);
    return { L, R, h, DW, a, b, hw, wl, wr, tvL, tvR, tvW, barL, barR, stools, cabs, juke, cardX, aq, vend, spots };
  }
  // a potted plant standing on the floor at y; x is the pot's left edge
  function recPlant(g, x, y, big, narrow = false) {
    px(g, 'k', x - 1, y - 9, 10, 9); px(g, '#5a3a5a', x, y - 8, 8, 8); px(g, '#7a4a7a', x, y - 8, 8, 1); px(g, '#3a2a44', x, y - 2, 8, 2);
    const cx = x + 3, by = y - 9, n = big ? 7 : 5, len = big ? 20 : 11;
    for (let k = 0; k < n; k++) {
      const ang = -Math.PI / 2 + (k - (n - 1) / 2) * (narrow ? 0.24 : big ? 0.38 : 0.5);
      for (let s = 0; s < len; s++) {
        const q = s / len, xx = cx + Math.cos(ang) * s * 0.9, yy = by + Math.sin(ang) * s + q * q * len * 0.55;
        px(g, k % 2 ? '#2a8a44' : 'l', xx, yy, 2, 1); if (s > 3 && s % 3 === 0) px(g, 'L', xx + (k < n / 2 ? -1 : 2), yy - 1);
      }
    }
  }
  function recBack(g, G) {
    const { L, R, h, a, b, hw, wl, tvL, tvR, tvW, barL, barR, aq, vend } = G, w = R - L;
    // the back wall: bevelled panels with rivets
    px(g, '#181d30', L, 12, w, 106);
    for (let x = Math.floor(L / 24) * 24; x < R; x += 24) for (const [y0, y1] of [[14, 56], [58, 106]]) {
      px(g, '#1e2541', x + 1, y0, 22, y1 - y0); px(g, '#28304f', x + 1, y0, 22, 1); px(g, '#28304f', x + 1, y0, 1, y1 - y0);
      px(g, '#12172a', x + 1, y1 - 1, 22, 1); px(g, '#12172a', x + 22, y0, 1, y1 - y0);
      for (const [rx, ry] of [[3, 2], [19, 2], [3, y1 - y0 - 3], [19, y1 - y0 - 3]]) px(g, '#11152a', x + rx, y0 + ry);
    }
    px(g, '#0f1322', L, 106, w, 12); px(g, '#2a3150', L, 106, w, 1); g.globalAlpha = .5; px(g, '#4fd6e8', L, 108, w, 1); g.globalAlpha = 1; // the skirting and its light strip
    // the ceiling: beams, a pipe run, strip lights
    px(g, '#0d101b', L, 0, w, 12);
    for (let x = Math.floor(L / 32) * 32; x < R; x += 32) { px(g, '#161b2c', x, 0, 5, 12); px(g, '#202740', x, 0, 1, 12); }
    px(g, '#2a3048', L, 3, w, 2); px(g, '#3b4466', L, 3, w, 1); px(g, '#232a40', L, 7, w, 1); px(g, '#1a1f33', L, 11, w, 1);
    for (let x = Math.floor(L / 40) * 40 + 20; x < R; x += 40) { px(g, '#d8f4ff', x - 7, 10, 14, 1); g.globalAlpha = .035; for (let i = 1; i < 6; i++) px(g, '#bfe8ff', x - 7 - i * 3, 11, 14 + i * 6, 10 * i); g.globalAlpha = 1; }
    // the floor: deck plates, a shadow along the wall
    px(g, '#262135', L, 118, w, h - 118);
    for (let y = 118, r = 0; y < h; y += 10, r++) { px(g, '#1e1a2b', L, y, w, 1); px(g, '#2d2840', L, y + 1, w, 1); for (let x = Math.floor(L / 20) * 20 + (r % 2) * 10; x < R; x += 20) px(g, '#1e1a2b', x, y, 1, 10); }
    g.globalAlpha = .35; px(g, 'k', L, 118, w, 3); g.globalAlpha = 1;
    // a rug under the pool table
    px(g, '#341f48', 32, 135, 96, 42); px(g, '#5a3a78', 34, 137, 92, 1); px(g, '#5a3a78', 34, 174, 92, 1); px(g, '#5a3a78', 34, 137, 1, 38); px(g, '#5a3a78', 125, 137, 1, 38);
    for (let x = 38; x < 124; x += 8) for (const y of [140, 171]) { px(g, '#4a2c62', x, y, 3, 1); px(g, '#4a2c62', x + 1, y - 1, 1, 3); }
    // the bay window: a thick frame with bolts and cut top corners, the hole left clear for the view drawn under it
    const ww = 2 * hw, y0 = 18, y1 = 98;
    px(g, 'k', wl - 6, y0 - 6, ww + 12, y1 - y0 + 8); px(g, '#2a3150', wl - 5, y0 - 5, ww + 10, y1 - y0 + 6); px(g, '#3a4466', wl - 5, y0 - 5, ww + 10, 1); px(g, '#1a2036', wl - 2, y0 - 2, ww + 4, y1 - y0 + 3);
    for (let x = wl; x < wl + ww; x += 8) px(g, '#56608a', x, y0 - 4);
    for (let y = y0 + 6; y < y1; y += 8) { px(g, '#56608a', wl - 4, y); px(g, '#56608a', wl + ww + 3, y); }
    const sL = 80 - Math.round(hw / 3), sR = 80 + Math.round(hw / 3);
    for (let y = y0; y < y1; y++) {
      const i = Math.max(0, 10 - (y - y0)); g.clearRect(wl + i, y, ww - 2 * i, 1);
      if (i) { px(g, '#56608a', wl + i - 1, y); px(g, '#56608a', wl + ww - i, y); }
      g.globalAlpha = .2; px(g, '#000814', wl + i, y, sL - wl - i, 1); px(g, '#000814', sR, y, wl + ww - i - sR, 1); g.globalAlpha = 1; // the side panes, angled away
    }
    for (const sx of [sL - 1, sR - 1]) { px(g, 'k', sx - 1, y0, 4, y1 - y0); px(g, '#3a4466', sx, y0, 2, y1 - y0); px(g, '#56608a', sx, y0, 1, y1 - y0); }
    px(g, 'k', wl - 7, y1, ww + 14, 4); px(g, '#3a4466', wl - 6, y1, ww + 12, 3); px(g, '#6b7387', wl - 6, y1, ww + 12, 1); // the sill
    for (let x = wl; x < wl + ww; x += 10) px(g, '#4fd6e8', x + 4, y1 + 2);
    // the window seat: cushions on a padded bench
    const bL = wl + 2, bW = ww - 4;
    px(g, 'k', bL - 1, 110, bW + 2, 8); px(g, '#232a46', bL, 114, bW, 4); for (let x = bL + 3; x < bL + bW - 3; x += 6) px(g, '#1a2036', x, 115, 3, 2);
    for (let x = bL; x < bL + bW; x += 12) { const cw2 = Math.min(11, bL + bW - x); px(g, '#3a5a8a', x, 111, cw2, 3); px(g, '#5a7aaa', x, 111, cw2, 1); }
    // the TV: a big wall screen above a media console with speakers and a games console
    px(g, 'k', tvL - 1, 63, tvW + 2, 36); px(g, '#2a3150', tvL, 64, tvW, 34); px(g, '#3a4466', tvL, 64, tvW, 1);
    g.globalAlpha = .35; px(g, '#4fd6e8', tvL - 2, 62, tvW + 4, 1); px(g, '#4fd6e8', tvL - 2, 99, tvW + 4, 1); g.globalAlpha = 1;
    px(g, 'k', tvL, 105, tvW, 14); px(g, '#221e33', tvL + 1, 106, tvW - 2, 12); px(g, '#2e2a44', tvL + 1, 106, tvW - 2, 1); px(g, '#16131f', tvL + 2, 118, 2, 1); px(g, '#16131f', tvR - 4, 118, 2, 1);
    for (let x = tvL + 4; x + 7 <= tvR - 4; x += 9) { px(g, '#16131f', x, 109, 7, 7); px(g, '#3a3450', x + 3, 112); }
    for (const sx of [tvL + 1, tvR - 5]) { px(g, 'k', sx, 99, 4, 6); px(g, '#141826', sx, 100, 4, 5); px(g, '#2a3048', sx + 1, 101, 2, 2); }
    const cx = tvL + Math.round(tvW / 2); px(g, '#0b0d1a', cx - 4, 101, 8, 3); px(g, '#3b4466', cx - 4, 101, 8, 1);
    const sx0 = cx - 19; px(g, 'k', sx0, 42, 38, 12); px(g, '#2a3150', sx0, 42, 38, 1); // the sign's backing
    // the back bar: a lit glass panel with shelves of bottles
    const bw = barR - barL;
    px(g, 'k', barL - 2, 24, bw + 4, 95); px(g, '#3a4466', barL - 1, 25, bw + 2, 93);
    for (let y = 26; y < 92; y++) px(g, `rgb(${14 + (y - 26) * 0.25 | 0},${36 + (y - 26) * 0.55 | 0},${50 + (y - 26) * 0.6 | 0})`, barL, y, bw, 1);
    const BOT = ['#3fbf5a', '#e2453c', '#ffd34d', '#4fd6e8', '#9b5cff', '#f08a24', '#c9d1e0', '#b5733f'];
    for (const sy of [48, 68, 88]) {
      for (let x = barL + 2, i = 0; ; i++) {
        const hh = hash(sy * 131 + i * 17), bwid = hh % 3 ? 2 : 3, tall = 5 + (hh >> 4) % 6, col = BOT[(hh >> 9) % BOT.length];
        if (x + bwid > barR - 2) break;
        px(g, col, x, sy - tall, bwid, tall); px(g, col, x + (bwid > 2 ? 1 : 0), sy - tall - 2, 1, 2); px(g, 'k', x + (bwid > 2 ? 1 : 0), sy - tall - 3);
        if (tall > 7) px(g, '#e8e0c8', x, sy - Math.round(tall / 2) - 1, bwid, 2);
        g.globalAlpha = .4; px(g, '#ffffff', x, sy - tall + 1, 1, tall - 2); g.globalAlpha = 1;
        x += bwid + 1 + (hh >> 12) % 2;
      }
      px(g, '#bfe8ff', barL, sy, bw, 1); px(g, '#2a4a5a', barL, sy + 1, bw, 1); g.globalAlpha = .2; px(g, '#bfe8ff', barL, sy + 2, bw, 4); g.globalAlpha = 1;
    }
    // the cabinet under the last shelf: two rows of drawers with handles, on a kick plate down to the floor
    px(g, 'k', barL - 1, 92, bw + 2, 1); px(g, '#2a1d30', barL, 93, bw, 24); px(g, '#16101c', barL, 116, bw, 2);
    const nd = Math.max(1, Math.round(bw / 14)), dw = bw / nd;
    for (let r = 0; r < 2; r++) for (let i = 0; i < nd; i++) {
      const dx = Math.round(barL + i * dw) + 1, dy = 94 + r * 11, w2 = Math.round(dw) - 2;
      px(g, '#3a2a48', dx, dy, w2, 9); px(g, '#4a3a5a', dx, dy, w2, 1); px(g, '#22182a', dx, dy + 8, w2, 1);
      px(g, '#c9d1e0', dx + Math.floor(w2 / 2) - 2, dy + 4, 4, 1);
    }
    const bx0 = Math.round((barL + barR) / 2) - 13; px(g, 'k', bx0, 12, 26, 11); px(g, '#2a3150', bx0, 12, 26, 1);
    // past the room's own width: an aquarium on the left, a vending machine on the right, plants along the walls
    if (aq !== null) {
      px(g, '#221e33', aq, 102, 20, 16); px(g, '#2e2a44', aq, 102, 20, 1); px(g, 'k', aq - 1, 77, 22, 26); px(g, '#3a4466', aq - 1, 76, 22, 2);
      px(g, '#0e2a50', aq, 78, 20, 24); px(g, '#d8b070', aq, 98, 20, 4); px(g, '#b5733f', aq + 3, 97, 5, 2);
      for (const [wx, wh] of [[2, 9], [5, 6], [14, 11], [17, 7]]) for (let j = 0; j < wh; j++) px(g, j % 2 ? 'l' : '#2a8a44', aq + wx + (j % 3 === 0 ? 1 : 0), 98 - j);
      g.globalAlpha = .25; px(g, '#4fd6e8', aq, 78, 20, 2); g.globalAlpha = 1;
    }
    for (let x = (aq !== null ? aq - 22 : a - 14); x > L - 6; x -= 36) recPlant(g, x, 118, true);
    if (vend !== null) {
      px(g, 'k', vend - 1, 95, 18, 23); px(g, '#2a3a6a', vend, 96, 16, 22); px(g, '#e2453c', vend + 1, 97, 14, 2);
      px(g, '#bfe8ff', vend + 2, 100, 9, 12); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) px(g, ['r', 'y', 'l', 'p', 'o', 'c'][(r * 3 + k) % 6], vend + 3 + k * 3, 101 + r * 4, 2, 2);
      px(g, '#141826', vend + 12, 100, 3, 8); px(g, 'L', vend + 13, 101); px(g, 'k', vend + 2, 113, 9, 3);
    }
    for (let x = (vend !== null ? vend + 24 : b + 6); x < R - 4; x += 36) recPlant(g, x, 118, true);
    recPlant(g, wl + 1, 118, true, true); recPlant(g, wl + ww - 9, 118, true, true); // either end of the window seat
  }
  function recMid(g, G) {
    const { a, b, tvL, tvR, barL, stools, cabs, juke, cardX } = G;
    // the couch, its back towards us
    const x0 = tvL - 2, x1 = tvR + 2, w = x1 - x0;
    px(g, 'k', x0 + 1, 128, w - 2, 15); px(g, '#6a2e3a', x0 + 2, 129, w - 4, 12); px(g, '#8c3a4a', x0 + 2, 129, w - 4, 2); px(g, '#7a3446', x0 + 2, 131, w - 4, 1);
    for (let x = x0 + 6; x < x1 - 5; x += 7) { px(g, '#4e2230', x, 134); px(g, '#4e2230', x + 3, 137); } // buttoned back
    px(g, '#4a1e28', x0 + 2, 139, w - 4, 2);
    for (const ax of [x0 - 1, x1 - 4]) { px(g, 'k', ax, 130, 5, 13); px(g, '#7a3446', ax + 1, 131, 3, 11); px(g, '#9a4a5a', ax + 1, 131, 3, 1); }
    px(g, 'k', x0 + 1, 143, 2, 2); px(g, 'k', x1 - 3, 143, 2, 2);
   
    // a side table with a lava lamp on it
    const st = x1 + 3; px(g, 'k', st, 134, 8, 2); px(g, '#4a2c1c', st, 134, 8, 1); px(g, '#3a2214', st + 3, 136, 2, 7); px(g, '#3a2214', st + 1, 142, 6, 1);
    px(g, 'G', st + 2, 132, 4, 2); px(g, 'G', st + 3, 123, 2, 1);
    // the pet's bed by the couch: a round padded rim with a soft cushion in the dip
    const bb = a + 6; px(g, 'k', bb, 158, 13, 7); px(g, 'k', bb - 1, 159, 15, 5);
    px(g, '#c0503c', bb, 159, 13, 4); px(g, '#e2704a', bb, 159, 13, 1); px(g, '#8c3a2a', bb + 1, 162, 11, 1);
    px(g, '#e8c8a0', bb + 2, 159, 9, 2); px(g, '#f4dcbc', bb + 3, 159, 7, 1);
    // the pool table: wooden rails, pockets, green felt
    px(g, 'k', 47, 140, 66, 24); px(g, '#5a3420', 48, 141, 64, 22); px(g, '#7a4a32', 48, 141, 64, 1); px(g, '#1f6a3a', 51, 144, 58, 15); px(g, '#257a44', 55, 146, 50, 11);
    for (const [qx, qy] of [[51, 144], [107, 144], [79, 144], [51, 157], [107, 157], [79, 157]]) px(g, 'k', qx, qy, 2, 2);
    px(g, '#4a2c1c', 48, 163, 64, 3); px(g, '#3a2214', 50, 166, 4, 5); px(g, '#3a2214', 106, 166, 4, 5); px(g, 'k', 50, 171, 4, 1); px(g, 'k', 106, 171, 4, 1);
    // the card table and its two chairs
    px(g, '#3a2214', cardX - 21, 175, 1, 12); px(g, '#4a2c1c', cardX - 20, 181, 7, 2); px(g, 'k', cardX - 20, 183, 1, 4); px(g, 'k', cardX - 14, 183, 1, 4);
    px(g, '#3a2214', cardX + 20, 175, 1, 12); px(g, '#4a2c1c', cardX + 13, 181, 7, 2); px(g, 'k', cardX + 13, 183, 1, 4); px(g, 'k', cardX + 19, 183, 1, 4);
    px(g, 'k', cardX - 12, 177, 25, 5); px(g, '#1f4a6a', cardX - 11, 178, 23, 2); px(g, '#4a2c1c', cardX - 11, 180, 23, 1); px(g, 'G', cardX - 1, 182, 3, 4); px(g, 'G', cardX - 5, 186, 11, 1);
    px(g, 'r', cardX + 6, 176, 2, 2); px(g, 'y', cardX + 6, 175, 2, 1); px(g, 'c', cardX - 8, 176, 2, 2); // chips
    // the arcade cabinets, and a jukebox when there is room
    cabs.forEach((x, i) => {
      const col = ['#3a2a6a', '#6a2a3a'][i % 2];
      px(g, 'k', x - 1, 165, 14, 23); px(g, col, x, 166, 12, 21); px(g, 'k', x + 2, 170, 8, 7); px(g, '#2a3048', x, 178, 12, 2); px(g, '#3b4466', x, 178, 12, 1);
      px(g, 'k', x + 2, 176, 1, 2); px(g, 'r', x + 2, 175); px(g, 'y', x + 7, 178); px(g, 'c', x + 9, 178); px(g, 'k', x + 4, 181, 4, 4); px(g, 'o', x + 5, 182, 2, 1);
      px(g, '#ffffff22', x, 166, 1, 21);
    });
    if (juke !== null) {
      const x = juke; px(g, 'k', x, 168, 12, 20); px(g, 'k', x + 1, 167, 10, 1); px(g, '#6a2e3a', x + 1, 169, 10, 18); px(g, '#e8c070', x + 3, 171, 6, 5); px(g, '#2a1d14', x + 3, 178, 6, 6);
      for (let i = 0; i < 3; i++) px(g, '#b5733f', x + 4, 179 + i * 2, 4, 1);
    }
    // the bar counter: polished top, panelled front with a light strip, a foot rail, and stools
    const c0 = barL - 4, cwid = b - c0;
    px(g, 'k', c0 - 1, 132, cwid + 1, 18); px(g, '#4a5068', c0, 133, cwid, 4); px(g, '#5a6280', c0, 133, cwid, 1); px(g, '#c9d1e0', c0, 137, cwid, 1); px(g, '#6b7387', c0, 138, cwid, 1); px(g, '#2a1d30', c0, 139, cwid, 9);
    for (let x = c0 + 3; x < b - 2; x += 6) { px(g, '#3a2a48', x, 141, 4, 5); px(g, '#22182a', x + 4, 141, 1, 5); }
    px(g, 'G', c0, 146, cwid, 1);
    g.globalAlpha = .75; px(g, '#ff5fd2', c0, 139, cwid, 1); g.globalAlpha = .3; px(g, '#4fd6e8', c0 - 2, 149, cwid + 2, 2); g.globalAlpha = 1;
    for (const x of stools) { px(g, 'k', x - 1, 144, 7, 3); px(g, '#c04070', x, 144, 5, 2); px(g, 'G', x + 2, 147, 1, 6); px(g, 'g', x, 153, 5, 1); }
    for (let i = 0; i < 4; i++) { const gx = c0 + 4 + ((hash(i * 7 + 3) % Math.max(1, cwid - 8))); px(g, '#bfe8ff99', gx, 130, 2, 4); px(g, ['r', 'y', 'L', 'p'][i], gx, 132, 2, 2); }
    // a little plant at the front corner
    recPlant(g, 103, 189, false);
    // a holo-table in the middle of the room
    px(g, 'k', 71, 127, 18, 4); px(g, '#3a4466', 72, 127, 16, 2); px(g, '#56608a', 72, 127, 16, 1); px(g, '#4fd6e8', 78, 127, 4, 1); px(g, 'G', 78, 131, 4, 7); px(g, 'g', 74, 138, 12, 1);
  }
  function recLayers(pad, cw, h) {
    const key = pad + ',' + cw + ',' + h;
    if (recCache && recCache.key === key) return recCache;
    const G = recGeo(pad, cw, h), mk = fn => { const o = document.createElement('canvas'); o.width = cw; o.height = h; const g = o.getContext('2d'); g.translate(pad, 0); fn(g, G); return o; };
    return (recCache = { key, G, back: mk(recBack), mid: mk(recMid) });
  }
  // the view out of the bay window: stars, a nebula, a moon, the odd ship going by, and the planet turning below, in the
  // colours of the planet the station is over (its look comes from the outside picture)
  function recWindow(c, G, t, S) {
    const at = S ? S.at : 2, L = (typeof Scene !== 'undefined' && Scene.look) ? Scene.look(at) : null;
    const sea = L ? L.bands[1] : '#1d4f8a', lnd = L ? L.bands[0] : '#3f8f4a', hi = L ? (L.cracks || L.bands[2]) : '#8a7a4a', cloud = L ? (L.clouds || L.storm) : '#e8f0ff', rim = L ? L.limb : '#8fe8ff', glow = L ? L.limb : '#4fd6e8';
    const dots = L ? (L.lava ? L.lava[1] : L.clouds ? 'y' : null) : 'y'; // city lights on the green worlds, glowing lava on the hot ones
    const x0 = G.wl, ww = 2 * G.hw, y0 = 18, y1 = 98;
    px(c, '#04050f', x0, y0, ww, y1 - y0);
    c.globalAlpha = .22; px(c, '#4d2a8a', x0 + ww * .1, 24, ww * .3, 12); px(c, '#4d2a8a', x0 + ww * .17, 20, ww * .16, 22); px(c, '#173a7a', x0 + ww * .55, 30, ww * .32, 9); px(c, '#173a7a', x0 + ww * .62, 26, ww * .14, 17); c.globalAlpha = 1;
    for (let i = 0; i < 50; i++) { const hh = hash(i * 977 + 13), big = i % 9 === 0; px(c, big ? (blink(t, .6, i) ? 'W' : 'w') : i % 3 ? 'g' : 'w', x0 + hh % ww, y0 + (hh >>> 10) % 58); }
    const mx = x0 + ww - 20, my = 32;
    for (let dy = -4; dy <= 4; dy++) { const r = Math.round(Math.sqrt(20.25 - dy * dy)); px(c, '#8a93a8', mx - r, my + dy, r * 2 + 1, 1); px(c, '#c9d1e0', mx - r, my + dy, Math.max(1, r), 1); }
    px(c, '#6b7387', mx - 2, my - 1, 2, 2); px(c, '#6b7387', mx + 2, my + 2);
    const k = Math.floor(t / 19), p = (t % 19) / 7;
    if (p < 1) {
      const dir = k % 2 ? -1 : 1, sx = Math.round(dir > 0 ? x0 - 8 + p * (ww + 16) : x0 + ww + 8 - p * (ww + 16)), sy = 30 + (k % 3) * 9;
      c.globalAlpha = .5; px(c, 'o', dir > 0 ? sx - 8 : sx + 5, sy + 1, 8, 1); c.globalAlpha = 1;
      px(c, 'G', sx, sy, 5, 3); px(c, 'w', sx + 1, sy, 3, 1); px(c, 'y', dir > 0 ? sx - 1 : sx + 5, sy + 1); px(c, 'c', dir > 0 ? sx + 4 : sx, sy + 1);
    }
    // the planet itself: the very one from the outside picture, its top scaled to fill the bottom of the window
    const pic = typeof Scene !== 'undefined' && Scene.planetPic ? Scene.planetPic(S, t) : null;
    if (pic && pic.c) {
      const sy = pic.y - pic.r - (pic.ring ? 22 : 6), avail = pic.c.height - sy, k = Math.min(1, (pic.ring ? 44 : 34) / avail), sw = ww / k; // as much of it as the outside picture shows, filling the bottom of the window
      c.imageSmoothingEnabled = false; c.drawImage(pic.c, pic.x - sw / 2, sy, sw, avail, x0, y1 - Math.round(avail * k), ww, Math.round(avail * k));
      return;
    }
    const Rp = Math.round(G.hw * 1.9), cy = y1 - 26 + Rp, cx = 80;
    for (let y = y1 - 31; y < y1; y++) { const d = y - cy, g2 = (Rp + 4) ** 2 - d * d; if (g2 <= 0) continue; const gx = Math.sqrt(g2), xa = Math.max(x0, Math.round(cx - gx)), xb = Math.min(x0 + ww, Math.round(cx + gx)); c.globalAlpha = .16; px(c, glow, xa, y, xb - xa, 1); c.globalAlpha = 1; }
    const land = (x, y) => { const u = x + t * 1.2; return Math.sin(u * .09 + y * .21) + Math.sin(u * .037 - y * .13 + 1.7) * .9; };
    for (let y = y1 - 26; y < y1; y++) {
      const d = y - cy, hc = Math.sqrt(Math.max(0, Rp * Rp - d * d)), xa = Math.max(x0, Math.round(cx - hc)), xb = Math.min(x0 + ww, Math.round(cx + hc)), xn = Math.round(cx + hc * .3);
      if (xb <= xa) continue;
      px(c, sea, xa, y, xb - xa, 1);
      for (let x = xa; x < xb; x += 2) {
        const n = land(x, y), v = x + t * 2.4, m = Math.sin(v * .12 + y * .5) + Math.sin(v * .045 - y * .31 + .6), wd = Math.min(2, xb - x);
        if (n > .55) px(c, n > 1.3 ? hi : lnd, x, y, wd, 1);
        if (L && L.lava && n > 1.25) px(c, L.lava[0], x, y, wd, 1);
        if (m > 1.15) { c.globalAlpha = .85; px(c, cloud, x, y, wd, 1); c.globalAlpha = 1; }
      }
      const nx = Math.max(xa, xn); c.globalAlpha = .55; px(c, '#04050f', nx, y, xb - nx, 1); c.globalAlpha = 1;
      if (dots) for (let x = nx; x < xb; x += 2) if (land(x, y) > .7 && hash(x * 31 + y * 977) % 5 === 0) px(c, dots, x, y);
      if (cx - hc >= x0) px(c, rim, xa, y);
      if (y === y1 - 26) px(c, rim, xa, y, xb - xa, 1);
    }
  }
  // what is on the TV: four channels in turn, with a flicker of static between them
  function recTV(c, x0, y0, w, h, t) {
    const ch = Math.floor(t / 7) % 4, f = Math.floor(t * 8);
    if (ch === 0) { // a space race
      px(c, '#0a1030', x0, y0, w, h);
      for (let i = 0; i < 10; i++) px(c, i % 3 ? 'g' : 'W', x0 + (((i * 17 - f * 2) % w) + w) % w, y0 + (i * 11) % h);
      [['r', 0], ['c', 1]].forEach(([col, k]) => { const sx = x0 + Math.round(w * (.35 + .22 * Math.sin(t * (1.3 + k) + k * 2))), sy = y0 + 8 + k * 11 + Math.round(Math.sin(t * 2 + k) * 2); px(c, 'o', sx - 5, sy + 1, 5, 1); px(c, col, sx, sy, 5, 3); px(c, 'W', sx + 3, sy + 1); });
    } else if (ch === 1) { // a ball game
      px(c, '#1f6a3a', x0, y0, w, h); for (let x = x0; x < x0 + w; x += 8) px(c, '#257a44', x, y0, 4, h);
      px(c, '#ffffff66', x0 + (w >> 1), y0, 1, h);
      const q = (t * .9) % 2, bx = x0 + 3 + Math.round((q < 1 ? q : 2 - q) * (w - 8)), by = y0 + 3 + Math.round(Math.abs(Math.sin(t * 3)) * (h - 9));
      px(c, 'y', x0 + 1, clampN(by - 3, y0, y0 + h - 7), 2, 7); px(c, 'r', x0 + w - 3, clampN(by - 2, y0, y0 + h - 7), 2, 7); px(c, 'W', bx, by, 2, 2);
    } else if (ch === 2) { // a cartoon
      px(c, '#f0b04a', x0, y0, w, h); px(c, '#7ac05a', x0, y0 + h - 6, w, 6); px(c, 'y', x0 + w - 8, y0 + 3, 5, 5);
      const bx = x0 + (w >> 1) - 4 + Math.round(Math.sin(t * 1.5) * (w / 2 - 8)), by = y0 + h - 14 - Math.round(Math.abs(Math.sin(t * 4)) * 6);
      px(c, 'p', bx, by, 8, 8); px(c, 'P', bx, by + 7, 8, 1); px(c, 'W', bx + 1, by + 2, 3, 3); px(c, 'W', bx + 4, by + 2, 3, 3); px(c, 'k', bx + 2, by + 3); px(c, 'k', bx + 5, by + 3); px(c, 'r', bx + 2, by + 6, 4, 1);
    } else { // the news
      px(c, '#16407a', x0, y0, w, h); px(c, '#2a6fdb', x0, y0, w, 3);
      px(c, 'h', x0 + 6, y0 + 7, 5, 2); px(c, 'f', x0 + 6, y0 + 9, 5, 4); px(c, 'k', x0 + 4, y0 + 13, 9, 6); px(c, 'W', x0 + 8, y0 + 13, 1, 3);
      px(c, '#0b0d1a', x0, y0 + h - 11, Math.round(w * .55), 5); px(c, '#4fd6e8', x0 + w - 15, y0 + 6, 12, 9); px(c, 'n', x0 + w - 12, y0 + 9, 6, 6);
      px(c, 'y', x0, y0 + h - 5, w, 4); for (let i = 0; i < 6; i++) px(c, 'k', x0 + (((i * 9 - f) % w) + w) % w, y0 + h - 4, 4, 2);
    }
    c.globalAlpha = .12; for (let y = y0; y < y0 + h; y += 2) px(c, 'k', x0, y, w, 1); c.globalAlpha = 1;
    if (t % 7 < .2) { c.globalAlpha = .7; for (let y = y0; y < y0 + h; y++) px(c, (y + f) % 3 ? 'g' : 'w', x0, y, w, 1); c.globalAlpha = 1; }
  }
  function neon(c, s, x, y, col, on) {
    if (on) { c.globalAlpha = .22; px(c, col, x - 2, y - 2, textWidth(s) + 4, 9); c.globalAlpha = 1; }
    drawText(c, s, x, y, on ? col : '#3a2a40', null);
  }
  // a crew member, 5 wide and 12 tall, feet at y
  function hangout(c, x, y, cm, f, kind, t, k) {
    const suit = PAL[ROLE_COL[cm.role]] || PAL.b, skin = cm.skin || PAL.f, hair = cm.hair || PAL.h, top = y - 12;
    if (f === 0) { px(c, hair, x, top + 2, 5, 4); px(c, hair, x + 1, top + 1, 3, 1); px(c, skin, x - 1, top + 4, 1, 1); px(c, suit, x - 1, top + 6, 7, 5); px(c, '#00000033', x - 1, top + 10, 7, 1); return; } // seen from behind, sitting down
    const bob = kind === 'chat' && Math.floor(t * 3 + k) % 4 === 0 ? 1 : 0;
    px(c, hair, x, top + bob, 5, 2); px(c, skin, x, top + 2 + bob, 5, 3); px(c, hair, f > 0 ? x : x + 4, top + 2 + bob, 1, 2);
    px(c, 'k', f > 0 ? x + 3 : x + 1, top + 3 + bob); // eye
    px(c, suit, x, top + 5, 5, 4); px(c, '#00000033', x, top + 8, 5, 1); px(c, '#ffffff33', x, top + 5, 5, 1);
    px(c, 'm', x + 1, top + 9, 1, 2); px(c, 'm', x + 3, top + 9, 1, 2); px(c, 'k', x, y - 1, 2, 1); px(c, 'k', x + 3, y - 1, 2, 1); // legs and boots
    const hx = f > 0 ? x + 5 : x - 1; // the hand in front
    if (kind === 'bar') { const up = Math.sin(t * 0.7 + k * 2) > 0.55; px(c, skin, hx, top + (up ? 3 : 6)); px(c, 'y', f > 0 ? hx + 1 : hx - 1, top + (up ? 1 : 4), 1, 3); px(c, 'W', f > 0 ? hx + 1 : hx - 1, top + (up ? 1 : 4)); }
    else if (kind === 'pool') { const pull = Math.max(0, Math.sin(t * 1.6 + k)) * 3; px(c, skin, hx, top + 6); for (let i = 0; i < 14; i++) px(c, i < 3 ? 'n' : 'N', f > 0 ? hx - 2 + i - pull : hx + 2 - i + pull, top + 6 + Math.round(i * 0.15)); }
    else if (kind === 'chat') { const wave = Math.floor(t * 2 + k) % 3; px(c, skin, hx, top + 4 + wave); }
    else if (kind === 'arcade') { px(c, skin, hx, top + 6 + (Math.floor(t * 8 + k) % 2)); }
    else if (kind === 'point') { const up = Math.sin(t * 0.8 + k * 1.7) > -0.2; if (up) { px(c, suit, hx, top + 5); px(c, suit, f > 0 ? hx + 1 : hx - 1, top + 4); px(c, skin, f > 0 ? hx + 2 : hx - 2, top + 3); } else px(c, skin, hx, top + 7); } // an arm out, pointing up at something
    else if (kind === 'cards') { px(c, skin, hx, top + 6); px(c, 'W', f > 0 ? hx : hx - 1, top + 4, 2, 2); px(c, 'r', f > 0 ? hx : hx - 1, top + 4); }
  }
  function drawRec(c, S, t, pad = 0, cw = W, h = H) {
    const { G, back, mid } = recLayers(pad, cw, h), { L, a, b, tvL, tvR, tvW, barL, barR, stools, cabs, juke, cardX, aq, spots } = G;
    recWindow(c, G, t, S);
    c.drawImage(back, L, 0);
    // glare on the glass
    c.globalAlpha = .05; for (let i = 0; i < 30; i++) { px(c, 'W', G.wl + 14 + i, 62 - i, 4, 1); px(c, 'W', G.wr - 40 + i, 78 - i, 2, 1); } c.globalAlpha = 1;
    // the signs, the TV and its glow, the games console light
    const scx = tvL + Math.round(tvW / 2); neon(c, 'REC ROOM', scx - 16, 45, '#ff5fd2', Math.floor(t * 3) % 23 !== 0);
    const bx0 = Math.round((barL + barR) / 2) - 13; neon(c, 'BAR', bx0 + 3, 15, '#4fd6e8', Math.floor(t * 2.3) % 31 !== 5);
    px(c, 'y', bx0 + 18, 15, 5, 1); px(c, 'y', bx0 + 19, 16, 3, 1); px(c, 'y', bx0 + 20, 17, 1, 2); px(c, 'y', bx0 + 19, 19, 3, 1); px(c, 'r', bx0 + 22, 14);
    recTV(c, tvL + 2, 66, tvW - 4, 30, t);
    px(c, blink(t, 1.2) ? 'L' : 'l', scx + 2, 102);
    c.globalAlpha = .06 + .03 * Math.sin(t * 7); px(c, '#4fd6e8', tvL - 2, 118, tvW + 4, 14); c.globalAlpha = 1;
    // fish in the aquarium
    if (aq !== null) for (let i = 0; i < 3; i++) { const q = (t * (3 + i) + i * 11) % 32, dir = q < 16 ? 1 : -1, fx = aq + 2 + Math.round(q < 16 ? q : 32 - q), fy = 82 + i * 5 + Math.round(Math.sin(t + i) * 1.5); px(c, ['o', 'p', 'y'][i], fx, fy, 3, 2); px(c, ['o', 'p', 'y'][i], dir > 0 ? fx - 1 : fx + 3, fy); px(c, 'k', dir > 0 ? fx + 2 : fx, fy); }
    if (aq !== null) { const bq = (t * 6) % 22; px(c, '#bfe8ff', aq + 15, 98 - bq); px(c, '#bfe8ff', aq + 16, 101 - ((bq + 9) % 22)); }
    // who is here: a few of this station's crew, a new bunch every REC_SEG seconds
    const here = S.crew.filter(cm => cm.at === S.at), seg = Math.floor(t / REC_SEG);
    const n = here.length <= 3 ? here.length : Math.min(spots.length, Math.ceil(here.length * 0.6));
    const who = here.map(cm => [hash(cm.id * 31 + seg * 7 + S.at), cm]).sort((p, q) => p[0] - q[0]).slice(0, n).map(x => x[1]);
    const fade = Math.min(1, (t % REC_SEG) / 1.2), at = who.map((cm, i) => [spots[i], cm]);
    c.globalAlpha = fade; at.filter(([sp]) => sp.f === 0).forEach(([sp, cm]) => hangout(c, sp.x, sp.y, cm, 0, sp.k, t, cm.id)); c.globalAlpha = 1;
    // the robot bartender, behind the counter, shaking a drink now and then
    const rx = Math.round((barL + barR) / 2) - 4 + Math.round(Math.sin(t * .4) * Math.max(0, (barR - barL) / 2 - 8)), ry = 118 + Math.round(Math.sin(t * 2.2));
    px(c, 'k', rx + 1, ry - 1, 8, 6); px(c, 'G', rx + 2, ry, 6, 5); px(c, 'k', rx + 3, ry + 1, 4, 2); px(c, blink(t, .3) ? 'c' : 'k', rx + 3 + (Math.floor(t) % 3), ry + 2); px(c, 'k', rx + 4, ry - 3, 1, 2); px(c, 'r', rx + 4, ry - 4);
    px(c, 'k', rx, ry + 5, 10, 14); px(c, 'g', rx + 1, ry + 6, 8, 12); px(c, 'G', rx + 1, ry + 6, 8, 1); px(c, blink(t, 1.5, 1) ? 'y' : 'o', rx + 4, ry + 9, 2, 2);
    const shake = t % 9 < 3; if (shake) { const sy = ry + 3 + (Math.floor(t * 12) % 2) * 2; px(c, 'g', rx + 9, ry + 8, 2, 1); px(c, 'G', rx + 10, sy, 2, 5); px(c, 'W', rx + 10, sy, 1, 1); } else { const pol = Math.round(Math.sin(t * 3) * 2); px(c, 'g', rx + 9, ry + 9, 2, 1); px(c, '#bfe8ff', rx + 10 + pol, ry + 7, 2, 3); }
    c.drawImage(mid, L, 0);
    // moving bits on the furniture: the lava lamp, the arcade screens, the jukebox lights, the cards and the pool balls
    const st = tvR + 5, lq = (t * 1.5) % 8; px(c, '#5a1f4a', st + 2, 124, 4, 8); px(c, 'o', st + 3, 124 + Math.round(lq < 4 ? lq : 8 - lq), 2, 2); px(c, 'r', st + 2, 130, 4, 1);
    c.globalAlpha = .1; px(c, 'o', st - 3, 119, 14, 16); c.globalAlpha = 1;
    cabs.forEach((x, i) => {
      px(c, ['#ff5fd2', '#4fd6e8'][i % 2], x + 1, 167, 10, 2); const q = Math.floor(t * 4 + i * 3) % 6;
      px(c, '#070816', x + 3, 171, 6, 5); px(c, 'L', x + 3 + q % 5, 171, 1, 1); px(c, 'L', x + 4 + (q + 2) % 4, 172, 1, 1); px(c, 'y', x + 5, 175); px(c, 'r', x + 3 + (5 - q % 6), 173);
    });
    if (juke !== null) for (let i = 0; i < 5; i++) px(c, ['r', 'y', 'L', 'c', 'p'][(i + Math.floor(t * 4)) % 5], juke + 1 + i * 2, 169, 2, 1);
    if (juke !== null) { const nq = (t * 1.3) % 3; c.globalAlpha = 1 - nq / 3; px(c, 'y', juke + 9 + nq * 2, 164 - nq * 4); px(c, 'y', juke + 10 + nq * 2, 162 - nq * 4, 1, 3); c.globalAlpha = 1; }
    if (at.some(([sp]) => sp.k === 'cards')) { const q = (t % 2.4) / 2.4, from = Math.floor(t / 2.4) % 2 ? cardX + 10 : cardX - 10; px(c, 'W', Math.round(from + (cardX - 1 - from) * Math.min(1, q * 2)), 178, 2, 1); px(c, 'W', cardX + 2, 178, 2, 1); px(c, 'r', cardX - 4, 178, 2, 1); }
    // the pool balls roll only while someone is playing, else they sit where the last game left them; they stay on the
    // felt (x 54-103, y 146-155: a 2-pixel ball never reaches the rail). >>> keeps the hash unsigned, so y never goes up
    const playing = at.some(([sp]) => sp.k === 'pool'), shot = playing ? Math.floor(t / 4) : 0, roll = playing ? Math.min(1, (t % 4) / 1.5) : 0;
    for (let i = 0; i < 7; i++) { const h0 = hash(shot * 13 + i), h1 = hash((shot + 1) * 13 + i), bx = 54 + (h0 % 50), by = 146 + (h0 >>> 8) % 10, ex = 54 + (h1 % 50), ey = 146 + (h1 >>> 8) % 10;
      px(c, ['W', 'r', 'y', 'b', 'p', 'k', 'o'][i], Math.round(bx + (ex - bx) * roll), Math.round(by + (ey - by) * roll), 2, 2); }
    c.globalAlpha = .08; px(c, '#ffe8b0', 52, 144, 56, 14); c.globalAlpha = 1; // light on the felt
    // the hologram over the holo-table: a little planet turning
    c.globalAlpha = .1 + .05 * Math.sin(t * 9); px(c, '#4fd6e8', 76, 113, 8, 14); px(c, '#4fd6e8', 74, 113, 12, 10); c.globalAlpha = .75;
    for (let dy = -5; dy <= 5; dy++) { const r = Math.round(Math.sqrt(30.25 - dy * dy)); px(c, '#4fd6e8', 80 - r, 118 + dy); px(c, '#4fd6e8', 80 + r, 118 + dy); }
    for (let i = 0; i < 3; i++) { const o = Math.round(Math.sin(t * 1.4 + i * 2.1) * 5); px(c, '#8fe8ff', 80 + o, 114 + i * 4, 1, 1); px(c, '#8fe8ff', 80 + Math.round(o * .6), 113 + i * 4 + 1); }
    px(c, '#4fd6e8', 75, 118, 11, 1); c.globalAlpha = 1;
    // a cleaning robot doing its rounds
    const cx = 80 + Math.round(Math.sin(t * .23) * 36), cyb = 176; px(c, 'k', cx - 4, cyb - 1, 9, 4); px(c, 'G', cx - 3, cyb - 1, 7, 2); px(c, 'g', cx - 3, cyb + 1, 7, 1); px(c, blink(t, 2) ? 'L' : 'l', cx, cyb - 2);
    // everyone else, back to front
    c.globalAlpha = fade;
    at.filter(([sp]) => sp.f !== 0).sort((p, q) => p[0].y - q[0].y).forEach(([sp, cm]) => hangout(c, sp.x, sp.y, cm, sp.f, sp.k, t, cm.id));
    const chat = at.filter(([sp]) => sp.k === 'chat'); // the chatters take turns talking
    if (chat.length === 2) { const [sp] = chat[Math.floor(t / 2.5) % 2], bx = sp.x - 2, by = sp.y - 21; px(c, 'W', bx, by, 9, 6); px(c, 'W', bx + (sp.f > 0 ? 6 : 2), by + 6); for (let i = 0; i < 3; i++) if (Math.floor(t * 3) % 4 > i) px(c, 'k', bx + 2 + i * 2, by + 3); }
    c.globalAlpha = 1;
    // the pet wanders the front of the room
    recPet = null;
    const p = E.pet(S);
    if (p) {
      const love = t - loveT < 2.5, BX = a + 8, OUT = BX + 12, END = OUT + 18, BED = 155, FLOOR = 159;
      const R = [['sleep', 16], ['wake', 1.2], ['hop', 0.6], ['out', 3.6], ['loop', 2.4], ['look', 1.2], ['back', 3.6], ['up', 0.6], ['turn', 1.6], ['settle', 0.6]];
      let q = t % R.reduce((m, r) => m + r[1], 0), st = R[0][0], f = 0;
      for (const [k, d] of R) { if (q < d) { st = k; f = q / d; break; } q -= d; }
      const e = f * f * (3 - 2 * f), step = Math.floor(t * 6) % 2;
      let x = BX, y = BED, dir = 1, walk = 0, nap = false;
      if (st === 'sleep' || st === 'settle') { y = BED; nap = st === 'sleep' || f > 0.5; }
      else if (st === 'wake') { dir = Math.floor(f * 3) % 2 ? -1 : 1; } // looks about
      else if (st === 'hop') { x = BX + (OUT - BX) * e; y = BED + (FLOOR - BED) * e - Math.sin(f * Math.PI) * 3; }
      else if (st === 'out') { x = OUT + (END - OUT) * e; y = FLOOR; walk = 1; }
      else if (st === 'loop') { const th = f * Math.PI * 2; x = END + Math.sin(th) * 4; y = FLOOR + (1 - Math.cos(th)) * 1.5; dir = Math.cos(th) >= 0 ? 1 : -1; walk = 1; } // a little circle
      else if (st === 'look') { x = END; y = FLOOR; dir = -1; }
      else if (st === 'back') { x = END + (OUT - END) * e; y = FLOOR; dir = -1; walk = 1; }
      else if (st === 'up') { x = OUT + (BX - OUT) * e; y = FLOOR + (BED - FLOOR) * e - Math.sin(f * Math.PI) * 3; dir = -1; }
      else if (st === 'turn') { dir = Math.floor(f * 4) % 2 ? 1 : -1; walk = 1; } // round and round before lying down
      x = Math.round(x); y = Math.round(y);
      critter(c, p.sp, x, y, dir, nap ? 0 : walk ? step : 0, nap);
      if (nap && st === 'sleep') { const z = (t * 1.5) % 3; px(c, 'w', x + 7 + z, y - 1 - z * 2, 2, 1); }
      if (p.box.length) { const by = y - 7 + Math.round(Math.sin(t * 4)); px(c, 'k', x + 3, by - 1, 3, 7); px(c, 'y', x + 4, by, 1, 3); px(c, 'y', x + 4, by + 4); }
      if (love || E.happy(S) && (t % 4) < 0.6) { const k = love ? (t - loveT) : (t % 4); heart(c, x + 3 + Math.sin(k * 5) * 2, y - 4 - k * 4); }
      recPet = { x, y };
    }
    if (!here.length) { px(c, 'k', 30, 120, 100, 12); drawText(c, 'NO CREW HERE YET', 35, 123, '#c9d1e0', null); }
  }
  function hitRec(S, x, y) { return recPet && Math.abs(x - (recPet.x + 4)) <= 8 && y >= recPet.y - 9 && y <= recPet.y + 7 ? 'pet' : null; }

  return { draw, hit, roomIcon, drawRoom, love, petIcon, drawRec, hitRec, hangout, neon };
})();
