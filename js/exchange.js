// Scrapyard Orbit - the stock exchange (Trade, Market): fills the big picture. A ticker of prices scrolls along the top;
// three big screens graph alloy, rare parts and kept scrap over the last half hour; a board below lists every trade good
// with its price at this planet (the one in a rush blinks gold). Tap a graph or a good to pick it: the panel below shows
// it in full. On the floor, traders sit at a long bank of screens and others shout their orders.
// Drawn in the scene's world coordinates (160 x 200, plus `pad` on each side when the screen is wider).
const Exchange = (() => {
  const W = 160, H = 200, FLOOR = 160;
  const MAIN = [['alloy', 'ALLOY'], ['parts', 'PARTS'], ['scrap', 'SCRAP']];
  const GX = 4, GY = 27, GW = 49, GH = 52, GG = 2; // the three graph screens
  const TX = 4, TY = 96, TW = 37, TH = 13, TG = 1; // the goods board's tiles (4 to a row)
  const blinkOn = (t, rate, ph = 0) => Math.floor(t / rate + ph) % 2 === 0;
  const hash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
  const ROLES = ['trader', 'pilot', 'cutter', 'scav', 'engineer', 'scientist'];
  const STAND = Array.from({ length: 12 }, (_, i) => ({ id: 800 + i, role: i % 2 ? 'trader' : ROLES[i % 6], skin: ['#f2c29b', '#c98e5f', '#8d5a3b', '#f7d7b5', '#a86b45'][(i * 3) % 5], hair: ['#3a2a20', '#c8a050', '#1b1b1b', '#8a4a2a', '#d8d0c0', '#5a3a6a'][(i * 5) % 6] }));
  const pctS = v => (v >= 1 ? '+' : '-') + Math.round(Math.abs(v - 1) * 100) + '%';
  const graphRect = i => ({ x: GX + i * (GW + GG), y: GY, w: GW, h: GH });
  const tileRect = i => ({ x: TX + (i % 4) * (TW + TG), y: TY + Math.floor(i / 4) * (TH + TG), w: TW, h: TH });

  // ---- the hall: drawn once per width ----
  let bg = null, bgKey = '';
  function hall(pad, cw) {
    const key = pad + ':' + cw; if (bg && bgKey === key) return bg;
    bg = document.createElement('canvas'); bg.width = cw; bg.height = H; bgKey = key;
    const g = bg.getContext('2d'), P = (c, x, y, w = 1, h = 1) => { g.fillStyle = PAL[c] || c; g.fillRect(x + pad, y, w, h); };
    const L = -pad;
    P('#141a2b', L, 0, cw, FLOOR); for (let x = L + 5; x < W + pad; x += 20) P('#10162a', x, 0, 1, FLOOR);
    P('#0b0d1a', L, 0, cw, 9); // the ticker's housing
    // the screen wall: a dark frame round the graphs and the goods board
    P('#0b0d1a', 1, 23, 158, 135); P('#2a3044', 2, 24, 156, 1); P('#2a3044', 2, 156, 156, 1);
    P('#07101a', 2, 25, 156, 131);
    P('#0b0d1a', 2, 82, 156, 2); P('#2a3044', 2, 82, 156, 1);
    // floor plates and stripes
    for (let x = L; x < W + pad; x += 6) { P('#f0c020', x, FLOOR - 2, 3, 1); P('#0b0d1a', x + 3, FLOOR - 2, 3, 1); }
    P('#0b0d1a', L, FLOOR - 1, cw, 1); P('#232838', L, FLOOR, cw, H - FLOOR);
    for (let y = FLOOR + 7, k = 0; y < H; y += 7 + k, k++) P('#1b2030', L, y, cw, 1);
    for (let x = L + 10; x < W + pad; x += 22) P('#1b2030', x, FLOOR, 1, H - FLOOR);
    return bg;
  }

  // one big graph screen: name, price, change, the last half hour as a line over a shaded area
  function graph(c, S, i, k, name, t, now, sel) {
    const r = graphRect(i), idx = E.priceIdx(k, now), up = idx >= 1, col = up ? '#5fd35f' : '#e2453c', on = sel === k;
    px(c, on ? '#ffffff' : '#2a4a5a', r.x - 1, r.y - 1, r.w + 2, r.h + 2); px(c, '#07101a', r.x, r.y, r.w, r.h);
    px(c, on ? '#1a3040' : '#0d1a26', r.x, r.y, r.w, 9);
    drawText(c, name, r.x + 2, r.y + 2, on ? '#ffffff' : '#4fd6e8', null);
    drawText(c, pctS(idx), r.x + r.w - 2 - textWidth(pctS(idx)), r.y + 2, col, null);
    const pr = fmt(E.price(S, k, false, now)); drawText(c, pr.slice(0, 11), r.x + 2, r.y + 12, '#ffd34d', null);
    // the plot: one point a pixel, the normal price as a dotted line
    const gx = r.x + 2, gy = r.y + 20, gw = r.w - 4, gh = r.h - 23, hist = E.history(k, now, gw, 40), Y = v => Math.round(gy + gh - 1 - (Math.min(1.8, Math.max(0.45, v)) - 0.45) / 1.35 * (gh - 1));
    for (let x = 0; x < gw; x += 3) px(c, '#1b2a3a', gx + x, Y(1), 1, 1);
    for (let y = gy; y < gy + gh; y += 6) for (let x = 0; x < gw; x += 6) px(c, '#0d1a26', gx + x, y, 1, 1);
    hist.forEach((v, x) => {
      const y = Y(v), py = x ? Y(hist[x - 1]) : y, a = Math.min(y, py), b = Math.max(y, py), pc = v >= 1 ? '#5fd35f' : '#e2453c';
      c.globalAlpha = 0.18; px(c, pc, gx + x, y, 1, gy + gh - y); c.globalAlpha = 1;
      px(c, pc, gx + x, a, 1, b - a + 1);
    });
    const ly = Y(hist[hist.length - 1]); if (blinkOn(t, 0.4)) { px(c, '#ffffff', gx + gw - 2, ly - 1, 3, 3); px(c, col, gx + gw - 1, ly, 1, 1); }
  }
  // one good on the board: its name, its price here, up or down against normal
  function tile(c, S, i, g, t, now, sel, rush) {
    const r = tileRect(i), idx = E.goodIdx(S, S.at, g.id, now), up = idx >= 1, on = sel === g.id, hot = rush.g === g.id;
    const edge = on ? '#ffffff' : hot ? (blinkOn(t, 0.4) ? '#ffd34d' : '#a06a10') : '#1b2a3a';
    px(c, edge, r.x - 1, r.y - 1, r.w + 2, r.h + 2); px(c, on ? '#14283a' : '#0a1520', r.x, r.y, r.w, r.h);
    drawText(c, g.n.toUpperCase().slice(0, 9), r.x + 1, r.y + 1, hot ? '#ffd34d' : '#c9d1e0', null);
    const pr = fmt(E.goodPrice(S, S.at, g.id, now)).replace(/\.\d+/, '').slice(0, 4), pc = pctS(idx); // whole numbers so the price and its change both fit
    drawText(c, pr, r.x + 1, r.y + 7, '#ffffff', null);
    drawText(c, pc, r.x + r.w - 1 - textWidth(pc), r.y + 7, up ? '#5fd35f' : '#e2453c', null);
  }
  // the ticker along the top: every price, scrolling
  function ticker(c, S, t, now, pad, cw) {
    const items = MAIN.map(([k, n]) => `${n} ${fmt(E.price(S, k, false, now))} ${pctS(E.priceIdx(k, now))}`)
      .concat(E.D.goods.map(g => `${g.n.toUpperCase()} ${fmt(E.goodPrice(S, S.at, g.id, now))} ${pctS(E.goodIdx(S, S.at, g.id, now))}`));
    const s = items.join('  ·  ') + '  ·  ', tw = textWidth(s) + 4, off = Math.floor((t * 16) % tw);
    c.save(); c.beginPath(); c.rect(-pad, 1, cw, 7); c.clip();
    let x = -pad - off; for (let k = 0; x < W + pad; k++, x += tw) {
      let cx = x; for (const it of items) { const up = it.endsWith('%') && it.includes(' +'); drawText(c, it, cx, 2, up ? '#5fd35f' : '#e2453c', null); cx += textWidth(it + '  ·  ') + 1; }
    }
    c.restore();
  }
  // the trading floor: a long bank of screens with traders sat at it, and others on their feet shouting orders
  function floor(c, S, t, pad) {
    const here = S.crew.filter(cm => cm.at === S.at), seg = Math.floor(t / 50);
    const who = [...here.map(cm => [hash(cm.id * 11 + seg * 3), cm]).sort((p, q) => p[0] - q[0]).map(x => x[1]), ...STAND];
    // the desk bank and its screens
    px(c, '#0b0d1a', 6, 166, 148, 14); px(c, '#3b4252', 7, 167, 146, 2); px(c, '#2a3044', 7, 169, 146, 10);
    for (let i = 0; i < 7; i++) {
      const x = 10 + i * 21; px(c, '#0b0d1a', x, 157, 14, 10); px(c, '#07101a', x + 1, 158, 12, 7); px(c, '#0b0d1a', x + 6, 167, 2, 1);
      for (let j = 0; j < 12; j++) { const v = Math.sin(t * 0.9 + i * 1.7 + j * 0.6) + Math.sin(t * 0.3 + i + j * 0.2); px(c, v > 0 ? '#5fd35f' : '#e2453c', x + 1 + j, 161 - Math.round(v * 1.4), 1, 1); }
    }
    // traders sat at the desk, seen from behind on stools
    for (let i = 0; i < 6; i++) { const x = 15 + i * 23, cm = who[i]; Interior.hangout(c, x, 186, cm, 0, 'sit', t, cm.id); px(c, '#0b0d1a', x + 1, 186, 3, 4); px(c, '#4a5266', x, 186, 5, 1); }
    // people on their feet in front, waving and shouting
    const SHOUT = ['BUY!', 'SELL!', 'HOLD!', 'BUY!', 'SELL!'];
    [[8, 198, 1, 'point'], [44, 197, -1, 'chat'], [78, 199, 1, 'point'], [112, 197, -1, 'point'], [146, 198, -1, 'chat']].forEach(([x, y, f, k], i) => {
      const cm = who[6 + i]; Interior.hangout(c, x, y, cm, f, k, t, cm.id);
      if (Math.floor(t / 1.3 + i * 1.7) % 4 === 0) { const s = SHOUT[(Math.floor(t / 5.2) + i) % SHOUT.length], bx = Math.round(x + 2 - textWidth(s) / 2) - 1; px(c, '#ffffff', bx, y - 22, textWidth(s) + 2, 7); drawText(c, s, bx + 1, y - 21, s === 'SELL!' ? '#e2453c' : s === 'BUY!' ? '#2f7a2f' : '#3b4252', null); }
    });
  }

  function draw(c, S, t, pad, cw, sel) {
    const now = Date.now(), rush = E.rushAt(S, now);
    c.drawImage(hall(pad, cw), -pad, 0);
    ticker(c, S, t, now, pad, cw);
    Interior.neon(c, 'EXCHANGE', 80 - Math.round(textWidth('EXCHANGE') / 2), 12, '#4fd6e8', Math.floor(t * 2.2) % 27 !== 3);
    MAIN.forEach(([k, n], i) => graph(c, S, i, k, n, t, now, sel));
    const head = `GOODS AT ${planetName().toUpperCase()}`.slice(0, 38); drawText(c, head, 4, 87, '#8a93a8', null);
    const rs = `RUSH: ${(E.D.goods.find(g => g.id === rush.g) || { n: '' }).n.toUpperCase()}`.slice(0, 22); if (blinkOn(t, 0.6)) drawText(c, rs, 156 - textWidth(rs), 87, '#ffd34d', null);
    E.D.goods.slice(0, 16).forEach((g, i) => tile(c, S, i, g, t, now, sel, rush));
    floor(c, S, t, pad);
  }
  // what a tap lands on: a main market ('alloy', 'parts', 'scrap') or a good's id, or null
  function hit(x, y) {
    for (let i = 0; i < MAIN.length; i++) { const r = graphRect(i); if (x >= r.x - 1 && x <= r.x + r.w + 1 && y >= r.y - 1 && y <= r.y + r.h + 1) return MAIN[i][0]; }
    const gs = E.D.goods.slice(0, 16); for (let i = 0; i < gs.length; i++) { const r = tileRect(i); if (x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h) return gs[i].id; }
    return null;
  }
  return { draw, hit };
})();
