// Scrapyard Orbit - the job board in the trade hall (Trade, Contracts and Trade, Daily): fills the big picture.
// A big holographic board on the hall's wall, cluttered with old flickering notices.
//  - Contracts: one glowing paper per posted contract in its faction's colour (the job, progress, pay, a clock). Tap one
//    to pick it (the panel below shows it in full); empty slots count down to their next job.
//  - Daily: the day's three bounties. Tap a finished one to claim it. Under them, the clock to the next bounties and
//    your streak.
// The hall in front is a gathering room: benches and a high table with people talking, newcomers walking in from the
// left to a check-in desk (where they are vetted, and now and then turned away), then queueing at the job terminal,
// taking a job slip and heading out; mercenaries passing through, a guard by the terminal.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const Board = (() => {
  const W = 160, H = 200, BX = 4, BY = 13, BW = 152, BH = 128, FLOOR = 148;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  const blinkOn = (t, rate, ph = 0) => Math.floor(t / rate + ph) % 2 === 0;
  const ICON = { alloy: 'alloy', scrap: 'scrap', sec: 'torch', ships: 'paper', big: 'skull', pods: 'pod', taps: 'glove', exps: 'rocket', crafts: 'wrench', contracts: 'paper', bosses: 'skull', trades: 'graph' };
  const ROLES = ['trader', 'pilot', 'cutter', 'scav', 'engineer', 'scientist'];
  const STAND = Array.from({ length: 16 }, (_, i) => ({ id: 700 + i, role: ROLES[i % 6], skin: ['#f2c29b', '#c98e5f', '#8d5a3b', '#f7d7b5', '#a86b45'][(i * 3) % 5], hair: ['#3a2a20', '#c8a050', '#1b1b1b', '#8a4a2a', '#d8d0c0', '#5a3a6a'][(i * 5) % 6] }));
  function label(c) {
    if (c.k === 'sec') return (E.D.sections[c.t] ? E.D.sections[c.t].n : 'section').toUpperCase().slice(0, 8);
    return { alloy: 'ALLOY', scrap: 'SCRAP', ships: 'SHIPS', big: 'CRUISERS', pods: 'PODS', taps: 'CUTS' }[c.k] || 'JOB';
  }
  const verb = c => ({ alloy: 'DELIVER', scrap: 'DELIVER', sec: 'CUT OFF', ships: 'SCRAP', big: 'SCRAP', pods: 'CATCH', taps: 'CUT' }[c.k] || 'DO');
  // a clock that reads at a glance: 4:05, or 1:02:03
  const clock = sec => { sec = Math.max(0, Math.ceil(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60, two = v => String(v).padStart(2, '0'); return h ? h + ':' + two(m) + ':' + two(s) : m + ':' + two(s); };
  // text drawn twice the size
  function big(c, s, x, y, col) { c.save(); c.translate(x, y); c.scale(2, 2); drawText(c, s, 0, 0, col, '#07101a'); c.restore(); }
  // words wrapped into lines of up to n letters
  function wrap(s, n) { const out = []; let cur = ''; for (const w of s.split(' ')) { if (!cur) cur = w; else if ((cur + ' ' + w).length <= n) cur += ' ' + w; else { out.push(cur); cur = w; } } if (cur) out.push(cur); return out; }
  const midnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };

  // where each contract slot's paper sits: three to a row, as many rows as the slots need
  const TOP = BY + 22, AREA = 94;
  function layout(S) {
    const n = Math.max(S.contracts.length, E.contractSlots(S)), rows = Math.ceil(n / 3), pw = 44, gap = 5;
    const ph = rows <= 2 ? 44 : 29, gy = rows <= 2 ? 5 : 3, y0 = TOP + Math.round((AREA - (rows * ph + (rows - 1) * gy)) / 2);
    return Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / 3), inRow = Math.min(3, n - r * 3), k = i % 3, x0 = Math.round(80 - (inRow * pw + (inRow - 1) * gap) / 2);
      return { x: x0 + k * (pw + gap), y: y0 + r * (ph + gy), w: pw, h: ph, c: S.contracts[i] || null };
    });
  }
  // the three daily bounties
  const dailyLayout = S => S.daily.goals.map((g, i) => ({ x: 6 + i * 50, y: TOP - 2, w: 46, h: 60, g, i }));

  // ---- the hall and the board's frame: drawn once per width ----
  let bg = null, bgKey = '';
  function hall(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); };
    const L = -pad, R = W + pad;
    P('#0b0d1a', L, 0, cw, 9); for (let x = L + 6; x < R; x += 26) { P('#3b4252', x, 6, 16, 2); P('#fff4c0', x + 1, 7, 14, 1); }
    P('#1a2033', L, 9, cw, FLOOR - 9); for (let x = L + 3; x < R; x += 18) P('#141a2b', x, 9, 1, FLOOR - 9);
    P('#141a2b', L, 9, cw, 2);
    // warning stripes along the wall's foot, then the floor plates
    for (let x = L; x < R; x += 6) { P('#f0c020', x, FLOOR - 4, 3, 2); P('#0b0d1a', x + 3, FLOOR - 4, 3, 2); }
    P('#0b0d1a', L, FLOOR - 2, cw, 2); P('#232838', L, FLOOR, cw, H - FLOOR);
    for (let y = FLOOR + 7, k = 0; y < H; y += 7 + k, k++) P('#1b2030', L, y, cw, 1);
    for (let x = L + 12; x < R; x += 24) P('#1b2030', x, FLOOR, 1, H - FLOOR);
    // a worn walkway where people come in from the left
    P('#262c3d', L, 179, cw, 8);
    // the board's housing: a thick dark frame with bolts and corner brackets
    P('#0b0d1a', BX - 2, BY - 2, BW + 4, BH + 4); P('#3b4252', BX - 1, BY - 1, BW + 2, 1); P('#2a3044', BX - 1, BY + BH, BW + 2, 1);
    P('#3b4252', BX - 1, BY - 1, 1, BH + 2); P('#2a3044', BX + BW, BY - 1, 1, BH + 2);
    P('#07101a', BX, BY, BW, BH);
    for (let x = BX + 6; x < BX + BW - 4; x += 12) for (let y = BY + 4; y < BY + BH - 4; y += 12) P('#0d2230', x, y, 1, 1);
    for (let x = BX + 12; x < BX + BW; x += 24) P('#0a1824', x, BY + 1, 1, BH - 2);
    for (let y = BY + 12; y < BY + BH; y += 24) P('#0a1824', BX + 1, y, BW - 2, 1);
    [[BX - 2, BY - 2], [BX + BW - 4, BY - 2], [BX - 2, BY + BH - 2], [BX + BW - 4, BY + BH - 2]].forEach(([x, y]) => { P('#4a5266', x, y, 6, 6); P('#0b0d1a', x + 1, y + 1, 4, 4); P('#8a93a8', x + 2, y + 2, 2, 2); });
    P('#2a3044', L, 40, Math.max(0, -L) + 1, 3);
    return bg;
  }

  // the old notices cluttering the board: faint, flickering, half-erased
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
  // a holo sheet's body: tinted glass, a coloured edge, scanlines (and it beams in when new)
  const born = new Map();
  function sheet(c, key, x, y, w, h, col, edge, on, t, body) {
    if (!born.has(key)) born.set(key, t);
    const age = t - born.get(key), shown = Math.max(2, Math.round(h * Math.min(1, age / 0.5)));
    c.save(); c.beginPath(); c.rect(x - 2, y - 2, w + 4, shown + 4); c.clip();
    if (on) { c.globalAlpha = 0.3 + 0.15 * Math.sin(t * 5); px(c, '#ffffff', x - 2, y - 2, w + 4, h + 4); }
    c.globalAlpha = on ? 0.42 : 0.24; px(c, col, x, y, w, h);
    c.globalAlpha = 0.5; px(c, '#07101a', x + 1, y + 4, w - 2, h - 5); c.globalAlpha = 1;
    px(c, edge, x, y, w, 1); px(c, edge, x, y + h - 1, w, 1); px(c, edge, x, y, 1, h); px(c, edge, x + w - 1, y, 1, h);
    px(c, col, x + 1, y + 1, w - 2, 2); px(c, '#ffffff', x + w - 5, y + 1, 3, 2);
    body();
    c.globalAlpha = 0.12; for (let yy = y + ((Math.floor(t * 6)) % 2); yy < y + h; yy += 2) px(c, '#07101a', x, yy, w, 1);
    if (Math.sin(t * 0.9 + (key % 13)) > 0.97) { c.globalAlpha = 0.35; px(c, col, x, y + Math.floor((t * 40) % h), w, 2); }
    c.globalAlpha = 1;
    if (age < 0.5) px(c, '#9ff4ff', x, y + shown - 1, w, 1);
    c.restore();
  }
  function stamp(c, s, x, y, col, dark) { const w = textWidth(s) + 4; px(c, '#0b0d1a', x - 1, y - 1, w + 2, 9); px(c, col, x, y, w, 7); drawText(c, s, x + 2, y + 1, dark || '#0b0d1a', null); }

  // ---- contracts ----
  function paper(c, S, p, t, now, sel) {
    const ct = p.c, col = (E.FAC[ct.f] || { col: '#4fd6e8' }).col, ready = E.contractReady(S, ct), on = sel === ct.id;
    const bob = on ? -2 : Math.round(Math.sin(t * 1.1 + (ct.id % 97)) * 0.8), x = p.x, y = p.y + bob, w = p.w, h = p.h, tall = h >= 40;
    const prog = E.contractProgress(S, ct), left = Math.max(0, (ct.end - now) / 1000), life = E.D.contractCfg.life[1], deliver = ct.k === 'alloy' || ct.k === 'scrap', waits = ready && !deliver;
    sheet(c, ct.id, x, y, w, h, col, on ? '#ffffff' : ready ? '#5fd35f' : col, on, t, () => {
      drawSprite(c, ICON[ct.k] || 'paper', x + 3, y + 5, false, PAL, 0.95);
      drawText(c, verb(ct).slice(0, 7), x + 13, y + 5, '#c9d1e0', null);
      drawText(c, label(ct), x + 13, y + 11, '#ffffff', null);
      const pay = '+' + fmt(ct.credits), ry = tall ? 19 : 17;
      if (tall) {
        drawText(c, fmt(prog) + '/' + fmt(ct.a), x + 3, y + ry, ready ? '#5fd35f' : '#c9d1e0', null);
        drawText(c, pay.slice(0, 10), x + 3, y + 26, '#ffd34d', null);
        let ex = x + 3; if (ct.parts) { drawSprite(c, 'parts', ex, y + 32, false, PAL, 0.9); ex += 10; } if (ct.relic) drawSprite(c, 'star', ex, y + 32, false, PAL, 0.9);
      } else drawText(c, pay.slice(0, 5), x + 3, y + ry, '#ffd34d', null);
      const bp = tall ? h - 7 : h - 5, bt = tall ? h - 4 : h - 2;
      px(c, '#0b0d1a', x + 2, y + bp, w - 4, 2); px(c, ready ? '#5fd35f' : '#ffd34d', x + 2, y + bp, Math.max(1, Math.round((w - 4) * Math.min(1, prog / ct.a))), 2);
      const tf = waits ? 1 : Math.max(0, Math.min(1, left / life));
      px(c, '#0b0d1a', x + 2, y + bt, w - 4, 1); px(c, tf < 0.2 ? (blinkOn(t, 0.4) ? '#e2453c' : '#7a2020') : '#4fd6e8', x + 2, y + bt, Math.round((w - 4) * tf), 1);
      if (!waits) { // the time left, on a dark plate so it reads easily
        const s = clock(left), tw = textWidth(s), tx = x + w - 3 - tw, ty = y + ry, low = left < 300;
        px(c, '#07101a', tx - 2, ty - 2, tw + 4, 9); px(c, low ? '#e2453c' : '#4fd6e8', tx - 2, ty - 2, tw + 4, 1);
        drawText(c, s, tx, ty, low ? (blinkOn(t, 0.5) ? '#ff7a6a' : '#e2453c') : '#ffffff', null);
      }
    });
    if (ready) stamp(c, 'DONE', x + w - 21, waits ? y + (tall ? 18 : 16) : y + (tall ? 28 : 10), blinkOn(t, 0.6) ? '#5fd35f' : '#2f7a2f');
  }
  function empty(c, p, k, S, now) {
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
  function drawContracts(c, S, t, sel) {
    const now = Date.now(), slots = E.contractSlots(S), n = S.contracts.length, ready = S.contracts.filter(x => E.contractReady(S, x)).length;
    Interior.neon(c, 'CONTRACTS', 80 - Math.round(textWidth('CONTRACTS') / 2), BY + 3, '#4fd6e8', Math.floor(t * 2.3) % 31 !== 5);
    const hint = (sel === null || sel === undefined) && n && Math.floor(t / 3) % 2, line = hint ? 'TAP A PAPER FOR DETAILS' : `${n}/${slots} POSTED` + (ready ? ` · ${ready} DONE` : '');
    drawText(c, line, Math.round(80 - textWidth(line) / 2), BY + 13, hint ? '#ffd34d' : ready ? '#5fd35f' : '#8a93a8', null);
    const P = layout(S); let k = 0;
    P.forEach(p => { if (!p.c) empty(c, p, k++, S, now); });
    P.forEach(p => { if (p.c && p.c.id !== sel) paper(c, S, p, t, now, sel); });
    P.forEach(p => { if (p.c && p.c.id === sel) paper(c, S, p, t, now, sel); });
    ticker(c, t, E.D.factions.map(f => `${f.n.toUpperCase()}: ${E.rankName(E.rankOf(S, f.id)).toUpperCase()}`).join('  ·  ') + '  ·  ', '#4fd6e8');
  }

  // ---- daily bounties ----
  function bounty(c, S, p, t) {
    const g = p.g, prog = Math.min(g.a, E.dailyProgress(S, g)), ready = !g.done && prog >= g.a, pay = E.dailyPay(S), { x, w, h } = p, y = p.y + Math.round(Math.sin(t * 1.1 + p.i * 2) * 0.8);
    const col = g.done ? '#5a6478' : '#e2453c';
    if (g.done) c.globalAlpha = 0.55;
    sheet(c, 9000 + p.i, x, y, w, h, col, ready ? (blinkOn(t, 0.4) ? '#5fd35f' : '#ffffff') : col, ready, t, () => {
      drawText(c, 'BOUNTY', x + 3, y + 5, g.done ? '#8a93a8' : '#ffd34d', null);
      drawSprite(c, ICON[g.k] || 'paper', x + w - 11, y + 4, false, PAL, 0.95);
      wrap(E.dailyText(g).toUpperCase(), 10).slice(0, 3).forEach((ln, j) => drawText(c, ln, x + 3, y + 15 + j * 7, '#ffffff', null));
      if (!ready && !g.done) drawText(c, fmt(prog) + '/' + fmt(g.a), x + 3, y + 37, '#c9d1e0', null);
      drawText(c, ('+' + fmt(pay.credits)).slice(0, 7), x + 3, y + 44, '#ffd34d', null);
      drawSprite(c, 'parts', x + w - 11, y + 42, false, PAL, 0.9);
      px(c, '#0b0d1a', x + 2, y + h - 6, w - 4, 2); px(c, ready || g.done ? '#5fd35f' : '#ffd34d', x + 2, y + h - 6, Math.max(1, Math.round((w - 4) * prog / g.a)), 2);
    });
    c.globalAlpha = 1;
    if (g.done) stamp(c, 'PAID', x + 3, y + 36, '#8a93a8');
    else if (ready) stamp(c, 'CLAIM', x + 3, y + 36, blinkOn(t, 0.5) ? '#5fd35f' : '#ffd34d');
  }
  function drawDaily(c, S, t) {
    const dl = S.daily, K = E.D.dailyCfg, streak = dl.streak || 0, left = dl.goals.filter(g => !g.done).length, can = dl.goals.some(g => !g.done && E.dailyProgress(S, g) >= g.a);
    Interior.neon(c, 'DAILIES', 80 - Math.round(textWidth('DAILIES') / 2), BY + 3, '#ffd34d', Math.floor(t * 2.1) % 29 !== 7);
    const line = can ? (Math.floor(t / 2) % 2 ? 'TAP A FINISHED BOUNTY TO CLAIM' : 'BOUNTY READY!') : left ? `${3 - left}/3 CLAIMED` : 'ALL CLEAR · CRATE PAID';
    drawText(c, line, Math.round(80 - textWidth(line) / 2), BY + 13, can ? '#5fd35f' : '#8a93a8', null);
    dailyLayout(S).forEach(p => bounty(c, S, p, t));
    // the clock to the next bounties, big
    const cy = TOP + 61, s = clock(midnight() / 1000), tw = textWidth(s) * 2 + 1;
    drawText(c, 'NEW BOUNTIES IN', Math.round(80 - textWidth('NEW BOUNTIES IN') / 2), cy, '#5a8a9a', null);
    big(c, s, Math.round(80 - tw / 2), cy + 7, '#ffffff');
    // the streak: a pip per day, up to the cap
    const sy = cy + 19, st = `STREAK ${streak} DAY${streak === 1 ? '' : 'S'} · DRONES +${Math.round(Math.min(K.streakMax, streak) * K.streakBonus * 100)}%`;
    drawText(c, st, Math.round(80 - textWidth(st) / 2), sy, '#ffd34d', null);
    const pw = 5, gap = 1, n = K.streakMax, x0 = Math.round(80 - (n * (pw + gap) - gap) / 2);
    for (let i = 0; i < n; i++) { const on = i < streak; px(c, on ? '#ffd34d' : '#3b5a6a', x0 + i * (pw + gap), sy + 7, pw, 3); if (!on) px(c, '#07101a', x0 + i * (pw + gap) + 1, sy + 8, pw - 2, 1); if (on && i === streak - 1 && blinkOn(t, 0.5)) px(c, '#ffffff', x0 + i * (pw + gap), sy + 7, pw, 1); }
    ticker(c, t, 'CLEAR ALL THREE FOR A RELIC CRATE AND A STREAK DAY  ·  EACH STREAK DAY: DRONES +' + Math.round(K.streakBonus * 100) + '%  ·  MISS A DAY AND IT STARTS OVER  ·  ', '#ffd34d');
  }

  // a ticker along the bottom of the board
  function ticker(c, t, tk, col) {
    const tw = textWidth(tk) + 4;
    c.save(); c.beginPath(); c.rect(BX + 2, BY + BH - 9, BW - 4, 8); c.clip();
    px(c, '#0a1824', BX + 2, BY + BH - 9, BW - 4, 8);
    const off = Math.floor((t * 14) % tw); for (let k = -1; k < 3; k++) drawText(c, tk, BX + 2 - off + k * tw, BY + BH - 7, col, null);
    c.restore();
  }

  function draw(c, S, t, pad, cw, sel, mode) {
    c.drawImage(hall(pad, cw), -pad, 0);
    c.globalAlpha = 0.05 + 0.02 * Math.sin(t * 2); px(c, mode === 'daily' ? '#ffd34d' : '#4fd6e8', BX, BY, BW, BH); c.globalAlpha = 1;
    clutter(c, t);
    if (mode === 'daily') drawDaily(c, S, t); else drawContracts(c, S, t, sel);
    floor(c, S, t, pad, cw);
  }

  // ---- the hall floor ----
  // a mercenary in armour, 5 wide and 13 tall, feet at y: helmet and visor, shoulder plates, a gun; walking or standing
  const MERC = [{ a: '#4a5266', d: '#2a3044', v: '#4fd6e8', gun: 'rifle' }, { a: '#7a2020', d: '#3a1010', v: '#ffd34d', gun: 'heavy' }, { a: '#5a6a3a', d: '#2f3a20', v: '#9fe870', gun: 'rifle' }, { a: '#3a3a4a', d: '#1b1b26', v: '#e2453c', gun: 'blade' }];
  function merc(c, x, y, f, t, k, m, walking) {
    x = Math.round(x); y = Math.round(y); const step = walking ? Math.floor(t * 6 + k) % 2 : 0, top = y - 13 + (walking && step ? 1 : 0);
    if (m.gun === 'heavy') px(c, m.d, f > 0 ? x - 2 : x + 5, top + 4, 2, 5);
    px(c, m.d, x, top, 5, 4); px(c, m.a, x, top, 5, 1); px(c, m.v, f > 0 ? x + 2 : x, top + 2, 3, 1);
    px(c, m.a, x, top + 4, 5, 5); px(c, m.d, x - 1, top + 4, 7, 1); px(c, '#ffffff22', x + 1, top + 5, 3, 1); px(c, m.d, x, top + 8, 5, 1);
    if (walking) { px(c, m.d, x + (step ? 0 : 1), top + 9, 2, 3); px(c, m.d, x + (step ? 3 : 2), top + 9, 2, 3); }
    else { px(c, m.d, x, top + 9, 2, 3); px(c, m.d, x + 3, top + 9, 2, 3); }
    px(c, '#0b0d1a', x, y - 1, 2, 1); px(c, '#0b0d1a', x + 3, y - 1, 2, 1);
    const gx = f > 0 ? x + 2 : x - 5;
    if (m.gun === 'rifle') { px(c, '#1b1b26', gx, top + 6, 8, 1); px(c, '#1b1b26', f > 0 ? gx + 1 : gx + 5, top + 7, 2, 1); }
    else if (m.gun === 'heavy') { px(c, '#1b1b26', gx - 1, top + 5, 10, 2); px(c, '#3b4252', f > 0 ? gx + 8 : gx - 1, top + 5, 1, 2); if (Math.floor(t * 3 + k) % 9 === 0) px(c, '#e2453c', f > 0 ? gx + 9 : gx - 2, top + 5); }
    else { px(c, '#c9d1e0', f > 0 ? x + 5 : x - 1, top + 2, 1, 7); px(c, '#3b4252', f > 0 ? x + 5 : x - 1, top + 9); }
  }
  // anyone on the floor: a mercenary or one of the crew
  function body(c, p, x, y, f, t, kind, walking) { if (p.merc) merc(c, x, y, f, t, p.k, p.merc, walking); else Interior.hangout(c, Math.round(x), Math.round(y), p.cm, f, walking ? 'chat' : kind, t, p.cm.id); }

  // where things stand on the floor
  const DESK = { x: 10, w: 30, y: 176 }, STOP = 46, LANE = 183; // the check-in desk; where a newcomer stands to be checked; the walkway
  const TX = 136, TB = 183, QX = [128, 119, 110, 101, 92, 83, 74]; // the job terminal (x, base) and the queue's places
  // the job terminal: a tall booth with a screen facing the queue, printing a job slip while someone uses it; its sign on a dark plate
  function terminal(c, t, printing) {
    px(c, '#0b0d1a', TX - 1, TB - 25, 12, 26); px(c, '#3b4252', TX, TB - 24, 10, 24); px(c, '#4a5266', TX, TB - 24, 10, 1); px(c, '#2a3044', TX + 7, TB - 23, 3, 22);
    px(c, '#07101a', TX + 1, TB - 21, 6, 8);
    for (let i = 0; i < 3; i++) px(c, ['#4fd6e8', '#ffd34d', '#4fd6e8'][i], TX + 2, TB - 19 + i * 2, (Math.floor(t * 2 + i) % 3) + 2, 1);
    px(c, '#0b0d1a', TX + 1, TB - 10, 6, 1);
    if (printing > 0) px(c, '#ffffff', TX + 2, TB - 10, 4, Math.min(4, Math.ceil(printing * 4)));
    const sx = TX + 5 - Math.round(textWidth('JOBS') / 2), sy = TB - 33;
    px(c, '#0b0d1a', sx - 3, sy - 3, textWidth('JOBS') + 6, 10); px(c, '#3b4252', sx - 3, sy - 3, textWidth('JOBS') + 6, 1); px(c, '#3b4252', TX + 4, sy + 7, 2, 2);
    Interior.neon(c, 'JOBS', sx, sy, '#ffd34d', Math.floor(t * 1.7) % 23 !== 4);
  }
  // red rope posts in front of the queue
  function ropes(c) { const xs = [70, 86, 102, 118, 132]; xs.forEach((x, i) => { px(c, '#0b0d1a', x, TB, 2, 6); px(c, '#c9d1e0', x, TB - 1, 2, 1); if (i < xs.length - 1) for (let dx = 2; dx < xs[i + 1] - x; dx++) px(c, '#b02a2a', x + dx, TB + 1 + Math.round(Math.sin((dx / (xs[i + 1] - x)) * Math.PI) * 2)); }); }
  // the check-in desk: a counter with a sign, a scanner arm, a clerk behind it
  function desk(c, t, scan) {
    const { x, w, y } = DESK;
    px(c, '#0b0d1a', x - 1, y - 9, w + 2, 10); px(c, '#4a5266', x, y - 9, w, 2); px(c, '#3b4252', x, y - 7, w, 7); px(c, '#2a3044', x, y - 2, w, 2);
    drawText(c, 'CHECK IN', x + 1, y - 6, '#4fd6e8', null);
    px(c, '#0b0d1a', x + w - 2, y - 16, 2, 8); px(c, '#0b0d1a', x + w - 2, y - 16, 6, 2); // the scanner arm reaching out over the counter's end
    px(c, scan === 'no' ? '#e2453c' : scan ? '#5fd35f' : (blinkOn(t, 0.7) ? '#4fd6e8' : '#2a6a7a'), x + w + 3, y - 15, 2, 1);
  }
  // the scan beam sweeping a newcomer
  function beam(c, x, y, t, col) { const k = Math.floor((t * 10) % 12); c.globalAlpha = 0.25; px(c, col, x - 1, y - 13, 7, 13); c.globalAlpha = 0.8; px(c, col, x - 1, y - 13 + k, 7, 1); c.globalAlpha = 1; }
  // a bench seen side on: a solid seat that hides the legs of whoever sits on it
  function bench(c, x, y, w) { px(c, '#0b0d1a', x - 1, y - 5, w + 2, 7); px(c, '#8a5a32', x, y - 4, w, 1); px(c, '#6a4a2a', x, y - 3, w, 2); px(c, '#2a3044', x, y - 1, w, 2); px(c, '#4a5266', x + 2, y + 1, 2, 1); px(c, '#4a5266', x + w - 4, y + 1, 2, 1); }
  // people sat on a bench, side on and facing each other: [x, facing, who (crew or a mercenary)]
  function seated(c, x, y, w, sits, t) { sits.forEach(([sx, f, p]) => p.merc ? merc(c, sx, y + 1, f, t, p.k || 0, p.merc, false) : Interior.hangout(c, sx, y + 1, p, f, 'chat', t, p.id)); bench(c, x, y, w); }
  function table(c, x, y) { px(c, '#0b0d1a', x - 5, y - 9, 11, 2); px(c, '#4a5266', x - 5, y - 9, 11, 1); px(c, '#0b0d1a', x, y - 7, 1, 7); px(c, '#0b0d1a', x - 2, y - 1, 5, 1); }
  function mugs(c, x, y, t) { px(c, '#c9d1e0', x - 3, y - 11, 2, 2); px(c, '#ffd34d', x + 2, y - 11, 2, 2); if (Math.floor(t * 2) % 3 === 0) px(c, '#ffffff', x - 3, y - 13); }
  function plant(c, x, y) { px(c, '#6a4a2a', x, y - 4, 6, 4); px(c, '#3a2a1a', x, y - 4, 6, 1); px(c, '#2f7a2f', x - 1, y - 9, 8, 5); px(c, '#5fd35f', x + 1, y - 11, 3, 3); px(c, '#2f7a2f', x + 4, y - 12, 2, 4); }
  function vending(c, x, y, t) { px(c, '#0b0d1a', x - 1, y - 21, 12, 22); px(c, '#7a2020', x, y - 20, 10, 20); px(c, '#07101a', x + 1, y - 18, 6, 12); for (let i = 0; i < 3; i++) px(c, ['#ffd34d', '#4fd6e8', '#5fd35f'][i], x + 2, y - 16 + i * 4, 4, 2); px(c, blinkOn(t, 0.8) ? '#ffffff' : '#c9d1e0', x + 8, y - 15, 1, 3); px(c, '#0b0d1a', x + 1, y - 4, 6, 2); }

  // the walk-in queue: newcomers come in from the left, get checked at the desk, queue at the terminal, take a job slip, leave
  let Q = null, last = null;
  function sim(t, who, pad) {
    const dt = last === null ? 0 : Math.max(0, Math.min(0.1, t - last)); last = t;
    if (!Q) { // a few already in the queue when the screen opens
      Q = { list: [], n: 0, next: 2 };
      for (let i = 0; i < 4; i++) Q.list.push(person(who, i === 0 ? 'use' : 'line', QX[i], LANE, i === 0 ? 4 : 0));
    }
    Q.next -= dt;
    const active = Q.list.filter(p => p.st !== 'out' && p.st !== 'rej').length;
    if (Q.next <= 0 && active < 8) { Q.list.push(person(who, 'in', -pad - 8, LANE, 0)); Q.next = 5 + (hash(Q.n * 7 + 3) % 30) / 10; } // a little faster than the terminal serves, so the line slowly fills
    const atDesk = Q.list.filter(p => p.st === 'in' || p.st === 'scan'), line = Q.list.filter(p => p.st === 'go' || p.st === 'line' || p.st === 'use');
    for (const p of Q.list) {
      if (p.st === 'in' || p.st === 'scan') {
        const r = atDesk.indexOf(p), tx = STOP - r * 9;
        if (p.st === 'in') { walk(p, tx, LANE, dt, 14); if (r === 0 && p.on) { p.st = 'scan'; p.tm = 2.6; p.f = -1; } }
        else { p.tm -= dt; if (p.tm <= 0) { if (p.bad) { p.st = 'rej'; p.f = -1; } else { p.st = 'go'; p.f = 1; } } }
      } else if (p.st === 'go' || p.st === 'line') {
        const r = line.indexOf(p); walk(p, QX[Math.min(r, QX.length - 1)], LANE, dt, 12);
        if (p.on) { p.st = 'line'; p.f = 1; if (r === 0) { p.st = 'use'; p.tm = 8; } }
      } else if (p.st === 'use') { p.f = 1; p.tm -= dt; if (p.tm <= 0) { p.st = 'out'; } }
      else if (p.st === 'out') walk(p, W + pad + 12, 192, dt, 13);
      else if (p.st === 'rej') walk(p, -pad - 14, 187, dt, 11);
    }
    Q.list = Q.list.filter(p => !((p.st === 'out' && p.x > W + pad + 8) || (p.st === 'rej' && p.x < -pad - 10)));
    function person(who, st, x, y, tm) { const n = Q.n++, m = n % 3 === 1; return { st, x, y, tm, f: 1, on: false, k: n * 5, bad: n % 6 === 5, merc: m ? MERC[n % 4] : null, cm: m ? null : who[4 + (n % 10)] }; }
    function walk(p, tx, ty, dt, sp) { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); if (d < 0.6) { p.x = tx; p.y = ty; p.on = true; return; } p.on = false; const s = Math.min(d, sp * dt); p.x += dx / d * s; p.y += dy / d * s; if (Math.abs(dx) > 0.5) p.f = dx > 0 ? 1 : -1; }
  }

  function floor(c, S, t, pad, cw) {
    const here = S.crew.filter(cm => cm.at === S.at), seg = Math.floor(t / 45);
    const who = [...here.map(cm => [hash(cm.id * 13 + seg * 7), cm]).sort((p, q) => p[0] - q[0]).map(x => x[1]), ...STAND];
    sim(t, who, pad);
    const L = -pad - 10, span = cw + 20, walkX = (sp, off) => { const q = ((t * Math.abs(sp) + off) % span + span) % span; return sp > 0 ? L + q : L + span - q; };
    const D = [], at = (y, fn) => D.push([y, fn]);
    // the back of the room (seating only here, where nobody walks behind it): benches with people sat talking, a high table, a plant
    at(157, () => seated(c, 30, 157, 28, [[35, 1, who[0]], [48, -1, who[1]]], t));
    at(157.5, () => seated(c, 96, 157, 28, [[101, 1, who[2]], [114, -1, { merc: MERC[0], k: 3 }]], t));
    at(160, () => { Interior.hangout(c, 68, 160, who[3], 1, 'chat', t, who[3].id); table(c, 78, 160); mugs(c, 78, 160, t); merc(c, 83, 160, -1, t, 9, MERC[2], false); });
    at(156.5, () => seated(c, 0, 156, 24, [[3, 1, who[5]], [16, -1, who[6]]], t)); at(156, () => plant(c, 146, 156));
    // mercenaries and others crossing behind the desk and the queue
    at(168, () => merc(c, walkX(9, 0), 168, 1, t, 1, MERC[0], true));
    at(168, () => merc(c, walkX(9, 0) - 8, 168, 1, t, 2, MERC[3], true));
    at(170, () => Interior.hangout(c, Math.round(walkX(-12, 90)), 170, who[14], -1, 'chat', t, who[14].id));
    // the check-in desk with its clerk, and whoever is being checked
    const scanning = Q.list.find(p => p.st === 'scan'), verdict = scanning ? (scanning.tm < 0.8 ? (scanning.bad ? 'no' : 'ok') : 'busy') : null;
    at(176, () => { Interior.hangout(c, 22, 172, who[15], 1, 'chat', t, who[15].id); desk(c, t, verdict === 'no' ? 'no' : verdict); });
    // the job terminal, the queue, the ropes, the guard
    const user = Q.list.find(p => p.st === 'use');
    at(TB, () => terminal(c, t, user ? Math.max(0, (2.5 - user.tm) / 1.5) : 0));
    for (const p of Q.list) at(p.y + (p.st === 'out' ? 0.2 : 0), () => {
      body(c, p, p.x, p.y, p.f, t, p.st === 'use' ? 'arcade' : 'idle', !p.on && p.st !== 'scan' && p.st !== 'use');
      if (p.st === 'scan') beam(c, p.x, p.y, t, verdict === 'no' ? '#e2453c' : verdict === 'ok' ? '#5fd35f' : '#4fd6e8');
      if (p.st === 'out') px(c, '#ffffff', Math.round(p.x) + 5, Math.round(p.y) - 7, 2, 3); // the job slip
      if (p.st === 'rej' && p.x > -pad) drawText(c, '!', Math.round(p.x) + 1, Math.round(p.y) - 20, '#e2453c', '#0b0d1a');
    });
    at(TB + 5, () => ropes(c));
    at(188, () => merc(c, 150, 188, -1, t, 11, MERC[3], false));
    // the front of the room: a bench with two sat chatting (seen from behind), a plant, mercenaries walking past
    at(194, () => plant(c, 88, 194)); at(194, () => plant(c, 4, 194));
    at(198, () => merc(c, walkX(-7, 40), 198, -1, t, 4, MERC[1], true));
    at(199.5, () => merc(c, walkX(11, 150), 199, 1, t, 5, MERC[2], true));
    D.sort((p, q) => p[0] - q[0]).forEach(([, fn]) => fn());
  }

  // what a tap lands on. Contracts: { id } for a paper, { id: null } elsewhere (puts the paper back). Daily: { daily: i }.
  function hit(S, x, y, mode) {
    if (mode === 'daily') { for (const p of dailyLayout(S)) if (x >= p.x - 2 && x <= p.x + p.w + 2 && y >= p.y - 3 && y <= p.y + p.h + 2) return { daily: p.i }; return null; }
    for (const p of layout(S)) if (p.c && x >= p.x - 2 && x <= p.x + p.w + 2 && y >= p.y - 3 && y <= p.y + p.h + 2) return { id: p.c.id };
    return { id: null };
  }
  return { draw, hit };
})();
