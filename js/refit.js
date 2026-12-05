// Scrapyard Orbit - the refit bay (Yard, Upgrades): fills the big picture. The drone bays are where drones wait to launch;
// this is where they come in to be rebuilt. On the main floor a big cradle holds a drone on jacks: a robot arm welds new
// parts on, another cuts old plating off with a laser (the cut panels drop into a scrap bin), and a crane lowers new plating
// onto it. Up on the deck behind, three smaller refit stations with welders hanging from the rail. The drones in the cradles
// are the ones your cheapest upgrades are for (the big cradle: the cheapest); each has a plate with its mark and the cost,
// green when you can afford it. Tap a cradle to find that upgrade in the list below.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const RefitView = (() => {
  const W = 160, H = 200, TOP = 16, RAIL = 19, DECK = 74, FLOOR = 186, JACK = 168;
  const SHORT = { claw: 'CLAW', drone: 'DRONE', tug: 'TUG', net: 'NET', crew: 'CREW', barge: 'BARGE', swarm: 'SWARM', tether: 'TETHER', crawl: 'CRAWL', rake: 'RAKE', hive: 'HIVE', forge: 'FORGE' };
  const SMALL = [30, 80, 130]; // the deck stations' centres
  let hits = [];
  const box = (c, x, y, w, h, t) => { if (!blink(t, 1.5)) return; px(c, '#ffffff', x, y, w, 1); px(c, '#ffffff', x, y + h - 1, w, 1); px(c, '#ffffff', x, y, 1, h); px(c, '#ffffff', x + w - 1, y, 1, h); }; // the picked cradle
  let curS = null; const sprOf = id => bayUp(id, curS ? upLevel(curS, id) : 0); // with the upgrades it already has on
  // loose parts on the shelves, standing on y: rows of pixels, '.' empty (k outline, G/g/w metal, others as in PARTC)
  const PARTS = {
    gear: ['.k.k.', 'kGwGk', '.GkG.', 'kGGGk', '.k.k.'],
    pipe: ['kkkkkkk', 'wwwwwww', 'GGGGGGG', 'kgggggk'],
    wrench: ['kk.....', 'kwk....', '.kGkkkk', '..kGGGk', '...kkkk'],
    rotor: ['kwwwkwwwk', '....k....', '...kgk...'],
    board: ['kkkkkk', 'klylyk', 'kllllk', 'kkkkkk'],
    can: ['.kk.', 'krrk', 'krRk', 'krrk', 'kwwk', 'kkkk'],
    eye: ['.kkk.', 'kgcgk', 'kcWck', 'kgcgk', '.kkk.'],
    bolts: ['.w.....', 'kGk.w..', 'kgkkGkw'],
    coil: ['.kkk.', 'koook', 'knnnk', 'koook', '.kkk.'],
  };
  const PARTC = { k: '#0b0d1a', G: '#8a93a8', g: '#4a5266', w: '#c9d1e0', W: '#ffffff', c: '#4fd6e8', l: '#2e8a3e', y: '#ffd34d', r: '#e2453c', R: '#8c2232', o: '#f08a24', n: '#b5733f' };
  const PART_KEYS = Object.keys(PARTS);
  const part = (P, kind, x, y) => { const rows = PARTS[kind]; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') P(PARTC[r[i]], x + i, y - rows.length + j, 1, 1); }); return Math.max(...rows.map(r => r.length)); };
  const crate = (P, x, y, w, h, col) => { P('#0b0d1a', x - 1, y - h - 1, w + 2, h + 1); P(col, x, y - h, w, h); P('#ffffff33', x, y - h, w, 1); P('#00000055', x, y - 1, w, 1); if (w > 5 && h > 4) P('#e8e0c8', x + 1, y - h + 2, Math.min(3, w - 2), 1); };

  // ---- the hall: drawn once per width ----
  let bg = null, bgKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => px(g, c, x + pad, y, w, h);
    let r = 991; const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const L = -pad, R = W + pad;
    // walls: big ribbed panels
    P('#131826', L, 0, cw, H);
    for (let x = L - ((L % 24) + 24) % 24; x < R; x += 24) { P('#171d2d', x + 1, TOP, 22, H - TOP); P('#1c2336', x + 1, TOP, 1, H - TOP); P('#0e121c', x + 22, TOP, 1, H - TOP); for (let y = TOP + 8; y < H; y += 20) { P('#232b40', x + 3, y, 2, 2); P('#232b40', x + 19, y, 2, 2); } }
    // the ceiling rail for the welders
    P('#0b0d1a', L, RAIL - 2, cw, 5); P('#4a5266', L, RAIL - 1, cw, 2); P('#6b7387', L, RAIL - 1, cw, 1);
    for (let x = L + 4; x < R; x += 16) P('#2a2f3d', x, TOP, 2, RAIL - TOP - 2);
    // up on the wall behind the deck: a long window onto the yard, warning lights
    P('#0b0d1a', 8, 26, 144, 14); P('#050611', 9, 27, 142, 12);
    for (let k = 0; k < 30; k++) P(rnd() < 0.3 ? '#c9d1e0' : '#3b4252', 9 + Math.floor(rnd() * 142), 27 + Math.floor(rnd() * 12));
    for (let x = 9; x < 151; x += 20) P('#2a2f3d', x, 27, 1, 12);
    // the deck: a floor with a rail, and three cradles on it
    P('#0b0d1a', L, DECK, cw, 6); P('#4a5266', L, DECK, cw, 1); P('#2a2f3d', L, DECK + 1, cw, 5); for (let x = L; x < R; x += 3) P('#1d2232', x, DECK + 2, 1, 3);
    P('#8a93a8', L, DECK - 7, cw, 1); for (let x = L + 3; x < R; x += 10) P('#6b7387', x, DECK - 7, 1, 7);
    for (const cx of SMALL) { P('#0b0d1a', cx - 14, DECK - 4, 28, 4); P('#3b4252', cx - 13, DECK - 3, 26, 3); P('#6b7387', cx - 13, DECK - 3, 26, 1); P('#f0c020', cx - 13, DECK - 1, 26, 1); }
    // pillars holding the deck up
    for (const x of [L + 2, 50, 106, R - 7]) { P('#0b0d1a', x - 1, DECK + 6, 7, FLOOR - DECK - 6); P('#3b4252', x, DECK + 6, 5, FLOOR - DECK - 6); P('#6b7387', x, DECK + 6, 1, FLOOR - DECK - 6); for (let y = FLOOR - 10; y < FLOOR; y += 4) { P('#f0c020', x, y, 5, 2); P('#0b0d1a', x, y + 2, 5, 2); } }
    // the crane rail under the deck
    P('#0b0d1a', 30, DECK + 6, 100, 4); P('#6b7387', 30, DECK + 7, 100, 1); P('#3b4252', 30, DECK + 8, 100, 1);
    // the back wall below the deck: racks of new parts on the left, a parts screen and tool board on the right
    // shelves on the back wall: parts bins mixed with loose parts (gears, pipes, wrenches, rotors, boards, canisters...)
    const shelf = (x0, x1, sy) => { P('#0b0d1a', x0, sy, x1 - x0, 2); P('#6b7387', x0, sy, x1 - x0, 1); P('#4a5266', x0 + 1, sy + 2, 1, 3); P('#4a5266', x1 - 2, sy + 2, 1, 3);
      for (let x = x0 + 2; x < x1 - 4;) {
        if (rnd() < 0.4) { const col = ['#8a6a3a', '#5a6b7a', '#3e6b8a', '#7a4a3a'][Math.floor(rnd() * 4)], w = 5 + Math.floor(rnd() * 2); if (x + w > x1 - 2) break; P('#0b0d1a', x - 1, sy - 6, w + 2, 6); P(col, x, sy - 5, w, 5); P('#ffffff44', x, sy - 5, w, 1); P('#e8e0c8', x + 1, sy - 3, 2, 1); x += w + 2; }
        else { const k = PART_KEYS[Math.floor(rnd() * PART_KEYS.length)], w = Math.max(...PARTS[k].map(r => r.length)); if (x + w > x1 - 2) { x += 2; continue; } part(P, k, x, sy); x += w + 1 + Math.floor(rnd() * 2); }
      } };
    for (const sy of [104, 122]) shelf(6, 44, sy);
    P('#0b0d1a', 112, 92, 40, 22); P('#2a2f3d', 113, 93, 38, 20); P('#050611', 114, 94, 36, 14);
    P('#0b0d1a', 116, 118, 32, 16); P('#3b4252', 117, 119, 30, 14);
    for (const [x, y, w, h] of [[119, 121, 2, 9], [123, 121, 6, 2], [123, 125, 2, 7], [131, 121, 2, 10], [135, 122, 5, 2], [142, 121, 3, 8]]) P('#c9d1e0', x, y, w, h);
    // the floor: lit plates and a hazard edge
    P('#0b0d1a', L, FLOOR - 2, cw, 2); P('#262c3e', L, FLOOR, cw, H - FLOOR); P('#4a5266', L, FLOOR, cw, 1);
    for (let x = L; x < R; x += 8) { P('#f0c020', x, FLOOR + 4, 4, 1); P('#8a6a20', x, FLOOR + 5, 4, 1); }
    for (const y of [FLOOR + 8, FLOOR + 12]) P('#1d2232', L, y, cw, 1);
    // the big cradle: jacks on a turntable
    P('#0b0d1a', 50, JACK + 6, 60, FLOOR - JACK - 6); P('#3b4252', 51, JACK + 7, 58, FLOOR - JACK - 8); P('#6b7387', 51, JACK + 7, 58, 1);
    for (let x = 53; x < 108; x += 6) P('#2a2f3d', x, JACK + 9, 3, 1);
    // the scrap bin on the right, a parts cart on the left
    P('#0b0d1a', 140, 170, 18, 16); P('#5a6b7a', 141, 171, 16, 15); P('#8a93a8', 141, 171, 16, 1); for (let x = 142; x < 156; x += 4) P('#4a5266', x, 173, 2, 12); P('#f0c020', 141, 178, 16, 2);
    for (let k = 0; k < 6; k++) P(['#8a93a8', '#6b7387', '#c9d1e0'][k % 3], 143 + Math.floor(rnd() * 12), 168 + Math.floor(rnd() * 3), 2, 2);
    P('#0b0d1a', 4, 172, 18, 10); P('#7a4a3a', 5, 173, 16, 6); P('#a8664a', 5, 173, 16, 1); P('#3b4252', 6, 182, 3, 3); P('#3b4252', 17, 182, 3, 3);
    crate(P, 6, 173, 6, 5, '#3e6b8a'); crate(P, 13, 173, 7, 6, '#8a6a3a');
    // the wider screens' sides: more racks of parts and stacked crates on the floor
    if (pad >= 10) for (const side of [-1, 1]) {
      const x0 = side < 0 ? L + 1 : W + 1, w = pad - 2;
      for (let sy = 96; sy <= 150; sy += 18) shelf(x0, x0 + w, sy);
      for (let x = x0 + 1; x < x0 + w - 10; x += 14) { crate(P, x, FLOOR, 10, 9, ['#8a6a3a', '#5a6b7a', '#7a4a3a'][Math.floor(rnd() * 3)]); if (rnd() < 0.6) crate(P, x + 2, FLOOR - 10, 7, 6, '#3e6b8a'); }
      for (let x = x0 + 2; x < x0 + w - 4; x += 12) P('#e2453c', x, DECK - 12, 2, 2);
    }
    return bg;
  }

  // ---- what is in the cradles: the drones your cheapest upgrades are for (else drones you own, just being looked over) ----
  function cradles(S) {
    const ups = E.D.upgrades.filter(u => u.kind === 'helper' && E.upgradeOpen(S, u)).sort((a, b) => a.cost - b.cost), out = [], seen = new Set();
    for (const u of ups) { if (seen.has(u.target)) continue; seen.add(u.target); out.push({ id: u.target, u }); if (out.length === 4) break; }
    for (const h of E.D.helpers.slice().reverse()) { if (out.length >= 4) break; if (E.own(S, h.id) && !seen.has(h.id)) { seen.add(h.id); out.push({ id: h.id, u: null }); } }
    return out;
  }

  const sparks = [];
  function spark(x, y, n, up = 1.3) { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * up, life: 10 + Math.random() * 14 }); }
  const seg = (c, x1, y1, x2, y2, col, th = 2) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1))); for (let i = 0; i <= n; i++) { const k = i / n; px(c, 'k', x1 + (x2 - x1) * k - 1, y1 + (y2 - y1) * k - 1, th + 2, th + 2); } for (let i = 0; i <= n; i++) { const k = i / n; px(c, col, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, th, th); } };
  // a two-part robot arm from a base to a tip, elbow bent up
  function arm(c, bx, by, tx, ty, col) {
    const mx = (bx + tx) / 2, my = Math.min(by, ty) - 14;
    px(c, 'k', bx - 6, by - 2, 13, 6); px(c, col, bx - 5, by - 1, 11, 4); px(c, '#ffffff55', bx - 5, by - 1, 11, 1);
    seg(c, bx, by - 1, mx, my, col, 3); seg(c, mx, my, tx, ty, col, 2); px(c, 'k', mx - 2, my - 2, 6, 6); px(c, '#3b4252', mx - 1, my - 1, 4, 4);
  }
  function plate(c, x, y, w, it, S, big) {
    const u = it.u, name = SHORT[it.id] || it.id.toUpperCase();
    px(c, '#0b0d1a', x, y, w, big ? 13 : 7);
    if (!u) { drawText(c, name, x + 2, y + 1, '#8a93a8', null); return; }
    const can = S.credits >= u.cost, mk = 'MK' + (u.tier + 2), cost = can ? 'READY' : fmt(u.cost);
    if (big) { drawText(c, mk + ' ' + name, x + 2, y + 1, '#ffd34d', null); drawText(c, cost, x + 2, y + 7, can ? '#a6f06a' : '#e2453c', null); }
    else { const s = mk + ' ' + cost; drawText(c, s.length * 4 <= w - 2 ? s : mk, x + 2, y + 1, can ? '#a6f06a' : '#8a93a8', null); }
  }

  function draw(c, S, t, pad, cw, sel) {
    hits = []; curS = S;
    c.drawImage(background(pad, cw), -pad, 0);
    const list = cradles(S), big = list[0], small = list.slice(1);
    // the window: welding flashes out in the yard
    if (Math.random() < 0.2) px(c, '#ffffff', 10 + Math.floor(Math.random() * 140), 28 + Math.floor(Math.random() * 10), 1, 1);
    // the parts screen: a drone outline being checked over
    { const sx = 114, sy = 94; for (let k = 0; k < 6; k++) px(c, '#2e8a3e', sx + 2, sy + 2 + k * 2, 6 + ((Math.floor(t * 2) + k) * 5 % 10), 1); const sc = (t * 0.7) % 1; px(c, '#4fd6e8', sx + 18 + Math.round(sc * 16), sy + 1, 1, 12); px(c, blink(t, 2) ? '#a6f06a' : '#2e8a3e', sx + 30, sy + 10, 4, 2); }
    // the deck stations: small drones in clamps, a welder hanging from the rail over each
    small.forEach((it, i) => {
      const cx = SMALL[i], s = sprOf(it.id), [sw, sh] = sprSize(s), dy = DECK - 5 - sh + BAY_PAD.B, dx = Math.round(cx - sw / 2);
      
      px(c, '#3b4252', cx - 11, DECK - 5, 2, 2); px(c, '#3b4252', cx + 9, DECK - 5, 2, 2); // clamps
      drawSprite(c, s, dx, dy, i === 2);
      const hx = cx + Math.round(Math.sin(t * 0.8 + i * 2) * (sw / 2 - 2)), hy = dy - 2 + Math.round(Math.sin(t * 1.7 + i) * 1);
      for (let y = RAIL + 2; y < hy - 4; y++) px(c, '#8a93a8', hx, y, 1, 1);
      px(c, 'k', hx - 3, RAIL + 1, 7, 4); px(c, '#f08a24', hx - 2, RAIL + 2, 5, 2);
      px(c, 'k', hx - 2, hy - 5, 5, 5); px(c, '#6b7387', hx - 1, hy - 4, 3, 3); px(c, '#c9d1e0', hx, hy - 1, 1, 2);
      if (Math.sin(t * 6 + i * 2) > 0) { px(c, '#ffffff', hx, hy + 1, 1, 1); if (blink(t, 9)) px(c, '#9fe8ff', hx - 1, hy, 3, 3); if (Math.random() < 0.5) spark(hx, hy + 1, 2); }
      plate(c, cx - 14, DECK + 1, 28, it, S, false);
      if (it.u && sel === it.u.id) box(c, cx - 16, dy - 3, 32, DECK + 9 - (dy - 3), t);
      hits.push({ box: [cx - 16, DECK - 28, 32, 36], h: it.u ? { u: it.u.id } : 'none' });
    });
    // the big cradle
    if (big) {
      // the drone as big as fits (its sprite has room for every part, so it keeps one size as upgrades go on)
      const s = sprOf(big.id), [sw, sh] = sprSize(s), k = (([hw, hh]) => Math.max(1, Math.min(3, Math.floor(80 / hw), Math.floor(54 / hh))))(sprSize('bay_' + big.id)), dw = sw * k, dh = sh * k, lift = Math.round(Math.sin(t * 0.5) * 1.5);
      const dx = Math.round(80 - dw / 2), dy = JACK - dh + BAY_PAD.B * k + lift, hb = dy + dh - BAY_PAD.B * k; // hb: the hull's underside
      // jacks
      for (const jx of [64, 92]) { px(c, 'k', jx - 1, hb - 2, 6, JACK + 7 - (hb - 2)); px(c, '#6b7387', jx, hb - 1, 4, JACK + 6 - (hb - 1)); px(c, '#f0c020', jx, JACK + 2, 4, 1); }
      // the drone drawn with real detail at this size (thin outlines, light and shade, seams, rivets), and its parts alive:
      // the booster burns, the gun's muzzle glints, the antenna blinks, a quantum glow hums underneath, void wisps and gold sparkles
      const lv = curS ? upLevel(curS, big.id) : 0, meta = SPR_META[s] || {}, at = (p, ox = 0, oy = 0) => [dx + p[0] * k + Math.floor(k / 2) + ox, dy + p[1] * k + Math.floor(k / 2) + oy];
      if (lv >= 6) { const a = 0.22 + Math.sin(t * 3) * 0.08, cx = dx + dw / 2, gy = meta.pod ? at(meta.pod)[1] + k * 2 : hb; c.save(); for (let i = 0; i < 4; i++) { const hw = Math.round(dw * (0.3 - i * 0.06)); c.globalAlpha = a * (0.45 + i * 0.25); px(c, i === 3 ? '#bff4fa' : '#4fd6e8', cx - hw, gy + i, hw * 2, 1); } c.restore(); }
      if (k > 1) c.drawImage(hdSprite(s, k).c, dx, dy); else drawSprite(c, s, dx, dy);
      if (lv >= 3 && meta.flame) { const [fx, fy] = at(meta.flame), L = 4 + Math.floor(Math.random() * 6); px(c, '#f08a24', fx - L, fy - 1, L, 3); px(c, '#ffd34d', fx - Math.ceil(L * 0.6), fy, Math.ceil(L * 0.6), 1); if (Math.random() < 0.3) px(c, '#ffffff', fx - 1, fy, 1, 1); }
      if (lv >= 4 && meta.muzzle && Math.sin(t * 2.3) > 0.85) { const [mx, my] = at(meta.muzzle, Math.floor(k / 2) + 1); px(c, '#ffffff', mx, my, 1, 1); px(c, '#ffd34d', mx + 1, my - 1, 1, 3); }
      if (lv >= 5 && meta.antenna) { const [ax, ay] = at(meta.antenna, 0, -k); if (blink(t, 1.5)) { px(c, '#a6f06a', ax - 1, ay - 1, 3, 3); px(c, '#ffffff', ax, ay, 1, 1); } else px(c, '#3fbf5a', ax, ay, 1, 1); }
      if (lv >= 7) for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1, wx = dx + 8 + ((i * 37) % Math.max(1, dw - 16)); c.save(); c.globalAlpha = 1 - q; px(c, '#9b5cff', wx, dy + dh * 0.4 - q * 10, 1, 2); c.restore(); }
      if (lv >= 8) for (let i = 0; i < 2; i++) { const ph = (t * 0.7 + i * 0.5) % 1; if (ph < 0.25) { const sx = dx + 6 + ((Math.floor(t * 0.7 + i * 0.5) * 29 + i * 41) % Math.max(1, dw - 12)), sy = dy + 4 + ((Math.floor(t * 0.7) * 13 + i * 7) % Math.max(1, dh - 8)), r = ph < 0.12 ? 1 : 2; px(c, '#ffffff', sx, sy, 1, 1); px(c, '#ffd34d', sx - r, sy, 1, 1); px(c, '#ffd34d', sx + r, sy, 1, 1); px(c, '#ffd34d', sx, sy - r, 1, 1); px(c, '#ffd34d', sx, sy + r, 1, 1); } }
      // a panel being cut off on the right: it glows along the cut line, then drops into the bin
      const cyc = (t * 0.35) % 1, cutX = dx + dw - 4 * k - 4, cutY = dy + Math.round(dh * 0.35);
      // left arm: the welder, on the near side of the drone
      { const tx = dx + 4 + Math.round(Math.sin(t * 1.1) * 3), ty = dy + Math.round(dh * 0.6) + Math.round(Math.sin(t * 1.7) * 2);
        arm(c, 30, FLOOR - 2, tx - 3, ty, '#f08a24'); px(c, '#c9d1e0', tx - 3, ty - 1, 3, 3);
        if (Math.sin(t * 7) > -0.2) { px(c, '#ffffff', tx, ty, 2, 2); if (blink(t, 9)) px(c, '#9fe8ff', tx - 1, ty - 1, 4, 4); if (Math.random() < 0.6) spark(tx + 1, ty + 1, 2); } }
      // right arm: the laser cutter. It cuts a panel off (a glowing line runs down it), grips it, swings it over the scrap bin,
      // lets go (the panel drops in below the rim with a clang of sparks), then swings back for the next one
      { const pw = 5, ph = 7, BX = 146, BY = 154, RIM = 171, ease = q => q * q * (3 - 2 * q), home = [cutX + 10, cutY];
        let tip, panel = null, open = false;
        if (cyc < 0.5) { const q = cyc / 0.5, ty = cutY + Math.round(q * 6); tip = [cutX + 10, ty]; panel = [cutX, cutY];
          px(c, '#ff6a4a', cutX + pw, ty + 1, tip[0] - cutX - pw, 1); px(c, '#ffffff', cutX + pw - 1, ty + 1, 2, 1); if (Math.random() < 0.5) spark(cutX + pw, ty + 1, 1, 0.8); }
        else if (cyc < 0.72) { const e = ease((cyc - 0.5) / 0.22); panel = [cutX + (BX - cutX) * e, cutY + (BY - cutY) * e - Math.sin(Math.PI * e) * 10]; tip = [panel[0] + pw + 2, panel[1] + 3]; }
        else if (cyc < 0.86) { const q = (cyc - 0.72) / 0.14; panel = [BX, BY + q * q * 26]; tip = [BX + pw + 4, BY + 1]; open = true; if (q > 0.55 && q < 0.7 && Math.random() < 0.6) spark(BX + 2, RIM, 2, 1.2); }
        else { const e = ease((cyc - 0.86) / 0.14); tip = [BX + pw + 4 + (home[0] - BX - pw - 4) * e, BY + 1 + (home[1] - BY - 1) * e]; open = true; }
        // the panel: still on the drone with its cut line glowing, in the gripper, or dropping into the bin (hidden below the rim)
        if (panel) {
          const [fx, fy] = [Math.round(panel[0]), Math.round(panel[1])], vis = Math.max(0, Math.min(ph + 2, RIM - (fy - 1)));
          if (vis > 0) { c.save(); c.beginPath(); c.rect(fx - 1, fy - 1, pw + 2, vis); c.clip(); px(c, 'k', fx - 1, fy - 1, pw + 2, ph + 2); px(c, '#8a93a8', fx, fy, pw, ph); px(c, '#c9d1e0', fx, fy, pw, 1); px(c, '#4a5266', fx + 1, fy + 2, 1, 1); px(c, '#4a5266', fx + 3, fy + 4, 1, 1);
            if (cyc < 0.5) px(c, '#ff8a4a', fx, fy + Math.round(cyc / 0.5 * (ph - 1)), pw, 1); c.restore(); }
          if (fy + ph > RIM - 2 && cyc >= 0.72) px(c, '#8a93a8', 140, RIM, 18, 1); // the bin's rim in front of it
        }
        arm(c, 130, FLOOR - 2, tip[0] + 2, tip[1] - 2, '#5a8acb');
        // the head: a laser nozzle while cutting, a gripper (open or shut) while carrying
        if (cyc < 0.5) px(c, '#e2453c', tip[0], tip[1] - 3, 3, 3);
        else { px(c, '#c9d1e0', tip[0] - 1, tip[1] - (open ? 5 : 4), 3, 1); px(c, '#c9d1e0', tip[0] - 1, tip[1] + (open ? 2 : 1), 3, 1); px(c, '#6b7387', tip[0] + 1, tip[1] - 4, 1, 6); } }
      // the crane: lowers a new plate onto the top of the drone and goes back up for another
      { const q = (t * 0.25) % 1, tx = 80, top = DECK + 10, low = dy - 6, dn = q < 0.4 ? q / 0.4 : q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4, hy = Math.round(top + (low - top) * dn);
        px(c, 'k', tx - 5, DECK + 9, 11, 5); px(c, '#ffd34d', tx - 4, DECK + 10, 9, 3);
        for (let y = DECK + 14; y < hy; y++) px(c, '#8a93a8', tx, y, 1, 1);
        if (q < 0.6) { px(c, 'k', tx - 9, hy, 19, 5); px(c, '#c9d1e0', tx - 8, hy + 1, 17, 3); px(c, '#ffffff', tx - 8, hy + 1, 17, 1); px(c, '#4fd6e8', tx - 2, hy + 2, 4, 1); }
        else px(c, '#6b7387', tx - 2, hy, 5, 2); }
      plate(c, 54, FLOOR + 1, 52, big, S, true);
      if (big.u && sel === big.u.id) box(c, Math.min(46, dx - 4), dy - 4, Math.max(68, dw + 8), FLOOR + 15 - (dy - 4), t);
      hits.push({ box: [Math.min(46, dx - 4), dy - 6, Math.max(68, dw + 8), FLOOR - dy + 14], h: big.u ? { u: big.u.id } : 'none' });
    } else {
      drawText(c, 'NO DRONES IN FOR REFIT', 36, 140, '#5a6380', null);
    }
    // a mechanic on the floor with a clipboard, walking between the cart and the cradle; another on the deck
    { const k = (t * 0.08) % 2, f = k < 1 ? k : 2 - k, x = 22 + f * 20, bob = Math.abs(Math.sin(t * 8)) < 0.5 ? 0 : 1; drawSprite(c, 'person', Math.round(x), FLOOR - 7 - bob, k >= 1); px(c, '#c9d1e0', Math.round(x) + (k >= 1 ? -2 : 7), FLOOR - 5, 2, 3); }
    { const k = (t * 0.06 + 0.3) % 2, f = k < 1 ? k : 2 - k, x = 4 + f * 148, bob = Math.abs(Math.sin(t * 8)) < 0.5 ? 0 : 1; drawSprite(c, 'person', Math.round(x), DECK - 7 - bob, k >= 1); }
    // sparks fall and bounce off the deck or the floor
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life--;
      const ground = s.y < DECK + 2 ? DECK - 1 : FLOOR - 1;
      if (s.y > ground && s.vy > 0) { s.y = ground; s.vy *= -0.35; s.vx *= 0.6; }
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      px(c, s.life > 16 ? '#fff3c4' : s.life > 8 ? '#ffd34d' : '#f08a24', s.x, s.y, 1, 1);
    }
    if (sparks.length > 140) sparks.splice(0, sparks.length - 140);
    // the header: back out, the title, how many upgrades owned
    px(c, '#070816', -pad, 0, cw, TOP - 1); px(c, '#2a3150', -pad, TOP - 1, cw, 1);
    px(c, 'k', 1, 1, 26, 11); px(c, 'o', 2, 2, 24, 9); drawText(c, '<OUT', 5, 4, '#0b0d1a', null); hits.push({ box: [0, 0, 28, 13], h: 'back' });
    drawText(c, 'REFIT BAY', 32, 4, '#ffd34d');
    const got = E.D.upgrades.filter(u => S.ups[u.id]).length, st = got + '/' + E.D.upgrades.length; drawText(c, st, cw - pad - 3 - textWidth(st), 4, '#4fd6e8');
  }
  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) { const [bx, by, bw, bh] = hits[i].box; if (x >= bx && x < bx + bw && y >= by && y < by + bh) return hits[i].h; }
    return y >= TOP ? 'none' : null;
  }
  return { draw, hit };
})();
