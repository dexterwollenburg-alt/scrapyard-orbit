// Scrapyard Orbit - a colony seen from the ground: sky with a day and night, the planet's own hills, a street of buildings,
// mine shafts in the rock below, colonists walking about and the planet's weather. Same 160 x 200 canvas and pixel style.
const Colony = (() => {
  const W = 160, H = 200, GY = 122, PX0 = 8, PW = 18, SKY = 92, DAY = 96; // GY = street level; one day lasts DAY seconds
  const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + 0.5) / 16));
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, f) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const plotX = i => PX0 + i * PW;
  const view = S => (S.colView !== undefined && S.colView !== null ? S.colView : S.at);
  // the sun: up for 60% of the day. light 0 = night, 1 = full day
  function sky(t) { const q = (t / DAY + 0.2) % 1, up = q < 0.6, a = up ? q / 0.6 : (q - 0.6) / 0.4; return { up, a, light: up ? Math.min(1, Math.sin(Math.PI * a) * 1.8) : 0 }; }

  // ---- the still parts (sky, stars, hills, ground, rock) drawn once per light step and kept ----
  let bgc = null, bgKey = '';
  function background(p, light, pad, cw) {
    const lq = Math.round(light * 8) / 8, key = p + '|' + lq + '|' + cw;
    if (key === bgKey && bgc) return bgc;
    bgKey = key; bgc = bgc || document.createElement('canvas'); bgc.width = cw; bgc.height = H;
    const g = bgc.getContext('2d'), L = Scene.look(p), dark = (col, k) => mix(col, '#070816', k);
    const top = mix('#05060f', mix(L.night, L.limb, 0.3), lq), bot = mix(dark(L.night, 0.3), mix(L.night, L.limb, 0.75), lq);
    const n = 9; // sky bands, dithered where they meet
    for (let k = 0; k < n; k++) {
      const y0 = Math.floor(SKY * k / n), y1 = Math.floor(SKY * (k + 1) / n);
      g.fillStyle = mix(top, bot, k / (n - 1)); g.fillRect(0, y0, cw, y1 - y0);
      if (k) { g.fillStyle = mix(top, bot, (k - 1) / (n - 1)); for (let x = 0; x < cw; x += 2) g.fillRect(x, y0, 1, 1); }
    }
    if (lq < 0.5) { let q = p * 97 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; g.globalAlpha = 1 - lq * 2; for (let i = 0; i < cw * 0.4; i++) { g.fillStyle = r() < 0.2 ? '#ffffff' : '#8a93a8'; g.fillRect(Math.floor(r() * cw), Math.floor(r() * (GY - 40)), 1, 1); } g.globalAlpha = 1; }
    const shade = 0.25 + (1 - lq) * 0.45, X = x => x - pad;
    const far = mix(dark(L.bands[2], 0.2), top, 0.35), near = dark(L.bands[1], shade), ground = dark(L.bands[2], shade);
    for (let x = 0; x < cw; x++) {
      const hf = Math.round(GY - 50 + Math.sin(X(x) * 0.045 + p) * 7 + Math.sin(X(x) * 0.13 + p * 3) * 3);
      const hn = Math.round(GY - 24 + Math.sin(X(x) * 0.07 + p * 2) * 5 + Math.sin(X(x) * 0.23 + p) * 2);
      g.fillStyle = far; g.fillRect(x, hf, 1, GY - hf);
      g.fillStyle = near; g.fillRect(x, hn, 1, GY - hn);
      g.fillStyle = mix(near, L.limb, 0.25 * lq); g.fillRect(x, hn, 1, 1);
      g.fillStyle = ground; g.fillRect(x, GY - 9 + Math.round(Math.sin(X(x) * 0.3) * 1.5), 1, GY);
    }
    // the street
    g.fillStyle = '#0b0d1a'; g.fillRect(0, GY, cw, 5); g.fillStyle = dark('#3b4252', shade * 0.6); g.fillRect(0, GY + 1, cw, 3);
    g.fillStyle = dark('#6b7387', shade * 0.6); for (let x = 0; x < cw; x += 8) g.fillRect(x + 2, GY + 2, 4, 1);
    // rock below: three wavy layers with veins of the planet's colour (never lit by the sun)
    const vein = L.lava ? L.lava[0] : L.cracks || L.storm, rock = [dark(L.bands[2], 0.5), dark(L.bands[2], 0.65), dark(L.bands[2], 0.78)];
    for (let x = 0; x < cw; x++) {
      const a = Math.round(GY + 22 + Math.sin(X(x) * 0.09 + p) * 3), b = Math.round(GY + 46 + Math.sin(X(x) * 0.06 + p * 2) * 4);
      g.fillStyle = rock[0]; g.fillRect(x, GY + 5, 1, a - GY - 5); g.fillStyle = rock[1]; g.fillRect(x, a, 1, b - a); g.fillStyle = rock[2]; g.fillRect(x, b, 1, H - b);
      if ((x + p) % 2 === 0) { g.fillStyle = rock[1]; g.fillRect(x, a - 1, 1, 1); g.fillStyle = rock[2]; g.fillRect(x, b - 1, 1, 1); }
    }
    let q = p * 31 + 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < cw / 6; i++) { // veins and stones
      const x = Math.floor(r() * cw), y = GY + 8 + Math.floor(r() * (H - GY - 10)), len = 2 + Math.floor(r() * 5), vy = r() < 0.5 ? 1 : -1;
      g.fillStyle = mix(vein, rock[1], r() * 0.5); for (let k = 0; k < len; k++) g.fillRect(x + k, y + (k % 3 === 2 ? vy : 0), 1, 1);
      if (r() < 0.5) { g.fillStyle = rock[2]; g.fillRect(Math.floor(r() * cw), GY + 8 + Math.floor(r() * 60), 3, 2); }
    }
    return bgc;
  }

  // ---- buildings. Drawn at plot left x, base y. Windows and lamps go in `glow` and light up at night. ----
  const GOOD = ['#b5733f', '#c8f0f0', '#a6f06a', '#f08a24', '#9b5cff', '#ffffff', '#4fd6e8', '#ffd34d', '#c9d1e0', '#ff6a4a'];
  function building(c, id, x, by, l, t, i, glow, p = 0) {
    const P = (col, a, b, w = 1, h = 1) => px(c, col, x + a, by + b, w, h), win = (a, b, w = 1, h = 1, col = 'y') => { P('B', a, b, w, h); if (w > 1) P('c', a, b); glow.push([col, x + a, by + b, w, h]); }; // glass by day, lit at night
    if (id === 'pad') {
      P('k', 0, -3, 16, 3); P('G', 1, -3, 14, 1); hazard(c, x + 1, by - 2, 14, 1);
      glow.push([blink(t, 1.5) ? 'r' : 'R', x, by - 4, 1, 1], [blink(t, 1.5, 1) ? 'y' : 'o', x + 15, by - 4, 1, 1]);
      P('k', 0, -5, 1, 2); P('k', 15, -5, 1, 2);
      const k = (t + i * 7) % 24, park = by - 9; let y = null; // a shuttle lands, waits, flies off
      if (k < 4) y = park - (1 - k / 4) ** 2 * 60; else if (k < 14) y = park; else if (k < 18) y = park - ((k - 14) / 4) ** 2 * 60;
      if (y !== null) { drawSprite(c, 'tug', x + 3, Math.round(y)); if (k < 4 || k >= 14) { const f = Math.floor(t * 14) % 2; px(c, 'o', x + 6, Math.round(y) + 6, 3, 1 + f); px(c, 'y', x + 7, Math.round(y) + 6, 1, 1); } }
    }
    if (id === 'dome') {
      const r = 3 + l, cx = 8;
      P('k', 0, -2, 16, 2); P('G', 1, -2, 14, 1);
      for (let dy = 0; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); P('k', cx - w - 1, -2 - dy, w * 2 + 2, 1); }
      for (let dy = 0; dy < r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)) - 1; if (w > 0) P(dy > r - 3 ? 'c' : 'B', cx - w, -2 - dy, w * 2, 1); }
      P('w', cx - 2, -1 - r, 2, 1); P('c', cx - r + 1, -4, 1, 2);
      if (l >= 2) { P('l', cx - 2, -1 - r + 2, 4, 1); P('L', cx - 1, -2 - r + 2); }
      P('k', cx - 1, -5, 2, 3); win(cx - 4, -4); win(cx + 3, -4); if (l >= 3) { win(cx - 4, -7); win(cx + 3, -7); }
      if (l >= 4) { P('k', cx, -3 - r - 3, 1, 3); glow.push([blink(t, 1, i) ? 'r' : 'R', x + cx, by - 4 - r - 3, 1, 1]); }
    }
    if (id === 'farm') {
      const h = 7 + l * 2;
      P('k', 0, -h, 10, h); P('m', 1, -h + 1, 8, h - 1);
      for (let y = -h + 2; y < -1; y += 3) { P('k', 1, y + 2, 8, 1); for (let k = 0; k < 4; k++) P((k + y + i) % 2 ? 'l' : 'L', 2 + k * 2, y + 1, 1, 1); glow.push(['p', x + 1, by + y, 8, 1]); }
      const th = 6 + l * 2; P('k', 11, -th, 1, th); P('k', 14, -th, 1, th); P('k', 10, -th - 5, 6, 5); P('c', 11, -th - 4, 4, 3); P('W', 11, -th - 4, 1, 1);
      if (blink(t, 0.5, i)) P('c', 12, -th + 1 + (Math.floor(t * 6) % (th - 1)), 1, 1); // a drip down the pipe
    }
    if (id === 'mine') {
      const h = 9 + l * 3, deep = 10 + l * 11, col = GOOD[p % GOOD.length];
      P('k', 6, 1, 4, deep + 1); P('t', 7, 1, 2, deep);
      const ly = 2 + Math.round((Math.sin(t * 1.3 + i) + 1) / 2 * (deep - 4)); P('G', 6, ly, 4, 3); P(col, 7, ly + 1, 2, 1); // the lift
      P('g', 7, -h, 2, ly + h); // cable
      for (let k = 0; k <= h; k++) { const sp = Math.round((h - k) / h * 5); P('k', 7 - sp - 1, -k, 1, 1); P('k', 8 + sp + 1, -k, 1, 1); if (k % 3 === 0) P('G', 7 - sp, -k, sp * 2 + 2, 1); }
      P('k', 5, -h - 2, 6, 2); P('G', 6, -h - 2, 4, 1); glow.push([blink(t, 1.2, i) ? 'r' : 'R', x + 7, by - h - 3, 2, 1]);
      P('k', 11, -3, 5, 3); P('n', 12, -3, 3, 2); P(col, 12, -4, 3, 1); P('k', 12, -1, 1, 1); P('k', 14, -1, 1, 1); // ore cart
    }
    if (id === 'post') {
      const two = l >= 3, top = two ? -17 : -9;
      if (two) { P('k', 2, -17, 12, 8); P('n', 3, -16, 10, 7); win(5, -14, 2, 2); win(9, -14, 2, 2); }
      P('k', 0, -9, 16, 9); P('N', 1, -8, 14, 8);
      for (let k = 0; k < 16; k++) P(k % 4 < 2 ? 'r' : 'w', k, -10, 1, 2); P('k', 0, -8, 16, 1); // striped awning
      P('k', 6, -6, 4, 6); P('n', 7, -5, 2, 5); P('y', 8, -3); // door
      win(2, -6, 3, 3, 'o'); win(11, -6, 3, 3, 'o');
      for (let k = 0; k < Math.min(2, l); k++) { P('k', k ? 13 : 0, -3, 3, 3); P('n', k ? 14 : 1, -2, 1, 1); } // crates by the door
      if (l >= 2) { P('k', 3, top - 4, 10, 3); P('N', 4, top - 3, 8, 1); glow.push([blink(t, 0.7, i) ? 'y' : 'o', x + 4, by + top - 3, 8, 1]); }
      if (l >= 4) { P('k', 14, top - 9, 1, 9); P(blink(t, 2, i) ? 'r' : 'o', 15, top - 9, 3, 2); }
    }
    if (id === 'cantina') {
      const h = 9 + l * 2;
      P('k', 1, -h, 14, h); P('P', 2, -h + 1, 12, h - 1); P('k', 6, -5, 4, 5); P('o', 7, -4, 2, 4);
      win(3, -h + 3, 2, 2, 'o'); win(11, -h + 3, 2, 2, 'o'); if (l >= 3) { win(3, -h + 7, 2, 2, 'o'); win(11, -h + 7, 2, 2, 'o'); }
      const on = !(Math.floor(t * 9 + i) % 17 === 0); // the neon sign: a cup with a flickering steam curl
      P('k', 3, -h - 4, 10, 4);
      if (on) { glow.push(['p', x + 5, by - h - 3, 4, 1], ['p', x + 5, by - h - 2, 1, 1], ['p', x + 8, by - h - 2, 1, 1], ['r', x + 9 + (Math.floor(t * 2) % 2), by - h - 3, 1, 1]); }
      P('p', 5, -h - 3, 4, 1); P('p', 5, -h - 2, 4, 1);
      if (l >= 4) { P('k', 13, -h - 2, 2, 2); P('G', 13, -h - 2, 1, 1); }
    }
    if (id === 'sun') {
      const s = sky(t), dir = !s.up ? 0 : s.a < 0.4 ? -1 : s.a > 0.6 ? 1 : 0, rows = l >= 3 ? 2 : 1, n = Math.min(4, 1 + Math.ceil(l / 2) + 1);
      for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
        const bx = 1 + k * Math.floor(15 / n), yy = -4 - r * 6;
        P('k', bx + 1, yy, 1, 4 + r * 6 - 0);
        for (let j = 0; j < 3; j++) { const dy = dir * (j - 1); P(j === 1 ? 'c' : 'B', bx + j, yy - 1 + dy, 1, 1); P('k', bx + j, yy + dy, 1, 1); }
      }
      P('k', 0, -1, 16, 1); glow.push(['c', x + 7, by - 2, 1, 1]);
    }
    if (id === 'store') { // warehouse: a long corrugated shed with a rolling door; crates pile up by it as it grows
      const h = 9 + l;
      P('k', 0, -h - 1, 16, h + 1); P('g', 1, -h, 14, h);
      for (let k = 2; k < 15; k += 2) P('G', k, -h, 1, h); // corrugation
      P('w', 1, -h, 14, 1); P('k', 0, -h - 2, 16, 1); // roof edge
      P('k', 4, -7, 8, 7); P('t', 5, -6, 6, 6); for (let k = -5; k < 0; k += 2) P('g', 5, k, 6, 1); // rolling door
      glow.push([blink(t, 0.5, i) ? 'y' : 'o', x + 7, by - 9, 2, 1]); // lamp over the door
      for (let k = 0; k < l; k++) { const cx = k % 2 ? 12 : 1, cy = -3 - Math.floor(k / 2) * 3; P('k', cx, cy, 3, 3); P(k % 3 ? 'n' : 'N', cx + 1, cy + 1, 1, 1); }
      if (l >= 3) { P('k', 2, -h - 5, 12, 3); P('o', 3, -h - 4, 10, 1); } // a sign on the roof
    }
    if (id === 'hub') { // freight port: a launch pad and a lattice tower; a little freighter lifts off, flies away and lands again
      const th = 13 + l * 2;
      P('k', 0, -2, 16, 2); P('G', 1, -2, 14, 1); hazard(c, x + 1, by - 1, 9, 1);
      for (let k = 0; k < th; k++) { P('k', 12, -2 - k, 1, 1); P('k', 15, -2 - k, 1, 1); if (k % 3 === 0) P('G', 13, -2 - k, 2, 1); }
      P('k', 11, -th - 3, 6, 2); glow.push([blink(t, 1.3, i) ? 'r' : 'R', x + 13, by - th - 4, 2, 1]);
      const k = (t * 0.8 + i * 3) % 14, park = by - 7; let y = null; // parked, lifts off, gone, lands
      if (k < 6) y = park; else if (k < 8) y = park - ((k - 6) / 2) ** 2 * 70; else if (k >= 11) y = park - (1 - (k - 11) / 3) ** 2 * 70;
      if (y !== null) {
        const fy = Math.round(y); px(c, 'k', x + 2, fy, 8, 5); px(c, 'G', x + 3, fy + 1, 6, 3); px(c, 'o', x + 3, fy + 2, 6, 1); px(c, 'c', x + 7, fy + 1, 1, 1);
        if (k >= 6 && k < 8 || k >= 11) { const f = Math.floor(t * 14) % 2; px(c, 'o', x + 4, fy + 5, 3, 1 + f); px(c, 'y', x + 5, fy + 5, 1, 1); }
      }
      if (l >= 2) { P('k', 1, -5, 3, 3); P('n', 2, -4, 1, 1); } if (l >= 4) { P('k', 5, -5, 3, 3); P('N', 6, -4, 1, 1); }
    }
  }

  // ---- colonists ----
  const SKIN = ['#f2c9a0', '#d9a066', '#a86b3c', '#6b4226', '#ffd9b8'], HAIR = ['#2a1d14', '#6b3a1e', '#d8b048', '#c9d1e0', '#e2453c'], SUIT = ['o', 'y', 'b', 'l', 'w', 'p', 'r', 'c'];
  function walker(c, j, t, n) {
    const sp = 5 + (j * 7) % 6, span = 150, ph = j * 37.7, dir = j % 2 ? 1 : -1;
    let q = (t * sp + ph) % (span * 2); if (q > span) q = span * 2 - q;
    const pause = Math.sin(t * 0.6 + j * 1.7) > 0.75, x = Math.round(5 + (dir > 0 ? q : span - q)), y = GY - 3, step = pause ? 0 : Math.floor(t * 6 + j) % 2;
    px(c, HAIR[j % HAIR.length], x, y, 3, 1); px(c, SKIN[(j * 3) % SKIN.length], x, y + 1, 3, 2); px(c, 'k', x + 1, y + 1, 1, 1);
    px(c, SUIT[(j * 5) % SUIT.length], x, y + 3, 3, 2); px(c, 'k', x + (step ? 0 : 2), y + 5, 1, 1); px(c, 'k', x + (step ? 2 : 0), y + 5, 1, 1);
  }

  // ---- weather: a few dozen specks, each on its own fixed path ----
  const WEATHER = ['dust', 'snow', 'spores', 'ash', 'motes', 'rain', 'snow', 'wind', 'dust', 'ash'];
  function weather(c, p, t, pad) {
    const kind = WEATHER[p % WEATHER.length], w = W + pad * 2;
    for (let j = 0; j < 36; j++) {
      const r1 = (j * 0.618) % 1, r2 = (j * 0.381 + 0.17) % 1, sp = 0.6 + r2 * 0.8;
      let x, y, col, len = 1;
      if (kind === 'snow') { y = (r2 * H + t * 9 * sp) % (GY - 20) + 16; x = (r1 * w + Math.sin(t + j) * 4) % w; col = 'W'; }
      else if (kind === 'rain') { y = (r2 * H + t * 70 * sp) % (GY - 10); x = (r1 * w + y * 0.4) % w; col = 'c'; len = 3; }
      else if (kind === 'ash') { y = GY - (r2 * GY + t * 7 * sp) % GY; x = (r1 * w + Math.sin(t * 0.7 + j) * 5) % w; col = j % 3 ? 'o' : 'y'; }
      else if (kind === 'spores') { y = 30 + (r2 * 80 + Math.sin(t * 0.5 + j) * 8); x = (r1 * w + t * 3 * sp) % w; col = j % 2 ? 'L' : 'l'; }
      else if (kind === 'motes') { y = 20 + (r2 * 90 + Math.sin(t * 0.4 + j * 2) * 6); x = (r1 * w + Math.cos(t * 0.3 + j) * 6) % w; col = j % 3 ? 'p' : 'w'; if (!blink(t, 0.8, j)) continue; }
      else if (kind === 'wind') { y = 20 + r2 * 90; x = (r1 * w + t * 90 * sp) % (w + 20) - 10; col = 'w'; len = 4; if (j % 3) continue; }
      else { y = 40 + r2 * 75; x = (r1 * w + t * 6 * sp) % w; col = 'w'; if (j % 2) continue; }
      if (kind === 'rain') for (let k = 0; k < len; k++) px(c, col, x - pad + k * 0.4, y + k, 1, 1);
      else px(c, col, x - pad, y, len, 1);
    }
  }

  // ---- the 3D town (js/colony3d.js, with three.js): loaded the first time a colony is shown; until then, and on devices
  // without WebGL, the flat street below is drawn instead ----
  let want3d = false, padNow = 0, cwNow = W;
  function load3d() { if (want3d) return; want3d = true; import('./colony3d.js').catch(() => { }); }
  const has3d = () => !!(window.Colony3D);
  // the sky for the 3D view: the planet's sky colours over the whole picture, stars at night
  let skc = null, skKey = '';
  function skyBg(p, light, cw) {
    const lq = Math.round(light * 8) / 8, key = p + '|' + lq + '|' + cw; if (key === skKey && skc) return skc;
    skKey = key; skc = skc || document.createElement('canvas'); skc.width = cw; skc.height = H;
    const g = skc.getContext('2d'), L = Scene.look(p), top = mix('#05060f', mix(L.night, L.limb, 0.3), lq), bot = mix(mix(L.night, '#070816', 0.3), mix(L.night, L.limb, 0.75), lq);
    const n = 12; for (let k = 0; k < n; k++) { const y0 = Math.floor(H * k / n), y1 = Math.floor(H * (k + 1) / n); g.fillStyle = mix(top, bot, k / (n - 1)); g.fillRect(0, y0, cw, y1 - y0); if (k) { g.fillStyle = mix(top, bot, (k - 1) / (n - 1)); for (let x = (k % 2); x < cw; x += 2) g.fillRect(x, y0, 1, 1); } }
    let q = p * 97 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    g.globalAlpha = Math.max(0.15, 1 - lq * 1.6); for (let i = 0; i < cw * 0.5; i++) { g.fillStyle = r() < 0.2 ? '#ffffff' : '#8a93a8'; g.fillRect(Math.floor(r() * cw), Math.floor(r() * H), 1, 1); } g.globalAlpha = 1;
    return skc;
  }
  function draw3d(c, S, t, sel, pad, cw) {
    const p = view(S), col = E.colony(S, p), T = E.town(p), s = sky(t), L = Scene.look(p);
    c.drawImage(skyBg(p, s.light, cw), -pad, 0);
    if (s.up) { const sx = -pad + s.a * (W + pad * 2), sy = 70 - Math.sin(Math.PI * s.a) * 52; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const d = Math.hypot(dx, dy); if (d < 5) px(c, d < 3.5 ? '#fff3c4' : '#f0c060', sx + dx, sy + dy); else if (d < 9 && BAY[(dy + 12) & 3][(dx + 12) & 3] < (9 - d) / 4 * 0.5) px(c, '#f0c060', sx + dx, sy + dy); } }
    else { const mx = -pad + s.a * (W + pad * 2), my = 50 - Math.sin(Math.PI * s.a) * 30; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) < 3.4) px(c, dx > 1 ? '#3b4252' : '#c9d1e0', mx + dx, my + dy); }
    const so = (t % 70) / 70, stx = -pad - 10 + so * (W + pad * 2 + 20);
    if (so < 1) { px(c, '#3b4252', stx, 24, 9, 1); px(c, '#6b7387', stx + 3, 22, 3, 3); if (blink(t, 1.5)) px(c, 'r', stx + 4, 21); }
    Colony3D.draw(c, col, p, L, t, s, sel, pad, cw);
    weather(c, p, t, pad);
    if (!col) {
      const label = 'COLONIZE', w = textWidth(label) + 10, x = Math.round(80 - w / 2), hot = blink(t, 1.5);
      px(c, 'k', x, 44, w, 15); px(c, hot ? 'y' : 'o', x + 1, 45, w - 2, 13); drawText(c, label, x + 5, 49, '#0b0d1a', null);
      drawText(c, T.good.toUpperCase(), Math.round(80 - textWidth(T.good) / 2), 64, '#c9d1e0');
      return header(c, E.D.planets[p % E.D.planets.length].n.toUpperCase(), 'NO TOWN YET');
    }
    // levels as dots in front of each plot; a broken building smokes and blinks TAP
    col.b.forEach((b, i) => {
      if (!b || b.t === 'pad') return;
      const [x, y] = Colony3D.screen(Colony3D.plotX(i) + 0.32, 0.02, 0.36, pad, cw);
      for (let k = 0; k < E.D.colony.maxLevel; k++) px(c, k < b.l ? 'y' : 't', Math.round(x) - 6 + k * 3, Math.round(y), 2, 1);
    });
    if (col.dmg >= 0 && col.b[col.dmg]) {
      const [x, y] = Colony3D.screen(Colony3D.plotX(col.dmg), 0.6, 0, pad, cw);
      for (let k = 0; k < 6; k++) { const a = (t * 0.6 + k / 6) % 1, sx = x + Math.sin(k * 2.3 + t) * 3 + a * 4, sy = y - a * 26; px(c, a < 0.4 ? 'G' : 'g', sx, sy, a < 0.5 ? 3 : 2, a < 0.5 ? 3 : 2); }
      if (blink(t, 3)) { px(c, 'r', x - 1, y + 2, 2, 2); drawText(c, 'TAP', Math.round(x) - 5, Math.round(y) - 34, '#ffd34d'); }
    }
    header(c, T.town.toUpperCase(), `POP ${col.pop}/${E.homes(col)}`);
  }

  // ---- the whole view ----
  function draw(c, S, t, sel, pad = 0, cw = W) {
    load3d(); padNow = pad; cwNow = cw;
    if (has3d()) return draw3d(c, S, t, sel, pad, cw);
    const p = view(S), col = E.colony(S, p), T = E.town(p), s = sky(t), night = 1 - s.light;
    c.drawImage(background(p, s.light, pad, cw), -pad, 0);
    // the sun crosses the sky by day, a moon by night; your station drifts over now and then
    if (s.up) { const sx = -pad + s.a * (W + pad * 2), sy = GY - 22 - Math.sin(Math.PI * s.a) * 70; for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const d = Math.hypot(dx, dy); if (d < 5) px(c, d < 3.5 ? '#fff3c4' : '#f0c060', sx + dx, sy + dy); else if (d < 9 && (1 - (d - 5) / 4) * 0.7 > BAY[(dy + 12) & 3][(dx + 12) & 3]) px(c, '#f0a050', sx + dx, sy + dy); } }
    else { const mx = -pad + s.a * (W + pad * 2), my = GY - 50 - Math.sin(Math.PI * s.a) * 40; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) < 3.4) px(c, dx > 1 ? '#3b4252' : '#c9d1e0', mx + dx, my + dy); }
    const so = (t % 70) / 70, stx = -pad - 10 + so * (W + pad * 2 + 20);
    if (so < 1) { px(c, '#3b4252', stx, 24, 9, 1); px(c, '#6b7387', stx + 3, 22, 3, 3); if (blink(t, 1.5)) px(c, 'r', stx + 4, 21); }
    if (!col) return drawEmpty(c, p, t, pad, night);
    const glow = [];
    // the town spreads up the hills behind the street: one little hut for every 3 colonists
    const huts = Math.min(24, Math.floor(col.pop / 3));
    for (let k = 0; k < huts; k++) {
      const hx = Math.round(((k * 0.618 + 0.11) % 1) * (W - 10)) + 2, hy = GY - 13 - ((k * 7) % 5) * 2, roof = ['n', 'R', 'B', 'g'][k % 4];
      px(c, 'k', hx - 1, hy - 1, 7, 6); px(c, '#6b7387', hx, hy + 1, 5, 3); px(c, roof, hx - 1, hy - 1, 7, 2); px(c, 't', hx + 2, hy + 2, 1, 1); glow.push(['y', hx + 2, hy + 2, 1, 1]);
    }
    col.b.forEach((b, i) => { if (b) building(c, b.t, plotX(i) + 1, GY, b.l, t, i, glow, p); });
    // fewer people out at night
    const n = Math.min(16, col.pop), out = night > 0.6 ? Math.ceil(n / 4) : n;
    for (let j = 0; j < out; j++) walker(c, j, t, n);
    // night falls over everything, then the lights come on
    if (night > 0.05) { c.globalAlpha = night * 0.35; c.fillStyle = '#070816'; c.fillRect(-pad, 0, cw, GY + 5); c.globalAlpha = 1; }
    if (night > 0.3) glow.forEach(([g, x, y, w, h]) => px(c, g, x, y, w, h));
    weather(c, p, t, pad);
    // broken building: smoke and a red light
    if (col.dmg >= 0 && col.b[col.dmg]) {
      const x = plotX(col.dmg) + 1;
      for (let k = 0; k < 6; k++) { const a = (t * 0.6 + k / 6) % 1, sx = x + 6 + Math.sin(k * 2.3 + t) * 3 + a * 4, sy = GY - 12 - a * 26; px(c, a < 0.4 ? 'G' : 'g', sx, sy, a < 0.5 ? 3 : 2, a < 0.5 ? 3 : 2); }
      if (blink(t, 3)) { px(c, 'r', x + 7, GY - 6, 2, 2); drawText(c, 'TAP', x + 2, GY - 34, '#ffd34d'); }
    }
    // plots: empty ones blink a +, levels show as dots on the street, the chosen one gets a yellow frame
    col.b.forEach((b, i) => {
      const x = plotX(i);
      if (!b) { for (let k = 0; k < 14; k += 2) { px(c, 'g', x + 2 + k, GY - 1); px(c, 'g', x + 2 + k, GY - 12); } for (let k = 0; k < 12; k += 2) { px(c, 'g', x + 2, GY - 12 + k); px(c, 'g', x + 15, GY - 12 + k); } const bl = blink(t, 1.2, i * 0.3); px(c, bl ? 'w' : 'G', x + 8, GY - 9, 2, 6); px(c, bl ? 'w' : 'G', x + 6, GY - 7, 6, 2); }
      else if (b.t !== 'pad') for (let k = 0; k < E.D.colony.maxLevel; k++) px(c, k < b.l ? 'y' : 't', x + 3 + k * 3, GY + 2, 2, 1);
      if (sel === i && blink(t, 3)) { for (let a = 0; a < PW; a++) { px(c, 'y', x + a, GY - 38); px(c, 'y', x + a, GY + 4); } for (let a = 0; a < 42; a++) { px(c, 'y', x, GY - 38 + a); px(c, 'y', x + PW - 1, GY - 38 + a); } }
    });
    header(c, T.town.toUpperCase(), `POP ${col.pop}/${E.homes(col)}`);
  }
  function header(c, name, sub) {
    px(c, 'k', 1, 1, 26, 11); px(c, 'o', 2, 2, 24, 9); drawText(c, '<UP', 7, 4, '#0b0d1a', null);
    drawText(c, name, Math.round(93 - textWidth(name) / 2), 4, '#ffd34d');
    if (sub) drawText(c, sub, Math.round(93 - textWidth(sub) / 2), 12, '#c9d1e0');
  }
  // no town yet: survey stakes and a button to found one
  function drawEmpty(c, p, t, pad, night) {
    const T = E.town(p), label = 'COLONIZE', w = textWidth(label) + 10, x = Math.round(80 - w / 2);
    if (night > 0.05) { c.globalAlpha = night * 0.35; c.fillStyle = '#070816'; c.fillRect(-pad, 0, W + pad * 2, GY + 5); c.globalAlpha = 1; }
    for (let i = 0; i < 6; i++) { const sx = 18 + i * 25; px(c, 'k', sx, GY - 6, 1, 6); px(c, i % 2 ? 'o' : 'y', sx + 1, GY - 6, 3, 2); }
    weather(c, p, t, pad);
    const hot = blink(t, 1.5);
    px(c, 'k', x, 44, w, 15); px(c, hot ? 'y' : 'o', x + 1, 45, w - 2, 13); drawText(c, label, x + 5, 49, '#0b0d1a', null);
    drawText(c, T.good.toUpperCase(), Math.round(80 - textWidth(T.good) / 2), 64, '#c9d1e0');
    header(c, E.D.planets[p % E.D.planets.length].n.toUpperCase(), 'NO TOWN YET');
  }

  // what a tap at (x, y) means: 'back', 'found', a plot number, or null
  function hit(S, x, y) {
    if (x < 28 && y < 13) return 'back';
    const col = E.colony(S, view(S));
    if (!col) return y > 38 && y < 72 ? 'found' : null;
    if (has3d()) return Colony3D.pick(x, y, padNow, cwNow);
    if (y < GY - 42 || y > GY + 8) return null;
    const i = Math.floor((x - PX0) / PW); return i >= 0 && i < E.D.colony.plots ? i : null;
  }
  // a 24 x 24 picture of a building for the lists
  function buildIcon(id) {
    const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
    g.fillStyle = '#141826'; g.fillRect(0, 0, 24, 24); g.fillStyle = '#3b4252'; g.fillRect(0, 21, 24, 3);
    const glow = []; building(g, id, 4, 21, id === 'mine' ? 2 : 2, 0.5, 0, glow, 0);
    return c;
  }
  return { draw, hit, buildIcon, view, GY };
})();
