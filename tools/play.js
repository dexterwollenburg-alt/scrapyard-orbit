// Balance check: a simulated player who plays in sessions (with the game closed in between, like a real person) and uses
// every system: drones, upgrades, modules, rooms, crew, gear, research, expeditions, contracts, daily goals, bosses, pods,
// crates, events, debris, relics, colonies, galactic trade, the shipyard, factions, salvage operations, the weekly wreck,
// the mascot, crew stories, warping and perks. It keeps a ledger of where every credit, rare part and alloy came from, and
// how big each multiplier on the drones grew, so lopsided systems show up.
// Run: node tools/play.js [profile: active|casual|idle] [days] [seed]   (add  --json  for a machine-readable summary)
const E = require('../js/trade.js');
const D = E.D;
if (process.env.UPFLAT) E.upgradeCost = (s, u) => u.cost; if (process.env.UPSQ) E.upgradeCost = (s, u) => u.cost * Math.sqrt(E.galCost(s)); if (process.env.CB) D.jump.chartBonus = +process.env.CB; if (process.env.CBP) D.jump.chartBonusPerk = +process.env.CBP; if (process.env.CL) D.costLate = +process.env.CL; if (process.env.CS) D.costSteps = process.env.CS.split(",").map(Number); if (process.env.GC) D.galaxyCost = +process.env.GC; if (process.env.OD) { const [g, d, m, o] = process.env.OD.split(',').map(Number); Object.assign(D.overdrive, { grace: g, double: d, most: m, offline: o }); } if (process.env.FS) D.frontier.sec = +process.env.FS; if (process.env.FM) D.frontier.most = +process.env.FM; if (process.env.GS) D.galaxySteps = process.env.GS.split(',').map(Number); if (process.env.RF) D.relicCfg.find = +process.env.RF; if (process.env.XC) D.expCfg.credSec = +process.env.XC; if (process.env.XA) D.expCfg.alloySec = +process.env.XA; // try another late-planet price step
const profile = process.argv[2] || 'casual', days = +(process.argv[3] || 14), seed = +(process.argv[4] || 1), JSON_OUT = process.argv.includes('--json');
const PROFILES = {
  // [hour of day the session starts, minutes long]; taps a second while playing
  active: { sessions: [[8, 60], [13, 45], [19.5, 90]], tps: 3 },
  casual: { sessions: [[8, 15], [12.5, 10], [19, 25]], tps: 2 },
  idle: { sessions: [[8, 4], [12, 3], [17, 4], [22, 3]], tps: 0.7 },
};
const PF = PROFILES[profile];
let rs = seed * 9301 + 49297; const rand = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
let NOW = new Date(2026, 0, 5, 0, 0, 0).getTime(); // a Monday
Date.now = () => NOW;
const T0 = NOW;
let s = E.fresh(); s.last = NOW; s.created = NOW;

// ---- the ledger ----
const led = { credits: {}, parts: {}, alloy: {} };
const relicFrom = {}; const relicLv = () => Object.values(s.relics).reduce((a, b) => a + b, 0);
function track(cat, fn) {
  const r0 = relicLv(), out = track_(cat, fn), d = relicLv() - r0; if (d > 0) relicFrom[cat] = (relicFrom[cat] || 0) + d; return out;
}
function track_(cat, fn) {
  const c = s.credits, p = s.partsEver, a = s.alloy, r = fn();
  // counted in seconds of income at the time (numbers grow a millionfold per planet, so raw sums only show the latest hour)
  const inc = E.incomes(s), unit = { credits: Math.max(1, inc.credits), alloy: Math.max(0.05, inc.alloy), parts: 1 };
  const add = (k, v) => { if (v > 0 && played - galStart > 900 && isFinite(v / unit[k])) led[k][cat] = (led[k][cat] || 0) + v / unit[k]; };
  add('credits', s.credits - c); add('parts', s.partsEver - p); add('alloy', s.alloy - a);
  return r;
}
const spent = {}; const spend = (k, v) => { spent[k] = (spent[k] || 0) + v; };
const ms = [], seenM = new Set();
let played = 0, galStart = 0; // galStart: when this galaxy began (the first quarter hour of each is left out of the ledger) // seconds actually playing
const mark = (k, txt) => { if (!seenM.has(k)) { seenM.add(k); ms.push({ day: (NOW - T0) / 864e5, played: played / 3600, txt }); } };
let lastBuy = 0, worstWait = 0, waits = [];

