// Scrapyard Orbit - factions. Every contract comes from one of them; finishing it raises your standing there and lowers it
// with their rival. Ranks give a bonus everywhere and gifts on the way up. Pure rules, shared with tools/sim.js. Standing is lost when you warp.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./fleet.js') : root.E;
  const D = E.D, F = D.facCfg;
  const FAC = Object.fromEntries(D.factions.map(f => [f.id, f]));
  // who owned each unique wreck: the factions take turns down the list
  const OWNER = Object.fromEntries(D.uniques.map((u, i) => [u.id, D.factions[i % D.factions.length].id]));

  const repOf = (s, id) => (s.rep = s.rep || {})[id] || 0;
  const rankOf = (s, id) => { const r = repOf(s, id); let k = 0; F.ranks.forEach((v, i) => { if (r >= v) k = i; }); return k; };
  const rankName = k => F.names[k];
  const nextRank = (s, id) => { const k = rankOf(s, id); return k + 1 < F.ranks.length ? F.ranks[k + 1] : null; };
  function factionBonus(s) { const o = {}; D.factions.forEach(f => { const k = rankOf(s, f.id); if (k) o[f.key] = (o[f.key] || 0) + f.per * k; }); return o; }

  // move standing; returns the gifts for any rank reached (each rank's gift is given once, ever)
  function addRep(s, id, n, rnd = Math.random) {
    const before = rankOf(s, id); s.rep = s.rep || {}; s.rep[id] = Math.max(0, repOf(s, id) + n); const after = rankOf(s, id);
    const gifts = [];
    s.repGift = s.repGift || {};
    for (let k = before + 1; k <= after; k++) {
      const key = id + k; if (s.repGift[key]) continue; s.repGift[key] = 1;
      const g = { f: id, rank: k };
      if (k === 2) g.crate = true; // the game opens it (and shows what was inside)
      if (k === 3 && s.feat.interior) g.relic = E.rollRelic(s, rnd);
      if (k === 4) { const st = E.styleOf(s); D.style.paints.concat(D.style.dpaints).forEach(x => { if (x.fac === id) st.own[E.ownKey(D.style.paints.includes(x) ? 'paint' : 'dpaint', x.id)] = 1; }); g.paint = true; }
      if (k === 5) g.slot = true;
      gifts.push(g);
    }
    if (after !== before) E.touch(s);
    return { rank: after, up: after > before, down: after < before, gifts };
  }

  // contracts: each is posted by a faction that wants that kind of job
  const baseMake = E.makeContract, baseClaim = E.claimContract, baseSlots = E.contractSlots;
  function makeContract(s, now = Date.now(), rnd = Math.random) {
    const c = baseMake(s, now, rnd), fit = D.factions.filter(f => f.kinds.includes(c.k));
    c.f = (fit.length ? fit : D.factions)[Math.floor(rnd() * (fit.length || D.factions.length))].id;
    return c;
  }
  function claimContract(s, id, rnd = Math.random) {
    const c = s.contracts.find(x => x.id === id), out = baseClaim(s, id, rnd);
    if (!out || !c || !c.f) return out;
    const f = FAC[c.f]; out.f = c.f; out.rep = F.gain;
    out.change = addRep(s, c.f, F.gain, rnd);
    if (f.rival) { out.rival = f.rival; out.rivalChange = addRep(s, f.rival, -F.rivalLoss, rnd); }
    return out;
  }
  const contractSlots = s => baseSlots(s) + D.factions.filter(f => rankOf(s, f.id) >= 5).length;

  // scrapping a unique wreck: its owner is upset, their rival is delighted, the rest are mildly amused
  function uniqueRep(s, uid, rnd = Math.random) {
    const own = OWNER[uid]; if (!own) return null;
    const out = { owner: own, changes: [] };
    D.factions.forEach(f => {
      const n = f.id === own ? F.uniqueOwner : FAC[own].rival === f.id ? F.uniqueRival : F.uniqueOther;
      out.changes.push({ f: f.id, n, ...addRep(s, f.id, n, rnd) });
    });
    return out;
  }

  Object.assign(E, { FAC, OWNER, repOf, rankOf, rankName, nextRank, factionBonus, addRep, makeContract, claimContract, contractSlots, uniqueRep });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
