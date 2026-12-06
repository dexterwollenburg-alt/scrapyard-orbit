// Scrapyard Orbit - the contract board (Trade, Contracts): fills the big picture. A big holographic board on the trade
// hall's wall, cluttered with old flickering notices, and on it one glowing paper for each posted contract, in its
// faction's colour: what the job is, how far along you are, what it pays and how long is left. Tap a paper to pick it
// (the panel below shows it in full); empty slots wait for the next job. People browse the board in front of it.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const Board = (() => {
  const W = 160, H = 200, BX = 4, BY = 15, BW = 152, BH = 138, FLOOR = 158;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  const blinkOn = (t, rate, ph = 0) => Math.floor(t / rate + ph) % 2 === 0;
  const ICON = { alloy: 'alloy', scrap: 'scrap', sec: 'torch', ships: 'paper', big: 'skull', pods: 'pod', taps: 'glove' };
  const ROLES = ['trader', 'pilot', 'cutter', 'scav', 'engineer', 'scientist'];
  const STAND = Array.from({ length: 12 }, (_, i) => ({ id: 700 + i, role: ROLES[i % 6], skin: ['#f2c29b', '#c98e5f', '#8d5a3b', '#f7d7b5', '#a86b45'][(i * 3) % 5], hair: ['#3a2a20', '#c8a050', '#1b1b1b', '#8a4a2a', '#d8d0c0', '#5a3a6a'][(i * 5) % 6] }));
  // what a paper says the job is, short enough for the board
  function label(c) {
    if (c.k === 'sec') return (E.D.sections[c.t] ? E.D.sections[c.t].n : 'section').toUpperCase().slice(0, 8);
    return { alloy: 'ALLOY', scrap: 'SCRAP', ships: 'SHIPS', big: 'CRUISERS', pods: 'PODS', taps: 'CUTS' }[c.k] || 'JOB';
  }
  // a clock that reads at a glance: 4:05, or 1:02:03
  const clock = sec => { sec = Math.max(0, Math.ceil(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60, two = v => String(v).padStart(2, '0'); return h ? h + ':' + two(m) + ':' + two(s) : m + ':' + two(s); };
  // text drawn twice the size (for the slots' countdowns)
  function big(c, s, x, y, col) { c.save(); c.translate(x, y); c.scale(2, 2); drawText(c, s, 0, 0, col, '#07101a'); c.restore(); }
  const verb = c => ({ alloy: 'DELIVER', scrap: 'DELIVER', sec: 'CUT OFF', ships: 'SCRAP', big: 'SCRAP', pods: 'CATCH', taps: 'CUT' }[c.k] || 'DO');

  // where each slot's paper sits on the board: three to a row, as many rows as the slots need
  function layout(S) {
    const n = Math.max(S.contracts.length, E.contractSlots(S)), rows = Math.ceil(n / 3), pw = 44, gap = 5;
    const ph = rows <= 2 ? 45 : 31, gy = rows <= 2 ? 6 : 4, top = 37, area = 104, y0 = top + Math.round((area - (rows * ph + (rows - 1) * gy)) / 2);
    return Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / 3), inRow = Math.min(3, n - r * 3), k = i % 3, x0 = Math.round(80 - (inRow * pw + (inRow - 1) * gap) / 2);
      return { x: x0 + k * (pw + gap), y: y0 + r * (ph + gy), w: pw, h: ph, c: S.contracts[i] || null };
    });
  }

  // ---- the hall and the board's frame: drawn once per width ----
  let bg = null, bgKey = '';
  function hall(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); };
    const L = -pad, R = W + pad;
    P('#0b0d1a', L, 0, cw, 10); for (let x = L + 6; x < R; x += 26) { P('#3b4252', x, 7, 16, 2); P('#fff4c0', x + 1, 8, 14, 1); }
    P('#1a2033', L, 10, cw, FLOOR - 10); for (let x = L + 3; x < R; x += 18) P('#141a2b', x, 10, 1, FLOOR - 10);
    P('#141a2b', L, 10, cw, 2);
    // the floor, a step up to the board, warning stripes
    P('#0b0d1a', L, FLOOR - 1, cw, 2); P('#232838', L, FLOOR + 1, cw, H - FLOOR - 1);
    for (let y = FLOOR + 8, k = 0; y < H; y += 8 + k, k++) P('#1b2030', L, y, cw, 1);
    for (let x = L + 12; x < R; x += 24) P('#1b2030', x, FLOOR + 1, 1, H - FLOOR - 1);
    for (let x = L; x < R; x += 6) { P('#f0c020', x, FLOOR - 4, 3, 2); P('#0b0d1a', x + 3, FLOOR - 4, 3, 2); }
    // the board's housing: a thick dark frame with bolts and corner brackets, a projector strip along the bottom
    P('#0b0d1a', BX - 2, BY - 2, BW + 4, BH + 4); P('#3b4252', BX - 1, BY - 1, BW + 2, 1); P('#2a3044', BX - 1, BY + BH, BW + 2, 1);
    P('#3b4252', BX - 1, BY - 1, 1, BH + 2); P('#2a3044', BX + BW, BY - 1, 1, BH + 2);
    P('#07101a', BX, BY, BW, BH);
    for (let x = BX + 6; x < BX + BW - 4; x += 12) for (let y = BY + 4; y < BY + BH - 4; y += 12) P('#0d2230', x, y, 1, 1);
    for (let x = BX + 12; x < BX + BW; x += 24) P('#0a1824', x, BY + 1, 1, BH - 2);
    for (let y = BY + 12; y < BY + BH; y += 24) P('#0a1824', BX + 1, y, BW - 2, 1);
    [[BX - 2, BY - 2], [BX + BW - 4, BY - 2], [BX - 2, BY + BH - 2], [BX + BW - 4, BY + BH - 2]].forEach(([x, y]) => { P('#4a5266', x, y, 6, 6); P('#0b0d1a', x + 1, y + 1, 4, 4); P('#8a93a8', x + 2, y + 2, 2, 2); });
    P('#2a3044', BX + 20, BY + BH + 2, BW - 40, 3); P('#0b0d1a', BX + 20, BY + BH + 5, BW - 40, 1);
    for (let x = BX + 24; x < BX + BW - 22; x += 10) P('#4fd6e8', x, BY + BH + 3, 3, 1);
    // pipes down the walls beside the board, a kiosk on the right, a bench on the left
    P('#2a3044', L, 40, Math.max(0, -L) + 1, 3);
    // a bench on the left
    P('#0b0d1a', 4, 186, 26, 3); P('#4a5266', 5, 186, 24, 1); P('#0b0d1a', 6, 189, 2, 5); P('#0b0d1a', 26, 189, 2, 5);
    return bg;
  }

  // the old notices cluttering the board behind the posted jobs: faint, flickering, half-erased
  const CLUTTER = Array.from({ length: 26 }, (_, i) => {
    const h = hash(i * 131 + 7);
    return { x: BX + 3 + (h % (BW - 26)), y: BY + 18 + ((h >>> 8) % (BH - 34)), w: 14 + ((h >>> 16) % 14), h: 10 + ((h >>> 20) % 12), col: ['#4fd6e8', '#ffd34d', '#e2453c', '#5fd35f', '#c9a6ff'][(h >>> 4) % 5], ph: ((h >>> 12) % 100) / 100 };
  });
  function clutter(c, t) {
    for (const q of CLUTTER) {
      const fl = Math.sin(t * 0.7 + q.ph * 40) > 0.93 ? 0.05 : 0.13;
      c.globalAlpha = fl; px(c, q.col, q.x, q.y, q.w, q.h); c.globalAlpha = fl * 2;
      px(c, q.col, q.x, q.y, q.w, 1); for (let y = q.y + 3; y < q.y + q.h - 1; y += 2) px(c, q.col, q.x + 2, y, Math.max(3, q.w - 4 - ((y * 7 + q.x) % 6)), 1);
    }
    c.globalAlpha = 1;
  }

  // one posted contract on the board
  const born = new Map(); // when each paper first appeared (it beams in)
  function paper(c, S, p, t, now, sel) {
    const ct = p.c, F = E.FAC[ct.f] || { col: '#4fd6e8' }, col = F.col, ready = E.contractReady(S, ct), on = sel === ct.id;
    if (!born.has(ct.id)) born.set(ct.id, t);
    const age = t - born.get(ct.id), bob = on ? -2 : Math.round(Math.sin(t * 1.1 + (ct.id % 97)) * 0.8), x = p.x, y = p.y + bob, w = p.w, h = p.h;
    const grow = Math.min(1, age / 0.5), shown = Math.max(2, Math.round(h * grow));
    c.save(); c.beginPath(); c.rect(x - 2, y - 2, w + 4, shown + 4); c.clip();
    if (on) { c.globalAlpha = 0.3 + 0.15 * Math.sin(t * 5); px(c, '#ffffff', x - 2, y - 2, w + 4, h + 4); }
    c.globalAlpha = on ? 0.42 : 0.24; px(c, col, x, y, w, h);
    c.globalAlpha = 0.5; px(c, '#07101a', x + 1, y + 4, w - 2, h - 5);
    c.globalAlpha = 1;
    const edge = on ? '#ffffff' : ready ? '#5fd35f' : col;
    px(c, edge, x, y, w, 1); px(c, edge, x, y + h - 1, w, 1); px(c, edge, x, y, 1, h); px(c, edge, x + w - 1, y, 1, h);
    px(c, col, x + 1, y + 1, w - 2, 2); // the faction's band across the top
    px(c, '#ffffff', x + w - 5, y + 1, 3, 2); // pin light
    drawSprite(c, ICON[ct.k] || 'paper', x + 3, y + 6, false, PAL, 0.95);
    const prog = E.contractProgress(S, ct), left = Math.max(0, (ct.end - now) / 1000), life = E.D.contractCfg.life[1];
    drawText(c, verb(ct).slice(0, 7), x + 13, y + 6, '#c9d1e0', null);
    drawText(c, label(ct), x + 13, y + 12, '#ffffff', null);
    const pay = '+' + fmt(ct.credits);
    if (h >= 40) {
      drawText(c, fmt(prog) + '/' + fmt(ct.a), x + 3, y + 20, ready ? '#5fd35f' : '#c9d1e0', null);
      drawText(c, pay.slice(0, 10), x + 3, y + 27, '#ffd34d', null);
      let ex = x + 3; if (ct.parts) { drawSprite(c, 'parts', ex, y + 33, false, PAL, 0.9); ex += 10; } if (ct.relic) drawSprite(c, 'star', ex, y + 33, false, PAL, 0.9);
    } else drawText(c, pay.slice(0, 5), x + 3, y + 19, '#ffd34d', null);
    const waits = ready && ct.k !== 'alloy' && ct.k !== 'scrap';
    if (!waits) { // the time left, on a dark plate so it reads easily
      const s = clock(left), tw = textWidth(s), tx = x + w - 3 - tw, ty = y + (h >= 40 ? 20 : 19), low = left < 300;
      px(c, '#07101a', tx - 2, ty - 2, tw + 4, 9); px(c, low ? '#e2453c' : '#4fd6e8', tx - 2, ty - 2, tw + 4, 1);
      drawText(c, s, tx, ty, low ? (blinkOn(t, 0.5) ? '#ff7a6a' : '#e2453c') : '#ffffff', null);
    }
    // how far along (yellow, green when done) and the time left (shrinking, red near the end)
    px(c, '#0b0d1a', x + 2, y + h - 7, w - 4, 2); px(c, ready ? '#5fd35f' : '#ffd34d', x + 2, y + h - 7, Math.max(1, Math.round((w - 4) * Math.min(1, prog / ct.a))), 2);
    const tf = ready && ct.k !== 'alloy' && ct.k !== 'scrap' ? 1 : Math.max(0, Math.min(1, left / Math.max(1, life)));
    px(c, '#0b0d1a', x + 2, y + h - 4, w - 4, 1); px(c, tf < 0.2 ? (blinkOn(t, 0.4) ? '#e2453c' : '#7a2020') : '#4fd6e8', x + 2, y + h - 4, Math.round((w - 4) * tf), 1);
    // holo scanlines and the odd flicker
    c.globalAlpha = 0.12; for (let yy = y + ((Math.floor(t * 6)) % 2); yy < y + h; yy += 2) px(c, '#07101a', x, yy, w, 1);
    if (Math.sin(t * 0.9 + ct.id % 13) > 0.97) { c.globalAlpha = 0.35; px(c, col, x, y + Math.floor((t * 40) % h), w, 2); }
    c.globalAlpha = 1;
    if (age < 0.5) { px(c, '#9ff4ff', x, y + shown - 1, w, 1); }
    c.restore();
    if (ready) { // a green DONE stamp (a finished delivery keeps its clock: it still runs out)
      if (ct.k === 'alloy' || ct.k === 'scrap') { const sx = x + w - 21, sy = y + (h >= 40 ? 29 : 12); px(c, '#0b0d1a', sx - 1, sy - 1, 21, 9); px(c, blinkOn(t, 0.6) ? '#5fd35f' : '#2f7a2f', sx, sy, 19, 7); drawText(c, 'DONE', sx + 2, sy + 1, '#0b0d1a', null); return; }
      const sx = x + w - 21, sy = y + (h >= 40 ? 19 : 18), on2 = blinkOn(t, 0.6);
      px(c, '#0b0d1a', sx - 1, sy - 1, 21, 9); px(c, on2 ? '#5fd35f' : '#2f7a2f', sx, sy, 19, 7); drawText(c, 'DONE', sx + 2, sy + 1, '#0b0d1a', null);
    }
  }
  function empty(c, p, t, k, S, now) {
    const { x, y, w, h } = p;
    c.globalAlpha = 0.5; for (let i = 0; i < w; i += 4) { px(c, '#2a4a5a', x + i, y, 2, 1); px(c, '#2a4a5a', x + i, y + h - 1, 2, 1); }
    for (let j = 0; j < h; j += 4) { px(c, '#2a4a5a', x, y + j, 1, 2); px(c, '#2a4a5a', x + w - 1, y + j, 1, 2); } c.globalAlpha = 1;
    // when this slot gets its job: the next one when the timer runs out, then one every few minutes after that
    const sec = Math.max(0, (S.contractAt - now) / 1000) + k * E.D.contractCfg.every, s = clock(sec), tw = textWidth(s) * 2 + 1, big2 = tw <= w - 4;
    const ly = Math.round(y + h / 2 - (big2 ? 9 : 6));
    drawText(c, 'NEXT JOB', Math.round(x + w / 2 - textWidth('NEXT JOB') / 2), ly, '#5a8a9a', null);
    if (big2) big(c, s, Math.round(x + w / 2 - tw / 2), ly + 7, k ? '#8adfea' : '#ffffff');
    else drawText(c, s, Math.round(x + w / 2 - textWidth(s) / 2), ly + 7, '#ffffff', '#07101a');
  }

  function draw(c, S, t, pad, cw, sel) {
    c.drawImage(hall(pad, cw), -pad, 0);
    const now = Date.now();
    // the board's glow, the old notices, the header and status line
    c.globalAlpha = 0.05 + 0.02 * Math.sin(t * 2); px(c, '#4fd6e8', BX, BY, BW, BH); c.globalAlpha = 1;
    clutter(c, t);
    Interior.neon(c, 'CONTRACTS', 80 - Math.round(textWidth('CONTRACTS') / 2), BY + 4, '#4fd6e8', Math.floor(t * 2.3) % 31 !== 5);
    const slots = E.contractSlots(S), n = S.contracts.length, ready = S.contracts.filter(x => E.contractReady(S, x)).length;
    const hint = (sel === null || sel === undefined) && n && Math.floor(t / 3) % 2, line = hint ? 'TAP A PAPER FOR DETAILS' : `${n}/${slots} POSTED` + (ready ? ` · ${ready} DONE` : '');
    drawText(c, line, Math.round(80 - textWidth(line) / 2), BY + 14, hint ? '#ffd34d' : ready ? '#5fd35f' : '#8a93a8', null);
    const P = layout(S); let k = 0;
    P.forEach(p => { if (!p.c) empty(c, p, t, k++, S, now); });
    P.forEach(p => { if (p.c && p.c.id !== sel) paper(c, S, p, t, now, sel); });
    P.forEach(p => { if (p.c && p.c.id === sel) paper(c, S, p, t, now, sel); }); // the picked one on top
    if (!n) { const s = 'NO JOBS RIGHT NOW'; drawText(c, s, Math.round(80 - textWidth(s) / 2), 90, '#3b5a6a', null); }
    // a ticker along the bottom of the board: where you stand with each faction
    const tk = E.D.factions.map(f => `${f.n.toUpperCase()}: ${E.rankName(E.rankOf(S, f.id)).toUpperCase()}`).join('  ·  ') + '  ·  ', tw = textWidth(tk) + 4;
    c.save(); c.beginPath(); c.rect(BX + 2, BY + BH - 9, BW - 4, 8); c.clip();
    px(c, '#0a1824', BX + 2, BY + BH - 9, BW - 4, 8);
    const off = Math.floor((t * 14) % tw); for (let k = -1; k < 3; k++) drawText(c, tk, BX + 2 - off + k * tw, BY + BH - 7, '#4fd6e8', null);
    c.restore();
    // the projector's light up the board
    c.globalAlpha = 0.04; c.fillStyle = '#4fd6e8'; c.beginPath(); c.moveTo(BX + 20, BY + BH + 2); c.lineTo(BX + BW - 20, BY + BH + 2); c.lineTo(BX + BW, BY + BH - 30); c.lineTo(BX, BY + BH - 30); c.closePath(); c.fill(); c.globalAlpha = 1;
    floor(c, S, t, pad, cw);
  }

  // ---- the hall floor: people reading the board, a queue at the job terminal, mercenaries passing through ----
  // a mercenary in armour, 5 wide and 13 tall, feet at y: helmet and visor, shoulder plates, a gun; walking or standing
  const MERC = [{ a: '#4a5266', d: '#2a3044', v: '#4fd6e8', gun: 'rifle' }, { a: '#7a2020', d: '#3a1010', v: '#ffd34d', gun: 'heavy' }, { a: '#5a6a3a', d: '#2f3a20', v: '#9fe870', gun: 'rifle' }, { a: '#3a3a4a', d: '#1b1b26', v: '#e2453c', gun: 'blade' }];
  function merc(c, x, y, f, t, k, m, walking) {
    x = Math.round(x); const step = walking ? Math.floor(t * 6 + k) % 2 : 0, top = y - 13 + (walking && step ? 1 : 0);
    if (m.gun === 'heavy') px(c, m.d, f > 0 ? x - 2 : x + 5, top + 4, 2, 5); // backpack
    px(c, m.d, x, top, 5, 4); px(c, m.a, x, top, 5, 1); px(c, m.v, f > 0 ? x + 2 : x, top + 2, 3, 1); // helmet, visor
    px(c, m.a, x, top + 4, 5, 5); px(c, m.d, x - 1, top + 4, 7, 1); px(c, '#ffffff22', x + 1, top + 5, 3, 1); px(c, m.d, x, top + 8, 5, 1);
    if (walking) { px(c, m.d, x + (step ? 0 : 1), top + 9, 2, 3); px(c, m.d, x + (step ? 3 : 2), top + 9, 2, 3); }
    else { px(c, m.d, x, top + 9, 2, 3); px(c, m.d, x + 3, top + 9, 2, 3); }
    px(c, '#0b0d1a', x - (walking && step ? 0 : 0), y - 1, 2, 1); px(c, '#0b0d1a', x + 3, y - 1, 2, 1);
    const gx = f > 0 ? x + 2 : x - 5;
    if (m.gun === 'rifle') { px(c, '#1b1b26', gx, top + 6, 8, 1); px(c, '#1b1b26', f > 0 ? gx + 1 : gx + 5, top + 7, 2, 1); }
    else if (m.gun === 'heavy') { px(c, '#1b1b26', gx - 1, top + 5, 10, 2); px(c, '#3b4252', f > 0 ? gx + 8 : gx - 1, top + 5, 1, 2); if (Math.floor(t * 3 + k) % 9 === 0) px(c, '#e2453c', f > 0 ? gx + 9 : gx - 2, top + 5); }
    else { px(c, '#c9d1e0', f > 0 ? x + 5 : x - 1, top + 2, 1, 7); px(c, '#3b4252', f > 0 ? x + 5 : x - 1, top + 9); }
  }
  // the job terminal: a tall booth, its screen facing the queue, printing a job slip now and then
  const TX = 130, TB = 187;
  function terminal(c, t, q) {
    px(c, '#0b0d1a', TX - 1, TB - 25, 12, 26); px(c, '#3b4252', TX, TB - 24, 10, 24); px(c, '#4a5266', TX, TB - 24, 10, 1); px(c, '#2a3044', TX + 7, TB - 23, 3, 22);
    px(c, '#07101a', TX + 1, TB - 21, 6, 8); // the screen
    for (let i = 0; i < 3; i++) px(c, ['#4fd6e8', '#ffd34d', '#4fd6e8'][i], TX + 2, TB - 19 + i * 2, (Math.floor(t * 2 + i) % 3) + 2, 1);
    px(c, '#0b0d1a', TX + 1, TB - 10, 6, 1); // the slot
    if (q < 0.35) { const out = Math.min(4, Math.floor(q * 24)); px(c, '#ffffff', TX + 2, TB - 10, 4, out); }
    Interior.neon(c, 'JOBS', TX - 2, TB - 33, '#ffd34d', Math.floor(t * 1.7) % 23 !== 4);
  }
  // red rope posts in front of the queue
  function ropes(c) { const xs = [80, 96, 112, 126]; xs.forEach((x, i) => { px(c, '#0b0d1a', x, TB, 2, 6); px(c, '#c9d1e0', x, TB - 1, 2, 1); if (i < xs.length - 1) for (let dx = 2; dx < xs[i + 1] - x; dx++) px(c, '#b02a2a', x + dx, TB + 1 + Math.round(Math.sin((dx / (xs[i + 1] - x)) * Math.PI) * 2)); }); }
  function floor(c, S, t, pad, cw) {
    const here = S.crew.filter(cm => cm.at === S.at), seg = Math.floor(t / 45);
    const who = [...here.map(cm => [hash(cm.id * 13 + seg * 7), cm]).sort((p, q) => p[0] - q[0]).map(x => x[1]), ...STAND];
    const L = -pad - 10, span = cw + 20, walkX = (sp, off) => { const q = ((t * Math.abs(sp) + off) % span + span) % span; return sp > 0 ? L + q : L + span - q; };
    const D = []; // things to draw, sorted by where their feet are
    // two reading the board
    D.push([176, () => Interior.hangout(c, 22, 176, who[0], 1, 'point', t, who[0].id)]);
    D.push([178, () => Interior.hangout(c, 44, 178, who[1], -1, 'chat', t, who[1].id)]);
    // the queue at the terminal: every few seconds the one at the front takes a job slip and leaves, and everyone steps up
    const PER = 7, cyc = Math.floor(t / PER), q = (t % PER) / PER, QX = [120, 111, 102, 93, 84], pool = 6;
    const Q = k => { const i = (cyc + k) % pool; return i < 2 ? { merc: MERC[i] } : { cm: who[2 + i] }; };
    D.push([TB, () => terminal(c, t, q)]);
    for (let j = 0; j < 4; j++) { // after the front one leaves (0.4), the rest step up one place (done by 0.55)
      const mv = Math.min(1, Math.max(0, (q - 0.4) / 0.15)), p = Q(q < 0.55 ? j : j + 1), walking = q >= 0.4 && q < 0.55 && j > 0;
      const xx = q < 0.4 ? QX[j] : q < 0.55 ? (j === 0 ? QX[0] : Math.round(QX[j] + (QX[j - 1] - QX[j]) * mv)) : QX[j];
      if (q >= 0.4 && q < 0.55 && j === 0) continue; // the front one is leaving
      const kind = j === 0 && q < 0.4 ? 'arcade' : 'idle';
      D.push([TB - 0.1 * j, () => p.merc ? merc(c, xx, TB, 1, t, j * 3, p.merc, walking) : Interior.hangout(c, xx, TB, p.cm, 1, kind, t, p.cm.id)]);
    }
    if (q >= 0.4) { // the one who got the job walks off with the slip
      const p = Q(0), f = Math.min(1, (q - 0.4) / 0.6), lx = QX[0] + 2 + Math.round(f * 60), ly = TB + 2 + Math.round(f * 10); // out past the end of the ropes
      D.push([ly, () => { if (p.merc) merc(c, lx, ly, 1, t, 7, p.merc, true); else Interior.hangout(c, lx, ly, p.cm, 1, 'chat', t, p.cm.id); px(c, '#ffffff', lx + 5, ly - 7, 2, 3); }]);
    }
    D.push([TB + 5, () => ropes(c)]);
    // a guard by the terminal
    D.push([191, () => merc(c, 147, 191, -1, t, 11, MERC[3], false)]);
    // someone on the bench
    D.push([186, () => Interior.hangout(c, 15, 186, who[8], 0, 'sit', t, who[8].id)]);
    // mercenaries and others crossing the hall
    D.push([170, () => merc(c, walkX(9, 0), 170, 1, t, 1, MERC[0], true)]);
    D.push([170, () => merc(c, walkX(9, 0) - 8, 170, 1, t, 2, MERC[2], true)]);
    D.push([172, () => Interior.hangout(c, Math.round(walkX(-12, 90)), 172, who[9], -1, 'chat', t, who[9].id)]);
    D.push([198, () => merc(c, walkX(-7, 40), 198, -1, t, 4, MERC[1], true)]);
    D.push([199, () => merc(c, walkX(11, 150), 199, 1, t, 5, MERC[3], true)]);
    D.sort((p, q) => p[0] - q[0]).forEach(([, fn]) => fn());
  }
  // which paper a tap lands on: { id } for a contract, { id: null } for anywhere else on the board (puts the paper back)
  function hit(S, x, y) {
    for (const p of layout(S)) if (p.c && x >= p.x - 2 && x <= p.x + p.w + 2 && y >= p.y - 3 && y <= p.y + p.h + 2) return { id: p.c.id };
    return { id: null };
  }
  return { draw, hit };
})();