// ---- one second of play ----
const PRI = { reactor: 0, bridge: 1, cargo: 2, engine: 3, turret: 4, hull: 5 };
function cutOnce(tap, dmg) {
  const pl = E.P(s); if (!pl.ship) E.newShip(s, s.at, rand);
  const sh = E.P(s).ship, secs = sh.secs.map((x, k) => [x, k]).filter(([x]) => x.hp > 0).sort((a, b) => (PRI[a[0].t] ?? 6) - (PRI[b[0].t] ?? 6));
  if (!secs.length) { E.P(s).ship = null; return; }
  if (tap) track('taps', () => { E.gain(s, E.tapPower(s)); s.tapsEver++; E.count(s, 'taps'); });
  const r = track('sections', () => E.cut(s, secs[0][1], dmg, s.at, rand));
  if (!r || !r.broke) return;
  if (r.crate && rand() < 0.9) track('crates', () => E.openCrate(s, NOW, rand));
  if (r.broke === 'habitat' && s.feat.colony && E.colonyList(s).length && rand() < D.colony.settleChance) E.settle(s, 1 + (rand() < 0.4 ? 1 : 0));
  if (r.done) {
    if (r.boss) mark('boss', 'first boss down');
    if (sh.model && E.OWNER[sh.model]) E.uniqueRep(s, sh.model, rand);
    if (!E.P(s).ship) E.newShip(s, s.at, rand);
  }
}
let podT = 0, meteorT = 0;
function second() {
  played++;
  const n = Math.floor(PF.tps) + (rand() < PF.tps % 1 ? 1 : 0);
  for (let i = 0; i < n; i++) cutOnce(true);
  // the auto-cutter: up to 6 cuts a second are simulated one by one; past that each cut stands for several (same damage in all)
  const auto = E.autoCutRate(s) + (s.perks.auto ? 4 : 0), k = Math.floor(auto) + (rand() < auto % 1 ? 1 : 0), m = Math.min(k, 6);
  for (let i = 0; i < m; i++) cutOnce(false, E.cutDamage(s) * k / m);
  track('drones', () => E.tick(s, 1, NOW));
  const b = E.bossTick(s, NOW, rand);
  const ev = E.eventTick(s, NOW, rand); if (ev) mark('event', 'first event');
  if (E.eventOn(s, 'meteor') && ++meteorT % 1 === 0 && rand() < 0.7) track('rocks', () => { E.gain(s, E.rockValue(s, 'meteor')); E.count(s, 'meteors'); });
  const hz = E.hazardTick(s, NOW, rand);
  if (hz === 'auto' || (hz && rand() < 0.7)) track('rocks', () => { E.gain(s, E.rockValue(s, 'debris')); E.count(s, 'debris'); });
  else if (hz) E.debrisHit(s, NOW);
  podT++;
  if (podT > E.podGap(s) && s.scrapEver > 50) {
    podT = 0;
    if (rand() < 0.85) track('pods', () => {
      const tot = D.derelicts.reduce((t, d) => t + d.w, 0); let r = rand() * tot; const d = D.derelicts.find(x => (r -= x.w) < 0) || D.derelicts[0], pay = E.podPay(s);
      s.pods++; E.count(s, 'pods');
      if (d.id === 'cargo') { const c = Math.max(25, 60 * E.flows(s).credits) * pay; s.credits += c; s.credAll += c; }
      else s.buffs.push({ [d.mult ? 'mult' : 'tap']: d.mult || d.tap, until: NOW + Math.round(d.time * pay) * 1000, n: d.n });
    });
  }
  // the salvage operation: a few taps go to the hulk while it is parked
  if (E.opLive(s.op, NOW) && rand() < 0.15) track('ops', () => E.opWork(s, E.tapWork(s), NOW, rand));
}

