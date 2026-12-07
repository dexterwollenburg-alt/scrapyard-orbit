// Scrapyard Orbit - the stock exchange (Trade, Market): fills the big picture, laid out to read at a glance.
// One big screen graphs whatever you have picked (alloy, rare parts, kept scrap or any trade good) over the last half hour,
// with its price in large numbers and how far above or below normal it is. Under it, a list of every market, one per
// line in two columns, each with its change against normal (green up, red down; the good in a rush blinks gold). Tap a
// line to put it on the big screen; the panel below shows it in full. A slow price ticker runs along the top, and on
// the floor traders rush about shouting orders in front of a bank of screens.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const Exchange = (() => {
  const W = 160, H = 200, FLOOR = 172;
  const BG = { x: 4, y: 20, w: 152, h: 62 };            // the big graph screen
  const LX = [4, 82], LY = 90, LW = 74, LH = 8, ROWS = 10; // the list: two columns of rows
  const blinkOn = (t, rate, ph = 0) => Math.floor(t / rate + ph) % 2 === 0;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  const pctS = v => (v >= 1 ? '+' : '-') + Math.round(Math.abs(v - 1) * 100) + '%';
  function big(c, s, x, y, col) { c.save(); c.translate(x, y); c.scale(2, 2); drawText(c, s, 0, 0, col, '#07101a'); c.restore(); }
  const short = n => { n = n.toUpperCase(); return n.length <= 12 ? n : n.replace('PARTS', 'PTS').replace('SHARDS', 'SHRD').replace('CRYSTAL', 'CRYST').slice(0, 12); };

  // every market: the three main ones first, then the trade goods
  const MAIN = { alloy: 'ALLOY', parts: 'RARE PARTS', scrap: 'KEPT SCRAP' };
  const items = () => ['alloy', 'parts', 'scrap', ...E.D.goods.map(g => g.id)];
  const nameOf = k => MAIN[k] || short(E.G[k].n);
  const idxOf = (S, k, now) => (MAIN[k] ? E.priceIdx(k, now) : E.goodIdx(S, S.at, k, now));
  const priceOf = (S, k, now) => (MAIN[k] ? E.price(S, k, false, now) : E.goodPrice(S, S.at, k, now));
  const rowRect = i => ({ x: LX[Math.floor(i / ROWS)], y: LY + (i % ROWS) * LH, w: LW, h: LH });

  // ---- the hall: drawn once per width ----
  let bg = null, bgKey = '';
  function hall(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); };
    const L = -pad;
    P('#141a2b', L, 0, cw, FLOOR); for (let x = L + 5; x < W + pad; x += 20) P('#10162a', x, 0, 1, FLOOR);
    P('#0b0d1a', L, 0, cw, 9);
    P('#0b0d1a', 1, 17, 158, 153); P('#2a3044', 2, 18, 156, 1); P('#07101a', 2, 19, 156, 150);
    for (let x = L; x < W + pad; x += 6) { P('#f0c020', x, FLOOR - 2, 3, 1); P('#0b0d1a', x + 3, FLOOR - 2, 3, 1); }
    P('#0b0d1a', L, FLOOR - 1, cw, 1); P('#232838', L, FLOOR, cw, H - FLOOR);
    for (let y = FLOOR + 7, k = 0; y < H; y += 7 + k, k++) P('#1b2030', L, y, cw, 1);
    for (let x = L + 10; x < W + pad; x += 22) P('#1b2030', x, FLOOR, 1, H - FLOOR);
    return bg;
  }

  // the big screen: name, price in large numbers, change against normal, and the last half hour as a line
  function graph(c, S, k, t, now, rush) {
    const r = BG, idx = idxOf(S, k, now), up = idx >= 1, col = up ? '#5fd35f' : '#e2453c';
    px(c, '#4fd6e8', r.x - 1, r.y - 1, r.w + 2, r.h + 2); px(c, '#07101a', r.x, r.y, r.w, r.h);
    drawText(c, nameOf(k), r.x + 3, r.y + 3, '#ffffff', null);
    drawText(c, pctS(idx) + ' VS NORMAL', r.x + 3, r.y + 10, col, null);
    if (rush.g === k && blinkOn(t, 0.5)) drawText(c, 'RUSH!', r.x + 3 + textWidth(nameOf(k)) + 4, r.y + 3, '#ffd34d', null);
    const pr = fmt(priceOf(S, k, now)), pw = textWidth(pr) * 2 + 1; big(c, pr, r.x + r.w - 3 - pw, r.y + 3, '#ffd34d');
    // the plot, scaled to what it did, with the normal price as a dotted line
    const gx = r.x + 3, gy = r.y + 19, gw = r.w - 6, gh = r.h - 22, step = 40;
    const hist = Array.from({ length: gw }, (_, i) => idxOf(S, k, now - (gw - 1 - i) * step * 1000));
    let lo = Math.min(1, ...hist), hi = Math.max(1, ...hist); const m = (hi - lo) * 0.1 || 0.1; lo -= m; hi += m;
    const Y = v => Math.round(gy + gh - 1 - (v - lo) / (hi - lo) * (gh - 1));
    for (let y = gy; y < gy + gh; y += 8) for (let x = 0; x < gw; x += 8) px(c, '#0d1a26', gx + x, y, 1, 1);
    for (let x = 0; x < gw; x += 3) px(c, '#3b5a6a', gx + x, Y(1), 2, 1);
    hist.forEach((v, x) => {
      const y = Y(v), py = x ? Y(hist[x - 1]) : y, a = Math.min(y, py), b = Math.max(y, py), pc = v >= 1 ? '#5fd35f' : '#e2453c';
      c.globalAlpha = 0.16; px(c, pc, gx + x, y, 1, gy + gh - y); c.globalAlpha = 1;
      px(c, pc, gx + x, a, 1, b - a + 1); px(c, pc, gx + x, a + 1, 1, b - a + 1); // a two-pixel line, easy to follow
    });
    const ly = Y(hist[hist.length - 1]); if (blinkOn(t, 0.4)) px(c, '#ffffff', gx + gw - 3, ly - 1, 3, 3);
    drawText(c, '30 MIN', gx, gy + gh - 6, '#3b5a6a', null); drawText(c, 'NOW', gx + gw - textWidth('NOW') - 4, gy + gh - 6, '#3b5a6a', null);
  }
  // one market in the list: its name and its change against normal
  function row(c, S, i, k, t, now, sel, rush) {
    const r = rowRect(i), idx = idxOf(S, k, now), on = sel === k, hot = rush.g === k && !!S.feat.freight, main = !!MAIN[k];
    if (!main && !S.feat.freight) { px(c, i % 2 ? '#0a1520' : '#0d1c2a', r.x, r.y, r.w, r.h - 1); drawText(c, nameOf(k), r.x + 2, r.y + 1, '#3b4a5a', null); drawSprite(c, 'lock', r.x + r.w - 9, r.y, false, PAL, 0.5); return; }
    px(c, on ? '#1f4a5e' : i % 2 ? '#0a1520' : '#0d1c2a', r.x, r.y, r.w, r.h - 1);
    if (on) { px(c, '#ffffff', r.x, r.y, 1, r.h - 1); px(c, '#ffffff', r.x + r.w - 1, r.y, 1, r.h - 1); }
    drawText(c, nameOf(k), r.x + 2, r.y + 1, hot ? (blinkOn(t, 0.5) ? '#ffd34d' : '#a06a10') : on ? '#ffffff' : main ? '#9ff4ff' : '#c9d1e0', null);
    const pc = pctS(idx); drawText(c, pc, r.x + r.w - 2 - textWidth(pc), r.y + 1, idx >= 1 ? '#5fd35f' : '#e2453c', null);
  }
  // a slow ticker along the top: the three main prices and the rush
  function ticker(c, S, t, now, pad, cw, rush) {
    const parts = Object.keys(MAIN).map(k => [`${MAIN[k]} ${fmt(E.price(S, k, false, now))} ${pctS(E.priceIdx(k, now))}`, E.priceIdx(k, now) >= 1 ? '#5fd35f' : '#e2453c'])
      .concat(S.feat.freight ? [[`RUSH AT ${planetName().toUpperCase()}: ${nameOf(rush.g)} X${E.D.trade.rush}`, '#ffd34d']] : [['TRADE GOODS OPEN WITH YOUR FIRST TOWN', '#8a93a8']]);
    const gap = '   ·   ', tw = parts.reduce((s, [p]) => s + textWidth(p + gap) + 1, 0), off = Math.floor((t * 9) % tw);
    c.save(); c.beginPath(); c.rect(-pad, 1, cw, 7); c.clip();
    for (let x = -pad - off; x < W + pad; x += tw) { let cx = x; for (const [p, col] of parts) { drawText(c, p, cx, 2, col, null); cx += textWidth(p + gap) + 1; } }
    c.restore();
  }
  // the trading floor: a bank of screens at the back and traders of every sort rushing up and down in front of it,
  // stopping to wave their arms and shout orders; one has lost it entirely, and papers flutter down everywhere
  const SUIT = ['#2a3a6a', '#3b4252', '#6a2a2a', '#2a5a3a', '#5a3a6a', '#7a6a4a', '#1b1b2a', '#8a8a96', '#2a5a7a'];
  const PANTS = ['#1b1b2a', '#2a3044', '#3a2a20', '#4a4a56'];
  const SKIN = ['#f2c29b', '#c98e5f', '#8d5a3b', '#f7d7b5', '#a86b45', '#6a4028'];
  const HAIR = ['#3a2a20', '#c8a050', '#1b1b1b', '#8a4a2a', '#d8d0c0', '#5a3a6a', '#c04a2a', '#2a5ad8'];
  const TIE = ['#e2453c', '#ffd34d', '#4fd6e8', '#5fd35f', '#ffffff', '#c86ad8'];
  const LOOKS = Array.from({ length: 10 }, (_, i) => { const h = hash(i * 977 + 31); return {
    suit: SUIT[h % 9], pants: PANTS[(h >>> 4) % 4], skin: SKIN[(h >>> 7) % 6], hair: HAIR[(h >>> 10) % 8], tie: TIE[(h >>> 13) % 6],
    style: (h >>> 16) % 4, hat: (h >>> 18) % 5, glasses: (h >>> 21) % 3 === 0, skirt: (h >>> 23) % 3 === 0,
    sp: 20 + (h >>> 25) % 16, per: 4 + (h >>> 27) % 4, off: (h >>> 3) % 400 }; });
  LOOKS[0].panic = true; LOOKS[0].sp = 42; LOOKS[0].hat = 0;
  const LANES = [185, 190, 195];
  const BUYS = ['BUY!', 'BUY BUY!', 'MOON!', 'ALL IN!', 'MINE!'], SELLS = ['SELL!', 'DUMP IT!', 'SELL NOW!', 'GET OUT!'], OTHER = ['HOLD!', 'WAIT!', 'NOOO!', 'WHY?!'];
  function trader(c, x, y, f, L, t, mode) {
    const P = (col, dx, dy, w = 1, h = 1) => px(c, col, x + (f > 0 ? dx : 4 - dx - (w - 1)), y + dy, w, h);
    const st = mode === 'walk' ? Math.floor(t * 10) % 2 : 0;
    // legs and shoes (a stride when walking), or a skirt over them
    if (L.skirt) { P(L.suit, 0, -5, 5, 2); P(L.skin, 1 - st, -3, 1, 2); P(L.skin, 3 + st, -3, 1, 2); }
    else { P(L.pants, 1 - st, -4, 1, 3); P(L.pants, 3 + st, -4, 1, 3); }
    P('#0b0d1a', 1 - st, -1); P('#0b0d1a', 3 + st, -1);
    // jacket, shirt and tie
    P(L.suit, 0, -9, 5, 5); P('#ffffff', 2, -9, 1, 2); P(L.tie, 2, -8, 1, 3);
    // arms: swinging, waving overhead, or clutching the head
    if (mode === 'shout') { const w = Math.floor(t * 8) % 2; P(L.suit, -1, -11 + w, 1, 3); P(L.suit, 5, -12 + (1 - w), 1, 3); P(L.skin, -1, -12 + w); P(L.skin, 5, -13 + (1 - w)); }
    else if (mode === 'panic') { P(L.suit, -1, -10, 1, 3); P(L.suit, 5, -10, 1, 3); P(L.skin, 0, -12); P(L.skin, 4, -12); }
    else { P(L.suit, -1, -8 + st, 1, 3); P(L.suit, 5, -8 + (1 - st), 1, 3); P(L.skin, -1, -5 + st); P(L.skin, 5, -5 + (1 - st)); }
    // head, face, hair and hat
    P(L.skin, 1, -13, 4, 4); P('#0b0d1a', 3, -12);
    if (L.glasses) P('#0b0d1a', 2, -12, 3, 1);
    if (mode !== 'walk') P('#5a1a1a', 4, -10); // an open, shouting mouth
    if (L.style === 1) P(L.hair, 1, -14, 4, 1);
    if (L.style === 2) { P(L.hair, 1, -14, 4, 1); P(L.hair, 0, -13, 1, 4); }
    if (L.style === 3) { P(L.hair, 1, -14, 2, 1); P(L.hair, 2, -15, 1, 1); }
    if (L.hat === 1) { P(L.tie, 1, -15, 4, 2); P(L.tie, 5, -14); }                   // a cap
    if (L.hat === 2) { P('#1b1b1b', 0, -14, 6, 1); P('#1b1b1b', 1, -17, 4, 3); P('#e2453c', 1, -15, 4, 1); } // a top hat
    if (L.hat === 3) { P('#5fd35f', 1, -14, 4, 1); P('#5fd35f', 5, -13); }          // a trader's green visor
    if (L.panic && Math.floor(t * 6) % 2) { P('#9ff4ff', -2, -15); P('#9ff4ff', 6, -16); } // sweat flying off
  }
  // a speech bubble at head height, out in front of the face (or behind it when the edge of the screen is in the way)
  function bubble(c, s, x, y, f, pad, col) {
    const w = textWidth(s) + 2; let bx = f > 0 ? x + 8 : x - 4 - w; if (bx < -pad + 1 || bx + w > W + pad - 1) bx = f > 0 ? x - 4 - w : x + 8;
    px(c, '#0b0d1a', bx - 1, y - 1, w + 2, 9); px(c, '#ffffff', bx, y, w, 7); px(c, '#ffffff', bx < x ? bx + w : bx - 1, y + 3, 1, 1);
    drawText(c, s, bx + 1, y + 1, col, null);
  }
  function floor(c, S, t, pad) {
    // the bank of screens and its desk
    px(c, '#0b0d1a', 14, 179, 132, 6); px(c, '#3b4252', 15, 180, 130, 2); px(c, '#2a3044', 15, 182, 130, 2);
    for (let i = 0; i < 6; i++) {
      const x = 18 + i * 21; px(c, '#0b0d1a', x, 171, 14, 9); px(c, '#07101a', x + 1, 172, 12, 6);
      for (let j = 0; j < 12; j++) { const v = Math.sin(t * 1.4 + i * 1.7 + j * 0.6) + Math.sin(t * 0.5 + i + j * 0.2); px(c, v > 0 ? '#5fd35f' : '#e2453c', x + 1 + j, 175 - Math.round(v * 1.2), 1, 1); }
    }
    // everyone on the floor: where they are, which way they face and whether they have stopped to shout
    const lo = -pad + 2, span = W + 2 * pad - 10, ppl = LOOKS.map((L, i) => {
      const per = L.panic ? 99 : L.per, stop = 1.3, tt = t + L.off, k = Math.floor(tt / per), ph = tt - k * per;
      const shouting = !L.panic && ph > per - stop, te = k * (per - stop) + Math.min(ph, per - stop);
      const d = (te * L.sp) % (2 * span), x = lo + Math.round(d < span ? d : 2 * span - d);
      return { L, i, x, y: LANES[i % 3], f: d < span ? 1 : -1, mode: L.panic ? 'panic' : shouting ? 'shout' : 'walk', k };
    }).sort((a, b) => a.y - b.y);
    for (const p of ppl) trader(c, p.x, p.y, p.f, p.L, t, p.mode);
    // papers fluttering down over the floor
    for (let i = 0; i < 7; i++) {
      const sp = 9 + (hash(i * 53) % 7), x0 = -pad + (hash(i * 71) % (W + 2 * pad)), u = (t * sp + hash(i * 13) % 40) % 40;
      const x = Math.round(x0 + Math.sin(t * 2 + i) * 4), y = 163 + Math.round(u);
      if (y < 199) px(c, Math.floor(t * 4 + i) % 2 ? '#ffffff' : '#c9d1e0', x, y, Math.floor(t * 3 + i) % 2 ? 2 : 1, 1);
    }
    // what they are shouting
    for (const p of ppl) {
      if (p.mode === 'walk') continue;
      const by = p.y - 16;
      if (p.mode === 'panic') { if (Math.floor(t / 1.1) % 3) bubble(c, ['PANIC!', 'NOOO!', 'SELL!!'][Math.floor(t / 3.3) % 3], p.x, by, p.f, pad, '#e2453c'); continue; }
      const r = hash(p.i * 31 + p.k * 7) % 3, list = [BUYS, SELLS, OTHER][r], s = list[hash(p.k * 17 + p.i) % list.length];
      bubble(c, s, p.x, by, p.f, pad, r === 0 ? '#2f7a2f' : r === 1 ? '#e2453c' : '#3b4252');
    }
  }

  function draw(c, S, t, pad, cw, sel) {
    const now = Date.now(), rush = E.rushAt(S, now), ks = items(); if (!ks.includes(sel) || (!S.feat.freight && !MAIN[sel])) sel = 'alloy';
    c.drawImage(hall(pad, cw), -pad, 0);
    ticker(c, S, t, now, pad, cw, rush);
    Interior.neon(c, 'EXCHANGE', 80 - Math.round(textWidth('EXCHANGE') / 2), 11, '#4fd6e8', Math.floor(t * 2.2) % 27 !== 3);
    graph(c, S, sel, t, now, rush);
    drawText(c, 'TAP A MARKET', 4, 84, '#5a8a9a', null); const vs = 'VS NORMAL'; drawText(c, vs, 156 - textWidth(vs), 84, '#5a8a9a', null);
    ks.slice(0, ROWS * 2).forEach((k, i) => row(c, S, i, k, t, now, sel, rush));
    floor(c, S, t, pad);
  }
  // what a tap lands on: a market's key, or null
  function hit(x, y) {
    const ks = items().slice(0, ROWS * 2);
    for (let i = 0; i < ks.length; i++) { const r = rowRect(i); if (x >= r.x && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h) return ks[i]; }
    return null;
  }
  return { draw, hit };
})();
