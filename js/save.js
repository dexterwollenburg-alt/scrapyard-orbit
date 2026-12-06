// Scrapyard Orbit - saving. Every save carries a version number; MIGRATE upgrades old saves instead of wiping them.
const Save = (() => {
  const KEY = 'scrapyard-orbit';
  const VERSION = 6;
  // MIGRATE[n] turns a version-n save into a version n+1 save. Add one whenever the save shape changes.
  const MIGRATE = {
    // v1 had one station; it becomes the first planet's station
    1: d => {
      const pl = { scrap: d.scrap || 0, scrapAll: d.scrapAll || 0, own: d.own || {}, mods: d.mods || {}, sellShare: d.sellShare ?? 0.5, ship: null, ships: d.wrecks || 0, seed: d.wreckSeed || 1 };
      return { v: 1, credits: d.credits || 0, alloy: d.alloy || 0, parts: 0, credAll: d.credAll || 0, scrapEver: d.scrapEver || 0, galaxyScrap: d.scrapAll || 0,
        tapsEver: d.tapsEver || 0, ups: d.ups || {}, perks: d.perks || {}, ach: d.ach || {}, charts: d.charts || 0, chartsEver: d.chartsEver || 0,
        shipsEver: d.wrecksEver || 0, pods: d.pods || 0, planets: [pl], at: 0, reached: 1, last: d.last, created: d.created, seen: d.seen || {} };
    },
    // v2 stations had no inside: give each one empty decks
    2: d => {
      d.planets.forEach(pl => { pl.rooms = pl.rooms || new Array(E.SLOTS).fill(null); pl.decks = pl.decks || 1; pl.held = null; });
      return d;
    },
    // v3 had free runabouts with roles you could switch; they are gone, and the Shipyard starts empty once
    3: d => {
      delete d.runRoles; d.yard = [];
      (d.exps || []).forEach(e => { if (e.ships) e.ships = e.ships.filter(k => k[0] === 'd'); delete e.ship; });
      return d;
    },
    // v4 kept Rusk's ships apart; his Rattler is now a Skiff in your Shipyard
    4: d => {
      (d.dships || []).forEach(ds => {
        d.yardId = (d.yardId || 0) + 1; (d.yard = d.yard || []).push({ id: d.yardId, n: ds.n || 'Rattler', cls: 0, secs: ['engine', 'cargo'], model: null, range: 1, gift: 1 });
        (d.exps || []).forEach(e => { if (e.ships) e.ships = e.ships.map(k => (k === 'd' + ds.id ? 'y' + d.yardId : k)); });
      });
      d.dships = [];
      return d;
    },
    // v5 let any section go in any slot; now engines sit at the rear and the bridge at the nose, so old ships are put in order
    5: d => { (d.yard || []).forEach(sh => E.tidyOrder(sh)); return d; },
  };

  function upgrade(data) {
    while (data.v < VERSION) { const f = MIGRATE[data.v]; if (!f) throw new Error('no migration from v' + data.v); data = f(data); data.v++; }
    const out = Object.assign(E.fresh(), data); // new fields get their defaults
    if (out.pet) { out.pets = out.pets || {}; if (!out.pets[0]) out.pets[0] = out.pet; delete out.pet; } // one pet for the whole game: it now lives at the first station
    return out;
  }
  function load() {
    try { const raw = localStorage.getItem(KEY); return raw ? upgrade(JSON.parse(raw)) : null; } catch (e) { console.warn('save unreadable', e); return null; }
  }
  function store(S) { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
  const exportText = S => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  function importText(txt) { return upgrade(JSON.parse(decodeURIComponent(escape(atob(txt.trim()))))); }
  const wipe = () => localStorage.removeItem(KEY);
  return { load, store, exportText, importText, wipe, VERSION };
})();
