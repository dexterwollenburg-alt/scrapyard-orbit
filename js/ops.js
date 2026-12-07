// Scrapyard Orbit - salvage operations. Once a day a giant derelict parks nearby for a day. It comes apart in four stages:
// you tap it, and a salvage crew keeps working while you are away. Each stage pays; the vault at the end pays the most.
// Pure rules, shared with tools/sim.js.
(function (root) {
  const E = typeof module !== 'undefined' ? require('./factions.js') : root.E;
  const D = E.D, O = D.ops;

  E.OPEN.ops = s => (s.cnt.bosses || 0) >= D.unlocks.opsBosses;

  const today = now => E.dayKey(now);
  const dayNo = now => { const d = new Date(now); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }; // whole days, unaffected by clock changes
  const hulkOf = op => D.hulks.find(h => h.id === op.h);
  const opDone = op => !!op && op.stage >= O.stages.length;
  const opLive = (op, now = Date.now()) => !!op && !opDone(op) && now < op.end;
  // a new hulk every day (the same one for everybody on that day)
  const todaysHulk = now => D.hulks[((dayNo(now) % D.hulks.length) + D.hulks.length) % D.hulks.length];
  const opReady = (s, now = Date.now()) => !!s.feat.ops && s.opDay !== today(now) && !opLive(s.op, now);
  const tapWork = s => Math.max(1, Math.min(6, Math.floor(E.cutDamage(s))));

  function startOp(s, now = Date.now()) {
    if (!opReady(s, now)) return null;
    const h = todaysHulk(now);
    s.op = { h: h.id, start: now, end: now + O.hours * 3600e3, stage: 0, work: 0, crewAt: now };
    s.opDay = today(now);
    return s.op;
  }
  // what a stage pays: minutes of income (so it is worth the same early and late), rare parts by depth, relics and crates at the end
  function stagePay(s, i) {
    const P = O.pay[i], inc = E.incomes(s), out = {};
    if (P.credits) out.credits = Math.max(200 * (i + 1), inc.credits * P.credits);
    if (P.alloy) out.alloy = Math.max(30 * (i + 1), inc.alloy * P.alloy);
    if (P.parts) out.parts = Math.max(2 * P.parts, Math.round(P.parts * (1 + s.reached) * E.partsMult(s)));
    if (P.relics) out.relics = P.relics; if (P.crates) out.crates = P.crates;
    return out;
  }
  // add work; returns each stage finished on the way, with what it paid
  function opWork(s, n, now = Date.now(), rnd = Math.random) {
    const op = s.op, done = [];
    if (!opLive(op, now)) return done;
    op.work += n;
    while (!opDone(op) && op.work >= O.work[op.stage]) {
      op.work -= O.work[op.stage];
      const pay = stagePay(s, op.stage);
      if (pay.credits) { s.credits += pay.credits; s.credAll += pay.credits; }
      if (pay.alloy) s.alloy += pay.alloy;
      if (pay.parts) { s.parts += pay.parts; s.partsEver += pay.parts; }
      if (pay.relics) pay.relicList = Array.from({ length: pay.relics }, () => E.rollRelic(s, rnd));
      done.push({ stage: op.stage, pay });
      op.stage++;
    }
    if (opDone(op)) { op.work = 0; E.count(s, 'ops'); }
    return done;
  }
  // the crew: one unit of work every crewSec seconds, even while the game is closed
  function opTick(s, now = Date.now(), rnd = Math.random) {
    const op = s.op; if (!op || opDone(op)) return [];
    const until = Math.min(now, op.end), n = Math.floor((until - op.crewAt) / (O.crewSec * 1000));
    if (n <= 0) return [];
    op.crewAt += n * O.crewSec * 1000;
    return opWork(s, n, Math.min(now, op.end - 1), rnd);
  }
  const opProgress = op => (op ? Math.min(O.stages.length, op.stage + (opDone(op) ? 0 : op.work / O.work[op.stage])) : 0);

  Object.assign(E, { hulkOf, opDone, opLive, todaysHulk, opReady, tapWork, startOp, stagePay, opWork, opTick, opProgress });
  if (typeof module !== 'undefined') module.exports = E;
})(this);
