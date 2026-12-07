// Scrapyard Orbit - pixel art: palette, sprites, a 3x5 pixel font, station modules and list icons.
// Everything is drawn with whole pixels (fillRect) on small canvases that CSS scales up.
const PAL = {
  k: '#0b0d1a', g: '#3b4252', G: '#6b7387', w: '#c9d1e0', W: '#ffffff',
  o: '#f08a24', y: '#ffd34d', r: '#e2453c', R: '#8c2232', b: '#2a6fdb', B: '#173a7a',
  c: '#4fd6e8', p: '#9b5cff', P: '#4d2a8a', n: '#7a4a32', N: '#b5733f', l: '#3fbf5a', L: '#a6f06a', s: '#1d2135',
  f: '#f2c9a0', h: '#3a2418', m: '#2a3048', t: '#141826',
};

// sprites face right. '.' is empty. Rows may be different lengths.
const SPR = {
  // the drones as they sit in their flight bays (Yard, Drones): bigger and more detailed than the ones out in space
  bay_claw: ['...............kkk', '.....kkkkk....kwwwk', '...kkwwwwGkk..kwgwk', '..kwwwwwwGGGk.kwwGk', '..kGGGWccGGGkkGGkGGk..k', '.kGGGGcccGGGGGGk.kGkkkwk', '.kGGGGGGGGGGGGk..kGkwwk', '.kGGGGGGGGGGGk...kGggkkk', '..kooooooooGk.....kggwww', '..kgggggggggk......kwkkk', '...kkgggggkk........kwk', '..kggkkkkggk.........kwk', '...kk....kk...........k'],
  bay_drone: ['kkkkkkkk...k....kkkkkkkk', 'wwwGwwwwk.krk..kwwwGwwww', 'kkkkgkkk..kgk...kkkgkkkk', '...kggkkkkkgkkkkkkggk', '....kggwwwwwwwwwwggk', '.....kkGGGGGWcccGkk', '......kGGGGGccccGk', '......kGGGGGGGGGGk', '......kGoooGGGGGGk', '......kggggggggggk', '.......kkgkkkkgkk', '.......kgk....kgk', '.......kok.....kok'],
  bay_tug: ['........kkkkkkk', '.....kkkwwwwwwGkkk..kk', '....kwywwwwwwwcGGGkkwwk', 'kkkkwwowwwwwcWcccGGkggk', 'gggGGGyGGGGcccccccGGggk', 'yggGGGoGGGGGcccccGGGggkkk', 'ogGGGGyGGGGGGGcGGGGGggGGGk', 'gggGGGoGGGGGGGGGGGGGggkkGk', 'gggGGGyGGGGGGGGGGGGGggkGk', 'kkkkggoggggggggggggkggkk', '....kgygggggggggggkkggk', '.....kokgggggggkkk..kk', '.....kykkkkkkkk'],
  bay_net: ['............kkkkkkkkkkk', '...........kGGWWWWWWWwwk', '.kkkkkkkkkkkGGrrrrrrrwwk', 'kwwwwwwwwwwwGGkkkkkkkkk', 'kGGGGGGGGGGGGGkG.G.G', 'kGGccGggggGGGGk.G.G.G', 'kGGccGGGGGGGGGkG.G.G', 'kGGGGGggggGGGGk.G.G.G', 'kGGGGGGGGGGGGGkG.G.G', 'kgggggggggggGGkkkkkkkkk', '.kkkkkkkkkkkGGbbbbbbbwwk', '...........kGGBBBBBBBwwk', '............kkkkkkkkkkk'],
  bay_crew: ['.......kkkkkkkkk', '....kkkwwwwwwwwGkkk', '..kkwwwwwwwwwwwGGGGkk', '.kGGGGGGcfccfccfccGGGk', 'kGGGGGGGcbccbccbccGGGGk', 'oGGGGGGGGGGGGGGGGGGGGGk', 'kGGGGGGGGGGGGGGGGGGGGGkk', '.kGooooooooooooooooGGkGGko', '..kkgggggggggggggggkk.kk', '....kkkgggggggggkkk', '.......kkkkkkkkk'],
  bay_barge: ['.....kkkkk.kkkkk.kkkkk', '....kNNNNNkyyyyykNNNNNk', '....knnhnnkNNhNNknnhnnk', '...kknnnnnkNNNNNknnnnnkkkk', 'kkkwwwwwwwwwwwwwwwwwwwwwwwkkkk', 'gggGGGGGGGGGGGGGGGGGGGGGGGwwwwk', 'oggGGGGGGGGGGGGGGGGGGGGGGGGWcGk', 'gggGGGGGGGGGGGGGGGGGGGGGGGGccGk', 'oggGGGGGGGGGGGGGGGGGGGGGGGGGGGk', 'gggGyyGGyyGGyyGGyyGGyyGGyyGGGGk', 'kkkgggggggggggggggggggggggkkkk', '...kkkkkkkkkkkkkkkkkkkkkkk'],
  bay_swarm: ['.....kkkkkkkkkk', '....kggggggggggk', '.....kwwwwwwwwk..p', '.p...kGGGGGGGGk', '.....kGGpPPPGGk', '....LkGGPWPPGGk', '.....kGGPPpPGGk', '.....kGGPPPpGGk...p', '...p.kGGpPLPGGk', '.....kGGPpPPGGk', '.....kGGPPpPGGk..L', '.....kGGGGGGGGk', '..p..kggggggggk.p', '....kggggggggggk', '.....kkkkkkkkkk'],
  bay_tether: ['.kkkkkkkkkkk', 'kbBBbBBbBBbBk', 'kbBBbBBbBBbBk.....k', 'kbbbbbbbbbbbk..kkkckkk', 'kbBBbBBbBBbBk.kccccccck', '.kkkkkgkkkkk.kccckkkccck', '.kwwwwwwwwwk.kcckkkkkcck', '.kGGGGGGGGGkkkckkWWWkkck', '.kGGccGoooGGGcckkWWWkkcc', '.kGGccGGGGGkkkckkWWWkkck', '.kGGGGGGGGGk.kcckkkkkcck', '.kgggggggggk.kccckkkccck', '..kkkkkkkkk...kccccccck', '...............kkkckkk', '..................k'],
  bay_crawl: ['..........kkkkk', '.......kkkwwwwwkkk', '.....kkwwwwwwwwGGGkk', '....kwggggggggggGGGGk', '....kGGGGGGGGGGGGGWrk', '...kGGGGGGGGGGGGGGrrGk', '....kGGGgggggggGGGGGkwk', '....kGGGGGGGGGGGGGGGkkwk', '....kggggggggggggggkkwk', '...kgkkkkkgggggkkkkgkk', '...kgk....kgkkk....kgk', '..kgk.....kgk......kgk', '.kgk.....kgk........kgk', '.kgk.....kgk........kgk'],
  bay_rake: ['.........................kkk', '.......................kkPPPkk', 'kkkkk.................kPPpppPPk', 'wwwwwk......kk.......kPWptttpPPk', 'GGGGGkkkkkkkggkkkkkkkkPptttttpPk', 'GGoGGwwwwwwwggwwwwwwwPptttttttpP', 'GGyGGGGGGGGGggGGGGGGGPptttttttpP', 'GGGGGkkkkkkkggkkkkkkkPptttttttpP', 'gggggk......kk.......kPptttttpPk', 'kkkkk................kPPptttpWPk', '......................kPPpppPPk', '.......................kkPPPkk', '.........................kkk'],
  bay_hive: ['...............kkkkkk', '..............kwwwwwwk', '..............kGccccGk', '..............kGGGGGGk', '...kkkkkkkkkkkkggggggkkkkk', '..kwwwwwwwwwwwwwwwwwwwwwwwk', 'kkkGGGGGGGGGGGGGGGGGGGGGGGkkk', 'gggGGGGGGGGGGGGGGGGGGGGGGGwwwkk', 'oggGGyyyyGGyyyyGGyyyyGGGGGGGGGGk', 'gggGGttttGGttttGGttttGGGGGGGGGGk', 'oggGGttttGGttttGGttttGrGrGGGGGGk', 'gggGGttttGGttttGGttttGGGGGGGGkk', 'kkkgggggggggggggggggggggggkkk', '...kkkkkkkkkkkkkkkkkkkkkkk'],
  bay_forge: ['..........kgggk', '........kkkgggkkk', '.......kggGGGGGggk', '......kgGGkkkkkGGgk', '.....kgGkkkkkkkkkGgk', '....kgGk.koooook.kGgk', '....kgGkkooyyyookkGgk', '....kGkkooyyyyyookkGk', '...kgGkkoyyWWWyyokkGgk', '...kgGkkoyyWWWyyokkGgk', '...kgGkkoyyWWWyyokkGgk', '....kGkkooyyyyyookkGk', '....kgGkkooyyyookkGgk', '....kgGk.koooook.kGgk', '.....kgGkkkkkkkkkGgk', '......kgGGkkkkkGGgk', '.......kggGGGGGggk', '........kkkgggkkk'],
  claw: ['..kkk...', '.kGwGk..', 'kGGGGkkk', '.kkkk.kG', '......kG', '.....kk.'],
  drone: ['k.....k', 'Gk...kG', '.kwwwk.', 'kGcGGGk', '.kkkkk.'],
  tug: ['..kkkk...', '.kGGGGkk.', 'kGwcGGGok', 'kGGGGGGyk', '.kGGGGkk.', '..kkkk...'],
  net: ['krk.kbk', 'kRk.kBk', 'kRk.kBk', 'kGkkkGk', '.kGGGk.', '..kkk..'],
  crew: ['...kkk....', '..kwcwk...', '.kGGGGGk..', 'kGrGGGrGkoy', '.kGGGGGk..', '..k...k...'],
  barge: ['...kkkkkkkk....', '..knNnNnNnNk...', '.kGGGGGGGGGGk..', 'kGGwcGGGGGGGGkk', 'kGGGGGGGGGGGGoy', '.kkkkkkkkkkkk..'],
  swarm: ['.p...p.', '..p.p..', 'p..L..p', '..p.p..', '.p...p.'],
  tether: ['..kkk..', '.kcccks', 'kcwWwck', '.kccck.', '..kGk..', '..kGk..', '.kGGGk.'],
  crawl: ['k.k...k.k', '.kGkkkGk.', '..kGrGk..', '.kGGGGGk.', 'k.k...k.k'],
  rake: ['..kpk....', '.kpWpk...', 'kpWkWpGGG', '.kpWpk...', '..kpk....'],
  pod: ['.kkkkk.', 'kGwGGGk', 'kGcGrGk', 'kGGGGGk', '.kkkkk.'],
  // resources and misc icons
  scrap: ['..k.k..', '.kGkGk.', 'kGGwGGk', '.kGkGk.', 'kGGwGGk', '.kGkGk.', '..k.k..'],
  credits: ['.kkkkk.', 'kyyyyyk', 'kyokoyk', 'kyokoyk', 'kyyyyyk', '.kkkkk.'],
  alloy: ['...kkkk', '..kwwWk', '.kwwwGk', 'kGGGGkk', 'kGGGGk.', 'kkkkk..'],
  chart: ['k.....k', '.kbbbk.', 'kbWbyBk', 'kbbBbbk', 'kByBbWk', '.kbbbk.', 'k.....k'],
  star: ['...y...', '...y...', 'yyyWyyy', '.yyWyy.', '..yyy..', '.yy.yy.', 'y.....y'],
  bell: ['....kk....', '...kyyk...', '..kyyyyk..', '.kyyWyyyk.', '.kyWyyyyk.', '.kyWyyyyk.', '.kyyyyyyk.', 'kyyyyyyyyk', 'kyyyyyyyyk', 'kkkkkkkkkk', '...koook..', '....kk....'],
  glove: ['.kkkk.', 'kGGGGk', 'kGGGGk', 'kGwGGk', '.kGGk.', '.kooko'],
  torch: ['......y', '.....oy', 'kkkkkko', 'kGGGGk.', 'kGwGGk.', 'kkkkkk.'],
  press: ['kkkkkkk', 'kGGGGGk', 'kkkgkkk', '..kgk..', 'kkkgkkk', 'kyyyyyk', 'kkkkkkk'],
  medal: ['.k...k.', '.rk.kr.', '..rkr..', '.kyyyk.', 'kyyWyyk', 'kyyyyyk', '.kyyyk.'],
  lock: ['.kkk.', 'k...k', 'kkkkk', 'kGwGk', 'kGGGk', 'kkkkk'],
  flask: ['..kkk..', '..kwk..', '..kwk..', '.kwwwk.', 'kLLLLLk', 'kLlLLlk', 'kLLLlLk', '.kkkkk.'],
  parts: ['.k.k.k.', 'kckckck', '.kcWck.', 'kcWWWck', '.kcWck.', 'kckckck', '.k.k.k.'],
  // new drones
  hive: ['....kkkk.......', '..kkGGGGkk.....', '.kGwwGGGGGkk...', 'kGcGGGGGGGGGkk.', 'kGGGGyGyGyGGGGo', '.kkGGGGGGGGkkk.', '...kkkkkkkk....'],
  forge: ['..kkkkk..', '.kooyook.', 'koyWWWyok', 'kyWWWWWyk', 'koyWWWyok', '.kooyook.', '..kkkkk..'],
  // menu icons
  person: ['..hhh..', '.hfffh.', '.kfkfk.', '..fff..', '.kbbbk.', 'kbbybbk', '.kb.bk.'],
  wrench: ['.kk....', 'kwGk...', '.kGk...', '..kGk..', '...kGk.', '....kGk', '.....kk'],
  rocket: ['...k...', '..kWk..', '..kck..', '.kwwwk.', '.kwrwk.', 'kkwwwkk', '.yo.oy.'],
  paper: ['kkkkk.', 'kwwwkk', 'kwggwk', 'kwwwwk', 'kwggwk', 'kwwwwk', 'kkkkkk'],
  skull: ['.kkkkk.', 'kwwwwwk', 'kwrwrwk', 'kwwwwwk', '.kwkwk.', '.kwwwk.', '..kkk..'],
  calendar: ['krkkrk', 'kkkkkk', 'kwwwwk', 'kwgrwk', 'kwwwwk', 'kkkkkk'],
  graph: ['k......', 'k....L.', 'k...L.L', 'k.L.L..', 'kL.L...', 'k......', 'kkkkkkk'],
  cutbot: ['.kkk.', 'kGcGk', 'kwGGk', '.kkk.', '..o..'],
  bolt: ['..yk', '.yk.', 'yyyk', '.yk.', 'yk..'],
  crate: ['kkkkkkk', 'kNnNnNk', 'kkkkkkk', 'kNnNnNk', 'kNnNnNk', 'kkkkkkk'],
  // gear
  arm: ['kk.....', 'kGk....', '.kGkkk.', '..kGGGk', '...k.wk', '.....kk'],
  plate: ['kkkkkk', 'kcwcck', 'kccwck', 'kcwcck', 'kkkkkk'],
  chip: ['.k.k.k.', 'kkkkkkk', 'kgLgggk', 'kggLggk', 'kgggLgk', 'kkkkkkk', '.k.k.k.'],
  lance: ['......y', '.....oy', '....ko.', '...kGk.', '..kGk..', '.kGk...', 'kkk....'],
  antenna: ['k.....k', '.k...k.', '..k.k..', '...c...', '...k...', '..kGk..', '.kkkkk.'],
  sieve: ['kkkkkkk', 'kGkGkGk', '.kGkGk.', '..kck..', '...c...', '..c.c..'],
  radar: ['..kkk..', '.k...k.', 'k..c..k', 'k.cWc.k', 'k..c..k', '.k.k.k.', '..kkk..'],
  // relics: six sets of four
  navy0: ['.b...b.', '.bk.kb.', '..bkb..', '.kyyyk.', 'kyyWyyk', 'kyyoyyk', '.kyyyk.'],
  navy1: ['..ooo..', '.oWwWo.', 'owwrwwo', 'owwkwwo', 'owwbwwo', '.oWwwo.', '..ooo..'],
  navy2: ['kbbbbb.', 'kbWbWb.', 'kbbrbb.', 'kbbbbb.', 'k......', 'k......', 'k......'],
  navy3: ['...r...', '.rrkrr.', '.r.k.r.', 'rkkWkkr', '.r.k.r.', '.rrkrr.', '...r...'],
  guild0: ['.......', '..kkkk.', '.kyWyyk', 'kyyyyok', 'koooook', 'kkkkkk.', '.......'],
  guild1: ['kkkkkk.', 'kcccck.', 'kcWcck.', 'kcccck.', 'kwggwk.', 'kwwwwk.', 'kkkkkk.'],
  guild2: ['..rrr..', '.rRRRr.', 'rRryrRr', 'rRyyyRr', 'rRryrRr', '.rRRRr.', '..rrr..'],
  guild3: ['..kkk..', '.kyyyk.', 'kyoWoyk', 'kyWoWyk', 'kyoWoyk', '.kyyyk.', '..kkk..'],
  core0: ['..kkk..', '.koyok.', 'koyWyok', 'koyyyok', 'krooork', '.krrrk.', '..kkk..'],
  core1: ['.kkkkk.', '.kNNNk.', '.knnnk.', '.koook.', '.kyyyk.', '.kgggk.', '.kkkkk.'],
  core2: ['...k...', '..kyk..', '.koyWk.', '.koyyk.', '.krook.', '..krk..', '...k...'],
  core3: ['.kkkkk.', 'kgGGGgk', 'kGoGoGk', 'kGGoGGk', 'kGoGoGk', 'kgGGGgk', '.kkkkk.'],
  alien0: ['.kkkkk.', 'kLLLLLk', 'kLWLlLk', 'kLlLLLk', 'kLLLlLk', 'kLLLLLk', '.kkkkk.'],
  alien1: ['k......', 'kck....', 'kcpk...', 'kcccck.', 'kcWcpck', 'kccccck', 'kkkkkkk'],
  alien2: ['.......', '..kkk..', '.kpppk.', 'kpLWLpk', '.kpppk.', '..kkk..', '.......'],
  alien3: ['..kkk..', '.kGGGk.', 'kGpGpGk', 'kGGpGGk', 'kGpGpGk', '.kGGGk.', '..kkk..'],
  pirate0: ['......r', '.....rk', '....rk.', '...rk..', '.ork...', '.yo....', 'k.k....'],
  pirate1: ['.kkkkk.', 'kwwwwwk', 'kwkwkwk', 'kwwwwwk', '.kwkwk.', '..kkk..', '.......'],
  pirate2: ['.......', 'kkkkkkk', 'kyLyLyk', 'kLyyyLk', 'kyLyLyk', 'kkkkkkk', '.k.k.k.'],
  pirate3: ['.....kk', '....kwk', '...kGk.', '..kGk..', '.knk...', 'knk....', 'kk.....'],
  explorer0: ['kooo...', 'koyoo.o', 'kooooo.', 'koo.o..', 'k......', 'k......', 'k......'],
  explorer1: ['.kkkkk.', 'knNNNNk', 'knwwwNk', 'knNNNNk', 'knwwwNk', 'knNNNNk', '.kkkkk.'],
  explorer2: ['..kkk..', '.kGGGk.', 'kGcccGk', 'kGcWcGk', 'kGGGGGk', 'kNkkkNk', '.......'],
  explorer3: ['...y...', '..yoy..', '...r...', '..krk..', '..krk..', '..kwk..', '..kkk..'],
};
// gear recipe -> its little picture; crew role -> suit colour
const GEAR_SPR = { servo: 'arm', plating: 'plate', chip: 'chip', edge: 'torch', lance: 'lance', antenna: 'antenna', sifter: 'sieve', smelter: 'alloy', detector: 'radar', whistle: 'pod' };
const ROLE_COL = { cutter: 'o', engineer: 'y', pilot: 'b', trader: 'l', scientist: 'w', scav: 'p' };

