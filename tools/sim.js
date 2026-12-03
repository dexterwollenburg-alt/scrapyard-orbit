// Pacing check: a simple greedy player. Run: node tools/sim.js [hours] [taps per second]
const E = require('../js/econ.js');
const D = E.D;
const hours = +(process.argv[2] || 6), tps = +(process.argv[3] || 3);
let s = E.fresh();
const log = [], seen = new Set();
const mark = (key, t, txt) => { if (!seen.has(key)) { seen.add(key); log.push([t, txt]); } };
const fmt = t => `${String(Math.floor(t / 3600)).padStart(2)}h ${String(Math.floor(t / 60) % 60).padStart(2, '0')}m`;

for (let t = 0; t < hours * 3600; t++) {
  // tapping (players tap less once drones do the work)
  const taps = E.scrapPerSec(s) > 50 * E.tapPower(s) ? 0.3 : tps;
  for (let i = 0; i < Math.floor(taps + (t % 10) / 10 * (taps % 1)); i++) {
    E.gain(s, E.tapPower(s)); s.taps++; s.tapsEver++;
    if (--s.wreckHp <= 0) { E.gain(s, E.wreckBonus(s)); s.wrecks++; s.wrecksEver++; s.wreckHp = s.wreckMax = E.nextWreckHp(s); }
  }
  E.tick(s, 1, 0);
  // build any module we can
  for (const m of D.modules) {
    const l = E.lv(s, m.id);
    if (s.scrapAll >= m.unlock) mark('u' + m.id, t, `${m.n} unlocks`);
    if (s.scrapAll >= m.unlock && l < m.max && E.canPay(s, E.moduleCost(m.id, l))) { E.pay(s, E.moduleCost(m.id, l)); s.mods[m.id] = l + 1; mark('b' + m.id + l, t, `${m.n} level ${l + 1}`); }
  }
  // best value credit purchase
  const sps = E.scrapPerSec(s) || 0.01, cps = E.creditsPerScrap(s);
  const opts = [];
  for (const h of D.helpers) opts.push({ cost: E.helperCost(h.id, E.own(s, h.id)), gain: E.helperRate(s, h.id), buy: () => { s.own[h.id] = E.own(s, h.id) + 1; mark('h' + h.id, t, `first ${h.n}`); } });
  for (const u of D.upgrades) if (E.upgradeOpen(s, u)) {
    let g = 0;
    if (u.kind === 'helper') g = E.own(s, u.target) * E.helperRate(s, u.target);
    if (u.kind === 'tap') g = taps * (u.flat + u.pct * sps);
    if (u.kind === 'sell') g = sps * 0.5;
    opts.push({ cost: u.cost, gain: g, buy: () => { s.ups[u.id] = 1; } });
  }
  opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost);
  for (let k = 0; k < 20 && opts.length; k++) { const o = opts[0]; if (s.credits >= o.cost) { s.credits -= o.cost; o.buy(); opts[0] = opts[0]; o.cost = Infinity; opts.sort((a, b) => b.gain / b.cost - a.gain / a.cost); } else break; }
  for (const a of E.ACH) if (!s.ach[a.id] && a.t(s)) s.ach[a.id] = 1;
  if (E.chartsFor(s) >= 1) mark('j1', t, `could jump for ${E.chartsFor(s)} charts`);
  if (E.chartsFor(s) >= 10) mark('j10', t, `could jump for 10 charts`);
  if (t % 3600 === 0 && t) log.push([t, `-- ${E.scrapPerSec(s).toExponential(2)} scrap/s, ${s.wrecks} wrecks, ${Object.keys(s.ach).length} ach`]);
}
log.forEach(([t, txt]) => console.log(fmt(t), txt));
