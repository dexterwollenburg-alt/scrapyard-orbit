// Scrapyard Orbit - galactic trade. Town Extractors dig up their planet's good, wrecks sometimes carry lost cargo, and
// it all goes down to town Warehouses (or waits in the station's hold). Sell it where it is wanted: every planet has its
// own prices, which drift, spike in a "rush", and sag where you have been selling a lot. A Freight Port runs trade routes
// that ship goods to another planet by themselves, even while the game is closed. Pure rules, shared with tools/sim.js.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./weekly.js') : root.E;
  const D = E.D, T = D.trade, N = D.planets.length;
  const G = Object.fromEntries(D.goods.map((g, i) => [g.id, { ...g, i }]));
  const WRECK = D.goods.filter(g => g.wreck);

  E.OPEN.freight = s => !!s.feat.colony && E.colonyList(s).length >= 1;

  // a fixed pseudo-random number for a pair of integers (the same for everybody)
  const hash = (a, b) => { let h = Math.imul(a + 0x9e37, 374761393) ^ Math.imul(b + 0x7f4a, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const ownGood = q => 'g' + (q % N);
  const wantsAt = q => D.wants[q % N];
  const demand = (q, g) => (wantsAt(q).includes(g) ? T.want : g === ownGood(q) ? T.own : 1);
  // a rush: every few minutes the planet you are at suddenly wants one good badly
  function rushAt(s, now = Date.now()) {
    const k = Math.floor(now / (T.rushMin * 60e3));
    return { q: s.at || 0, g: D.goods[Math.floor(hash(k, 11) * D.goods.length)].id, end: (k + 1) * T.rushMin * 60e3 };
  }
  // slow waves, different on every planet for every good
  function wave(q, g, now) {
    const t = now / 1000, i = G[g].i, a = hash(q, i), b = hash(i, q + 31);
    return 1 + 0.22 * Math.sin(t / (500 + 400 * a) + 6.28 * b) + 0.1 * Math.sin(t / (90 + 60 * b) + 6.28 * a);
  }
  // selling a lot in one place makes the price sag there; it recovers by half every satHalf seconds
  const satKey = (q, g) => q + ':' + g;
  function satNow(s, q, g, now = Date.now()) { const x = (s.sat || {})[satKey(q, g)]; return x ? x[0] * 0.5 ** ((now - x[1]) / (T.satHalf * 1000)) : 0; }
  function addSat(s, q, g, n, now) { s.sat = s.sat || {}; s.sat[satKey(q, g)] = [satNow(s, q, g, now) + n, now]; }

  // one unit's normal price: seconds of credit income, so goods matter as much late as early
  const unitBase = (s, g) => Math.max(T.minCr * G[g].v, E.incomes(s).credits * G[g].v);
  function goodIdx(s, q, g, now = Date.now()) {
    const r = rushAt(s, now);
    return demand(q, g) * wave(q, g, now) * (r.q === q && r.g === g ? T.rush : 1) / (1 + satNow(s, q, g, now) / T.satK);
  }
  const goodPrice = (s, q, g, now = Date.now()) => unitBase(s, g) * goodIdx(s, q, g, now);
  // where a good sells best right now (planets you can trade with)
  const markets = s => Array.from({ length: N }, (_, q) => q).filter(q => q < s.reached || E.colony(s, q));
  const bestAt = (s, g, now = Date.now()) => markets(s).map(q => ({ q, pr: goodPrice(s, q, g, now), idx: goodIdx(s, q, g, now) })).sort((a, b) => b.pr - a.pr);

  // ---- storage: the station's hold, and each town's warehouse ----
  const hold = s => (s.hold = s.hold || {});
  const count = o => Object.values(o || {}).reduce((t, n) => t + n, 0);
  const holdN = s => count(s.hold);
  const goodsOf = c => (c.goods = c.goods || {});
  const stock = c => count(c && c.goods);
  const storeCap = c => (c ? T.shed + c.b.reduce((t, b) => t + (b && b.t === 'store' ? b.l * T.store : 0), 0) : 0);
  function put(o, g, n) { if (n > 0) o[g] = (o[g] || 0) + n; }
  function take(o, g, n) { o[g] -= n; if (o[g] <= 0) delete o[g]; }
  // cargo from a wreck: straight down to this planet's warehouse if there is room, else into the hold, else lost
  function stow(s, g, n, p = s.at) {
    const c = E.colony(s, p), down = c ? Math.min(n, storeCap(c) - stock(c)) : 0;
    if (down > 0) put(goodsOf(c), g, down);
    const up = Math.min(n - Math.max(0, down), T.hold - holdN(s)); if (up > 0) put(hold(s), g, up);
    return { down: Math.max(0, down), up: Math.max(0, up), lost: n - Math.max(0, down) - Math.max(0, up) };
  }
  // the cargo lift: whatever waits in the hold goes down to this planet's warehouse when there is room
  function liftTick(s, p = s.at) {
    const c = E.colony(s, p); if (!c || !holdN(s)) return 0;
    let room = storeCap(c) - stock(c), moved = 0;
    for (const g of Object.keys(hold(s))) { if (room <= 0) break; const k = Math.min(room, s.hold[g]); put(goodsOf(c), g, k); take(s.hold, g, k); room -= k; moved += k; }
    if (moved) E.touch(s);
    return moved;
  }

  // ---- lost cargo in wrecks ----
  function pickWreck(rnd) { const tot = WRECK.reduce((t, g) => t + g.wreck, 0); let r = rnd() * tot; for (const g of WRECK) { r -= g.wreck; if (r <= 0) return g.id; } return WRECK[0].id; }
  const baseCut = E.cut;
  function cut(s, i, dmg, p = s.at, rnd = Math.random) {
    const sh = E.P(s, p).ship, boss = !!sh && sh.boss !== undefined;
    const out = baseCut(s, i, dmg, p, rnd);
    if (out && out.broke && s.feat.freight && rnd() < (out.broke === 'cargo' ? T.chance.cargo : T.chance.other) * (boss ? T.bossMult : 1)) {
      const g = pickWreck(rnd), n = 1 + Math.floor(rnd() * (boss ? 4 : 2));
      out.cargo = { g, n, ...stow(s, g, n, p) }; E.count(s, 'cargoFound', n);
    }
    return out;
  }

  // ---- extractors: each level of output digs up one unit every mineSec seconds, until the warehouse is full ----
  const mineOut = c => c.b.reduce((t, b, i) => t + (b && b.t === 'mine' ? E.colOutput(c, i) : 0), 0);
  const minePerHour = c => (mineOut(c) * 3600) / T.mineSec;
  function mineTick(s, now = Date.now()) {
    let dug = 0;
    E.colonyList(s).forEach(p => {
      const c = E.colony(s, p), out = mineOut(c), room = storeCap(c) - stock(c);
      if (out <= 0 || room <= 0) { c.mineAt = now; return; }
      const gap = (T.mineSec * 1000) / out; if (!c.mineAt) c.mineAt = now;
      const n = Math.floor((now - c.mineAt) / gap); if (n <= 0) return;
      const k = Math.min(n, room); put(goodsOf(c), ownGood(p), k); dug += k;
      c.mineAt = k < n ? now : c.mineAt + n * gap;
    });
    if (dug) E.touch(s);
    return dug;
  }

  // ---- trade routes: one per Freight Port level; each ships one unit every routeSec (faster when the port is well run) ----
  const routes = s => (s.routes = s.routes || []);
  const hubLevels = c => (c ? c.b.reduce((t, b) => t + (b && b.t === 'hub' ? b.l : 0), 0) : 0);
  const routeSlots = (s, p) => hubLevels(E.colony(s, p));
  const hubSpeed = c => { const l = hubLevels(c); return l ? c.b.reduce((t, b, i) => t + (b && b.t === 'hub' ? E.colOutput(c, i) : 0), 0) / l : 0; };
  const routeGap = c => (T.routeSec * 1000) / Math.max(0.1, hubSpeed(c));
  const tradeFee = (p, q) => T.fee + T.feePerJump * Math.abs(p - q);
  const canReach = (s, q) => q < s.reached || !!E.colony(s, q);
  function addRoute(s, p, g, q, now = Date.now()) {
    if (!G[g] || !canReach(s, q) || !E.colony(s, p) || routes(s).filter(r => r.p === p).length >= routeSlots(s, p)) return null;
    s.routeId = (s.routeId || 0) + 1;
    const r = { id: s.routeId, p, g, q, at: now, sold: 0, earned: 0 }; routes(s).push(r); E.touch(s); return r;
  }
  function removeRoute(s, id) { const i = routes(s).findIndex(r => r.id === id); if (i < 0) return false; routes(s).splice(i, 1); E.touch(s); return true; }
  // a route is idle when its town has no goods of that kind, its port is gone, or it is past the port's slots
  function routeState(s, r) {
    const c = E.colony(s, r.p); if (!c) return 'gone';
    if (routes(s).filter(x => x.p === r.p).indexOf(r) >= routeSlots(s, r.p)) return 'noport';
    if (!canReach(s, r.q)) return 'far';
    return (goodsOf(c)[r.g] || 0) >= 1 ? 'ok' : 'empty';
  }
  function routeTick(s, now = Date.now()) {
    let sold = 0, earned = 0;
    routes(s).forEach(r => {
      if (routeState(s, r) !== 'ok') { r.at = now; return; }
      const c = E.colony(s, r.p), gap = routeGap(c), n = Math.min(2000, Math.floor((now - r.at) / gap));
      let k = 0;
      for (; k < n && (c.goods[r.g] || 0) >= 1; k++) {
        const t = r.at + (k + 1) * gap, pr = goodPrice(s, r.q, r.g, t) * (1 - tradeFee(r.p, r.q));
        take(c.goods, r.g, 1); addSat(s, r.q, r.g, 1, t);
        s.credits += pr; s.credAll += pr; r.sold++; r.earned += pr; sold++; earned += pr;
      }
      r.at = k < n ? now : r.at + n * gap;
    });
    if (sold) { E.count(s, 'goodsSold', sold); s.tradeEarned = (s.tradeEarned || 0) + earned; E.touch(s); }
    return { sold, earned };
  }

  // ---- selling by hand, at the planet the goods are on (a bigger fee than a route) ----
  function sellFrom(s, o, q, g, n, now) {
    n = Math.min(Math.floor(n), o[g] || 0); if (n <= 0) return 0;
    let got = 0;
    for (let k = 0; k < n; k++) { got += goodPrice(s, q, g, now) * (1 - T.localFee); addSat(s, q, g, 1, now); }
    take(o, g, n); s.credits += got; s.credAll += got; E.count(s, 'goodsSold', n); s.tradeEarned = (s.tradeEarned || 0) + got; E.touch(s);
    return got;
  }
  const sellHold = (s, g, n, now = Date.now()) => sellFrom(s, hold(s), s.at, g, n, now);
  const sellTown = (s, p, g, n, now = Date.now()) => (E.colony(s, p) ? sellFrom(s, goodsOf(E.colony(s, p)), p, g, n, now) : 0);
  // ---- the Market at the planet you are at: sell what is here (the hold first, then this town's warehouse), or buy ----
  const haveHere = (s, g) => (hold(s)[g] || 0) + (E.colony(s, s.at) ? goodsOf(E.colony(s, s.at))[g] || 0 : 0);
  function sellHere(s, g, n, now = Date.now()) {
    n = Math.min(Math.floor(n), haveHere(s, g)); if (n <= 0) return 0;
    const a = Math.min(n, hold(s)[g] || 0); let got = a ? sellHold(s, g, a, now) : 0;
    if (n > a) got += sellTown(s, s.at, g, n - a, now);
    return got;
  }
  // buying costs the price here plus the same fee as selling by hand; what you buy goes to this town's warehouse, then the hold
  const buyPrice = (s, g, now = Date.now()) => goodPrice(s, s.at, g, now) * (1 + T.localFee);
  const buyRoom = s => { const c = E.colony(s, s.at); return Math.max(0, T.hold - holdN(s)) + (c ? Math.max(0, storeCap(c) - stock(c)) : 0); };
  function buyGood(s, g, n, now = Date.now()) {
    n = Math.floor(n); if (!G[g] || n <= 0 || n > buyRoom(s)) return 0;
    const cost = n * buyPrice(s, g, now); if (s.credits < cost) return 0;
    s.credits -= cost; stow(s, g, n); E.count(s, 'goodsBought', n); E.touch(s);
    return cost;
  }

  [[1, 'Merchant', 'Sell your first goods'], [100, 'Freight baron', 'Sell 100 goods'], [1000, 'Galactic tycoon', 'Sell 1,000 goods']].forEach(([c, n, d], i) =>
    E.ACH.push({ id: 'gd' + i, n, d, t: s => E.cn(s, 'goodsSold') >= c, icon: 'col:hub' }));

  Object.assign(E, { G, WRECK, ownGood, wantsAt, demand, rushAt, goodIdx, goodPrice, unitBase, markets, bestAt, satNow, holdN, stock, storeCap, goodsOf, stow, liftTick, cut,
    mineOut, minePerHour, mineTick, routes, routeSlots, hubSpeed, routeGap, tradeFee, canReach, addRoute, removeRoute, routeState, routeTick, sellHold, sellTown, haveHere, sellHere, buyPrice, buyRoom, buyGood });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