function drawSprite(ctx, name, x, y, flip = false, pal = PAL, alpha = 1) {
  const rows = SPR[name]; if (!rows) return;
  const w = Math.max(...rows.map(r => r.length));
  if (alpha !== 1) ctx.globalAlpha = alpha;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i]; if (ch === '.') continue;
      ctx.fillStyle = pal[ch] || PAL[ch];
      ctx.fillRect(Math.round(x + (flip ? w - 1 - i : i)), Math.round(y + j), 1, 1);
    }
  });
  if (alpha !== 1) ctx.globalAlpha = 1;
}
const sprSize = name => { const r = SPR[name]; return [Math.max(...r.map(x => x.length)), r.length]; };
// a bay drone with its upgrades on it (Yard, Drones and Upgrades): each of the 8 upgrade tiers bolts a new part onto the hull,
// on top of the ones before, so the shape grows as you upgrade. 1 Tuned: a tail fin. 2 Reinforced: riveted armour plates on top
// and a ram on the nose. 3 Overclocked: a big booster engine at the back. 4 Military: a gun turret. 5 Alien-tech: an antenna dish
// and green running lights. 6 Quantum: a glowing emitter pod underneath. 7 Void-forged: purple spikes along the back.
// 8 Starborn: a gold wing and gold trim. Made once per drone and tier, kept as its own sprite. Every tier has the same size
// (room is left around the hull for all the parts), so the drone never jumps about as parts go on.
const BAY_PAD = { L: 6, T: 6, R: 5, B: 5 };
const upLevel = (s, id) => { let n = 0; for (let t = 0; t < 8; t++) if (s.ups[id + t]) n++; return n; };
function bayUp(id, lvl) {
  const base = SPR['bay_' + id] ? 'bay_' + id : id;
  const name = base + '@' + lvl; if (SPR[name]) return name;
  const rows = SPR[base], w = Math.max(...rows.map(r => r.length)), h = rows.length, { L: OX, T: OY, R, B } = BAY_PAD;
  const g = Array.from({ length: h + OY + B }, () => Array(w + OX + R).fill('.'));
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) g[y + OY][x + OX] = r[x]; });
  const at = (x, y) => (g[y] && g[y][x]) || '.', set = (x, y, c) => { if (g[y] && x >= 0 && x < g[y].length) g[y][x] = c; };
  // stamp a little picture (rows of letters, '.' leaves what is there) with its top-left at x, y
  const stamp = (pic, x, y) => pic.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') set(x + i, y + j, r[i]); });
  const span = y => { let l = -1, r = -1; for (let x = 0; x < g[y].length; x++) if (g[y][x] !== '.') { if (l < 0) l = x; r = x; } return [l, r, l < 0 ? 0 : r - l + 1]; };
  const surf = x => { for (let y = 0; y < g.length; y++) if (at(x, y) !== '.') return y; return OY + h - 1; };
  const belly = x => { for (let y = g.length - 1; y >= 0; y--) if (at(x, y) !== '.') return y; return OY; };
  // the hull's body: the run of columns at least half as tall as the tallest (so arms, claws and legs are left out);
  // its back (l), nose (r) and middle row
  const colH = x => { let n = 0; for (let y = 0; y < g.length; y++) if (at(x, y) !== '.') n++; return n; };
  let maxH = 0, best = OX; for (let x = 0; x < g[0].length; x++) { const n = colH(x); if (n > maxH) { maxH = n; best = x; } }
  let l = best, r = best; while (colH(l - 1) >= maxH * 0.5) l--; while (colH(r + 1) >= maxH * 0.5) r++;
  let bTop = 99, bBot = 0; for (let x = l; x <= r; x++) { bTop = Math.min(bTop, surf(x)); bBot = Math.max(bBot, belly(x)); }
  const mid = Math.round((bTop + bBot) / 2), back = span(mid)[0] >= 0 ? Math.max(0, Math.min(l, span(mid)[0])) : l;
  const X = f => Math.round(l + (r - l) * f), meta = {};
  if (lvl >= 1) { const x = X(0.08); stamp(['k...', 'kok.', 'kook', 'kGGk'], x, surf(x + 1) - 3); }                                    // tail fin
  if (lvl >= 2) {                                                                                                                       // armour plates + ram
    const x0 = X(0.3), x1 = X(0.78);
    for (let x = x0; x <= x1; x++) { const y = surf(x); set(x, y - 1, 'k'); set(x, y, (x - x0) % 3 === 1 ? 'n' : 'N'); if (at(x, y + 1) !== 'k' && at(x, y + 1) !== '.') set(x, y + 1, 'N'); }
    set(x0 - 1, surf(x0), 'k'); set(x1 + 1, surf(x1), 'k');
    { let e = r; while (at(e + 1, mid) !== '.' && e < r + 2) e++; stamp(['kk..', 'NNk.', 'NnNk', 'NNk.', 'kk..'], e - 1, mid - 2); }
  }
  if (lvl >= 3) { stamp(['.kkkkkk', 'koGGGGk', 'kywGGGk', 'koGGGGk', '.kkkkkk'], back - 5, mid - 2); meta.flame = [back - 5, mid]; }            // booster engine
  if (lvl >= 4) { const x = X(0.55), y = surf(x + 1); stamp(['.kkkkkkkkk', 'kGGkwwwwwr', 'kGwGkkkkkk', 'kgggk.....'], x - 1, y - 3); meta.muzzle = [x + 8, y - 2]; } // gun turret
  if (lvl >= 5) {                                                                                                                       // antenna dish + running lights
    const x = X(0.25), y = surf(x + 2); stamp(['k...k', 'kLLLk', '.kgk.', '.kgk.', '.kgk.'], x, y - 4); meta.antenna = [x + 2, y - 4];
    for (let xx = l + 3; xx < r - 2; xx += 5) if ('Gg'.includes(at(xx, mid))) set(xx, mid, 'L');
  }
  if (lvl >= 6) { const x = X(0.5), y = belly(x); stamp(['kgggk', '.kck.', 'kcWck', '.kck.', '..k..'], x - 2, y); meta.pod = [x, y + 2]; } // quantum pod
  if (lvl >= 7) {                                                                                                                       // void spikes
    for (let x = X(0.15); x < X(0.48); x += 4) { const y = surf(x + 1); stamp(['.k.', 'kpk', 'kPk'], x, y - 2); }
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (at(x, y) === 'g') set(x, y, 'P');
  }
  if (lvl >= 8) {                                                                                                                       // gold wing + trim
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (at(x, y) === 'w') set(x, y, 'y');
    const x = X(0.12); stamp(['kk......', 'kyyk....', '.kyyyk..', '..kywyyk', '...kkkkk'], x, mid - 3);
  }
  SPR[name] = g.map(r => r.join(''));
  SPR_META[name] = meta;
  return name;
}
const SPR_META = {};
// a sprite drawn big, with real detail rather than bigger blocks (the refit bay's cradle): k pixels for every pixel of the sprite,
// the black outlines kept 1 pixel thin (so slopes come out smooth), every surface lit from above with a highlight and a shadow edge,
// panel seams and rivets on the hull, a glint on the glass, rivets on bronze armour and a shine on gold. Kept once made.
const HD = {};
function hdSprite(name, k) {
  const key = name + '#' + k; if (HD[key]) return HD[key];
  const rows = SPR[name], w = Math.max(...rows.map(r => r.length)), h = rows.length, W = w * k, H = h * k;
  const at = (x, y) => (rows[y] && rows[y][x]) || '.', fill = ch => ch !== '.' && ch !== 'k';
  const o = new Array(W * H).fill(null), src = new Array(W * H).fill('.'); // o: letter per big pixel ('k' line, null empty); src: which letter it came from
  const mid = (k - 1) / 2, dir = i => (i < mid - 0.01 ? -1 : i > mid + 0.01 ? 1 : 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = at(x, y); if (ch === '.') continue;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
      const X = x * k + i, Y = y * k + j; let v = ch;
      if (ch === 'k') {
        const dx = dir(i), dy = dir(j);
        if (!dx && !dy) v = 'k';
        else if (!dx || !dy) { const n = at(x + dx, y + dy); v = n === '.' ? null : n; }
        else { const a = at(x + dx, y), b = at(x, y + dy), d = at(x + dx, y + dy);
          if (d === 'k' && !(a === 'k' && b === 'k') && a !== 'k' && b !== 'k') v = 'k';
          else if (fill(a) || fill(b)) v = fill(a) ? a : b; else if (fill(d)) v = d; else if (a === '.' || b === '.' || d === '.') v = null; else v = 'k'; }
      }
      o[Y * W + X] = v; src[Y * W + X] = ch;
    }
  }
  // the outer edge: a filled pixel touching empty becomes the outline, so every shape is closed with a thin line
  const get = (X, Y) => (X < 0 || Y < 0 || X >= W || Y >= H) ? null : o[Y * W + X];
  const edge = [];
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const v = get(X, Y); if (v && v !== 'k' && (!get(X - 1, Y) || !get(X + 1, Y) || !get(X, Y - 1) || !get(X, Y + 1))) edge.push(Y * W + X); }
  for (const i of edge) o[i] = 'k';
  // colours: each letter's base colour with a lighter and a darker tone
  const hex = c => { c = PAL[c] || c; return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const mix = (a, b, f) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',') + ')';
  const tone = {}; const T = (ch, n) => { if (!tone[ch]) { const b = hex(ch); tone[ch] = [mix(b, [0, 0, 0], 0.42), mix(b, [0, 0, 0], 0.2), mix(b, b, 0), mix(b, [255, 255, 255], 0.3), mix(b, [255, 255, 255], 0.62)]; } return tone[ch][n + 2]; };
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const open = (X, Y) => { const v = get(X, Y); return !v || v === 'k'; };
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const v = get(X, Y); if (!v) continue;
    if (v === 'k') { g.fillStyle = PAL.k; g.fillRect(X, Y, 1, 1); continue; }
    let n = 0; // light from the top left
    if (open(X, Y - 1)) n = 2; else if (open(X, Y - 2) && k > 2) n = 1;
    else if (open(X, Y + 1)) n = -2; else if (open(X, Y + 2) && k > 2) n = -1;
    else if (open(X - 1, Y)) n = 1; else if (open(X + 1, Y)) n = -1;
    if (v === 'W') n = Math.max(0, n);
    g.fillStyle = T(v, n); g.fillRect(X, Y, 1, 1);
  }
  // details on top: hull seams and rivets, glass glints, armour rivets, gold shine, a stripe with a light line
  const P = (col, X, Y) => { if (get(X, Y) && get(X, Y) !== 'k') { g.fillStyle = col; g.fillRect(X, Y, 1, 1); } };
  const inside = (x, y, ch) => at(x, y) === ch && at(x - 1, y) === ch && at(x + 1, y) === ch && at(x, y - 1) === ch && at(x, y + 1) === ch;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = at(x, y), X = x * k + Math.floor(k / 2), Y = y * k + Math.floor(k / 2);
    if ((ch === 'G' || ch === 'g') && at(x - 1, y) === ch && at(x + 1, y) === ch && x % 4 === 0) { for (let j = 0; j < k; j++) P(T(ch, -2), x * k, y * k + j); }
    if (ch === 'G' && inside(x, y, 'G') && (x * 7 + y * 3) % 5 === 0) { P(T('G', 2), X, Y); P(T('G', -2), X + 1, Y + 1); }
    if ((ch === 'c' || ch === 'L') && !fill(at(x - 1, y - 1)) && !fill(at(x, y - 1))) { P('#ffffff', X - 1, Y - 1); P('#ffffff', X, Y - 1); P('#ffffff', X - 1, Y); }
    if (ch === 'n') { P(T('y', 1), X, Y); P(T('n', -2), X + 1, Y + 1); }
    if (ch === 'N' && at(x, y - 1) !== 'N' && at(x, y - 1) !== 'n') for (let i = 0; i < k; i++) P(T('N', 2), x * k + i, y * k);
    if (ch === 'y' && (x + y) % 3 === 0) P('#ffffff', X, Y);
    if (ch === 'o' && at(x - 1, y) === 'o') { P(T('y', 0), X, Y); if (x % 3 === 0) for (let j = 0; j < k; j++) P(T('o', -2), x * k, y * k + j); }
    if (ch === 'P' && (x * 5 + y * 3) % 7 === 0) P('#c9a6ff', X, Y);
  }
  return (HD[key] = { c, w: W, h: H, k });
}

