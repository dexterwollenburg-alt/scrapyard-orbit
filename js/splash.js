// Scrapyard Orbit - start-up splash screens: "made with Claude" (pixel art, the cutter drone welds the name),
// then the studio card "RaggedyFool Games". Tap to skip ahead.
(function () {
  const root = document.createElement('div');
  root.id = 'splash';
  root.innerHTML = '<canvas id="splashArt" width="160" height="200"></canvas><div id="studio"><span>RaggedyFool Games</span></div>';
  document.body.appendChild(root);
  const cv = root.querySelector('#splashArt'), ctx = cv.getContext('2d'), studio = root.querySelector('#studio'), word = studio.querySelector('span');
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

  // ---------- part 2: RaggedyFool Games ----------
  function fitStudio() {
    word.style.fontSize = '100px';
    const a = 14 * Math.PI / 180, w = word.offsetWidth, h = word.offsetHeight;
    const k = Math.min(innerWidth * 0.92 / (w * Math.cos(a) + h * Math.sin(a)), innerHeight * 0.6 / (w * Math.sin(a) + h * Math.cos(a)));
    word.style.fontSize = Math.floor(100 * k) + 'px';
  }

  const LEN = [3.9, 3.0];
  function next() {
    phase++; t0 = performance.now();
    if (phase === 1) { cv.hidden = true; studio.classList.add('show'); fitStudio(); }
    if (phase >= 2) finish();
  }
  function finish() {
    if (finished) return; finished = true; cancelAnimationFrame(raf);
    root.classList.add('out'); setTimeout(() => root.remove(), 600);
  }
  function frame(now) {
    const s = (now - t0) / 1000;
    if (phase === 0) drawClaude(s);
    if (s > LEN[phase]) next();
    if (!finished) raf = requestAnimationFrame(frame);
  }
  root.addEventListener('pointerdown', e => { e.preventDefault(); next(); });
  window.addEventListener('resize', () => { if (phase === 1) fitStudio(); });
  // wait for the studio font so the card never shows in the wrong letters
  (document.fonts && document.fonts.load ? document.fonts.load('100px RFTannenberg').catch(() => {}) : Promise.resolve())
    .then(() => { t0 = performance.now(); raf = requestAnimationFrame(frame); });
})();
