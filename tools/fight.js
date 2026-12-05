// Balance check for the fight mini game: runs fights headless with simulated time and three kinds of pilot
// (still: never touches the screen; sweep: drags side to side; chase: keeps the V under the nearest raider).
// Run: node tools/fight.js [runs per case]
const vm = require('vm'), fs = require('fs'), path = require('path');
const E = require('../js/defense.js'), D = E.D;
let now = 0;
const ctx = { Math, Object, Array, String, Number, JSON, Sfx: { play() {} }, PAL: {}, performance: { now: () => now * 1000 },
  px() {}, hazard() {}, blink: () => true, drawText() {}, textWidth: s => s.length * 4, E };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/dogfight.js'), 'utf8') + '\nthis.Dogfight = Dogfight;', ctx);
const DF = ctx.Dogfight, c = { fillRect() {}, save() {}, restore() {}, translate() {}, set fillStyle(v) {}, set globalAlpha(v) {} };
const runs = +(process.argv[2] || 6); let TS = null; const techState = lv => ({ def: { hangar: 5, tech: Object.fromEntries(D.defense.tech.map(x => [x.id, Math.min(x.max, lv)])) } });
function fight(kind, tier, squad, pilot) {
  let res = null; now = 1;
  DF.start({ kind, tier, raid: true, hp: D.defense.shield.hp, turret: 0, pad: 20, squad: squad.map((f, i) => ({ id: i + 1, t: f.t, n: 'x', st: E.fighterStats(f, TS) })), tech: TS && TS.def.tech }, r => { res = r; });
  let t = 0; DF.point(80, 120, 'down');
  while (DF.fighting() && t < 300) {
    now += 1 / 30; t += 1 / 30; DF.draw(c, null, t, 20, 200);
    const F = DF.peek();
    if (pilot === 'sweep') DF.point(80 + Math.sin(t * 1.6) * 60, 120, 'move');
    if (pilot === 'chase') { const foes = F.foes.filter(e => !e.dead && e.y < 170); const tg = foes.sort((a, b) => b.y - a.y)[0]; if (tg) DF.point(80 + (tg.x - F.fx) * 0.15 + (F.drag ? F.drag.x0 - 80 + (F.fx - F.drag.fx) / 1.15 : 0), 120, 'move'); }
  }
  const F = DF.peek(); const out = { why: F.end && F.end.why, win: F.end && F.end.win, done: F.end ? F.end.done : 0, total: F.end ? F.end.total : 0, lost: F.lost.length, secs: Math.round(t) };
  F.endT = 9; DF.point(0, 0, 'down'); return out;
}
const all5 = lv => ['bulwark', 'phantom', 'lancer', 'valk', 'wasp'].map(t => ({ t, lv }));
const cases = [
  ['starter: 1 Dart lv1', 1, [{ t: 'dart', lv: 1 }], 0],
  ['early: 2 fighters lv3', 2, [{ t: 'dart', lv: 3 }, { t: 'hammer', lv: 3 }], 0],
  ['full: 5 mixed lv1', 1, all5(1), 0],
  ['full + upgrades 3: 5 mixed lv1', 1, all5(1), 3],
  ['strong: 5 mixed lv6, upgrades 5, tier 6', 6, all5(6), 5],
];
for (const [name, tier, squad, up] of cases) { TS = up ? techState(up) : null;
  console.log(name);
  for (const pilot of ['still', 'sweep', 'chase']) {
    const row = [];
    for (const kind of ['pirates', 'aliens', 'meteors']) { let w = 0, lost = 0, secs = 0, done = 0, total = 0; for (let i = 0; i < runs; i++) { const r = fight(kind, tier, squad, pilot); w += r.win ? 1 : 0; lost += r.lost; secs += r.secs; done += r.done; total += r.total; } row.push(`${kind} ${w}/${runs} won, ${Math.round(done / total * 100)}% down, ${(lost / runs).toFixed(1)} lost, ${Math.round(secs / runs)}s`); }
    console.log('  ' + pilot.padEnd(6) + row.join(' | '));
  }
}