// ---- the things the game does every second whether you watch or not (and catches up after a gap) ----
function background() {
  E.checkFeatures(s).forEach(f => mark('f' + f, 'opens: ' + f));
  E.crewTick(s, 1);
  track('ops', () => E.opTick(s, NOW, rand));
  E.petTick(s, NOW, rand);
  E.colonyTick(s, NOW);
  if (s.feat.freight) { track('trade', () => { E.mineTick(s, NOW); E.liftTick(s); E.routeTick(s, NOW); }); }
}

// ---- decisions, every few seconds while playing ----
const PLAN = ['reactor', 'bunk', 'refinery', 'hangar', 'workbay', 'science', 'trade', 'mess', 'gallery', 'reactor', 'bunk', 'storage', 'hangar', 'science', 'workbay'];
const COLPLAN = ['dome', 'mine', 'sun', 'post', 'farm', 'store', 'hub'];
// willing to pay: up to `min` minutes of credit income, and never more than half of what is in the wallet
const budget = min => Math.min(s.credits * 0.5, E.incomes(s).credits * 60 * min);
function manage() {
  // modules everywhere
  [s.at].forEach(p => D.modules.forEach(m => {
    const l = E.lv(s, m.id, p), c = E.moduleCost(s, m.id, l, p);
    if (E.moduleUnlocked(s, m.id, p) && l < m.max && E.canPay(s, c, p)) { E.pay(s, c, p); spend('modules', c.credits || 0); E.P(s, p).mods[m.id] = l + 1; lastBuy = played; }
  }));
  if (s.feat.interior) [s.at].forEach(p => { const st = s.planets[p];
    if (st.decks < D.interior.decks && E.canPay(s, E.deckCost(s, p), p)) E.openDeck(s, p);
    for (let k = 0; k < st.decks * 3; k++) if (!st.rooms[k]) { const id = PLAN.slice(k).find(x => E.roomOpen(s, x)) || 'reactor'; E.buildRoom(s, k, id, p); break; }
    st.rooms.forEach((r, k) => { if (r && r.l < 5) E.upgradeRoom(s, k, p); });
  });
  if (s.feat.crew) {
    E.refreshRecruits(s, NOW, rand);
    if (s.crew.length < E.beds(s) && s.recruits.length && E.hireCost(s) <= budget(20)) { const c = E.hireCost(s); const m = E.hire(s, s.recruits[0].id); if (m) { spend('crew', c); m.at = s.at; mark('crew', 'first crew hired'); } }
  }
  if (s.feat.workshop) {
    E.finishCrafts(s, NOW, rand).forEach(() => { const best = {}; s.gear.forEach(g => { g.eq = false; }); s.gear.slice().sort((a, b) => b.v - a.v).forEach(g => { const sl = E.RC[g.r].slot; best[sl] = best[sl] || 0; if (best[sl] < D.gearSlots[sl].count) { g.eq = true; best[sl]++; } }); E.touch(s); });
    // scrap the weakest when the storeroom is full
    if (s.gear.length >= E.GEAR_MAX - 1) { const w = s.gear.filter(g => !g.eq).sort((a, b) => a.v - b.v)[0]; if (w) E.scrapGear(s, w.id); }
    const open = D.recipes.filter(x => E.recipeOpen(s, x));
    const want = ['drones', 'tap', 'credits'].map(k => open.filter(x => x.key === k).pop()).filter(Boolean);
    for (const r of want) if (s.parts > 40) E.startCraft(s, r.id, NOW);
  }
  if (s.feat.expeditions) {
    for (let i = s.exps.length - 1; i >= 0; i--) track('expeditions', () => E.collect(s, i, NOW, rand));
    D.dests.filter(d => E.destOpen(s, d)).reverse().forEach(d => E.launch(s, d.id, NOW));
  }
  track('contracts', () => { E.contractTick(s, NOW, rand); s.contracts.slice().forEach(c => E.claimContract(s, c.id, rand)); });
  track('daily', () => { E.dailyTick(s, NOW, rand); s.daily.goals.forEach((_, i) => E.claimDaily(s, i, NOW, rand)); });
  if (s.story) track('stories', () => E.answerStory(s, 0, rand));
  if (s.feat.mascot && !E.pet(s)) { E.adopt(s, 'pup', NOW); mark('pet', 'pet adopted'); }
  if (E.pet(s) && E.pet(s).box.length) track('pet', () => { E.collectPet(s, rand); E.petPet(s, NOW); });
  if (E.opReady(s, NOW)) { E.startOp(s, NOW); mark('op', 'first salvage operation'); }
  // colonies
  if (s.feat.colony) {
    for (let p = 0; p < s.reached; p++) if (E.canFound(s, p) && E.foundCost(s).credits <= budget(30)) { spend('colonies', E.foundCost(s).credits); E.found(s, p, NOW); mark('col' + E.colonyList(s).length, 'colony #' + E.colonyList(s).length); }
    E.colonyList(s).forEach(p => {
      const c = E.colony(s, p);
      if (c.dmg >= 0) E.colRepair(s, p);
      const i = c.b.findIndex((b, k) => k > 0 && !b);
      if (i > 0) { const id = COLPLAN[i - 1]; const B = E.CB[id]; if (B && (!B.need || s.feat[B.need]) && E.buildCost(s, p).credits <= budget(15)) { spend('colonies', E.buildCost(s, p).credits); E.colBuild(s, p, i, id); } }
      // upgrade the cheapest building
      const k = c.b.map((b, j) => [b, j]).filter(([b]) => b && b.t !== 'pad' && b.l < D.colony.maxLevel).sort((a, b) => a[0].l - b[0].l)[0];
      if (k && E.buildCost(s, p, k[0].l).credits <= budget(10)) { spend('colonies', E.buildCost(s, p, k[0].l).credits); E.colUpgrade(s, p, k[1]); }
    });
  }
  // trade: routes for every free port slot, sell the hold, sell full warehouses by hand
  if (s.feat.freight) {
    E.colonyList(s).forEach(p => {
      const c = E.colony(s, p), used = E.routes(s).filter(r => r.p === p).map(r => r.g);
      if (E.routes(s).filter(r => r.p === p).length < E.routeSlots(s, p)) {
        const goods = Object.keys(c.goods || {}).filter(g => !used.includes(g)).sort((a, b) => c.goods[b] - c.goods[a]);
        const g = goods[0] || E.ownGood(p); const best = E.bestAt(s, g, NOW).filter(x => x.q !== p)[0];
        if (best && !used.includes(g)) { E.addRoute(s, p, g, best.q, NOW); mark('route', 'first trade route'); }
      }
      if (E.stock(c) >= E.storeCap(c)) track('trade', () => Object.keys(c.goods).forEach(g => { if (!E.routes(s).some(r => r.p === p && r.g === g)) E.sellTown(s, p, g, c.goods[g], NOW); }));
    });
    if (E.holdN(s) >= 10) track('trade', () => Object.keys(s.hold).forEach(g => E.sellHold(s, g, s.hold[g], NOW)));
  }
  // the shipyard
  if (s.feat.shipwright) {
    const yard = s.yard || [], f = E.frames(s).filter(x => x.open).pop();
    if (yard.length < D.wright.berths && f && E.keelCost(s, f.cls).credits <= budget(20)) { spend('shipyard', E.keelCost(s, f.cls).credits); E.layKeel(s, f.cls); mark('keel', 'first keel laid'); }
    (s.yard || []).forEach(sh => sh.secs.forEach((t, k) => { if (t) return; const best = Object.keys(D.wright.stats).filter(x => E.spare(s, x) >= E.fitCost(sh)).sort((a, b) => E.spare(s, b) - E.spare(s, a))[0]; if (best && E.fitSection(s, sh.id, k, best) === 'done') mark('built', 'first own ship finished'); }));
  }
  // research: cheapest first, then deep research
  const R = D.research.filter(r => E.researchOpen(s, r) && s.parts >= E.researchCost(s, r)).sort((a, b) => E.researchCost(s, a) - E.researchCost(s, b))[0];
  if (R) { s.parts -= E.researchCost(s, R); s.research[R.id] = E.rl(s, R.id) + 1; E.touch(s); }
  if (E.deepOpen(s) && s.parts >= E.deepCost(s) * 2) { s.parts -= E.deepCost(s); s.deep++; }
  // drones and upgrades: best value first
  const opts = [];
  [s.at].forEach(p => D.helpers.forEach(h => opts.push({ cost: E.helperCost(s, h.id, E.own(s, h.id, p), 1, p), gain: E.helperRate(s, h.id, p) * E.creditsPerScrap(s, p), buy: () => { E.P(s, p).own[h.id] = E.own(s, h.id, p) + 1; } })));
  const sps = E.totalPerSec(s);
  for (const u of D.upgrades) if (E.upgradeOpen(s, u)) {
    let g = 0;
    if (u.kind === 'helper') g = s.planets.reduce((a, _, p) => a + E.own(s, u.target, p) * E.helperRate(s, u.target, p) * E.creditsPerScrap(s, p), 0);
    if (u.kind === 'tap') g = PF.tps * (u.flat + u.pct * sps);
    if (u.kind === 'sell') g = sps * 0.25;
    if (u.kind === 'tapx') g = PF.tps * E.tapPower(s);
    opts.push({ cost: E.upgradeCost(s, u), gain: g, buy: () => { s.ups[u.id] = 1; } });
  }
  opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost);
  for (let k = 0; k < 40 && opts.length; k++) { const o = opts[0]; if (s.credits >= o.cost) { s.credits -= o.cost; spend('drones', o.cost); o.buy(); lastBuy = played; o.cost = Infinity; opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost); } else break; }
  // travel and warp
  if (E.canTravel(s)) { E.travelNew(s); mark('pl' + s.at + 'g' + s.galaxy, `reach ${D.planets[s.at].n} (galaxy ${s.galaxy + 1})`); }
  if (E.canWarp(s)) {
    mark('canwarp' + s.galaxy, `can warp (galaxy ${s.galaxy + 1}) for ${E.chartsFor(s)} charts`);
    if (E.chartsFor(s) >= Math.max(8, 0.5 * s.charts)) {
      const g = E.chartsFor(s); s = E.warp(s); galStart = played; mark('warp' + s.galaxy, `warp to galaxy ${s.galaxy + 1} (+${g} charts, ${s.charts} total)`);
      for (const p of D.perks) if (!s.perks[p.id] && s.charts >= p.cost) { s.charts -= p.cost; s.perks[p.id] = 1; }
    }
  }
}

