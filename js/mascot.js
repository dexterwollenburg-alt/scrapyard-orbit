// Scrapyard Orbit - the station mascot. Adopt a little pet; it wanders the station and finds things for you, even while
// you are away (up to a full toy box). Pet it to make it happy: happy pets find things faster. Pure rules, shared with
// tools/sim.js. Lost when you warp.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./stories.js') : root.E;
  const D = E.D, C = D.petCfg;
  const PT = Object.fromEntries(D.pets.map(p => [p.id, p]));

  E.OPEN.mascot = s => !!s.feat.interior && s.crew.length >= D.unlocks.mascotCrew && E.shipsOpen(s, 'mascot');

  const pet = (s, p = s.at) => (s.pets && s.pets[p]) || null; // each station has its own pet (or none)
  const petGap = (s, now = Date.now()) => C.every * 1000 / (pet(s) && pet(s).happy > now ? C.happyFast : 1);
  const petMult = p => 1 + C.lvlMult * (p.lvl - 1);
  const happy = (s, now = Date.now()) => !!pet(s) && pet(s).happy > now;

  function adopt(s, sp, now = Date.now()) {
    if (!s.feat.mascot || pet(s) || !PT[sp]) return null;
    const n = D.petNames[(Object.keys(s.ach).length + s.crew.length) % D.petNames.length];
    const p = { sp, n, lvl: 1, finds: 0, box: [], next: now + C.every * 1000, happy: now + C.happyMin * 60e3, at: now };
    (s.pets = s.pets || {})[s.at] = p;
    E.count(s, 'pets'); E.touch(s); return p;
  }
  // swap kind (keeps name and level): it is the same pet in a new outfit, as far as the game cares
  function swapPet(s, sp) { if (!pet(s) || !PT[sp] || pet(s).sp === sp) return false; pet(s).sp = sp; E.touch(s); return true; }
  function renamePet(s) { if (!pet(s)) return; const i = D.petNames.indexOf(pet(s).n); pet(s).n = D.petNames[(i + 1) % D.petNames.length]; }

  // what it digs up: mostly its favourite thing; now and then something else
  function rollFind(s, rnd) {
    const fav = PT[pet(s).sp].find, kinds = ['credits', 'alloy', 'parts'];
    if (fav === 'relic') return rnd() < C.relicChance && s.feat.interior ? 'relic' : kinds[Math.floor(rnd() * kinds.length)];
    return rnd() < 0.7 ? fav : kinds[Math.floor(rnd() * kinds.length)];
  }
  // finds pile up in the toy box until it is full (works offline: it catches up)
  function petTick(s, now = Date.now(), rnd = Math.random) {
    const p = pet(s); if (!p) return 0;
    if (p.box.length >= C.box) { p.next = now + petGap(s, now); return 0; }
    let n = 0;
    while (now >= p.next && p.box.length < C.box) { p.box.push(rollFind(s, rnd)); n++; p.next += petGap(s, p.next); }
    if (p.box.length >= C.box) p.next = Math.max(p.next, now);
    if (n) E.touch(s);
    return n;
  }
  // collect the toy box; each find is a bit of friendship, and friendship makes finds bigger
  function collectPet(s, rnd = Math.random) {
    const p = pet(s); if (!p || !p.box.length) return null;
    const inc = E.incomes(s), m = petMult(p), out = { credits: 0, alloy: 0, parts: 0, relicList: [], n: p.box.length, lvlUp: false };
    p.box.forEach(k => {
      const fav = PT[p.sp].find === k ? C.best : 1;
      if (k === 'credits') out.credits += Math.max(100, inc.credits * C.pay.credits) * m * fav;
      if (k === 'alloy') out.alloy += Math.max(20, inc.alloy * C.pay.alloy) * m * fav;
      if (k === 'parts') out.parts += Math.max(1, Math.round(C.pay.parts * (1 + s.reached) * E.partsMult(s) * m * fav));
      if (k === 'relic') out.relicList.push(E.rollRelic(s, rnd));
    });
    s.credits += out.credits; s.credAll += out.credits; s.alloy += out.alloy; s.parts += out.parts; s.partsEver += out.parts;
    p.finds += p.box.length; E.count(s, 'petFinds', p.box.length);
    while (p.lvl < C.maxLvl && p.finds >= C.lvlFinds * p.lvl * (p.lvl + 1) / 2) { p.lvl++; out.lvlUp = true; }
    p.box = []; p.next = Date.now() + petGap(s); E.touch(s);
    return out;
  }
  // a pat on the head: happy for a while (finds come faster)
  function petPet(s, now = Date.now()) {
    const p = pet(s); if (!p) return false;
    const was = p.happy > now; p.happy = now + C.happyMin * 60e3;
    if (!was && p.box.length < C.box) p.next = now + Math.min(p.next - now, petGap(s, now)); // speed up the wait too
    E.count(s, 'pats'); return true;
  }
  const nextFind = (s, now = Date.now()) => (pet(s) && pet(s).box.length < C.box ? Math.max(0, pet(s).next - now) / 1000 : 0);
  const petLvlNeed = p => C.lvlFinds * p.lvl * (p.lvl + 1) / 2; // total finds for the next level

  Object.assign(E, { PT, pet, adopt, swapPet, renamePet, petTick, collectPet, petPet, petGap, petMult, happy, nextFind, petLvlNeed });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
