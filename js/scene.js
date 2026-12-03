// Scrapyard Orbit - the scene: starfield, planet, the wreck you tap, the station that grows, drones at work.
const Scene = (() => {
  const W = 160, H = 200, HX = 104, HY = 104, WX = 38, WY = 54;
  let cv, ctx, cb, t = 0;
  let wreck = null, wreckEnter = 0, shake = 0;
  const parts = [], floats = [];
  let pod = null;
  // a slot on the station for each module: where it sits relative to the hub
  const SLOT = { solar: [[-34, 0], [34, 0]], scanner: [[0, -9]], beacon: [[10, -8]], hab: [[0, 1]], foundry: [[14, 2]], fab: [[-27, 2]], dock: [[0, 10]], drive: [[-20, 13]] };

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  // ---- background, drawn once ----
  let bg;
  function makeBg() {
    bg = document.createElement('canvas'); bg.width = W; bg.height = H;
    const b = bg.getContext('2d'), r = rng(7);
    b.fillStyle = '#070816'; b.fillRect(0, 0, W, H);
    // nebula haze, dithered
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = Math.sin(x * .05 + y * .03) + Math.sin(x * .021 - y * .04 + 2) + Math.sin((x + y) * .013);
      if (n > 1.2 && (x + y) % 2 === 0) { b.fillStyle = n > 1.9 ? '#2a1d4d' : '#17143a'; b.fillRect(x, y, 1, 1); }
    }
    // distant sun, top right
    const sx = 146, sy = 14;
    for (let rr = 26; rr > 0; rr -= 1) for (let a = 0; a < 360; a += 2) {
      const x = Math.round(sx + Math.cos(a * Math.PI / 180) * rr), y = Math.round(sy + Math.sin(a * Math.PI / 180) * rr);
      if (rr > 18 && (x + y) % 2) continue;
      b.fillStyle = rr > 18 ? '#3a2a40' : rr > 10 ? '#7a4a40' : rr > 5 ? '#f0a050' : '#fff3c4'; b.fillRect(x, y, 1, 1);
    }
    // the rusty gas giant below
    const px_ = 80, py_ = 282, pr = 112;
    for (let y = 150; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x - px_, dy = y - py_, d = Math.sqrt(dx * dx + dy * dy);
      if (d > pr) continue;
      const band = Math.sin(y * .45 + Math.sin(x * .06) * 1.6), lit = (dx * .55 - dy * .2) / pr;
      let c = band > .5 ? '#b5733f' : band > -.3 ? '#8a5034' : '#6a3a2a';
      if (Math.abs(dx - 20) < 9 && Math.abs(y - 178) < 3) c = '#d8955a'; // a storm
      if (lit > .35 || (lit > .2 && (x + y) % 2)) c = '#3a2230';
      if (d > pr - 1.2) c = '#f0b070';
      b.fillStyle = c; b.fillRect(x, y, 1, 1);
    }
    // a thin ring
    for (let x = 0; x < W; x++) { const y = Math.round(168 + (x - 80) * (x - 80) * -.0025 + (x - 80) * .08); if (x % 3) { b.fillStyle = '#d8b48a'; b.fillRect(x, y, 1, 1); } }
  }
  const stars = [];
  function makeStars() { const r = rng(3); for (let i = 0; i < 90; i++) stars.push({ x: r() * W, y: r() * 160, z: 1 + Math.floor(r() * 3), ph: r() * 6 }); }

  // ---- the wreck: a random hull made of pixels; damage pokes holes in it ----
  function makeWreck(seed, gold) {
    const r = rng(seed * 977 + 13), GWd = 36, GH = 26, grid = [];
    for (let y = 0; y < GH; y++) grid.push(new Array(GWd).fill(0));
    const fill = (x0, y0, w, h, v) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < GWd && y < GH) grid[y][x] = v; };
    const bw = 16 + Math.floor(r() * 8), bh = 8 + Math.floor(r() * 4), bx = 6 + Math.floor(r() * 4), by = 9 + Math.floor(r() * 3);
    fill(bx, by, bw, bh, 1);
    for (let i = 0; i < bh; i++) fill(bx + bw, by + i, Math.max(0, 5 - Math.abs(i - bh / 2) * 1.2 | 0), 1, 1); // nose
    const pods = 1 + Math.floor(r() * 3);
    for (let i = 0; i < pods; i++) { const w = 5 + Math.floor(r() * 6), h = 3 + Math.floor(r() * 4); fill(bx + Math.floor(r() * (bw - w)), r() < .5 ? by - h : by + bh, w, h, 2); }
    fill(bx - 4, by + 2, 4, bh - 4, 3); // engine block
    // bites taken out of it: it's a wreck
    for (let i = 0; i < 4; i++) { const cx = bx + Math.floor(r() * bw), cy = r() < .5 ? by : by + bh - 1, rad = 1 + Math.floor(r() * 3); fill(cx - rad, cy - rad, rad * 2, rad * 2, 0); }
    const hull = gold ? ['y', 'o', 'N'] : ['G', 'g', 'w'], pix = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GWd; x++) {
      const v = grid[y][x];
      const edge = !v && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy] && grid[y + dy][x + dx]);
      if (edge) { pix.push({ x, y, c: 'k', o: 1 }); continue; }
      if (!v) continue;
      let c = v === 3 ? 'g' : v === 2 ? hull[1] : hull[0];
      if (y === by && v === 1) c = hull[2];
      const rust = Math.sin(x * .7 + seed) + Math.sin(y * 1.3 + seed * 2);
      if (!gold && rust > 1.3) c = (x + y) % 2 ? 'n' : 'N';
      if (v === 1 && y === by + 2 && x % 4 === 0 && x > bx + 2 && x < bx + bw - 2) c = r() < .7 ? 'c' : 'k';
      if (v === 3 && y === by + 3) c = 'r';
      pix.push({ x, y, c });
    }
    const order = pix.map((p, i) => i).filter(i => !pix[i].o).sort(() => r() - .5);
    return { pix, order, w: GWd, h: GH, gold, seed };
  }

  function drawWreck(S) {
    if (!wreck) return;
    const k = wreckEnter < 1 ? 1 - (1 - wreckEnter) ** 3 : 1;
    const ox = Math.round(WX - wreck.w / 2 - (1 - k) * 70 + Math.sin(t * .4) * 1.5 + (shake > 0 ? (Math.random() - .5) * 3 : 0));
    const oy = Math.round(WY - wreck.h / 2 + Math.sin(t * .6) * 2 + (shake > 0 ? (Math.random() - .5) * 2 : 0));
    const gone = new Set(wreck.order.slice(0, Math.floor((1 - S.wreckHp / S.wreckMax) * .5 * wreck.order.length)));
    const frenzy = E.buff(S, 'tap') > 1;
    wreck.pix.forEach((p, i) => { if (gone.has(i)) return; px(ctx, p.o && frenzy && blink(t, 6) ? 'o' : p.c, ox + p.x, oy + p.y); });
    wreck.ox = ox; wreck.oy = oy;
    // integrity bar
    const bw = 30, f = S.wreckHp / S.wreckMax;
    px(ctx, 'k', WX - bw / 2 - 1, WY + 16, bw + 2, 4); px(ctx, 's', WX - bw / 2, WY + 17, bw, 2); px(ctx, f > .3 ? 'L' : 'o', WX - bw / 2, WY + 17, Math.ceil(bw * f), 2);
  }

  // ---- the station ----
  function drawStation(S) {
    const L = id => E.lv(S, id), unlocked = m => S.scrapAll >= m.unlock;
    const ghost = (id, x, y) => { const [bx, by, bw, bh] = MOD_ART[id].box; if (!blink(t, 1)) return; for (let i = 0; i < bw; i += 2) { px(ctx, 'G', x + bx + i, y + by); px(ctx, 'G', x + bx + i, y + by + bh - 1); } for (let j = 0; j < bh; j += 2) { px(ctx, 'G', x + bx, y + by + j); px(ctx, 'G', x + bx + bw - 1, y + by + j); } };
    const each = (fn) => E.D.modules.forEach(m => SLOT[m.id].forEach(([dx, dy]) => fn(m, HX + dx, HY + dy)));
    // hab ring behind
    if (L('hab')) MOD_ART.hab.back(ctx, HX, HY + 1, L('hab'), t);
    // truss
    px(ctx, 'k', HX - 36, HY - 2, 72, 4); px(ctx, 'g', HX - 35, HY - 1, 70, 2);
    for (let x = HX - 35; x < HX + 35; x += 3) px(ctx, 'G', x, HY - 1 + ((x >> 1) % 2));
    each((m, x, y) => { if (m.id === 'hab') return; if (L(m.id)) MOD_ART[m.id].draw(ctx, x, y, L(m.id), t); else if (unlocked(m)) ghost(m.id, x, y); });
    // core hub
    px(ctx, 'k', HX - 7, HY - 10, 15, 21); px(ctx, 'G', HX - 6, HY - 9, 13, 19); px(ctx, 'w', HX - 6, HY - 9, 13, 2); px(ctx, 'g', HX + 3, HY - 7, 4, 17);
    for (let i = 0; i < 3; i++) px(ctx, blink(t, .7, i) ? 'y' : 'o', HX - 4 + i * 3, HY - 4, 2, 2);
    px(ctx, 'k', HX - 3, HY + 3, 6, 4); px(ctx, E.buff(S, 'mult') > 1 ? (blink(t, 4) ? 'W' : 'c') : 'c', HX - 2, HY + 4, 4, 2);
    if (L('hab')) MOD_ART.hab.draw(ctx, HX, HY + 1, L('hab'), t);
    else if (unlocked(E.M.hab)) ghost('hab', HX, HY + 1);
    // name plate
    if (S.jumps) drawText(ctx, 'ORBIT ' + (S.jumps + 1), HX - 18, HY + 32, '#8a93a8');
  }

  // ---- drones flying salvage runs ----
  const PERIOD = { claw: 5, drone: 6, tug: 8, net: 9, crew: 7, barge: 14, tether: 0, swarm: 0, crawl: 0, rake: 0 };
  function drawDrones(S) {
    const wx = (wreck && wreck.ox !== undefined ? wreck.ox + wreck.w / 2 : WX), wy = WY;
    E.D.helpers.forEach((h, hi) => {
      const n = E.own(S, h.id); if (!n) return;
      if (h.id === 'tether') { for (let i = 0; i < 40; i++) { const q = ((i / 40) + t * .3) % 1; if (i % 3) continue; px(ctx, 'c', HX - 8 + (wx + 12 - (HX - 8)) * q, HY - 4 + (wy - 6 - (HY - 4)) * q); } drawSprite(ctx, 'tether', HX - 22, HY - 20); return; }
      if (h.id === 'swarm') { const cnt = Math.min(40, n * 4); for (let i = 0; i < cnt; i++) { const a = t * (1 + i % 3 * .3) + i * 2.4, r = 12 + (i * 7) % 10; px(ctx, i % 4 ? 'p' : 'L', wx + Math.cos(a) * r, wy + Math.sin(a * 1.3) * r * .6); } return; }
      if (h.id === 'crawl') { const k = Math.min(3, n); for (let i = 0; i < k; i++) { const x = wx - 12 + ((t * 3 + i * 9) % 24); drawSprite(ctx, 'crawl', x, wy - 14 + (i % 2) * 22, Math.floor((t * 3 + i * 9) / 24) % 2 === 1); } return; }
      if (h.id === 'rake') { const a = t * .9; const x = wx + Math.cos(a) * 22, y = wy + Math.sin(a) * 9; drawSprite(ctx, 'rake', x - 4, y - 2, Math.cos(a) > 0); for (let i = 1; i < 6; i++) px(ctx, 'P', wx + Math.cos(a - i * .12) * 22, wy + Math.sin(a - i * .12) * 9); return; }
      const k = Math.min(3, n), per = PERIOD[h.id], [sw, sh] = sprSize(h.id);
      for (let i = 0; i < k; i++) {
        const p = (t / per + i / k + hi * .137) % 1, back = p >= .5, q = back ? (p - .5) * 2 : p * 2, e = q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
        const ax = HX - 10, ay = HY - 2 + (hi % 3 - 1) * 4, bx = wx + 14, by = wy - 4 + (hi % 3 - 1) * 5;
        const x0 = back ? bx : ax, y0 = back ? by : ay, x1 = back ? ax : bx, y1 = back ? ay : by;
        const arc = (hi % 2 ? -1 : 1) * (10 + hi * 2) * Math.sin(Math.PI * q);
        const x = x0 + (x1 - x0) * e - sw / 2, y = y0 + (y1 - y0) * e + arc - sh / 2;
        drawSprite(ctx, h.id, x, y, !back);
        if (back) px(ctx, 'o', x + sw, y + sh / 2);
        if (!back && q > .05 && q < .95) px(ctx, blink(t, 8) ? 'c' : 'b', x + sw, y + sh / 2);
      }
    });
  }

  // ---- pods drifting by ----
  function drawPod() {
    if (!pod) return;
    pod.x += pod.vx / 60;
    if (pod.x > W + 10) { pod = null; return; }
    const y = pod.y + Math.sin(t * 2) * 2;
    if (blink(t, 3)) { ctx.globalAlpha = .4; px(ctx, 'y', pod.x - 2, y - 2, 11, 9); ctx.globalAlpha = 1; }
    drawSprite(ctx, 'pod', pod.x, y);
    px(ctx, blink(t, 4) ? 'y' : 'o', pod.x + 3, y - 1);
    pod.cy = y;
  }

  function drawFx() {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; if (--p.life <= 0) { parts.splice(i, 1); continue; } px(ctx, p.c, p.x, p.y); }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.y -= .35; if (--f.life <= 0) { floats.splice(i, 1); continue; } drawText(ctx, f.text, Math.round(f.x - textWidth(f.text) / 2), Math.round(f.y), f.col); }
  }

  function frame(S, dt) {
    t += dt; if (shake > 0) shake -= dt; if (wreckEnter < 1) wreckEnter = Math.min(1, wreckEnter + dt * 1.2);
    ctx.drawImage(bg, 0, 0);
    stars.forEach(s => { s.x -= .02 * s.z; if (s.x < 0) s.x += W; px(ctx, Math.sin(t * 2 + s.ph) > .7 ? 'W' : s.z === 3 ? 'w' : s.z === 2 ? 'G' : 'g', s.x, s.y); });
    drawWreck(S); drawStation(S); drawDrones(S); drawPod(); drawFx();
  }

  // ---- events from the game ----
  function burst(x, y, n, cols, spd = 1.2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * spd; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 20 + Math.random() * 25, c: cols[i % cols.length] }); } }
  const api = {
    W, H,
    init(canvas, callbacks) {
      cv = canvas; cv.width = W; cv.height = H; ctx = cv.getContext('2d'); cb = callbacks; makeBg(); makeStars();
      cv.addEventListener('pointerdown', e => {
        const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
        if (pod && Math.abs(x - (pod.x + 3)) < 10 && Math.abs(y - (pod.cy + 2)) < 9) { burst(pod.x + 3, pod.cy + 2, 30, ['y', 'o', 'W'], 1.6); const k = pod.kind; pod = null; cb.onPod(k, x, y); return; }
        if (wreck && x > (wreck.ox || 0) - 6 && x < (wreck.ox || 0) + wreck.w + 6 && y > (wreck.oy || 0) - 6 && y < (wreck.oy || 0) + wreck.h + 8) cb.onTap(x, y);
      });
    },
    frame,
    newWreck(seed, gold, enter = true) { wreck = makeWreck(seed, gold); wreckEnter = enter ? 0 : 1; },
    tapFx(x, y, amount) { shake = .12; burst(x, y, 5, ['o', 'G', 'w']); floats.push({ x, y: y - 6, text: '+' + amount, col: '#ffd34d', life: 45 }); },
    breakFx(amount) {
      if (wreck) wreck.pix.forEach((p, i) => { if (i % 3) return; const x = wreck.ox + p.x, y = wreck.oy + p.y, a = Math.atan2(y - WY, x - WX); parts.push({ x, y, vx: Math.cos(a) * (Math.random() * 1.5 + .3), vy: Math.sin(a) * (Math.random() * 1.5 + .3), life: 40 + Math.random() * 30, c: p.c }); });
      floats.push({ x: WX, y: WY - 20, text: '+' + amount, col: '#a6f06a', life: 90 });
    },
    spawnPod(kind) { pod = { x: -10, y: 18 + Math.random() * 30, vx: 10 + Math.random() * 4, kind }; },
    hasPod: () => !!pod,
    float(text, x = 80, y = 60, col = '#ffffff') { floats.push({ x, y, text, col, life: 80 }); },
  };
  return api;
})();
