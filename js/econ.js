// Scrapyard Orbit - game maths. Pure functions over the state, shared by the game and tools/sim.js.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const H = Object.fromEntries(D.helpers.map(h => [h.id, h]));
  const M = Object.fromEntries(D.modules.map(m => [m.id, m]));
  const U = Object.fromEntries(D.upgrades.map(u => [u.id, u]));
  const GROW = 1.15;

  function fresh() {
    return {
      v: 1, scrap: 0, credits: 0, alloy: 0,
      scrapAll: 0, credAll: 0, scrapEver: 0,
      taps: 0, tapsEver: 0, own: {}, ups: {}, mods: {}, perks: {}, ach: {},
      charts: 0, chartsEver: 0, jumps: 0,
      wrecks: 0, wrecksEver: 0, wreckHp: D.start.wreckHp, wreckMax: D.start.wreckHp, wreckSeed: 1,
      pods: 0, buffs: [], sellShare: D.start.sellShare, last: Date.now(), created: Date.now(), seen: {},
    };
  }

  const own = (s, id) => s.own[id] || 0;
  const lv = (s, id) => s.mods[id] || 0;
  const buff = (s, key) => s.buffs.reduce((m, b) => (b[key] ? m * b[key] : m), 1);

  function helperCost(id, owned, n = 1) {
    const c = H[id].cost * GROW ** owned;
    return c * (GROW ** n - 1) / (GROW - 1);
  }
  function maxBuy(id, owned, credits) {
    const c = H[id].cost * GROW ** owned;
    return Math.max(0, Math.floor(Math.log(credits * (GROW - 1) / c + 1) / Math.log(GROW)));
  }
  const helperMult = (s, id) => 2 ** D.upgrades.filter(u => u.kind === 'helper' && u.target === id && s.ups[u.id]).length;
  const chartBonus = s => (s.perks.charts ? 0.08 : D.jump.chartBonus);

  function prodMult(s) {
    return (1 + 0.25 * lv(s, 'solar')) * (1 + 0.1 * lv(s, 'scanner')) * 1.5 ** lv(s, 'beacon')
      * (1 + chartBonus(s) * s.charts) * (1 + 0.01 * Object.keys(s.ach).length) * buff(s, 'mult');
  }
  const helperRate = (s, id) => H[id].rate * helperMult(s, id) * prodMult(s);
  const scrapPerSec = s => D.helpers.reduce((t, h) => t + own(s, h.id) * helperRate(s, h.id), 0);
  const creditsPerScrap = s => D.start.creditsPerScrap * 1.5 ** D.upgrades.filter(u => u.kind === 'sell' && s.ups[u.id]).length * (1 + 0.3 * lv(s, 'fab'));
  const foundryShare = s => Math.min(0.5, 0.04 * lv(s, 'foundry'));

  function tapPower(s) {
    let flat = D.start.tap, pct = 0.02 * lv(s, 'hab');
    D.upgrades.forEach(u => { if (u.kind === 'tap' && s.ups[u.id]) { flat += u.flat; pct += u.pct; } });
    return (flat + pct * scrapPerSec(s)) * buff(s, 'tap');
  }

  // Every scrap gained is split: a share is sold for credits, the rest is kept (some of that melted to alloy).
  function gain(s, amount) {
    const sold = amount * s.sellShare, kept = amount - sold, melt = kept * foundryShare(s);
    const cr = sold * creditsPerScrap(s);
    s.credits += cr; s.credAll += cr;
    s.alloy += melt * D.start.alloyPerScrap;
    s.scrap += kept - melt;
    s.scrapAll += amount; s.scrapEver += amount;
  }
  // per-second flows, for display
  function flows(s) {
    const sps = scrapPerSec(s), sold = sps * s.sellShare, kept = sps - sold, melt = kept * foundryShare(s);
    return { sps, credits: sold * creditsPerScrap(s), kept: kept - melt, alloy: melt * D.start.alloyPerScrap };
  }

  function tick(s, dt, now = Date.now()) {
    s.buffs = s.buffs.filter(b => b.until > now);
    gain(s, scrapPerSec(s) * dt);
  }

  // a wreck: tapping chips it; breaking it pays a bonus
  const wreckBonus = s => Math.max(30 * tapPower(s), 12 * scrapPerSec(s)) * 2 ** lv(s, 'scanner');
  const nextWreckHp = s => Math.round(D.start.wreckHp * (1 + Math.sqrt(s.wrecks) * 0.6));

  function moduleCost(id, level) {
    const m = M[id], k = D.moduleCostGrowth ** level, out = {};
    for (const r in m.cost) out[r] = m.cost[r] * k;
    return out;
  }
  const canPay = (s, cost) => Object.entries(cost).every(([r, v]) => (s[r] || 0) >= v);
  const pay = (s, cost) => Object.entries(cost).forEach(([r, v]) => { s[r] -= v; });

  function upgradeOpen(s, u) {
    if (s.ups[u.id]) return false;
    const n = u.need;
    if (n.own) return own(s, n.own[0]) >= n.own[1];
    if (n.taps !== undefined) return s.tapsEver >= n.taps;
    if (n.credAll !== undefined) return s.credAll >= n.credAll || s.chartsEver > 0;
    return true;
  }

  // prestige
  const chartsFor = s => lv(s, 'drive') ? Math.floor(Math.sqrt(s.scrapAll / D.jump.chartScale) * (1 + 0.1 * (lv(s, 'drive') - 1))) : 0;

  function jump(s) {
    const gainC = chartsFor(s), keep = fresh();
    for (const k of ['perks', 'ach', 'scrapEver', 'tapsEver', 'wrecksEver', 'pods', 'created', 'seen', 'sellShare', 'chartsEver']) keep[k] = s[k];
    keep.charts = s.charts + gainC; keep.chartsEver = s.chartsEver + gainC; keep.jumps = s.jumps + 1;
    if (s.perks.seed) keep.credits = 500;
    if (s.perks.wings) keep.mods.solar = 1;
    keep.wreckSeed = s.wreckSeed + 1;
    return keep;
  }

  // pod timing in seconds
  const podGap = s => (120 / (1 + 0.2 * lv(s, 'dock'))) / (s.perks.lure ? 2 : 1);
  const podPay = s => 1 + 0.5 * lv(s, 'dock');

  // achievements: each gives +1% to all drones
  const ACH = [];
  [1e2, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e15].forEach((v, i) =>
    ACH.push({ id: 'sc' + i, n: 'Scrap pile ' + (i + 1), d: 'Salvage ' + v.toExponential(0).replace('e+', 'e') + ' scrap in all', t: s => s.scrapEver >= v, v }));
  D.helpers.forEach(h => [1, 50, 100].forEach(c =>
    ACH.push({ id: h.id + 'x' + c, n: (c === 1 ? 'First ' : c + ' ') + h.n + (c === 1 ? '' : 's'), d: 'Own ' + c + ' ' + h.n, t: s => own(s, h.id) >= c, icon: h.id })));
  [[100, 'Busy thumbs'], [1000, 'Sore thumbs'], [10000, 'Thumbs of steel']].forEach(([c, n], i) =>
    ACH.push({ id: 'tap' + i, n, d: 'Tap the wreck ' + c + ' times', t: s => s.tapsEver >= c }));
  [[1, 'Cracked open'], [10, 'Hull breaker'], [100, 'Wreck wrecker'], [1000, 'Scrap legend']].forEach(([c, n], i) =>
    ACH.push({ id: 'wr' + i, n, d: 'Break ' + c + ' wreck' + (c > 1 ? 's' : ''), t: s => s.wrecksEver >= c }));
  [[1, 'Finders keepers'], [10, 'Pod collector'], [50, 'Pod hoarder']].forEach(([c, n], i) =>
    ACH.push({ id: 'pod' + i, n, d: 'Catch ' + c + ' derelict pod' + (c > 1 ? 's' : ''), t: s => s.pods >= c }));
  D.modules.forEach(m => ACH.push({ id: 'm' + m.id, n: m.n + ' online', d: 'Build the ' + m.n, t: s => lv(s, m.id) > 0, icon: m.id }));
  [[1, 'First jump'], [5, 'Frequent flyer'], [20, 'Orbit hopper']].forEach(([c, n], i) =>
    ACH.push({ id: 'j' + i, n, d: 'Jump ' + c + ' time' + (c > 1 ? 's' : ''), t: s => s.jumps >= c }));

  const E = { D, H, M, U, ACH, fresh, own, lv, buff, helperCost, maxBuy, helperMult, helperRate, prodMult, scrapPerSec, creditsPerScrap,
    foundryShare, tapPower, gain, flows, tick, wreckBonus, nextWreckHp, moduleCost, canPay, pay, upgradeOpen, chartsFor, jump, podGap, podPay };
  if (typeof module !== 'undefined') module.exports = E; else root.E = E;
})(this);
