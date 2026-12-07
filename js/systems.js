// Scrapyard Orbit - the side activities: what opens when, crew, workshop, expeditions, contracts, daily goals, market, boss timing.
// Pure functions over the state (plus the clock and a random source), shared by the game and tools/sim.js.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./econ.js') : root.E;
  const D = E.D;
  const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
  const nice = v => { if (v < 100) return Math.ceil(v); const m = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.ceil(v / m) * m; };

  // ---- what part of the game is open ----
  const OPEN = {
    interior: s => s.planets.some(pl => Object.keys(pl.mods).length > 0),
    crew: s => !!s.feat.interior && s.planets.some(pl => pl.rooms.some(Boolean)),
    daily: s => E.shipsOpen(s, 'daily'),
    contracts: s => E.shipsOpen(s, 'contracts'),
    expeditions: s => s.reached >= 2, // the Fleet tab and Rusk's Breaker's Yard open with them
    lab: s => { const u = D.unlocks.lab; return s.partsEver >= u.parts || (s.partsEver >= u.min && Date.now() - (s.created || Date.now()) >= u.days * 864e5); },
    workshop: s => !!s.feat.lab && Object.values(s.research).reduce((a, b) => a + b, 0) >= D.unlocks.workshopResearch,
    market: s => s.planets.some((_, p) => E.lv(s, 'foundry', p) > 0),
    museum: s => Object.keys(s.relics).length > 0 && E.shipsOpen(s, 'museum'),
    boss: s => (s.classDone.freight || 0) > 0 && E.shipsOpen(s, 'boss'),
  };
  function checkFeatures(s) {
    const fresh = [];
    for (const k in OPEN) if (!s.feat[k] && OPEN[k](s)) { s.feat[k] = 1; fresh.push(k); }
    return fresh;
  }
  const roomOpen = (s, id) => !!s.feat[E.RM[id].need];

  // ---- rooms ----
  function buildRoom(s, slot, id, p = s.at) {
    const pl = E.P(s, p);
    if (pl.rooms[slot] || E.deckOf(slot) >= pl.decks || !roomOpen(s, id)) return false;
    const c = E.roomCost(s, id, 0, p); if (!E.canPay(s, c, p)) return false;
    E.pay(s, c, p); pl.rooms[slot] = { t: id, l: 1 }; E.touch(s); return true;
  }
  function upgradeRoom(s, slot, p = s.at) {
    const pl = E.P(s, p), r = pl.rooms[slot]; if (!r || r.l >= D.interior.roomMax) return false;
    const c = E.roomCost(s, r.t, r.l, p); if (!E.canPay(s, c, p)) return false;
    E.pay(s, c, p); r.l++; E.touch(s); return true;
  }
  function clearRoom(s, slot, p = s.at) { const pl = E.P(s, p); if (!pl.rooms[slot]) return false; pl.rooms[slot] = null; E.touch(s); return true; }
  function openDeck(s, p = s.at) {
    const pl = E.P(s, p); if (pl.decks >= D.interior.decks) return false;
    const c = E.deckCost(s, p); if (!E.canPay(s, c, p)) return false;
    E.pay(s, c, p); pl.decks++; return true;
  }

  // ---- crew ----
  const SKIN = ['#f2c9a0', '#d9a066', '#a86b3c', '#6b4226', '#ffd9b8'], HAIR = ['#2a1d14', '#6b3a1e', '#d8b048', '#c9d1e0', '#e2453c', '#3a3a50'];
  function makeRecruit(s, rnd = Math.random) {
    const role = pick(D.roles, rnd).id;
    return { id: s.crewId++, n: pick(D.firstNames, rnd) + ' ' + pick(D.lastNames, rnd), role, lvl: 1 + Math.floor(rnd() * 3) + 2 * E.rl(s, 'r5'), xp: 0,
      skin: pick(SKIN, rnd), hair: pick(HAIR, rnd) };
  }
  function refreshRecruits(s, now = Date.now(), rnd = Math.random, force = false) {
    if (!force && now < s.recruitAt && s.recruits.length) return false;
    s.recruits = [0, 1, 2].map(() => makeRecruit(s, rnd)); s.recruitAt = now + D.crewCfg.recruitEvery * 1000; return true;
  }
  // ---- the recruit shuttle: send it out to fetch new faces, then bring them aboard. The Transit Hub always has three;
  // a colony sends more, and more experienced ones, the bigger its town. It can leave once every recruitEvery seconds,
  // and recruits nobody hired ride off with it on the next trip.
  const SHU = D.crewCfg.shuttle;
  function shuttleOffer(s, p) { // p: a planet with a colony, or null for the Transit Hub
    if (p == null) return { n: 3, lvl: 0, time: SHU.hub };
    const c = E.colony ? E.colony(s, p) : null, pop = c ? c.pop || 0 : 0;
    return { n: 3 + Math.min(SHU.maxExtra, Math.floor(pop / SHU.perPop)), lvl: 1 + Math.min(SHU.maxLvl, Math.floor(pop / SHU.lvlPop)), time: SHU.colony };
  }
  function sendShuttle(s, p, now = Date.now()) {
    if (s.shuttle || now < s.recruitAt) return false;
    if (p != null && !(E.colony && E.colony(s, p))) return false;
    const o = shuttleOffer(s, p); s.recruits = []; s.shuttle = { p, sent: now, back: now + o.time * 1000 }; s.recruitAt = now + D.crewCfg.recruitEvery * 1000; return true;
  }
  function shuttleTick(s, now = Date.now(), rnd = Math.random) {
    const sh = s.shuttle; if (!sh || now < sh.back) return null;
    const o = shuttleOffer(s, sh.p), got = Array.from({ length: o.n }, () => { const r = makeRecruit(s, rnd); r.lvl += o.lvl; return r; });
    s.recruits = got.concat(s.recruits).slice(0, 6); s.shuttle = null; return { p: sh.p, got };
  }
  const hireCost = s => nice(Math.max(200, E.incomes(s).credits * D.crewCfg.hireSec) * D.crewCfg.hireGrow ** E.crewHere(s).length);
  function hire(s, id) {
    const i = s.recruits.findIndex(r => r.id === id); if (i < 0 || E.crewHere(s).length >= E.beds(s)) return false;
    const c = hireCost(s); if (s.credits < c) return false;
    s.credits -= c; const m = s.recruits.splice(i, 1)[0]; m.at = s.at; s.crew.push(m); E.touch(s); return m;
  }
  function dismiss(s, id) { const i = s.crew.findIndex(c => c.id === id); if (i < 0) return false; s.crew.splice(i, 1); E.touch(s); return true; }
  const xpRate = (s, c) => (1 + 0.25 * E.roomLv(s, 'mess', c.at)) * (1 + 0.3 * E.rl(s, 'r2')) * E.pb(c.at, 'xp');
  function crewTick(s, dt) {
    const ups = [], max = E.crewMax(s);
    for (const c of s.crew) {
      if (c.lvl >= max) continue;
      c.xp += dt * xpRate(s, c);
      while (c.lvl < max && c.xp >= E.xpNeed(c.lvl)) { c.xp -= E.xpNeed(c.lvl); c.lvl++; ups.push(c); }
    }
    if (ups.length) E.touch(s);
    return ups;
  }

  // ---- workshop ----
  const GEAR_MAX = 30; // how much gear the storeroom holds
  const craftTier = s => s.reached - 1;
  const recipeOpen = (s, r) => r.at <= craftTier(s);
  const BENCH_MAX = 16; // one bench, plus one for every Work Bay room on any of your stations
  const benches = s => Math.min(BENCH_MAX, 1 + E.roomCount(s, 'workbay'));
  // which bench each craft is on (crafts from before benches were picked go on the first free ones)
  function benchMap(s) {
    const n = benches(s), at = Array(Math.max(n, s.crafting.length)).fill(-1), loose = [];
    s.crafting.forEach((c, i) => { if (c.b >= 0 && c.b < at.length && at[c.b] < 0) at[c.b] = i; else loose.push(i); });
    loose.forEach(i => { const f = at.indexOf(-1); if (f >= 0) at[f] = i; });
    return at; // bench -> index in s.crafting, or -1 when free
  }
  function craftCost(s) {
    const t = craftTier(s), inc = E.incomes(s);
    return { alloy: nice(Math.max(D.craft.alloyMin * (1 + t), D.craft.alloySec * inc.alloy)), parts: D.craft.parts + D.craft.partsPerTier * t };
  }
  const craftTime = s => D.craft.time * (1 + 0.5 * craftTier(s)) / (1 + 0.1 * E.roomFx(s, 'workbay'));
  function startCraft(s, rid, now = Date.now(), bench = -1) {
    const r = E.RC[rid]; if (!r || !recipeOpen(s, r) || s.crafting.length >= benches(s) || s.gear.length + s.crafting.length >= GEAR_MAX) return false;
    const c = craftCost(s); if (s.alloy < c.alloy || s.parts < c.parts) return false;
    s.alloy -= c.alloy; s.parts -= c.parts;
    const at = benchMap(s), b = at[bench] === -1 ? bench : at.indexOf(-1);
    s.crafting.push({ r: rid, start: now, end: now + craftTime(s) * 1000, tier: craftTier(s), cost: c.alloy, b });
    return true;
  }
  function rollQuality(rnd) { const tot = D.quality.reduce((t, q) => t + q.w, 0); let x = rnd() * tot; for (let i = 0; i < D.quality.length; i++) if ((x -= D.quality[i].w) < 0) return i; return 0; }
  function finishCrafts(s, now = Date.now(), rnd = Math.random) {
    const done = [];
    s.crafting = s.crafting.filter(c => {
      if (now < c.end) return true;
      const r = E.RC[c.r], q = rollQuality(rnd);
      const g = { id: s.gearId++, r: c.r, q, tier: c.tier, v: r.base * (1 + D.craft.tierBonus * c.tier) * D.quality[q].m, eq: false, cost: c.cost };
      s.gear.push(g); E.count(s, 'crafts'); if (q === 3) E.count(s, 'legend');
      done.push(g); return false;
    });
    return done;
  }
  function equip(s, gid) {
    const g = s.gear.find(x => x.id === gid); if (!g) return false;
    if (g.eq) { g.eq = false; E.touch(s); return true; }
    const slot = E.RC[g.r].slot, on = s.gear.filter(x => x.eq && E.RC[x.r].slot === slot);
    if (on.length >= D.gearSlots[slot].count) on.sort((a, b) => a.v - b.v)[0].eq = false;
    g.eq = true; E.touch(s); return true;
  }
  function scrapGear(s, gid) {
    const i = s.gear.findIndex(x => x.id === gid); if (i < 0) return 0;
    const back = Math.floor((s.gear[i].cost || 0) * D.craft.salvage); s.alloy += back; s.gear.splice(i, 1); E.touch(s); return back;
  }

  // ---- expeditions ----
  const expShips = s => 0; // no free ships: every expedition ship is one from Rusk at the Breaker's Yard or one built in the Shipyard (shipwright.js, fleet.js)
  // Shipyard berths: how many ships you can keep. Hangar rooms, Spare Hull, Armada and Standing Fleet each add room, never a ship,
  // up to 6 berths in all (more upgrades past that add nothing here)
  const berthsRaw = s => D.wright.berths + Math.min(3, E.roomCount(s, 'hangar')) + E.rl(s, 'e2') + (E.rs(s, 'e6') ? 2 : 0) + (s.perks.fleet ? 2 : 0);
  const berths = s => Math.min(D.wright.maxBerths, berthsRaw(s));
  const destOpen = (s, d) => d.tier <= s.reached - 1 + Math.min(2, s.galaxy);
  const pilotSpeed = s => Math.min(0.5, 0.005 * E.crewHere(s).reduce((t, c) => t + (c.role === 'pilot' ? c.lvl : 0), 0));
  const expTime = (s, d) => d.time * Math.max(0.4, (1 - 0.08 * E.rl(s, 'e1')) * 0.85 ** E.rl(s, 'e5') * (1 - pilotSpeed(s))); // at most 2.5x faster
  const expLoot = s => (1 + E.bonus(s, 'exp')) * (1 + 0.1 * E.roomFx(s, 'hangar')) * (1 + 0.4 * E.rl(s, 'e3')) * (E.rs(s, 'e6') ? 2 : 1);
  // credits and alloy grow with the square root of the loot bonus (like rare parts), so a pile of bonuses cannot outrun the drones
  const lootSoft = m => Math.sqrt(m);
  function expPreview(s, d) {
    const inc = E.incomes(s), m = expLoot(s), C = D.expCfg, L = d.loot;
    return {
      credits: L.credits ? Math.max(100 * (1 + d.tier), d.time * inc.credits * C.credSec * L.credits * lootSoft(m)) : 0,
      alloy: L.alloy ? Math.max(20 * (1 + d.tier), d.time * inc.alloy * C.alloySec * L.alloy * lootSoft(m)) : 0,
      parts: L.parts ? Math.max(1, Math.round(d.time / 600 * C.partsPer600 * (1 + d.tier) * L.parts * E.partsMult(s) * m ** 0.5)) : 0,
      relic: Math.min(1, d.relic * E.relicMult(s) * (1 + 0.5 * E.rl(s, 'e4'))), recruit: d.recruit || 0,
    };
  }
  function launch(s, did, now = Date.now()) {
    const d = D.dests.find(x => x.id === did); if (!d || !destOpen(s, d) || s.exps.length >= expShips(s) || s.exps.some(e => e.d === did)) return false;
    s.exps.push({ d: did, start: now, end: now + expTime(s, d) * 1000, loot: expPreview(s, d), inc: E.incomes(s) });
    return true;
  }
  function collect(s, i, now = Date.now(), rnd = Math.random) {
    const e = s.exps[i]; if (!e || now < e.end) return null;
    // credits and alloy were worked out from your income at launch; if it has dropped since (a warp), they shrink with it
    const now_ = E.incomes(s), k = (have, was) => (was > 0 ? Math.min(1, have / was) : 1);
    const L = { ...e.loot }; if (e.inc) { L.credits *= k(now_.credits, e.inc.credits); L.alloy *= k(now_.alloy, e.inc.alloy); }
    const out = { d: e.d, credits: L.credits, alloy: L.alloy, parts: L.parts };
    s.credits += L.credits; s.credAll += L.credits; s.alloy += L.alloy; s.parts += L.parts; s.partsEver += L.parts;
    if (rnd() < L.relic) out.relic = E.rollRelic(s, rnd);
    if (rnd() < L.recruit) { const r = makeRecruit(s, rnd); r.lvl += 2; s.recruits.unshift(r); s.recruits = s.recruits.slice(0, 6); out.recruit = r; }
    s.exps.splice(i, 1); E.count(s, 'exps');
    return out;
  }

  // ---- contracts ----
  const contractSlots = s => D.contractCfg.slots + Math.min(3, E.roomCount(s, 'trade'));
  const CKEY = { sec: c => (c.t ? 'sec_' + c.t : 'sec'), ships: () => 'ships', big: () => 'big', pods: () => 'pods', taps: () => 'taps' };
  function makeContract(s, now = Date.now(), rnd = Math.random) {
    const inc = E.incomes(s), C = D.contractCfg;
    const top = Math.min(D.ships.length - 1, 1 + Math.floor(s.at * 0.7));
    const types = [...new Set(D.ships.slice(0, (s.at === 0 && E.P(s).ships < 15 && !s.galaxy) ? 1 : top + 1).flatMap(x => x.secs))];
    const kinds = D.contractKinds.filter(k => !(k.k === 'alloy' && inc.alloy <= 0) && !(k.k === 'big' && top < 2) && !(k.k === 'scrap' && E.flows(s).kept <= 0));
    const tot = kinds.reduce((t, k) => t + k.w, 0); let x = rnd() * tot; let K = kinds[0];
    for (const k of kinds) if ((x -= k.w) < 0) { K = k; break; }
    const c = { id: now + Math.floor(rnd() * 1e6), k: K.k, end: now + (C.life[0] + rnd() * (C.life[1] - C.life[0])) * 1000 };
    if (K.k === 'alloy') c.a = nice(Math.max(20, 180 * inc.alloy));
    else if (K.k === 'scrap') { c.a = nice(Math.max(100, 200 * E.flows(s).kept)); c.p = s.at; }
    else { c.a = Math.round(K.min + rnd() * (K.max - K.min)); if (K.k === 'sec') c.t = pick(types, rnd); c.base = s.cnt[CKEY[K.k](c)] || 0; }
    const pay = (C.paySec[0] + rnd() * (C.paySec[1] - C.paySec[0])) * (1 + 0.15 * E.roomFx(s, 'trade')) * (E.rs(s, 't5') ? 2 : 1);
    c.credits = nice(Math.max(100, pay * inc.credits)) * (K.k === 'alloy' || K.k === 'scrap' ? 1.5 : 1);
    if (rnd() < C.partsChance) c.parts = 2 + 2 * (s.reached - 1);
    if (rnd() < C.relicChance) c.relic = true;
    return c;
  }
  function contractText(c) {
    const K = D.contractKinds.find(k => k.k === c.k);
    return K.n.replace('{a}', c.a).replace('{t}', c.t ? D.sections[c.t].n.toLowerCase() : '').replace('{p}', c.p !== undefined ? D.planets[c.p].n : '');
  }
  function contractProgress(s, c) {
    if (c.k === 'alloy') return Math.min(c.a, s.alloy);
    if (c.k === 'scrap') return Math.min(c.a, E.P(s, c.p) ? E.P(s, c.p).scrap : 0);
    return Math.min(c.a, (s.cnt[CKEY[c.k](c)] || 0) - c.base);
  }
  const contractReady = (s, c) => contractProgress(s, c) >= c.a;
  function contractTick(s, now = Date.now(), rnd = Math.random) {
    if (!s.feat.contracts) return null;
    const before = s.contracts.length;
    // finished counting jobs wait for you; delivery jobs and unfinished ones run out
    s.contracts = s.contracts.filter(c => now < c.end || (contractReady(s, c) && c.k !== 'alloy' && c.k !== 'scrap'));
    const expired = before - s.contracts.length;
    let added = null;
    // E.makeContract / E.contractSlots: factions.js adds who posted the job and Legend slots
    if (s.contracts.length < E.contractSlots(s) && now >= s.contractAt) { added = E.makeContract(s, now, rnd); s.contracts.push(added); s.contractAt = now + D.contractCfg.every * 1000 * (s.contracts.length < 2 ? 0.1 : 1); }
    return { expired, added };
  }
  function claimContract(s, id, rnd = Math.random) {
    const i = s.contracts.findIndex(c => c.id === id), c = s.contracts[i]; if (!c || !contractReady(s, c)) return null;
    if (c.k === 'alloy') s.alloy -= c.a;
    if (c.k === 'scrap') E.P(s, c.p).scrap -= c.a;
    s.credits += c.credits; s.credAll += c.credits;
    const out = { credits: c.credits };
    if (c.parts) { s.parts += c.parts; s.partsEver += c.parts; out.parts = c.parts; }
    if (c.relic) out.relic = E.rollRelic(s, rnd);
    s.contracts.splice(i, 1); E.count(s, 'contracts');
    return out;
  }

  // ---- daily goals ----
  const dayKey = now => { const d = new Date(now); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const prevDay = key => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1).getTime()); };
  function dailyTick(s, now = Date.now(), rnd = Math.random) {
    if (!s.feat.daily) return false;
    const today = dayKey(now), dl = s.daily;
    if (dl.day === today) return false;
    if (dl.lastFull !== prevDay(today)) dl.streak = 0;
    const pool = D.dailyPool.filter(g => !g.need || s.feat[g.need]).slice().sort(() => rnd() - .5).slice(0, D.dailyCfg.goals);
    dl.day = today; dl.goals = pool.map(g => ({ k: g.k, a: g.a, base: s.cnt[g.k] || 0, done: false }));
    E.touch(s); return true;
  }
  const dailyText = g => D.dailyPool.find(x => x.k === g.k).n.replace('{a}', g.a);
  const dailyProgress = (s, g) => Math.min(g.a, (s.cnt[g.k] || 0) - g.base);
  const dailyPay = s => ({ credits: nice(Math.max(200, D.dailyCfg.paySec * E.incomes(s).credits)), parts: 3 + 2 * (s.reached - 1) });
  function claimDaily(s, i, now = Date.now(), rnd = Math.random) {
    const g = s.daily.goals[i]; if (!g || g.done || dailyProgress(s, g) < g.a) return null;
    const pay = dailyPay(s); g.done = true;
    s.credits += pay.credits; s.credAll += pay.credits; s.parts += pay.parts; s.partsEver += pay.parts;
    const out = { ...pay };
    if (s.daily.goals.every(x => x.done)) { s.daily.streak++; s.daily.lastFull = s.daily.day; out.crate = E.rollRelic(s, rnd); out.streak = s.daily.streak; E.touch(s); }
    return out;
  }

  // ---- market: prices drift on slow waves, the same for everyone at the same moment ----
  const WAVES = { alloy: [1.3, 4.1, 0.7], parts: [2.9, 0.3, 5.2], scrap: [0.6, 2.2, 3.7] };
  function priceIdx(key, now = Date.now()) {
    const t = now / 1000, [a, b, c] = WAVES[key];
    return Math.max(0.45, Math.min(1.8, 1 + 0.32 * Math.sin(t / 431 + a) + 0.18 * Math.sin(t / 97 + b) + 0.08 * Math.sin(t / 23 + c)));
  }
  function basePrice(s, key) {
    if (key === 'alloy') return D.market.alloyBase * E.creditsPerScrap(s);
    if (key === 'parts') return Math.max(D.market.partsMin, D.market.partsSec * E.incomes(s).credits);
    return E.creditsPerScrap(s); // kept scrap from this station
  }
  const fee = s => (E.rs(s, 't5') ? 0 : D.market.fee);
  const price = (s, key, buy, now = Date.now()) => basePrice(s, key) * priceIdx(key, now) * (buy ? 1 + fee(s) : 1 - fee(s));
  // what you buy at the market can't be sold back there (or at another station): otherwise buying in the dip, or at a
  // station with poor prices, and selling it again made credits from nothing. Earned alloy, parts and scrap sell freely.
  const heldKey = (s, key) => key === 'scrap' ? 'scrap' + s.at : key;
  const mkHave = (s, key) => key === 'scrap' ? E.P(s).scrap : s[key];
  function held(s, key) { const h = s.mkHeld || (s.mkHeld = {}), k = heldKey(s, key); return Math.min(h[k] || 0, mkHave(s, key)); }
  const sellable = (s, key) => Math.max(0, mkHave(s, key) - held(s, key));
  // once bought alloy, parts or scrap is spent, it no longer holds back what you earn later
  function marketTick(s) {
    const h = s.mkHeld; if (!h) return;
    for (const k in h) { const have = k.startsWith('scrap') ? (s.planets[+k.slice(5)] || {}).scrap || 0 : s[k] || 0; if (h[k] > have) h[k] = have; if (!(h[k] > 0)) delete h[k]; }
  }
  function trade(s, key, amount, buy, now = Date.now()) {
    amount = key === 'parts' ? Math.floor(amount) : amount; if (amount <= 0) return false;
    const pr = price(s, key, buy, now), have = sellable(s, key);
    if (buy) { const c = pr * amount; if (s.credits < c) return false; s.credits -= c; if (key === 'scrap') E.P(s).scrap += amount; else s[key] += amount; const h = s.mkHeld || (s.mkHeld = {}), k = heldKey(s, key); h[k] = (h[k] || 0) + amount; }
    else { if (have < amount * (1 - 1e-9)) return false; amount = Math.min(amount, have); if (key === 'scrap') E.P(s).scrap -= amount; else s[key] -= amount; const g = pr * amount; s.credits += g; s.credAll += g; }
    E.count(s, 'trades'); return true;
  }
  const history = (key, now = Date.now(), n = 48, step = 30) => Array.from({ length: n }, (_, i) => priceIdx(key, now - (n - 1 - i) * step * 1000));

  // ---- boss wrecks ----
  function bossTick(s, now = Date.now(), rnd = Math.random) {
    if (!s.feat.boss) return null;
    const sh = E.P(s).ship;
    if (sh && sh.boss !== undefined) return E.bossGone(s, now) ? 'gone' : null;
    if (!s.bossAt) { s.bossAt = now + E.bossGap(s, rnd) * 1000 * 0.4; return null; }
    if (now >= s.bossAt && sh) { E.spawnBoss(s, now, rnd); s.bossAt = now + E.bossGap(s, rnd) * 1000; return 'spawn'; }
    return null;
  }

  const SYS = { OPEN, checkFeatures, roomOpen, buildRoom, upgradeRoom, clearRoom, openDeck,
    makeRecruit, refreshRecruits, shuttleOffer, sendShuttle, shuttleTick, hireCost, hire, dismiss, xpRate, crewTick,
    GEAR_MAX, BENCH_MAX, craftTier, recipeOpen, benches, benchMap, craftCost, craftTime, startCraft, finishCrafts, equip, scrapGear,
    expShips, berths, destOpen, expTime, expLoot, expPreview, launch, collect,
    contractSlots, makeContract, contractText, contractProgress, contractReady, contractTick, claimContract,
    dayKey, dailyTick, dailyText, dailyProgress, dailyPay, claimDaily,
    priceIdx, basePrice, fee, price, trade, held, sellable, marketTick, history, bossTick };
  Object.assign(E, SYS);
  if (typeof module !== 'undefined') module.exports = E;
})(this);
