// Scrapyard Orbit - start-up splash screens: "made with Claude" (pixel art, the cutter drone welds the name),
// then the studio card (RaggedyFool / Games slide in, lightning strikes, "presents"), then the game's title card. Tap to skip ahead.
(function () {
  const root = document.createElement('div');
  root.id = 'splash';
  root.innerHTML = '<canvas id="splashArt" width="160" height="200"></canvas><div id="studio"><div class="tilt"><span class="w1">RaggedyFool</span><span class="w2">Games</span><span class="w3">presents</span></div><canvas id="bolt"></canvas><div class="flash"></div></div>';
  document.body.appendChild(root);
  const cv = root.querySelector('#splashArt'), ctx = cv.getContext('2d'), studio = root.querySelector('#studio'), tilt = studio.querySelector('.tilt'),
    w1 = studio.querySelector('.w1'), w2 = studio.querySelector('.w2'), w3 = studio.querySelector('.w3'), boltCv = studio.querySelector('#bolt'), flash = studio.querySelector('.flash');
  let phase = 0, t0 = performance.now(), raf = 0, finished = false;

  // ---------- part 1: made with Claude ----------
  const W = 160, H = 200, NAME = 'CLAUDE', SC = 4;
  const nameW = (NAME.length * 4 - 1) * SC, NX = Math.round((W - nameW) / 2), NY = 92;
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 73 + 11) % W, y: (i * 131 + 7) % H, p: i % 5, b: i % 7 === 0 }));
  const cells = []; // every pixel of the name, with the time the beam reaches it
  [...NAME].forEach((ch, k) => {
    const g = FONT[ch];
    for (let i = 0; i < 15; i++) if (g[i] === '1') cells.push({ x: NX + (k * 4 + i % 3) * SC, y: NY + Math.floor(i / 3) * SC });
  });
  const SWEEP0 = 0.55, SWEEP1 = 2.05; // seconds the drone takes to cross the name
  const beamX = s => NX - 4 + (nameW + 8) * Math.min(1, Math.max(0, (s - SWEEP0) / (SWEEP1 - SWEEP0)));
  cells.forEach(c => { c.at = SWEEP0 + (c.x - NX + 4) / (nameW + 8) * (SWEEP1 - SWEEP0); });
  // hot metal cools: white, yellow, orange, then the warm clay colour it keeps
  const heat = ['#ffffff', '#fff3b0', '#ffd34d', '#f5a13a', '#e8834f', '#d97757'];
  const sparks = [];
  const bot = document.createElement('canvas'); bot.width = 5; bot.height = 5; drawSprite(bot.getContext('2d'), 'cutbot', 0, 0);

  function drawClaude(s) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    for (const st of stars) { if (s * 3 < st.p * 0.4) continue; ctx.fillStyle = st.b ? '#8a93a8' : '#3b4252'; ctx.fillRect(st.x, st.y + ((s * 2 + st.p) % 1 > 0.5 && st.b ? 0 : 0), 1, 1); }
    // letters appear where the beam has passed, glowing hot then cooling
    for (const c of cells) {
      if (s < c.at) continue;
      const age = s - c.at, k = Math.min(heat.length - 1, Math.floor(age / 0.12));
      ctx.fillStyle = '#3a1a10'; ctx.fillRect(c.x + 1, c.y + 1, SC, SC); // a dark edge so it reads on black
      ctx.fillStyle = heat[k]; ctx.fillRect(c.x, c.y, SC, SC);
    }
    // a shine sweeps across once the name is finished
    if (s > 2.5 && s < 3.1) {
      const sx = NX - 10 + (nameW + 20) * ((s - 2.5) / 0.6);
      for (const c of cells) if (Math.abs(c.x - (sx - (c.y - NY) * 0.6)) < 3) { ctx.fillStyle = '#ffe9dc'; ctx.fillRect(c.x, c.y, SC, SC); }
    }
    // the cutter drone: flies in, sweeps along the top of the name with its beam on, then leaves
    let dx, dy;
    if (s < SWEEP0) { const q = s / SWEEP0; dx = -12 + (beamX(SWEEP0) + 12) * (1 - (1 - q) ** 2); dy = 50 + 20 * q; }
    else if (s < SWEEP1) { dx = beamX(s); dy = 70 + Math.sin(s * 9) * 1.5; }
    else { const q = Math.min(1, (s - SWEEP1) / 0.5); dx = beamX(SWEEP1) + 40 * q * q; dy = 70 - 60 * q * q; }
    if (s >= SWEEP0 && s < SWEEP1) {
      const tipY = NY + 15 * SC / 3 + Math.floor((Math.sin(s * 40) * 0.5 + 0.5) * (5 * SC));
      for (let y = dy + 9; y < tipY; y += 2) { ctx.fillStyle = (y / 2) % 2 ? '#ffffff' : '#e2453c'; ctx.fillRect(Math.round(dx), Math.round(y), 1, 2); }
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(dx) - 1, Math.round(tipY) - 1, 3, 3);
      if (Math.random() < 0.8) sparks.push({ x: dx, y: tipY, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * 1.8, life: 14 + Math.random() * 10 });
    }
    if (s < SWEEP1 + 0.5) { ctx.imageSmoothingEnabled = false; ctx.drawImage(bot, Math.round(dx) - 5, Math.round(dy), 10, 10); }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12;
      if (--p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = p.life > 12 ? '#fff3b0' : p.life > 6 ? '#ffd34d' : '#f08a24'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    // "MADE WITH" steps in above the name after the weld
    if (s > 2.15) {
      const k = Math.min(3, Math.floor((s - 2.15) / 0.08)), cols = ['#1b2033', '#3b4252', '#8a93a8', '#c9d1e0'];
      const txt = 'MADE WITH'; drawText(ctx, txt, Math.round((W - textWidth(txt)) / 2), NY - 14, cols[k], null);
    }
    // stepped fade to black at the end
    if (s > 3.45) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.floor((s - 3.45) / 0.07) / 5)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- part 2: RaggedyFool / Games, lightning, presents ----------
  const ANG = -12, ease = q => 1 - (1 - Math.max(0, Math.min(1, q))) ** 3;
  function fitStudio() {
    w1.style.fontSize = '100px';
    const a = Math.abs(ANG) * Math.PI / 180, w = w1.offsetWidth;
    const k = Math.min(innerWidth * 0.86 / (w * Math.cos(a)), innerHeight * 0.16 / 100);
    const F = Math.floor(100 * k);
    w1.style.fontSize = F + 'px'; w2.style.fontSize = Math.round(F * 0.82) + 'px'; w3.style.fontSize = Math.round(F * 0.42) + 'px';
    const dpr = window.devicePixelRatio || 1; boltCv.width = innerWidth * dpr; boltCv.height = innerHeight * dpr;
  }
  // a jagged bolt from the top of the screen to (x, y): split each piece and nudge the middle sideways, a few times over
  function makeBolt(x0, y0, x1, y1, rough, depth) {
    let pts = [[x0, y0], [x1, y1]];
    for (let d = 0; d < depth; d++) {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        out.push([(ax + bx) / 2 + (Math.random() - .5) * rough, (ay + by) / 2 + (Math.random() - .5) * rough * 0.3], pts[i]);
      }
      pts = out; rough *= 0.55;
    }
    return pts;
  }
  let bolt = null, branches = [], hit = null;
  function strike() {
    const dpr = window.devicePixelRatio || 1, r = w3.getBoundingClientRect();
    hit = [(r.left + r.width / 2) * dpr, (r.top + r.height * 0.15) * dpr];
    const x0 = hit[0] + (Math.random() - .5) * innerWidth * 0.3 * dpr;
    bolt = makeBolt(x0, -10, hit[0], hit[1], innerWidth * 0.35 * dpr, 7);
    branches = [1, 2, 3].map(() => { const p = bolt[Math.floor(bolt.length * (0.2 + Math.random() * 0.5))]; return makeBolt(p[0], p[1], p[0] + (Math.random() - .5) * innerWidth * 0.5 * dpr, p[1] + innerHeight * (0.08 + Math.random() * 0.12) * dpr, innerWidth * 0.12 * dpr, 5); });
  }
  function drawBolt(alpha) {
    const g = boltCv.getContext('2d'), dpr = window.devicePixelRatio || 1;
    g.clearRect(0, 0, boltCv.width, boltCv.height);
    if (!bolt || alpha <= 0) return;
    const line = (pts, w) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.stroke(); };
    g.globalAlpha = alpha; g.strokeStyle = '#fff'; g.lineJoin = 'miter'; g.shadowColor = '#cfe8ff'; g.shadowBlur = 18 * dpr;
    line(bolt, 4 * dpr); branches.forEach(b => line(b, 1.6 * dpr));
    g.shadowBlur = 0; line(bolt, 2 * dpr);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hit[0], hit[1], 7 * dpr * alpha, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  const STRIKE = 0.8, HIT = 0.9;
  function drawStudio(s) {
    const vw = innerWidth;
    w1.style.transform = `translateX(${(1 - ease(s / 0.55)) * -vw * 1.2}px)`;
    w2.style.transform = `translateX(${(1 - ease((s - 0.12) / 0.55)) * vw * 1.2}px)`;
    if (s >= STRIKE && !bolt) strike();
    // the bolt flickers on and off a couple of times, then fades
    const b = s < STRIKE ? 0 : s < HIT ? 1 : s < 0.96 ? 0.25 : s < 1.04 ? 1 : Math.max(0, 1 - (s - 1.04) / 0.35);
    drawBolt(b);
    flash.style.opacity = s < HIT ? 0 : Math.max(0, 0.95 - (s - HIT) / 0.4).toFixed(3);
    const shake = s > HIT && s < HIT + 0.25 ? (Math.random() - .5) * 10 * (1 - (s - HIT) / 0.25) : 0;
    tilt.style.transform = `rotate(${ANG}deg) translate(${shake}px, ${shake * 0.6}px)`;
    w3.style.opacity = s < HIT ? 0 : Math.min(1, (s - HIT) / 0.3).toFixed(3);
    w3.style.transform = `scale(${s < HIT ? 1.4 : 1 + 0.4 * (1 - ease((s - HIT) / 0.4))})`;
    studio.style.opacity = s > 3.1 ? Math.max(0, 1 - (s - 3.1) / 0.4).toFixed(3) : 1;
  }

  // ---------- part 3: the game's title card ----------
  const STEEL = ['#ffffff', '#dfe6f2', '#a9b4c8', '#6f7a92', '#454e63'], FIRE = ['#fff3b0', '#ffd34d', '#f5a13a', '#e2662c', '#a8401c'];
  // big pixel letters: each font pixel becomes an s-by-s block, each font row its own colour, with a dark outline
  function bigText(str, x, y, sc, rows, drop = 0) {
    [...str].forEach((ch, k) => {
      const g = FONT[ch] || FONT[' '], dy = typeof drop === 'function' ? drop(k) : drop;
      for (const pass of [0, 1]) for (let i = 0; i < 15; i++) if (g[i] === '1') {
        const X = x + (k * 4 + i % 3) * sc, Y = y + Math.floor(i / 3) * sc + dy;
        if (pass === 0) { ctx.fillStyle = '#0b0d1a'; ctx.fillRect(X - 1, Y - 1, sc + 2, sc + 2); ctx.fillRect(X + 1, Y + 2, sc, sc); }
        else { ctx.fillStyle = rows[Math.floor(i / 3)]; ctx.fillRect(X, Y, sc, sc); }
      }
    });
  }
  const TSTARS = Array.from({ length: 60 }, (_, i) => [(i * 97 + 5) % W, (i * 53 + 11) % 150, i % 3]);
  function drawTitle(s) {
    ctx.fillStyle = '#070816'; ctx.fillRect(0, 0, W, H);
    TSTARS.forEach(([x, y, z], i) => { ctx.fillStyle = Math.sin(s * 3 + i) > 0.8 ? '#ffffff' : z ? '#3b4252' : '#8a93a8'; ctx.fillRect(x, y, 1, 1); });
    // the planet rising at the bottom
    const rise = 30 * (1 - ease(s / 1.2));
    for (let y = 140; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x - 80, dy = y - (282 + rise), d = Math.hypot(dx, dy); if (d > 112) continue;
      const band = Math.sin(y * .45 + Math.sin(x * .06) * 1.6);
      let c = band > .5 ? '#7a3e1c' : band > -.3 ? '#5a2c16' : '#3e1e10';
      if ((dx * .55 - dy * .2) / 112 > .3 && (x + y) % 2) c = '#1c0e08';
      if (d > 110.8) c = '#f08a24';
      ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
    }
    // the orbit ring around ORBIT: back half, the words, then the front half and the little drone on it
    const cx = 80, cy = 104, rx = 74, ry = 15, tilt = -0.1, ringOn = Math.min(1, Math.max(0, (s - 0.5) / 0.6));
    const ringPt = a => [cx + Math.cos(a) * rx * Math.cos(tilt) - Math.sin(a) * ry * Math.sin(tilt), cy + Math.cos(a) * rx * Math.sin(tilt) + Math.sin(a) * ry * Math.cos(tilt)];
    const ring = front => { for (let a = 0; a < Math.PI * 2 * ringOn; a += 0.03) { if ((Math.sin(a) > 0) !== front) continue; const [x, y] = ringPt(a + Math.PI); if (Math.floor(a * 20) % 3 === 0) continue; ctx.fillStyle = front ? '#4fd6e8' : '#1d4a58'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } };
    ring(false);
    const sW = (9 * 4 - 1) * 3, oW = (5 * 4 - 1) * 6;
    bigText('SCRAPYARD', Math.round((W - sW) / 2) + Math.round((1 - ease((s - 0.1) / 0.5)) * -170), 58, 3, STEEL);
    bigText('ORBIT', Math.round((W - oW) / 2), 80, 6, FIRE, k => { const q = (s - 0.25 - k * 0.08) / 0.4; return q >= 1 ? 0 : -Math.round(140 * (1 - ease(q)) ** 2) + (q > 0.7 ? Math.round(Math.sin(q * 30) * 2) : 0); });
    // a shine runs across ORBIT once it has landed
    if (s > 1.3 && s < 1.75) { const sx = (W / 2 - oW / 2) + (oW + 30) * ((s - 1.3) / 0.45) - 15; ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let y = 80; y < 110; y++) ctx.fillRect(Math.round(sx - (y - 80) * 0.4), y, 3, 1); }
    ring(true);
    if (ringOn >= 1) { const a = s * 1.6, [x, y] = ringPt(a); if (Math.sin(a + Math.PI) > 0 || true) { ctx.imageSmoothingEnabled = false; ctx.drawImage(bot, Math.round(x) - 5, Math.round(y) - 5, 10, 10); } }
    if (s > 1.1) { const k = Math.min(3, Math.floor((s - 1.1) / 0.08)), cols = ['#1b2033', '#3b4252', '#8a93a8', '#c9d1e0']; const t1 = 'A SPACE SALVAGE GAME'; drawText(ctx, t1, Math.round((W - textWidth(t1)) / 2), 128, cols[k], null); }
    if (s > 3.0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.floor((s - 3.0) / 0.07) / 5)})`; ctx.fillRect(0, 0, W, H); }
  }

  const LEN = [3.9, 3.5, 3.45];
  function next() {
    phase++; t0 = performance.now();
    if (phase === 1) { cv.hidden = true; studio.classList.add('show'); fitStudio(); }
    if (phase === 2) { studio.remove(); cv.hidden = false; sparks.length = 0; root.style.background = '#070816'; }
    if (phase >= 3) finish();
  }
  function finish() {
    if (finished) return; finished = true; cancelAnimationFrame(raf);
    root.classList.add('out'); setTimeout(() => root.remove(), 600);
  }
  function frame(now) {
    const s = (now - t0) / 1000;
    if (phase === 0) drawClaude(s);
    if (phase === 1) drawStudio(s);
    if (phase === 2) drawTitle(s);
    if (s > LEN[phase]) next();
    if (!finished) raf = requestAnimationFrame(frame);
  }
  root.addEventListener('pointerdown', e => { e.preventDefault(); next(); });
  window.addEventListener('resize', () => { if (phase === 1) fitStudio(); });
  // wait for the studio font so the card never shows in the wrong letters
  (document.fonts && document.fonts.load ? document.fonts.load('100px RFTannenberg').catch(() => {}) : Promise.resolve())
    .then(() => { t0 = performance.now(); raf = requestAnimationFrame(frame); });
})();