// ---- the weekly wreck: one silver-ish run the first session of each week ----
function weekly() {
  if (!s.feat.weekly) return;
  const st = E.weekState(s, NOW); if (st.clears) return;
  const run = E.newRun(s, NOW), w = E.weekWreck(run.wk); run.start = NOW - w.par[2] * 0.95 * 1000; run.end = NOW;
  track('weekly', () => E.finishRun(s, run, NOW)); mark('weekly', 'first weekly wreck');
}

// ---- away: what the game gives back when you come back ----
function away(sec) {
  const hours = (s.perks.offline ? 12 : D.start.offlineHours) + (E.roomFx ? E.roomFx(s, 'storage') : E.roomAll(s, 'storage')), used = Math.min(sec, hours * 3600), rate = s.perks.offline ? 1 : D.start.offlineRate;
  s.buffs = [];
  track('offline', () => s.planets.forEach((_, p) => E.gain(s, E.scrapPerSec(s, p) * used * rate, p))); if (E.odAdd) E.odAdd(s, sec * D.overdrive.offline);
  E.crewTick(s, sec);
  // the events and the boss wait while you are away (the game moves their timers on)
  for (const k of ['eventAt', 'bossAt', 'hazAt', 'colHazAt']) if (s[k]) s[k] = Math.max(s[k] + sec * 1000, NOW + 60e3);
}

