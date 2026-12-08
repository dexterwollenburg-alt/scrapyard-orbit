// Scrapyard Orbit - the research tree (Yard, Research): fills the big picture. Grip Servos sits at the top and feeds the
// branches; inside a branch the path splits in two and joins again at its last project. The tree fills the picture from top to
// bottom and runs sideways: drag left and right (or use the mouse wheel) to look along it, tap a project to see in the list below what it does and how it adds up with the others. Drawn in the scene's world
// coordinates (160 x 200, plus `pad` on each side when the screen is wider); the tree itself is wider and taller than that.
const LabTree = (() => {
  const H = 200, TOP = 16, LANE = 72, COLW = 23, X0 = 92, ROW0 = 32, ROWH = 38, BUS = 13, HUBX = 28, HUBY = 89, DEEPY = 89, LOW = 172, SIDE = 48, BOX = 21, HB = 10;
  const NAMES = { e: 'EXPEDITIONS', f: 'FLEET', c: 'CUTTING', d: 'DRONES', r: 'CREW', t: 'TRADE', s: 'SHIELDING', g: 'GALAXY TECH', x: 'FRONTIER' };
  const COL = { e: '#4fd6e8', f: '#a6f06a', c: '#f08a24', d: '#ffd34d', r: '#e98ad8', t: '#7fb0ff', s: '#c9d1e0', g: '#b48cff', x: '#ff7a5c', h: '#ffffff' };
  let cam = null, hits = [], padNow = 0, cwNow = 160;
  const rl = (S, id) => E.rl(S, id);

  // ---- where everything sits in the tree ----
  const laneOf = br => E.D.researchLanes.indexOf(br);
  const laneX = i => X0 + i * LANE;
  const DEEPX = X0 + (E.D.researchLanes.length - 1) * LANE + 34 + 4 + SIDE / 2; // Salvage Theory: its own section at the far right
  const TW = DEEPX + SIDE / 2 + 4, TH = H - TOP; // exactly as tall as the picture: it only scrolls sideways
  const brKey = r => r.id[0];
  function pos(r) {
    if (r.id === 'h1') return [HUBX, HUBY]; // Grip Servos: at the far left, feeding the bus along the top
    return [laneX(laneOf(brKey(r))) + r.col * COLW, ROW0 + r.row * ROWH];
  }
  const DEEP = () => [DEEPX, DEEPY];

  // ---- the camera: which part of the tree is in the picture ----
  function clampCam() {
    const vw = cwNow, vh = H - TOP;
    cam.x = TW <= vw ? (TW - vw) / 2 : Math.max(0, Math.min(TW - vw, cam.x));
    cam.y = TH <= vh ? (TH - vh) / 2 : Math.max(0, Math.min(TH - vh, cam.y));
  }
  function centerOn(x, y) { cam = cam || { x: 0, y: 0 }; cam.x = x - cwNow / 2; cam.y = y - (H - TOP) / 2; clampCam(); }
  // tree point to picture point (world x: the left edge of the picture is -pad)
  const sx = x => Math.round(x - cam.x - padNow), sy = y => Math.round(y - cam.y + TOP);

  // ---- drawing ----
  function line(c, col, x1, y1, x2, y2) { // straight lines only (across or down)
    if (y1 === y2) px(c, col, Math.min(x1, x2), y1, Math.abs(x2 - x1) + 1, 1); else px(c, col, x1, Math.min(y1, y2), 1, Math.abs(y2 - y1) + 1);
  }
  const edgeCol = (S, from, to) => rl(S, to) > 0 ? '#ffd34d' : rl(S, from) > 0 ? '#8a6a20' : '#2a3150';
  function edge(c, S, a, b) { // from project a down (or across) to project b
    const [x1, y1] = pos(a), [x2, y2] = pos(b), col = edgeCol(S, a.id, b.id);
    if (a.id === 'h1') { // Grip Servos feeds the branch tops through the bus
      line(c, col, sx(x2), sy(BUS), sx(x2), sy(y2 - HB - 1));
      return;
    }
    if (y1 === y2) { const d = x2 > x1 ? 1 : -1; line(c, col, sx(x1 + d * (HB + 1)), sy(y1), sx(x2 - d * (HB + 1)), sy(y2)); return; } // next branch over
    const my = Math.round((y1 + y2) / 2);
    line(c, col, sx(x1), sy(y1 + HB + 1), sx(x1), sy(my)); line(c, col, sx(x1), sy(my), sx(x2), sy(my)); line(c, col, sx(x2), sy(my), sx(x2), sy(y2 - HB - 1));
  }
  // a project's picture, twice the size when it is small, in the middle of its box
  function pic(c, name, X, Y, alpha) {
    const [w, h] = sprSize(name), k = Math.max(w, h) <= 9 ? 2 : 1;
    c.save(); c.globalAlpha = alpha; c.translate(X + Math.round((BOX - w * k) / 2), Y + Math.round((BOX - h * k) / 2)); c.scale(k, k); drawSprite(c, name, 0, 0); c.restore();
  }
  function node(c, S, r, x, y, t, sel) {
    const l = rl(S, r.id), open = E.researchOpen(S, r), ready = E.researchReady(S, r), can = open && S.parts >= E.researchCost(S, r), done = l >= E.rMax(S, r);
    const X = sx(x) - HB, Y = sy(y) - HB;
    if (sel) { px(c, '#ffffff', X - 3, Y - 3, BOX + 6, BOX + 6); px(c, '#070816', X - 2, Y - 2, BOX + 4, BOX + 4); }
    const frame = done ? '#ffd34d' : can ? (blink(t, 2) ? '#ffd34d' : '#f08a24') : l > 0 ? COL[brKey(r)] : ready ? '#8a93a8' : '#2a3150';
    px(c, 'k', X - 1, Y - 1, BOX + 2, BOX + 2); px(c, frame, X, Y, BOX, BOX); px(c, done ? '#3a3010' : ready ? '#161a2e' : '#0d1022', X + 1, Y + 1, BOX - 2, BOX - 2);
    pic(c, r.pic, X, Y, ready ? 1 : 0.35);
    if (!ready) { px(c, 'k', X + BOX - 7, Y + BOX - 8, 6, 7); px(c, '#8a93a8', X + BOX - 6, Y + BOX - 5, 4, 3); px(c, '#8a93a8', X + BOX - 5, Y + BOX - 7, 2, 2); } // a little lock
    const n = E.rMax(S, r);
    if (n > 7) { const f = Math.round(BOX * l / n); px(c, '#2a3150', X, Y + BOX + 2, BOX, 2); px(c, '#ffd34d', X, Y + BOX + 2, f, 2); } // many levels: one bar
    else { const pw = n > 6 ? 2 : 3, gap = 1, tw = n * (pw + gap) - gap, x0 = sx(x) - Math.floor(tw / 2);
      for (let k = 0; k < n; k++) px(c, k < l ? '#ffd34d' : '#2a3150', x0 + k * (pw + gap), Y + BOX + 2, pw, 2); }
    hits.push({ box: [X - 3, Y - 3, BOX + 6, BOX + 7], h: r.id });
  }
  function draw(c, S, t, pad, cw, sel) {
    padNow = pad; cwNow = cw; hits = [];
    if (!cam) { const s = sel && E.R[sel] ? pos(E.R[sel]) : [HUBX, HUBY]; centerOn(s[0], s[1]); }
    clampCam();
    px(c, '#070816', -pad, 0, cw, H);
    c.save(); c.beginPath(); c.rect(-pad, TOP, cw, H - TOP); c.clip();
    // the branches: a dark strip each, with its name at the top
    E.D.researchLanes.forEach((br, i) => {
      const x = laneX(i); px(c, '#0e1226', sx(x - 34), sy(BUS + 4), 68, ROW0 + 3 * ROWH + HB + 8 - BUS - 4);
      const nm = NAMES[br], w = textWidth(nm); drawText(c, nm, sx(x) - Math.floor(w / 2), sy(3), COL[br]);
    });
    // the two end sections: TAP (Grip Servos) on the left, ENDLESS (Salvage Theory) on the right
    for (const [x, nm, col] of [[HUBX, 'TAP', COL.h], [DEEPX, 'ENDLESS', '#e98ad8']]) { px(c, '#0e1226', sx(x - SIDE / 2), sy(BUS + 4), SIDE, ROW0 + 3 * ROWH + HB + 8 - BUS - 4); drawText(c, nm, sx(x) - Math.floor(textWidth(nm) / 2), sy(3), col); }
    // the bus from Grip Servos to the branch tops
    const roots = E.D.research.filter(r => r.req && r.req[0] === 'h1').map(r => pos(r)[0]), h1 = E.R.h1, [hx] = pos(h1), busCol = rl(S, 'h1') ? '#8a6a20' : '#2a3150';
    line(c, busCol, sx(hx), sy(HUBY - HB - 1), sx(hx), sy(BUS)); line(c, busCol, sx(hx), sy(BUS), sx(Math.max(...roots)), sy(BUS));
    E.D.research.forEach(r => (r.req || []).forEach(id => edge(c, S, E.R[id], r)));
    // Salvage Theory: the endless project at the far right. It opens on research levels from anywhere, so a dotted line drops
    // from the foot of every section (TAP and each branch) into one path along the bottom that runs to it
    const [dx, dy] = DEEP(), dOpen = E.deepOpen(S), dc = dOpen ? '#8a6a20' : '#2a3150';
    const feet = [pos(E.R.h1)].concat(E.D.researchLanes.map(br => { const rs = E.D.research.filter(r => brKey(r) === br && r.id !== 'h1'), low = Math.max(...rs.map(r => r.row)), r = rs.filter(r => r.row === low).sort((a, b) => Math.abs(a.col) - Math.abs(b.col))[0]; return pos(r); }));
    for (const [fx, fy] of feet) for (let y = fy + HB + 6; y <= LOW; y += 3) px(c, dc, sx(fx), sy(y), 1, 2);
    for (let x = feet[0][0]; x <= dx; x += 3) px(c, dc, sx(x), sy(LOW), 2, 1);
    for (let y = LOW; y > dy + HB + 1; y -= 3) px(c, dc, sx(dx), sy(y) - 1, 1, 2);
    E.D.research.forEach(r => { const [x, y] = pos(r); node(c, S, r, x, y, t, sel === r.id); });
    { const X = sx(dx) - HB, Y = sy(dy) - HB, can = dOpen && S.parts >= E.deepCost(S);
      if (sel === 'deep') { px(c, '#ffffff', X - 3, Y - 3, BOX + 6, BOX + 6); px(c, '#070816', X - 2, Y - 2, BOX + 4, BOX + 4); }
      px(c, 'k', X - 1, Y - 1, BOX + 2, BOX + 2); px(c, can ? (blink(t, 2) ? '#ffd34d' : '#f08a24') : dOpen ? '#e98ad8' : '#2a3150', X, Y, BOX, BOX); px(c, '#161a2e', X + 1, Y + 1, BOX - 2, BOX - 2);
      pic(c, 'chart', X, Y, dOpen ? 1 : 0.35);
      const lab = dOpen ? 'LV ' + S.deep : '24 LV'; drawText(c, lab, sx(dx) - Math.floor(textWidth(lab) / 2), Y - 9, dOpen ? '#e98ad8' : '#5a6380');
      hits.push({ box: [X - 3, Y - 3, BOX + 6, BOX + 7], h: 'deep' }); }
    c.restore();
    // which way there is more tree: little arrows at the edges
    const more = [[cam.x > 1, 'l'], [cam.x < TW - cw - 1, 'r'], [cam.y > 1, 'u'], [cam.y < TH - (H - TOP) - 1, 'd']];
    if (blink(t, 1.2)) more.forEach(([on, k]) => { if (!on) return;
      if (k === 'l') { px(c, '#8a93a8', -pad + 2, 106, 1, 5); px(c, '#8a93a8', -pad + 1, 107, 1, 3); px(c, '#8a93a8', -pad, 108, 1, 1); }
      if (k === 'r') { px(c, '#8a93a8', cw - pad - 3, 106, 1, 5); px(c, '#8a93a8', cw - pad - 2, 107, 1, 3); px(c, '#8a93a8', cw - pad - 1, 108, 1, 1); }
      if (k === 'u') { px(c, '#8a93a8', 78, TOP + 3, 5, 1); px(c, '#8a93a8', 79, TOP + 2, 3, 1); px(c, '#8a93a8', 80, TOP + 1, 1, 1); }
      if (k === 'd') { px(c, '#8a93a8', 78, H - 4, 5, 1); px(c, '#8a93a8', 79, H - 3, 3, 1); px(c, '#8a93a8', 80, H - 2, 1, 1); } });
    // the header: the title, your rare parts
    px(c, '#070816', -pad, 0, cw, TOP - 1); px(c, '#2a3150', -pad, TOP - 1, cw, 1);
    drawText(c, 'RESEARCH', 4, 4, '#ffd34d');
    const pt = fmt(S.parts) + ' PARTS'; drawText(c, pt, cw - pad - 3 - textWidth(pt), 4, '#4fd6e8');
  }
  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) { const [bx, by, bw, bh] = hits[i].box; if (x >= bx && x < bx + bw && y >= by && y < by + bh) return hits[i].h; }
    return y >= TOP ? 'none' : null;
  }
  function drag(dx) { if (!cam) return; cam.x -= dx; clampCam(); } // sideways only
  function focus(id) { const r = id === 'deep' ? null : E.R[id]; const p = r ? pos(r) : DEEP(); if (!cam) cam = { x: 0, y: 0 }; const vw = cwNow, vh = H - TOP;
    if (p[0] - cam.x < 14 || p[0] - cam.x > vw - 14 || p[1] - cam.y < 14 || p[1] - cam.y > vh - 14) centerOn(p[0], p[1]); }

  // ---- how projects add up: groups of projects that change the same thing ----
  const x = v => 'x' + (v >= 100 ? fmt(v) : v.toFixed(2));
  const GROUPS = [
    ['Holding to cut', [['h1', l => (l ? l + 1 + ' taps a second' : 'off')]], S => rl(S, 'h1') ? `${rl(S, 'h1') + 1} taps a second while you hold` : 'Not researched yet'],
    ['Tap damage', [['c1', l => 1 + l], ['c5', l => 1.5 ** l], ['g1', l => 1.5 ** l], ['g6', l => 1.5 ** l]], 'x'],
    ['Cutter drone', [['c2', l => l + ' cut' + (l === 1 ? '' : 's') + ' a second'], ['c6', l => 1.5 ** l]], S => `${fmt(rl(S, 'c2') * 1.5 ** rl(S, 'c6'))} cuts a second`],
    ['Section pay', [['c3', l => 1 + l], ['g4', l => 1.5 ** l]], 'x'],
    ['Finishing a ship', [['c4', l => 1 + l], ['f6', l => (l ? 2 : 1)]], 'x'],
    ['Drone output', [['d1', l => 1 + 0.25 * l], ['d3', l => 1.25 ** l], ['d4', l => 1.3 ** l], ['d5', l => 1.5 ** l], ['f4', (l, S) => 1 + l * Math.min(1, 0.01 * S.shipsEver)], ['g2', l => 1.5 ** l], ['g5', l => 2 ** l], ['g6', l => 1.5 ** l], ['deep', (l, S) => 1.12 ** S.deep]], 'x'],
    ['Drone prices', [['d2', l => 0.9 ** l], ['d6', l => 0.85 ** l], ['g3', l => 0.9 ** l]], 'x'],
    ['Credits per scrap', [['t1', l => 1 + 0.25 * l], ['t4', l => 1.3 ** l], ['t6', l => 1.5 ** l]], 'x'],
    ['Alloy', [['t2', l => 1.5 ** l]], 'x'],
    ['Pods', [['t3', l => 1 + 0.5 * l]], S => `come ${x(1 + 0.5 * rl(S, 't3'))} as often and pay ${x(1 + 0.5 * rl(S, 't3'))}`],
    ['Section toughness', [['f1', l => 1 - 0.15 * l]], 'x'],
    ['Rare parts', [['f2', l => 1 + 0.5 * l]], 'x'],
    ['Bigger ships early', [['f3', l => '+' + l + ' class' + (l === 1 ? '' : 'es')], ['f6', l => '+' + l + ' class' + (l === 1 ? '' : 'es')]], S => `+${rl(S, 'f3') + rl(S, 'f6')} ship classes sooner`],
    ['Boss wrecks', [['f5', l => 1 + 0.5 * l]], S => `come ${x(1 + 0.5 * rl(S, 'f5'))} as often and pay ${x(1 + 0.5 * rl(S, 'f5'))}`],
    ['Crew beds', [['r1', l => '+' + l], ['r6', l => '+' + 2 * l]], S => `+${rl(S, 'r1') + 2 * rl(S, 'r6')} beds`],
    ['Crew training', [['r2', l => 1 + 0.3 * l]], 'x'],
    ['Crew bonuses', [['r3', l => 1 + 0.1 * l], ['r6', l => (l ? 1.5 : 1)]], 'x'],
    ['Crew level cap', [['r4', l => '+' + 5 * l]], S => `+${5 * rl(S, 'r4')} levels`],
    ['New recruits', [['r5', l => '+' + 2 * l + ' levels']], S => `start ${2 * rl(S, 'r5')} levels higher`],
    ['Expedition time', [['e1', l => 1 - 0.08 * l], ['e5', l => 0.85 ** l]], S => `${x(Math.max(0.4, (1 - 0.08 * rl(S, 'e1')) * 0.85 ** rl(S, 'e5')))} as long (never below x0.40)`],
    ['Shipyard berths', [['e2', l => '+' + l], ['e6', l => '+' + 2 * l]], S => `+${rl(S, 'e2') + 2 * rl(S, 'e6')} berths (${E.berths(S)} of ${E.D.wright.maxBerths} at most)`],
    ['Expedition loot', [['e3', l => 1 + 0.4 * l], ['e6', l => (l ? 2 : 1)]], 'x'],
    ['Relics on expeditions', [['e4', l => 1 + 0.5 * l]], 'x'],
    ['Contracts and market', [['t5', l => (l ? 'no fee, contracts x2' : 'off')]], S => rl(S, 't5') ? 'Market trades have no fee; contracts pay x2' : 'Not researched yet'],
    ['Debris damage', [['s1', l => 1 - 0.25 * l]], 'x'],
    ['Turret shoots debris', [['s2', l => Math.round(25 * l) + '%']], S => `${25 * rl(S, 's2')}% shot down by itself`],
    ['Debris you shoot', [['s3', l => 2 ** l]], 'x'],
  ];
  const nameOf = id => id === 'deep' ? E.D.deep.n : E.R[id].n;
  const lvOf = (S, id) => id === 'deep' ? S.deep : rl(S, id);
  // for the list: each thing this project changes, the total now, and every project's part in it
  function groupsOf(S, id) {
    return GROUPS.filter(g => g[1].some(m => m[0] === id)).map(([n, ms, tot]) => {
      const parts = ms.map(([mid, f]) => { const v = f(lvOf(S, mid), S); return { id: mid, n: nameOf(mid), lv: lvOf(S, mid), v: typeof v === 'number' ? x(v) : v, num: typeof v === 'number' ? v : null }; });
      const total = tot === 'x' ? x(parts.reduce((t, p) => t * (p.num ?? 1), 1)) : tot(S);
      return { n, total, parts };
    });
  }
  // what one more level would make this project's own part
  function nextOf(S, id) {
    for (const [, ms] of GROUPS) for (const [mid, f] of ms) if (mid === id) { const l = lvOf(S, id), a = f(l, S), b = f(l + 1, S); return { now: typeof a === 'number' ? x(a) : a, next: typeof b === 'number' ? x(b) : b }; }
    return null;
  }

  return { draw, hit, drag, focus, groupsOf, nextOf, NAMES };
})();
