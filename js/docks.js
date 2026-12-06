// Scrapyard Orbit - the shipyard docks (Fleet, Shipyard): fills the big picture. A close look at the underside of the station,
// high over the planet: a lattice mast hangs down from the hull with a docking arm out to each side for every berth you have
// (more berths, more arms). Each arm ends in a cradle with clamps. A ship you own sits in its cradle; one still being built has
// scaffolding round it and a welder's spark; a ship out on an expedition leaves its cradle empty with an AWAY light. An empty
// berth is an unlit cradle. Tap a ship to open it in the list below. No wrecks to cut here: just your ships.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const DockView = (() => {
  const W = 160, H = 200, TOP = 16, HULL = 24, Y0 = 30, FLOOR = 162, MX0 = 74, MX1 = 86;
  let hits = [], ROW = 20; // rows share the room down to the planet: few berths, big docks
  const dock = (i, L, R) => { const left = i % 2 === 0, y = Y0 + Math.floor(i / 2) * ROW; return { left, y, x0: left ? L + 2 : MX1 + 3, x1: left ? MX0 - 3 : R - 2 }; };

  // ---- the station's hull overhead (the sky, planet, dust and stars behind are the scene's own, moving): drawn once per width ----
  let bg = null, bgKey = '';
  const LAMPS = [12, 50, 110, 148]; // floodlights under the hull
  function background(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + pad, y, w, h); };
    let r = 4242; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    // plating with a row of lit windows, a hazard stripe along its lower edge, cargo hatches and the floodlight housings
    P('#0b0d1a', -pad, TOP, cw, HULL - TOP + 3); P('#2a2f3d', -pad, TOP, cw, HULL - TOP); P('#3b4252', -pad, TOP, cw, 1); P('#1b2133', -pad, HULL - 2, cw, 2);
    for (let x = -pad - ((pad % 18) + 18) % 18; x < W + pad; x += 18) { P('#1b2133', x, TOP + 1, 1, HULL - TOP - 3); P('#0b0d1a', x + 5, TOP + 3, 7, 3); P(rnd() < 0.75 ? '#ffd34d' : '#4fd6e8', x + 6, TOP + 4, 5, 1); }
    for (let x = -pad; x < W + pad; x += 6) { P('#f0c020', x, HULL, 3, 2); P('#0b0d1a', x + 3, HULL, 3, 2); }
    for (const x of [30, 130]) { P('#0b0d1a', x - 6, HULL - 1, 13, 4); P('#4a5266', x - 5, HULL, 11, 2); P('#1b2133', x - 1, HULL, 3, 2); } // hatches the drones use
    for (const x of LAMPS) { P('#0b0d1a', x - 2, HULL + 2, 5, 3); P('#6b7387', x - 1, HULL + 2, 3, 1); P('#fff4c0', x - 1, HULL + 4, 3, 1); }
    return bg;
  }
  // soft cones of light from the hull's floodlights
  function lights(c, t) {
    c.save(); c.globalAlpha = 0.035 + 0.01 * Math.sin(t * 0.9); c.fillStyle = '#fff4c0';
    for (const x of LAMPS) for (let y = HULL + 5; y < 120; y += 1) { const w = 2 + (y - HULL) * 0.28; c.fillRect(Math.round(x - w / 2), y, Math.round(w), 1); }
    c.restore();
  }
  // the lift car that rides up and down the mast with a crate
  function lift(c, t, bottom) {
    const span = bottom - HULL - 14, y = Math.round(HULL + 5 + span * (0.5 - 0.5 * Math.cos(t * 0.45)));
    px(c, 'k', MX0 - 3, y - 1, MX1 - MX0 + 7, 8); px(c, '#4a5266', MX0 - 2, y, MX1 - MX0 + 5, 6); px(c, '#6b7387', MX0 - 2, y, MX1 - MX0 + 5, 1);
    px(c, '#8a6a3a', MX0, y + 2, 4, 3); px(c, '#e8e0c8', MX0 + 1, y + 3, 2, 1); px(c, blink(t, 3) ? '#ffd34d' : '#6a5a1a', MX1 + 1, y + 1);
  }
  // a little worker drone: hops between a hatch in the hull and a cradle, carrying a crate on the way out
  function workDrone(c, t, k, from, to) {
    const per = 7 + k * 1.3, p = ((t + k * 2.9) / per) % 1, out = p < 0.5, q = out ? p * 2 : (1 - p) * 2, e = q * q * (3 - 2 * q);
    const x = Math.round(from[0] + (to[0] - from[0]) * e + Math.sin(t * 3 + k) * 1.5), y = Math.round(from[1] + (to[1] - from[1]) * e + Math.sin(e * Math.PI) * -6);
    px(c, 'k', x - 2, y - 1, 6, 4); px(c, '#8a93a8', x - 1, y, 4, 2); px(c, '#c9d1e0', x - 1, y, 4, 1); px(c, blink(t, 4, k) ? '#4fd6e8' : '#1d3a52', x, y + 1);
    if (out && e < 0.98) { px(c, 'k', x - 1, y + 3, 4, 3); px(c, '#8a6a3a', x, y + 3, 2, 2); }
    if (blink(t, 8, k)) px(c, '#f08a24', x + (to[0] > from[0] ? -2 : 3), y + 1); // thruster
  }
  // a worker in a suit walking along an arm, stopping now and then
  function walker(c, t, k, x0, x1, fy) {
    const ph = t * 0.25 + k * 1.7, u = 0.5 + 0.5 * Math.sin(ph), x = Math.round(x0 + (x1 - x0) * u), step = Math.abs(Math.cos(ph)) > 0.2 && Math.floor(t * 4 + k) % 2;
    px(c, 'k', x - 1, fy - 6, 4, 6); px(c, '#e3e8f2', x, fy - 6, 2, 2); px(c, '#4fd6e8', x + (Math.cos(ph) > 0 ? 1 : 0), fy - 5); px(c, '#f08a24', x, fy - 4, 2, 2);
    px(c, '#3b4252', x + (step ? 0 : 1), fy - 2, 1, 2); px(c, '#3b4252', x + (step ? 1 : 0), fy - 2, 1, 1);
  }

  // the mast and one arm with its cradle (lights and ships are drawn on top each frame)
  // the mast: a heavy lattice tower, two thick chords with X bracing and cross battens, a big collar where it meets the hull
  // and a foot block with a beacon
  function mast(c, bottom) {
    const w = MX1 - MX0 + 1, top = HULL + 2;
    px(c, 'k', MX0 - 1, top, w + 2, bottom - top);
    px(c, '#1b2133', MX0 + 2, top, w - 4, bottom - top);
    for (const x of [MX0, MX1 - 1]) { px(c, '#4a5266', x, top, 2, bottom - top); px(c, '#8a93a8', x, top, 1, bottom - top); }
    for (let y = top; y < bottom - 8; y += 8) {
      px(c, '#3b4252', MX0 + 2, y, w - 4, 1); px(c, '#6b7387', MX0 + 2, y, w - 4, 1);
      for (let k = 0; k < 7; k++) { const fx = Math.round(k * (w - 5) / 6); px(c, '#3b4252', MX0 + 2 + fx, y + 1 + k, 1, 1); px(c, '#3b4252', MX1 - 2 - fx, y + 1 + k, 1, 1); }
    }
    px(c, 'k', MX0 - 5, HULL, w + 10, 6); px(c, '#4a5266', MX0 - 4, HULL + 1, w + 8, 4); px(c, '#6b7387', MX0 - 4, HULL + 1, w + 8, 1);
    for (const x of [MX0 - 3, MX1 + 2]) px(c, '#c9d1e0', x, HULL + 3); // bolts
    px(c, 'k', MX0 - 4, bottom - 2, w + 8, 6); px(c, '#4a5266', MX0 - 3, bottom - 1, w + 6, 4); px(c, '#6b7387', MX0 - 3, bottom - 1, w + 6, 1);
    px(c, '#ff5a4a', MX0 + Math.floor(w / 2) - 1, bottom + 4, 3, 1);
  }
  let T = 0;
  // a docking arm: a deep girder (thick top and bottom chords with a zigzag web) from the mast out to an end plate, two heavy
  // braces up to the mast, a deck plate under the ship and big hydraulic clamps at each end
  function cradle(c, d, lit) {
    const by = d.y + ROW - 5, root = d.left ? MX0 - 1 : MX1 + 1, dir = d.left ? -1 : 1;
    const ax0 = Math.min(d.x0, root), ax1 = Math.max(d.x1, root), aw = ax1 - ax0 + 1, GH = 6;
    px(c, 'k', ax0, by - 1, aw, GH + 2);
    px(c, '#6b7387', ax0, by, aw, 1); px(c, '#4a5266', ax0, by + 1, aw, 1); // top chord
    px(c, '#3b4252', ax0, by + GH - 1, aw, 1); px(c, '#2a2f3d', ax0, by + GH - 2, aw, 1); // bottom chord
    px(c, '#141826', ax0, by + 2, aw, GH - 4);
    for (let x = ax0; x < ax1; x++) { const k = (x - ax0) % 6; px(c, '#4a5266', x, by + 2 + (k < 3 ? k : 5 - k) * (GH - 5) / 2, 1, 1); } // web
    if (lit) for (let x = ax0 + 2, k = 0; x < ax1 - 1; x += 6, k++) if (((k + Math.floor(T * 5) * (d.left ? 1 : -1)) % 6 + 6) % 6 === 0) px(c, '#ffd34d', x, by + GH - 2);
    // the end plate at the outer end
    const ex = d.left ? ax0 : ax1 - 2; px(c, 'k', ex - 1, by - 3, 4, GH + 5); px(c, '#6b7387', ex, by - 2, 2, GH + 3); px(c, '#c9d1e0', ex, by - 2, 2, 1);
    strut(c, root, by + GH, dir);
    // a deck plate between the clamps for the ship to sit on
    px(c, 'k', d.x0 + 3, by - 2, d.x1 - d.x0 - 6, 2); px(c, '#3b4252', d.x0 + 4, by - 2, d.x1 - d.x0 - 8, 1);
    // hydraulic clamps: a thick post with a hook leaning in over the ship and a piston behind it
    for (const [cx, inward] of [[d.x0 + 2, 1], [d.x1 - 5, -1]]) {
      px(c, 'k', cx - 1, by - 10, 6, 10); px(c, '#6b7387', cx, by - 9, 4, 9); px(c, '#8a93a8', cx, by - 9, 1, 9); px(c, '#c9d1e0', cx, by - 9, 4, 1);
      const hx = inward > 0 ? cx + 4 : cx - 2; px(c, 'k', hx - 1, by - 11, 4, 4); px(c, '#8a93a8', hx, by - 10, 2, 2);
      const pxx = inward > 0 ? cx - 2 : cx + 5; px(c, '#3b4252', pxx, by - 6, 1, 6); px(c, '#c9d1e0', pxx, by - 6);
    }
    // a light at the outer end
    const lx = d.left ? d.x0 + 3 : d.x1 - 4; px(c, 'k', lx - 1, by + GH + 1, 4, 3); px(c, lit || '#2a2f3d', lx, by + GH + 2, 2, 1);
  }
  // the strut under an arm: a thick bar at 45 degrees from the mast up to the arm's underside, bolted at both ends through
  // a plate on the mast and a plate under the arm
  const SL = 13;
  function strut(c, root, under, dir) {
    const my = under + SL; // where it meets the mast
    // the bar: each step down-and-in is a short column, outlined, lit on its upper edge
    for (let i = 0; i <= SL; i++) { const x = root + dir * (2 + i), y = my - i - 1; px(c, 'k', x, y - 1, 1, 5); }
    for (let i = 0; i <= SL; i++) { const x = root + dir * (2 + i), y = my - i - 1; px(c, '#8a93a8', x, y, 1, 1); px(c, '#6b7387', x, y + 1, 1, 1); px(c, '#3b4252', x, y + 2, 1, 1); }
    // the plate on the mast: bolted on, with the bar's end pinned to it
    const mx = dir < 0 ? root - 3 : root; px(c, 'k', mx, my - 5, 4, 9); px(c, '#4a5266', mx + 1, my - 4, 2, 7); px(c, '#6b7387', mx + 1, my - 4, 2, 1);
    px(c, '#c9d1e0', mx + 1, my - 3); px(c, '#c9d1e0', mx + 2, my + 1);
    // the plate under the arm, bolted to its bottom chord
    const ax = root + dir * (SL + 2), px0 = Math.min(ax - 3 * dir, ax + 3 * dir) - 1; px(c, 'k', px0, under - 1, 9, 4); px(c, '#4a5266', px0 + 1, under, 7, 2); px(c, '#6b7387', px0 + 1, under, 7, 1);
    px(c, '#c9d1e0', px0 + 2, under + 1); px(c, '#c9d1e0', px0 + 6, under + 1);
    // the pin where the bar meets each plate
    px(c, '#e3e8f2', root + dir * 2, my - 1); px(c, '#e3e8f2', ax, under + 1);
  }
  // ---- a ship still being built: scaffold towers at both ends with a plank walkway over the top and a ladder, a hoist
  // lowering the next part over an empty slot, and two welders (one up on the planks, one on the deck) working in bursts:
  // each burst lights the hull with a glow and throws sparks that fall away; between bursts they move to the next seam ----
  function welder(c, t, x, fy, face, on, crouch, walking) {
    const top = fy - (crouch ? 5 : 6);
    px(c, 'k', x - 1, top - 1, 5, fy - top + 1);
    px(c, '#e3e8f2', x, top, 3, 2); px(c, '#1b2133', x + (face > 0 ? 1 : 0), top + 1, 2, 1); // helmet with a dark welding visor
    px(c, '#f08a24', x, top + 2, 3, crouch ? 2 : 3); px(c, '#c96a14', x, top + 2, 1, crouch ? 2 : 3); // overalls
    const stride = walking && Math.floor(t * 6) % 2; // boots: one lifts, then the other, while walking
    px(c, '#3b4252', x, fy - 1 - (stride ? 1 : 0), 1, 1); px(c, '#3b4252', x + 2, fy - 1 - (walking && !stride ? 1 : 0), 1, 1);
    const hx = face > 0 ? x + 3 : x - 1; px(c, '#f08a24', hx, top + 3); px(c, '#8a93a8', hx + face, top + 3 + (crouch ? 1 : 0)); // arm and torch
    if (on) px(c, '#4fd6e8', hx + face * 2, top + 3 + (crouch ? 1 : 0)); // the torch's flame
    return [hx + face * 2, top + 3 + (crouch ? 1 : 0)];
  }
  function sparks(c, t, wx, wy, k) {
    c.save(); c.globalAlpha = 0.3 + 0.12 * Math.sin(t * 40 + k); c.fillStyle = '#ffd34d';
    c.beginPath(); c.arc(wx + 0.5, wy + 0.5, 6, 0, 6.283); c.fill(); c.globalAlpha = 0.35; c.fillStyle = '#ffffff'; c.fillRect(wx - 1, wy - 1, 3, 3); c.restore();
    px(c, '#ffffff', wx, wy);
    for (let n = 0; n < 7; n++) {
      const age = (t * 2.2 + n / 7 + k * 0.13) % 1, dir = ((n * 37 + k * 11) % 9) / 4 - 1, sx = Math.round(wx + dir * age * 7), sy = Math.round(wy + age * 3 + age * age * 12);
      px(c, age < 0.3 ? '#ffffff' : age < 0.6 ? '#ffd34d' : age < 0.85 ? '#f08a24' : '#a03a1a', sx, sy);
    }
  }
  function construction(c, t, i, x, y, w, h, fy, sh) {
    const top = y - 2, L0 = x - 6, R0 = x + w + 2, POLE = '#d8a830', WOOD = '#8a6a3a';
    // the towers: two uprights with cross braces, outlined
    for (const tx of [L0, R0]) {
      px(c, 'k', tx - 1, top - 1, 6, fy - top + 1);
      px(c, '#1b2133', tx, top, 4, fy - top);
      px(c, POLE, tx, top, 1, fy - top); px(c, POLE, tx + 3, top, 1, fy - top);
      for (let yy = top + 2; yy < fy - 1; yy += 4) { px(c, '#a07820', tx + 1, yy, 2, 1); px(c, '#a07820', tx + 1 + ((yy >> 2) % 2), yy + 2, 1, 1); }
    }
    for (let yy = top + 2; yy < fy; yy += 2) px(c, '#e3c060', L0 + 1, yy, 2, 1); // ladder rungs up the left tower
    // the plank walkway over the top, with a toe board and the railing posts
    px(c, 'k', L0 - 1, top - 2, R0 - L0 + 6, 4); px(c, WOOD, L0, top - 1, R0 - L0 + 4, 2); px(c, '#b08a4a', L0, top - 1, R0 - L0 + 4, 1);
    for (let xx = L0 + 1; xx < R0 + 4; xx += 5) px(c, '#5a4428', xx, top, 1, 1);
    for (const xx of [L0, R0 + 3]) px(c, POLE, xx, top - 5, 1, 4); px(c, POLE, L0, top - 5, R0 - L0 + 4, 1);
    // the hoist: a little gantry block on the railing over the first empty slot, its cable swinging a part down to it
    const k = Math.max(0, sh.secs.findIndex(v => !v)), slot = x + Math.round((k + 0.5) / sh.secs.length * w);
    const sw = Math.round(Math.sin(t * 1.3 + i) * 1.5), drop = Math.round(2 + 2 * (0.5 + 0.5 * Math.sin(t * 0.6 + i)));
    px(c, 'k', slot - 2, top - 7, 5, 3); px(c, '#6b7387', slot - 1, top - 6, 3, 1);
    for (let yy = top - 4; yy < top + drop; yy++) px(c, '#3b4252', slot + Math.round(sw * (yy - top + 4) / (drop + 4)), yy);
    const cx = slot + sw - 2, cy = top + drop; px(c, 'k', cx - 1, cy - 1, 7, 6); px(c, '#6b7387', cx, cy, 5, 4); px(c, '#f08a24', cx, cy, 5, 1); px(c, '#c9d1e0', cx + 1, cy + 2, 3, 1);
    // the welders: each works a seam for a while, then moves along to the next
    const crew = [
      { fy: top - 1, crouch: true, base: x + 2, span: w - 6, ph: 0, wy: () => y + 1 }, // on the planks, welding down onto the hull's top
      { fy, crouch: false, base: x + 2, span: w - 6, ph: 1.7, wy: null }, // on the deck, welding the hull's side
    ];
    crew.forEach((m, n) => {
      // each turn: walk from the last seam to the next one (a random spot along the hull), then weld there in bursts
      const per = 4.6 + n * 0.9, tt = t + m.ph + i * 1.3, cyc = Math.floor(tt / per), u = (tt % per) / per;
      const spotOf = q => m.base + Math.round((((q * 0.618 + n * 0.37 + i * 0.21) % 1) + 1) % 1 * m.span);
      const from = spotOf(cyc - 1), to = spotOf(cyc), WALK = Math.min(0.45, 0.08 + Math.abs(to - from) * 0.012), walking = u < WALK && from !== to;
      const e = walking ? (u / WALK) * (u / WALK) * (3 - 2 * (u / WALK)) : 1, spot = Math.round(from + (to - from) * e);
      const face = walking ? Math.sign(to - from) : n ? (cyc % 2 ? 1 : -1) : (to >= from ? 1 : -1), wx0 = spot - (face > 0 ? 3 : -1);
      const on = !walking && u > WALK + 0.06 && u < 0.92 && ((tt * 1.7) % 1 < 0.7) && blink(t, 14, n);
      const [tx, ty] = welder(c, t, wx0, m.fy, face, on, m.crouch && !walking, walking);
      const wx = tx + face, wy = m.wy ? m.wy() : ty;
      if (on) sparks(c, t, n ? wx : tx, n ? wy : wy, i * 3 + n);
    });
  }
  // a ship's picture in its cradle, as big as fits (whole pixels when it can)
  function shipIn(c, im, d, bob) {
    const w = d.x1 - d.x0 - 16, h = ROW - 9; let k = Math.min(w / im.width, h / im.height); k = k >= 1 ? Math.min(3, Math.floor(k)) : k;
    const iw = Math.max(1, Math.round(im.width * k)), ih = Math.max(1, Math.round(im.height * k)), x = Math.round((d.x0 + d.x1) / 2 - iw / 2), y = d.y + ROW - 7 - ih + bob;
    c.imageSmoothingEnabled = false; c.drawImage(im, x, y, iw, ih); return [x, y, iw, ih];
  }
  const PICS = new Map();
  const pic = sh => { const key = sh.secs.join('.') + '|' + sh.model + '|' + sh.id + '|' + sh.cls; let p = PICS.get(key); if (!p) { p = Scene.yardPic(sh); PICS.set(key, p); } return p; };

  function draw(c, S, t, pad, cw) {
    const L = -pad, R = W + pad, n = E.berths(S), ships = S.yard || [], sel = typeof yardSel !== 'undefined' ? yardSel : null;
    hits = []; T = t;
    c.drawImage(background(pad, cw), -pad, 0); lights(c, t);
    const rows = Math.ceil(Math.max(n, ships.length) / 2); ROW = Math.max(20, Math.min(40, Math.floor((FLOOR - Y0) / rows))); const bottom = Y0 + rows * ROW + 20; // past the lowest arm's braces
    mast(c, bottom); lift(c, t, bottom);
    const spots = []; // where the worker drones fly to: cradles with a ship in them (any cradle if none)
    for (let i = 0; i < Math.max(n, ships.length); i++) {
      const d = dock(i, L, R), sh = ships[i], away = sh && E.shipBusy(S, sh), ready = sh && E.shipReady(sh);
      const lit = !sh ? null : away ? (blink(t, 1, i * 0.3) ? '#4fd6e8' : '#1d3a52') : ready ? '#a6f06a' : (blink(t, 2, i * 0.5) ? '#f08a24' : '#6a3a1a');
      cradle(c, d, lit);
      const mid = Math.round((d.x0 + d.x1) / 2);
      if (!sh) { const s = 'BERTH ' + (i + 1); drawText(c, s, mid - Math.round(textWidth(s) / 2), d.y + Math.round(ROW / 2) - 2, '#3b4252', null); continue; }
      if (away) { drawText(c, 'AWAY', mid - Math.round(textWidth('AWAY') / 2), d.y + Math.round(ROW / 2) - 2, '#4fd6e8', null); hits.push({ box: [d.x0, d.y, d.x1 - d.x0, ROW], h: { ship: sh.id } }); continue; }
      const [x, y, w, h] = shipIn(c, pic(sh), d, ready ? Math.round(Math.sin(t * 1.4 + i) * 0.6) : 0);
      spots.push([Math.round(x + w / 2), y - 2]);
      if (ready) { const hx = d.left ? x + Math.round(w * 0.7) : x + Math.round(w * 0.3), fy = d.y + ROW - 5; px(c, '#1b2133', hx, y + h - 1, 1, fy - (y + h - 1)); const py = fy - 1 - Math.floor((t * 6 + i * 3) % Math.max(1, fy - (y + h))); px(c, '#a6f06a', hx, py); }
      if (ready) walker(c, t, i, d.x0 + 6, d.x1 - 8, d.y + ROW - 5);
      else construction(c, t, i, x, y, w, h, d.y + ROW - 5, sh);
      if (sel === sh.id) { const bx = d.x0 + 3, bw = d.x1 - d.x0 - 6, c1 = '#ffd34d'; for (const [cx, cy, dx, dy] of [[bx, d.y, 1, 1], [bx + bw - 1, d.y, -1, 1], [bx, d.y + ROW - 6, 1, -1], [bx + bw - 1, d.y + ROW - 6, -1, -1]]) { px(c, c1, cx, cy, 1, 1); px(c, c1, cx + dx, cy, 1, 1); px(c, c1, cx, cy + dy, 1, 1); } }
      hits.push({ box: [d.x0, d.y, d.x1 - d.x0, ROW], h: { ship: sh.id } });
    }
    // the worker drones, from the hull hatches out to the docks and back
    const tg = spots.length ? spots : [dock(0, L, R)].map(d => [Math.round((d.x0 + d.x1) / 2), d.y + ROW - 8]);
    for (let k = 0; k < 4; k++) workDrone(c, t, k, [k % 2 ? 130 : 30, HULL + 3], tg[k % tg.length]);
    // header
    px(c, '#070816', -pad, 0, cw, TOP);
    const title = 'SHIPYARD DOCKS', sub = ships.length + ' / ' + n + ' BERTHS' + (ships.length ? '  TAP A SHIP' : '');
    drawText(c, title, Math.round(W / 2 - textWidth(title) / 2), 2, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 9, '#8a93a8');
  }
  // what a tap means: { ship: id } or 'none'
  function hit(x, y) { for (const o of hits) if (x >= o.box[0] && x < o.box[0] + o.box[2] && y >= o.box[1] && y < o.box[1] + o.box[3]) return o.h; return 'none'; }
  return { draw, hit };
})();
