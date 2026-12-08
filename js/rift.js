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
  const riftCost = (s, id) => ({ credits: mins(s, K[id].sec * K[id].grow ** riftLv(s, id) * 0.75 ** E.rl(s, 'x5')) }); // Rift Engineers: -25% a level
  function riftBuild(s, id) {
    if (!RM[id] || !riftOpen(s) || riftLv(s, id) >= K[id].max) return false;
    const c = riftCost(s, id); if (!E.canPay(s, c)) return false;
    E.pay(s, c); s.rift = s.rift || {}; s.rift[id] = riftLv(s, id) + 1; E.touch(s); return true;
  }
  const gateReady = s => riftLv(s, 'gate') >= K.gate.max;

  // the warp, with the Rift parts: the gate is needed, the others add star charts
  const canWarp0 = E.canWarp, pot0 = E.chartsPotential, warp0 = E.warp;
  // every Rift part but the gate adds star charts (the warp carries nothing else): the core and the vault a share, the anchor a few flat
  const bonusCharts = s => Math.floor(pot0(s) * (K.core.charts * riftLv(s, 'core') + K.vault.charts * riftLv(s, 'vault')) + K.anchor.charts * riftLv(s, 'anchor'));
  E.chartsPotential = s => Math.floor((pot0(s) + bonusCharts(s)) * (1 + 0.1 * E.rl(s, 'x3'))); // Chart Lens: +10% a level
  E.canWarp = s => canWarp0(s) && gateReady(s);
  E.chartsFor = s => (E.canWarp(s) ? E.chartsPotential(s) : 0);
  E.warp = s => {
    const extra = E.chartsFor(s) - pot0(s); // the Rift parts' charts and Chart Lens on top of what econ.warp gives
    const keep = warp0(s); // (s.rift is not kept: the parts are built again for the next warp)
    keep.charts += extra; keep.chartsEver += extra;
    return keep;
  };

  Object.assign(E, { RIFT: RM, riftLv, riftOpen, riftCost, riftBuild, gateReady, canWarpBase: canWarp0, riftBonusCharts: bonusCharts });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
