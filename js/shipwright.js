// Scrapyard Orbit - the shipwright: your own ships, built from spare sections. Pure rules over the state, shared with tools/sim.js.
// A finished ship flies expeditions as an extra ship, and its sections make those trips faster or richer. Kept when you warp.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./colonies.js') : root.E;
  const D = E.D, W = D.wright;
  const nice = v => { if (v < 100) return Math.ceil(v); const m = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.ceil(v / m) * m; };

  E.OPEN.shipwright = s => !!s.feat.expeditions; // the Shipyard builds and keeps all your expedition ships

  const yard = s => (s.yard = s.yard || []);
  const yardShip = (s, id) => yard(s).find(x => x.id === id) || null;
  // the frames: the Skiff (class 0, two slots, cheap, always open; it only reaches nearby places) and one for every class you
  // have scrapped at least once
  const SKIFF = { n: 'Skiff', slots: 2, price: 0.3, range: 1 };
  const frameName = cls => (cls ? D.ships[cls].n : SKIFF.n);
  const frames = s => D.ships.map((c, cls) => cls ? { cls, id: c.id, n: c.n, slots: c.secs.length, open: (s.classDone[c.id] || 0) > 0 } : { cls, id: c.id, n: SKIFF.n, slots: SKIFF.slots, open: true, small: true });
  const spare = (s, t) => (s.spares || {})[t] || 0;
  const fitCost = sh => W.spareBase + sh.cls;
  const keelCost = (s, cls) => ({ credits: nice(Math.max(W.keelMin, E.incomes(s).credits * W.keelSec) * (cls || SKIFF.price)) });
  const shipReady = sh => sh.secs.every(Boolean);
  const shipBusy = (s, sh) => s.exps.some(e => e.ship === sh.id || (e.ships && e.ships.includes('y' + sh.id)));
  function shipStats(sh) {
    const o = { speed: 0, all: 0, credits: 0, alloy: 0, parts: 0, relic: 0, recruit: 0 };
    sh.secs.forEach(t => { const st = t && W.stats[t]; if (st) for (const k in st) if (k !== 't') o[k] += st[k]; });
    return o;
  }
  const shipScore = sh => Object.values(shipStats(sh)).reduce((a, b) => a + b, 0);

  function layKeel(s, cls) {
    if (yard(s).length >= E.berths(s)) return null;
    const f = frames(s).find(x => x.cls === cls); if (!f || !f.open) return null;
    const c = keelCost(s, cls); if (!E.canPay(s, c)) return null;
    E.pay(s, c); s.yardId = (s.yardId || 0) + 1;
    const sh = { id: s.yardId, n: W.names[(s.yardId * 7) % W.names.length], cls, secs: new Array(f.slots).fill(null), model: null, ...(cls ? {} : { range: SKIFF.range }) };
    yard(s).push(sh); return sh;
  }
  // The rule for every ship: engines at the rear, the bridge at the front. Slot 0 is the rear and always an engine; more
  // engines may only follow other engines; on frames of 3+ slots the last slot (the nose) is always the bridge, and a bridge
  // never goes anywhere but the nose.
  function slotFits(sh, k, t) {
    const n = sh.secs.length, nose = k === n - 1;
    if (k === 0) return t === 'engine';
    if (nose && n >= 3) return t === 'bridge';
    if (t === 'bridge') return nose;
    if (t === 'engine') return sh.secs.slice(0, k).every(x => x === 'engine');
    return sh.secs[k + 1] !== 'engine' || nose; // an engine behind this slot would end up in front of a non-engine
  }
  const slotName = (sh, k) => (k === 0 ? 'rear' : k === sh.secs.length - 1 ? 'nose' : '');
  // put an old ship's sections in order: engines to the rear, bridges to the nose, the rest kept as they were
  const tidyOrder = sh => { const e = sh.secs.filter(t => t === 'engine'), b = sh.secs.filter(t => t === 'bridge'); sh.secs = [...e, ...sh.secs.filter(t => t !== 'engine' && t !== 'bridge'), ...b]; return sh; };
  // fit (or swap) one slot; uses spares of that type. Returns 'done' when it was the last empty slot.
  function fitSection(s, id, k, t) {
    const sh = yardShip(s, id);
    if (!sh || shipBusy(s, sh) || k < 0 || k >= sh.secs.length || !W.stats[t] || sh.secs[k] === t || !slotFits(sh, k, t)) return false;
    const n = fitCost(sh); if (spare(s, t) < n) return false;
    s.spares[t] -= n; const was = shipReady(sh); sh.secs[k] = t;
    if (!was && shipReady(sh)) { E.count(s, 'shipsBuilt'); return 'done'; }
    return true;
  }
  function renameShip(s, id) { const sh = yardShip(s, id); if (!sh) return; const i = W.names.indexOf(sh.n); sh.n = W.names[(i + 1) % W.names.length]; }
  // paint and shape: copy any ship type logged in the Codex (unique wrecks too)
  const paintChoices = s => [null, ...Object.keys(s.codex || {}).filter(k => E.MODEL[k])];
  function repaintShip(s, id, dir = 1) { const sh = yardShip(s, id); if (!sh) return; const o = paintChoices(s), i = Math.max(0, o.indexOf(sh.model)); sh.model = o[(i + dir + o.length) % o.length]; }
  function scrapShip(s, id) { const i = yard(s).findIndex(x => x.id === id); if (i < 0 || shipBusy(s, yard(s)[i])) return false; yard(s).splice(i, 1); return true; }

  // ---- expeditions: finished ships are extra ships, and the best free one always flies first ----
  const baseShips = E.expShips, baseTime = E.expTime, basePreview = E.expPreview;
  const nextShip = s => yard(s).filter(sh => shipReady(sh) && !shipBusy(s, sh)).sort((a, b) => shipScore(b) - shipScore(a))[0] || null;
  const genericFree = s => s.exps.filter(e => !e.ship).length < baseShips(s);
  const canLaunch = s => !!nextShip(s) || genericFree(s);
  const expShips = s => baseShips(s) + yard(s).filter(shipReady).length + (s.dships || []).length; // + the ships bought from (or given by) Rusk
  const expTime = (s, d, sh) => Math.max(d.time * 0.4, baseTime(s, d) / (1 + (sh ? shipStats(sh).speed : 0))); // never more than 2.5x faster in all
  function expPreview(s, d, sh) {
    const p = basePreview(s, d); if (!sh) return p;
    const st = shipStats(sh), m = k => 1 + st.all + st[k];
    return { ...p, credits: p.credits * m('credits'), alloy: p.alloy * m('alloy'), parts: p.parts ? Math.max(1, Math.round(p.parts * m('parts'))) : 0,
      relic: Math.min(1, p.relic * (1 + st.relic)), recruit: Math.min(1, (p.recruit || 0) + st.recruit) };
  }
  function launch(s, did, now = Date.now()) {
    const d = D.dests.find(x => x.id === did);
    if (!d || !E.destOpen(s, d) || s.exps.some(e => e.d === did)) return false;
    const sh = nextShip(s); if (!sh && !genericFree(s)) return false;
    s.exps.push({ d: did, start: now, end: now + expTime(s, d, sh) * 1000, loot: expPreview(s, d, sh), inc: E.incomes(s), ship: sh ? sh.id : undefined });
    return sh || true;
  }

  Object.assign(E, { SKIFF, frameName, yardShip, frames, spare, fitCost, keelCost, shipReady, shipBusy, shipStats, layKeel, fitSection, slotFits, slotName, tidyOrder, renameShip, paintChoices, repaintShip, scrapShip,
    nextShip, canLaunch, expShips, expTime, expPreview, launch, baseShips });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