// ---- the calendar ----
const snaps = [];
function snapshot(label) {
  const pm = factors();
  snaps.push({ label, day: +((NOW - T0) / 864e5).toFixed(2), played: +(played / 3600).toFixed(2), galaxy: s.galaxy + 1, planet: s.reached, sps: E.totalPerSec(s), credits: s.credits, parts: Math.floor(s.parts), charts: s.charts,
    research: E.researchLevels(s), deep: s.deep, crew: s.crew.length, gear: s.gear.filter(g => g.eq).length, relics: Object.values(s.relics).reduce((a, b) => a + b, 0), colonies: E.colonyList(s).length,
    pop: E.colonists(s), routes: E.routes(s).length, tradeEarned: s.tradeEarned || 0, factions: D.factions.map(f => E.rankOf(s, f.id)).join('/'), yard: (s.yard || []).filter(E.shipReady).length, pm });
}
// the drone multiplier split into its parts (log10 of each), at the current planet
function factors() {
  const p = s.planets.map((_, q) => q).sort((a, c) => E.scrapPerSec(s, c) - E.scrapPerSec(s, a))[0], b = E.bonuses(s), rb = E.relicBonus(s), cb = E.colonyBonus ? E.colonyBonus(s) : {}, fb = E.factionBonus ? E.factionBonus(s) : {};
  const gear = s.gear.filter(g => g.eq && E.RC[g.r].key === 'drones').reduce((t, g) => t + g.v, 0);
  const crew = b.drones - (rb.drones || 0) - (cb.drones || 0) - (fb.drones || 0) - gear - D.dailyCfg.streakBonus * Math.min(D.dailyCfg.streakMax, s.daily.streak || 0) - E.CODEX_SETS.filter(c => c.key === 'drones' && E.setDone(s, c)).reduce((t, c) => t + c.v, 0);
  const L = x => +Math.log10(x).toFixed(2);
  return {
    modules: L((1 + 0.25 * E.lv(s, 'solar', p)) * (1 + 0.1 * E.lv(s, 'scanner', p)) * 1.5 ** E.lv(s, 'beacon', p) * (1 + 0.1 * E.lv(s, 'drive', p))),
    charts: L(E.chartMult(s)), ach: L(1 + 0.01 * Object.keys(s.ach).length),
    research: L((1 + 0.25 * E.rl(s, 'd1')) * 1.25 ** E.rl(s, 'd3') * 1.3 ** E.rl(s, 'd4') * 1.5 ** E.rl(s, 'd5') * (1 + E.rl(s, 'f4') * Math.min(1, 0.01 * s.shipsEver))),
    deep: L(1.12 ** s.deep), rooms: L(1 + 0.15 * E.roomLv(s, 'reactor', p)), engineers: L(1 + E.engineers(s, p)),
    bonusDrones: L(1 + b.drones), relicsPart: +(rb.drones || 0).toFixed(2), colonyPart: +(cb.drones || 0).toFixed(2), gearPart: +gear.toFixed(2), crewEtc: +crew.toFixed(2),
    upgradesX: L(D.helpers.reduce((t, h) => t + E.own(s, h.id, p) * h.rate * E.helperMult(s, h.id), 0) / Math.max(1, D.helpers.reduce((t, h) => t + E.own(s, h.id, p) * h.rate, 0))),
    credPerScrap: L(E.creditsPerScrap(s, p) / D.start.creditsPerScrap),
  };
}
const totalSec = days * 86400;
let nextSnap = 0;
for (let day = 0; day < days; day++) {
  for (const [h, min] of PF.sessions) {
    const start = T0 + day * 864e5 + h * 3600e3;
    if (start > NOW) {
      const gap = (start - NOW) / 1000;
      NOW = start; away(gap); background();
    }
    weekly();
    for (let k = 0; k < min * 60; k++) {
      NOW += 1000; second(); background();
      if (k % 5 === 0) manage();
      if (k % 10 === 0) for (const a of E.ACH) if (!s.ach[a.id] && a.t(s)) s.ach[a.id] = 1;
      const w = played - lastBuy; if (w > worstWait) worstWait = w;
    }
    s.last = NOW;
  }
  if (process.env.DIAG2) { const inc = E.incomes(s), cheap = Math.min(...D.helpers.map(h => E.helperCost(s, h.id, E.own(s, h.id, s.at), 1, s.at))); console.log("DIAG2 d" + (day + 1), "g" + s.galaxy, "at" + s.at, "reached" + s.reached, "drones@at " + D.helpers.map(h => E.own(s, h.id, s.at)).join("/"), "cheap/cred " + (cheap / s.credits).toExponential(1), "cred/s " + inc.credits.toExponential(1), "sps@at " + E.scrapPerSec(s, s.at).toExponential(1), "tap " + E.tapPower(s).toExponential(1), "drive@" + (s.reached - 1) + " " + E.lv(s, "drive", s.reached - 1)); }
  if (process.env.DIAG) { const p = s.at, m = E.M.drive, l = E.lv(s, "drive", p), c = E.moduleCost(s, "drive", l, p), pl = E.P(s, p), inc = E.incomes(s); console.log("DIAG d" + (day + 1), "g" + s.galaxy, "p" + p, "drive" + l, "unl " + (pl.scrapAll / (m.unlock * E.pRate(p) * E.galCost(s))).toExponential(1), "scrap " + (pl.scrap / (c.scrap || 1)).toExponential(1), "cred " + (s.credits / (c.credits || 1)).toExponential(1), "alloy " + (s.alloy / (c.alloy || 1)).toExponential(1), "sps " + E.scrapPerSec(s, p).toExponential(1), "alloy/s " + (inc.alloy||0).toExponential(1), "share " + pl.sellShare); }
  if (day === nextSnap || day === days - 1) { snapshot('day ' + (day + 1)); nextSnap = day < 3 ? day + 1 : day + (day < 14 ? 3 : 7); }
}

