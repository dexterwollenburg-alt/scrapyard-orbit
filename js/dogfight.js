// Scrapyard Orbit - the defense platform: its hangar (an inside view, like the station's rooms) and the dogfight mini game.
// In a fight your squad flies in a V near the bottom: hold anywhere and drag to move the whole V, and every fighter fires
// straight up on its own. Raiders strafe across the top, keep out of your firing lane, dive at you and shoot back; the big
// one in the last wave stays away from your lane, so you have to go after it. Pirates, an alien swarm or a meteor storm
// come in three waves. Same 160 x 200 world as the other views (wider screens see more sky). Balance: node tools/fight.js
const Dogfight = (() => {
  const W = 160; let H = 200, ST_Y = 186; // the station's deck runs across the bottom of the fight
  // on a phone the fight fills the screen down to the tabs, so the field is taller than 200: KY is how much taller.
  // The raiders' flying heights, every shot's reach and the number of raiders grow with it.
  let KY = 1;
  function setHeight(h) {
    h = Math.max(200, Math.round(h)); if (h === H) return;
    const d = h - H; H = h; ST_Y = h - 14; KY = h / 200;
    if (F) { F.fy += d; F.allies.forEach(a => { a.y += d; }); F.stars.forEach(s => { s[1] *= h / (h - d); }); }
  }
  // ---- sprites, facing right ('.' empty) ----
  const SP = {
    dart: ['kk.......', '.kGk.....', '..kGwk...', 'ykGGGccWk', '..kGwk...', '.kGk.....', 'kk.......'],
    hammer: ['.kkk.....', 'kGGGkkkk.', 'kGgGGGGWk', 'ykGGGGk..', 'ykGcGGk..', 'ykGGGGk..', 'kGgGGGGWk', 'kGGGkkkk.', '.kkk.....'],
    wasp: ['..kk.....', '.krGk....', 'kkGGGwk..', 'ykGGGGcWk', 'kkGGGwk..', '.krGk....', '..kk.....'],
    moth: ['kkkk....', 'kccck...', '.kkGGk..', 'ykGGGwWk', '.kkGGk..', 'kccck...', 'kkkk....'],
    bulwark: ['.kkkk.....', 'kGGGGk....', 'kGgggGkk..', 'kkGGGGGGk.', 'ykGGNGGGWk', 'ykGNNNGGWk', 'ykGGNGGGWk', 'kkGGGGGGk.', 'kGgggGkk..', 'kGGGGk....', '.kkkk.....'],
    phantom: ['....kk.....', '...kPk.....', 'kk.kPPk....', 'ykPPPPpcwWk', 'kk.kPPk....', '...kPk.....', '....kk.....'],
    lancer: ['kk.........', 'kGk........', '.kGGkkkk...', 'ykGGGGcwwWk', '.kGGkkkk...', 'kGk........', 'kk.........'],
    valk: ['.kk.......', 'kGGk......', 'kNGGk.....', '.kGGGkk...', 'ykGGcGGwWk', '.kGGGkk...', 'kNGGk.....', 'kGGk......', '.kk.......'],
    pirate: ['k.......', 'kRk.....', '.krRk...', 'okrrrrWk', '.krRk...', 'kRk.....', 'k.......'],
    gunboat: ['...kkkk........', '..kRRRRkk......', 'kkkrrrrrRkkkk..', 'kRkrrwwrrrrrRkk', 'okRrrrrrrrrrrrW', 'okRrrrrrrrrrrrW', 'kRkrrwwrrrrrRkk', 'kkkrrrrrRkkkk..', '..kRRRRkk......', '...kkkk........'],
    alien: ['.k...k.', 'kLk.kLk', '.kLLLk.', 'kLlWlLk', '.kLLLk.', 'kLk.kLk', '.k...k.'],
    hive: ['....kkkkkkk....', '..kkPpPpPpPkk..', '.kPppLpppLppPk.', 'kPpLLlpWplLLpPk', 'kPppppLLLppppPk', '.kPpPpPpPpPpPk.', '..kkLkkLkkLkk..', '....k..k..k....'],
  };
  const SIZE = { moth: 6, bulwark: 10, phantom: 7, dart: 7, hammer: 9, wasp: 7, lancer: 8, valk: 9, pirate: 7, gunboat: 15, alien: 7, hive: 15 }; // hit radius; the fight is drawn with 2 x 2 pixels
  const Z = 2;
  // a sprite turned to angle a, centred on (x, y): each screen pixel looks up the sprite pixel it came from
  function drawRot(c, spr, x, y, a, tint, z = 1) {
    const h = spr.length, w = spr[0].length, cx = (w - 1) / 2, cy = (h - 1) / 2, R = Math.ceil(Math.hypot(w, h) / 2), co = Math.cos(a), si = Math.sin(a);
    const X = Math.round(x), Y = Math.round(y);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const sx = Math.round(co * dx + si * dy + cx), sy = Math.round(-si * dx + co * dy + cy);
      if (sy < 0 || sy >= h) continue; const ch = spr[sy][sx]; if (!ch || ch === '.') continue;
      px(c, tint && tint[ch] || ch, X + dx * z, Y + dy * z, z, z);
    }
  }

  // a fighter's sprite with the squad upgrades built into its pixels (so they line up and turn with the ship).
  // Sprites face right: column 0 is the tail, the middle row is the spine.
  const KIT = {};
  function kit(t, g) {
    if (!g) return SP[t];
    const lv = k => g[k] || 0, key = t + ':' + ['guns', 'armor', 'engines', 'spread', 'seekers'].map(lv).join('');
    if (KIT[key]) return KIT[key];
    let rows = SP[t].map(r => ('...' + r + '....').split('')); // room for a bigger engine behind and guns in front
    const h = rows.length, c = (h - 1) / 2, last = r => { for (let j = r.length - 1; j >= 0; j--) if (r[j] !== '.') return j; return -1; };
    const set = (i, j, ch, only) => { if (i < 0 || i >= h || j < 0 || j >= rows[i].length) return; if (only && rows[i][j] !== '.') return; rows[i][j] = ch; };
    // Armor Plating: steel plates down the wings
    if (lv('armor')) rows.forEach((r, i) => { const off = Math.abs(i - c); if (off !== c - 1 && !(lv('armor') >= 3 && off === c - 2 && off >= 1)) return; r.forEach((ch, j) => { if ((ch === 'G' || ch === 'g') && j % 2 === 0) r[j] = lv('armor') >= 5 ? 'W' : 'w'; }); });
    // Seeker Pods: a little missile slung under each wing (for fighters without missiles of their own)
    if (lv('seekers') && !FTM[t]) for (const i of [Math.round(c - c / 2 - 0.5), Math.round(c + c / 2 + 0.5)]) { const j0 = rows[i].findIndex(ch => ch !== '.' && ch !== 'k'); if (j0 < 0) continue; set(i, j0, 'r'); set(i, j0 + 1, 'W'); set(i, j0 + 2, 'W'); set(i, j0 + 3, 'o'); }
    // Afterburners: a bigger engine: the nozzle housing grows and glows
    if (lv('engines')) {
      const eng = rows.map((r, i) => [i, r.indexOf('y')]).filter(([, j]) => j >= 0 && j <= 4), isE = i => eng.some(e => e[0] === i), n = lv('engines') >= 3 ? 2 : 1;
      for (const [i, j] of eng) {
        rows[i][j] = 'G'; for (const d of [-1, 1]) if (!isE(i + d)) set(i + d, j, 'g');
        for (let k = 1; k <= n; k++) { set(i, j - k, 'y'); for (const d of [-1, 1]) if (!isE(i + d)) set(i + d, j - k, 'k', true); }
        set(i, j - n - 1, 'k', true);
      }
    }
    // Spread Lasers: a barrel forward off each wing, just inside the wingtip
    if (lv('spread')) for (const i of [0, h - 1]) { const j = last(rows[i]); rows[i][j] = 'g'; for (let k = 1; k <= 3; k++) { set(i, j + k, k === 3 ? 'c' : 'g'); set(i + (i < c ? 1 : -1), j + k, 'k', true); } }
    // Laser Coils: a longer cannon down the middle of the nose
    if (lv('guns')) { const j = last(rows[c]), n = lv('guns') >= 3 ? 3 : 2; rows[c][j] = 'G'; for (let k = 1; k <= n; k++) { set(c, j + k, k === n ? (lv('guns') >= 5 ? 'W' : 'c') : 'G'); set(c - 1, j + k, 'k', true); set(c + 1, j + k, 'k', true); } }
    // trim empty columns at both ends
    let a = 0, b = rows[0].length - 1; while (a < b && rows.every(r => r[a] === '.')) a++; while (b > a && rows.every(r => r[b] === '.')) b--;
    return (KIT[key] = rows.map(r => r.slice(a, b + 1).join('')));
  }
  const FTM = { wasp: 1, phantom: 1, valk: 1 }; // fighters with missiles of their own

  // ---- the fight ----
  let F = null, onEnd = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // opts: { kind, tier, raid, squad: [{id, n, t, st}], hp (station), turret, pad, cw }
  function start(opts, done) {
    onEnd = done;
    const L = -opts.pad + 4, R = W + opts.pad - 4;
    F = { ...opts, t: 0, L, R, wave: 0, waveT: 1.2, queue: [], allies: [], foes: [], shots: [], parts: [], floats: [], hpMax: opts.hp, stHp: opts.hp, tcd: 1,
      kills: {}, lost: [], total: 0, done: 0, drag: null, fx: 80, fy: ST_Y - 16 - Math.ceil((opts.squad.length - 1) / 2) * 10, end: null, endT: 0, hint: 1, shake: 0, stars: Array.from({ length: 70 }, () => [rnd(L - 4, R + 4), rnd(0, H), Math.random() < 0.3 ? 'w' : 'g', rnd(4, 14)]) };
    opts.squad.forEach((f, i) => F.allies.push({ id: f.id, t: f.t, n: f.n, ...f.st, maxHp: f.st.hp, x: 80 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13, y: ST_Y + 10, vx: 0, vy: -60, a: -Math.PI / 2, cd: rnd(0, 0.3), mcd: 1, lead: i === 0, orbit: rnd(0, 6.28) }));
    F.sz = squadPower(opts.squad.map(f => f.st));
    F.total = 0; // counted when the waves are planned (first frame), once the field's height is known
  }
  // how strong a squad is, as a number of starting Darts' worth, then eased: raids grow with it but slower,
  // so every upgrade still makes fights a bit easier
  function squadPower(list) {
    const p = st => { const dps = st.dmg * st.rate * (st.twin ? 2 : 1) * (1 + (st.spread >= 3 ? 1 : st.spread >= 2 ? 0.5 : st.spread ? 0.1 : 0)) + (st.miss ? st.miss[0] * st.miss[1] : 0); return Math.sqrt(dps * st.hp); };
    const base = p({ dmg: 1, rate: 7, hp: 4 });
    return Math.max(1, Math.pow(list.reduce((t, st) => t + p(st), 0) / base, 0.75));
  }
  // the three waves for a raid kind at a difficulty tier (1 up)
  function plan(kind, tier) {
    const sz = F ? F.sz || 1 : 1, m = n => Math.round((n * (0.6 + 0.18 * sz) + tier * 0.5) * Math.sqrt(KY)), list = (n, type, gap, size) => Array.from({ length: n }, (_, i) => ({ type, at: i * gap, size }));
    if (kind === 'pirates') return [list(m(3), 'pirate', 0.9), list(m(5), 'pirate', 0.7), [{ type: 'gunboat', at: 0 }, ...list(m(2), 'pirate', 1.4).map(e => ({ ...e, at: e.at + 1.5 }))]];
    if (kind === 'aliens') return [list(m(5), 'alien', 0.55), list(m(8), 'alien', 0.4), [{ type: 'hive', at: 0 }, ...list(m(3), 'alien', 0.8)]];
    return [list(m(4), 'rock', 1.1, 2), [...list(m(3), 'rock', 1.3, 2), ...list(2, 'rock', 2.5, 3).map(e => ({ ...e, at: e.at + 0.6 }))], [...list(2, 'rock', 4, 4), ...list(m(3), 'rock', 1.6, 2).map(e => ({ ...e, at: e.at + 1 }))]];
  }
  const foeHp = type => ({ pirate: 5, gunboat: 110, alien: 3, hive: 120, rock: 0 }[type]) * (1 + 0.25 * (F.tier - 1)) * (1 + 0.06 * ((F.sz || 1) - 1));
  const rockHp = size => [0, 2, 4, 8, 18][size] * (1 + 0.25 * (F.tier - 1));
  const rockR = size => [0, 4, 7, 11, 17][size];
  function spawn(e) {
    const x = rnd(F.L + 16, F.R - 16);
    if (e.type === 'rock') return addRock(x, -12, e.size, rnd(F.L + 20, F.R - 20));
    const side = e.type === 'pirate' && Math.random() < 0.4 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    const o = { type: e.type, x: side ? (side < 0 ? F.L - 8 : F.R + 8) : x, y: side ? rnd(20, 60) * KY : -10, vx: side * -40, vy: side ? 0 : 30, a: Math.PI / 2, hp: foeHp(e.type), cd: rnd(0.8, 2), ph: rnd(0, 6.28), r: SIZE[e.type] };
    o.maxHp = o.hp;
    if (e.type === 'gunboat' || e.type === 'hive') { o.x = 80; o.y = -14; }
    F.foes.push(o);
  }
  function addRock(x, y, size, tx) {
    const sp = rnd(16, 24) + F.tier * 1.2 - size * 2, a = Math.atan2(ST_Y - y, tx - x);
    const rh = rockHp(size) * (1 + 0.15 * ((F.sz || 1) - 1));
    F.foes.push({ type: 'rock', size, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hp: rh, maxHp: rh, r: rockR(size), spin: rnd(0, 6), seed: Math.random() * 1e4 });
  }
  function shoot(o, a, sp, side, dmg, life, col) { life *= KY; F.shots.push({ x: o.x + Math.cos(a) * 4, y: o.y + Math.sin(a) * 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, side, dmg, life, col }); }
  function boom(x, y, n, cols, sp = 40) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(5, sp); F.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.3, 0.9), c: cols[i % cols.length] }); } }
  const nearest = (o, list, max = 1e9) => { let b = null, bd = max; for (const e of list) { const d = dist(o, e); if (d < bd) { bd = d; b = e; } } return b; };
  // steer towards a point: v eases to the wanted velocity
  function steer(o, tx, ty, spd, k, dt) {
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy) || 1, s = Math.min(spd, d * 4);
    const e = Math.min(1, k * dt); o.vx += (dx / d * s - o.vx) * e; o.vy += (dy / d * s - o.vy) * e;
  }
  function turn(o, want, rate, dt) { const d = wrapA(want - o.a); o.a += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(wrapA(want - o.a)); }
  function hurtFoe(e, dmg, by) {
    e.hp -= dmg; e.hit = 0.08;
    if (e.hp > 0 || e.dead) return;
    e.dead = true; F.done++; if (by) F.kills[by] = (F.kills[by] || 0) + 1;
    const big = e.type === 'gunboat' || e.type === 'hive' || e.size >= 3;
    boom(e.x, e.y, big ? 50 : 14, e.type === 'alien' || e.type === 'hive' ? ['L', 'l', 'W', 'p'] : e.type === 'rock' ? ['n', 'N', 'o', 'G'] : ['o', 'y', 'r', 'W'], big ? 70 : 40);
    Sfx.play(big ? 'bossGone' : 'boom'); if (big) F.shake = 0.4;
    if (e.type === 'rock' && e.size > 1) for (let k = 0; k < 2; k++) { F.total++; addRock(e.x + (k ? 3 : -3), e.y, e.size - 1, e.x + (k ? 40 : -40) + rnd(-10, 10)); }
  }
  function hurtAlly(o, dmg) {
    o.hp -= dmg; o.hit = 0.1; if (o.hp > 0 || o.dead) return;
    o.dead = true; F.lost.push(o.id); boom(o.x, o.y, 24, ['c', 'W', 'G', 'o'], 50); Sfx.play('crack'); F.shake = 0.25;
    if (o.lead) { const next = F.allies.find(a => !a.dead); if (next) next.lead = true; }
  }
  function hurtStation(dmg, x) { F.stHp = Math.max(0, F.stHp - dmg); F.shake = 0.3; boom(x, ST_Y, 12, ['o', 'r', 'y', 'G'], 30); Sfx.play('thud'); }

  // the V: the lead fighter at the point, the others behind it, one each side a row
  function slots(allies) {
    const lead = allies.find(a => a.lead) || allies[0];
    return [[lead, 0, 0], ...allies.filter(a => a !== lead).map((o, k) => { const r = Math.floor(k / 2) + 1; return [o, (k % 2 ? 1 : -1) * r * 13, r * 10]; })];
  }
  // how far the V's point may go: the whole V stays on screen and above the deck
  function limits(n) { const r = Math.ceil((n - 1) / 2), sx = r * 13 + 8; return { x0: F.L + sx, x1: F.R - sx, y0: 30, y1: ST_Y - 14 - r * 10 }; }
  const clampV = () => { const m = limits(Math.max(1, F.allies.filter(a => !a.dead).length)); F.fx = Math.max(m.x0, Math.min(m.x1, F.fx)); F.fy = Math.max(m.y0, Math.min(m.y1, F.fy)); };
  function update(dt) {
    if (!F || F.end) { if (F && F.end) F.endT += dt; return; }
    F.t += dt; F.hint = Math.max(0, F.hint - (F.drag ? dt : 0));
    if (F.shake > 0) F.shake -= dt;
    // waves: each one's ships come in over a few seconds; the next starts once it is cleared
    if (!F.plan) { F.plan = plan(F.kind, F.tier); F.total += F.plan.reduce((t, w) => t + w.filter(e => e.type !== 'note').length, 0); }
    const waves = F.plan;
    if (!F.queue.length && !F.foes.length) {
      if (F.wave >= waves.length) return finish(true);
      F.waveT -= dt;
      if (F.waveT <= 0) { F.queue = waves[F.wave].map(e => ({ ...e })); F.wave++; F.qt = 0; F.banner = 1.6; }
    }
    if (F.queue.length) { F.qt += dt; while (F.queue.length && F.queue[0].at <= F.qt) spawn(F.queue.shift()); if (!F.queue.length) F.waveT = 1.6; }
    if (F.banner) F.banner = Math.max(0, F.banner - dt);
    const allies = F.allies.filter(a => !a.dead), foes = F.foes.filter(e => !e.dead);
    // your fighters: each flies to its place in the V and fires straight up on its own
    if (allies.length) clampV();
    for (const [o, dx, dy] of allies.length ? slots(allies) : []) {
      steer(o, F.fx + dx, F.fy + dy, o.spd * 2.2, 10, dt);
      o.x = Math.max(F.L, Math.min(F.R, o.x + o.vx * dt)); o.y = Math.max(20, Math.min(ST_Y + 12, o.y + o.vy * dt));
      o.a = -Math.PI / 2 + Math.max(-0.35, Math.min(0.35, o.vx * 0.005));
      o.cd -= dt; o.mcd -= dt; if (o.hit) o.hit = Math.max(0, o.hit - dt);
      if (o.cd <= 0) {
        o.cd = 1 / (o.rate * 0.6); const dmg = o.dmg / 0.6 * (o.lead ? 1 : 0.6), up = -Math.PI / 2, n0 = F.shots.length;
        if (o.twin) for (const sx of [-2, 2]) shoot({ x: o.x + sx, y: o.y }, up, 210, 0, dmg, 1.1, 'y');
        else shoot(o, up, 210, 0, dmg, 1.1, o.t === 'dart' || o.t === 'moth' ? 'c' : o.t === 'phantom' ? 'p' : 'y');
        if (o.spread && (o.lead || o.spread >= 2)) for (const sa of [-0.22, 0.22]) shoot(o, up + sa, 200, 0, dmg * (o.spread >= 3 ? 1 : 0.5), 1, 'c');
        for (let k = n0; k < F.shots.length; k++) F.shots[k].by = o.id;
        if (o.lead) Sfx.play('pew');
      }
      const ahead = o.miss && o.mcd <= 0 ? foes.filter(e => e.y < o.y - 4 && Math.abs(e.x - o.x) < (o.y - e.y) * 0.45 + 6) : [];
      if (ahead.length) { const mt = nearest(o, ahead); o.mcd = 1 / o.miss[1]; F.shots.push({ x: o.x, y: o.y - 4, vx: 0, vy: -60, side: 0, dmg: o.miss[0] * 0.8, life: 1.6, miss: mt, by: o.id, col: 'o' }); Sfx.play('missile'); }
    }
    // the station's turret, if the platform has one
    if (F.turret) { F.tcd -= dt; const tg = nearest({ x: 80, y: ST_Y - 4 }, foes, 100); if (tg && F.tcd <= 0) { F.tcd = 2.2 - 0.3 * F.turret; const a = angTo({ x: 80, y: ST_Y - 6 }, tg); shoot({ x: 80, y: ST_Y - 6 }, a, 150, 0, 0.8 + 0.5 * F.turret, 0.9, 'c'); } }
    // the raiders
    const lane = allies.length ? Math.ceil((allies.length - 1) / 2) * 13 + 10 : 0;
    const dodge = (e, x) => { if (!lane || !e.dodger) return x; const d = x - F.fx; return Math.abs(d) >= lane ? x : F.fx + (d < 0 ? -1 : 1) * lane; };
    const fm = (1 + 0.1 * (F.tier - 1)) * (1 + 0.08 * (F.sz - 1));
    for (const e of foes) {
      if (e.hit) e.hit = Math.max(0, e.hit - dt);
      e.cd -= dt;
      if (e.type === 'pirate') {
        const tg = nearest(e, allies) || { x: 80, y: ST_Y };
        if (e.dive === undefined) { e.dive = 0; e.diveAt = rnd(4, 9); e.band = rnd(26, 84) * KY; e.dodger = Math.random() < 0.85; }
        e.diveAt -= dt;
        if (!e.dive && e.diveAt <= 0 && allies.length) { e.dive = 1; e.dx = tg.x; e.dy = tg.y; Sfx.play('epew'); }
        if (e.dive) { // a dive: straight at where the squad was, then pull up and away
          steer(e, e.dx, e.dy + 30, 95 + F.tier * 4, 3, dt); turn(e, Math.atan2(e.vy, e.vx), 6, dt);
          if (e.y > e.dy + 10 || e.y > ST_Y - 30) { e.dive = 0; e.diveAt = rnd(5, 10); e.band = rnd(26, 70) * KY; }
        } else {
          const mid = (F.L + F.R) / 2, half = (F.R - F.L) * 0.42;
          steer(e, Math.max(F.L + 8, Math.min(F.R - 8, dodge(e, mid + Math.sin(F.t * (0.7 + (e.ph % 1) * 0.6) + e.ph) * half))), e.band + Math.sin(e.ph + F.t * 1.3) * 10, 60 + F.tier * 3, 2.2, dt);
          const off = turn(e, angTo(e, tg), 5, dt);
          if (off < 0.4 && e.cd <= 0 && dist(e, tg) < 170 * KY) { e.cd = rnd(1.3, 2) / (1 + 0.05 * F.tier); shoot(e, e.a, 115, 1, 1 * fm, 1.8, 'r'); Sfx.play('epew'); }
        }
      } else if (e.type === 'gunboat' || e.type === 'hive') {
        { // the big one drifts to whichever side of your firing lane is further from you: you have to go after it
          let x = 80 + Math.sin(F.t * 0.5) * (F.R - F.L) * 0.3;
          if (lane && Math.abs(x - F.fx) < lane + 34) x = F.fx + (F.fx < 80 ? 1 : -1) * (lane + 34);
          steer(e, Math.max(F.L + 16, Math.min(F.R - 16, x)), 42 * KY, 34, 1.2, dt); e.a = Math.PI / 2;
        }
        if (e.cd <= 0) {
          if (e.type === 'gunboat') { e.cd = 1.2; const tg = nearest(e, allies, 200) || { x: 80, y: ST_Y }, a = angTo(e, tg); for (const s of [-0.36, -0.18, 0, 0.18, 0.36]) shoot(e, a + s, 95, 1, 1.2 * fm, 2.4, 'r'); Sfx.play('epew'); }
          else { e.cd = Math.max(1.6, 3.2 - F.tier * 0.15); if (foes.length < 14) { F.total++; F.foes.push({ type: 'alien', x: e.x + rnd(-6, 6), y: e.y + 6, vx: 0, vy: 30, a: Math.PI / 2, hp: foeHp('alien'), maxHp: foeHp('alien'), cd: rnd(1, 2), ph: rnd(0, 6.28), r: 4 }); } }
        }
      } else if (e.type === 'alien') {
        if (e.dodger === undefined) e.dodger = Math.random() < 0.75;
        e.vy = 20 + F.tier * 1.3; e.vx = Math.cos(F.t * 2.6 + e.ph) * 58; if (e.dodger && e.y < 130 * KY && Math.abs(e.x - F.fx) < lane) e.vx += (e.x < F.fx ? -1 : 1) * 70; e.a = Math.atan2(e.vy, e.vx);
        if (e.cd <= 0) { e.cd = rnd(1.4, 2.4); const tg = nearest(e, allies, 130); if (tg) { shoot(e, angTo(e, tg), 85, 1, 0.8 * fm, 2.4, 'L'); } }
      } else if (e.type === 'rock') e.spin += dt * (3 / e.size);
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.type !== 'gunboat' && e.type !== 'hive' && e.y > ST_Y - 2 - (e.r || 3) * 0.5) { // reached the station
        e.dead = true; hurtStation(e.type === 'rock' ? e.size : 1, e.x);
      }
      if (e.x < F.L - 30 || e.x > F.R + 30) { e.x = Math.max(F.L, Math.min(F.R, e.x)); e.vx *= -1; }
      // ramming: a fighter flying into a rock or a drone hurts both
      for (const o of allies) if (!o.dead && !e.dead && dist(o, e) < (e.r || 3) + 5 && (e.type === 'rock' || e.type === 'alien' || (e.type === 'pirate' && e.dive))) { hurtAlly(o, 1.5); if (e.type === 'pirate') e.dive = 0; hurtFoe(e, 2, o.id); }
    }
    // shots
    for (const s of F.shots) {
      s.life -= dt;
      if (s.miss) { const tg = s.miss.dead ? nearest(s, foes.filter(e => !e.dead), 120) : s.miss; if (tg) { s.miss = tg; const a = Math.atan2(s.vy, s.vx), w = angTo(s, tg), d = wrapA(w - a), na = a + Math.max(-2.2 * dt, Math.min(2.2 * dt, d)), sp = Math.min(130, Math.hypot(s.vx, s.vy) + 120 * dt); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; } if (Math.random() < 0.6) F.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.25, c: Math.random() < 0.5 ? 'G' : 'o' }); }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.side === 0) { for (const e of F.foes) if (!e.dead && dist(s, e) < (e.r || 3) + 2) { hurtFoe(e, s.dmg, s.by); s.life = 0; boom(s.x, s.y, 3, ['W', 'y'], 20); break; } }
      else {
        for (const o of allies) if (!o.dead && dist(s, o) < 6) { hurtAlly(o, s.dmg); s.life = 0; boom(s.x, s.y, 3, ['W', 'r'], 20); break; }
        if (s.life > 0 && s.y > ST_Y - 1) s.life = 0; // a stray bolt splashes on the deck
      }
    }
    F.shots = F.shots.filter(s => s.life > 0 && s.y > -20 && s.y < H + 10 && s.x > F.L - 30 && s.x < F.R + 30);
    F.foes = F.foes.filter(e => !e.dead);
    for (const p of F.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 1.5; p.life -= dt; }
    F.parts = F.parts.filter(p => p.life > 0);
    if (F.stHp <= 0) return finish(false, 'The station took too many hits');
    if (!F.allies.some(a => !a.dead)) return finish(false, 'Your squad was shot down');
  }
  function finish(win, why) {
    if (F.end) return;
    F.end = { win, why: why || '', done: Math.min(F.done, F.total), total: F.total }; F.endT = 0; F.drag = null;
    Sfx.play(win ? 'fanfare' : 'no');
  }
  function retreat() { if (F && !F.end) finish(false, 'You pulled back'); }

  // ---- drawing the fight ----
  function rock(c, e) {
    const R = Math.ceil(e.r / Z), X = Math.round(e.x), Y = Math.round(e.y);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const a = Math.atan2(dy, dx), lump = R * (0.82 + 0.18 * Math.sin(a * 3 + e.seed) * Math.cos(a * 2 + e.spin * 0.3));
      const d = Math.hypot(dx, dy); if (d > lump) continue;
      const lit = (-dx - dy) / (R * 1.6) + 0.5, crater = Math.sin((dx + e.seed) * 1.3) * Math.cos((dy - e.seed) * 1.1) > 0.75;
      px(c, e.hit ? 'W' : d > lump - 1 ? 'k' : crater ? 'n' : lit > 0.65 ? 'N' : lit > 0.25 ? 'n' : 'h', X + dx * Z, Y + dy * Z, Z, Z);
    }
  }
  function draw(c, S, t, pad, cw) {
    if (!F) return;
    const now = performance.now() / 1000, dt = Math.min(0.05, F.last ? now - F.last : 0); F.last = now;
    update(dt);
    const L = -pad, sh = F.shake > 0 ? Math.round(rnd(-1.5, 1.5)) : 0;
    c.fillStyle = '#05060f'; c.fillRect(L, 0, cw, H);
    c.save(); c.translate(sh, 0);
    for (const s of F.stars) { s[1] += s[3] * dt; if (s[1] > H) { s[1] = 0; s[0] = rnd(F.L - 4, F.R + 4); } px(c, s[2], s[0], s[1]); }
    // the station deck along the bottom, with the platform's turret
    px(c, 'k', L, ST_Y - 1, cw, H - ST_Y + 1); px(c, 'g', L, ST_Y, cw, 2); px(c, 'G', L, ST_Y, cw, 1);
    for (let x = Math.floor(L / 12) * 12; x < L + cw; x += 12) { px(c, 's', x, ST_Y + 3, 10, 8); px(c, blink(t, 1, x * 0.07) ? 'y' : 'o', x + 4, ST_Y + 5, 2, 2); }
    hazard(c, L, ST_Y + 12, cw, 1);
    if (F.turret) { px(c, 'k', 76, ST_Y - 6, 9, 6); px(c, 'G', 77, ST_Y - 5, 7, 5); px(c, 'c', 79, ST_Y - 4, 3, 2); }
    // raiders, rocks, fighters, shots, sparks
    for (const e of F.foes) {
      if (e.type === 'rock') { rock(c, e); continue; }
      drawRot(c, SP[e.type], e.x, e.y, e.a, e.hit ? { k: 'W', r: 'W', R: 'W', L: 'W', l: 'W', p: 'W', P: 'W' } : null, Z);
      if (e.type === 'gunboat' || e.type === 'hive') { const w = 30; px(c, 'k', e.x - w / 2 - 1, e.y - 21, w + 2, 4); px(c, e.type === 'hive' ? 'L' : 'r', e.x - w / 2, e.y - 20, Math.max(0, Math.round(w * e.hp / e.maxHp)), 2); }
    }
    for (const o of F.allies) {
      if (o.dead) continue;
      const fl = Math.hypot(o.vx, o.vy) > 15 && blink(t, 12) ? 'o' : 'y';
      drawRot(c, kit(o.t, F.tech), o.x, o.y, o.a, o.hit ? { G: 'r', g: 'r', w: 'W' } : { y: fl }, Z);
      if (o.lead) { px(c, blink(t, 2) ? 'c' : 'b', o.x - 5, o.y + 11, 11, 1); }
      if (o.hp < o.maxHp) { px(c, 'k', o.x - 6, o.y + 13, 13, 3); px(c, o.hp / o.maxHp > 0.4 ? 'l' : 'r', o.x - 5, o.y + 14, Math.max(1, Math.round(11 * o.hp / o.maxHp)), 1); }
    }
    for (const s of F.shots) { if (s.miss) { px(c, 'W', s.x - 1, s.y - 1, 2, 2); px(c, 'o', s.x - s.vx * 0.03 - 1, s.y - s.vy * 0.03 - 1, 2, 2); } else if (s.side === 0) { px(c, 'W', s.x, s.y - 1, 1, 2); px(c, s.col, s.x - s.vx * 0.012, s.y - s.vy * 0.012, 1, 3); }
      else { px(c, 'W', s.x - 1, s.y - 1, 2, 2); px(c, s.col, s.x - s.vx * 0.015 - 1, s.y - s.vy * 0.015 - 1, 2, 2); } }
    for (const p of F.parts) px(c, p.c, p.x - 1, p.y - 1, p.life > 0.3 ? 2 : 1, p.life > 0.3 ? 2 : 1);
    c.restore();
    // the top line: back out, the wave, the station's shield
    const R = W + pad;
    px(c, 'k', L + 1, 1, 30, 11); px(c, 'r', L + 2, 2, 28, 9); drawText(c, 'LEAVE', L + 6, 4, '#ffffff', null);
    const wv = `WAVE ${Math.max(1, F.wave)}/3`; drawText(c, wv, Math.round(80 - textWidth(wv) / 2), 3, '#ffd34d');
    const bw = 40; px(c, 'k', R - bw - 3, 2, bw + 2, 7); px(c, 's', R - bw - 2, 3, bw, 5); px(c, F.stHp / F.hpMax > 0.35 ? 'c' : 'r', R - bw - 2, 3, Math.round(bw * F.stHp / F.hpMax), 5);
    drawText(c, 'SHIELD', R - bw - 3, 11, '#c9d1e0');
    if (F.banner > 0 && blink(F.banner, 4)) { const s = F.wave === 3 ? (F.kind === 'meteors' ? 'BIG ROCKS!' : 'BIG ONE!') : 'WAVE ' + F.wave; drawText(c, s, Math.round(80 - textWidth(s) / 2), 70, '#ffffff'); }
    if (F.hint > 0 && F.t < 12 && !F.end) { const s = 'HOLD AND DRAG TO MOVE'; drawText(c, s, Math.round(80 - textWidth(s) / 2), 150, blink(t, 2) ? '#ffffff' : '#4fd6e8'); }
    if (F.end) {
      const a = Math.min(1, F.endT * 2); c.globalAlpha = a * 0.7; c.fillStyle = '#05060f'; c.fillRect(L, 0, cw, H); c.globalAlpha = 1;
      const t1 = F.end.win ? 'VICTORY!' : 'FALL BACK', t2 = F.end.win ? 'THE STATION IS SAFE' : F.end.why.toUpperCase(), t3 = `${F.end.done}/${F.end.total} DOWN`;
      drawText(c, t1, Math.round(80 - textWidth(t1) / 2), 70, F.end.win ? '#ffd34d' : '#e2453c');
      drawText(c, t2, Math.round(80 - textWidth(t2) / 2), 84, '#c9d1e0'); drawText(c, t3, Math.round(80 - textWidth(t3) / 2), 94, '#c9d1e0');
      if (F.endT > 0.8 && blink(t, 1.5)) { const s = 'TAP TO GO ON'; drawText(c, s, Math.round(80 - textWidth(s) / 2), 120, '#ffffff'); }
    }
  }
  // the pointer in the fight: 'down', 'move' (only while held) or 'up'
  function point(x, y, kind, touch) {
    if (!F) return;
    if (F.end) { if (kind === 'down' && F.endT > 0.8) close(); return; }
    if (kind === 'down' && x < -F.pad + 32 && y < 13) { retreat(); return; }
    if (kind === 'up') { F.drag = null; return; }
    if (kind === 'down') { F.drag = { x0: x, y0: y, fx: F.fx, fy: F.fy }; return; }
    if (F.drag) { F.fx = F.drag.fx + (x - F.drag.x0) * 1.15; F.fy = F.drag.fy + (y - F.drag.y0) * 1.15; clampV(); const m = { fx: F.fx, fy: F.fy }; if (m.fx !== F.drag.fx + (x - F.drag.x0) * 1.15 || m.fy !== F.drag.fy + (y - F.drag.y0) * 1.15) F.drag = { x0: x, y0: y, fx: F.fx, fy: F.fy }; }
  }
  function close() {
    if (!F || !F.end) return;
    const r = { win: F.end.win, raid: F.raid, kind: F.kind, lost: F.lost.slice(), kills: { ...F.kills }, done: F.end.done, total: F.end.total };
    F = null; if (onEnd) onEnd(r);
  }

  // ---- the hangar: the inside of the defense platform ----
  const BAY = i => ({ x: 5 + (i % 3) * 51, y: 22 + Math.floor(i / 3) * 64, w: 48, h: 58 }); // up to 5 bays, one per Attack Hangar level
  // a little person, 4 wide and 8 tall, feet at y: a hat or hair, a face (or a visor), a body with a belt, two legs (step: mid-stride)
  const SKIN = '#e0a878';
  function guy(c, x, y, suit, top, face = SKIN, step = 0) {
    px(c, 'k', x - 1, y - 9, 6, 10); px(c, top, x, y - 8, 4, 1); px(c, top, x, y - 7, 1, 1); px(c, top, x + 3, y - 7, 1, 1); px(c, face, x + 1, y - 7, 2, 2); px(c, face, x, y - 6, 4, 1);
    px(c, suit, x, y - 5, 4, 3); px(c, 'k', x, y - 3, 4, 1);
    if (step) { px(c, suit, x, y - 2, 1, 2); px(c, suit, x + 2, y - 2, 1, 1); px(c, suit, x + 3, y - 1, 1, 1); } else { px(c, suit, x, y - 2, 1, 2); px(c, suit, x + 3, y - 2, 1, 2); }
  }
  // the deck crew with a clipboard in front of bay x0: a round of stops (x, seconds, what they do there), different for each bay
  const ROUNDS = [
    [[36, 3, 'write'], [22, 2, 'point'], [30, 2.5, 'crouch'], [40, 2, 'look']],
    [[24, 2.5, 'look'], [40, 3, 'write'], [32, 2, 'crouch'], [18, 2, 'point']],
    [[40, 2, 'point'], [28, 3.5, 'write'], [20, 2, 'look'], [34, 2, 'crouch']],
    [[30, 3, 'crouch'], [18, 2.5, 'write'], [38, 2, 'point'], [26, 2, 'look']],
    [[20, 2, 'write'], [36, 2, 'look'], [42, 2.5, 'crouch'], [28, 3, 'point']],
  ];
  function inspector(c, x0, y, t, i) {
    const R = ROUNDS[i % ROUNDS.length], SP = 7, legs = R.map((p, k) => Math.abs(R[(k + 1) % R.length][0] - p[0]) / SP);
    const total = R.reduce((a, p, k) => a + p[1] + legs[k], 0); let q = (t + i * 2.3) % total, x = R[0][0], pose = 'walk', face = 1;
    for (let k = 0; k < R.length; k++) {
      const [px0, hold, what] = R[k], nx = R[(k + 1) % R.length][0];
      if (q < hold) { x = px0; pose = what; face = nx >= px0 ? 1 : -1; break; } q -= hold;
      if (q < legs[k]) { x = px0 + (nx - px0) * q / legs[k]; face = nx >= px0 ? 1 : -1; break; } q -= legs[k];
    }
    const X = Math.round(x0 + x), top = i % 2 ? 'y' : 'n', cbx = face > 0 ? X + 4 : X - 3; // the clipboard on the side they are walking to
    const board = (bx, by) => { px(c, 'k', bx - 1, by - 1, 5, 6); px(c, 'n', bx, by, 3, 4); px(c, 'w', bx, by + 1, 3, 3); };
    if (pose === 'crouch') { // down on one knee, looking under the fighter
      px(c, 'k', X - 1, y - 7, 6, 8); px(c, top, X, y - 6, 4, 1); px(c, SKIN, X, y - 5, 4, 1); px(c, 'B', X, y - 4, 4, 2); px(c, 'B', X, y - 2, 2, 2); px(c, 'B', X + 2, y - 1, 2, 1);
      if (blink(t, 1.5, i * 0.2)) px(c, 'W', face > 0 ? X + 5 : X - 2, y - 4); return;
    }
    guy(c, X, y, 'B', top, SKIN, pose === 'walk' ? Math.floor(t * 7) % 2 : 0);
    if (pose === 'write') { board(cbx, y - 6); if (blink(t, 2.5, i * 0.3)) px(c, 'k', cbx + (Math.floor(t * 5) % 3), y - 4 + (Math.floor(t * 3) % 2), 1, 1); }
    else if (pose === 'point') { const ax = face > 0 ? X + 4 : X - 1; px(c, 'k', ax - 1, y - 12, 3, 6); px(c, SKIN, ax, y - 11, 1, 5); board(face > 0 ? X - 3 : X + 4, y - 4); }
    else if (pose === 'look') { board(face > 0 ? X - 3 : X + 4, y - 4); px(c, top, X, y - 7, 4, 1); } // clipboard down, head tipped back to look up
    else board(cbx, y - 4); // walking, clipboard at their side
  }
  // the stock keeper in the corner by the crates: carries crates one at a time from one stack to the other, stops to
  // count them on a clipboard, then carries them all back
  function stockKeeper(c, t) {
    const Y = 157, A = 146, B = 117, SP = 8, slots = [[0, 0], [6, 0], [3, -5]], ease = f => f * f * (3 - 2 * f);
    const segs = []; let at = B, moved = 0; // moved: crates carried so far this round (0 to 6)
    const walk = (k, to) => { if (to !== at) segs.push({ k, m: moved, s: 'walk', x0: at, x1: to, d: Math.abs(to - at) / SP }); at = to; };
    for (let k = 0; k < 6; k++) {
      const [src, dst] = k < 3 ? [A, B] : [B, A];
      walk(k, src); segs.push({ k, m: moved, s: 'lift', x0: src, x1: src, d: 0.9 });
      segs.push({ k, m: moved, s: 'carry', x0: src, x1: dst, d: Math.abs(dst - src) / SP }); at = dst;
      segs.push({ k, m: moved, s: 'drop', x0: dst, x1: dst, d: 0.9 }); moved++;
      if (k === 2 || k === 5) { const spot = dst + (k < 3 ? 8 : -9); walk(k, spot); segs.push({ k, m: moved, s: 'count', x0: spot, x1: spot, d: 3.5 }); }
    }
    moved = 0; walk(0, B); // round to the start (all 3 back on the right-hand stack)
    const total = segs.reduce((a, g) => a + g.d, 0); let q = t % total, g = segs[0];
    for (const x of segs) { if (q < x.d) { g = x; break; } q -= x.d; }
    const f = g.d ? q / g.d : 1, x = Math.round(g.x0 + (g.x1 - g.x0) * ease(f));
    // the crates on each stack: 3 in all; the one being moved leaves its stack as he lifts it and joins the other once it is set down
    const held = g.s === 'lift' || g.s === 'carry' || g.s === 'drop';
    let nB = g.m <= 3 ? g.m : 6 - g.m, nA = 3 - nB; if (held) { if (g.k < 3) nA--; else nB--; }
    const crate = (cx, cy) => { px(c, 'k', cx, cy, 7, 6); px(c, 'n', cx + 1, cy + 1, 5, 4); px(c, 'N', cx + 1, cy + 1, 5, 1); px(c, 'h', cx + 3, cy + 1, 1, 4); };
    const slotAt = (pile, i) => [(pile === A ? A - 3 : B - 6) + slots[i][0], Y - 6 + slots[i][1]];
    for (let i = 0; i < nA; i++) crate(...slotAt(A, i));
    for (let i = 0; i < nB; i++) crate(...slotAt(B, i));
    const walking = (g.s === 'walk' || g.s === 'carry') && g.x0 !== g.x1, bend = g.s === 'lift' ? 1 - Math.abs(f * 2 - 1) : g.s === 'drop' ? 1 - Math.abs(f * 2 - 1) : 0;
    guy(c, x, Y + Math.round(bend * 2), 'G', 'o', SKIN, walking ? Math.floor(t * 7) % 2 : 0); // dips a little to pick up and set down
    if (held) { // the crate rises from its stack into his arms, rides overhead, and comes down onto the other stack
      const up = [x - 1, Y - 15 + Math.round(bend * 2)];
      if (g.s === 'carry') crate(...up);
      else { const from = g.k < 3 ? A : B, to = g.k < 3 ? B : A, sp = g.s === 'lift' ? slotAt(from, from === A ? nA : nB) : slotAt(to, to === A ? nA : nB), e = ease(f);
        const [p0, p1] = g.s === 'lift' ? [sp, up] : [up, sp]; crate(Math.round(p0[0] + (p1[0] - p0[0]) * e), Math.round(p0[1] + (p1[1] - p0[1]) * e)); }
    }
    if (g.s === 'count') { // the clipboard comes up, he writes, and it goes back down
      const r = Math.min(1, f / 0.12, (1 - f) / 0.12), bx = x - 3, by = Y - 5 - Math.round(ease(Math.max(0, r)) * 2);
      px(c, 'k', bx - 1, by - 1, 5, 6); px(c, 'n', bx, by, 3, 4); px(c, 'w', bx, by + 1, 3, 3);
      if (r >= 1 && blink(t, 2.5)) px(c, 'k', bx + Math.floor(t * 4) % 3, by + 2 + Math.floor(t * 3) % 2, 1, 1);
    }
  }
  function drawHangar(c, S, t, sel, pad, cw) {
    const d = E.def(S) || {}, L = -pad, now = Date.now(), tech = d.tech || null;
    c.fillStyle = '#0c0f1c'; c.fillRect(L, 0, cw, H);
    // the ribbed back wall: tall steel panels with seams and rivets
    for (let x = Math.floor(L / 20) * 20; x < L + cw; x += 20) {
      px(c, 's', x, 22, 19, 126); px(c, 't', x, 22, 1, 126); px(c, 'm', x + 19, 22, 1, 126);
      for (let y = 34; y < 146; y += 24) { px(c, 't', x + 1, y, 18, 1); px(c, 'g', x + 3, y + 2); px(c, 'g', x + 16, y + 2); }
    }
    // the roof truss: two beams with zigzag struts, strip lamps (one flickers) and a crane trolley running along it
    px(c, 'm', L, 14, cw, 2); px(c, 'm', L, 20, cw, 2);
    for (let x = Math.floor(L / 8) * 8; x < L + cw; x += 8) for (let k = 0; k < 4; k++) { px(c, 'g', x + k, 16 + k); px(c, 'g', x + 4 + k, 19 - k); }
    for (let x = Math.floor(L / 40) * 40 + 12; x < L + cw; x += 40) { const fl = x === 52 && Math.floor(t * 9) % 13 === 0; px(c, 'k', x - 1, 21, 10, 2); px(c, fl ? 'g' : 'w', x, 21, 8, 1); }
    { const cx = Math.round(80 + Math.sin(t * 0.35) * 66); px(c, 'k', cx - 6, 14, 12, 8); px(c, 'o', cx - 5, 15, 10, 6); px(c, 'n', cx - 5, 19, 10, 2); hazard(c, cx - 5, 15, 10, 1); px(c, blink(t, 1.5) ? 'y' : 'n', cx - 1, 22, 2, 1); }
    // the deck: floor plates with seams and a dashed guide line towards the launch door
    px(c, 'k', L, 146, cw, 1); px(c, 'm', L, 147, cw, H - 147);
    for (let x = Math.floor(L / 16) * 16; x < L + cw; x += 16) px(c, 't', x, 147, 1, H - 147);
    for (let x = Math.floor(L / 6) * 6; x < L + cw; x += 6) px(c, 'n', x, 150, 3, 1);
    // the corner beside the last bays: a fuel tank with its gauge, a wall screen and a stack of crates
    if (d.on) {
      px(c, 'k', 111, 90, 18, 54); px(c, 'B', 112, 92, 16, 51); px(c, 'b', 113, 92, 4, 51); px(c, 'c', 114, 93, 1, 48); px(c, 'k', 111, 104, 18, 1); px(c, 'k', 111, 128, 18, 1);
      const lvl = 6 + Math.round((Math.sin(t * 0.2) + 1) * 4); px(c, 'k', 121, 108, 4, 18); px(c, 'l', 122, 125 - lvl, 2, lvl);
      px(c, 'g', 128, 138, 6, 2); px(c, 'g', 133, 132, 2, 8);
      px(c, 'k', 134, 90, 22, 18); px(c, '#06281f', 135, 91, 20, 16);
      for (let k = 0; k < 4; k++) { const w = 4 + ((Math.floor(t * 3) + k * 5) % 12); px(c, 'l', 137, 93 + k * 3, w, 1); }
      px(c, blink(t, 2) ? 'r' : 'R', 153, 92, 1, 1);
      for (const [x, y, w, h] of [[136, 128, 20, 16], [139, 115, 14, 13]]) { px(c, 'k', x, y, w, h); px(c, 'n', x + 1, y + 1, w - 2, h - 2); px(c, 'N', x + 1, y + 1, w - 2, 1); px(c, 'h', x + 1, y + Math.floor(h / 2), w - 2, 1); px(c, 'h', x + Math.floor(w / 2), y + 1, 1, h - 2); }
    }
    if (!d.on) {
      const s = 'NO HANGAR YET', s2 = 'BUILD IT: STATION, OUTSIDE';
      drawText(c, s, Math.round(80 - textWidth(s) / 2), 80, '#ffd34d'); drawText(c, s2, Math.round(80 - textWidth(s2) / 2), 92, '#c9d1e0');
    } else for (let i = 0; i < E.D.defense.hangar.max; i++) {
      const b = BAY(i), f = d.fighters[i], open = i < d.bays;
      px(c, 'k', b.x, b.y, b.w, b.h); px(c, open ? 't' : '#0a0c16', b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      if (!open) { // a closed shutter
        for (let y = b.y + 2; y < b.y + b.h - 2; y += 4) { px(c, 's', b.x + 2, y, b.w - 4, 3); px(c, 'k', b.x + 2, y + 3, b.w - 4, 1); }
        const s = 'LOCKED'; px(c, 'k', b.x + Math.round((b.w - textWidth(s)) / 2) - 2, b.y + 23, textWidth(s) + 3, 9); drawText(c, s, b.x + Math.round((b.w - textWidth(s)) / 2), b.y + 25, '#3b4252'); continue;
      }
      // a berth: gantry pillars down both sides, a beam with its lights across the top, hazard paint at the foot
      px(c, 'g', b.x + 1, b.y + 1, 3, b.h - 2); px(c, 'G', b.x + 1, b.y + 1, 1, b.h - 2); px(c, 'g', b.x + b.w - 4, b.y + 1, 3, b.h - 2); px(c, 'G', b.x + b.w - 4, b.y + 1, 1, b.h - 2);
      px(c, 'm', b.x + 1, b.y + 1, b.w - 2, 5); px(c, 'g', b.x + 1, b.y + 6, b.w - 2, 1);
      for (let k = 0; k < 3; k++) { px(c, 'k', b.x + 9 + k * 13, b.y + 7, 4, 2); px(c, 'k', b.x + 10 + k * 13, b.y + 9, 2, 1); }
      hazard(c, b.x + 1, b.y + b.h - 4, b.w - 2, 2);
      for (let k = 0; k < 4; k++) px(c, blink(t, 2, k * 0.25 + i * 0.1) ? 'y' : 'n', b.x + 7 + k * 10, b.y + 3, 3, 1);
      if (!f) { // an empty landing pad: a ring with lights running round it, guide lights down both sides and its number
        const m = b.x + b.w / 2, cy = b.y + 27, R = 12, on = Math.floor(t * 8 + i * 3) % 16;
        px(c, 's', b.x + 6, b.y + 11, b.w - 12, b.h - 18);
        for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = Math.round(m + Math.cos(a) * R), y = Math.round(cy + Math.sin(a) * R); px(c, k === on || k === (on + 8) % 16 ? 'y' : k % 2 ? 'G' : 'g', x, y); }
        px(c, 'g', m - 4, cy, 9, 1); px(c, 'g', m, cy - 4, 1, 9); px(c, blink(t, 1.2, i * 0.3) ? 'c' : 'b', m - 1, cy - 1, 3, 3);
        for (let k = 0; k < 6; k++) { const lit = (Math.floor(t * 6) + i) % 6 === k; px(c, lit ? 'l' : 'k', b.x + 2, b.y + 11 + k * 6, 1, 2); px(c, lit ? 'l' : 'k', b.x + b.w - 3, b.y + 11 + k * 6, 1, 2); }
        const s = 'BAY ' + (i + 1); drawText(c, s, Math.round(m - textWidth(s) / 2), b.y + 43, '#6b7387');
      }
      else {
        const down = !E.fighterReady(f, now), spr = kit(f.t, tech);
        // the fighter, twice the size, nose up
        const h = spr.length, w = spr[0].length, q = w * 3 <= 36 && h * 3 <= 40 ? 3 : 2, X0 = b.x + Math.round(b.w / 2) - Math.round(h * q / 2), Y0 = b.y + 25 - Math.round(w * q / 2);
        for (let sy = 0; sy < h; sy++) for (let sx = 0; sx < w; sx++) { const ch = spr[sy][sx]; if (ch === '.') continue; px(c, down ? (ch === 'k' ? 'k' : 'g') : ch === 'y' ? (blink(t, 6) ? 'o' : 'y') : ch, X0 + sy * q, Y0 + (w - 1 - sx) * q, q, q); }
        const XR = X0 + h * q, YB = Y0 + w * q, gx0 = XR + 1, gx1 = b.x + b.w - 5, py = Y0 + Math.round((YB - Y0) * 0.3) + 6;
        if (gx1 - gx0 >= 4) {
          px(c, 'k', gx1 - 3, py, 4, b.y + b.h - 4 - py); px(c, 'G', gx1 - 3, py, 1, b.y + b.h - 4 - py); px(c, 'G', gx1, py, 1, b.y + b.h - 4 - py);
          for (let y = py + 3; y < b.y + b.h - 4; y += 3) px(c, 'g', gx1 - 2, y, 2, 1); // the ladder
          px(c, 'k', gx0, py, gx1 - gx0 + 1, 2); px(c, 'y', gx0, py, gx1 - gx0 + 1, 1); // the platform up to the cockpit
          if (!down && gx1 - gx0 >= 5) { const tx = gx1 - 4; guy(c, tx, py - 1, 'b', 'y'); if (blink(t, 1.6, i * 0.4)) { px(c, 'W', tx - 1, py - 6); px(c, 'y', tx - 2, py - 6); } } // checking it over with a torch
        }
        drawText(c, f.n.toUpperCase(), b.x + 3, b.y + 44, d.lead === f.id ? '#ffd34d' : '#c9d1e0');
        for (let k = 0; k < f.lv; k++) px(c, 'y', b.x + 3 + k * 3, b.y + 51, 2, 1);
        if (f.home) drawText(c, 'HOME', b.x + b.w - 3 - textWidth('HOME'), b.y + 4, '#6b7387');
        if (down) { const s = Math.ceil((f.down - now) / 1000), m = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; drawText(c, m, b.x + 4, b.y + 6, '#e2453c'); if (blink(t + i, 5)) px(c, 'y', b.x + 30 + (Math.floor(t * 7) % 12), b.y + 14 + (Math.floor(t * 5) % 9)); }
      }
      if (sel && sel.bay === i && blink(t, 3)) { for (let a = 0; a < b.w; a++) { px(c, 'y', b.x + a, b.y); px(c, 'y', b.x + a, b.y + b.h - 1); } for (let a = 0; a < b.h; a++) { px(c, 'y', b.x, b.y + a); px(c, 'y', b.x + b.w - 1, b.y + a); } }
    }
    // the flight line: a catwalk between the two rows of bays with a ladder down to the deck, and the crews at work in
    // front of each fighter (pilots putting their helmets on, deck crew with clipboards, mechanics on the ones being fixed)
    if (d.on) {
      px(c, 'k', L, 83, cw, 3); px(c, 'g', L, 84, cw, 1); px(c, 'G', L, 83, cw, 1); // the catwalk floor
      px(c, 'g', L, 78, cw, 1); for (let x = Math.floor(L / 6) * 6; x < L + cw; x += 6) px(c, 'g', x, 78, 1, 5); // its rail
      px(c, 'G', 106, 84, 1, 62); px(c, 'G', 109, 84, 1, 62); for (let y = 87; y < 146; y += 3) px(c, 'g', 107, y, 2, 1); // the ladder down
      for (let i = 0; i < d.bays; i++) {
        const f = d.fighters[i]; if (!f) continue;
        const b = BAY(i), fy = i < 3 ? 83 : 154, down = !E.fighterReady(f, now), ph = (t * (0.06 + (i % 3) * 0.025) + i * 0.37) % 1;
        if (down) { // a mechanic with a hard hat, sparks off the welder
          guy(c, b.x + 8, fy, 'o', 'y'); px(c, 'G', b.x + 12, fy - 5, 3, 1);
          if (blink(t + i, 7)) { px(c, 'W', b.x + 15, fy - 6); px(c, 'y', b.x + 16, fy - 7); px(c, 'o', b.x + 16, fy - 5); }
        } else if (ph < 0.2 && i % 2) { // pacing about while they wait
          const q = ph / 0.2, dx = Math.round(Math.abs(Math.sin(q * Math.PI * 2)) * 5); guy(c, b.x + 8 - dx, fy, 'r', 'n', SKIN, dx > 0 && dx < 5 ? Math.floor(t * 6) % 2 : 0);
        } else if (ph < 0.2) { // a stretch, arms up
          guy(c, b.x + 8, fy, 'r', 'n'); if (Math.floor(t * 1.5 + i) % 2) { px(c, 'k', b.x + 6, fy - 12, 8, 4); px(c, 'r', b.x + 7, fy - 11, 1, 3); px(c, 'r', b.x + 12, fy - 11, 1, 3); }
        } else if (ph < 0.35) { // the pilot, helmet under one arm
          guy(c, b.x + 8, fy, 'r', 'n'); px(c, 'k', b.x + 12, fy - 6, 4, 4); px(c, 'w', b.x + 12, fy - 5, 3, 3); px(c, 'c', b.x + 13, fy - 4, 2, 1);
        } else if (ph < 0.45) { // lifting it on
          guy(c, b.x + 8, fy, 'r', 'n'); const hy = fy - 12 + Math.round((ph - 0.35) * 30); px(c, 'k', b.x + 7, hy - 1, 6, 4); px(c, 'w', b.x + 8, hy, 4, 2); px(c, 'c', b.x + 9, hy + 1, 2, 1);
        } else { // helmet on, then a thumbs up now and then
          guy(c, b.x + 8, fy, 'r', 'w', 'c'); px(c, 'w', b.x + 8, fy - 7, 4, 1); px(c, 'c', b.x + 8, fy - 6, 4, 1);
          if (ph > 0.7 && blink(t, 1.2, i * 0.2)) { px(c, 'k', b.x + 12, fy - 9, 3, 4); px(c, SKIN, b.x + 12, fy - 8, 2, 3); } // thumbs up
        }
        // the deck crew with a clipboard: each walks their own round in front of the fighter, stopping to write, to point up
        // at it, to crouch and look underneath, or to look it over with the clipboard down
        inspector(c, b.x, fy, t, i);
      }
      if (d.fighters.some(Boolean)) stockKeeper(c, t); // only once there is a fighter to work on
    }
    // the launch door along the floor: guide lights run towards it, red and flashing when a raid waits
    if (d.on) {
      const raid = d.raid, y = 156, hot = raid && blink(t, 2);
            px(c, 'k', 24, y + 6, 112, 30); px(c, raid && hot ? 'R' : 's', 25, y + 7, 110, 28);
      for (let k = 0; k < 6; k++) px(c, 'g', 26 + k * 18, y + 9, 16, 24);
      px(c, 'k', 79, y + 7, 2, 28); hazard(c, 25, y + 3, 110, 2); hazard(c, 25, y + 37, 110, 2);
      const lab = raid ? 'RAID!' : 'LAUNCH'; drawText(c, lab, Math.round(80 - textWidth(lab) / 2), y + 18, raid ? '#ffd34d' : '#c9d1e0', null);
      const run = Math.floor(t * 8) % 8;
      for (let k = 0; k < 8; k++) { const col = raid ? (k === run || hot ? 'r' : 'R') : k === run ? 'c' : 'b'; px(c, col, 2 + k * 2.5, y + 20, 2, 2); px(c, col, 156 - k * 2.5, y + 20, 2, 2); }
    }
    // the header, like the other inside views
    px(c, 'k', L, 0, cw, 14);
    const nm = 'ATTACK HANGAR'; drawText(c, nm, Math.round(80 - textWidth(nm) / 2), 4, '#ffd34d');
  }
  // a tap in the hangar: { bay } or null
  function hitHangar(S, x, y) {
    const d = E.def(S); if (!d || !d.on) return null;
    for (let i = 0; i < d.bays; i++) { const b = BAY(i); if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return { bay: i }; }
    return null;
  }

  // ---- the platform in the outside picture (or its empty mooring), drawn about its centre ----
  function platform(c, S, t, x, y) {
    const d = E.def(S);
    if (!d || !d.on) { // a dashed mooring ring with a blinking +
      for (let a = 0; a < 6.28; a += 0.35) if (blink(t + a, 1)) px(c, 'G', x + Math.cos(a) * 9, y + Math.sin(a) * 5);
      const bl = blink(t, 1.2); px(c, bl ? 'w' : 'G', x - 1, y - 3, 2, 6); px(c, bl ? 'w' : 'G', x - 3, y - 1, 6, 2);
      return;
    }
    // a flat hexagonal deck, a hangar mouth, a turret, the tether back to the station
    px(c, 'k', x - 14, y - 3, 29, 8); px(c, 'k', x - 11, y - 5, 23, 12);
    px(c, 'G', x - 13, y - 2, 27, 6); px(c, 'G', x - 10, y - 4, 21, 10); px(c, 'w', x - 10, y - 4, 21, 1); px(c, 'g', x - 13, y + 3, 27, 1); px(c, 'g', x - 10, y + 5, 21, 1);
    px(c, 'k', x - 5, y, 11, 4); px(c, d.raid ? (blink(t, 3) ? 'r' : 'R') : 't', x - 4, y + 1, 9, 2);
    for (let k = 0; k < Math.min(d.bays, 4); k++) px(c, blink(t, 1.5, k * 0.25) ? 'y' : 'o', x - 9 + k * 6, y - 3, 1, 1);
    if (d.turret) { px(c, 'k', x + 6, y - 9, 6, 5); px(c, 'G', x + 7, y - 8, 4, 3); px(c, 'k', x + 10, y - 11, 1, 3); px(c, 'k', x + 11, y - 12, 1, 1); }
    if (d.shield) { const k = 0.5 + 0.5 * Math.sin(t * 2); for (let a = 3.3; a < 6.1; a += 0.18) if (blink(t * 2 + a * 3, 1) && k > 0.3) px(c, 'c', x + Math.cos(a) * 17, y + 2 + Math.sin(a) * 11); }
    if (d.raid && blink(t, 2)) { px(c, 'r', x - 14, y - 4, 1, 1); px(c, 'r', x + 14, y - 4, 1, 1); drawText(c, '!', x - 1, y - 14, '#e2453c'); }
  }

  return { setHeight, start, draw, point, retreat, peek: () => F, active: () => !!F, fighting: () => !!(F && !F.end), drawHangar, hitHangar, platform, SP, drawRot };
})();
