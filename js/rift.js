// Scrapyard Orbit - the Rift parts: end-game station parts for the warp to a new galaxy (a parallel universe).
// They are built only on the last planet's station (the warp leaves from there), cost minutes of credit income and are lost when you warp.
// The Rift Gate is required to warp; the Singularity Core, Rift Anchor and Echo Vault make the next galaxy better.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./defense.js') : root.E;
  const D = E.D, K = D.rift;
  const RM = Object.fromEntries(K.mods.map(m => [m.id, m]));
  const nice = v => { if (v < 100) return Math.ceil(v); const m = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.ceil(v / m) * m; };
  const mins = (s, sec) => nice(Math.max(500, E.incomes(s).credits * sec));

  const riftLv = (s, id) => (s.rift && s.rift[id]) || 0;
  const riftOpen = s => s.reached > E.LAST && s.at === E.LAST; // only on the last planet's station, the one you warp from
  const riftCost = (s, id) => ({ credits: mins(s, K[id].sec * K[id].grow ** riftLv(s, id)) });
  function riftBuild(s, id) {
    if (!RM[id] || !riftOpen(s) || riftLv(s, id) >= K[id].max) return false;
    const c = riftCost(s, id); if (!E.canPay(s, c)) return false;
    E.pay(s, c); s.rift = s.rift || {}; s.rift[id] = riftLv(s, id) + 1; E.touch(s); return true;
  }
  const gateReady = s => riftLv(s, 'gate') >= K.gate.max;

  // the warp, with the Rift parts: the gate is needed, the core adds charts, the anchor and the vault carry things over
  const canWarp0 = E.canWarp, pot0 = E.chartsPotential, warp0 = E.warp;
  const bonusCharts = s => Math.floor(pot0(s) * K.core.charts * riftLv(s, 'core'));
  E.chartsPotential = s => pot0(s) + bonusCharts(s);
  E.canWarp = s => canWarp0(s) && gateReady(s);
  E.chartsFor = s => (E.canWarp(s) ? E.chartsPotential(s) : 0);
  E.warp = s => {
    const extra = bonusCharts(s), anchor = riftLv(s, 'anchor'), vault = riftLv(s, 'vault'), research = s.research || {};
    const keep = warp0(s); // (s.rift is not kept: the parts are built again for the next warp)
    keep.charts += extra; keep.chartsEver += extra;
    if (anchor) K.anchorMods.forEach(id => { const m = keep.planets[0].mods; m[id] = Math.max(m[id] || 0, Math.min(anchor, E.M[id].max)); });
    if (vault) { const r = {}; for (const id in research) { const v = Math.floor((+research[id] || 0) * K.vault.keep * vault); if (v > 0) r[id] = v; } keep.research = r; }
    return keep;
  };

  Object.assign(E, { RIFT: RM, riftLv, riftOpen, riftCost, riftBuild, gateReady, canWarpBase: canWarp0, riftBonusCharts: bonusCharts });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