// ---- 3x5 pixel font for numbers in the scene ----
const FONT = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
  '+': '000010111010000', '.': '000000000000010', 'K': '101101110101101', 'M': '101111111101101', 'B': '110101110101110',
  'T': '111010010010010', 'Q': '111101101111001', 'a': '000011101101011', 'i': '010000010010010', 'e': '000111111100011', 'x': '000101010101000',
  'S': '011100010001110', 'p': '000110101110100', 'O': '111101101101111', 'D': '110101101101110', 'G': '011100101101011', 'L': '100100100100111',
  'R': '110101110101101', 'A': '010101111101101', 'C': '011100100100011', 'E': '111100110100111', 'F': '111100110100100', 'H': '101101111101101',
  'I': '111010010010111', 'N': '110101101101101', 'P': '110101110100100', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101',
  'Y': '101101010010010', '<': '001010100010001', '>': '100010001010100', ':': '000010000010000', 'Z': '111001010100111', 'X': '101101010101101', 'K': '101101110101101', '!': '010010010000010', '-': '000000111000000', '/': '001001010100100', 'J': '001001001101010', '?': '111001010000010', "'": '010010000000000', '%': '101001010100101', ' ': '000000000000000', '/': '001001010100100', '-': '000000111000000', 'J': '001001001101111',
};
function drawText(ctx, str, x, y, col = '#fff', shadow = '#0b0d1a') {
  str = String(str);
  const draw = (ox, oy, c) => {
    ctx.fillStyle = c;
    let cx = ox;
    for (const ch of str) {
      const g = FONT[ch] || FONT[ch.toUpperCase()] || FONT[' '];
      for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(Math.round(cx + i % 3), Math.round(oy + Math.floor(i / 3)), 1, 1);
      cx += 4;
    }
  };
  if (shadow) draw(x + 1, y + 1, shadow);
  draw(x, y, col);
}
const textWidth = str => String(str).length * 4 - 1;


// ---- station decorations (Station, Style). (x, y) = the point it stands on, on top of the truss ----
function drawDecor(ctx, id, x, y, t, len = 12) {
  x = Math.round(x); y = Math.round(y);
  if (id === 'lights') { // a string of big bulbs on a sagging wire; len = how far each side
    const cols = ['r', 'y', 'L', 'c', 'p'], SPAN = 12;
    for (let dx = -len; dx <= len; dx++) { if (Math.abs(dx) < 11 && len > 12) continue; const f = ((dx + len) % SPAN) / SPAN, sag = Math.round(Math.sin(f * Math.PI) * 3); px(ctx, 'k', x + dx, y + sag); }
    for (let i = 0, dx = -len + 2; dx <= len - 2; dx += 4, i++) {
      if (Math.abs(dx) < 12 && len > 12) continue;
      const f = ((dx + len) % SPAN) / SPAN, sy = y + Math.round(Math.sin(f * Math.PI) * 3) + 1, on = blink(t, 0.9, i * 0.37), c = cols[i % 5];
      if (on) { ctx.globalAlpha = 0.35; px(ctx, c, x + dx - 1, sy - 1, 4, 4); ctx.globalAlpha = 1; }
      px(ctx, 'k', x + dx, sy, 2, 3); px(ctx, on ? c : 'G', x + dx, sy + 1, 2, 2); if (on) px(ctx, 'W', x + dx, sy + 1);
    }
    return;
  }
  if (id === 'flag') {
    px(ctx, 'k', x - 1, y - 10, 3, 10); px(ctx, 'w', x, y - 10, 1, 10); px(ctx, 'y', x, y - 11);
    for (let i = 1; i <= 5; i++) { const w = Math.round(Math.sin(t * 6 - i * 0.9) * 0.7); px(ctx, 'R', x + i, y - 10 + w, 1, 4); px(ctx, 'r', x + i, y - 10 + w, 1, 3); px(ctx, 'W', x + i, y - 9 + w); }
    return;
  }
  if (id === 'dish') {
    const w = Math.max(1, Math.round(4 * Math.abs(Math.cos(t * 0.7))));
    px(ctx, 'k', x - 1, y - 3, 3, 3); px(ctx, 'g', x, y - 3, 1, 3);
    px(ctx, 'k', x - w - 2, y - 6, 2 * w + 5, 3); px(ctx, 'w', x - w, y - 4, 2 * w + 1, 1); px(ctx, 'G', x - w - 1, y - 5, 1, 1); px(ctx, 'G', x + w + 1, y - 5, 1, 1);
    px(ctx, 'g', x, y - 6); px(ctx, blink(t, 1) ? 'r' : 'R', x, y - 7);
    return;
  }
  if (id === 'garden') {
    px(ctx, 'k', x - 5, y - 1, 11, 2); px(ctx, 'g', x - 4, y - 1, 9, 1);
    for (let a = 0; a <= 16; a++) { const q = Math.PI * a / 16, dx = Math.round(Math.cos(q) * 4.5), dy = Math.round(-Math.sin(q) * 4.5); px(ctx, a % 3 ? 'c' : 'W', x + dx, y - 1 + dy); }
    [[-2, 2, 'l'], [-1, 3, 'l'], [1, 2, 'l'], [2, 3, 'L'], [0, 4, 'L']].forEach(([dx, h, c]) => px(ctx, c, x + dx, y - 1 - h, 1, h));
    px(ctx, blink(t, 0.5) ? 'y' : 'o', x, y - 6 + 1);
    return;
  }
  if (id === 'spinner') {
    const ph = Math.floor(t * 8) % 4;
    px(ctx, 'k', x - 2, y - 5, 5, 5); px(ctx, 'g', x - 1, y - 1, 3, 1); px(ctx, ph < 2 ? 'r' : 'R', x - 1, y - 4, 1, 3); px(ctx, 'r', x, y - 4, 1, 3); px(ctx, ph < 2 ? 'R' : 'r', x + 1, y - 4, 1, 3); px(ctx, 'W', x, y - 4);
    const rx = ph === 0 ? -1 : ph === 2 ? 1 : 0; if (rx) for (let k = 3; k < 7; k++) if (k % 2) px(ctx, 'o', x + rx * k, y - 3);
    return;
  }
  if (id === 'kettle') {
    px(ctx, 'k', x - 3, y - 6, 7, 6); px(ctx, 'G', x - 2, y - 5, 5, 4); px(ctx, 'w', x - 2, y - 5, 5, 1); px(ctx, 'g', x - 2, y - 2, 5, 1);
    px(ctx, 'k', x, y - 7); px(ctx, 'G', x + 3, y - 4); px(ctx, 'G', x + 4, y - 5); px(ctx, 'k', x - 4, y - 5, 1, 3);
    for (let k = 0; k < 3; k++) { const q = (t * 0.8 + k / 3) % 1; px(ctx, q < 0.5 ? 'W' : 'w', x + 5 + Math.round(Math.sin(q * 6 + k) * 1), y - 6 - Math.round(q * 7)); }
    return;
  }
  if (id === 'moon') {
    px(ctx, 'g', x, y - 4, 1, 4);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { if (dx * dx + dy * dy > 10) continue; if ((dx - 1.5) ** 2 + (dy + 1) ** 2 < 6) continue; px(ctx, dx < -1 ? 'W' : 'y', x + dx, y - 8 + dy); }
    if (blink(t, 0.7)) px(ctx, 'W', x + 4, y - 11); if (blink(t, 0.9, 0.5)) px(ctx, 'w', x - 4, y - 12);
    return;
  }
  if (id === 'flowers') {
    px(ctx, 'k', x - 3, y - 4, 7, 4); px(ctx, 'N', x - 2, y - 4, 5, 3); px(ctx, 'n', x - 2, y - 2, 5, 1);
    [[-2, 6], [0, 7], [2, 6]].forEach(([dx, h], k) => { const sw = Math.round(Math.sin(t * 2 + k) * 0.6); px(ctx, 'l', x + dx, y - h + 2, 1, h - 5); px(ctx, 'o', x + dx + sw - 1, y - h, 3, 1); px(ctx, 'o', x + dx + sw, y - h - 1, 1, 3); px(ctx, 'y', x + dx + sw, y - h); });
    return;
  }
  if (id === 'vending') {
    px(ctx, 'k', x - 4, y - 11, 8, 11); px(ctx, 'p', x - 3, y - 10, 6, 9); px(ctx, 'P', x + 2, y - 10, 1, 9);
    px(ctx, 'c', x - 2, y - 9, 3, 5); px(ctx, 'y', x - 2, y - 8); px(ctx, 'r', x, y - 8); px(ctx, 'l', x - 1, y - 6); px(ctx, 'o', x, y - 5);
    px(ctx, blink(t, 1.2) ? 'W' : 'w', x - 3, y - 10, 6, 1); px(ctx, 'k', x - 2, y - 3, 3, 1); px(ctx, 'y', x + 2, y - 7);
    return;
  }
  if (id === 'mailbox') {
    px(ctx, 'g', x, y - 4, 1, 4); px(ctx, 'k', x - 3, y - 8, 7, 5); px(ctx, 'b', x - 2, y - 7, 5, 3); px(ctx, 'c', x - 2, y - 7, 5, 1); px(ctx, 'B', x - 2, y - 5, 5, 1);
    px(ctx, 'k', x + 2, y - 6, 1, 1); px(ctx, 'R', x + 4, y - 6, 1, 3); px(ctx, 'r', x + 4, y - 6);
    return;
  }
  if (id === 'bell') {
    px(ctx, 'g', x - 4, y - 9, 1, 9); px(ctx, 'g', x + 4, y - 9, 1, 9); px(ctx, 'N', x - 4, y - 10, 9, 1);
    const sx = Math.round(Math.sin(t * 2) * 1.2);
    px(ctx, 'k', x - 2 + sx, y - 9, 5, 6); px(ctx, 'N', x - 1 + sx, y - 9, 3, 2); px(ctx, 'o', x - 2 + sx, y - 7, 5, 2); px(ctx, 'n', x - 2 + sx, y - 5, 5, 1); px(ctx, 'g', x + sx, y - 4);
    return;
  }
  if (id === 'chimney') {
    px(ctx, 'k', x - 3, y - 8, 6, 8);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) px(ctx, (i + (j % 2) * 2) % 4 === 0 ? 'n' : j % 2 ? 'R' : 'r', x - 2 + i, y - 7 + j);
    px(ctx, 'g', x - 3, y - 9, 6, 1);
    for (let k = 0; k < 3; k++) { const q = (t * 0.5 + k / 3) % 1; px(ctx, q < 0.4 ? 'w' : 'G', x - 1 + Math.round(q * 4), y - 10 - Math.round(q * 8), q > 0.5 ? 2 : 1, q > 0.5 ? 2 : 1); }
    return;
  }
  if (id === 'duck') {
    const b = Math.round(Math.sin(t * 2.5) * 0.6);
    px(ctx, 'k', x - 4, y - 4 + b, 8, 4); px(ctx, 'y', x - 3, y - 4 + b, 6, 3); px(ctx, 'o', x - 3, y - 2 + b, 6, 1);
    px(ctx, 'k', x, y - 7 + b, 4, 4); px(ctx, 'y', x + 1, y - 7 + b, 2, 3); px(ctx, 'k', x + 2, y - 6 + b); px(ctx, 'o', x + 3, y - 5 + b, 2, 1); px(ctx, 'y', x - 4, y - 5 + b);
    return;
  }
  if (id === 'whale') {
    for (let j = 1; j < 9; j++) px(ctx, 'w', x + Math.round(Math.sin(t * 2 + j * 0.8) * 0.6), y - j);
    const b = Math.round(Math.sin(t * 1.3) * 1), wy = y - 13 + b;
    px(ctx, 'k', x - 5, wy - 1, 10, 6); px(ctx, 'b', x - 4, wy, 8, 4); px(ctx, 'c', x - 4, wy, 6, 1); px(ctx, 'B', x - 3, wy + 3, 6, 1); px(ctx, 'W', x + 2, wy + 1);
    px(ctx, 'b', x - 6, wy - 2, 1, 2); px(ctx, 'b', x - 7, wy - 3, 1, 1); px(ctx, 'b', x - 6, wy + 4); if (blink(t, 0.4)) px(ctx, 'c', x + 1, wy - 2);
    return;
  }
  if (id === 'nest') {
    px(ctx, 'k', x - 4, y - 3, 9, 3); px(ctx, 'n', x - 3, y - 3, 7, 2); px(ctx, 'N', x - 4, y - 3); px(ctx, 'N', x - 1, y - 2); px(ctx, 'N', x + 2, y - 3); px(ctx, 'N', x + 4, y - 3);
    const wob = blink(t, 0.3) && blink(t, 7) ? 1 : 0;
    px(ctx, 'W', x - 2, y - 5, 2, 2); px(ctx, 'w', x, y - 5, 2, 2); px(ctx, 'W', x + 2 + wob, y - 5, 2, 2); px(ctx, 'c', x + 2 + wob, y - 5);
    return;
  }
  if (id === 'lamp') {
    px(ctx, 'k', x - 2, y - 7, 5, 7); for (let j = 0; j < 6; j++) px(ctx, j % 2 ? 'r' : 'W', x - 1, y - 6 + j, 3, 1);
    px(ctx, 'k', x - 2, y - 10, 5, 3); px(ctx, 'y', x - 1, y - 9, 3, 1); px(ctx, 'r', x - 2, y - 11, 5, 1); px(ctx, 'R', x - 1, y - 12, 3, 1);
    const a = t * 1.4, c = Math.cos(a); for (let k = 2; k < 12; k++) if (k % 2 || Math.abs(c) > 0.5) px(ctx, k < 6 ? 'y' : 'o', x + Math.round(c * k), y - 9 - Math.round(Math.sin(a) * k * 0.25));
    return;
  }
  if (id === 'clock') {
    px(ctx, 'g', x, y - 3, 1, 3);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = dx * dx + dy * dy; if (d > 12) continue; px(ctx, d > 7 ? 'k' : 'W', x + dx, y - 7 + dy); }
    px(ctx, 'k', x + 1, y - 7, 2, 1); px(ctx, 'R', x + 1, y - 6); px(ctx, 'k', x, y - 7); // a quarter past four, for ever
    return;
  }
  if (id === 'crown') {
    px(ctx, 'k', x - 4, y - 5, 9, 5); px(ctx, 'y', x - 3, y - 4, 7, 3); px(ctx, 'o', x - 3, y - 2, 7, 1);
    for (const dx of [-3, 0, 3]) { px(ctx, 'k', x + dx - 1, y - 7, 3, 2); px(ctx, 'y', x + dx, y - 7, 1, 2); }
    px(ctx, 'r', x - 2, y - 3); px(ctx, 'c', x, y - 3); px(ctx, 'l', x + 2, y - 3); if (blink(t, 0.8)) px(ctx, 'W', x + 3, y - 8);
    return;
  }
  if (id === 'tree') {
    px(ctx, 'k', x - 1, y - 4, 3, 4); px(ctx, 'n', x, y - 4, 1, 4);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -4; dx <= 4; dx++) { if (dx * dx / 16 + dy * dy / 9 > 1) continue; px(ctx, dy < -1 ? 'L' : dx > 1 || dy > 1 ? 'm' : 'l', x + dx, y - 8 + dy); }
    const q = (t * 0.25) % 1; if (q < 0.6) px(ctx, 'L', x + 3 + Math.round(Math.sin(q * 12) * 1.5), y - 6 + Math.round(q * 9));
    return;
  }
  if (id === 'neon') { // hangs below the point (x, y)
    const w = textWidth('SCRAP') + 4, on = !(Math.floor(t * 13) % 23 === 0 || Math.floor(t * 13) % 23 === 2);
    px(ctx, 'g', x - 4, y, 1, 2); px(ctx, 'g', x + 4, y, 1, 2);
    px(ctx, 'k', x - Math.floor(w / 2) - 1, y + 2, w + 2, 9); px(ctx, 's', x - Math.floor(w / 2), y + 3, w, 7);
    drawText(ctx, 'SCRAP', x - Math.floor(w / 2) + 2, y + 4, on ? '#ff6ad0' : '#5a2a4a', on ? '#8a1a6a' : null);
  }
}

