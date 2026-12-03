// Scrapyard Orbit - the galaxy view (the Galaxy tab): the whole galaxy in the big picture. Every planet on a spiral, the jump
// lanes between them, your towns, your trade routes with freighters flying them, and a rush marker. Tap a planet to look at it;
// while you are picking where a new trade route goes, tapping a planet picks it. Drawn in the scene's world coordinates
// (160 x 200, plus `pad` on each side when the screen is wider), like the colony view.
const Galaxy = (() => {
  const W = 160, H = 200;
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + 0.5) / 16));
  // where each planet sits, as fractions of the visible picture: a spiral out from the home yard
  const SPOTS = [[.47, .55], [.62, .40], [.68, .66], [.44, .78], [.25, .58], [.30, .28], [.55, .16], [.80, .26], [.88, .58], [.74, .86]];
  let pos = [];
  const icons = {};
  const iconOf = i => icons[i] || (icons[i] = Scene.planetIcon(i));
  const seen = (S, i) => i < S.reached || !!E.colony(S, i);
  function layout(pad, cw) { pos = SPOTS.map(([fx, fy]) => [Math.round(-pad + 16 + fx * (cw - 32)), Math.round(20 + fy * (H - 40))]); }
  // a faint spiral of dust and old stars behind it all (fixed, so it is cheap: drawn once per size into a buffer)
  let back = null, backKey = '';
  function background(pad, cw) {
    const key = pad + ':' + cw; if (back && backKey === key) return back;
    const b = document.createElement('canvas'); b.width = cw; b.height = H; const g = b.getContext('2d');
    g.fillStyle = '#070816'; g.fillRect(0, 0, cw, H);
    const cx = cw / 2, cy = H / 2 + 4, sx = cw / 2 - 6, sy = H / 2 - 10;
    for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 900; k++) {
      const q = k / 900, a = arm * Math.PI + q * 9.5, r = 0.06 + q * 0.94, j = ((k * 7919) % 97) / 97 - 0.5, jj = ((k * 104729) % 89) / 89 - 0.5;
      const x = cx + Math.cos(a) * r * sx + j * 10 * r, y = cy + Math.sin(a) * r * sy + jj * 8 * r;
      g.fillStyle = k % 23 === 0 ? '#9b7fe0' : k % 5 === 0 ? '#3b2a66' : (k % 2 ? '#1d1838' : '#241c46'); g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    for (let k = 0; k < 140; k++) { g.fillStyle = k % 9 ? '#2a3048' : '#8a93a8'; g.fillRect((k * 73 + 11) % cw, (k * 37 + 5) % H, 1, 1); }
    for (let dy = -6; dy <= 6; dy++) for (let dx = -9; dx <= 9; dx++) { const d = Math.hypot(dx / 9, dy / 6); if (d < 1 && (1 - d) * 0.9 > BAYER[(dy + 8) & 3][(dx + 8) & 3]) { g.fillStyle = d < .4 ? '#c9b8ff' : '#5a4a9a'; g.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1); } } // the core
    back = b; backKey = key; return b;
  }
  function draw(c, S, t, pad = 0, cw = W) {
    layout(pad, cw);
    c.drawImage(background(pad, cw), -pad, 0);
    const N = E.D.planets.length, sel = galSel === null ? S.at : galSel, F = !!S.feat.freight, rush = F ? E.rushAt(S) : null, pick = routePick && routePick.g ? routePick : null;
    // jump lanes: solid where you have flown, dotted beyond
    for (let i = 0; i + 1 < N; i++) {
      const [x0, y0] = pos[i], [x1, y1] = pos[i + 1], open = i + 1 < S.reached, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2);
      for (let k = 0; k <= n; k++) if (open || k % 3 === 0) px(c, open ? '#6b7387' : '#3b4252', x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n);
    }
    // trade routes: a curved orange lane with dashes flowing to the buyer, and a freighter going back and forth
    E.routes(S).forEach(r => {
      const [x0, y0] = pos[r.p % N], [x1, y1] = pos[r.q % N], on = E.routeState(S, r) === 'ok';
      if (r.p === r.q) { if (on && blink(t, 1.5, r.id)) for (let a = 0; a < 20; a++) px(c, '#f08a24', x0 + Math.cos(a / 3.18) * 15, y0 + Math.sin(a / 3.18) * 15); return; }
      const L = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2 - (y1 - y0) / L * 14, my = (y0 + y1) / 2 + (x1 - x0) / L * 14, n = Math.ceil(L / 1.2);
      const at = q => [(1 - q) ** 2 * x0 + 2 * (1 - q) * q * mx + q * q * x1, (1 - q) ** 2 * y0 + 2 * (1 - q) * q * my + q * q * y1];
      for (let k = 0; k <= n; k++) { const [x, y] = at(k / n); px(c, !on ? '#5a3410' : (k - Math.floor(t * 12)) % 6 < 2 ? '#ffd34d' : '#a8561a', x, y); }
      if (on) { const f = (t * 0.16 + r.id * 0.37) % 2, [fx, fy] = at(f < 1 ? f : 2 - f); px(c, '#0b0d1a', fx - 3, fy - 2, 7, 5); px(c, '#c9d1e0', fx - 2, fy - 1, 5, 3); px(c, '#f08a24', fx - 2, fy, 5, 1); px(c, '#4fd6e8', fx + 1, fy - 1, 1, 1); }
    });
    for (let i = 0; i < N; i++) {
      const [x, y] = pos[i], ok = seen(S, i);
      if (!ok) c.globalAlpha = 0.3;
      c.drawImage(iconOf(i), x - 11, y - 11); c.globalAlpha = 1;
      if (!ok) drawText(c, '?', x - 1, y - 2, '#8a93a8');
      if (E.colony(S, i)) { px(c, '#0b0d1a', x + 6, y + 6, 6, 5); px(c, '#a6f06a', x + 7, y + 7, 4, 3); px(c, '#0b0d1a', x + 8, y + 8, 2, 2); } // a town
      if (i === S.at) { const b = Math.floor(t * 3) % 2; px(c, '#ffd34d', x - 2, y - 18 + b, 5, 1); px(c, '#ffd34d', x - 1, y - 17 + b, 3, 1); px(c, '#ffd34d', x, y - 16 + b, 1, 1); }
      if (rush && rush.q === i && blink(t, 2)) drawText(c, '!', x + 10, y - 14, '#e2453c');
      if (pick && E.canReach(S, i)) { const idx = E.goodIdx(S, i, pick.g), s = Math.round(idx * 100) + '%'; drawText(c, s, x - Math.round(textWidth(s) / 2), y + 13, idx >= 1 ? '#a6f06a' : '#e2453c'); }
      if (i === sel && !pick) { const o = 15 + (blink(t, 2) ? 1 : 0), col = '#ffd34d'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { px(c, col, x + sx * o - (sx > 0 ? 3 : 0), y + sy * o, 4, 1); px(c, col, x + sx * o, y + sy * o - (sy > 0 ? 3 : 0), 1, 4); } }
    }
    if (!pick) { const nm = E.D.planets[sel].n.toUpperCase(), [sx, sy] = pos[sel], lx = Math.max(-pad + 2, Math.min(W + pad - textWidth(nm) - 2, sx - textWidth(nm) / 2)); drawText(c, nm, lx, sy + 17 > H - 8 ? sy - 26 : sy + 17, '#ffd34d'); }
    // header: back button and the galaxy's name
    px(c, 'k', 1, 1, 26, 11); px(c, 'o', 2, 2, 24, 9); drawText(c, '<UP', 7, 4, '#0b0d1a', null);
    const name = E.galaxyName(S.galaxy).toUpperCase(), sub = pick ? 'TAP WHERE TO SELL' : 'TAP A PLANET';
    drawText(c, name, Math.round(W / 2 - textWidth(name) / 2), 4, '#ffd34d'); drawText(c, sub, Math.round(W / 2 - textWidth(sub) / 2), 12, '#8a93a8');
  }
  // what a tap means: 'back', a planet number, or null
  function hit(x, y) {
    if (x < 28 && y < 13) return 'back';
    let best = null, bd = 15; pos.forEach(([px_, py], i) => { const d = Math.hypot(x - px_, y - py); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  return { draw, hit };
})();