// ---- report ----
const pctOf = o => { const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / t).toFixed(1)}%`).join(', '); };
const f = x => (Math.abs(x) >= 1e4 || (x && Math.abs(x) < 0.01) ? x.toExponential(2) : (+x).toFixed(1));
const dumpAt = process.argv.indexOf('--dump'); if (dumpAt > 0) { s.last = Date.now(); require('fs').writeFileSync(process.argv[dumpAt + 1], JSON.stringify(s)); }
if (JSON_OUT) { console.log(JSON.stringify({ profile, days, seed, ms, snaps, led, spent, worstWait })); process.exit(0); }
console.log(`=== ${profile}, ${days} days, seed ${seed}: played ${(played / 3600).toFixed(1)} h ===`);
console.log('\nMilestones (calendar day / hours played):');
ms.forEach(m => console.log(`  d${m.day.toFixed(1).padStart(5)} ${m.played.toFixed(1).padStart(6)}h  ${m.txt}`));
console.log('\nSnapshots:');
snaps.forEach(x => console.log(`  ${x.label.padEnd(7)} g${x.galaxy} p${x.planet} sps ${f(x.sps)} parts ${x.parts} res ${x.research}+${x.deep} crew ${x.crew} gear ${x.gear} relicLv ${x.relics} col ${x.colonies}/${x.pop}pop routes ${x.routes} trade ${f(x.tradeEarned)} fac ${x.factions} yard ${x.yard} charts ${x.charts}\n          log10 x: ${Object.entries(x.pm).map(([k, v]) => k + ' ' + v).join(', ')}`));
console.log('\nWhere credits came from: ' + pctOf(led.credits));
console.log('Where rare parts came from: ' + pctOf(led.parts));
console.log('Where alloy came from: ' + pctOf(led.alloy));
console.log('Credits spent on: ' + pctOf(spent));
console.log('Relic finds by source: ' + Object.entries(relicFrom).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '));
console.log(`Longest wait between drone/module buys while playing: ${(worstWait / 60).toFixed(1)} min`);