// ---- station art: one hull style shared by the hub and every module ----
// Light comes from the top left: highlight on top and left edges, shadow on the bottom and right, dark outline.
function px(ctx, c, x, y, w = 1, h = 1) { ctx.fillStyle = PAL[c] || c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
const blink = (t, rate, phase = 0) => Math.floor(t * rate + phase) % 2 === 0;
const RUST = { base: 'n', hi: 'N', sh: '#4a2a22' };
const STEEL = { base: 'G', hi: 'w', sh: 'g' };
function hull(ctx, x, y, w, h, m = STEEL) {
  px(ctx, 'k', x, y, w, h);
  px(ctx, m.base, x + 1, y + 1, w - 2, h - 2);
  px(ctx, m.hi, x + 1, y + 1, w - 2, 1); px(ctx, m.hi, x + 1, y + 1, 1, h - 2);
  px(ctx, m.sh, x + 1, y + h - 2, w - 2, 1); px(ctx, m.sh, x + w - 2, y + 2, 1, h - 3);
}
function hazard(ctx, x, y, w, h = 2) { for (let i = 0; i < w; i++) px(ctx, ((i >> 1) % 2) ? 'k' : 'y', x + i, y, 1, h); }
const panelSeam = (ctx, x, y, h) => px(ctx, 'g', x, y, 1, h);

// the central hub: an eight-sided drum with a hangar mouth facing the wreck
// shape: 'drum' (eight-sided), 'ball' (round), 'spool' (pinched at the waist), 'hex' (sharp-cornered); the cap, the hangar
// mouth, the docking port and the bands stay in the same places on every shape, so the modules fit them all
const HUB_W = {
  drum: [12, 16, 18, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 18, 16, 12],
  ball: Array.from({ length: 24 }, (_, r) => 2 * Math.round(Math.sqrt(Math.max(0, 1 - ((r - 11.5) / 12.2) ** 2)) * 11)),
  spool: [14, 18, 20, 22, 22, 22, 22, 22, 20, 18, 16, 16, 16, 16, 18, 20, 22, 22, 22, 22, 22, 20, 18, 14],
  hex: [8, 10, 12, 14, 16, 18, 20, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 20, 18, 16, 14, 12, 10],
};
function drawHub(ctx, cx, cy, t, boosted, shape = 'drum') {
  const widths = HUB_W[shape] || HUB_W.drum;
  // top cap and bottom thruster skirt
  hull(ctx, cx - 5, cy - 15, 10, 4);
  px(ctx, 'k', cx - 6, cy + 11, 12, 4); px(ctx, 'g', cx - 5, cy + 11, 10, 2); px(ctx, 's', cx - 5, cy + 13, 10, 1);
  if (blink(t, 6)) px(ctx, 'b', cx - 3, cy + 15, 6, 1);
  widths.forEach((w, r) => {
    const y = cy - 12 + r, x0 = cx - w / 2;
    px(ctx, 'k', x0, y, w, 1);
    if (r === 0 || r === widths.length - 1) return;
    for (let i = 1; i < w - 1; i++) {
      const f = i / w;
      px(ctx, r < 3 || f < .18 ? 'w' : f > .82 ? 'g' : f > .7 && r % 2 ? 'g' : 'G', x0 + i, y);
    }
  });
  // panel seams
  for (const dx of [-5, 4]) panelSeam(ctx, cx + dx, cy - 9, 18);
  // window band
  px(ctx, 'k', cx - 9, cy - 5, 18, 3); px(ctx, 's', cx - 8, cy - 4, 16, 1);
  for (let i = 0; i < 5; i++) px(ctx, blink(t, .4, i * .9) ? 'y' : 'o', cx - 7 + i * 3, cy - 4, 2, 1);
  // core light
  px(ctx, 'k', cx - 2, cy - 10, 5, 4); px(ctx, boosted ? (blink(t, 4) ? 'W' : 'c') : 'c', cx - 1, cy - 9, 3, 2);
  // hazard band
  px(ctx, 'k', cx - 10, cy + 6, 20, 4); hazard(ctx, cx - 9, cy + 7, 18);
  // hangar mouth on the left, where drones fly in
  px(ctx, 'k', cx - 11, cy - 1, 7, 7); px(ctx, 's', cx - 10, cy, 5, 5); px(ctx, '#0f1426', cx - 10, cy + 3, 5, 2);
  px(ctx, blink(t, 2) ? 'L' : 'l', cx - 12, cy - 1); px(ctx, blink(t, 2, 1) ? 'L' : 'l', cx - 12, cy + 5);
  if (blink(t, 1.5)) { ctx.globalAlpha = .35; px(ctx, 'c', cx - 9, cy + 1, 3, 3); ctx.globalAlpha = 1; }
  // docking port on the right
  px(ctx, 'k', cx + 9, cy - 1, 4, 6); px(ctx, 'G', cx + 10, cy, 2, 4); px(ctx, blink(t, 1, 2) ? 'c' : 'b', cx + 12, cy + 1, 1, 2);
}

// the truss the modules hang from: two rails with cross bracing and joint nodes
function drawTruss(ctx, cx, cy, half) {
  px(ctx, 'k', cx - half, cy - 4, half * 2, 8);
  px(ctx, 's', cx - half + 1, cy - 2, half * 2 - 2, 4);
  px(ctx, 'w', cx - half + 1, cy - 3, half * 2 - 2, 1); px(ctx, 'g', cx - half + 1, cy + 2, half * 2 - 2, 1);
  for (let x = cx - half + 1; x < cx + half - 1; x++) { const k = (x - cx + 64) % 6; if (k < 4) { px(ctx, 'g', x, cy - 2 + k, 1, 1); px(ctx, 'g', x, cy + 1 - k, 1, 1); } }
  for (const dx of [-half + 1, -26, -14, 13, 25, half - 4]) { px(ctx, 'k', cx + dx - 1, cy - 5, 5, 10); px(ctx, 'G', cx + dx, cy - 4, 3, 8); px(ctx, 'w', cx + dx, cy - 4, 3, 1); }
}

// ---- station modules: draw(ctx, x, y, level, t) at their slot; box = footprint for the empty-slot outline and icons ----
const SOLAR_STEP = 12; // the gap between solar wing columns
const SOLAR_ROWS = 3; // at most this many panels above and below the beam; more go in a second column further out
// a short beam from the end of the main beam out to a part fixed there (the beam is at height by; the part's near edge is half wide from x)
const beamArm = (ctx, x, by, side, half) => { const a = x - side * 11, b = x - side * half, l = Math.min(a, b), w = Math.abs(a - b) + 1; px(ctx, 'k', l, by - 2, w, 4); px(ctx, 'G', l, by - 1, w, 1); px(ctx, 'g', l, by, w, 1); px(ctx, 'k', a - side, by - 3, 2, 6); px(ctx, 'y', a - (side < 0 ? 1 : 0), by - 2, 1, 4); };
const solarReach = (L, ROWS = SOLAR_ROWS) => (L ? (Math.ceil((1 + Math.max(1, L)) / ROWS) - 1) * SOLAR_STEP : 0); // how far out the extra columns go
const MOD_ART = {
  solar: {
    box: [-6, -17, 12, 34],
    // side: which way is "out" from the station (-1 left, 1 right; 0 for icons). The wing is at most SOLAR_ROWS panels
    // tall each way; higher levels add a column further out on a boom instead of growing taller (so it clears the ship).
    draw(ctx, x, y, L, t, side = 0, ROWS = SOLAR_ROWS) { // ROWS: panels per column before a new column starts (a station's plan can make its wings tall instead of wide)
      const n = 1 + Math.max(1, L), cols = side ? Math.ceil(n / ROWS) : 1;
      if (cols > 1) { const w = (cols - 1) * SOLAR_STEP + 1, x0 = side < 0 ? x - w + 1 : x; px(ctx, 'k', x0, y - 2, w, 4); px(ctx, 'G', x0, y - 1, w, 1); px(ctx, 'g', x0, y, w, 1); }
      for (let k = 0; k < cols; k++) {
        const cx = x + side * k * SOLAR_STEP, rows = side ? Math.min(ROWS, n - k * ROWS) : n, len = rows * 7 + 2;
        px(ctx, 'k', cx - 1, y - len, 3, len * 2); px(ctx, 'G', cx, y - len, 1, len * 2);
        for (const dir of [-1, 1]) for (let i = 0; i < rows; i++) {
          const py = dir < 0 ? y - 6 - i * 7 - 5 : y + 6 + i * 7;
          px(ctx, 'k', cx - 6, py, 13, 6); px(ctx, 'B', cx - 5, py + 1, 11, 4);
          for (let c = 0; c < 3; c++) px(ctx, 's', cx - 5 + c * 4 + 3, py + 1, 1, 4);
          px(ctx, 'b', cx - 5, py + 1, 11, 1);
          const sh = Math.floor(t * 4 + i * 3 + k * 5 + (dir > 0 ? 7 : 0)) % 24; if (sh < 11) px(ctx, 'c', cx - 5 + sh, py + 2, 1, 2);
        }
        if (k) { px(ctx, 'k', cx - 2, y - 3, 5, 6); px(ctx, 'y', cx - 1, y - 2, 3, 4); } // joint
      }
      px(ctx, 'k', x - 3, y - 4, 7, 8); px(ctx, 'y', x - 2, y - 3, 5, 6); px(ctx, 'o', x - 2, y + 1, 5, 2); // gimbal
    },
  },
  // Every module grows a new part at each level (1 to 5), so an upgrade shows on the station at a glance.
  scanner: {
    box: [-12, -19, 24, 19],
    // 1 a small dish; 2 a wider dish on struts; 3 whip antennas on a crossbar; 4 a taller feed mast and a second little dish; 5 a big gold-rimmed dish sending out scan waves
    draw(ctx, x, y, L, t) {
      const tip = Math.round(Math.sin(t * .7) * 2), up = L >= 5 ? 2 : L >= 3 ? 1 : 0;
      if (L >= 3) { px(ctx, 'k', x - 12, y - 3, 25, 2); px(ctx, 'G', x - 11, y - 3, 23, 1); for (const d of [-1, 1]) { px(ctx, 'k', x + d * 11 - 1, y - 11, 3, 9); px(ctx, 'G', x + d * 11, y - 11, 1, 8); px(ctx, blink(t, 2, d) ? 'L' : 'l', x + d * 11, y - 12); } }
      if (L >= 4) { const mx = x + 11; px(ctx, 'k', mx - 3, y - 15, 7, 2); px(ctx, 'w', mx - 2, y - 15, 5, 1); px(ctx, 'k', mx, y - 17, 1, 2); px(ctx, blink(t, 3) ? 'c' : 'b', mx, y - 18); }
      hull(ctx, x - 3, y - 5, 7, 5);
      if (L >= 2) { px(ctx, 'k', x - 5, y - 8, 2, 4); px(ctx, 'k', x + 4, y - 8, 2, 4); px(ctx, 'G', x - 4, y - 7, 1, 3); px(ctx, 'G', x + 4, y - 7, 1, 3); }
      const ws = [[8, 10, 12], [10, 14, 16], [12, 16, 18], [12, 16, 18], [14, 20, 22]][Math.min(5, Math.max(1, L)) - 1];
      for (let r = 0; r < 3; r++) { const w = ws[r], xx = x - w / 2 + tip * (2 - r) / 2, yy = y - 10 - up + r; px(ctx, 'k', xx, yy, w, 1); px(ctx, r === 2 ? 'g' : r === 0 && L >= 5 ? 'y' : 'w', xx + 1, yy, w - 2, 1); if (r) px(ctx, 'G', xx + w / 2, yy, w / 2 - 1, 1); }
      const mast = L >= 4 ? 5 : 3;
      px(ctx, 'G', x + tip, y - 10 - up - mast, 1, mast); px(ctx, blink(t, 2) ? 'c' : 'b', x + tip, y - 11 - up - mast);
      if (L >= 4) px(ctx, 'k', x + tip - 2, y - 9 - up - mast, 5, 1);
      if (L >= 5 && blink(t, 1)) for (let i = 1; i <= 3; i++) { const yy = y - 12 - up - mast - i; px(ctx, 'c', x + tip - 2 - i * 2, yy, 2, 1); px(ctx, 'c', x + tip + 1 + i * 2, yy, 2, 1); }
    },
  },
  beacon: {
    box: [-7, -38, 15, 38], // a lattice mast standing on the truss
    // 1 a short mast; 2 taller; 3 guy wires and amber side lamps; 4 a spinning arm; 5 the tallest mast with a big double light sending out rings
    draw(ctx, x, y, L, t) {
      const H = [16, 20, 24, 27, 30][Math.min(5, Math.max(1, L)) - 1], top = y - H;
      px(ctx, 'k', x - 6, y - 1, 13, 3); px(ctx, 'G', x - 5, y - 1, 11, 1); px(ctx, 'g', x - 5, y, 11, 1); // its foot, bolted to the truss
      if (L >= 3) for (let q = 0.1; q < 1; q += 0.12) for (const d of [-1, 1]) px(ctx, 'g', x + d * (6 - 5 * q), y - 1 - (H - 8) * q);
      for (let i = 0; i < H; i++) { const w = 1 + Math.floor((H - i) / 8); px(ctx, 'k', x - w, y - i, 1, 1); px(ctx, 'k', x + w, y - i, 1, 1); if (i % 3 === 0) px(ctx, 'g', x - w + 1, y - i, w * 2 - 1, 1); }
      for (let i = 0; i < H; i++) { const w = 1 + Math.floor((H - i) / 8); px(ctx, 'G', x - w + 1, y - i); px(ctx, 'G', x + w - 1, y - i); }
      for (let i = 0; i < L; i++) { px(ctx, 'k', x - 3, y - 6 - i * 3, 7, 1); px(ctx, 'w', x - 2, y - 6 - i * 3, 5, 1); }
      if (L >= 3) for (const d of [-1, 1]) { const ly = y - Math.round(H * 0.45); px(ctx, 'k', x + d * 4 - 1, ly - 1, 3, 3); px(ctx, blink(t, 1.5, d > 0 ? 0.5 : 0) ? 'y' : 'o', x + d * 4, ly); }
      if (L >= 4) { const a = Math.cos(t * 2.2), len = Math.round(6 * a), ay = top + 7; px(ctx, 'k', x - Math.abs(len) - 1, ay - 1, Math.abs(len) * 2 + 3, 3); px(ctx, 'w', x - Math.abs(len), ay, Math.abs(len) * 2 + 1, 1); px(ctx, 'c', x + len, ay); }
      const on = blink(t, 1.2);
      if (L >= 5) { const k = (t * 0.8) % 1, rr = 4 + k * 10; ctx.globalAlpha = 0.6 * (1 - k); for (let a = 0; a < 24; a++) { const r = a / 24 * Math.PI * 2; px(ctx, 'r', x + Math.cos(r) * rr, top - 5 + Math.sin(r) * rr * 0.6); } ctx.globalAlpha = 1; }
      const glow = 0.5 - 0.5 * Math.cos(t * Math.PI * 1.2); // the light fades up and down instead of snapping on and off, with a soft round halo
      for (const [rad, al] of [[4, .1], [3, .14], [2, .2]]) { ctx.globalAlpha = al * glow; px(ctx, 'r', x - rad, top - 3 - rad, rad * 2 + 1, rad * 2 - 1); px(ctx, 'r', x - rad + 1, top - 4 - rad, rad * 2 - 1, rad * 2 + 1); } ctx.globalAlpha = 1;
      px(ctx, 'k', x - 2, top - 5, 5, 5); px(ctx, 'R', x - 1, top - 4, 3, 3); ctx.globalAlpha = glow; px(ctx, 'r', x - 1, top - 4, 3, 3); ctx.globalAlpha = .6 * glow; px(ctx, '#ffb0a0', x - 1, top - 4); ctx.globalAlpha = 1;
      if (L >= 5) { px(ctx, 'k', x - 2, top - 9, 5, 4); px(ctx, !on ? 'y' : 'o', x - 1, top - 8, 3, 2); }
    },
  },
  hab: {
    box: [-26, -7, 52, 14],
    back(ctx, x, y, L, t) { ring3(ctx, x, y, L, t, true); },
    draw(ctx, x, y, L, t) { ring3(ctx, x, y, L, t, false); },
  },
  foundry: {
    box: [0, -12, 16, 33],
    // 1 a small furnace; 2 more chimneys and a wide glowing mouth; 3 a crucible tank underneath; 4 molten metal pours from it; 5 a stack of gold ingots and gold trim
    draw(ctx, x, y, L, t) {
      const nch = [1, 2, 3, 4, 5][Math.min(5, Math.max(1, L)) - 1];
      for (const sx of [x, x + 14]) { px(ctx, 'k', sx, y - 8, 1, 8); px(ctx, 'G', sx + 1, y - 8, 1, 8); } // hangers up to the truss
      for (let i = 0; i < nch; i++) {
        const cx = x + 3 + i * 2, h = 6 + (i % 2) * 2; px(ctx, 'k', cx - 1, y - h + 1, 3, h); px(ctx, 'g', cx, y - h + 2, 1, h - 1);
        const e = Math.floor(t * 3 + i * 1.7) % 6; if (e < 4) px(ctx, e < 2 ? 'y' : 'o', cx, y - h - 1 - e);
      }
      hull(ctx, x, y, 15, 11, RUST);
      if (L >= 5) px(ctx, 'y', x + 1, y + 1, 13, 1);
      const glow = ['o', 'y', 'o', 'r'][Math.floor(t * 6) % 4];
      if (L >= 2) { px(ctx, 'k', x + 3, y + 3, 9, 5); px(ctx, glow, x + 4, y + 4, 7, 3); px(ctx, 'y', x + 5, y + 5, 5, 1); px(ctx, 'W', x + 7, y + 5); }
      else { px(ctx, 'k', x + 5, y + 3, 5, 5); px(ctx, glow, x + 6, y + 4, 3, 3); }
      hazard(ctx, x + 1, y + 9, 13, 1);
      if (L >= 3) { px(ctx, 'k', x + 6, y + 11, 3, 2); hull(ctx, x + 2, y + 12, 11, 6, RUST); px(ctx, 'k', x + 4, y + 14, 7, 2); px(ctx, glow, x + 5, y + 14, 5, 1); }
      if (L >= 4) { const f = Math.floor(t * 10) % 3; px(ctx, 'k', x + 6, y + 18, 3, 1); for (let i = 0; i < 3; i++) px(ctx, (i + f) % 3 ? 'o' : 'y', x + 7, y + 19 + i); if (blink(t, 5)) px(ctx, 'y', x + 5 + (f * 3) % 5, y + 19 + f); }
      if (L >= 5) for (let r = 0; r < 2; r++) for (let i = 0; i < 2 - r; i++) { px(ctx, 'k', x + 10 + i * 3 + r, y + 19 - r * 2, 4, 3); px(ctx, 'y', x + 11 + i * 3 + r, y + 20 - r * 2, 2, 1); }
    },
  },
  fab: {
    box: [-1, -2, 16, 17],
    // hangs under the main truss above the Drive, and every upgrade stays inside its own outline:
    // 1 a workshop with one window; 2 a second window; 3 a welding arm working in a lit bay; 4 a parts belt and status lamps; 5 gold trim
    draw(ctx, x, y, L, t) {
      px(ctx, 'k', x + 2, y - 1, 2, 1); px(ctx, 'k', x + 10, y - 1, 2, 1); // hung from the truss
      hull(ctx, x, y, 14, 12);
      px(ctx, 'k', x + 2, y + 12, 2, 2); px(ctx, 'g', x + 2, y + 12, 1, 2); px(ctx, 'k', x + 10, y + 12, 2, 2); px(ctx, 'g', x + 10, y + 12, 1, 2); // feet on the Drive
      if (L >= 5) { px(ctx, 'y', x + 1, y + 1, 12, 1); px(ctx, 'y', x + 1, y + 10, 12, 1); }
      const nw = L >= 2 ? 2 : 1;
      for (let i = 0; i < nw; i++) { const wx = nw === 1 ? x + 5 : x + 2 + i * 5; px(ctx, 'k', wx, y + 2, 5, 4); px(ctx, 'B', wx + 1, y + 3, 3, 2); px(ctx, 'c', wx + 1, y + 3 + (Math.floor(t * 3 + i) % 2), 3, 1); }
      if (L >= 4) for (const ly of [3, 5]) px(ctx, blink(t, 1.6, ly) ? 'L' : 'l', x + 12, y + ly);
      // the bay along the bottom: level pips, then the welding arm and the parts belt
      px(ctx, 'k', x + 2, y + 7, 10, 3); px(ctx, 's', x + 3, y + 8, 8, 1);
      if (L < 3) for (let i = 0; i < 4; i++) px(ctx, i < L ? 'L' : 'm', x + 3 + i * 2, y + 8);
      if (L >= 4) { const bx = x + 3 + Math.floor(t * 3) % 7; px(ctx, 'c', bx, y + 8, 1, 1); px(ctx, 'g', x + 3, y + 9, 8, 1); }
      if (L >= 3) { const sw = Math.round(Math.sin(t * 1.6)), tx = x + 7 + sw; px(ctx, 'y', x + 4, y + 7, 1, 2); px(ctx, 'y', x + 5, y + 7, 2 + sw, 1); px(ctx, 'o', tx, y + 8); if (blink(t, 6)) px(ctx, 'W', tx, y + 9); }
    },
  },
  dock: {
    box: [-8, 0, 16, 24],
    // 1 short clamp arms; 2 longer arms; 3 guide lights; 4 a tractor beam under the claws; 5 gold claws holding a salvage crate
    draw(ctx, x, y, L, t) {
      hull(ctx, x - 6, y, 12, 4);
      if (L >= 3) { px(ctx, blink(t, 2) ? 'L' : 'l', x - 7, y + 1); px(ctx, blink(t, 2, 1) ? 'L' : 'l', x + 6, y + 1); px(ctx, 'k', x - 1, y + 3, 2, 2); px(ctx, blink(t, 1.3) ? 'y' : 'o', x - 1, y + 3, 2, 1); }
      const reach = [2, 4, 5, 6, 7][Math.min(5, Math.max(1, L)) - 1];
      const open = L >= 5 ? 3 : 3 + Math.round(Math.sin(t * 1.2) + 1), ty = y + 6 + reach;
      if (L >= 4) { const k = 0.25 + 0.15 * Math.sin(t * 5); ctx.globalAlpha = k; for (let i = 0; i < 8; i++) px(ctx, 'c', x - 2 - Math.floor(i / 2), ty + 3 + i, 4 + Math.floor(i / 2) * 2, 1); ctx.globalAlpha = 1; }
      for (const d of [-1, 1]) {
        const ax = x + d * open, gold = L >= 5;
        px(ctx, 'k', ax - 1, y + 3, 3, 4 + reach); px(ctx, gold ? 'y' : 'w', ax, y + 3, 1, 3 + reach);
        px(ctx, 'k', ax - (d < 0 ? 0 : 2) - 1, ty, 4, 3); px(ctx, gold ? 'W' : 'y', ax - (d < 0 ? 0 : 2), ty + 1, 2, 1);
      }
      if (L >= 5) { px(ctx, 'k', x - 2, ty - 1, 5, 5); px(ctx, 'n', x - 1, ty, 3, 3); px(ctx, 'N', x - 1, ty, 3, 1); px(ctx, 'y', x, ty + 1); }
    },
  },
  drive: {
    box: [-9, -15, 18, 37],
    // 1 the engine; 2 side fins; 3 glowing coils on the pylon; 4 twin side boosters; 5 a purple warp ring round the flame
    draw(ctx, x, y, L, t) {
      // a pylon down from the truss holds the drive (the hab ring passes in front of it)
      px(ctx, 'k', x - 3, y - 15, 7, 16); px(ctx, 'g', x - 2, y - 15, 5, 16); px(ctx, 'G', x - 2, y - 15, 1, 16);
      for (let j = y - 13; j < y; j += 4) { px(ctx, 'k', x - 1, j, 3, 1); px(ctx, 'w', x - 4, j + 1, 1, 2); px(ctx, 'w', x + 4, j + 1, 1, 2); }
      if (L >= 3) for (let j = 0; j < 3; j++) { const yy = y - 12 + j * 4; px(ctx, 'k', x - 4, yy, 9, 2); px(ctx, blink(t, 3, j * 0.6) ? 'c' : 'b', x - 3, yy, 7, 1); }
      if (L >= 2) for (const d of [-1, 1]) { for (let i = 0; i < 4; i++) { px(ctx, 'k', x + d * (6 + Math.floor(i / 2)) - (d < 0 ? 0 : 0), y + 3 + i, 1, 1); px(ctx, 'G', x + d * 5, y + 3 + i, 1, 1); } px(ctx, 'r', x + d * 6, y + 2); }
      if (L >= 4) for (const d of [-1, 1]) { const bx = x + d * 8; px(ctx, 'k', bx - 2, y + 1, 4, 6); px(ctx, 'G', bx - 1, y + 2, 2, 4); const f = 2 + (Math.floor(t * 14 + d) % 2); for (let i = 0; i < f; i++) px(ctx, i ? 'c' : 'W', bx - 1 + (i > 1 ? 0 : 0), y + 7 + i, i > 1 ? 1 : 2, 1); }
      hull(ctx, x - 5, y, 10, 6); hazard(ctx, x - 4, y + 4, 8, 1);
      [[8], [10], [12]].forEach(([w], r) => { px(ctx, 'k', x - w / 2, y + 6 + r, w, 1); px(ctx, 'g', x - w / 2 + 1, y + 6 + r, w - 2, 1); px(ctx, 'G', x - w / 2 + 1, y + 6 + r, 2, 1); });
      const fl = 3 + L + (Math.floor(t * 12) % 3);
      for (let i = 0; i < fl; i++) { const w = Math.max(1, 9 - i * 1.3 | 0); px(ctx, i < 2 ? 'W' : i < 4 ? 'c' : 'b', x - Math.floor(w / 2), y + 9 + i, w, 1); }
      if (L >= 5) { const k = 0.6 + 0.4 * Math.sin(t * 4); ctx.globalAlpha = k; for (let a = 0; a < 32; a++) { const r = a / 32 * Math.PI * 2; px(ctx, a % 4 ? 'p' : 'W', x - 0.5 + Math.cos(r) * 7, y + 13 + Math.sin(r) * 2.5); } ctx.globalAlpha = 1; }
    },
  },
  // ---- the defense and colony parts (open with raids, lost when you warp) ----
  hangar: {
    box: [-15, 0, 30, 16],
    // 1 a small hangar with one door; 2 wider, two doors; 3 runway lights and a fighter waiting inside; 4 armour plates and a radar; 5 gold trim and a fighter flying patrol loops
    draw(ctx, x, y, L, t) {
      const w = [20, 24, 26, 28, 28][Math.min(5, Math.max(1, L)) - 1], x0 = x - w / 2;
      px(ctx, 'k', x - 4, y - 1, 2, 2); px(ctx, 'k', x + 2, y - 1, 2, 2); // hangers up to the ring
      hull(ctx, x0, y, w, 13);
      if (L >= 5) px(ctx, 'y', x0 + 1, y + 1, w - 2, 1); else hazard(ctx, x0 + 1, y + 1, w - 2, 1);
      const nd = L >= 2 ? 2 : 1, dw = 8;
      for (let i = 0; i < nd; i++) {
        const dx = nd === 1 ? x - dw / 2 : x - dw - 1 + i * (dw + 2), open = Math.max(0, Math.min(5, Math.round((Math.sin(t * 0.7 + i * 2) + 0.4) * 6)));
        px(ctx, 'k', dx - 1, y + 3, dw + 2, 9); px(ctx, '#0f1426', dx, y + 4, dw, 7);
        if (L >= 3) { px(ctx, 'G', dx + 3, y + 8, 2, 2); px(ctx, 'w', dx + 2, y + 9, 4, 1); px(ctx, blink(t, 4, i) ? 'o' : 'y', dx + 3, y + 10, 2, 1); } // a fighter waiting, nose out
        px(ctx, 'g', dx, y + 4, dw, 7 - open); for (let r = 0; r < 7 - open; r += 2) px(ctx, 'G', dx, y + 4 + r, dw, 1); // the roller door
      }
      if (L >= 3) for (let i = 0; i < w - 2; i += 3) px(ctx, (Math.floor(t * 6) % 4) === (i / 3) % 4 ? 'y' : 'o', x0 + 1 + i, y + 13, 2, 1);
      if (L >= 4) {
        for (const d of [-1, 1]) { const ax = d < 0 ? x0 - 2 : x0 + w - 1; px(ctx, 'k', ax, y + 2, 3, 10); px(ctx, 'N', ax + (d < 0 ? 1 : 0), y + 3, 2, 8); px(ctx, 'n', ax + (d < 0 ? 1 : 0), y + 10, 2, 1); px(ctx, 'y', ax + (d < 0 ? 1 : 0), y + 5); }
        const rx = x0 + w - 4, a = Math.cos(t * 1.5); px(ctx, 'k', rx, y - 2, 1, 2); px(ctx, 'w', rx - Math.round(2 * a), y - 3, Math.max(1, Math.round(4 * Math.abs(a)) + 1), 1);
      }
      if (L >= 5) { const a = t * 1.3, fx = x + Math.cos(a) * (w / 2 + 6), fy = y + 7 + Math.sin(a) * 9, dir = Math.sin(a) > 0 ? -1 : 1; px(ctx, 'k', fx - 2, fy - 1, 5, 3); px(ctx, 'w', fx - 1, fy, 3, 1); px(ctx, 'c', fx + dir, fy); px(ctx, 'o', fx - 2 * dir, fy); }
    },
  },
  turret: {
    box: [-5, -13, 11, 13],
    // stands on the truss at both ends. 1 one turret (left); 2 a second turret (right); 3 twin barrels; 4 a bigger dome with a radar; 5 gold domes and muzzle flashes
    draw(ctx, x, y, L, t, side = 0) {
      if (side > 0 && L < 2) return;
      px(ctx, 'k', x - 4, y - 3, 9, 3); px(ctx, 'G', x - 3, y - 3, 7, 1); px(ctx, 'g', x - 3, y - 2, 7, 1);
      const big = L >= 4 ? 1 : 0, dw = 5 + big * 2, dh = 4 + big;
      const a = -Math.PI / 2 + Math.sin(t * 0.9 + side * 1.7) * 0.9 + (side || 0) * 0.15, cx = x + 0.5, cy = y - 3 - dh + 1;
      const len = L >= 4 ? 7 : 5, twin = L >= 3, ox = Math.cos(a + Math.PI / 2), oy = Math.sin(a + Math.PI / 2);
      for (const k of twin ? [-1, 1] : [0]) for (let i = 2; i < len; i++) px(ctx, 'k', cx + Math.cos(a) * i + ox * k, cy + Math.sin(a) * i + oy * k);
      if (L >= 5 && blink(t, 3, side) && Math.floor(t * 3) % 5 === 0) px(ctx, 'W', cx + Math.cos(a) * len, cy + Math.sin(a) * len, 2, 2);
      px(ctx, 'k', x - Math.floor(dw / 2), y - 3 - dh, dw, dh); px(ctx, L >= 5 ? 'y' : 'G', x - Math.floor(dw / 2) + 1, y - 2 - dh, dw - 2, dh - 2); px(ctx, L >= 5 ? 'W' : 'w', x - Math.floor(dw / 2) + 1, y - 2 - dh, dw - 2, 1);
      px(ctx, blink(t, 2, side) ? 'r' : 'R', x, y - 4);
      if (L >= 4) { const sx = x + (side < 0 ? -4 : 4); px(ctx, 'k', sx, y - 10, 1, 7); px(ctx, blink(t, 1.5) ? 'c' : 'b', sx, y - 11); }
    },
  },
  shield: {
    box: [-6, 0, 12, 21],
    // hangs under the truss. 1 a small emitter; 2 side prongs; 3 a spinning ring; 4 capacitor cells on a longer mast; 5 a second ring and sparks
    draw(ctx, x, y, L, t) {
      const m = L >= 4 ? 7 : 4; // the mast
      px(ctx, 'k', x - 2, y, 5, 3); px(ctx, 'G', x - 1, y, 3, 2);
      px(ctx, 'k', x - 1, y + 2, 3, m); px(ctx, 'g', x, y + 2, 1, m);
      if (L >= 4) for (const d of [-1, 1]) { px(ctx, 'k', x + d * 3 - 1, y + 4, 3, 5); px(ctx, blink(t, 1.2, d > 0 ? 0.5 : 0) ? 'c' : 'b', x + d * 3, y + 5, 1, 3); }
      const oy = y + 2 + m + 2, k = 0.5 + 0.5 * Math.sin(t * 3);
      if (L >= 2) for (const d of [-1, 1]) { px(ctx, 'k', x + d * 4 - 1, oy - 3, 3, 6); px(ctx, 'G', x + d * 4, oy - 2, 1, 4); px(ctx, 'c', x + d * 4, oy + 2); }
      px(ctx, 'k', x - 2, oy - 2, 5, 5); px(ctx, k > 0.5 ? 'W' : 'c', x - 1, oy - 1, 3, 3); px(ctx, 'c', x, oy - 2); px(ctx, 'c', x, oy + 2);
      if (L >= 3) for (let i = 0; i < 16; i++) { const r = i / 16 * Math.PI * 2 + t * 2; if (Math.sin(r) < 0 && i % 2) continue; px(ctx, i % 4 ? 'c' : 'W', x + Math.cos(r) * 6, oy + Math.sin(r) * 1.6); }
      if (L >= 5) { for (let i = 0; i < 12; i++) { const r = i / 12 * Math.PI * 2 - t * 2.6; px(ctx, 'b', x + Math.cos(r) * 4, oy + 2 + Math.sin(r) * 1); } if (blink(t, 5)) px(ctx, 'W', x + Math.round(Math.sin(t * 7) * 5), oy - 3 + Math.round(Math.cos(t * 9) * 2)); }
    },
  },
  shuttle: {
    box: [-4, -2, 9, 4],
    // a band across the middle of the hub's face, under its window lights and above the sign, drawn after the hub so it is
    // part of it. 1 two lit windows; 2 guide lights running along it; 3 a third window; 4 a fourth, and red and green beacons at the ends; 5 a gold trim
    draw(ctx, x, y, L, t) {
      const n = Math.min(5, Math.max(1, L)), x0 = x - 4, y0 = y - 2;
      px(ctx, 'k', x0, y0, 9, 4); px(ctx, 'g', x0 + 1, y0 + 1, 7, 2); px(ctx, 'G', x0 + 1, y0 + 1, 7, 1);
      const win = [2, 2, 3, 4, 4][n - 1], wx = x - win + 1;
      for (let i = 0; i < win; i++) px(ctx, blink(t, 0.6, i * 0.4) ? 'c' : 'b', wx + i * 2, y0 + 1, 1, 1); // the lit windows
      if (n >= 2) { const k = Math.floor(t * 6) % 9; for (let i = 0; i < 7; i += 2) px(ctx, i === k || i === k - 1 ? 'W' : 's', x0 + 1 + i, y0 + 2); } // guide lights running along
      if (n >= 4) { px(ctx, blink(t, 2) ? 'r' : 'R', x0, y0 + 1); px(ctx, blink(t, 2, 1) ? 'L' : 'l', x0 + 8, y0 + 1); }
      if (n >= 5) px(ctx, 'y', x0 + 1, y0, 7, 1);
    },
  },
  // ---- the Rift parts (end game, for the warp) ----
  gate: {
    box: [-13, -15, 26, 30],
    // a ring built in five stages; each stage adds a fifth of the ring with scaffolding at the open ends. Finished, a portal swirls inside.
    draw(ctx, x, y, L, t) {
      const n = Math.min(5, Math.max(1, L)), rx = 11, ry = 13, done = n >= 5;
      if (done) { // the portal
        for (let i = 0; i < 70; i++) { const a = i * 2.39996 + t * 1.2, r = Math.sqrt(i / 70); const px_ = x + Math.cos(a) * r * (rx - 2), py = y + Math.sin(a) * r * (ry - 2); px(ctx, i % 3 ? 'p' : i % 2 ? 'c' : 'W', px_, py); }
        px(ctx, blink(t, 3) ? 'W' : 'c', x, y);
      }
      const end = n / 5 * Math.PI * 2, a0 = Math.PI / 2; // the ring grows from the bottom round both ways
      for (let i = 0; i < 120; i++) {
        const f = i / 120, a = a0 + (f - 0.5) * end; if (Math.abs(f - 0.5) * 2 > 1) continue;
        const ox = x + Math.cos(a) * rx, oy = y + Math.sin(a) * ry, ix = x + Math.cos(a) * (rx - 2), iy = y + Math.sin(a) * (ry - 2);
        px(ctx, 'k', ox, oy, 2, 2); px(ctx, done ? (i % 10 < 2 ? 'c' : 'G') : 'G', ix, iy); px(ctx, 'g', ox, oy);
      }
      if (!done) for (const d of [-1, 1]) { // the open ends: scaffold and welding sparks
        const a = a0 + d * end / 2, ex = x + Math.cos(a) * (rx - 1), ey = y + Math.sin(a) * (ry - 1);
        px(ctx, 'y', ex - 1, ey - 1, 1, 3); px(ctx, 'y', ex + 1, ey - 1, 1, 3);
        if (blink(t, 6, d)) { px(ctx, 'W', ex, ey); px(ctx, 'y', ex + d, ey - 1); }
      }
      px(ctx, 'k', x - 3, y + ry, 7, 3); px(ctx, 'G', x - 2, y + ry, 5, 2); // its foot
    },
  },
  core: {
    box: [-12, -10, 24, 20],
    // 1 a small black hole in a cage; 2 a glowing accretion disc; 3 four containment pylons; 4 a lensing halo with dust falling in; 5 jets out of both poles and gold clamps
    draw(ctx, x, y, L, t) {
      for (let q = 0.1; q < 1; q += 0.14) px(ctx, 'p', x, y + 8 + q * 6); // the tether down to the station
      const r = L >= 3 ? 4 : 3;
      if (L >= 5) { const k = blink(t, 8) ? 'W' : 'c'; for (let i = 0; i < 9; i++) { px(ctx, i < 3 ? k : 'c', x, y - r - 1 - i); px(ctx, i < 3 ? k : 'b', x, y + r + 1 + i * 0.5); } }
      if (L >= 4) { for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; if (blink(t * 2 + i * 0.4, 1)) px(ctx, 'P', x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 5)); }
        for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * 1.6, d = (r + 9) * (1 - ((t * 0.4 + i * 0.25) % 1)); px(ctx, 'o', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5); } }
      const disc = (front) => { if (L < 2) return; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2 + t * 2; if ((Math.sin(a) > 0) !== front) continue; px(ctx, i % 5 === 0 ? 'y' : i % 2 ? 'o' : 'r', x + Math.cos(a) * (r + 3), y + Math.sin(a) * 1.5); } };
      disc(false);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.hypot(dx, dy); if (d > r + 0.3) continue; px(ctx, d > r - 0.8 ? 'P' : 'k', x + dx, y + dy); }
      px(ctx, blink(t, 1.3) ? 'p' : 'P', x - 1, y - r + 1);
      disc(true);
      const cl = L >= 5 ? 'y' : 'G';
      for (const d of [-1, 1]) { px(ctx, 'k', x + d * (r + 5) - 1, y - 3, 3, 7); px(ctx, cl, x + d * (r + 5), y - 2, 1, 5); } // the cage clamps
      if (L >= 3) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px0 = x + dx * (r + 3), py0 = y + dy * (r + 2); px(ctx, 'k', px0 - 1, py0 - 1, 3, 3); px(ctx, blink(t, 2, dx + dy) ? 'c' : 'b', px0, py0); }
    },
  },
  anchor: {
    box: [-11, -3, 21, 21],
    // on the end of the main beam (side: which end): 1 a heavy block; 2 a spike under it; 3 glowing runes; 4 a chain out the far side; 5 gravity rings pulsing down the spike
    draw(ctx, x, y, L, t, side = 1) {
      beamArm(ctx, x, y + 3, side, 5); // the arm out from the beam end
      hull(ctx, x - 5, y, 11, 6, RUST);
      if (L >= 2) for (let i = 0; i < 9; i++) { const w = Math.max(1, 7 - Math.floor(i * 0.8)); px(ctx, 'k', x - Math.floor(w / 2) - 1 + (w % 2 ? 0 : 1), y + 6 + i, w + 1, 1); if (w > 2) px(ctx, 'G', x - Math.floor(w / 2) + (w % 2 ? 0 : 1), y + 6 + i, w - 1, 1); }
      if (L >= 3) { const c = blink(t, 1.5) ? 'c' : 'b'; px(ctx, c, x - 3, y + 2, 1, 2); px(ctx, c, x - 1, y + 2, 3, 1); px(ctx, c, x + 3, y + 2, 1, 2); if (L >= 2) px(ctx, c, x, y + 8, 1, 4); }
      if (L >= 4) for (let i = 1; i < 5; i++) px(ctx, i % 2 ? 'G' : 'g', x + side * (5 + i), y + 1 + Math.round(Math.sin(i * 0.8) * 2) + i);
      if (L >= 5) { const k = (t * 0.7) % 1; ctx.globalAlpha = 1 - k; for (let a = 0; a < 16; a++) { const r = a / 16 * Math.PI * 2; px(ctx, 'p', x + Math.cos(r) * (2 + k * 6), y + 8 + k * 8 + Math.sin(r) * 1.2); } ctx.globalAlpha = 1; px(ctx, 'y', x - 4, y + 1, 9, 1); }
    },
  },
  vault: {
    box: [-8, -5, 20, 21],
    // on the end of the main beam (side: which end): 1 a small safe; 2 data racks with blinking lights; 3 a round vault door that turns; 4 a memory crystal on top; 5 a gold door and a hologram
    draw(ctx, x, y, L, t, side = -1) {
      const w = L >= 3 ? 16 : 12, h = L >= 3 ? 13 : 10, x0 = x - w / 2;
      beamArm(ctx, x, y + Math.floor(h / 2), side, w / 2); // the arm out from the beam end
      hull(ctx, x0, y, w, h);
      if (L >= 2) for (const d of [0, 1]) { const rx = d ? x0 + w - 4 : x0 + 1; px(ctx, 'k', rx, y + 2, 3, h - 4); for (let i = 0; i < h - 5; i += 2) px(ctx, blink(t, 3, i * 0.3 + d) ? 'L' : 'l', rx + 1, y + 3 + i); }
      const cx = x, cy = y + Math.floor(h / 2), dr = L >= 3 ? 4 : 2, gold = L >= 5;
      for (let a = 0; a < 20; a++) { const r = a / 20 * Math.PI * 2; px(ctx, 'k', cx + Math.cos(r) * (dr + 1), cy + Math.sin(r) * (dr + 1)); }
      for (let dy = -dr; dy <= dr; dy++) for (let dx = -dr; dx <= dr; dx++) if (Math.hypot(dx, dy) <= dr + 0.2) px(ctx, gold ? 'y' : 'G', cx + dx, cy + dy);
      if (L >= 3) { const a = t * 0.8; for (let i = 0; i < 3; i++) { const r = a + i * 2.09; px(ctx, 'k', cx + Math.round(Math.cos(r) * 2.5), cy + Math.round(Math.sin(r) * 2.5)); } }
      px(ctx, gold ? 'W' : 'w', cx, cy);
      if (L >= 4) { px(ctx, 'k', x - 2, y - 4, 5, 4); px(ctx, 'p', x - 1, y - 4, 3, 3); px(ctx, blink(t, 1) ? 'W' : 'p', x, y - 5); px(ctx, 'P', x + 1, y - 2); }
      if (L >= 5 && blink(t, 0.5)) { ctx.globalAlpha = 0.5; for (let i = 0; i < 5; i++) px(ctx, 'c', x - 4 + i * 2, y + h + 1 + (i % 2), 1, 2); ctx.globalAlpha = 1; }
    },
  },
};
// the hab ring: a torus around the hub with lit windows on the near side
// 1 a thin ring; 2 a thicker tube with more windows; 3 hab pods at both ends; 4 green greenhouse domes on the pods; 5 a gold stripe and blinking nav lights
function ring3(ctx, x, y, L, t, back) {
  const rx = 21, ry = 4, thick = L >= 2 ? 1 : 0;
  for (let a = 0; a < 360; a += 2) {
    const r = a * Math.PI / 180, sx = Math.round(x + Math.cos(r) * rx), sy = Math.round(y + Math.sin(r) * ry);
    if ((Math.sin(r) < 0) !== back) continue;
    if (back) { px(ctx, 'k', sx, sy - 1 - thick, 1, 4 + thick); px(ctx, 'g', sx, sy - thick, 1, 2 + thick); continue; }
    px(ctx, 'k', sx, sy - 1, 1, 5 + thick); px(ctx, 'w', sx, sy, 1, 1); px(ctx, 'G', sx, sy + 1, 1, 1 + thick); px(ctx, L >= 5 && thick ? 'y' : 'g', sx, sy + 2 + thick, 1, 1);
  }
  if (back) return;
  const nw = [3, 6, 8, 10, 12][Math.min(5, Math.max(1, L)) - 1];
  for (let i = 0; i < nw; i++) { const r = Math.PI * (i + .5) / nw, sx = x + Math.cos(r) * rx, sy = y + Math.sin(r) * ry + 1; px(ctx, blink(t, .5, i * .7) ? 'y' : 'o', sx, sy); }
  if (L >= 3) for (const d of [-1, 1]) {
    const px0 = x + d * rx - 3;
    if (L >= 4) { px(ctx, 'k', px0 + 1, y - 5, 5, 3); px(ctx, 'l', px0 + 2, y - 4, 3, 2); px(ctx, 'L', px0 + 2, y - 4, 1, 1); }
    hull(ctx, px0, y - 3, 7, 7); px(ctx, 'k', px0 + 2, y - 1, 3, 2); px(ctx, blink(t, .4, d) ? 'y' : 'o', px0 + 3, y - 1);
    if (L >= 5) px(ctx, blink(t, 1.5, d > 0 ? .5 : 0) ? (d < 0 ? 'r' : 'L') : 's', x + d * (rx + 4), y);
  }
}

