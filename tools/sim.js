// Pacing check: a simple greedy player. Run: node tools/sim.js [hours] [taps per second]
const E = require('../js/econ.js');
const D = E.D;
const hours = +(process.argv[2] || 12), tps = +(process.argv[3] || 3);
let s = E.fresh();
const log = [], seen = new Set();
const mark = (key, t, txt) => { if (!seen.has(key)) { seen.add(key); log.push([t, txt]); } };
const fmt = t => `${String(Math.floor(t / 3600)).padStart(2)}h ${String(Math.floor(t / 60) % 60).padStart(2, '0')}m`;
let rnd = 1; const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
const PRI = { reactor: 0, bridge: 1, cargo: 2, engine: 3, turret: 4, hull: 5 };

for (let t = 0; t < hours * 3600; t++) {
  const pl = E.P(s);
  if (!pl.ship) { E.newShip(s, s.at, rand); }
  const taps = E.scrapPerSec(s) > 50 * E.tapPower(s) ? 0.5 : tps;
  const n = Math.floor(taps) + (rand() < taps % 1 ? 1 : 0);
  for (let i = 0; i < n + E.autoCutRate(s); i++) {
    if (!pl.ship) E.newShip(s, s.at, rand);
    const secs = pl.ship.secs.map((x, k) => [x, k]).filter(([x]) => x.hp > 0).sort((a, b) => PRI[a[0].t] - PRI[b[0].t]);
    if (i < n) { E.gain(s, E.tapPower(s)); s.tapsEver++; }
    const r = E.cut(s, secs[0][1]);
    if (r && r.done) mark('cls' + pl.ship, t, '');
  }
  E.tick(s, 1, 0);
  // build modules everywhere
  s.planets.forEach((_, p) => D.modules.forEach(m => {
    const l = E.lv(s, m.id, p);
    if (E.moduleUnlocked(s, m.id, p) && l < m.max && E.canPay(s, E.moduleCost(s, m.id, l, p), p)) { E.pay(s, E.moduleCost(s, m.id, l, p), p); E.P(s, p).mods[m.id] = l + 1; if (m.id === 'drive' && !l) mark('drive' + p, t, `Jump Drive at ${D.planets[p].n}`); }
  }));
  if (E.canTravel(s)) { E.travelNew(s); mark('pl' + s.at, t, `travel to ${D.planets[s.at].n}`); }
  // research
  D.research.filter(r => E.researchOpen(s, r) && s.parts >= r.cost).sort((a, b) => a.cost - b.cost).slice(0, 1).forEach(r => { s.parts -= r.cost; s.research[r.id] = 1; mark('r' + r.id, t, `research ${r.n}`); });
  // best value purchase across all stations
  const opts = [];
  s.planets.forEach((_, p) => D.helpers.forEach(h => opts.push({ cost: E.helperCost(s, h.id, E.own(s, h.id, p), 1, p), gain: E.helperRate(s, h.id, p) * E.creditsPerScrap(s, p), buy: () => { E.P(s, p).own[h.id] = E.own(s, h.id, p) + 1; } })));
  const sps = E.totalPerSec(s);
  for (const u of D.upgrades) if (E.upgradeOpen(s, u)) {
    let g = 0;
    if (u.kind === 'helper') g = s.planets.reduce((a, _, p) => a + E.own(s, u.target, p) * E.helperRate(s, u.target, p) * E.creditsPerScrap(s, p), 0);
    if (u.kind === 'tap') g = taps * (u.flat + u.pct * sps);
    if (u.kind === 'sell') g = sps * 0.25;
    opts.push({ cost: u.cost, gain: g, buy: () => { s.ups[u.id] = 1; } });
  }
  opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost);
  for (let k = 0; k < 30 && opts.length; k++) { const o = opts[0]; if (s.credits >= o.cost) { s.credits -= o.cost; o.buy(); o.cost = Infinity; opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost); } else break; }
  for (const a of E.ACH) if (!s.ach[a.id] && a.t(s)) s.ach[a.id] = 1;
  for (const c of D.ships) if (s.classDone[c.id]) mark('c' + c.id, t, `first ${c.n} scrapped`);
  if (E.canWarp(s)) mark('warp', t, `can warp for ${E.chartsFor(s)} charts`);
  if (t % 3600 === 0 && t) log.push([t, `-- ${E.totalPerSec(s).toExponential(2)} scrap/s, at ${D.planets[s.at].n}, ${s.shipsEver} ships, parts ${s.parts}, research ${Object.keys(s.research).length}, charts if warp ${E.chartsPotential(s)}`]);
}
log.filter(([, x]) => x).forEach(([t, txt]) => console.log(fmt(t), txt));
