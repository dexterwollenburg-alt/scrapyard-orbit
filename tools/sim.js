// Pacing check: a simple greedy player. Run: node tools/sim.js [hours] [taps per second]
// It cuts ships, builds modules and rooms everywhere, hires crew, crafts gear, runs expeditions and contracts, travels as soon as it can.
const E = require('../js/trade.js');
const D = E.D;
if (process.env.PC) D.planetCost = +process.env.PC; if (process.env.PR) D.planetRate = +process.env.PR;
const hours = +(process.argv[2] || 12), tps = +(process.argv[3] || 3);
let s = E.fresh();
const log = [], seen = new Set();
const mark = (key, t, txt) => { if (!seen.has(key)) { seen.add(key); log.push([t, txt]); } };
const fmt = t => `${String(Math.floor(t / 3600)).padStart(3)}h ${String(Math.floor(t / 60) % 60).padStart(2, '0')}m`;
let rnd = 1; const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
const PRI = { reactor: 0, bridge: 1, cargo: 2, engine: 3, turret: 4, hull: 5 };
const T0 = 1.7e12; // fake clock start (ms)
// room plan: what the sim builds in each slot, in order
const PLAN = ['reactor', 'bunk', 'refinery', 'hangar', 'workbay', 'science', 'trade', 'mess', 'gallery', 'reactor', 'bunk', 'storage', 'hangar', 'science', 'workbay'];