// pictures for the galactic goods (see the icon kind 'good'): one character per pixel, '.' is empty
const GOOD_PAL = {"k":"#1a1420","w":"#ffffff","W":"#c9d1e0","g":"#8a93a8","G":"#4a5262","r":"#e2453c","o":"#f08a24","y":"#ffd34d","b":"#4fd6e8","B":"#3a7ab0","i":"#d8f4ff","I":"#7ac0e0","l":"#6cff7a","L":"#2a9a3a","p":"#c08aff","P":"#6a3ab0","n":"#8a5a3a","N":"#5e3a26","t":"#c8955a","s":"#ff9ad0","S":"#a04a80","u":"#262640","U":"#4a4a72","v":"#6a1830","V":"#c0405a"};
const GOOD_SPR = {
  contra: ["............",".kkkkkkkkkk.",".knnnnnnnnk.",".knrttttrnk.",".kntrttrtnk.",".knttrrttnk.",".knttrrttnk.",".kntrttrtnk.",".knrttttrnk.",".knnnnnnnnk.",".kkkkkkkkkk.","............"],
  mach: [".....kk.....","..k.kWWk.k..",".kWkkWWkkWk.","..kWWWWWWk..",".kkWWggWWkk.","kWWWgkkgWWWk","kWWWgkkgWWWk",".kkWWggWWkk.","..kWWWWWWk..",".kWkkWWkkWk.","..k.kWWk.k..",".....kk....."],
  med: ["............","....kkkk....","....k..k....",".kkkkkkkkkk.",".kwwwwwwwwk.",".kwwwrrwwwk.",".kwwrrrrwwk.",".kwwrrrrwwk.",".kwwwrrwwwk.",".kWWWWWWWWk.",".kkkkkkkkkk.","............"],
  data: ["............","..y.y..y.y..",".kkkkkkkkkk.","ykLLLLLLLLky",".kLkkkkkkLk.","ykLkbbbbkLky",".kLkbiibkLk.","ykLkbbbbkLky",".kLkkkkkkLk.",".kkkkkkkkkk.","..y.y..y.y..","............"],
  silk: ["............","............","..kkkkkkkk..",".kswwsssssk.",".kSSSSSSSSk.",".kkkkkkkkkk.",".kpwwpppppk.",".kPPPPPPPPk.",".kkkkkkkkkk.",".kbwwbbbbbk.",".kBBBBBBBBk.",".kkkkkkkkkk."],
  wine: [".....kk.....","....knnk....","....kvvk....","....kvvk....","...kvvvvk...","..kvVvvvvk..","..kvVwwwvk..","..kvVwywvk..","..kvVwwwvk..","..kvvvvvvk..","..kkkkkkkk..","............"],
  g0: ["............","............","...kkkkkk...","..knoonnok..",".knoGnnonnk.",".knnnnGnnok.","knonnnnnnGk.","knnGnonnnk..",".knnnnnonk..","..kkknnnk...",".....kkk....","............"],
  g1: [".....kk.....","...kkiikk...",".kkiiwiiikk.","kIIiiiiiiBBk","kIIIIiiBBBBk","kIIIIIBBBBBk","kIwIIIBBBBBk","kIIIIIBBBbBk","kIIIIIBBBBBk",".kkIIIBBBkk.","...kkIBkk...",".....kk....."],
  g2: ["............","...kkkkkk...",".kklllylllk.","kllylllllllk","kLLLLLLLLLLk",".kkkWWWWkkk.","....kWWk....","....kWWk....",".l..kWWk..l.","...kWWWWk...","..l.kkkk....","........l..."],
  g3: [".....k......","....kUk.....","....kuUk....","...kuuoUk...","...kuouuUk..","..kuuuouuk..","..kuouuyuUk.",".kuuuouuuUk.",".kuuuuouuuk.","kuouuuuouuk.","kkkkkkkkkkk.","............"],
  g4: [".....kk.....","....kppk....","....kpPk....",".k..kpPk..k.","kpk.kpPk.kpk","kpPkkpPkkpPk","kpPkpwpPkpPk","kpPkppPPkpPk",".kpkppPPkPk.",".kkkpPPPkkk.","..kkkkkkkk..","............"],
  g5: ["............","............",".....kk.....","....kwwk....","...kwwWwk...","..kwWwwwWk..","..kwwwWwwk..",".kwWwwwwWwk.",".kwwwWwwwwk.","kWwwwwwWwwwk","kkkkkkkkkkkk","............"],
  g6: ["............","..k......k..",".kyk....kbk.",".kyyk..kbbk.","..kyyk.kbk..","...kyk..k...","......k.....",".k...kbk....","kbk.kbwbk...",".kbkbbbk.kk.","..kkkkk.kyyk","..........k."],
  g7: ["....kkkk....","....kWWk....","..kkkkkkkk..","..kBBBBBBk..","..kBBByBBk..","..kBByyBBk..","..kByyyyBk..","..kBBByBBk..","..kBByBBBk..","..kBBBBBBk..","..kkkkkkkk..","............"],
  g8: ["............","...kkkkkk...","...kWWWWk...","....kggk....","...kggggk...","..kgWggggk..","..kgWggggk..","..kgggggGk..","..kgggggGk..","...kggggk...","....kkkk....","............"],
  g9: ["............","....kkkk....","..kkuUUukk..",".kuuUwUuuuk.",".kuUUUuuuuk.","kuuuuuuuwuuk","kuuuUuuuuuuk","kuwuuuuuUuuk",".kuuuuuuuuk.","..kkuuuukk..","....kkkk....","............"],
};
// pictures for the expedition places (known places by id, signals by kind), same palette, drawn at 2x in the lists (the star chart keeps its diamonds)
const SITE_SPR = {
  ringfield: ["............","....kkkk....","...kWWgGk...",".ttkgggGktt.","tt..kkkk..tt","t..........t","tt...kkk..tt",".tttkWGkttt.","....kgGk....","....kkk.....","............","............"],
  yard: ["............","kk........kk","ko.kkkkkk.ok","kokWWWWggkok","kokWggggGkok","kkkgggggGkkk","kokgggGGGkok","ko.kGG.kk.ok","ko..kk....ok","kkkkkkkkkkkk","ko........ok","kk........kk"],
  convoy: ["............","............","kkkkkkkkkkk.","kookbbkllkWk","kookbbkllkWk","kookbbkllkWk","knnkBBkLLkgk","kkkkkkkkkkkk","..g...g...g.","............","............","............"],
  relay: ["....krk.....","..kkkkkkk...",".kWWWWWWWk..","..kggggGk...","...kkkkk....",".....kk.....","....kgGk....","....kgGk....","...kkgGkk...","...kgggGk...","..kGGGGGGk..","..kkkkkkkk.."],
  grave: ["............","kkkkk.......","kgrrgkk.....","kggggggk....","kGGGgggk.o..",".kkkGGGkoyo.","....kkkk.o..","......kkkk..",".....kgggGk.","....kggGGGGk","....kGGGkkk.",".....kkk...."],
  nebula: ["............","....pp..b...","..ppPPp.....",".pPPppPPp...","pPpbbpPPpp..",".pPbibbpPPp.","..pbbbpPPp..","...pPPpp..b.","....pp......",".b......pp..","......ppPPp.",".......pp..."],
  ark: ["............","....kkkk....","...kllLlk...","..kliwlLLk..",".kkkkkkkkkk.","kWyWyWyWyWWk","kgggggggggGk",".kGGGGGGGGk.","..kkkkkkkk..","............","............","............"],
  ruins: ["............","kkkkkkkkkkkk","kUUUUUUUUUUk","kkkkkkkkkkkk",".kUk....kUk.",".kUk.ll.kUk.",".kUkllllkUk.",".kUk.ll.kUk.",".kUk....kUk.",".kUk....kkk.","kkkkkkkkkkkk","kuuuuuuuuuuk"],
  rift: [".....k...g..",".....kp.....","....kpk.....","....kpwk....","...kpwwpk...","g..kpwwpk...","....kpwpk...","....kpwk..g.","...kpwk.....","...kpk......","....kp......",".....k......"],
  void: ["............","...oooooo...","..o.kkkk.o..",".o.kkkkkk.o.","oykkkkkkkkyo","o.kkkkkkkk.o","oykkkkkkkkyo",".o.kkkkkk.o.","..o.kkkk.o..","...oooooo...","............","............"],
  wreck: ["............","........kk..","......kkWgk.","....kkWWggk.","..kkWWgkggk.",".kWWggkkgGk.","kWgggkkgGGk.","kgggggGGGk..","kGGGGGGkk...",".kkkkkk..g..","........g...","...g........"],
  field: ["............",".kkk........","kntnk...kk..","knnNk..kgtk.",".kkk...kgGk.","........kk..","...kkkk.....","..kntWnk....","..knnntk....","..kNnnNk....","...kkkk.....","............"],
  comet: ["............","............","........kkk.",".......kiwik","...b..kiwwik","..bb.kIiiik.",".bIbbkIIik..","bIibbIIkk...",".bbIbbk.....","..bb.b......","............","............"],
  pirate: ["...kkkkkk...","..kWWWWWWk..",".kWWWWWWWWk.",".kWkkWWkkWk.",".kWkkWWkkWk.",".kWWWkkWWWk.","..kWWWWWWk..","...kWkWkWk..","...kkkkkkk..","kk........kk","..kk....kk..","....kkkk...."],
  battle: [".....y......","..o..y..o...","...o.y.o....","....oyo.....","yyyyywyyyyy.","....oyo.....","...o.y.o....","..o..y..o...",".....y......","............","..kk...kkk..",".kGgk.kgGk.."],
  anomaly: ["............","...kkkkkk...","..kpppppPk..",".kpkkkkkpPk.",".kpkPPPkpPk.",".kpkPwPkpPk.",".kpkPPkkpPk.",".kpkkkkppPk.",".kppppppPk..","..kPPPPPk...","...kkkkk....","............"],
  distress: ["......r.....",".r..r.r.r...","..r..rrr..r.","....krrrk...","....kwwwk...","...kwwwwwk..","..kWWWWWWWk.","..kWbWbWbWk.","..kgggggggk.","...kkkkkkk..","............","............"],
  vault: ["..kkkkkkkk..",".kGGGGGGGGk.","kGgggggggGGk","kGgkkkkkgGGk","kGgkykykgGGk","kGgkkWkkgGGk","kGgkykykgGGk","kGgkkkkkgGGk","kGgggggggGGk","kGGGGGGGGGGk",".kkkkkkkkkk.","............"],
};
// ---- list icons: sprites drawn onto little canvases, cached as data URLs ----
const ICONS = {};
function icon(key) {
  if (ICONS[key]) return ICONS[key];
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const ctx = c.getContext('2d');
  const [kind, id, tier] = key.split(':');
  const center = name => { const [w, h] = sprSize(name), sc = Math.max(1, Math.min(3, Math.floor(20 / Math.max(w, h)))); ctx.save(); ctx.translate(12 - w * sc / 2, 12 - h * sc / 2); ctx.scale(sc, sc); drawSprite(ctx, name, 0, 0); ctx.restore(); };
  if (kind === 'ship' || kind === 'planet') { const src = kind === 'ship' ? Scene.shipIcon(id) : Scene.planetIcon(+id), sc = Math.max(1, Math.floor(22 / Math.max(src.width, src.height))), w = src.width * Math.min(sc, 22 / src.width), h = src.height * Math.min(sc, 22 / src.width); ctx.imageSmoothingEnabled = false; ctx.drawImage(src, Math.round(12 - w / 2), Math.round(12 - h / 2), Math.round(w), Math.round(h)); }
  else if (kind === 'good' || kind === 'site') { // galactic goods and expedition places: 12 x 12 pixel pictures drawn at double size
    const rows = kind === 'site' ? SITE_SPR[id] || SITE_SPR.wreck : GOOD_SPR[id] || GOOD_SPR.contra;
    rows.forEach((r, y) => { for (let x = 0; x < 12; x++) { const ch = r[x]; if (ch !== '.') { ctx.fillStyle = GOOD_PAL[ch]; ctx.fillRect(x * 2, y * 2, 2, 2); } } });
  }
  else if (kind === 'claim') { // founding a town: a flag planted on a rounded dirt patch beside a little dome
    const P = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    [[3, 17, 18], [2, 18, 20], [1, 19, 22], [1, 20, 22], [2, 21, 20], [3, 22, 18]].forEach(([x, y, w]) => P('#1a1420', x, y, w)); // outline, rounded at both ends
    [[4, 18, 16], [3, 19, 18], [2, 20, 20], [3, 21, 18]].forEach(([x, y, w]) => P('#8a5a3a', x, y, w)); P('#b07a4a', 4, 18, 8); P('#b07a4a', 3, 19, 4); P('#5e3a26', 3, 21, 18); P('#5e3a26', 15, 20, 3); P('#b07a4a', 19, 19, 2);
    [[6, 12, 7], [5, 13, 9], [4, 14, 11], [4, 15, 11], [4, 16, 11], [4, 17, 11]].forEach(([x, y, w]) => P('#1a1420', x - 1, y - 1, w + 2)); // dome
    [[7, 12, 5], [6, 13, 7], [5, 14, 9], [5, 15, 9], [5, 16, 9], [5, 17, 9]].forEach(([x, y, w]) => P('#a8e8ff', x, y, w)); P('#ffffff', 7, 13, 2); P('#ffffff', 6, 14, 1, 2); P('#4f9ab8', 5, 17, 9); P('#1a1420', 9, 15, 2, 3); P('#ffd34d', 9, 15, 2, 1);
    P('#1a1420', 16, 2, 3, 17); P('#e3e8f2', 17, 2, 1, 16); P('#ffd34d', 17, 1, 1, 1); // pole
    P('#1a1420', 18, 2, 5, 7); P('#4fd6e8', 18, 3, 4, 5); P('#e3e8f2', 18, 5, 4, 1); P('#2a8aa0', 21, 3, 1, 5); // flag
  }
  else if (kind === 'col') { ctx.imageSmoothingEnabled = false; ctx.drawImage(Colony.buildIcon(id), 0, 0); }
  else if (kind === 'pet') { ctx.imageSmoothingEnabled = false; ctx.drawImage(Interior.petIcon(id), 0, 0); }
  else if (kind === 'room') { const src = Interior.roomIcon(id); ctx.imageSmoothingEnabled = false; ctx.drawImage(src, 0, 0); }
  else if (kind === 'role' || kind === 'face') {
    const [, , skin, hair] = key.split(':'), pal = { ...PAL, b: PAL[ROLE_COL[id]] || PAL.b, f: skin || PAL.f, h: hair || PAL.h };
    if (id === 'engineer' || id === 'pilot') pal.y = PAL.k; // badge colour that shows on a yellow or blue suit
    ctx.save(); ctx.translate(12 - 7 * 3 / 2, 12 - 7 * 3 / 2); ctx.scale(3, 3); drawSprite(ctx, 'person', 0, 0, false, pal); ctx.restore();
  }
  else if (kind === 'gear') center(GEAR_SPR[id] || 'wrench');
  else if (kind === 'decor') { const big = !['whale', 'lamp', 'moon', 'tree', 'vending', 'flag', 'chimney', 'bell', 'neon', 'kettle'].includes(id); ctx.save(); ctx.translate(12, id === 'neon' ? 6 : big ? 20 : id === 'whale' ? 23 : 19); if (big) ctx.scale(2, 2); drawDecor(ctx, id, 0, 0, 0.3, 6); ctx.restore(); }
  else if (kind === 'ftr') { ctx.save(); ctx.translate(12, 12); ctx.scale(2, 2); Dogfight.drawRot(ctx, Dogfight.SP[id], 0, 0, -Math.PI / 2); ctx.restore(); } // fighters and raiders, nose up
  else if (kind === 'relic') center(id);
  else if (kind === 'gun') { // a gun turret: a riveted base, a domed head and twin barrels angled up and right
    const P = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    for (let i = 0; i < 9; i++) { P('#0b0d1a', 10 + i, 11 - i, 3, 3); P('#0b0d1a', 13 + i, 13 - i, 3, 3); }
    for (let i = 0; i < 8; i++) { P('#8a93a8', 11 + i, 12 - i); P('#8a93a8', 14 + i, 14 - i); }
    P('#e2453c', 19, 4, 2, 1); P('#e2453c', 22, 6, 1, 2);
    P('#0b0d1a', 5, 9, 12, 9); P('#5a6378', 6, 10, 10, 7); P('#8a93a8', 7, 10, 7, 2); P('#c9d1e0', 8, 10, 3, 1); P('#f08a24', 9, 13, 3, 2);
    P('#0b0d1a', 2, 17, 18, 5); P('#3b4252', 3, 18, 16, 3); P('#5a6378', 3, 18, 16, 1); for (let x = 5; x < 19; x += 4) P('#0b0d1a', x, 20);
  }
  else if (kind === 'mod') { const a = MOD_ART[id], [bx, by, bw, bh] = a.box, sc = Math.max(1, Math.min(2, Math.floor(22 / Math.max(bw, bh)))); ctx.save(); ctx.translate(12 - (bx + bw / 2) * sc, 12 - (by + bh / 2) * sc); ctx.scale(sc, sc); a.back && a.back(ctx, 0, 0, 3, 0); a.draw(ctx, 0, 0, 3, 0); ctx.restore(); }
  else center(id);
  if (tier !== undefined) { // a little rank badge
    const cols = ['l', 'c', 'y', 'o', 'p'], tt = +tier;
    px(ctx, 'k', 15, 15, 9, 9); px(ctx, cols[tt % 5], 16, 16, 7, 7);
    drawText(ctx, String(tt + 1), 18, 17, '#0b0d1a', null);
  }
  return (ICONS[key] = c.toDataURL());
}
const iconImg = (key, cls = 'ico') => `<img class="${cls}" src="${icon(key)}" alt="">`;

