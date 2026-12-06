// Scrapyard Orbit - the expedition map (Fleet, Expeditions): fills the big picture. The star chart with your home, the known
// places and the signals (blinking, big enough to tap), fleets flying out and back. Pick a place and the bottom shows its
// fleet as a row of slots with each ship's picture: tap a filled slot to take that ship out, an empty one to add the next ship
// that is home, LAUNCH to send them. With nothing picked the bottom lists the fleets that are out (tap one that is home to
// collect it). Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const ExpMap = (() => {
  const W = 160, H = 200, TOP = 17, MAPB = 142, OUTROWS = 3, LIFT = 10, STRIP = H - 31 - LIFT;
  let L = 4, R = W - 4, hits = [];
  const ROLE_COL = { hauler: '#f08a24', science: '#4fd6e8', gunship: '#e2453c', scout: '#a6f06a' };
  const at = (x, y) => [Math.round(L + 4 + (x / 160) * (R - L - 8)), Math.round(TOP + 4 + (y / 110) * (MAPB - TOP - 8))];
  const HOME = [8, 100];
  const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + '.' : s);
  const durS = sec => sec >= 3600 ? Math.floor(sec / 3600) + 'H' + (Math.floor(sec / 60) % 60 ? ' ' + Math.floor(sec / 60) % 60 + 'M' : '') : sec >= 60 ? Math.ceil(sec / 60) + 'M' : Math.ceil(sec) + 'S';

  // a starfield across the whole width, made once per width
  let bg = null, bgKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'); g.fillStyle = '#070816'; g.fillRect(0, 0, cw, H);
    let r = 12345; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < cw * 1.1; i++) { const x = Math.floor(rnd() * cw), y = Math.floor(rnd() * H), k = rnd(); g.fillStyle = k > .93 ? '#c9d1e0' : k > .7 ? '#3b4252' : '#1d2135'; g.fillRect(x, y, 1, 1); }
    for (let i = 0; i < 5; i++) { const x = rnd() * cw, y = TOP + rnd() * (MAPB - TOP), rr = 14 + rnd() * 20; for (let k = 0; k < 220; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * rr; g.fillStyle = i % 2 ? '#1a1640' : '#141a38'; g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.6), 1, 1); } }
    return bg;
  }
  // a small ship for a fleet slot: Shipyard ships use their own picture, the others a little hull in their role's colour
  const pics = {};
  function shipPic(x) {
    if (x.kind === 'yard') { const k = x.sh.secs.join('.') + x.sh.model + x.sh.id; if (!pics[k]) pics[k] = Scene.yardPic(x.sh); return pics[k]; }
    return null;
  }
  function miniShip(c, role, x, y) {
    const col = ROLE_COL[role] || '#c9d1e0';
    if (role === 'hauler') { px(c, 'k', x - 1, y - 1, 12, 7); px(c, 'G', x, y, 10, 5); px(c, col, x + 1, y + 1, 3, 3); px(c, col, x + 5, y + 1, 3, 3); px(c, 'w', x, y, 10, 1); px(c, 'c', x + 9, y + 2, 1, 1); px(c, 'o', x - 2, y + 2, 1, 1); }
    else if (role === 'science') { px(c, 'k', x, y, 10, 5); px(c, 'w', x + 1, y + 1, 8, 3); px(c, col, x + 3, y - 3, 1, 4); px(c, col, x + 1, y - 4, 5, 1); px(c, 'c', x + 8, y + 2, 1, 1); px(c, 'o', x - 1, y + 2, 1, 1); }
    else if (role === 'gunship') { px(c, 'k', x - 1, y, 12, 5); px(c, 'G', x, y + 1, 9, 3); px(c, col, x + 2, y - 1, 6, 1); px(c, 'w', x + 9, y + 1, 2, 1); px(c, 'w', x + 9, y + 3, 2, 1); px(c, 'o', x - 2, y + 2, 1, 1); }
    else { px(c, 'k', x + 1, y + 1, 9, 3); px(c, col, x + 2, y + 2, 7, 1); px(c, 'w', x + 9, y + 2, 2, 1); px(c, 'o', x, y + 2, 1, 1); }
  }
  function drawShipIn(c, ship, x, y, w, h) {
    const im = shipPic(ship);
    if (im) { const k = Math.min(1, (w - 2) / im.width, (h - 2) / im.height), iw = Math.max(1, Math.round(im.width * k)), ih = Math.max(1, Math.round(im.height * k)); c.imageSmoothingEnabled = false; c.drawImage(im, Math.round(x + (w - iw) / 2), Math.round(y + (h - ih) / 2), iw, ih); }
    else miniShip(c, ship.role, x + Math.round((w - 10) / 2), y + Math.round((h - 5) / 2));
  }
  function button(c, x, y, w, h, txt, on = true) {
    px(c, 'k', x, y, w, h); px(c, on ? 'o' : 'g', x + 1, y + 1, w - 2, h - 2);
    drawText(c, txt, Math.round(x + w / 2 - textWidth(txt) / 2), y + Math.round(h / 2) - 2, on ? '#0b0d1a' : '#8a93a8', null);
  }

  function draw(c, S, t, pad = 0, cw = W) {
    L = -pad + 4; R = W + pad - 4; hits = [];
    c.drawImage(background(pad, cw), -pad, 0);
    const now = Date.now(), pick = expPick && E.site(S, expPick), [hx, hy] = at(...HOME);
    // routes to the picked place, and to every place a fleet is out at
    const route = (x, y, col, step) => { const n = Math.ceil(Math.hypot(x - hx, y - hy) / 2); for (let k = 0; k < n; k++) if ((k + Math.floor(t * 6)) % step === 0) px(c, col, hx + (x - hx) * k / n, hy + (y - hy) * k / n); };
    // the known places: a ringed square, dim and locked until reached
    E.D.dests.forEach(d => {
      const [x, y] = at(d.x, d.y), open = E.destOpen(S, d), out = S.exps.some(e => e.d === d.id), sel = pick && pick.id === d.id;
      if (sel) route(x, y, '#ffd34d', 2);
      const col = !open ? '#3b4252' : out ? '#6b7387' : ['#a6f06a', '#4fd6e8', '#ffd34d', '#f08a24', '#9b5cff'][Math.min(4, Math.floor(d.tier / 2))];
      px(c, 'k', x - 4, y - 4, 9, 9); px(c, col, x - 3, y - 3, 7, 7); px(c, 'k', x - 1, y - 1, 3, 3); if (open && !out) px(c, col, x, y, 1, 1);
      if (sel) { const o = 6 + (blink(t, 2) ? 1 : 0); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(c, '#ffd34d', x + sx * o - (sx > 0 ? 2 : 0), y + sy * o, 3, 1); px(c, '#ffd34d', x + sx * o, y + sy * o - (sy > 0 ? 2 : 0), 1, 3); } }
      if (open && !out) hits.push({ x, y, r: 11, h: { site: d.id } });
    });
    // signals: a big blinking diamond with a glow, in their kind's colour
    E.sigs(S).forEach(g => {
      if (g.until <= now) return;
      const [x, y] = at(g.x, g.y), col = PAL[g.c] || g.c || '#9b5cff', sel = pick && pick.id === g.id, pulse = 0.5 + 0.5 * Math.sin(t * 3 + g.x);
      if (sel) route(x, y, '#ffd34d', 2);
      c.globalAlpha = 0.25 + 0.25 * pulse; for (let r = 7; r >= 5; r--) for (let k = -r; k <= r; k++) { const w = r - Math.abs(k); px(c, col, x - w, y + k, w * 2 + 1, 1); } c.globalAlpha = 1;
      for (let k = -4; k <= 4; k++) { const w = 4 - Math.abs(k); px(c, 'k', x - w - 1, y + k, w * 2 + 3, 1); }
      for (let k = -3; k <= 3; k++) { const w = 3 - Math.abs(k); px(c, col, x - w, y + k, w * 2 + 1, 1); }
      px(c, blink(t, 1.4, g.x) ? 'W' : 'k', x, y, 1, 1);
      if (g.need) { if (g.need.guns) px(c, '#e2453c', x + 4, y - 5, 2, 2); if (g.need.sci) px(c, '#4fd6e8', x + (g.need.guns ? 7 : 4), y - 5, 2, 2); }
      if (sel) { const o = 8 + (blink(t, 2) ? 1 : 0); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(c, '#ffd34d', x + sx * o - (sx > 0 ? 2 : 0), y + sy * o, 3, 1); px(c, '#ffd34d', x + sx * o, y + sy * o - (sy > 0 ? 2 : 0), 1, 3); } }
      hits.push({ x, y, r: 12, h: { site: g.id } });
    });
    // fleets out there: a little ship going out (flame behind) and back
    S.exps.forEach(e => {
      const d = e.x !== undefined ? e : E.D.dests.find(x => x.id === e.d) || { x: 80, y: 50 }, [x1, y1] = at(d.x, d.y);
      route(x1, y1, '#2a3a6a', 3);
      const f = Math.min(1, (now - e.start) / (e.end - e.start)), q = f < .5 ? f * 2 : 2 - f * 2, x = hx + (x1 - hx) * q, y = hy + (y1 - hy) * q;
      px(c, 'k', x - 3, y - 2, 7, 4); px(c, 'w', x - 2, y - 1, 5, 2); px(c, f < .5 ? 'o' : 'y', f < .5 ? x - 4 : x + 3, y - 1, 1, 2);
    });
    // home
    px(c, 'k', hx - 4, hy - 4, 9, 9); px(c, 'G', hx - 3, hy - 3, 7, 7); px(c, 'c', hx - 1, hy - 1, 3, 3);
    if (S.exps.some(e => now >= e.end) && blink(t, 2)) px(c, '#a6f06a', hx - 5, hy - 7, 11, 1);
    drawText(c, 'HOME', hx - 3, hy + 6, '#8a93a8');
    // the picked place's name on the map
    if (pick) { const [x, y] = at(pick.x, pick.y), nm = short(pick.n.toUpperCase(), 26), w = textWidth(nm), lx = Math.max(L, Math.min(R - w, x - w / 2)), ly = y > TOP + 14 ? y - 16 : y + 10; px(c, '#070816', lx - 1, ly - 1, w + 2, 7); drawText(c, nm, lx, ly, '#ffd34d'); }
    // header
    px(c, '#070816', -pad, 0, cw, 15);
    const title = 'EXPEDITIONS', sub = pick ? 'PICK THE FLEET BELOW' : 'TAP A PLACE OR A SIGNAL';
    drawText(c, title, Math.round(W / 2 - textWidth(title) / 2), 2, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 9, '#8a93a8');
    // the bottom panel
    const py = pick ? STRIP : H - 13 - LIFT - 10 * Math.min(OUTROWS, Math.max(1, S.exps.length)); // the fleets list grows a row per fleet out px(c, '#0b0d1a', -pad, py - 2, cw, H - py + 2); px(c, '#3b4252', -pad, py - 2, cw, 1);
    if (pick) fleetPanel(c, S, pick); else outPanel(c, S, now, t, py);
  }

  // the picked place's fleet: a small strip at the bottom. FLEET n/m and what it brings on top, then a slot for each picked
  // ship and one empty slot (tap it to add the next ship home), and LAUNCH right after them, lit once a ship is in.
  function fleetPanel(c, S, d) {
    const free = E.freeShips(S), byKey = new Map(free.map(x => [x.key, x])), chosen = expFleet.map(k => byKey.get(k)).filter(Boolean), P = E.plan(S, d, expFleet);
    const y0 = STRIP;
    drawText(c, 'FLEET ' + chosen.length + '/' + free.length, L, y0 + 1, '#ffd34d');
    px(c, 'k', R - 9, y0 - 1, 9, 9); px(c, 'g', R - 8, y0, 7, 7); drawText(c, 'X', R - 6, y0 + 1, '#e3e8f2', null); hits.push({ box: [R - 11, y0 - 3, 13, 13], h: 'unpick' });
    if (P) {
      const need = d.need ? Object.entries(d.need).map(([a, v]) => (a === 'guns' ? 'GUN ' : 'SCI ') + +(a === 'guns' ? P.guns : P.sci).toFixed(1) + '/' + v).join(' ') : '';
      drawText(c, durS(P.time) + (need ? ' ' + need : ''), L + 42, y0 + 1, P.short.length ? '#e2453c' : '#a6f06a');
    }
    // the slots, then LAUNCH
    const sw = 22, sh = 15, gap = 2, bw = 34, y = y0 + 9, room = Math.max(1, Math.floor((R - L - bw - 2 + gap) / (sw + gap)));
    const extra = chosen.length < free.length ? 1 : 0, shown = Math.min(room, Math.max(1, chosen.length + extra));
    for (let i = 0; i < shown; i++) {
      const x = L + i * (sw + gap), ship = chosen[i];
      px(c, 'k', x, y, sw, sh); px(c, ship ? '#1b2033' : '#141826', x + 1, y + 1, sw - 2, sh - 2);
      if (ship) { px(c, ROLE_COL[ship.role], x + 1, y + sh - 2, sw - 2, 1); drawShipIn(c, ship, x + 1, y + 1, sw - 2, sh - 3); hits.push({ box: [x, y, sw, sh], h: { drop: ship.key } }); }
      else if (free.length) { px(c, '#3b4252', x + 10, y + 4, 1, 7); px(c, '#3b4252', x + 7, y + 7, 7, 1); hits.push({ box: [x, y, sw, sh], h: 'add' }); }
    }
    if (chosen.length > shown) drawText(c, '+' + (chosen.length - shown), L + shown * (sw + gap) - 1, y + 5, '#8a93a8');
    const bx = L + shown * (sw + gap) + (chosen.length > shown ? 10 : 2);
    if (!free.length) drawText(c, 'EVERY SHIP IS OUT', bx + bw + 4, y + 5, '#8a93a8');
    button(c, bx, y, bw, sh, 'LAUNCH', !!P); if (P) hits.push({ box: [bx - 2, y - 2, bw + 4, sh + 4], h: 'launch' });
    if (P && P.short.length) drawText(c, 'ONLY ' + Math.round(P.f * 100) + '% OF LOOT', bx + bw + 4, y + 5, '#e2453c');
  }
  function outPanel(c, S, now, t, y0) {
    drawText(c, S.exps.length ? 'OUT THERE' + (S.exps.length > OUTROWS ? ' ' + S.exps.length : '') : 'NO FLEETS OUT', L, y0 + 1, '#ffd34d');
    const free = E.freeShips(S).length; drawText(c, free + ' SHIP' + (free === 1 ? '' : 'S') + ' HOME', R - textWidth(free + ' SHIPS HOME'), y0 + 1, '#8a93a8');
    // the ones home soonest first (any more are in the list under the map)
    S.exps.map((e, i) => [e, i]).sort((p, q) => p[0].end - q[0].end).slice(0, OUTROWS).forEach(([e, i], row) => {
      const y = y0 + 10 + row * 10, home = now >= e.end, f = Math.min(1, (now - e.start) / (e.end - e.start)), nm = short(E.expName(S, e).toUpperCase(), 20);
      drawText(c, nm, L, y + 1, '#e3e8f2');
      const bx = L + 84, bw = Math.max(10, R - bx - 28); px(c, 'k', bx, y + 1, bw, 4); px(c, home ? '#a6f06a' : '#4fd6e8', bx + 1, y + 2, Math.round((bw - 2) * f), 2);
      if (home) { button(c, R - 26, y - 1, 26, 9, 'GET', blink(t, 1.5) || true); hits.push({ box: [L, y - 1, R - L, 10], h: { collect: i } }); }
      else drawText(c, durS((e.end - now) / 1000), R - 24, y + 1, '#8a93a8');
    });
    if (!S.exps.length) drawText(c, 'TAP A PLACE ON THE MAP', L, y0 + 11, '#8a93a8');
  }

  // what a tap means: 'back', 'add', 'launch', 'unpick', { site }, { drop }, { collect }, or null
  function hit(x, y) {
    for (const o of hits) if (o.box && x >= o.box[0] && x < o.box[0] + o.box[2] && y >= o.box[1] && y < o.box[1] + o.box[3]) return o.h;
    let best = null, bd = 1e9; for (const o of hits) if (o.r) { const d = Math.hypot(x - o.x, y - o.y); if (d < o.r && d < bd) { bd = d; best = o.h; } }
    if (best) return best;
    return y > TOP && y < MAPB ? 'unpick' : null;
  }
  return { draw, hit };
})();
