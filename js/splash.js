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
  // each sound cue plays once per card
  const cued = new Set(), cue = (id, on, name = id) => { if (on && !cued.has(phase + id)) { cued.add(phase + id); Sfx.play(name); } };

  // ---------- part 1: made with Claude ----------
  const W = 160, H = 200, NAME = 'CLAUDE', SC = 4;
  const nameW = (NAME.length * 4 - 1) * SC, NX = Math.round((W - nameW) / 2), NY = 92;
  // the pixel cards fill the whole screen: the canvas is FW x FH art pixels, with the 160 x 200 card centred at (OX, OY)
  let FW = W, FH = H, OX = 0, OY = 0, stars = [], TSTARS = [];
  function fitArt() {
    const dpr = window.devicePixelRatio || 1, iw = innerWidth * dpr, ih = innerHeight * dpr;
    let k = Math.min(iw / W, ih / H); const w = Math.floor(k); if (w >= 1 && (k - w) / k <= 0.15) k = w;
    FW = Math.ceil(iw / k); FH = Math.ceil(ih / k); OX = Math.floor((FW - W) / 2); OY = Math.floor((FH - H) / 2);
    cv.width = FW; cv.height = FH; cv.style.width = FW * k / dpr + 'px'; cv.style.height = FH * k / dpr + 'px';
    const n = Math.round(FW * FH / 650);
    // scattered at random, with a few loose clumps so the sky never looks like a grid
    const R = Math.random, spot = () => { if (R() < 0.3) { const c = clumps[Math.floor(R() * clumps.length)]; return [Math.round(c[0] + (R() - .5) * 26), Math.round(c[1] + (R() - .5) * 18)]; } return [Math.floor(R() * FW), Math.floor(R() * FH)]; };
    const clumps = Array.from({ length: 4 }, () => [R() * FW, R() * FH]);
    stars = Array.from({ length: n }, () => { const [x, y] = spot(); return { x, y, p: Math.floor(R() * 5), b: R() < 0.15 }; });
    TSTARS = Array.from({ length: n }, () => { const [x, y] = spot(); return [x, y, R() < 0.2 ? 0 : 1 + Math.floor(R() * 2)]; });
  }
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
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, FW, FH);
    for (const st of stars) { if (s * 3 < st.p * 0.4) continue; ctx.fillStyle = st.b ? '#8a93a8' : '#3b4252'; ctx.fillRect(st.x, st.y, 1, 1); }
    ctx.save(); ctx.translate(OX, OY); drawClaudeCard(s); ctx.restore();
    if (s > 3.45) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.floor((s - 3.45) / 0.07) / 5)})`; ctx.fillRect(0, 0, FW, FH); }
  }
  function drawClaudeCard(s) {
    // letters appear where the beam has passed, glowing hot then cooling
    for (const c of cells) {
      if (s < c.at) continue;
      const age = s - c.at, k = Math.min(heat.length - 1, Math.floor(age / 0.12));
      ctx.fillStyle = '#3a1a10'; ctx.fillRect(c.x + 1, c.y + 1, SC, SC); // a dark edge so it reads on black
      ctx.fillStyle = heat[k]; ctx.fillRect(c.x, c.y, SC, SC);
    }
    cue('in', s > 0.05, 'swoosh'); if (s >= SWEEP0 && s < SWEEP1) Sfx.play('weld'); cue('out', s > SWEEP1, 'whooshOut');
    cue('made', s > 2.15, 'blip'); cue('shine', s > 2.5);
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
  }

  // ---------- part 2: RaggedyFool / Games, lightning, presents ----------
  // italic (skewed) and tilted steeply; the letters of RaggedyFool fly in one by one and stamp down,
  // Games streaks in from the right, the bolt hits and "presents" crackles on with a shockwave and electric arcs
  const ANG = -20, SKEW = ANG, /* skew = tilt: each line runs at the angle, every letter stands straight up */ ease = q => 1 - (1 - Math.max(0, Math.min(1, q))) ** 3;
  const back = q => { q = Math.max(0, Math.min(1, q)); const c = 1.9; return 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2; };
  const split = el => { el.innerHTML = [...el.textContent].map(c => `<i>${c}</i>`).join(''); return [...el.children]; };
  const L1 = split(w1), L3 = split(w3);
  const fly = L1.map((_, i) => ({ d: 0.05 + i * 0.055, x: (Math.random() - .5) * 1.6, y: (Math.random() < .5 ? -1 : 1) * (0.35 + Math.random() * 0.4), r: (Math.random() - .5) * 540, k: 2.5 + Math.random() * 2 }));
  const flick = L3.map((_, j) => 0.06 + j * 0.05 + Math.random() * 0.06);
  function fitStudio() {
    w1.style.fontSize = '100px';
    const a = Math.abs(ANG) * Math.PI / 180, w = w1.offsetWidth * 1.08;
    const k = Math.min(innerWidth * 0.84 / (w * Math.cos(a)), innerHeight * 0.15 / 100);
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
  let bolt = null, branches = [], hit = null, word = null, arcs = [], arcStep = -1;
  function strike() {
    const dpr = window.devicePixelRatio || 1, r = w3.getBoundingClientRect();
    word = { x: (r.left + r.width / 2) * dpr, y: (r.top + r.height / 2) * dpr, rx: w3.offsetWidth / 2 * dpr, ry: w3.offsetHeight / 2 * dpr };
    hit = [word.x, (r.top + r.height * 0.2) * dpr];
    const x0 = hit[0] + (Math.random() - .5) * innerWidth * 0.3 * dpr;
    bolt = makeBolt(x0, -10, hit[0], hit[1], innerWidth * 0.35 * dpr, 7);
    branches = [1, 2, 3].map(() => { const p = bolt[Math.floor(bolt.length * (0.2 + Math.random() * 0.5))]; return makeBolt(p[0], p[1], p[0] + (Math.random() - .5) * innerWidth * 0.5 * dpr, p[1] + innerHeight * (0.08 + Math.random() * 0.12) * dpr, innerWidth * 0.12 * dpr, 5); });
  }
  // a point on the tilted oval around "presents"
  function rim(t, out) {
    const a = ANG * Math.PI / 180, x = Math.cos(t) * word.rx * out, y = Math.sin(t) * word.ry * out * 1.6;
    return [word.x + x * Math.cos(a) - y * Math.sin(a), word.y + x * Math.sin(a) + y * Math.cos(a)];
  }
  function drawBolt(alpha, s) {
    const g = boltCv.getContext('2d'), dpr = window.devicePixelRatio || 1;
    g.clearRect(0, 0, boltCv.width, boltCv.height);
    if (!bolt) return;
    const line = (pts, w) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w; g.stroke(); };
    g.lineJoin = 'miter';
    if (alpha > 0) {
      g.globalAlpha = alpha; g.strokeStyle = '#fff'; g.shadowColor = '#cfe8ff'; g.shadowBlur = 18 * dpr;
      line(bolt, 4 * dpr); branches.forEach(b => line(b, 1.6 * dpr));
      g.shadowBlur = 0; line(bolt, 2 * dpr);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(hit[0], hit[1], 7 * dpr * alpha, 0, 7); g.fill();
    }
    // two shockwave rings rolling out from where the bolt hit
    for (const lag of [0, 0.12]) {
      const q = (s - HIT - lag) / 0.7; if (q <= 0 || q >= 1) continue;
      g.globalAlpha = (1 - q) * 0.9; g.strokeStyle = lag ? '#7fc8ff' : '#fff'; g.shadowColor = '#7fc8ff'; g.shadowBlur = 14 * dpr;
      g.lineWidth = (lag ? 3 : 6) * dpr * (1 - q) + dpr;
      g.beginPath(); g.ellipse(hit[0], hit[1], ease(q) * innerWidth * 0.75 * dpr, ease(q) * innerWidth * 0.32 * dpr, ANG * Math.PI / 180, 0, 7); g.stroke();
    }
    // electric arcs crackling around the word, new ones every 45 ms, dying down
    const life = (s - HIT - 0.08) / 1.1;
    if (life > 0 && life < 1) {
      const step = Math.floor(s / 0.045);
      if (step !== arcStep) {
        arcStep = step; arcs = []; if (Math.random() < 0.5) Sfx.play('crackle');
        const n = Math.random() < life * 0.9 ? 1 : 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < n; i++) {
          const t = Math.random() * 6.283, sp = 0.35 + Math.random() * 0.6, [x0, y0] = rim(t, 0.95 + Math.random() * 0.2), [x1, y1] = rim(t + sp, 0.95 + Math.random() * 0.3);
          arcs.push(makeBolt(x0, y0, x1, y1, word.ry * 1.6, 4));
        }
      }
      g.globalAlpha = 1 - life; g.strokeStyle = '#e8f6ff'; g.shadowColor = '#4aa8ff'; g.shadowBlur = 10 * dpr;
      arcs.forEach(p => line(p, 1.5 * dpr));
    }
    g.shadowBlur = 0; g.globalAlpha = 1;
  }
  const STRIKE = 1.2, HIT = 1.3;
  function drawStudio(s) {
    const vw = innerWidth, vh = innerHeight;
    // RaggedyFool: each letter tumbles in from somewhere off to the side, big and blurred, and stamps down with a white flare
    L1.forEach((el, i) => {
      const f = fly[i], q = (s - f.d) / 0.42, e = back(q), m = 1 - ease(q);
      el.style.opacity = q <= 0 ? 0 : Math.min(1, q * 3).toFixed(3);
      el.style.transform = `translate(${f.x * vw * m}px, ${f.y * vh * m}px) rotate(${f.r * m}deg) scale(${1 + (f.k - 1) * (1 - e)})`;
      if (q >= 1 && !el.landed) { el.landed = 1; Sfx.play('stamp'); }
      const gl = q < 1 ? 0 : Math.max(0, 1 - (q - 1) * 0.42 / 0.35);
      el.style.filter = q < 1 ? `blur(${(m * 6).toFixed(1)}px)` : 'none';
      el.style.textShadow = gl > 0 ? `0 0 ${(4 + 14 * gl).toFixed(1)}px rgba(255,255,255,${gl.toFixed(2)})` : 'none';
    });
    // Games streaks in from the right, stretched and blurred, and snaps upright
    const gq = (s - 0.72) / 0.32, gm = 1 - ease(gq);
    if (gq > 0 && !w2.played) { w2.played = 1; Sfx.play('swoosh'); }
    w2.style.opacity = gq <= 0 ? 0 : 1;
    w2.style.transform = `translateX(${gm * vw * 1.3}px) skewX(${-40 * gm}deg) scaleX(${1 + 0.8 * gm})`;
    w2.style.filter = gq < 1 ? `blur(${(gm * 10).toFixed(1)}px)` : 'none';
    if (s >= STRIKE && !bolt) { strike(); Sfx.play('zap'); }
    // the bolt flickers on and off a couple of times, then fades
    const b = s < STRIKE ? 0 : s < HIT ? 1 : s < HIT + 0.06 ? 0.25 : s < HIT + 0.14 ? 1 : Math.max(0, 1 - (s - HIT - 0.14) / 0.35);
    drawBolt(b, s);
    flash.style.opacity = s < HIT ? 0 : Math.max(0, 0.95 - (s - HIT) / 0.4).toFixed(3);
    const shake = s > HIT && s < HIT + 0.3 ? (Math.random() - .5) * 14 * (1 - (s - HIT) / 0.3) : 0;
    tilt.style.transform = `rotate(${ANG}deg) skewX(${SKEW}deg) translate(${shake}px, ${shake * 0.6}px)`;
    // presents: each letter sparks on with a flicker, glowing electric blue, then the glow settles
    w3.style.opacity = s < HIT ? 0 : 1;
    const flickNow = Math.floor(s / 0.03);
    L3.forEach((el, j) => {
      const q = s - HIT - flick[j];
      let o = q < 0 ? 0 : q > 0.32 ? 1 : ((flickNow * 7 + j * 13) % 10) / 10 > 0.45 ? 1 : 0.12;
      el.style.opacity = o;
      const gl = q < 0 ? 0 : 0.35 + 0.65 * Math.max(0, 1 - q / 1.2);
      el.style.textShadow = `0 0 ${(3 + 6 * gl).toFixed(1)}px rgba(191,230,255,${gl.toFixed(2)}), 0 0 ${(8 + 16 * gl).toFixed(1)}px rgba(74,168,255,${gl.toFixed(2)})`;
      const j2 = q > 0 && q < 0.32 ? (Math.random() - .5) * 4 : 0;
      el.style.transform = `translate(${j2}px, ${-j2}px)`;
    });
    studio.style.opacity = s > 3.7 ? Math.max(0, 1 - (s - 3.7) / 0.4).toFixed(3) : 1;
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
  function drawTitle(s) {
    ctx.fillStyle = '#070816'; ctx.fillRect(0, 0, FW, FH);
    TSTARS.forEach(([x, y, z], i) => { ctx.fillStyle = Math.sin(s * 3 + i) > 0.8 ? '#ffffff' : z ? '#3b4252' : '#8a93a8'; ctx.fillRect(x, y, 1, 1); });
    // the planet rising at the bottom
    const rise = 30 * (1 - ease(s / 1.2));
    const pcx = FW / 2, pcy = FH + 82 + rise;
    for (let y = FH - 64; y < FH; y++) for (let x = 0; x < FW; x++) {
      const dx = x - pcx, dy = y - pcy, d = Math.hypot(dx, dy); if (d > 112) continue;
      const band = Math.sin(y * .45 + Math.sin(x * .06) * 1.6);
      let c = band > .5 ? '#7a3e1c' : band > -.3 ? '#5a2c16' : '#3e1e10';
      if ((dx * .55 - dy * .2) / 112 > .3 && (x + y) % 2) c = '#1c0e08';
      if (d > 110.8) c = '#f08a24';
      ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);
    }
    cue('rum', true, 'rumble'); cue('scr', s > 0.1, 'swoosh'); for (let k = 0; k < 5; k++) cue('o' + k, s > 0.65 + k * 0.08, 'thud');
    cue('ring', s > 0.5, 'chime'); cue('fan', s > 1.05, 'fanfare'); cue('sub', s > 1.1, 'blip'); cue('shine', s > 1.3);
    ctx.save(); ctx.translate(OX, OY - Math.min(OY, 14));
    // the orbit ring around ORBIT: back half, the words, then the front half and the little drone on it
    const cx = 80, cy = 104, rx = 74, ry = 15, tilt = -0.1, ringOn = Math.min(1, Math.max(0, (s - 0.5) / 0.6));
    const ringPt = a => [cx + Math.cos(a) * rx * Math.cos(tilt) - Math.sin(a) * ry * Math.sin(tilt), cy + Math.cos(a) * rx * Math.sin(tilt) + Math.sin(a) * ry * Math.cos(tilt)];
    const ring = front => { for (let a = 0; a < Math.PI * 2 * ringOn; a += 0.03) { if ((Math.sin(a + Math.PI) > 0) !== front) continue; const [x, y] = ringPt(a + Math.PI); if (Math.floor(a * 20) % 3 === 0) continue; ctx.fillStyle = front ? '#4fd6e8' : '#1d4a58'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } };
    // the drone rides the ring: behind the words on the top half, in front on the bottom half
    const da = s * 1.6, droneFront = Math.sin(da) > 0;
    const drone = () => { if (ringOn < 1) return; const [x, y] = ringPt(da); ctx.imageSmoothingEnabled = false; ctx.drawImage(bot, Math.round(x) - 5, Math.round(y) - 5, 10, 10); };
    ring(false); if (!droneFront) drone();
    const sW = (9 * 4 - 1) * 3, oW = (5 * 4 - 1) * 6;
    bigText('SCRAPYARD', Math.round((W - sW) / 2) + Math.round((1 - ease((s - 0.1) / 0.5)) * -170), 58, 3, STEEL);
    bigText('ORBIT', Math.round((W - oW) / 2), 80, 6, FIRE, k => { const q = (s - 0.25 - k * 0.08) / 0.4; return q >= 1 ? 0 : -Math.round(140 * (1 - ease(q)) ** 2) + (q > 0.7 ? Math.round(Math.sin(q * 30) * 2) : 0); });
    // a shine runs across ORBIT once it has landed
    if (s > 1.3 && s < 1.75) { const sx = (W / 2 - oW / 2) + (oW + 30) * ((s - 1.3) / 0.45) - 15; ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let y = 80; y < 110; y++) ctx.fillRect(Math.round(sx - (y - 80) * 0.4), y, 3, 1); }
    ring(true);
    if (droneFront) drone();
    if (s > 1.1) { const k = Math.min(3, Math.floor((s - 1.1) / 0.08)), cols = ['#1b2033', '#3b4252', '#8a93a8', '#c9d1e0']; const t1 = 'A SPACE SALVAGE GAME'; drawText(ctx, t1, Math.round((W - textWidth(t1)) / 2), 128, cols[k], null); }
    ctx.restore();
    if (s > 3.0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, Math.floor((s - 3.0) / 0.07) / 5)})`; ctx.fillRect(0, 0, FW, FH); }
  }

  const LEN = [3.9, 4.15, 3.45];
  // set the studio card up while the Claude card still plays, hidden under it, so the switch has nothing heavy left to do
  // (measuring the big blackletter font, the full-screen bolt canvas, the first draw of the blurred letters)
  let prepped = false;
  function prepStudio() { prepped = true; fitStudio(); drawStudio(0); studio.classList.add('show'); }
  function next() {
    phase++; t0 = performance.now();
    if (phase === 1) { cv.hidden = true; if (!prepped) prepStudio(); } // letters placed off-screen before the card shows
    if (phase === 2) { studio.remove(); cv.hidden = false; sparks.length = 0; root.style.background = '#070816'; }
    if (phase >= 3) finish();
  }
  function finish() {
    if (finished) return; finished = true; cancelAnimationFrame(raf);
    root.classList.add('out'); setTimeout(() => root.remove(), 600);
  }
  // phones only allow sound after a touch, so with sound on the cards wait for one tap first
  function drawStart(s) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, FW, FH);
    for (const st of stars) { ctx.fillStyle = st.b && Math.sin(s * 2 + st.x) > 0.6 ? '#c9d1e0' : st.b ? '#8a93a8' : '#3b4252'; ctx.fillRect(st.x, st.y, 1, 1); }
    if (Math.floor(s * 1.6) % 2 === 0) { const t = 'TAP TO START'; drawText(ctx, t, Math.round((FW - textWidth(t)) / 2), Math.round(FH / 2) - 2, '#c9d1e0', null); }
  }
  function frame(now) {
    const s = (now - t0) / 1000;
    if (phase === -1) drawStart(s);
    if (phase === 0) { drawClaude(s); if (!prepped && s > 1.5) prepStudio(); }
    if (phase === 1) drawStudio(s);
    if (phase === 2) drawTitle(s);
    if (phase >= 0 && s > LEN[phase]) next();
    if (!finished) raf = requestAnimationFrame(frame);
  }
  root.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.unlock(); if (phase === -1) Sfx.play('blip'); next(); });
  if (Sfx.on) phase = -1;
  window.addEventListener('resize', () => { fitArt(); if (prepped && phase <= 1) fitStudio(); });
  fitArt();
  // wait for the studio font so the card never shows in the wrong letters
  (document.fonts && document.fonts.load ? document.fonts.load('100px RFTannenberg').catch(() => {}) : Promise.resolve())
    .then(() => { t0 = performance.now(); raf = requestAnimationFrame(frame); });
})();
