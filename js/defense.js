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

  // ---- each station has its own defense and colony parts (planet.g: Attack Hangar, Point Defense, Shield Generator, Shuttle Port) ----
  // The raids and fight records stay in s.def, shared; its part levels and fighters are those of the station you are at.
  const PARTS = ['hangar', 'turret', 'shield', 'shuttle'];
  // old saves kept one set of parts for every station (and older still, a moored platform with bays): it moves to the most built-up station
  function moveOld(s) {
    const d = s.def; if (!d || d.perSt) return;
    d.perSt = 1; if (d.hangar === undefined) d.hangar = d.on ? Math.min(K.hangar.max, d.bays || 1) : 0;
    if (!PARTS.some(k => d[k] > 0) || !s.planets || !s.planets.length) return;
    let best = 0, top = -1;
    s.planets.forEach((pl, p) => { const n = Object.values(pl.mods || {}).reduce((a, b) => a + b, 0) + (pl.rooms || []).filter(Boolean).length; if (n > top) { top = n; best = p; } });
    const g = s.planets[best].g = s.planets[best].g || {}; PARTS.forEach(k => { if (d[k] > 0) g[k] = Math.max(g[k] || 0, d[k]); });
  }
  const gLv = (s, id, p = s.at) => { moveOld(s); const pl = s.planets && s.planets[p]; return (pl && pl.g && pl.g[id]) || 0; };
  // the fighters (which one leads, and the squad upgrades) are kept on the station they were built at (planet.g.fighters / .lead); s.def.fighters
  // and s.def.lead read the station you are at. Old saves had one squad for all: it docks at the station with the best hangar.
  function dockFighters(s, d) {
    const own = Object.getOwnPropertyDescriptor(d, 'fighters');
    if (own && own.enumerable) {
      const old = d.fighters || [], lead = d.lead, tech = d.tech; delete d.fighters; delete d.lead; delete d.tech;
      let best = s.at, top = -1; (s.planets || []).forEach((pl, p) => { const h = (pl.g && pl.g.hangar) || 0; if (h > top) { top = h; best = p; } });
      const pl = s.planets && s.planets[best]; if (pl) { pl.g = pl.g || {}; pl.g.fighters = (pl.g.fighters || []).concat(old); if (lead) pl.g.lead = lead; if (tech) pl.g.tech = tech; }
    }
    const here = () => { const pl = s.planets && s.planets[s.at]; if (!pl) return {}; return pl.g || (pl.g = {}); };
    Object.defineProperty(d, 'fighters', { enumerable: false, configurable: true, get: () => { const g = here(); return g.fighters || (g.fighters = []); }, set: v => { here().fighters = v; } });
    Object.defineProperty(d, 'tech', { enumerable: false, configurable: true, get: () => here().tech, set: v => { here().tech = v; } }); // the squad upgrades of this station's hangar
    Object.defineProperty(d, 'lead', { enumerable: false, configurable: true, get: () => here().lead || 0, set: v => { here().lead = v; } });
  }
  function sync(s, d) { if (!d) return d; moveOld(s); dockFighters(s, d); PARTS.forEach(k => { d[k] = gLv(s, k); }); d.bays = d.hangar; d.on = d.hangar > 0 ? 1 : 0; return d; }
  const def = s => sync(s, s.def || null);
  const built = s => gLv(s, 'hangar') > 0;
  function ensure(s) { return sync(s, s.def = s.def || { on: 0, hangar: 0, shuttle: 0, bays: 0, turret: 0, shield: 0, fighters: [], fid: 1, wins: 0, fights: 0, raid: null, raidAt: 0, practiceAt: 0, perSt: 1 }); }

  // ---- the defense station parts (Station, Outside): Attack Hangar, Point Defense, Shield Generator, Shuttle Port ----
  // They open with raids (the defense feature) and cost minutes of credit income. Each station builds its own; a warp
  // carries your best level of each over to the new galaxy's first station.
  const GM = Object.fromEntries(K.mods.map(m => [m.id, m]));
  const gOpen = s => !!(s.feat && s.feat.defense);
  const gCost = (s, id) => ({ credits: mins(s, K[id].sec * K[id].grow ** gLv(s, id)) });
  function gBuild(s, id) {
    if (!GM[id] || !gOpen(s)) return false;
    const d = ensure(s), pl = E.P(s, s.at); if (gLv(s, id) >= K[id].max) return false;
    const c = gCost(s, id); if (!E.canPay(s, c)) return false;
    E.pay(s, c); pl.g = pl.g || {}; pl.g[id] = (pl.g[id] || 0) + 1; sync(s, d); // built on this station only
    if (id === 'hangar' && d.hangar === 1) d.raidAt = Date.now() + 8 * 60e3;
    if (id === 'shuttle' && E.portSync) E.portSync(s);
    E.touch(s); return true;
  }
  const fighterOpen = (s, t) => !!FT[t] && gLv(s, 'hangar') >= (FT[t].hl || 1);
  const fighterCap = s => K.hangar.cap[Math.max(0, Math.min(K.hangar.max, gLv(s, 'hangar')) - 1)] || K.hangar.cap[0];
  const turretMeteorRate = s => gLv(s, 'turret') * K.turret.meteor; // rocks a second
  const shieldBlock = s => gLv(s, 'shield') * K.shield.block;
  const fighterCost = (s, t) => ({ credits: mins(s, FT[t].sec * (1 + 0.5 * def(s).fighters.length)) });
  function buildFighter(s, t) {
    const d = def(s); if (!built(s) || !fighterOpen(s, t) || d.fighters.length >= d.bays) return null;
    const c = fighterCost(s, t); if (!E.canPay(s, c)) return null;
    E.pay(s, c);
    const names = ['Blue', 'Red', 'Gold', 'Ghost', 'Viper', 'Echo', 'Rook', 'Kestrel', 'Nova', 'Bandit'];
    const f = { id: d.fid++, t, lv: 1, n: names[(d.fid - 2) % names.length] + ' ' + Math.ceil((d.fid - 1) / names.length), down: 0, kills: 0 };
    d.fighters.push(f); E.touch(s); return f;
  }
  const upCost = (s, f) => ({ credits: mins(s, K.upSec * K.upGrow ** (f.lv - 1)) });
  function upgradeFighter(s, id) {
    const f = fighter(s, id); if (!f || f.lv >= fighterCap(s)) return false;
    const c = upCost(s, f); if (!E.canPay(s, c)) return false;
    E.pay(s, c); f.lv++; E.touch(s); return true;
  }
  // squad upgrades: one level each, for every fighter
  const TECH = Object.fromEntries((K.tech || []).map(x => [x.id, x]));
  const techLv = (s, id) => { const d = def(s); return d && d.tech ? d.tech[id] || 0 : 0; };
  const techCost = (s, id) => ({ credits: mins(s, TECH[id].sec * TECH[id].grow ** techLv(s, id)) });
  function buyTech(s, id) {
    const T = TECH[id]; if (!T || !built(s)) return false;
    const d = def(s); if (techLv(s, id) >= T.max) return false;
    const c = techCost(s, id); if (!E.canPay(s, c)) return false;
    E.pay(s, c); d.tech = d.tech || {}; d.tech[id] = (d.tech[id] || 0) + 1; E.touch(s); return true;
  }
  const repairSec = s => K.repairSec * (1 - 0.15 * techLv(s, 'repair'));
  function scrapFighter(s, id) { const d = def(s); if (!d) return; d.fighters = d.fighters.filter(f => f.id !== id); E.touch(s); }
  const fighter = (s, id) => (def(s) ? def(s).fighters.find(f => f.id === id) : null);
  const ready = (f, now = Date.now()) => !f.down || now >= f.down;
  const readyList = (s, now = Date.now()) => (def(s) ? def(s).fighters.filter(f => ready(f, now)) : []);
  // a fighter's fight numbers at its level
  function stats(f, s = null) {
    const T = FT[f.t], m = 1 + K.perLv * (f.lv - 1), g = id => (s ? techLv(s, id) : 0);
    const dm = 1 + 0.15 * g('guns'), sk = g('seekers');
    const miss = T.miss ? [T.miss[0] * m * (1 + 0.1 * sk), T.miss[1]] : sk ? [T.gun[0] * m * dm * 1.5, 0.25 + 0.1 * sk] : null;
    return { hp: T.hp * m * (1 + 0.15 * g('armor')), spd: T.spd * (1 + 0.1 * g('engines')), dmg: T.gun[0] * m * dm, rate: T.gun[1] * (1 + 0.1 * g('rate')), twin: !!T.twin, miss, spread: g('spread') };
  }
  const stationHp = s => K.shield.hp + K.shield.perLv * gLv(s, 'shield');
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
    d.fights++; r.lost.forEach(id => { const f = fighter(s, id); if (f) f.down = now + repairSec(s) * 1000; });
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
    return h === 'debris' && gLv(s, 'turret') && rnd() < K.turret.autoChance * gLv(s, 'turret') ? 'auto' : h;
  };

  const warpDef0 = E.warp;
  E.warp = s => { const best = {}; let sq = null; (s.planets || []).forEach(pl => { PARTS.forEach(k => { const v = (pl.g && pl.g[k]) || 0; if (v > (best[k] || 0)) best[k] = v; }); if (pl.g && pl.g.fighters && pl.g.fighters.length && (!sq || (pl.g.hangar || 0) > (sq.hangar || 0))) sq = pl.g; }); const keep = warpDef0(s); if (Object.keys(best).length || sq) keep.planets[0].g = { ...best, ...(sq ? { fighters: sq.fighters, lead: sq.lead || 0, tech: sq.tech } : {}) }; return keep; }; // the best levels and the squad of the best hangar go with you

  Object.assign(E, { FT, RAID, def, defBuilt: built, defEnsure: ensure, GM, gLv, gOpen, gCost, gBuild, fighterOpen, fighterCap, turretMeteorRate, shieldBlock, fighterCost, buildFighter, upCost, upgradeFighter, scrapFighter,
    fighter, fighterReady: ready, TECH, techLv, techCost, buyTech, repairSec, readyList, fighterStats: stats, stationHp, raidTier: tier, raidTick, fightDone });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
