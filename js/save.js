// Scrapyard Orbit - saving. Every save carries a version number; MIGRATE upgrades old saves instead of wiping them.
const Save = (() => {
  const KEY = 'scrapyard-orbit';
  const VERSION = 1;
  // MIGRATE[n] turns a version-n save into a version n+1 save. Add one whenever the save shape changes.
  const MIGRATE = {};

  function upgrade(data) {
    while (data.v < VERSION) { const f = MIGRATE[data.v]; if (!f) throw new Error('no migration from v' + data.v); data = f(data); data.v++; }
    return Object.assign(E.fresh(), data); // new fields get their defaults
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
