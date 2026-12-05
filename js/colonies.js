// Scrapyard Orbit - colonies: a little town on each planet. Pure rules over the state (plus the clock and a random source),
// shared by the game and tools/sim.js. Colonies are kept when you warp.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./systems.js') : root.E;
  const D = E.D, C = D.colony;
  const CB = Object.fromEntries(D.colBuildings.map(b => [b.id, b]));
  const nice = v => { if (v < 100) return Math.ceil(v); const m = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.ceil(v / m) * m; };
  const between = ([a, b], rnd) => (a + rnd() * (b - a)) * 1000;

  E.OPEN.colony = s => !!s.feat.interior && s.shipsEver >= 25;

  const cols = s => (s.colonies = s.colonies || {});
  const colony = (s, p) => cols(s)[p] || null;
  const colonyList = s => Object.keys(cols(s)).map(Number).sort((a, b) => a - b);
  const town = p => D.colonyTowns[p % D.colonyTowns.length];
  // planets you can see in the Colony tab: every one reached in this galaxy, plus any town kept from an earlier galaxy
  const colonySites = s => { const n = Math.max(s.reached, ...colonyList(s).map(p => p + 1)); return Array.from({ length: n }, (_, p) => p); };
  const canFound = (s, p) => !!s.feat.colony && !colony(s, p) && p < s.reached;

  const levels = c => c.b.reduce((t, b) => t + (b && b.t !== 'pad' ? b.l : 0), 0);
  const homes = c => C.padHomes + (c.port || 0) * D.defense.shuttle.homes + c.b.reduce((t, b) => t + (b && CB[b.t] && CB[b.t].homes ? CB[b.t].homes * b.l : 0), 0);
  const jobs = c => c.b.reduce((t, b) => t + (b && CB[b.t] ? CB[b.t].jobs * b.l : 0), 0);
  const staffed = c => { const j = jobs(c); return j ? Math.min(1, c.pop / j) : 1; };
  const working = (c, i) => !!c.b[i] && c.dmg !== i;
  const powered = (c, i) => c.b[i] && c.b[i].t !== 'sun' && [i - 1, i + 1].some(k => c.b[k] && c.b[k].t === 'sun' && working(c, k));
  const boost = c => 1 + c.b.reduce((t, b, i) => t + (b && b.t === 'cantina' && working(c, i) ? CB.cantina.boost * b.l : 0), 0);
  // how hard one building works: its level, x1.5 if powered, x staffing, x the cantina boost (0 while broken)
  const output = (c, i) => (working(c, i) ? c.b[i].l * (powered(c, i) ? C.power : 1) * staffed(c) * boost(c) : 0);
  const growGap = c => C.growSec * 1000 / (1 + (c.port || 0) * D.defense.shuttle.grow2 + c.b.reduce((t, b, i) => t + (b && b.t === 'farm' ? CB.farm.grow * output(c, i) : 0), 0));
  // the Shuttle Port (a station part, kept when you warp): its level is copied onto every town
  const portSync = s => { const lv = (s.def && s.def.shuttle) || 0; colonyList(s).forEach(p => { colony(s, p).port = lv; }); };

  // ---- deposits: fixed ore fields on each planet (the same in every galaxy, so kept towns keep theirs) ----
  // A spot on the globe is { lon, lat } in radians; lat runs from -pi/2 (top) to pi/2 (bottom).
  const unit = ({ lon, lat }) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  const arc = (a, b) => { const A = unit(a), B = unit(b); return Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))); };
  const depCache = {};
  function depositsOf(p) {
    if (depCache[p]) return depCache[p];
    let x = (p * 2654435761 + 12345) >>> 0; const rnd = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
    const kinds = town(p).dep || ['iron'], out = [], K = D.depCfg;
    for (let n = 0, tries = 0; n < K.count && tries < 500; tries++) {
      const d = { k: kinds[n % kinds.length], lon: rnd() * Math.PI * 2 - Math.PI, lat: Math.asin(rnd() * 1.7 - 0.85), rich: rnd() < K.richChance };
      if (out.some(o => arc(o, d) < K.apart)) continue;
      out.push(d); n++;
    }
    return (depCache[p] = out);
  }
  // what a town at this spot would get: the best deposit of each kind within reach
  function siteFinds(p, site) {
    const best = {};
    if (!site) return best;
    depositsOf(p).forEach(d => { if (arc(d, site) > D.depCfg.reach) return; const v = d.rich ? D.depCfg.rich : D.depCfg.normal; if (!best[d.k] || best[d.k].v < v) best[d.k] = { v, rich: d.rich }; });
    return best;
  }
  const okSite = site => site && isFinite(site.lon) && isFinite(site.lat) && Math.abs(site.lat) <= Math.PI / 2;
  // a town founded before deposits were surveyed can stake its claim once
  function claimSite(s, p, site) {
    const c = colony(s, p); if (!c || c.site || !okSite(site)) return false;
    c.site = { lon: +site.lon, lat: +site.lat }; E.touch(s); return true;
  }

  // what one town gives, as bonus fractions (0.05 = +5%)
  function townBonus(p, c) {
    const out = {}, T = town(p), add = (k, v) => { if (v) out[k] = (out[k] || 0) + v; };
    c.b.forEach((b, i) => {
      if (!b) return;
      if (b.t === 'mine') add(T.key, T.per * output(c, i));
      if (b.t === 'post') add(CB.post.key, CB.post.per * output(c, i));
    });
    const f = siteFinds(p, c.site); for (const k in f) add(D.deposits[k].key, f[k].v);
    return out;
  }
  // a town helps the station over its own planet, and any station it has a trade route to or from; the rest get nothing from it
  const colonyLinked = (s, p, here = s.at) => p === here || (s.routes || []).some(r => (r.p === p && r.q === here) || (r.p === here && r.q === p));
  function colonyBonus(s, here = s.at) {
    const out = {};
    colonyList(s).filter(p => colonyLinked(s, p, here)).forEach(p => { const b = townBonus(p, colony(s, p)); for (const k in b) out[k] = (out[k] || 0) + b[k]; });
    return out;
  }

  // ---- prices: a few minutes of your credit income, so a town costs about the same time early or late, in any galaxy ----
  const minutes = (s, sec, min) => Math.max(min, E.incomes(s).credits * sec);
  const foundCost = s => ({ credits: nice(minutes(s, C.foundSec, C.foundMin) * C.foundGrow ** colonyList(s).length) });
  const buildCost = (s, p, level = 0) => ({ credits: nice(minutes(s, C.buildSec, C.buildMin) * C.buildGrow ** levels(colony(s, p)) * (1 + level)) });

  function found(s, p, now = Date.now(), site = null) {
    if (!canFound(s, p)) return false;
    const c = foundCost(s); if (!E.canPay(s, c)) return false;
    E.pay(s, c);
    const b = new Array(C.plots).fill(null); b[0] = { t: 'pad', l: 1 };
    cols(s)[p] = { b, pop: C.startPop, next: 0, dmg: -1, made: now };
    if (okSite(site)) cols(s)[p].site = { lon: +site.lon, lat: +site.lat };
    cols(s)[p].next = now + growGap(cols(s)[p]);
    E.count(s, 'colonies'); E.touch(s); return true;
  }
  function colBuild(s, p, i, id) {
    const c = colony(s, p); if (!c || c.b[i] || !CB[id] || i < 0 || i >= C.plots) return false;
    const k = buildCost(s, p, 0); if (!E.canPay(s, k)) return false;
    E.pay(s, k); c.b[i] = { t: id, l: 1 }; E.touch(s); return true;
  }
  function colUpgrade(s, p, i) {
    const c = colony(s, p), b = c && c.b[i]; if (!b || b.t === 'pad' || b.l >= C.maxLevel) return false;
    const k = buildCost(s, p, b.l); if (!E.canPay(s, k)) return false;
    E.pay(s, k); b.l++; E.touch(s); return true;
  }
  function colClear(s, p, i) {
    const c = colony(s, p); if (!c || !c.b[i] || c.b[i].t === 'pad') return false;
    c.b[i] = null; if (c.dmg === i) c.dmg = -1; c.pop = Math.min(c.pop, homes(c)); E.touch(s); return true;
  }
  function colRepair(s, p) { const c = colony(s, p); if (!c || c.dmg < 0) return false; c.dmg = -1; E.touch(s); return true; }

  // colonists move in one at a time while there are free homes (works offline too: it just catches up)
  function colonyTick(s, now = Date.now()) {
    let moved = 0; portSync(s);
    colonyList(s).forEach(p => {
      const c = colony(s, p), cap = homes(c);
      if (c.pop >= cap) { c.next = now + growGap(c); return; }
      if (!c.next) c.next = now + growGap(c);
      let n = 0; while (now >= c.next && c.pop < cap && n < 500) { c.pop++; n++; c.next += growGap(c); }
      if (c.pop >= cap) c.next = now + growGap(c);
      moved += n;
    });
    if (moved) E.touch(s);
    return moved;
  }
  // survivors (from a habitat section) settle in the town on this planet, or any town with free homes
  function settle(s, n, p = s.at) {
    const order = [p, ...colonyList(s).filter(q => q !== p)];
    for (const q of order) {
      const c = colony(s, q); if (!c) continue;
      const room = homes(c) - c.pop; if (room <= 0) continue;
      const k = Math.min(n, room); c.pop += k; E.count(s, 'settlers', k); E.touch(s); return { p: q, n: k };
    }
    return null;
  }
  // storms on the deeper planets knock one building out until you tap it to fix it
  function colonyHazard(s, now = Date.now(), rnd = Math.random) {
    if (!s.colHazAt) { s.colHazAt = now + between(C.hazardEvery, rnd); return null; }
    if (now < s.colHazAt) return null;
    s.colHazAt = now + between(C.hazardEvery, rnd);
    const at = colonyList(s).filter(p => p >= D.hazard.from && town(p).storm && colony(s, p).dmg < 0 && colony(s, p).b.some(b => b && b.t !== 'pad'));
    if (!at.length || rnd() > C.hazardChance * 0.75 ** E.rl(s, 's1')) return null;
    const p = at[Math.floor(rnd() * at.length)], c = colony(s, p), opts = c.b.map((b, i) => (b && b.t !== 'pad' ? i : -1)).filter(i => i >= 0);
    c.dmg = opts[Math.floor(rnd() * opts.length)]; E.touch(s);
    return { p, i: c.dmg };
  }
  const colonists = s => colonyList(s).reduce((t, p) => t + colony(s, p).pop, 0);

  Object.assign(E, { colonyLinked, portSync, CB, colony, colonyList, colonySites, town, canFound, colLevels: levels, homes, jobs, staffed, powered: E.powered, colPowered: powered, colBoost: boost, colOutput: output, growGap,
    townBonus, colonyBonus, depositsOf, siteFinds, claimSite, siteArc: arc, foundCost, buildCost, found, colBuild, colUpgrade, colClear, colRepair, colonyTick, settle, colonyHazard, colonists });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