for (let t = 0; t < hours * 3600; t++) {
  const now = T0 + t * 1000;
  const pl = E.P(s);
  if (!pl.ship) E.newShip(s, s.at, rand);
  const taps = tps;
  const n = Math.floor(taps) + (rand() < taps % 1 ? 1 : 0);
  for (let i = 0; i < n + E.autoCutRate(s); i++) {
    if (!pl.ship) E.newShip(s, s.at, rand);
    const sh = E.P(s).ship;
    const secs = sh.secs.map((x, k) => [x, k]).filter(([x]) => x.hp > 0).sort((a, b) => PRI[a[0].t] - PRI[b[0].t]);
    if (i < n) { E.gain(s, E.tapPower(s)); s.tapsEver++; E.count(s, 'taps'); }
    const r = E.cut(s, secs[0][1], undefined, s.at, rand);
    if (r && r.boss) mark('boss', t, `first boss down (${r.boss})`);
  }
  E.tick(s, 1, now);
  E.bossTick(s, now, rand);
  if (t % 5 === 0) {
    E.checkFeatures(s).forEach(f => mark('f' + f, t, `opens: ${f}`));
    // build modules everywhere
    s.planets.forEach((_, p) => D.modules.forEach(m => {
      const l = E.lv(s, m.id, p);
      if (E.moduleUnlocked(s, m.id, p) && l < m.max && E.canPay(s, E.moduleCost(s, m.id, l, p), p)) { E.pay(s, E.moduleCost(s, m.id, l, p), p); E.P(s, p).mods[m.id] = l + 1; if (m.id === 'drive' && !l) mark('drive' + p, t, `Jump Drive at ${D.planets[p].n}`); }
    }));
    // rooms: open decks, fill slots by plan, then level them
    if (s.feat.interior) s.planets.forEach((st, p) => {
      if (E.canPay(s, E.deckCost(s, p), p) && st.decks < D.interior.decks) E.openDeck(s, p);
      for (let k = 0; k < st.decks * 3; k++) if (!st.rooms[k]) { const id = PLAN.slice(k).find(x => E.roomOpen(s, x)) || 'reactor'; E.buildRoom(s, k, id, p); break; }
      st.rooms.forEach((r, k) => { if (r && r.l < 5) E.upgradeRoom(s, k, p); });
    });
    // crew
    if (s.feat.crew) { E.refreshRecruits(s, now, rand); if (s.crew.length < E.beds(s) && s.recruits.length) { const m = E.hire(s, s.recruits[0].id); if (m) { m.at = s.at; mark('crew', t, 'first crew hired'); } } }
    E.crewTick(s, 5);
    // workshop
    if (s.feat.workshop) {
      E.finishCrafts(s, now, rand).forEach(() => { const best = {}; s.gear.forEach(g => { g.eq = false; }); s.gear.slice().sort((a, b) => b.v - a.v).forEach(g => { const sl = E.RC[g.r].slot; best[sl] = (best[sl] || 0); if (best[sl] < D.gearSlots[sl].count) { g.eq = true; best[sl]++; } }); E.touch(s); });
      const r = D.recipes.filter(x => E.recipeOpen(s, x) && x.key === 'drones').pop(); if (r && s.parts > 200) E.startCraft(s, r.id, now);
    }
    // expeditions
    if (s.feat.expeditions) {
      for (let i = s.exps.length - 1; i >= 0; i--) E.collect(s, i, now, rand);
      D.dests.filter(d => E.destOpen(s, d)).reverse().forEach(d => E.launch(s, d.id, now));
    }
    // contracts and daily
    E.contractTick(s, now, rand); s.contracts.slice().forEach(c => E.claimContract(s, c.id, rand));
    E.dailyTick(s, now, rand); s.daily.goals.forEach((_, i) => E.claimDaily(s, i, now, rand));
  }
  if (E.canTravel(s)) { E.travelNew(s); mark('pl' + s.at, t, `travel to ${D.planets[s.at].n}`); }
  // research: cheapest first, then deep research
  if (t % 5 === 0) {
    D.research.filter(r => E.researchOpen(s, r) && s.parts >= E.researchCost(s, r)).sort((a, b) => E.researchCost(s, a) - E.researchCost(s, b)).slice(0, 1).forEach(r => { s.parts -= E.researchCost(s, r); s.research[r.id] = E.rl(s, r.id) + 1; E.touch(s); mark('r' + r.id, t, `research ${r.n}`); });
    if (E.deepOpen(s) && s.parts >= E.deepCost(s) * 2) { s.parts -= E.deepCost(s); s.deep++; }
  }
  // best value purchase across all stations
  if (t % 2 === 0) {
    const opts = [];
    s.planets.forEach((_, p) => D.helpers.forEach(h => opts.push({ cost: E.helperCost(s, h.id, E.own(s, h.id, p), 1, p), gain: E.helperRate(s, h.id, p) * E.creditsPerScrap(s, p), buy: () => { E.P(s, p).own[h.id] = E.own(s, h.id, p) + 1; } })));
    const sps = E.totalPerSec(s);
    for (const u of D.upgrades) if (E.upgradeOpen(s, u)) {
      let g = 0;
      if (u.kind === 'helper') g = s.planets.reduce((a, _, p) => a + E.own(s, u.target, p) * E.helperRate(s, u.target, p) * E.creditsPerScrap(s, p), 0);
      if (u.kind === 'tap') g = taps * (u.flat + u.pct * sps);
      if (u.kind === 'sell') g = sps * 0.25;
      opts.push({ cost: E.upgradeCost(s, u), gain: g, buy: () => { s.ups[u.id] = 1; } });
    }
    opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost);
    for (let k = 0; k < 30 && opts.length; k++) { const o = opts[0]; if (s.credits >= o.cost) { s.credits -= o.cost; o.buy(); o.cost = Infinity; opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost); } else break; }
  }
  if (t % 10 === 0) for (const a of E.ACH) if (!s.ach[a.id] && a.t(s)) s.ach[a.id] = 1;
  for (const c of D.ships) if (s.classDone[c.id]) mark('c' + c.id, t, `first ${c.n} scrapped`);
  if (E.canWarp(s)) { mark('warp', t, `can warp for ${E.chartsFor(s)} charts`); }
  if (t % 7200 === 0 && t) log.push([t, `-- ${E.totalPerSec(s).toExponential(2)} scrap/s, at ${D.planets[s.at].n}, ${s.shipsEver} ships, parts ${Math.floor(s.parts)}, research ${E.researchLevels(s)}+${s.deep}, crew ${s.crew.length}, gear ${s.gear.length}, relics ${Object.keys(s.relics).length}, bosses ${s.cnt.bosses || 0}, charts if warp ${E.chartsPotential(s)}`]);
}
log.filter(([, x]) => x).forEach(([t, txt]) => console.log(fmt(t), txt));
