// Scrapyard Orbit - game maths. Pure functions over the state, shared by the game and tools/sim.js.
// State: global wallet (credits, alloy, rare parts) + one station per planet (its own kept scrap, drones, modules, rooms, ship).
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const H = Object.fromEntries(D.helpers.map(h => [h.id, h]));
  const M = Object.fromEntries(D.modules.map(m => [m.id, m]));
  const U = Object.fromEntries(D.upgrades.map(u => [u.id, u]));
  const R = Object.fromEntries(D.research.map(r => [r.id, r]));
  const RM = Object.fromEntries(D.rooms.map(r => [r.id, r]));
  const RC = Object.fromEntries(D.recipes.map(r => [r.id, r]));
  const RL = Object.fromEntries(D.relics.map(r => [r.id, r]));
  const GROW = 1.15, LAST = D.planets.length - 1, SLOTS = D.interior.decks * D.interior.perDeck;

  function newPlanet(s) {
    return { scrap: 0, scrapAll: 0, own: {}, mods: s && s.perks && s.perks.wings ? { solar: 1 } : {}, sellShare: D.start.sellShare, ship: null, held: null, ships: 0, seed: 1,
      rooms: new Array(SLOTS).fill(null), decks: s && s.perks && s.perks.decks ? 2 : 1 };
  }
  function fresh() {
    const s = {
      v: 6, credits: 0, alloy: 0, parts: 0, credAll: 0, scrapEver: 0, galaxyScrap: 0,
      tapsEver: 0, ups: {}, research: {}, deep: 0, perks: {}, ach: {}, classDone: {},
      charts: 0, chartsEver: 0, galaxy: 0, warps: 0, at: 0, reached: 1, planets: [],
      codex: {}, shipsEver: 0, sectionsEver: 0, partsEver: 0, pods: 0, buffs: [], last: Date.now(), created: Date.now(), seen: {},
      feat: {}, cnt: {}, relics: {}, relicBits: {}, crew: [], crewId: 1, recruits: [], recruitAt: 0, shuttle: null, gear: [], gearId: 1, crafting: [],
      exps: [], contracts: [], contractAt: 0, eventAt: 0, hazAt: 0, style: { paint: 'steel', own: { steel: 1 }, decor: {} }, daily: { day: '', goals: [], streak: 0, lastFull: '' }, bossAt: 0,
    };
    s.planets.push(newPlanet(s));
    perStationUps(s);
    ['recruits', 'recruitAt', 'shuttle'].forEach(k => stationKey(s, k));
    return s;
  }
  // the recruit shuttle (s.shuttle), who is on board (s.recruits) and when it can go again (s.recruitAt) belong to each
  // station, saved with it. An old save's values (set while it loads, after its stations are in) go to the station you were at.
  const KEY_BLANK = { recruits: () => [], recruitAt: () => 0, shuttle: () => null };
  function stationKey(s, key) {
    delete s[key];
    Object.defineProperty(s, key, {
      enumerable: false, configurable: true,
      get() { const pl = this.planets && this.planets[this.at]; if (!pl) return KEY_BLANK[key](); if (!(key in pl)) pl[key] = KEY_BLANK[key](); return pl[key]; },
      set(v) { const pl = this.planets && this.planets[this.at]; if (pl) pl[key] = v; },
    });
  }
  // The Yard upgrades (drone, tap and sell upgrades) belong to each station: s.ups is the station you are at's own list
  // (planet.ups), so it is saved with that station. An old save's one shared list goes to every station it had.
  function perStationUps(s) {
    delete s.ups;
    Object.defineProperty(s, 'ups', {
      enumerable: false, configurable: true,
      get() {
        const old = this._oldUps; if (old) { delete this._oldUps; (this.planets || []).forEach(pl => { if (!pl.ups) pl.ups = { ...old }; }); }
        const pl = this.planets && this.planets[this.at]; if (!pl) return {};
        return pl.ups || (pl.ups = {});
      },
      set(v) { if (v && Object.keys(v).length) Object.defineProperty(this, '_oldUps', { value: v, enumerable: false, configurable: true, writable: true }); },
    });
  }
  const upsOf = (s, p = s.at) => { const cur = s.ups, pl = s.planets[p]; return p === s.at ? cur : (pl && pl.ups) || {}; };

  const P = (s, p = s.at) => s.planets[p];
  const own = (s, id, p = s.at) => P(s, p).own[id] || 0;
  const ownMax = (s, id) => Math.max(...s.planets.map(pl => pl.own[id] || 0));
  const lv = (s, id, p = s.at) => P(s, p).mods[id] || 0;
  const rl = (s, id) => +s.research[id] || 0; // research level
  const rs = (s, id) => rl(s, id) > 0;
  const pb = (p, key) => D.planets[p].bonus[key] || 1; // planet bonus
  const buff = (s, key) => s.buffs.reduce((m, b) => (b[key] ? m * b[key] : m), 1);
  // pCost: how much dearer drones are at planet p. With D.costSteps, each planet has its own step up from the one before
  // (so the later planets, where one-off boosts have run out, can be eased on their own); else the old knee rule.
  // has this part of the game opened by ships scrapped (or by the game's age, with fewer ships)? See D.unlocks
  const shipsOpen = (s, k) => { const u = D.unlocks[k], days = (Date.now() - (s.created || Date.now())) / 864e5; return (s.shipsEver || 0) >= u.ships || (days >= u.days && (s.shipsEver || 0) >= u.min); };
  const pRate = p => D.planetRate ** p, pCost = p => D.costSteps ? D.costSteps.slice(1, p + 1).reduce((a, b) => a * b, 1) : D.planetCost ** Math.min(p, D.costKnee) * D.costLate ** Math.max(0, p - D.costKnee);
  const count = (s, key, n = 1) => { s.cnt[key] = (s.cnt[key] || 0) + n; };

  // ---- rooms inside a station ----
  const deckOf = i => Math.floor(i / D.interior.perDeck), colOf = i => i % D.interior.perDeck;
  // power is one shared pool per station: every Reactor Room level adds D.interior.perReactor power. Every other room
  // needs 1 power to run at full strength, and a 2nd power boosts it +50%. Power goes out deck by deck from the top:
  // first 1 to every room, then the spare as boosts. So one maxed reactor runs a full station, two boost it all.
  // lv[i]: 0 = no power (half strength), 1 = powered, 2 = boosted
  function power(pl) {
    const rooms = (pl && pl.rooms) || [];
    let have = 0; const lv = [], users = [];
    rooms.forEach((r, i) => { if (r && r.t === 'reactor') have += r.l * D.interior.perReactor; else if (r) users.push(i); });
    let left = have;
    for (const i of users) { lv[i] = left > 0 ? 1 : 0; if (left > 0) left--; }
    for (const i of users) if (left > 0 && lv[i] === 1) { lv[i] = 2; left--; }
    return { have, need: users.length, full: users.length * 2, used: have - left, lv };
  }
  const powered = (pl, i) => power(pl).lv[i] || 0;
  // a room type's strength at one station: levels added up; no power x0.5, boosted x1.5
  function roomLv(s, id, p = s.at) {
    const pl = P(s, p); if (!pl || !pl.rooms) return 0;
    const pw = power(pl).lv, k = [D.interior.dark, 1, D.interior.power]; let t = 0; pl.rooms.forEach((r, i) => { if (r && r.t === id) t += r.l * (id === 'reactor' ? 1 : k[pw[i] || 0]); });
    return t;
  }
  const roomAll = (s, id) => s.planets.reduce((t, _, p) => t + roomLv(s, id, p), 0);
  // rooms that help everywhere (hangar, science, gallery, trade, storage, workbay): about one well-built station's worth
  // (15 levels) counts in full, past that each extra level counts less, so ten stations full of hangars are not ten times better
  const ROOM_SOFT = 15;
  const roomFx = (s, id) => { const x = roomAll(s, id); return x <= ROOM_SOFT ? x : ROOM_SOFT + Math.sqrt(x - ROOM_SOFT); };
  const roomCount = (s, id) => s.planets.reduce((t, pl) => t + (pl.rooms || []).filter(r => r && r.t === id).length, 0);
  const roomsHere = (s, p = s.at) => P(s, p).rooms.filter(Boolean).length;
  // building a new room costs more the more rooms the station has; levels cost 6x each
  function roomCost(s, id, level, p = s.at) {
    const I = D.interior, k = pRate(p) * I.roomGrow ** roomsHere(s, p) * I.levelGrow ** level, out = {};
    for (const r in I.roomCost) out[r] = I.roomCost[r] * k;
    return out;
  }
  function deckCost(s, p = s.at) {
    const I = D.interior, k = pRate(p) * I.deckGrow ** (P(s, p).decks - 1), out = {};
    for (const r in I.deckCost) out[r] = I.deckCost[r] * k;
    return out;
  }

  // ---- crew ----
  const crewMult = s => (1 + 0.1 * rl(s, 'r3')) * (rs(s, 'r6') ? 1.5 : 1);
  const crewMax = s => (D.crewCfg.maxLevel + 5 * rl(s, 'r4'));
  // every station keeps its own crew: beds come from that station's Crew Bunks and Hab Ring
  const crewHere = (s, p = s.at) => s.crew.filter(c => c.at === p);
  const beds = (s, p = s.at) => Math.min(D.crewCfg.maxBeds, D.crewCfg.baseBeds + Math.floor(roomLv(s, 'bunk', p)) + lv(s, 'hab', p)) + rl(s, 'r1') + (rs(s, 'r6') ? 2 : 0);
  const xpNeed = L => D.crewCfg.xpBase * L ** D.crewCfg.xpPow;
  const ROLE = Object.fromEntries(D.roles.map(r => [r.id, r]));
  const ROLE_KEY = { cutter: 'tap', pilot: 'exp', trader: 'credits', scientist: 'parts', scav: 'relic' };
  const crewBonus = c => ROLE[c.role].per * c.lvl * (c.trait ? D.storyCfg.traitMult : 1); // a title from a crew story: x1.25
  const engineers = (s, p) => s.crew.reduce((t, c) => t + (c.role === 'engineer' && c.at === p ? crewBonus(c) : 0), 0) * crewMult(s);

  // ---- relics ----
  function relicBonus(s) {
    const out = {}, gal = 1 + 0.05 * roomFx(s, 'gallery');
    for (const set of D.relicSets) {
      let t = 0, full = true;
      set.items.forEach((_, i) => { const l = s.relics[set.id + i] || 0; if (!l) full = false; t += l * set.per; });
      if (full) t *= 1 + D.relicCfg.setBonus;
      out[set.key] = (out[set.key] || 0) + t * gal;
    }
    return out;
  }
  // every global bonus in one place: crew, equipped gear, relics, daily streak. Each is "+x" (0.5 = +50%).
  function bonuses(s) {
    const b = { drones: 0, tap: 0, credits: 0, parts: 0, alloy: 0, relic: 0, exp: 0, section: 0, pods: 0 };
    const cm = crewMult(s);
    crewHere(s).forEach(c => { const k = ROLE_KEY[c.role]; if (k) b[k] += crewBonus(c) * cm; }); // only the crew of the station you are at
    s.gear.forEach(g => { if (g.eq) b[RC[g.r].key] += g.v; });
    const rb = relicBonus(s); for (const k in rb) b[k] += rb[k];
    CODEX_SETS.forEach(c => { if (setDone(s, c)) b[c.key] += c.v; });
    if (E.factionBonus) { const fb = E.factionBonus(s); for (const k in fb) b[k] = (b[k] || 0) + fb[k]; } // faction ranks
    if (E.colonyBonus) { const cb = E.colonyBonus(s); for (const k in cb) b[k] = (b[k] || 0) + cb[k]; } // towns on the planets
    b.drones += D.dailyCfg.streakBonus * Math.min(D.dailyCfg.streakMax, s.daily.streak || 0);
    return b;
  }
  // asked for many times a frame: cached until something calls touch(s) or a moment passes
  let bCache = null, bState = null, bTime = 0;
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function bonus(s, key) {
    const now = clock();
    if (bState !== s || !bCache || now - bTime > 500 || s._dirty) { bCache = bonuses(s); bState = s; bTime = now; s._dirty = false; }
    return bCache[key] || 0;
  }
  const touch = s => { s._dirty = true; };

  // ---- drones ----
  // each warp's step up in prices (D.galaxySteps, the last one repeats): big while each galaxy still opens new research and
  // Warp upgrades, smaller once those run out, so later galaxies are paced by the star charts alone
  const galCost = s => { const g = s.galaxy || 0, st = D.galaxySteps; if (!st) return D.galaxyCost ** g; let c = 1; for (let i = 0; i < g; i++) c *= st[Math.min(i, st.length - 1)]; return c; };
  const costMult = (s, p) => pCost(p) * galCost(s) * (P(s, p).grant || 1) * 0.9 ** rl(s, 'd2') * 0.85 ** rl(s, 'd6') * 0.9 ** rl(s, 'g3') * (p >= LAST - 3 ? 0.75 ** rl(s, 'x2') : 1);
  function helperCost(s, id, owned, n = 1, p = s.at) {
    const c = H[id].cost * costMult(s, p) * GROW ** owned;
    return c * (GROW ** n - 1) / (GROW - 1);
  }
  function maxBuy(s, id, owned, credits, p = s.at) {
    const c = H[id].cost * costMult(s, p) * GROW ** owned;
    return Math.max(0, Math.floor(Math.log(credits * (GROW - 1) / c + 1) / Math.log(GROW)));
  }
  const helperMult = (s, id, p = s.at) => { const u_ = upsOf(s, p); return 2 ** D.upgrades.filter(u => u.kind === 'helper' && u.target === id && u_[u.id]).length; };
  const chartBonus = s => (s.perks.charts ? D.jump.chartBonusPerk : D.jump.chartBonus);
  // every star chart ever earned multiplies the drones again (they compound), spent or not
  const chartMult = s => (1 + chartBonus(s)) ** (s.chartsEver || 0);
  function prodMult(s, p = s.at) {
    return pRate(p) * pb(p, 'drones') * (1 + 0.25 * lv(s, 'solar', p)) * (1 + 0.1 * lv(s, 'scanner', p)) * 1.5 ** lv(s, 'beacon', p) * (1 + 0.1 * lv(s, 'drive', p))
      * chartMult(s) * (1 + 0.01 * Object.keys(s.ach).length) * buff(s, 'mult')
      * (1 + 0.25 * rl(s, 'd1')) * 1.25 ** rl(s, 'd3') * 1.3 ** rl(s, 'd4') * 1.5 ** rl(s, 'd5') * (1 + rl(s, 'f4') * Math.min(1, 0.01 * s.shipsEver))
      * 1.12 ** s.deep * 1.5 ** rl(s, 'g2') * 2 ** rl(s, 'g5') * 1.5 ** rl(s, 'g6') * 2 ** (rl(s, 'x4') + rl(s, 'x6')) * odMult(s) * (1 + 0.15 * roomLv(s, 'reactor', p)) * (1 + engineers(s, p)) * (1 + bonus(s, 'drones'));
  }
  const helperRate = (s, id, p = s.at) => H[id].rate * helperMult(s, id, p) * prodMult(s, p);
  const scrapPerSec = (s, p = s.at) => { const m = prodMult(s, p); return D.helpers.reduce((t, h) => t + own(s, h.id, p) * H[h.id].rate * helperMult(s, h.id, p) * m, 0); };
  const totalPerSec = s => s.planets.reduce((t, _, p) => t + scrapPerSec(s, p), 0);
  const creditsPerScrap = (s, p = s.at) => D.start.creditsPerScrap * 1.5 ** D.upgrades.filter(u => u.kind === 'sell' && upsOf(s, p)[u.id]).length
    * (1 + 0.3 * lv(s, 'fab', p)) * (1 + 0.25 * rl(s, 't1')) * 1.3 ** rl(s, 't4') * 1.5 ** rl(s, 't6') * pb(p, 'credits') * (1 + bonus(s, 'credits'));
  const foundryShare = (s, p = s.at) => Math.min(0.5, 0.04 * lv(s, 'foundry', p));
  const alloyMult = (s, p = s.at) => D.start.alloyPerScrap * pb(p, 'alloy') * 1.5 ** rl(s, 't2') * (1 + 0.3 * roomLv(s, 'refinery', p)) * (1 + bonus(s, 'alloy'));

  function tapPower(s) {
    let flat = D.start.tap, pct = 0.02 * lv(s, 'hab');
    let x = 1.5 ** (rl(s, 'g1') + rl(s, 'g6')) * 2 ** rl(s, 'x6');
    D.upgrades.forEach(u => { if (u.kind === 'tap' && s.ups[u.id]) { flat += u.flat; pct += u.pct; } if (u.kind === 'tapx' && s.ups[u.id]) x *= 1.5; });
    // the hand tools scale with the galaxy too, so a fresh galaxy can still afford its first drones
    return (flat * pRate(s.at) ** 0.5 * galCost(s) + pct * scrapPerSec(s)) * x * buff(s, 'tap') * (1 + bonus(s, 'tap'));
  }

  // Every scrap gained is split: a share is sold for credits, the rest is kept by that planet's station (some melted to alloy).
  function gain(s, amount, p = s.at) {
    const pl = P(s, p), sold = amount * pl.sellShare, kept = amount - sold, melt = kept * foundryShare(s, p);
    const cr = sold * creditsPerScrap(s, p);
    s.credits += cr; s.credAll += cr;
    s.alloy += melt * alloyMult(s, p);
    pl.scrap += kept - melt; pl.scrapAll += amount;
    s.scrapEver += amount; s.galaxyScrap += amount;
  }
  function flows(s, p = s.at) {
    const pl = P(s, p), sps = scrapPerSec(s, p), sold = sps * pl.sellShare, kept = sps - sold, melt = kept * foundryShare(s, p);
    return { sps, credits: sold * creditsPerScrap(s, p), kept: kept - melt, alloy: melt * alloyMult(s, p) };
  }
  // income across every station, used to size rewards and prices. Credits are counted as if half were sold,
  // so moving the sell slider does not change what contracts and expeditions pay.
  function incomes(s) {
    const o = { credits: 0, alloy: 0, sps: 0 };
    s.planets.forEach((_, p) => { const sps = scrapPerSec(s, p); o.sps += sps; o.credits += sps * 0.5 * creditsPerScrap(s, p); o.alloy += sps * 0.5 * Math.max(0.04, foundryShare(s, p)) * alloyMult(s, p); });
    return o;
  }
  // ---- Overdrive: when production stops climbing (a wall), the drones push harder and harder until it climbs again ----
  // s.od = { peak: best production without Overdrive, t: seconds played since it last rose by D.overdrive.step }
  const odSec = s => (s.galaxy ? Math.max(0, ((s.od && s.od.t) || 0) - D.overdrive.grace) : 0); // Overdrive opens after the first warp
  const odMult = s => Math.min(D.overdrive.most, 2 ** (odSec(s) / D.overdrive.double * (1 + D.overdrive.coil * rl(s, 'x1'))));
  function odAdd(s, sec) {
    let tot = 0; s.planets.forEach((_, p) => { tot += scrapPerSec(s, p); });
    const base = tot / odMult(s);
    if (!s.od || base > s.od.peak * D.overdrive.step) s.od = { peak: base, t: 0 }; else s.od.t += sec;
  }
  function tick(s, dt, now = Date.now()) {
    s.buffs = s.buffs.filter(b => b.until > now);
    s.planets.forEach((_, p) => gain(s, scrapPerSec(s, p) * dt, p));
    odAdd(s, dt);
  }

  // ---- ships and sections ----
  function shipClass(s, p, rnd) {
    const pl = P(s, p);
    if (p === 0 && pl.ships < 15 && !s.galaxy) return 0;
    const top = Math.min(D.ships.length - 1, 1 + Math.floor(p * 0.7) + rl(s, 'f3') + rl(s, 'f6') + Math.min(1, s.galaxy));
    const w = Array.from({ length: top + 1 }, (_, k) => (k + 1) ** 1.6), tot = w.reduce((a, b) => a + b);
    let r = rnd() * tot; for (let k = 0; k <= top; k++) if ((r -= w[k]) < 0) return k;
    return top;
  }
  const baseHp = (s, pl, cls) => buff(s, 'hp') * D.start.wreckHp * (1 + Math.sqrt(pl.ships) * 0.6) * (1 - 0.15 * rl(s, 'f1')) * (cls ? 0.6 + cls * 0.1 : 1);
  // the Codex: every ship model, unique wreck and boss you have scrapped, and how many times
  const MODEL = {};
  D.ships.forEach(c => c.models.forEach(m => { MODEL[m.id] = m; }));
  D.uniques.forEach(u => { MODEL[u.id] = u; });
  D.bosses.forEach(b => { MODEL['boss.' + b.id] = { id: 'boss.' + b.id, n: b.n, boss: true }; });
  // the ids each Codex set needs, and whether it is complete
  const setIds = set => set.id === 'uniques' ? D.uniques.map(u => u.id) : set.id === 'bosses' ? D.bosses.map(b => 'boss.' + b.id) : D.ships.find(c => c.id === set.id).models.map(m => m.id);
  const CODEX_SETS = D.codexSets.map(c => ({ ...c, ids: setIds(c), n: c.id === 'uniques' ? 'Unique wrecks' : c.id === 'bosses' ? 'Boss wrecks' : D.ships.find(x => x.id === c.id).n }));
  const setHave = (s, set) => set.ids.filter(id => (s.codex || {})[id]).length;
  const setDone = (s, set) => setHave(s, set) === set.ids.length;
  function logCodex(s, id) { s.codex = s.codex || {}; const first = !s.codex[id]; s.codex[id] = (s.codex[id] || 0) + 1; return first ? MODEL[id] || null : null; }
  const shipName = sh => !sh ? '' : sh.boss !== undefined ? D.bosses[sh.boss].n : (MODEL[sh.model] || D.ships[sh.cls]).n;
  function newShip(s, p = s.at, rnd = Math.random) {
    const pl = P(s, p), cls = shipClass(s, p, rnd), C = D.ships[cls];
    const base = baseHp(s, pl, cls);
    pl.seed++;
    const gold = lv(s, 'beacon', p) > 0 && rnd() < 0.08 + 0.02 * lv(s, 'beacon', p);
    // which model: now and then a unique wreck of this class (ones you have not found yet come first)
    const C2 = D.ships[cls], uq = D.uniques.filter(u => u.cls === C2.id), cx = s.codex || {};
    let model;
    if (uq.length && s.shipsEver >= 10 && rnd() < D.uniqueChance) { const fresh = uq.filter(u => !cx[u.id]); const pool = fresh.length ? fresh : uq; model = pool[Math.floor(rnd() * pool.length)].id; }
    else model = C2.models[Math.floor(rnd() * C2.models.length)].id;
    const layout = (MODEL[model] && MODEL[model].secs) || C.secs, tough = { reactor: 1.3, bridge: 1.3, armor: 1.6, hangar: 1.2 };
    pl.ship = { cls, model, seed: pl.seed, gold, secs: layout.map(t => { const hp = Math.max(4, Math.round(base * (tough[t] || 1))); return { t, hp, max: hp }; }) };
    return pl.ship;
  }
  // boss wrecks: arrive on a timer, push the normal ship aside, and leave if you are too slow
  const bossGap = (s, rnd = Math.random) => (D.boss.gapMin + rnd() * (D.boss.gapMax - D.boss.gapMin)) / (1 + 0.5 * rl(s, 'f5')) / pb(s.at, 'boss');
  function spawnBoss(s, now = Date.now(), rnd = Math.random) {
    const pl = P(s), b = Math.floor(rnd() * D.bosses.length), B = D.bosses[b];
    const per = Math.max(10, Math.round((150 * cutDamage(s) + 50 * autoCutRate(s)) / B.secs.length));
    pl.held = pl.ship; pl.seed++;
    pl.ship = { cls: D.ships.length - 1, boss: b, seed: pl.seed + 1000, gold: false, until: now + D.boss.time * 1000, secs: B.secs.map(t => ({ t, hp: per, max: per })) };
    return pl.ship;
  }
  function bossGone(s, now = Date.now()) {
    const pl = P(s), sh = pl.ship;
    if (!sh || sh.boss === undefined || now < sh.until) return false;
    pl.ship = pl.held; pl.held = null; return true;
  }
  const sectionValue = (s, p = s.at) => {
    const sh = P(s, p).ship;
    return Math.max(30 * tapPower(s), 12 * scrapPerSec(s, p)) * 2 ** lv(s, 'scanner', p) * (1 + rl(s, 'c3')) * 1.5 ** rl(s, 'g4') * pb(p, 'section') * (1 + bonus(s, 'section'))
      * buff(s, 'sec') * (sh && sh.gold ? 5 : 1) * (sh && sh.boss !== undefined ? D.boss.secPay * (1 + 0.5 * rl(s, 'f5')) : 1);
  };
  const partsMult = (s, p = s.at) => (1 + 0.5 * rl(s, 'f2')) * (s.perks.cargo ? 2 : 1) * pb(p, 'parts') * (1 + s.galaxy) * (1 + 0.05 * roomFx(s, 'science')) * (1 + bonus(s, 'parts'));
  const relicMult = (s, p = s.at) => D.relicCfg.find * pb(p, 'relic') * (1 + bonus(s, 'relic'));
  const cutDamage = s => (1 + rl(s, 'c1')) * 1.5 ** rl(s, 'c5') * 1.5 ** rl(s, 'g1');
  const autoCutRate = s => rl(s, 'c2') * 1.5 ** rl(s, 'c6'); // cuts per second

  // relics: a random one; duplicates add shards that level it up (a maxed one turns into rare parts instead)
  function rollRelic(s, rnd = Math.random) {
    const r = D.relics[Math.floor(rnd() * D.relics.length)], l = s.relics[r.id] || 0;
    if (l >= D.relicCfg.maxLevel) { const pts = 10 * (1 + s.reached); s.parts += pts; s.partsEver += pts; return { id: r.id, maxed: true, parts: pts }; }
    // a duplicate is a shard: level n -> n+1 needs n+1 finds of the same relic (15 finds to max one)
    if (!s.relicBits) s.relicBits = {};
    const bits = (s.relicBits[r.id] || 0) + 1, need = l + 1;
    if (l > 0 && bits < need) { s.relicBits[r.id] = bits; touch(s); return { id: r.id, shard: bits, need, level: l }; }
    s.relicBits[r.id] = 0; s.relics[r.id] = l + 1; touch(s);
    return { id: r.id, level: l + 1 };
  }

  // cut a section; returns what it paid when it breaks off (and whether the whole ship is done)
  function cut(s, i, dmg = cutDamage(s), p = s.at, rnd = Math.random) {
    const pl = P(s, p), sh = pl.ship; if (!sh) return null;
    const sec = sh.secs[i]; if (!sec || sec.hp <= 0) return null;
    sec.hp = Math.max(0, sec.hp - dmg);
    if (sec.hp > 0) return { hit: true };
    const v = sectionValue(s, p), out = { broke: sec.t, scrap: 0, credits: 0, alloy: 0, parts: 0 };
    const cls = sh.cls, isBoss = sh.boss !== undefined;
    if (sec.t === 'hull') out.scrap = v;
    if (sec.t === 'cargo') out.credits = v * creditsPerScrap(s, p);
    if (sec.t === 'engine') { out.alloy = v * alloyMult(s, p) * 4; out.scrap = v * 0.3; }
    if (sec.t === 'turret') { out.alloy = v * alloyMult(s, p) * 2; out.scrap = v * 0.5; }
    if (sec.t === 'reactor') { out.parts = Math.round((cls + 1) * partsMult(s, p)); out.scrap = v * 0.5; }
    if (sec.t === 'bridge') { out.parts = Math.round(Math.ceil(cls / 2) * partsMult(s, p)); out.scrap = v * 0.8; }
    if (sec.t === 'armor') out.scrap = v * 1.6;
    if (sec.t === 'tank') { out.credits = v * 0.7 * creditsPerScrap(s, p); out.scrap = v * 0.3; }
    if (sec.t === 'sensor') { out.parts = Math.round(Math.ceil((cls + 1) / 3) * partsMult(s, p)); out.scrap = v * 0.5; }
    if (sec.t === 'solar') { out.alloy = v * alloyMult(s, p) * 3; out.scrap = v * 0.2; }
    if (sec.t === 'habitat') { out.scrap = v * 0.7; out.credits = v * 0.3 * creditsPerScrap(s, p); }
    if (sec.t === 'hangar') { out.scrap = v * 0.6; out.crate = true; }
    if (out.scrap) gain(s, out.scrap, p);
    s.credits += out.credits; s.credAll += out.credits; s.alloy += out.alloy; s.parts += out.parts; s.partsEver += out.parts;
    s.sectionsEver++; count(s, 'sec'); count(s, 'sec_' + sec.t);
    s.spares = s.spares || {}; s.spares[sec.t] = (s.spares[sec.t] || 0) + (isBoss ? 3 : 1); // a spare part for the shipyard
    if (s.feat.interior && rnd() < D.relicCfg.secChance * (cls + 1) * relicMult(s, p) * (isBoss ? 3 : 1) * (sec.t === 'habitat' ? 3 : 1)) out.relic = rollRelic(s, rnd);
    if (!out.crate && s.shipsEver >= D.crate.minShips && rnd() < (sec.t === 'cargo' ? D.crate.cargo : D.crate.chance)) out.crate = true;
    if (sh.secs.every(x => x.hp <= 0)) {
      out.done = true; out.bonus = (MODEL[sh.model] && MODEL[sh.model].d ? D.uniquePay : 1) * v * sh.secs.length * (1 + rl(s, 'c4')) * (rs(s, 'f6') ? 2 : 1) * (cls ? 1 : 0.4) * (isBoss ? D.boss.donePay : 1) * buff(s, 'done');
      gain(s, out.bonus, p);
      if (isBoss) {
        out.boss = D.bosses[sh.boss].n; count(s, 'bosses'); out.found = logCodex(s, 'boss.' + D.bosses[sh.boss].id);
        const pts = Math.round(5 * (1 + p) * partsMult(s, p)); s.parts += pts; s.partsEver += pts; out.parts += pts;
        out.relic = rollRelic(s, rnd);
        pl.ship = pl.held; pl.held = null;
      } else {
        pl.ships++; s.shipsEver++; count(s, 'ships'); if (cls >= 2) count(s, 'big');
        s.classDone[D.ships[cls].id] = (s.classDone[D.ships[cls].id] || 0) + 1;
        out.found = logCodex(s, sh.model || D.ships[cls].models[0].id);
        const lk = MODEL[sh.model] && MODEL[sh.model].d && lootOf(sh.model); // a unique wreck may drop its keepsake
        if (lk && !styleOwned(s, lk.kind, lk.id) && rnd() < D.uniqueLoot) { styleOf(s).own[ownKey(lk.kind, lk.id)] = 1; out.loot = lk; count(s, 'loot'); }
        pl.ship = null;
      }
    }
    return out;
  }

  // open a salvage crate: one random reward, sized to how the game is going
  function openCrate(s, now = Date.now(), rnd = Math.random) {
    const inc = incomes(s), opts = [['credits', 35], ['lucky', 17]];
    if (s.alloy > 0 || s.planets.some((_, p) => lv(s, 'foundry', p))) opts.push(['alloy', 20]);
    if (s.partsEver > 0) opts.push(['parts', 20]);
    if (s.feat.interior) opts.push(['relic', 8]);
    let r = rnd() * opts.reduce((t, o) => t + o[1], 0), k = opts[0][0];
    for (const [id, w] of opts) if ((r -= w) < 0) { k = id; break; }
    count(s, 'crates');
    if (k === 'credits') { const v = Math.max(50, 180 * inc.credits); s.credits += v; s.credAll += v; return { k, v }; }
    if (k === 'alloy') { const v = Math.max(10, 240 * inc.alloy); s.alloy += v; return { k, v }; }
    if (k === 'parts') { const v = Math.max(2, Math.round((2 + s.reached) * partsMult(s))); s.parts += v; s.partsEver += v; return { k, v }; }
    if (k === 'relic') return { k, relic: rollRelic(s, rnd) };
    s.buffs.push({ sec: 3, until: now + 30000, n: 'Lucky streak', t: 'sections pay x3' }); return { k, v: 30 };
  }

  // ---- space events and hazards ----
  const between = ([a, b], rnd) => (a + rnd() * (b - a)) * 1000;
  const eventOn = (s, id) => s.buffs.some(b => b.ev === id);
  // once a second: start an event when its time comes (returns the event that started, if any)
  function eventTick(s, now = Date.now(), rnd = Math.random) {
    const C = D.events;
    if (!s.eventAt) { s.eventAt = now + between(C.every, rnd); return null; }
    if (now < s.eventAt || s.shipsEver < C.minShips || s.buffs.some(b => b.ev)) return null;
    const ev = C.list[Math.floor(rnd() * C.list.length)];
    s.buffs.push({ ev: ev.id, n: ev.n, t: ev.t, until: now + ev.time * 1000, mult: ev.mult, tap: ev.tap, hp: ev.hp, done: ev.done });
    s.eventAt = now + ev.time * 1000 + between(C.every, rnd); count(s, 'events');
    return ev;
  }
  const hazardHere = (s, p = s.at) => p >= D.hazard.from;
  const hazardDmg = (s, p = s.at) => Math.min(D.hazard.dmgMax, D.hazard.dmg + D.hazard.dmgPer * (p - D.hazard.from)) * 0.75 ** rl(s, 's1');
  // time for debris? (returns 'auto' when the station's turret will shoot it down by itself)
  function hazardTick(s, now = Date.now(), rnd = Math.random) {
    if (!hazardHere(s)) { s.hazAt = 0; return null; }
    if (!s.hazAt) { s.hazAt = now + between(D.hazard.every, rnd); return null; }
    if (now < s.hazAt) return null;
    s.hazAt = now + between(D.hazard.every, rnd);
    return rnd() < 0.25 * rl(s, 's2') ? 'auto' : 'debris';
  }
  // debris hit the station: drones slow down for a minute (a new hit refreshes the damage, it does not stack)
  function debrisHit(s, now = Date.now()) {
    const d = hazardDmg(s); s.buffs = s.buffs.filter(b => !b.dmg); count(s, 'hits');
    s.buffs.push({ dmg: 1, mult: 1 - d, until: now + D.hazard.time * 1000, n: 'Debris damage', t: `drones x${(1 - d).toFixed(2)}` });
    return d;
  }
  // scrap for a meteor or a piece of debris you tapped
  const rockValue = (s, kind) => Math.max(10 * tapPower(s), 6 * scrapPerSec(s)) * (kind === 'debris' ? 2 ** rl(s, 's3') : 1);

  // ---- station and drone style ----
  const STYLE_LIST = { paint: D.style.paints, decor: D.style.decor, dpaint: D.style.dpaints, trail: D.style.trails };
  const ownKey = (kind, id) => (kind === 'paint' ? id : kind + ':' + id);
  // What you own is shared (s.style.own, bought once, kept forever); what is put on belongs to each station (planet.look:
  // paint, drone paint, trail and decorations), so every station can look different. The first time, the stations you
  // already have take on the look you had; stations reached after that start plain.
  function styleOf(s) {
    const g = (s.style = s.style || { paint: 'steel', own: { steel: 1 }, decor: {} }); g.own = g.own || { steel: 1 };
    const pls = s.planets || [];
    if (!g.perSt) { g.perSt = 1; pls.forEach(pl => { if (!pl.look) pl.look = { paint: g.paint || 'steel', drone: g.drone || 'factory', trail: g.trail || 'flame', decor: { ...(g.decor || {}) } }; }); }
    const pl = pls[s.at]; if (!pl) return g;
    const st = (pl.look = pl.look || { paint: 'steel', drone: 'factory', trail: 'flame', decor: {} }); st.decor = st.decor || {}; st.drone = st.drone || 'factory'; st.trail = st.trail || 'flame';
    Object.defineProperty(st, 'own', { value: g.own, enumerable: false, configurable: true, writable: true }); // shared, and not saved twice
    return st;
  }
  const styleItem = (kind, id) => STYLE_LIST[kind].find(x => x.id === id);
  // the first item of each list is free and owned from the start
  const styleOwned = (s, kind, id) => STYLE_LIST[kind][0].id === id || !!styleOf(s).own[ownKey(kind, id)];
  // which keepsake a unique wreck drops
  const LOOT = {};
  for (const kind in STYLE_LIST) STYLE_LIST[kind].forEach(x => { if (x.uq) LOOT[x.uq] = { kind, id: x.id, n: x.n }; });
  const lootOf = uid => LOOT[uid] || null;
  function styleCost(s, kind, id) {
    const list = STYLE_LIST[kind].filter(x => !x.uq && !x.fac), i = list.findIndex(x => x.id === id);
    return Math.round(Math.max(D.style.min, D.style.sec * incomes(s).credits) * (1 + D.style.grow * i) * (kind === 'decor' ? 1.5 : 1));
  }
  // where a decoration sits: the string lights run along the truss, the rest take a free spot on top, hanging below or the cap
  const decorAt = d => d.at || 'top';
  function decorSlots(s) {
    const st = styleOf(s), out = {}, used = { top: 0, hang: 0, cap: 0, line: 0 };
    D.style.decor.forEach(d => { if (st.decor[d.id] && styleOwned(s, 'decor', d.id)) out[d.id] = used[decorAt(d)]++; });
    return { out, used };
  }
  const SLOTS_MAX = { top: D.style.topSlots, hang: D.style.hangSlots, cap: 1, line: 1 };
  // buy (if it can be bought and is not owned) and use: paint / drone paint / trail are picked, decorations go up or down
  function styleUse(s, kind, id) {
    const st = styleOf(s), it = styleItem(kind, id); if (!it) return null;
    const owned = styleOwned(s, kind, id);
    if (!owned) { if (it.uq) return null; const c = styleCost(s, kind, id); if (s.credits < c) return null; s.credits -= c; st.own[ownKey(kind, id)] = 1; count(s, 'style'); }
    if (kind === 'decor') {
      if (owned && st.decor[id]) { st.decor[id] = false; return 'down'; }
      const at = decorAt(it); if (decorSlots(s).used[at] >= SLOTS_MAX[at]) return owned ? 'full' : 'bought-full';
      st.decor[id] = true;
    } else st[{ paint: 'paint', dpaint: 'drone', trail: 'trail' }[kind]] = id;
    return owned ? 'used' : 'bought';
  }

  // ---- station modules ----
  function moduleCost(s, id, level, p = s.at) {
    const m = M[id], k = D.moduleCostGrowth ** level * pRate(p) * galCost(s), out = {};
    for (const r in m.cost) out[r] = m.cost[r] * k;
    return out;
  }
  const moduleUnlocked = (s, id, p = s.at) => P(s, p).scrapAll >= M[id].unlock * pRate(p) * galCost(s);
  const wallet = (s, r, p = s.at) => (r === 'scrap' ? P(s, p).scrap : s[r] || 0);
  const canPay = (s, cost, p = s.at) => Object.entries(cost).every(([r, v]) => wallet(s, r, p) >= v);
  const pay = (s, cost, p = s.at) => Object.entries(cost).forEach(([r, v]) => { if (r === 'scrap') P(s, p).scrap -= v; else s[r] -= v; });

  // yard upgrades cost more in each new galaxy, like drones and modules (they were a flat price, so nearly free after a warp)
  const upgradeCost = (s, u) => u.cost * galCost(s);
  function upgradeOpen(s, u) {
    if (s.ups[u.id]) return false;
    const n = u.need;
    if (n.gal && (s.galaxy || 0) < n.gal) return false;
    if (n.own) return ownMax(s, n.own[0]) >= n.own[1];
    if (n.taps !== undefined) return s.tapsEver >= n.taps;
    if (n.credAll !== undefined) return s.credAll >= n.credAll || s.chartsEver > 0;
    return true;
  }
  // can the next level of this project be bought? Every project it needs has a level (see researchTree); one you already
  // have a level of can always be raised
  // Galaxy Tech projects also wait for their galaxy
  const galOk = (s, r) => !r.gal || (s.galaxy || 0) >= r.gal;
  const researchReady = (s, r) => galOk(s, r) && (rl(s, r.id) > 0 || (r.req || []).every(id => rl(s, id) > 0));
  // the highest level: some projects go one level deeper in every galaxy after the first
  const rMax = (s, r) => r.max + (r.gx ? r.gx * Math.min(D.researchDeep.most, s.galaxy || 0) : 0) + (r.gal ? Math.max(0, (s.galaxy || 0) - D.researchDeep.endlessFrom + 1) : 0);
  const researchOpen = (s, r) => rl(s, r.id) < rMax(s, r) && researchReady(s, r);
  const researchCost = (s, r) => { const l = rl(s, r.id), b = Math.min(l, r.max); return Math.round(r.cost * (r.grow || D.researchGrow) ** b * D.researchDeep.grow ** (l - b)); };
  const researchLevels = s => Object.values(s.research).reduce((t, v) => t + (+v || 0), 0);
  const deepCost = s => Math.round(D.deep.cost * D.deep.grow ** s.deep);
  const deepOpen = s => researchLevels(s) >= 24;

  // ---- travel and warp ----
  const canTravel = s => s.reached <= LAST && lv(s, 'drive', s.reached - 1) > 0;
  function travelNew(s) {
    if (!canTravel(s)) return false;
    const inc = incomes(s).credits; s.planets.push(newPlanet(s)); s.reached++; s.at = s.reached - 1;
    // frontier grant: if the new station's cheapest drone would cost more than D.frontier.sec of your credit income, its drone
    // prices are cut for good so it does, by at most D.frontier.most, (a new planet never starts as a days-long wait with an empty station)
    const cheap = Math.min(...D.helpers.map(h => helperCost(s, h.id, 0))), cap = inc * D.frontier.sec;
    if (D.frontier.most < 1 && cap > 0 && cheap > cap) P(s, s.at).grant = Math.max(D.frontier.most, cap / cheap);
    touch(s); return true;
  }
  const canWarp = s => s.reached > LAST && lv(s, 'drive', LAST) > 0;
  // counted against the galaxy's own prices (every galaxy's numbers are bigger), so a warp pays about the same charts each time
  const chartsPotential = s => Math.max(0, Math.floor(D.jump.chartPerDecade * (Math.log10(s.galaxyScrap / galCost(s) + 1) - D.jump.chartFrom)));
  const chartsFor = s => (canWarp(s) ? chartsPotential(s) : 0);
  // warp (through the Rift Gate at the last planet): the whole game starts over. Only the end-game currency (star charts)
  // and what it bought (perks) go through, plus relics and the Codex (and their bonuses), achievements, lifetime counts,
  // the real-time daily and weekly records, today's salvage operation and settings. Towns, factions, ships, pets and the rest start over.
  function warp(s) {
    const g = chartsFor(s), keep = fresh();
    for (const k of ['perks', 'ach', 'cnt', 'scrapEver', 'tapsEver', 'pods', 'created', 'seen', 'chartsEver', 'shipsEver', 'sectionsEver', 'partsEver', 'daily', 'week', 'weekLog', 'bestWeek', 'zoom', 'sizes', 'op', 'opDay', 'relics', 'relicBits', 'codex']) if (s[k] !== undefined) keep[k] = s[k];
    keep.charts = s.charts + g; keep.chartsEver = s.chartsEver + g; keep.galaxy = s.galaxy + 1; keep.warps = s.warps + 1;
    if (s.perks.seed) { keep.credits = 500; keep.parts = 5; }
    keep.planets = [newPlanet(keep)];
    touch(keep);
    return keep;
  }

  // pods (seconds between them)
  const podGap = s => (120 / (1 + 0.2 * lv(s, 'dock'))) / (s.perks.lure ? 2 : 1) / (1 + 0.5 * rl(s, 't3')) / pb(s.at, 'pods') / (1 + bonus(s, 'pods'));
  const podPay = s => (1 + 0.5 * lv(s, 'dock')) * (1 + 0.5 * rl(s, 't3'));
  const galaxyName = g => D.galaxies[g % D.galaxies.length] + (g >= D.galaxies.length ? ' ' + (Math.floor(g / D.galaxies.length) + 1) : '');

  // ---- achievements: each gives +1% to all drones ----
  // a round goal in the game's number style: 100, 10K, 1Qi
  const ACH_SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg', 'Uvg', 'Dvg', 'Tvg', 'Qavg', 'Qivg', 'Sxvg', 'Spvg', 'Ocvg', 'Novg', 'Tg'];
  const round = v => { const e = Math.min(ACH_SUF.length - 1, Math.floor(Math.log10(v) / 3 + 1e-9)); return Math.round(v / 1000 ** e) + ACH_SUF[e]; };
  const ACH = [];
  [1e2, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e15, 1e18, 1e21, 1e25, 1e30, 1e40, 1e50, 1e60, 1e70].forEach((v, i) =>
    ACH.push({ id: 'sc' + i, n: 'Scrap pile ' + (i + 1), d: 'Salvage ' + round(v) + ' scrap in all', t: s => s.scrapEver >= v }));
  D.helpers.forEach(h => [1, 50, 100, 200].forEach(c =>
    ACH.push({ id: h.id + 'x' + c, n: (c === 1 ? 'First ' : c + ' ') + h.n + (c === 1 ? '' : 's'), d: 'Own ' + c + ' ' + h.n + ' at one station', t: s => ownMax(s, h.id) >= c, icon: 'spr:' + h.id })));
  [[100, 'Busy thumbs'], [1000, 'Sore thumbs'], [10000, 'Thumbs of steel'], [50000, 'Thumbs of legend']].forEach(([c, n], i) =>
    ACH.push({ id: 'tap' + i, n, d: 'Cut ships ' + c + ' times', t: s => s.tapsEver >= c, icon: 'spr:glove' }));
  [[1, 'Cracked open'], [10, 'Hull breaker'], [100, 'Ship wrecker'], [1000, 'Scrap legend'], [5000, 'Fleet eater']].forEach(([c, n], i) =>
    ACH.push({ id: 'wr' + i, n, d: 'Finish ' + c + ' ship' + (c > 1 ? 's' : ''), t: s => s.shipsEver >= c, icon: 'spr:scrap' }));
  D.ships.slice(1).forEach(c => ACH.push({ id: 'cls' + c.id, n: c.n + ' down', d: 'Scrap a whole ' + c.n, t: s => (s.classDone[c.id] || 0) > 0, icon: 'ship:' + c.id }));
  const nReg = D.ships.reduce((t, c) => t + c.models.length, 0), found = (s, pre) => Object.keys(s.codex || {}).filter(k => pre(k)).length;
  [[10, 'Ship spotter'], [25, 'Wreck historian'], [nReg, 'Complete fleet log']].forEach(([c, n], i) => ACH.push({ id: 'cx' + i, n, d: `Find ${c} ship types (Codex)`, t: s => found(s, k => !k.startsWith('u.') && !k.startsWith('boss.')) >= c, icon: 'spr:paper' }));
  [[1, 'One of a kind'], [5, 'Collector of oddities'], [D.uniques.length, 'Every last legend']].forEach(([c, n], i) => ACH.push({ id: 'uq' + i, n, d: `Find ${c} unique wreck${c > 1 ? 's' : ''} (Codex)`, t: s => found(s, k => k.startsWith('u.')) >= c, icon: 'spr:star' }));
  [[1, 'Finders keepers'], [10, 'Pod collector'], [50, 'Pod hoarder'], [250, 'Pod magnet']].forEach(([c, n], i) =>
    ACH.push({ id: 'pod' + i, n, d: 'Catch ' + c + ' derelict pod' + (c > 1 ? 's' : ''), t: s => s.pods >= c, icon: 'spr:pod' }));
  D.modules.forEach(m => ACH.push({ id: 'm' + m.id, n: m.n + ' online', d: 'Build the ' + m.n, t: s => s.planets.some((_, p) => lv(s, m.id, p) > 0), icon: 'mod:' + m.id }));
  D.planets.slice(1).forEach((pl, i) => ACH.push({ id: 'pl' + pl.id, n: 'Welcome to ' + pl.n, d: 'Reach ' + pl.n, t: s => s.reached >= i + 2, icon: 'planet:' + (i + 1) }));
  [[1, 'First research'], [24, 'Lab rat'], [80, 'Mad scientist']].forEach(([c, n], i) =>
    ACH.push({ id: 'rs' + i, n, d: 'Research ' + c + ' level' + (c > 1 ? 's' : '') + ' in one galaxy', t: s => researchLevels(s) >= c, icon: 'spr:flask' }));
  [[1, 'First warp'], [5, 'Galaxy hopper'], [20, 'Universe tourist']].forEach(([c, n], i) =>
    ACH.push({ id: 'j' + i, n, d: 'Warp ' + c + ' time' + (c > 1 ? 's' : ''), t: s => s.warps >= c, icon: 'spr:chart' }));
  const cn = (s, k) => s.cnt[k] || 0;
  [[1, 'Interior decorator', 'Build a room inside a station'], [10, 'Architect', 'Build 10 rooms'], [30, 'Space city', 'Build 30 rooms']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'room' + i, n, d, t: s => s.planets.reduce((t, pl) => t + pl.rooms.filter(Boolean).length, 0) >= c, icon: 'room:bunk' }));
  [[1, 'Hired hand', 'Hire your first crew member'], [5, 'Full crew', 'Have 5 crew'], [10, 'Big family', 'Have 10 crew']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'crew' + i, n, d, t: s => s.crew.length >= c, icon: 'spr:person' }));
  ACH.push({ id: 'crewlv', n: 'Veteran', d: 'Get a crew member to level 20', t: s => s.crew.some(c => c.lvl >= 20), icon: 'spr:person' });
  [[1, 'Tinkerer'], [10, 'Craftsman'], [50, 'Master smith']].forEach(([c, n], i) =>
    ACH.push({ id: 'craft' + i, n, d: 'Craft ' + c + ' gear', t: s => cn(s, 'crafts') >= c, icon: 'spr:wrench' }));
  ACH.push({ id: 'legend', n: 'Shiny!', d: 'Craft a legendary item', t: s => cn(s, 'legend') > 0, icon: 'spr:wrench' });
  [[1, 'Explorer'], [10, 'Pathfinder'], [50, 'Star wanderer']].forEach(([c, n], i) =>
    ACH.push({ id: 'exp' + i, n, d: 'Finish ' + c + ' expedition' + (c > 1 ? 's' : ''), t: s => cn(s, 'exps') >= c, icon: 'spr:rocket' }));
  [[1, 'Contractor'], [10, 'Reliable'], [50, 'Trusted supplier']].forEach(([c, n], i) =>
    ACH.push({ id: 'con' + i, n, d: 'Complete ' + c + ' contract' + (c > 1 ? 's' : ''), t: s => cn(s, 'contracts') >= c, icon: 'spr:paper' }));
  [[1, 'Giant slayer'], [10, 'Boss breaker'], [50, 'Wreck of wrecks']].forEach(([c, n], i) =>
    ACH.push({ id: 'boss' + i, n, d: 'Defeat ' + c + ' boss wreck' + (c > 1 ? 's' : ''), t: s => cn(s, 'bosses') >= c, icon: 'spr:skull' }));
  [[1, 'Curious find'], [12, 'Collector'], [24, 'Curator']].forEach(([c, n], i) =>
    ACH.push({ id: 'rel' + i, n, d: 'Find ' + c + ' different relic' + (c > 1 ? 's' : ''), t: s => Object.keys(s.relics).length >= c, icon: 'relic:navy0' }));
  [[3, 'Regular'], [7, 'Week streak'], [20, 'Habit']].forEach(([c, n], i) =>
    ACH.push({ id: 'day' + i, n, d: 'Reach a ' + c + ' day daily streak', t: s => (s.daily.streak || 0) >= c, icon: 'spr:calendar' }));
  [[1, 'First trade'], [25, 'Day trader'], [200, 'Market maker']].forEach(([c, n], i) =>
    ACH.push({ id: 'trd' + i, n, d: 'Make ' + c + ' market trade' + (c > 1 ? 's' : ''), t: s => cn(s, 'trades') >= c, icon: 'spr:graph' }));

  [[1, 'Shipwright', 'Finish a ship in the Shipyard'], [3, 'Fleet admiral', 'Finish 3 ships in the Shipyard']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'wright' + i, n, d, t: s => cn(s, 'shipsBuilt') >= c, icon: 'spr:wrench' }));
  [[2, 'Friend of the lanes', 'Reach Friend with any faction'], [4, 'Honored guest', 'Reach Honored with any faction'], [5, 'Living legend', 'Reach Legend with any faction']].forEach(([k, n, d], i) =>
    ACH.push({ id: 'fac' + i, n, d, t: s => D.factions.some(f => E.rankOf && E.rankOf(s, f.id) >= k), icon: 'spr:paper' }));
  [[1, 'Good listener', 'Answer a crew story'], [25, 'Station gossip', 'Answer 25 crew stories'], [100, 'Keeper of tales', 'Answer 100 crew stories']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'story' + i, n, d, t: s => cn(s, 'stories') >= c, icon: 'spr:person' }));
  ACH.push({ id: 'titled', n: 'Legends of the yard', d: 'Have 3 crew with titles', t: s => s.crew.filter(c => c.trait).length >= 3, icon: 'spr:star' });
  [[1, 'Speed salvager', 'Clear a weekly wreck'], [1, 'Gold rush', 'Win gold on a weekly wreck', 'golds'], [10, 'Golden thumbs', 'Win gold on 10 weekly wrecks', 'golds']].forEach(([c, n, d, k], i) =>
    ACH.push({ id: 'wk' + i, n, d, t: s => cn(s, k || 'weekly') >= c, icon: 'spr:medal' }));
  ACH.push({ id: 'pet0', n: 'Best friend', d: 'Adopt a station mascot', t: s => !!s.pets && Object.keys(s.pets).length > 0, icon: 'spr:person' });
  [[10, 'Good find', 'Your mascot finds 10 things'], [100, 'Treasure hunter', 'Your mascot finds 100 things']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'petf' + i, n, d, t: s => cn(s, 'petFinds') >= c, icon: 'spr:star' }));
  [[1, 'Demolition crew', 'Clear a salvage operation'], [10, 'Hulk breaker', 'Clear 10 salvage operations'], [30, 'Breaker of giants', 'Clear 30 salvage operations']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'ops' + i, n, d, t: s => cn(s, 'ops') >= c, icon: 'spr:skull' }));
  const nCol = s => Object.keys(s.colonies || {}).length, nPop = s => Object.values(s.colonies || {}).reduce((t, c) => t + c.pop, 0);
  [[1, 'Homesteader', 'Found a colony'], [3, 'Settler', 'Found 3 colonies'], [10, 'Planet hopper', 'Found a colony on all ten planets']].forEach(([c, n, d], i) =>
    ACH.push({ id: 'col' + i, n, d, t: s => nCol(s) >= c, icon: 'col:dome' }));
  [[25, 'Village'], [100, 'Boom town'], [300, 'Metropolis']].forEach(([c, n], i) =>
    ACH.push({ id: 'pop' + i, n, d: `Have ${c} colonists`, t: s => nPop(s) >= c, icon: 'col:dome' }));

  // ---- higher tiers: the lifetime achievements (their counts go through warps) keep going past their last named step.
  // Each tier needs about 2.5x the one before (rounded to a tidy number), so they come steadily but never just by waiting.
  const ROMAN = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const tidy = v => { const e = 10 ** Math.floor(Math.log10(v)), m = v / e; return (m < 1.5 ? 1 : m < 2.25 ? 2 : m < 3.5 ? 2.5 : m < 7.5 ? 5 : 10) * e; };
  const num = v => { if (v < 1e6) return v.toLocaleString('en-US'); const e = Math.floor(Math.log10(v) / 3 + 1e-9); return +(v / 1000 ** e).toFixed(1) + ACH_SUF[e]; }; // 2.5M, not 3M
  function ladder(id, name, from, tiers, d, val, icon, grow = 2.5) {
    let v = from; for (let k = 0; k < tiers; k++) { v = tidy(v * grow); const c = v; ACH.push({ id: id + 'L' + k, n: name + ' ' + ROMAN[k], d: d(num(c)), t: s => val(s) >= c, icon, tier: k + 2 }); }
  }
  ladder('tap', 'Thumbs of legend', 50000, 10, c => 'Cut ships ' + c + ' times', s => s.tapsEver, 'spr:glove');
  ladder('wr', 'Fleet eater', 5000, 10, c => 'Finish ' + c + ' ships', s => s.shipsEver, 'spr:scrap');
  ladder('pod', 'Pod magnet', 250, 10, c => 'Catch ' + c + ' derelict pods', s => s.pods, 'spr:pod');
  ladder('craft', 'Master smith', 50, 10, c => 'Craft ' + c + ' gear', s => cn(s, 'crafts'), 'spr:wrench');
  ladder('exp', 'Star wanderer', 50, 10, c => 'Finish ' + c + ' expeditions', s => cn(s, 'exps'), 'spr:rocket');
  ladder('con', 'Trusted supplier', 50, 10, c => 'Complete ' + c + ' contracts', s => cn(s, 'contracts'), 'spr:paper');
  ladder('boss', 'Wreck of wrecks', 50, 10, c => 'Defeat ' + c + ' boss wrecks', s => cn(s, 'bosses'), 'spr:skull');
  ladder('trd', 'Market maker', 200, 10, c => 'Make ' + c + ' market trades', s => cn(s, 'trades'), 'spr:graph');
  ladder('story', 'Keeper of tales', 100, 8, c => 'Answer ' + c + ' crew stories', s => cn(s, 'stories'), 'spr:person');
  ladder('petf', 'Treasure hunter', 100, 8, c => 'Your mascots find ' + c + ' things', s => cn(s, 'petFinds'), 'spr:star');
  ladder('ops', 'Breaker of giants', 30, 8, c => 'Clear ' + c + ' salvage operations', s => cn(s, 'ops'), 'spr:skull');
  ladder('wk', 'Golden thumbs', 10, 6, c => 'Win gold on ' + c + ' weekly wrecks', s => cn(s, 'golds'), 'spr:medal', 2);
  ladder('day', 'Habit', 20, 6, c => 'Reach a ' + c + ' day daily streak', s => s.daily.streak || 0, 'spr:calendar', 1.6);
  ladder('j', 'Universe tourist', 20, 6, c => 'Warp ' + c + ' times', s => s.warps, 'spr:chart', 2);
  [1e80, 1e90, 1e100, 1e115, 1e130, 1e150, 1e175, 1e200].forEach((v, i) =>
    ACH.push({ id: 'scL' + i, n: 'Scrap pile ' + (22 + i), d: 'Salvage 1e' + Math.round(Math.log10(v)) + ' scrap in all', t: s => s.scrapEver >= v, tier: i + 2 }));

  const E = { cn: (s, k) => s.cnt[k] || 0, D, H, M, U, R, RM, RC, RL, ACH, LAST, SLOTS, ROLE, ROLE_KEY, fresh, newPlanet, P, own, ownMax, lv, rs, pb, buff, pRate, pCost, count, touch,
    deckOf, colOf, powered, power, roomLv, roomAll, roomFx, roomCount, roomsHere, roomCost, deckCost,
    crewMult, crewMax, crewHere, beds, xpNeed, crewBonus, engineers, relicBonus, bonuses, bonus,
    rl, researchCost, researchLevels, helperCost, maxBuy, helperMult, helperRate, prodMult, odMult, odSec, odAdd, scrapPerSec, totalPerSec, creditsPerScrap, foundryShare, alloyMult, tapPower, gain, flows, incomes, tick,
    shipClass, newShip, MODEL, shipName, logCodex, CODEX_SETS, setHave, setDone, bossGap, spawnBoss, bossGone, sectionValue, partsMult, relicMult, cutDamage, autoCutRate, rollRelic, cut, openCrate, styleOf, styleCost, styleUse, styleOwned, styleItem, lootOf, decorSlots, ownKey, STYLE_LIST, eventTick, eventOn, hazardHere, hazardDmg, hazardTick, debrisHit, rockValue,
    moduleCost, moduleUnlocked, wallet, canPay, pay, upgradeOpen, researchOpen, researchReady, rMax, galOk, deepCost, deepOpen,
    canTravel, travelNew, canWarp, galCost, upgradeCost, shipsOpen, chartMult, chartBonus, chartsPotential, chartsFor, warp, podGap, podPay, galaxyName };
  if (typeof module !== 'undefined') module.exports = E; else root.E = E;
})(this);
