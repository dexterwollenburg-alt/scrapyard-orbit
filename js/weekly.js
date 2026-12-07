// Scrapyard Orbit - the weekly wreck. One rare wreck a week (the same one for everybody that week): a time trial where you
// tap its sections apart as fast as you can. Only taps count, so it is fair at any point in the game. Medals and your best
// time pay out once each per week (a new best pays up to 3 times a week, so a slow first run can't be farmed). Pure rules, shared with tools/sim.js. Kept when you warp.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./mascot.js') : root.E;
  const D = E.D, K = D.weekly;
  const MOD = Object.fromEntries(K.mods.map(m => [m.id, m]));

  E.OPEN.weekly = s => (s.shipsEver || 0) >= 50;

  // weeks start on Monday (local time); 1 Jan 1970 was a Thursday
  const dayNo = now => { const d = new Date(now); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const weekNo = (now = Date.now()) => Math.floor((dayNo(now) + 3) / 7);
  const weekStart = wk => { const d = new Date((wk * 7 - 3) * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime(); };
  const weekEnds = (now = Date.now()) => weekStart(weekNo(now) + 1);

  // the week's wreck, built from the week number alone
  const cache = {};
  function weekWreck(wk) {
    if (cache[wk]) return cache[wk];
    let q = (wk * 2654435761) % 2147483647 || 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(r() * a.length)];
    for (let i = 0; i < 5 + (wk % 7); i++) r(); // stir: weeks next to each other should not look alike
    const kinds = Object.keys(K.taps), n = K.secs[0] + Math.floor(r() * (K.secs[1] - K.secs[0] + 1));
    const secs = Array.from({ length: n }, (_, i) => (i === 0 ? 'engine' : i === n - 1 ? 'bridge' : pick(kinds)));
    if (!secs.includes('reactor')) secs[1 + Math.floor(r() * (n - 2))] = 'reactor';
    const mod = K.mods[wk % K.mods.length].id;
    const w = { id: 'wk' + wk, wk, seed: 100 + (wk % 997), n: 'The ' + pick(K.adj) + ' ' + pick(K.noun), paint: pick(K.paints), shape: pick(K.shapes), secs, mod };
    w.taps = secs.map(t => Math.max(2, Math.round(K.taps[t] * (mod === 'tough' && (t === 'hull' || t === 'armor') ? 1.5 : mod === 'loose' && (t === 'engine' || t === 'tank') ? 0.5 : 1))));
    // par times: about how fast a quick thumb can do it
    let need = w.taps.reduce((a, b) => a + b, 0);
    if (mod === 'chain') need -= secs.reduce((a, t, i) => a + (t === 'reactor' ? Math.floor(((w.taps[i - 1] || 0) + (w.taps[i + 1] || 0)) / 2) : 0), 0);
    const gold = need * K.tapSec + n * K.moveSec;
    w.par = [0, gold * K.bronze, gold * K.silver, gold].map(x => Math.round(x * 10) / 10);
    return (cache[wk] = w);
  }
  const medalFor = (w, sec) => (sec <= w.par[3] ? 3 : sec <= w.par[2] ? 2 : sec <= w.par[1] ? 1 : 0);

  // this week's record; when a new week starts, last week's goes into the log
  function weekState(s, now = Date.now()) {
    const wk = weekNo(now);
    if (!s.week || s.week.wk !== wk) {
      if (s.week && s.week.best) s.weekLog = [{ wk: s.week.wk, n: weekWreck(s.week.wk).n, best: s.week.best, medal: s.week.medal }, ...(s.weekLog || [])].slice(0, K.log);
      s.week = { wk, best: 0, medal: 0, runs: 0, clears: 0 };
    }
    return s.week;
  }

  // a run: hp per section; the clock starts on the first tap
  function newRun(s, now = Date.now()) { const w = weekWreck(weekState(s, now).wk); return { wk: w.wk, hp: w.taps.slice(), max: w.taps.slice(), start: 0, end: 0 }; }
  function hitRun(run, i, now = Date.now()) {
    const w = weekWreck(run.wk); if (run.end || !(run.hp[i] > 0)) return null;
    if (!run.start) run.start = now;
    run.hp[i]--; const out = { broke: [], done: false };
    if (run.hp[i] <= 0) {
      out.broke.push(i);
      if (w.mod === 'chain' && w.secs[i] === 'reactor') [i - 1, i + 1].forEach(k => {
        if (run.hp[k] > 0) { run.hp[k] = Math.max(0, run.hp[k] - Math.ceil(run.max[k] / 2)); out.chain = true; if (run.hp[k] <= 0) out.broke.push(k); }
      });
    }
    if (run.hp.every(h => h <= 0)) { run.end = now; out.done = true; }
    return out;
  }
  const runTime = (run, now = Date.now()) => (run.start ? ((run.end || now) - run.start) / 1000 : 0);

  // a finished run: best time, medals and the first clear pay once each per week
  function finishRun(s, run, now = Date.now()) {
    if (!run.end || run.paid) return null; run.paid = true;
    const st = weekState(s, now), w = weekWreck(run.wk); if (st.wk !== run.wk) return null;
    const sec = Math.round(runTime(run) * 100) / 100, medal = medalFor(w, sec), inc = E.incomes(s), P = K.pay;
    const out = { sec, medal, first: !st.clears, pb: !!st.best && sec < st.best, oldBest: st.best, credits: 0, parts: 0, crates: 0, relics: 0, newMedals: [] };
    const add = p => { if (!p) return; if (p.credits) out.credits += Math.max(100, inc.credits * p.credits); if (p.parts) out.parts += Math.max(1, Math.round(p.parts * (1 + s.reached) * E.partsMult(s))); if (p.crates) out.crates += p.crates; if (p.relics) out.relics += p.relics; };
    if (out.first) add(P.first);
    if (out.pb && (st.pbPaid || 0) < 3) { add(P.pb); st.pbPaid = (st.pbPaid || 0) + 1; }
    for (let m = st.medal + 1; m <= medal; m++) { add(P.medal[m]); out.newMedals.push(m); }
    st.clears++; st.runs++; if (!st.best || sec < st.best) st.best = sec; st.medal = Math.max(st.medal, medal);
    if (!s.bestWeek || sec < s.bestWeek.sec) s.bestWeek = { sec, wk: run.wk };
    s.credits += out.credits; s.credAll += out.credits; s.parts += out.parts; s.partsEver += out.parts;
    out.relicList = Array.from({ length: out.relics }, () => E.rollRelic(s));
    E.count(s, 'weekly'); if (medal === 3) E.count(s, 'golds'); E.touch(s);
    return out;
  }

  Object.assign(E, { WMOD: MOD, weekNo, weekStart, weekEnds, weekWreck, medalFor, weekState, newRun, hitRun, runTime, finishRun });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
