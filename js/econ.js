// Scrapyard Orbit - game maths. Pure functions over the state, shared by the game and tools/sim.js.
// State: global wallet (credits, alloy, rare parts) + one station per planet (its own kept scrap, drones, modules, ship).
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const H = Object.fromEntries(D.helpers.map(h => [h.id, h]));
  const M = Object.fromEntries(D.modules.map(m => [m.id, m]));
  const U = Object.fromEntries(D.upgrades.map(u => [u.id, u]));
  const R = Object.fromEntries(D.research.map(r => [r.id, r]));
  const GROW = 1.15, LAST = D.planets.length - 1;

  function newPlanet(s) {
    return { scrap: 0, scrapAll: 0, own: {}, mods: s && s.perks && s.perks.wings ? { solar: 1 } : {}, sellShare: D.start.sellShare, ship: null, ships: 0, seed: 1 };
  }
  function fresh() {
    const s = {
      v: 2, credits: 0, alloy: 0, parts: 0, credAll: 0, scrapEver: 0, galaxyScrap: 0,
      tapsEver: 0, ups: {}, research: {}, perks: {}, ach: {}, classDone: {},
      charts: 0, chartsEver: 0, galaxy: 0, warps: 0, at: 0, reached: 1, planets: [],
      shipsEver: 0, sectionsEver: 0, partsEver: 0, pods: 0, buffs: [], last: Date.now(), created: Date.now(), seen: {},
    };
    s.planets.push(newPlanet(s));
    return s;
  }

  const P = (s, p = s.at) => s.planets[p];
  const own = (s, id, p = s.at) => P(s, p).own[id] || 0;
  const ownMax = (s, id) => Math.max(...s.planets.map(pl => pl.own[id] || 0));
  const lv = (s, id, p = s.at) => P(s, p).mods[id] || 0;
  const rs = (s, id) => !!s.research[id];
  const pb = (p, key) => D.planets[p].bonus[key] || 1; // planet bonus
  const buff = (s, key) => s.buffs.reduce((m, b) => (b[key] ? m * b[key] : m), 1);
  const pRate = p => D.planetRate ** p, pCost = p => D.planetCost ** p;

  // ---- drones ----
  const costMult = (s, p) => pCost(p) * (rs(s, 'd2') ? 0.8 : 1);
  function helperCost(s, id, owned, n = 1, p = s.at) {
    const c = H[id].cost * costMult(s, p) * GROW ** owned;
    return c * (GROW ** n - 1) / (GROW - 1);
  }
  function maxBuy(s, id, owned, credits, p = s.at) {
    const c = H[id].cost * costMult(s, p) * GROW ** owned;
    return Math.max(0, Math.floor(Math.log(credits * (GROW - 1) / c + 1) / Math.log(GROW)));
  }
  const helperMult = (s, id) => 2 ** D.upgrades.filter(u => u.kind === 'helper' && u.target === id && s.ups[u.id]).length;
  const chartBonus = s => (s.perks.charts ? 0.08 : D.jump.chartBonus);
  function prodMult(s, p = s.at) {
    return pRate(p) * (1 + 0.25 * lv(s, 'solar', p)) * (1 + 0.1 * lv(s, 'scanner', p)) * 1.5 ** lv(s, 'beacon', p) * (1 + 0.1 * lv(s, 'drive', p))
      * (1 + chartBonus(s) * s.charts) * (1 + 0.01 * Object.keys(s.ach).length) * buff(s, 'mult')
      * (rs(s, 'd1') ? 1.5 : 1) * (rs(s, 'd3') ? 2 : 1) * (rs(s, 'd4') ? 3 : 1) * (rs(s, 'f4') ? 1 + Math.min(1, 0.01 * s.shipsEver) : 1);
  }
  const helperRate = (s, id, p = s.at) => H[id].rate * helperMult(s, id) * prodMult(s, p);
  const scrapPerSec = (s, p = s.at) => D.helpers.reduce((t, h) => t + own(s, h.id, p) * helperRate(s, h.id, p), 0);
  const totalPerSec = s => s.planets.reduce((t, _, p) => t + scrapPerSec(s, p), 0);
  const creditsPerScrap = (s, p = s.at) => D.start.creditsPerScrap * 1.5 ** D.upgrades.filter(u => u.kind === 'sell' && s.ups[u.id]).length
    * (1 + 0.3 * lv(s, 'fab', p)) * (rs(s, 't1') ? 1.5 : 1) * (rs(s, 't4') ? 3 : 1);
  const foundryShare = (s, p = s.at) => Math.min(0.5, 0.04 * lv(s, 'foundry', p));
  const alloyMult = (s, p = s.at) => D.start.alloyPerScrap * pb(p, 'alloy') * (rs(s, 't2') ? 2 : 1);

  function tapPower(s) {
    let flat = D.start.tap, pct = 0.02 * lv(s, 'hab');
    D.upgrades.forEach(u => { if (u.kind === 'tap' && s.ups[u.id]) { flat += u.flat; pct += u.pct; } });
    return (flat * pRate(s.at) ** 0.5 + pct * scrapPerSec(s)) * buff(s, 'tap');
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
  function tick(s, dt, now = Date.now()) {
    s.buffs = s.buffs.filter(b => b.until > now);
    s.planets.forEach((_, p) => gain(s, scrapPerSec(s, p) * dt, p));
  }

  // ---- ships and sections ----
  function shipClass(s, p, rnd) {
    const pl = P(s, p);
    if (p === 0 && pl.ships < 15 && !s.galaxy) return 0;
    const top = Math.min(D.ships.length - 1, p + 1 + (rs(s, 'f3') ? 1 : 0) + Math.min(1, s.galaxy));
    const w = Array.from({ length: top + 1 }, (_, k) => (k + 1) ** 1.6), tot = w.reduce((a, b) => a + b);
    let r = rnd() * tot; for (let k = 0; k <= top; k++) if ((r -= w[k]) < 0) return k;
    return top;
  }
  function newShip(s, p = s.at, rnd = Math.random) {
    const pl = P(s, p), cls = shipClass(s, p, rnd), C = D.ships[cls];
    const base = D.start.wreckHp * (1 + Math.sqrt(pl.ships) * 0.6) * (rs(s, 'f1') ? 0.75 : 1) * (cls ? 0.6 + cls * 0.1 : 1);
    pl.seed++;
    const gold = lv(s, 'beacon', p) > 0 && rnd() < 0.08 + 0.02 * lv(s, 'beacon', p);
    pl.ship = { cls, seed: pl.seed, gold, secs: C.secs.map(t => { const hp = Math.max(4, Math.round(base * (t === 'reactor' || t === 'bridge' ? 1.3 : 1))); return { t, hp, max: hp }; }) };
    return pl.ship;
  }
  const sectionValue = (s, p = s.at) => Math.max(30 * tapPower(s), 12 * scrapPerSec(s, p)) * 2 ** lv(s, 'scanner', p) * (rs(s, 'c3') ? 2 : 1) * pb(p, 'section') * (P(s, p).ship && P(s, p).ship.gold ? 5 : 1);
  const partsMult = (s, p = s.at) => (rs(s, 'f2') ? 2 : 1) * (s.perks.cargo ? 2 : 1) * pb(p, 'parts') * (1 + s.galaxy);
  const cutDamage = s => (rs(s, 'c1') ? 2 : 1);
  const autoCutRate = s => (rs(s, 'c2') ? (rs(s, 'c4') ? 3 : 1) : 0);

  // cut a section; returns what it paid when it breaks off (and whether the whole ship is done)
  function cut(s, i, dmg = cutDamage(s), p = s.at) {
    const pl = P(s, p), sh = pl.ship; if (!sh) return null;
    const sec = sh.secs[i]; if (!sec || sec.hp <= 0) return null;
    sec.hp = Math.max(0, sec.hp - dmg);
    if (sec.hp > 0) return { hit: true };
    const v = sectionValue(s, p), out = { broke: sec.t, scrap: 0, credits: 0, alloy: 0, parts: 0 };
    const cls = sh.cls;
    if (sec.t === 'hull') out.scrap = v;
    if (sec.t === 'cargo') out.credits = v * creditsPerScrap(s, p);
    if (sec.t === 'engine') { out.alloy = v * alloyMult(s, p) * 4; out.scrap = v * 0.3; }
    if (sec.t === 'turret') { out.alloy = v * alloyMult(s, p) * 2; out.scrap = v * 0.5; }
    if (sec.t === 'reactor') { out.parts = Math.round((cls + 1) * partsMult(s, p)); out.scrap = v * 0.5; }
    if (sec.t === 'bridge') { out.parts = Math.round(Math.ceil(cls / 2) * partsMult(s, p)); out.scrap = v * 0.8; }
    if (out.scrap) gain(s, out.scrap, p);
    s.credits += out.credits; s.credAll += out.credits; s.alloy += out.alloy; s.parts += out.parts; s.partsEver += out.parts;
    s.sectionsEver++;
    if (sh.secs.every(x => x.hp <= 0)) {
      out.done = true; out.bonus = v * sh.secs.length * (rs(s, 'c4') ? 3 : 1) * (cls ? 1 : 0.4);
      gain(s, out.bonus, p);
      pl.ships++; s.shipsEver++; s.classDone[D.ships[cls].id] = (s.classDone[D.ships[cls].id] || 0) + 1;
      pl.ship = null;
    }
    return out;
  }

  // ---- station modules ----
  function moduleCost(s, id, level, p = s.at) {
    const m = M[id], k = D.moduleCostGrowth ** level * pRate(p), out = {};
    for (const r in m.cost) out[r] = m.cost[r] * k;
    return out;
  }
  const moduleUnlocked = (s, id, p = s.at) => P(s, p).scrapAll >= M[id].unlock * pRate(p);
  const wallet = (s, r, p = s.at) => (r === 'scrap' ? P(s, p).scrap : s[r] || 0);
  const canPay = (s, cost, p = s.at) => Object.entries(cost).every(([r, v]) => wallet(s, r, p) >= v);
  const pay = (s, cost, p = s.at) => Object.entries(cost).forEach(([r, v]) => { if (r === 'scrap') P(s, p).scrap -= v; else s[r] -= v; });

  function upgradeOpen(s, u) {
    if (s.ups[u.id]) return false;
    const n = u.need;
    if (n.own) return ownMax(s, n.own[0]) >= n.own[1];
    if (n.taps !== undefined) return s.tapsEver >= n.taps;
    if (n.credAll !== undefined) return s.credAll >= n.credAll || s.chartsEver > 0;
    return true;
  }
  function researchOpen(s, r) {
    if (s.research[r.id]) return false;
    const br = D.research.filter(x => x.br === r.br), i = br.indexOf(r);
    return i === 0 || !!s.research[br[i - 1].id];
  }

  // ---- travel and warp ----
  const canTravel = s => s.reached <= LAST && lv(s, 'drive', s.reached - 1) > 0;
  function travelNew(s) { if (!canTravel(s)) return false; s.planets.push(newPlanet(s)); s.reached++; s.at = s.reached - 1; return true; }
  const canWarp = s => s.reached > LAST && lv(s, 'drive', LAST) > 0;
  const chartsPotential = s => Math.max(0, Math.floor(D.jump.chartPerDecade * (Math.log10(s.galaxyScrap + 1) - D.jump.chartFrom)));
  const chartsFor = s => (canWarp(s) ? chartsPotential(s) : 0);
  function warp(s) {
    const g = chartsFor(s), keep = fresh();
    for (const k of ['perks', 'ach', 'scrapEver', 'tapsEver', 'pods', 'created', 'seen', 'chartsEver', 'shipsEver', 'sectionsEver', 'partsEver', 'classDone']) keep[k] = s[k];
    keep.charts = s.charts + g; keep.chartsEver = s.chartsEver + g; keep.galaxy = s.galaxy + 1; keep.warps = s.warps + 1;
    if (s.perks.seed) { keep.credits = 500; keep.parts = 5; }
    keep.planets = [newPlanet(keep)];
    return keep;
  }

  // pods (seconds between them)
  const podGap = s => (120 / (1 + 0.2 * lv(s, 'dock'))) / (s.perks.lure ? 2 : 1) / (rs(s, 't3') ? 2 : 1) / pb(s.at, 'pods');
  const podPay = s => (1 + 0.5 * lv(s, 'dock')) * (rs(s, 't3') ? 2 : 1);
  const galaxyName = g => D.galaxies[g % D.galaxies.length] + (g >= D.galaxies.length ? ' ' + (Math.floor(g / D.galaxies.length) + 1) : '');

  // ---- achievements: each gives +1% to all drones ----
  const ACH = [];
  [1e2, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e15, 1e18, 1e21].forEach((v, i) =>
    ACH.push({ id: 'sc' + i, n: 'Scrap pile ' + (i + 1), d: 'Salvage ' + v.toExponential(0).replace('e+', 'e') + ' scrap in all', t: s => s.scrapEver >= v }));
  D.helpers.forEach(h => [1, 50, 100].forEach(c =>
    ACH.push({ id: h.id + 'x' + c, n: (c === 1 ? 'First ' : c + ' ') + h.n + (c === 1 ? '' : 's'), d: 'Own ' + c + ' ' + h.n + ' at one station', t: s => ownMax(s, h.id) >= c, icon: 'spr:' + h.id })));
  [[100, 'Busy thumbs'], [1000, 'Sore thumbs'], [10000, 'Thumbs of steel']].forEach(([c, n], i) =>
    ACH.push({ id: 'tap' + i, n, d: 'Cut ships ' + c + ' times', t: s => s.tapsEver >= c, icon: 'spr:glove' }));
  [[1, 'Cracked open'], [10, 'Hull breaker'], [100, 'Ship wrecker'], [1000, 'Scrap legend']].forEach(([c, n], i) =>
    ACH.push({ id: 'wr' + i, n, d: 'Finish ' + c + ' ship' + (c > 1 ? 's' : ''), t: s => s.shipsEver >= c, icon: 'spr:scrap' }));
  D.ships.slice(1).forEach(c => ACH.push({ id: 'cls' + c.id, n: c.n + ' down', d: 'Scrap a whole ' + c.n, t: s => (s.classDone[c.id] || 0) > 0, icon: 'ship:' + c.id }));
  [[1, 'Finders keepers'], [10, 'Pod collector'], [50, 'Pod hoarder']].forEach(([c, n], i) =>
    ACH.push({ id: 'pod' + i, n, d: 'Catch ' + c + ' derelict pod' + (c > 1 ? 's' : ''), t: s => s.pods >= c, icon: 'spr:pod' }));
  D.modules.forEach(m => ACH.push({ id: 'm' + m.id, n: m.n + ' online', d: 'Build the ' + m.n, t: s => s.planets.some((_, p) => lv(s, m.id, p) > 0), icon: 'mod:' + m.id }));
  D.planets.slice(1).forEach((pl, i) => ACH.push({ id: 'pl' + pl.id, n: 'Welcome to ' + pl.n, d: 'Reach ' + pl.n, t: s => s.reached >= i + 2 || s.warps > 0, icon: 'planet:' + (i + 1) }));
  [[1, 'First research'], [8, 'Lab rat'], [16, 'Mad scientist']].forEach(([c, n], i) =>
    ACH.push({ id: 'rs' + i, n, d: 'Finish ' + c + ' research project' + (c > 1 ? 's' : '') + ' in one galaxy', t: s => Object.keys(s.research).length >= c, icon: 'spr:flask' }));
  [[1, 'First warp'], [5, 'Galaxy hopper'], [20, 'Universe tourist']].forEach(([c, n], i) =>
    ACH.push({ id: 'j' + i, n, d: 'Warp ' + c + ' time' + (c > 1 ? 's' : ''), t: s => s.warps >= c, icon: 'spr:chart' }));

  const E = { D, H, M, U, R, ACH, LAST, fresh, newPlanet, P, own, ownMax, lv, rs, pb, buff, pRate, pCost, helperCost, maxBuy, helperMult, helperRate, prodMult,
    scrapPerSec, totalPerSec, creditsPerScrap, foundryShare, alloyMult, tapPower, gain, flows, tick, shipClass, newShip, sectionValue, partsMult, cutDamage,
    autoCutRate, cut, moduleCost, moduleUnlocked, wallet, canPay, pay, upgradeOpen, researchOpen, canTravel, travelNew, canWarp, chartsPotential, chartsFor, warp,
    podGap, podPay, galaxyName };
  if (typeof module !== 'undefined') module.exports = E; else root.E = E;
})(this);
