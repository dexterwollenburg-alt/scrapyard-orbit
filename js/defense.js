// Scrapyard Orbit - defense: a platform moored beside the station with hangar bays, fighters, a turret and a shield.
// Raids come now and then while you play; you pick a squad and fly the fight yourself (js/dogfight.js).
// Pure rules over the state, shared with the tools. The platform and its fighters are kept when you warp.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./trade.js') : root.E;
  const D = E.D, K = D.defense;
  const FT = Object.fromEntries(K.fighters.map(f => [f.id, f]));
  const RAID = Object.fromEntries(K.raids.map(r => [r.id, r]));
  const nice = v => { if (v < 100) return Math.ceil(v); const m = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.ceil(v / m) * m; };
  const mins = (s, sec) => nice(Math.max(500, E.incomes(s).credits * sec));
  const between = ([a, b], rnd) => (a + rnd() * (b - a)) * 60e3;

  E.OPEN.defense = s => s.reached >= K.unlock;

  const def = s => s.def || null;
  const built = s => !!(s.def && s.def.on);
  function ensure(s) { return (s.def = s.def || { on: 0, bays: 1, turret: 0, shield: 0, fighters: [], fid: 1, wins: 0, fights: 0, raid: null, raidAt: 0, practiceAt: 0 }); }

  // ---- building ----
  const platformCost = s => ({ credits: mins(s, K.platform) });
  function buildPlatform(s) {
    const d = ensure(s); if (d.on) return false;
    const c = platformCost(s); if (!E.canPay(s, c)) return false;
    E.pay(s, c); d.on = 1; d.raidAt = Date.now() + 8 * 60e3; E.touch(s); return true;
  }
  const bayCost = s => ({ credits: mins(s, K.bay.sec * K.bay.grow ** (def(s).bays - 1)) });
  const partCost = (s, k) => ({ credits: mins(s, K[k].sec * K[k].grow ** def(s)[k]) });
  function buildPart(s, k) { // 'bay', 'turret' or 'shield'
    const d = def(s); if (!built(s)) return false;
    const lv = k === 'bay' ? d.bays : d[k], max = K[k].max; if (lv >= max) return false;
    const c = k === 'bay' ? bayCost(s) : partCost(s, k); if (!E.canPay(s, c)) return false;
    E.pay(s, c); if (k === 'bay') d.bays++; else d[k]++; E.touch(s); return true;
  }
  const fighterCost = (s, t) => ({ credits: mins(s, FT[t].sec * (1 + 0.5 * def(s).fighters.length)) });
  function buildFighter(s, t) {
    const d = def(s); if (!built(s) || !FT[t] || d.fighters.length >= d.bays) return null;
    const c = fighterCost(s, t); if (!E.canPay(s, c)) return null;
    E.pay(s, c);
    const names = ['Blue', 'Red', 'Gold', 'Ghost', 'Viper', 'Echo', 'Rook', 'Kestrel', 'Nova', 'Bandit'];
    const f = { id: d.fid++, t, lv: 1, n: names[(d.fid - 2) % names.length] + ' ' + Math.ceil((d.fid - 1) / names.length), down: 0, kills: 0 };
    d.fighters.push(f); E.touch(s); return f;
  }
  const upCost = (s, f) => ({ credits: mins(s, K.upSec * K.upGrow ** (f.lv - 1)) });
  function upgradeFighter(s, id) {
    const f = fighter(s, id); if (!f || f.lv >= K.maxLv) return false;
    const c = upCost(s, f); if (!E.canPay(s, c)) return false;
    E.pay(s, c); f.lv++; E.touch(s); return true;
  }
  function scrapFighter(s, id) { const d = def(s); if (!d) return; d.fighters = d.fighters.filter(f => f.id !== id); E.touch(s); }
  const fighter = (s, id) => (def(s) ? def(s).fighters.find(f => f.id === id) : null);
  const ready = (f, now = Date.now()) => !f.down || now >= f.down;
  const readyList = (s, now = Date.now()) => (def(s) ? def(s).fighters.filter(f => ready(f, now)) : []);
  // a fighter's fight numbers at its level
  function stats(f) {
    const T = FT[f.t], m = 1 + K.perLv * (f.lv - 1);
    return { hp: T.hp * m, spd: T.spd, dmg: T.gun[0] * m, rate: T.gun[1], twin: !!T.twin, miss: T.miss ? [T.miss[0] * m, T.miss[1]] : null };
  }
  const stationHp = s => K.shield.hp + K.shield.perLv * (def(s) ? def(s).shield : 0);
  const tier = s => Math.min(12, 1 + Math.floor((def(s) ? def(s).wins : 0) / 2));

  // ---- raids: one waits for you every so often while you play ----
  function raidTick(s, now = Date.now(), rnd = Math.random) {
    const d = def(s); if (!built(s)) return null;
    if (d.raid && now >= d.raid.until) { d.raid = null; d.raidAt = now + between(K.raidEvery, rnd); return 'gone'; }
    if (d.raid) return null;
    if (!d.raidAt || now - d.raidAt > 10 * 60e3) { d.raidAt = now + 5 * 60e3 + rnd() * 10 * 60e3; return null; } // after a long time away, not at once
    if (now < d.raidAt) return null;
    d.raid = { kind: K.raids[Math.floor(rnd() * K.raids.length)].id, until: now + K.raidStay * 60e3 };
    return 'raid';
  }
  // how a fight ended: kills of total, which fighters went down. A won raid pays in full; practice a quarter, at most every 10 minutes.
  function fightDone(s, r, now = Date.now(), rnd = Math.random) {
    const d = def(s); if (!d) return null;
    const raid = r.raid && d.raid ? d.raid : null;
    d.fights++; r.lost.forEach(id => { const f = fighter(s, id); if (f) f.down = now + K.repairSec * 1000; });
    Object.entries(r.kills || {}).forEach(([id, n]) => { const f = fighter(s, +id); if (f) f.kills += n; });
    if (raid) { d.raid = null; d.raidAt = now + between(K.raidEvery, rnd); }
    let share = raid ? 1 : now >= d.practiceAt ? K.practice : 0;
    if (!raid && share) d.practiceAt = now + K.practiceGap * 60e3;
    if (!r.win) share *= 0.4 * (r.total ? r.done / r.total : 0);
    if (r.win && raid) d.wins++;
    const inc = E.incomes(s), out = { win: r.win, raid: !!raid, share, credits: 0, alloy: 0, parts: 0 };
    if (!share) return out;
    out.credits = nice(Math.max(200, inc.credits * K.pay.sec) * share);
    out.alloy = inc.alloy > 0 ? nice(inc.alloy * K.pay.alloySec * share) : 0;
    out.parts = s.partsEver ? Math.max(1, Math.round(Math.max(K.pay.partsMin, s.partsEver * K.pay.parts) * share)) : 0;
    s.credits += out.credits; s.credAll += out.credits; s.alloy += out.alloy; s.parts += out.parts; s.partsEver += out.parts;
    if (raid && r.win && s.feat.interior && rnd() < K.pay.relic) out.relic = E.rollRelic(s, rnd);
    E.touch(s);
    return out;
  }

  // the platform's turret also shoots down debris coming at the station
  const hazardTick0 = E.hazardTick;
  E.hazardTick = (s, now, rnd = Math.random) => {
    const h = hazardTick0(s, now, rnd);
    return h === 'debris' && built(s) && rnd() < K.turret.autoChance * s.def.turret ? 'auto' : h;
  };

  Object.assign(E, { FT, RAID, def, defBuilt: built, defEnsure: ensure, platformCost, buildPlatform, bayCost, partCost, buildPart, fighterCost, buildFighter, upCost, upgradeFighter, scrapFighter,
    fighter, fighterReady: ready, readyList, fighterStats: stats, stationHp, raidTier: tier, raidTick, fightDone });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
