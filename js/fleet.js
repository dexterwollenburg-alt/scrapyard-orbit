// Scrapyard Orbit - fleets and signals. You pick which ships fly each expedition; random sites (signals) show up on the star chart.
// Every ship's role is set when it is bought or built: Rusk's ships come with one, Shipyard ships get theirs from their sections. A fleet adds up its ships' loot,
// flies at its slowest ship, and some sites need guns or science: short of it, part of the loot is lost (never all of it).
// Pure rules over the state, shared with the tools.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./shipwright.js') : root.E;
  const D = E.D, C = D.expCfg, RO = D.shipRoles, ROLE_IDS = Object.keys(RO);
  const gap = rnd => (C.sigGap[0] + rnd() * (C.sigGap[1] - C.sigGap[0])) * 60e3;

  // ---- the ships: 'd2' is Rusk's ship 2, 'y5' is Shipyard ship 5 ('r3', a runabout from old saves, no longer exists) ----
  const runRole = (s, n) => (s.runRoles && s.runRoles[n]) || ROLE_IDS[(n - 1) % ROLE_IDS.length];
  function yardRole(sh) {
    const pts = {}; sh.secs.forEach(t => { const r = D.secRole[t]; if (r) pts[r] = (pts[r] || 0) + 1; });
    return ROLE_IDS.reduce((best, r) => ((pts[r] || 0) > (pts[best] || 0) ? r : best), 'hauler');
  }
  const blank = () => ({ speed: 0, all: 0, credits: 0, alloy: 0, parts: 0, relic: 0, recruit: 0 });
  function shipOf(s, key) {
    if (key[0] === 'r') {
      const n = +key.slice(1); if (!(n >= 1 && n <= E.baseShips(s))) return null;
      const r = runRole(s, n), R = RO[r];
      return { key, n: 'Runabout ' + n, kind: 'run', num: n, role: r, st: { ...blank(), ...R.st }, guns: R.guns, sci: R.sci };
    }
    if (key[0] === 'd') { // a ship from Rusk's yard
      const ds = (s.dships || []).find(x => x.id === +key.slice(1)), M = ds && D.dealer.ships[ds.m]; if (!M) return null;
      return { key, n: ds.n || M.n, kind: 'deal', role: M.role, st: { ...blank(), ...M.st }, guns: M.guns, sci: M.sci, range: M.range };
    }
    const sh = E.yardShip(s, +key.slice(1)); if (!sh || !E.shipReady(sh)) return null;
    let guns = 0, sci = 0; sh.secs.forEach(t => { guns += D.secGuns[t] || 0; sci += D.secSci[t] || 0; });
    return { key, n: sh.n, kind: 'yard', role: yardRole(sh), st: { ...blank(), ...E.shipStats(sh) }, guns, sci, sh, range: sh.range };
  }
  // ships out on a trip. Trips from before fleets: e.ship is a Shipyard ship, and one with neither took a runabout (the last free ones).
  function busyKeys(s) {
    const b = new Set(); let anon = 0;
    s.exps.forEach(e => { if (e.ships) e.ships.forEach(k => b.add(k)); else if (e.ship) b.add('y' + e.ship); else anon++; });
    for (let n = E.baseShips(s); n >= 1 && anon > 0; n--) if (!b.has('r' + n)) { b.add('r' + n); anon--; }
    return b;
  }
  const allShips = s => [...(s.dships || []).map(x => 'd' + x.id), ...(s.yard || []).filter(E.shipReady).map(sh => 'y' + sh.id)]
    .map(k => shipOf(s, k)).filter(Boolean);
  const fleetShips = s => { const b = busyKeys(s); return allShips(s).map(x => ({ ...x, busy: b.has(x.key) })); };
  const freeShips = s => fleetShips(s).filter(x => !x.busy);

  // ---- signals: random sites on the star chart for a few hours ----
  const sigs = s => (s.sigs = s.sigs || []);
  const sigMax = s => C.sigMax + (s.reached >= 4 ? 1 : 0);
  const maxTier = s => Math.min(9, s.reached - 1 + Math.min(2, s.galaxy));
  function makeSig(s, now, rnd) {
    const K = D.sigKinds, tot = K.reduce((t, k) => t + k.w, 0); let x = rnd() * tot, k = K[0];
    for (const q of K) if ((x -= q.w) < 0) { k = q; break; }
    const top = maxTier(s), tier = Math.min(top, Math.floor(rnd() ** 0.8 * (top + 1)));
    const need = k.need ? Object.fromEntries(Object.entries(k.need).map(([a, v]) => [a, v + Math.floor(tier / 2)])) : null;
    // a free spot on the chart, away from the known sites and the other signals
    const taken = [...D.dests, ...sigs(s), { x: 8, y: 100 }]; let px = 0, py = 0;
    for (let i = 0; i < 20; i++) { px = 22 + Math.floor(rnd() * 130); py = 8 + Math.floor(rnd() * 84); if (taken.every(o => Math.abs(o.x - px) + Math.abs(o.y - py) > 14)) break; }
    s.sigId = (s.sigId || 0) + 1;
    return { id: 'sig' + s.sigId, sig: 1, k: k.k, c: k.c, d: k.d, tier, need, loot: k.loot, relic: k.relic, recruit: k.recruit || 0,
      n: k.names[Math.floor(rnd() * k.names.length)] + ' ' + String.fromCharCode(65 + Math.floor(rnd() * 26)) + '-' + (1 + Math.floor(rnd() * 99)),
      time: Math.max(300, Math.round(600 * 1.6 ** tier * (0.6 + 0.8 * rnd()) / 60) * 60), x: px, y: py,
      until: now + (C.sigLife[0] + rnd() * (C.sigLife[1] - C.sigLife[0])) * 3600e3 };
  }
  // new signals arrive every so often while there is room; after a long time away, the ones that would have come and gone are skipped
  function signalTick(s, now = Date.now(), rnd = Math.random) {
    if (!s.feat.expeditions) return null;
    const was = sigs(s).length; s.sigs = sigs(s).filter(x => x.until > now); const gone = was - s.sigs.length;
    let added = 0;
    if (!s.sigAt) { while (s.sigs.length < sigMax(s)) { s.sigs.push(makeSig(s, now, rnd)); added++; } s.sigAt = now + gap(rnd); }
    if (now - s.sigAt > C.sigLife[1] * 3600e3) s.sigAt = now - C.sigLife[0] * 3600e3; // away for ages: replay only the last few hours
    for (let i = 0; i < 60 && s.sigs.length < sigMax(s) && s.sigAt <= now; i++) {
      const g = makeSig(s, s.sigAt, rnd); if (g.until > now) { s.sigs.push(g); added++; }
      s.sigAt += gap(rnd);
    }
    if (s.sigs.length >= sigMax(s) && s.sigAt < now) s.sigAt = now + gap(rnd); // full: the next one comes a while after a slot frees
    return added || gone ? { added, gone } : null;
  }

  // ---- sites: the known places (they open as you reach planets) and the signals ----
  const site = (s, id) => D.dests.find(d => d.id === id) || sigs(s).find(x => x.id === id) || null;
  const siteOpen = (s, d, now = Date.now()) => !!d && (d.sig ? d.until > now : E.destOpen(s, d)) && !s.exps.some(e => e.d === d.id);
  const expName = (s, e) => e.n || (site(s, e.d) || {}).n || 'deep space';

  const tooFar = (x, d) => x.range !== undefined && !!d && (d.tier || 0) > x.range;
  // ---- a fleet: what it brings home, how long it takes, and whether it has the guns and science the site needs ----
  function plan(s, d, keys) {
    const free = new Map(freeShips(s).map(x => [x.key, x])), list = [...new Set(keys || [])].map(k => free.get(k)).filter(x => x && !tooFar(x, d));
    if (!d || !list.length) return null;
    const guns = list.reduce((t, x) => t + x.guns, 0), sci = list.reduce((t, x) => t + x.sci, 0), n = list.length;
    const speed = Math.min(...list.map(x => x.st.speed));
    const time = Math.max(d.time * 0.4, E.expTime(s, d) / (1 + speed));
    const p = E.expPreview(s, d), sum = k => list.reduce((t, x) => t + 1 + x.st.all + (x.st[k] || 0), 0);
    let f = 1; const short = [];
    for (const [a, v] of Object.entries(d.need || {})) { const have = a === 'guns' ? guns : sci; if (have < v) { short.push(a); f *= C.short + (1 - C.short) * have / v; } }
    const q = Math.min(1, p.relic * (1 + list.reduce((t, x) => t + x.st.relic, 0) / n) * f);
    const loot = { credits: p.credits * sum('credits') * f, alloy: p.alloy * sum('alloy') * f, parts: p.parts ? Math.max(1, Math.round(p.parts * sum('parts') * f)) : 0,
      relic: 1 - (1 - q) ** n, recruit: Math.min(1, (p.recruit || 0) + list.reduce((t, x) => t + x.st.recruit, 0)) };
    return { list, guns, sci, speed, time, loot, short, f, need: d.need || null };
  }
  // a starting fleet: enough ships for the guns and science the site needs, or the one best ship for its loot
  const fitScore = (d, x) => (d.need ? Object.entries(d.need).reduce((t, [a, v]) => t + 10 * Math.min(x[a === 'guns' ? 'guns' : 'sci'], v), 0) : 0)
    + Object.entries(d.loot || {}).reduce((t, [k, w]) => t + w * (x.st.all + (x.st[k] || 0)), 0) + 0.3 * x.st.speed + 0.2 * x.st.relic;
  function suggest(s, d) {
    const free = freeShips(s).filter(x => !tooFar(x, d)); if (!d || !free.length) return [];
    const pick = [], have = a => pick.reduce((t, x) => t + x[a], 0);
    for (const a of ['guns', 'sci']) while (d.need && d.need[a] && have(a) < d.need[a]) {
      const c = free.filter(x => !pick.includes(x) && x[a] > 0).sort((p, q) => q[a] - p[a])[0]; if (!c) break; pick.push(c);
    }
    if (!pick.length) {
      const val = x => Object.entries(d.loot).reduce((t, [k, w]) => t + w * (x.st.all + (x.st[k] || 0)), 0) + 0.3 * x.st.speed + 0.2 * x.st.relic;
      pick.push(free.slice().sort((p, q) => val(q) - val(p))[0]);
    }
    return pick.map(x => x.key);
  }
  function launchFleet(s, id, keys, now = Date.now()) {
    const d = site(s, id); if (!siteOpen(s, d, now)) return null;
    const P = plan(s, d, keys); if (!P) return null;
    s.exps.push({ d: d.id, n: d.n, x: d.x, y: d.y, sig: d.sig || undefined, c: d.c, k: d.k, start: now, end: now + P.time * 1000, loot: P.loot, inc: E.incomes(s),
      ships: P.list.map(x => x.key), short: P.short.length ? P.short : undefined });
    if (d.sig) s.sigs = sigs(s).filter(x => x.id !== d.id);
    E.touch(s); return P;
  }
  // the old one-tap launch (the tools use it): the suggested fleet
  const launch = (s, id, now = Date.now()) => !!launchFleet(s, id, suggest(s, site(s, id)), now);
  const canLaunch = s => freeShips(s).length > 0;
  const collect0 = E.collect;
  function collect(s, i, now = Date.now(), rnd = Math.random) {
    const e = s.exps[i], n = e ? expName(s, e) : '', out = collect0(s, i, now, rnd);
    if (out) { out.n = n; out.short = e.short; }
    return out;
  }

  function meetDealer(s) {
    if (s.dealer) return false;
    // his gift is a Skiff (two sections: an engine at the back and cargo up front, so a hauler), kept in your Shipyard with the ships you build
    s.dealer = { met: Date.now() };
    // a full Shipyard: the gift waits for a free berth (giftTick) instead of going over the limit
    if ((s.yard || []).length >= E.berths(s)) { s.dealer.owed = 1; E.touch(s); return true; }
    giveGift(s); return true;
  }
  function giftTick(s) { if (s.dealer && s.dealer.owed && (s.yard || []).length < E.berths(s)) { delete s.dealer.owed; giveGift(s); return true; } return false; }
  function giveGift(s) {
    s.yardId = (s.yardId || 0) + 1;
    (s.yard = s.yard || []).push({ id: s.yardId, n: 'Rattler', cls: 0, secs: ['engine', 'cargo'], model: null, range: E.SKIFF.range, gift: 1 }); E.touch(s);
  }

  Object.assign(E, { tooFar, meetDealer, giftTick, runRole, yardRole, shipOf, fleetShips, freeShips, fitScore, sigs, sigMax, signalTick, site, siteOpen, expName, plan, suggest, launchFleet, launch, canLaunch, collect });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
