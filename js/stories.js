// Scrapyard Orbit - crew stories. Every so often one of your crew comes to you with something: a stowaway cat, a strange
// crystal, a race. You pick what to do, and it pays off (or not). Some give that crew member a title that makes them better.
// Pure rules, shared with tools/sim.js. Lost when you warp (the crew are).
(function (root) {
  const E = typeof module !== 'undefined' ? require('./ops.js') : root.E;
  const D = E.D, T = D.storyCfg;
  const ST = Object.fromEntries(D.stories.map(x => [x.id, x]));
  const TR = Object.fromEntries(D.traits.map(x => [x.id, x]));
  const between = ([a, b], rnd) => (a + rnd() * (b - a)) * 1000;

  E.OPEN.stories = s => s.crew.length >= D.unlocks.storiesCrew;

  const storyOf = s => (s.story && ST[s.story.id]) || null;
  const storyCrew = s => (s.story ? s.crew.find(c => c.id === s.story.c) || null : null);
  const fill = (txt, c) => txt.replace(/\{n\}/g, c ? c.n.split(' ')[0] : 'Someone');

  // a new story when the timer runs out; it waits for you (only one at a time)
  function storyTick(s, now = Date.now(), rnd = Math.random) {
    if (!s.feat.stories) return null;
    if (s.story && !storyCrew(s)) s.story = null; // they left the crew
    if (s.story) return null;
    if (!s.storyAt) { s.storyAt = now + between(T.first, rnd); return null; }
    const here = E.crewHere(s); // only the crew of the station you are at have stories
    if (now < s.storyAt || !here.length) return null;
    s.storyAt = now + between(T.every, rnd);
    const last = s.storyLast || [];
    const c = here[Math.floor(rnd() * here.length)];
    let pool = D.stories.filter(x => (!x.role || x.role.includes(c.role)) && !last.includes(x.id));
    if (!pool.length) pool = D.stories.filter(x => !x.role || x.role.includes(c.role));
    // stories for their own job come up more often
    const w = pool.map(x => (x.role ? 3 : 1)), tot = w.reduce((a, b) => a + b, 0);
    let r = rnd() * tot, pick = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { pick = pool[i]; break; } }
    s.story = { id: pick.id, c: c.id, at: now };
    s.storyLast = [pick.id, ...last].slice(0, T.noRepeat);
    return { story: pick, crew: c };
  }

  // what an outcome pays, worked out now (income-based, so it is worth the same early and late)
  function payOf(s, o) {
    const inc = E.incomes(s), out = {};
    if (o.credits) out.credits = Math.max(100, inc.credits * o.credits);
    if (o.alloy) out.alloy = Math.max(20, inc.alloy * o.alloy);
    if (o.parts) out.parts = Math.max(1, Math.round(o.parts * (1 + s.reached) * E.partsMult(s)));
    return out;
  }
  // pick option k (0 or 1); returns what happened
  function answerStory(s, k, rnd = Math.random) {
    const st = storyOf(s), c = storyCrew(s); if (!st || !c) { s.story = null; return null; }
    const opt = st.opts[k]; if (!opt) return null;
    const hit = opt.chance === undefined || rnd() < opt.chance, o = hit ? opt.win : opt.miss;
    const out = { crew: c, txt: fill(o.t, c), hit, chance: opt.chance !== undefined, ...payOf(s, o) };
    if (out.credits) { s.credits += out.credits; s.credAll += out.credits; }
    if (out.alloy) s.alloy += out.alloy;
    if (out.parts) { s.parts += out.parts; s.partsEver += out.parts; }
    if (o.xp && c.lvl < E.crewMax(s)) { c.xp += o.xp * E.xpNeed(c.lvl); out.xp = o.xp; }
    if (o.trait) {
      if (!c.trait) { c.trait = o.trait; out.trait = TR[o.trait]; }
      else if (c.lvl < E.crewMax(s)) { c.xp += E.xpNeed(c.lvl); out.xp = (out.xp || 0) + 1; } // already has one: a level's worth of xp instead
    }
    if (o.relic) { if (s.feat.interior) out.relic = E.rollRelic(s, rnd); else { const n = 2 * (1 + s.reached); s.parts += n; s.partsEver += n; out.parts = (out.parts || 0) + n; } }
    if (o.recruit) { const r = E.makeRecruit(s, rnd); r.lvl += 2; s.recruits.unshift(r); s.recruits = s.recruits.slice(0, 5); out.recruit = r; }
    s.storyLog = [{ n: c.n, f: c.id, q: fill(st.t, c), a: opt.n, r: out.txt }, ...(s.storyLog || [])].slice(0, T.log);
    s.story = null; E.count(s, 'stories'); E.touch(s);
    return out;
  }
  // what the buttons say about the odds (honest: "risky" when it can go wrong)
  const optOdds = o => (o.chance === undefined ? '' : o.chance >= 0.7 ? 'likely' : o.chance >= 0.45 ? 'risky' : 'long shot');
  const traitName = c => (c && c.trait && TR[c.trait] ? TR[c.trait].n : '');

  Object.assign(E, { ST, TR, storyOf, storyCrew, storyTick, answerStory, storyText: fill, optOdds, traitName });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
