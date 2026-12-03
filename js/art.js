// Scrapyard Orbit - pixel art: palette, sprites, a 3x5 pixel font, station modules and list icons.
// Everything is drawn with whole pixels (fillRect) on small canvases that CSS scales up.
const PAL = {
  k: '#0b0d1a', g: '#3b4252', G: '#6b7387', w: '#c9d1e0', W: '#ffffff',
  o: '#f08a24', y: '#ffd34d', r: '#e2453c', R: '#8c2232', b: '#2a6fdb', B: '#173a7a',
  c: '#4fd6e8', p: '#9b5cff', P: '#4d2a8a', n: '#7a4a32', N: '#b5733f', l: '#3fbf5a', L: '#a6f06a', s: '#1d2135',
};

// sprites face right. '.' is empty. Rows may be different lengths.
const SPR = {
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
  glove: ['.kkkk.', 'kGGGGk', 'kGGGGk', 'kGwGGk', '.kGGk.', '.kooko'],
  torch: ['......y', '.....oy', 'kkkkkko', 'kGGGGk.', 'kGwGGk.', 'kkkkkk.'],
  press: ['kkkkkkk', 'kGGGGGk', 'kkkgkkk', '..kgk..', 'kkkgkkk', 'kyyyyyk', 'kkkkkkk'],
  medal: ['.k...k.', '.rk.kr.', '..rkr..', '.kyyyk.', 'kyyWyyk', 'kyyyyyk', '.kyyyk.'],
  lock: ['.kkk.', 'k...k', 'kkkkk', 'kGwGk', 'kGGGk', 'kkkkk'],
};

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

// ---- 3x5 pixel font for numbers in the scene ----
const FONT = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
  '+': '000010111010000', '.': '000000000000010', 'K': '101101110101101', 'M': '101111111101101', 'B': '110101110101110',
  'T': '111010010010010', 'Q': '111101101111001', 'a': '000011101101011', 'i': '010000010010010', 'e': '000111111100011', 'x': '000101010101000',
  'S': '011100010001110', 'p': '000110101110100', 'O': '111101101101111', 'D': '110101101101110', 'G': '011100101101011', 'L': '100100100100111',
  'R': '110101110101101', 'A': '010101111101101', 'C': '011100100100011', 'E': '111100110100111', 'F': '111100110100100', 'H': '101101111101101',
  'I': '111010010010111', 'N': '110101101101101', 'P': '110101110100100', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101',
  'Y': '101101010010010', '!': '010010010000010', ' ': '000000000000000', '/': '001001010100100', '-': '000000111000000', 'J': '001001001101111',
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

// ---- station modules: draw(ctx, x, y, level, t) around an anchor point; box = footprint for the empty-slot outline ----
function px(ctx, c, x, y, w = 1, h = 1) { ctx.fillStyle = PAL[c] || c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
const blink = (t, rate, phase = 0) => Math.floor(t * rate + phase) % 2 === 0;

const MOD_ART = {
  solar: {
    box: [-3, -22, 6, 44],
    draw(ctx, x, y, L, t) {
      const len = 6 + 4 * Math.max(1, L);
      px(ctx, 'G', x - 1, y - len - 1, 2, len * 2 + 2);
      for (const dir of [-1, 1]) {
        for (let i = 0; i < len; i += 4) {
          const yy = dir < 0 ? y - 2 - i - 3 : y + 2 + i;
          px(ctx, 'k', x - 4, yy - 1, 9, 5); px(ctx, 'B', x - 3, yy, 7, 3); px(ctx, 'b', x - 3, yy, 3, 1); px(ctx, 'b', x + 1, yy + 1, 3, 1);
          if (blink(t, .5, i)) px(ctx, 'c', x - 3 + (i % 7), yy, 1, 1);
        }
      }
    },
  },
  scanner: {
    box: [-6, -18, 12, 10],
    draw(ctx, x, y, L, t) {
      px(ctx, 'G', x, y - 8, 1, 8);
      const a = Math.sin(t * .8) > 0 ? 1 : -1;
      px(ctx, 'k', x - 5, y - 15, 11, 4); px(ctx, 'w', x - 4, y - 14, 9, 2); px(ctx, 'G', x - 3, y - 12, 7, 1);
      px(ctx, 'k', x + a * 2, y - 18, 1, 3); px(ctx, blink(t, 2) ? 'c' : 'b', x + a * 2, y - 19);
      for (let i = 1; i < L; i++) px(ctx, 'c', x - 5 + i * 2, y - 16, 1, 1);
    },
  },
  beacon: {
    box: [-3, -30, 6, 22],
    draw(ctx, x, y, L, t) {
      px(ctx, 'k', x - 1, y - 28, 3, 20); px(ctx, 'G', x, y - 28, 1, 20);
      for (let i = 0; i < L; i++) px(ctx, 'w', x - 2, y - 12 - i * 3, 5, 1);
      const on = blink(t, 1.2);
      px(ctx, on ? 'r' : 'R', x - 1, y - 31, 3, 3);
      if (on) { ctx.globalAlpha = .35; px(ctx, 'r', x - 3, y - 33, 7, 7); ctx.globalAlpha = 1; }
    },
  },
  hab: {
    box: [-22, -6, 44, 14],
    back(ctx, x, y, L, t) { ringPart(ctx, x, y, L, t, true); },
    draw(ctx, x, y, L, t) { ringPart(ctx, x, y, L, t, false); },
  },
  foundry: {
    box: [0, 0, 13, 11],
    draw(ctx, x, y, L, t) {
      px(ctx, 'k', x, y, 13, 11); px(ctx, 'n', x + 1, y + 1, 11, 9); px(ctx, 'N', x + 1, y + 1, 11, 2);
      const glow = ['o', 'y', 'o', 'r'][Math.floor(t * 6) % 4];
      px(ctx, 'k', x + 3, y + 4, 7, 5); px(ctx, glow, x + 4, y + 5, 5, 3); px(ctx, 'y', x + 5, y + 6, 3, 1);
      for (let i = 0; i < L; i++) { px(ctx, 'k', x + 1 + i * 2, y - 4, 2, 4); px(ctx, 'G', x + 1 + i * 2, y - 4, 1, 4); if (blink(t, 1.5, i)) px(ctx, 'o', x + 1 + i * 2, y - 5); }
    },
  },
  fab: {
    box: [0, 0, 12, 9],
    draw(ctx, x, y, L, t) {
      px(ctx, 'k', x, y, 12, 9); px(ctx, 'g', x + 1, y + 1, 10, 7); px(ctx, 'G', x + 1, y + 1, 10, 1);
      for (let i = 0; i < 4; i++) px(ctx, blink(t, 3, i * .7) ? 'c' : 's', x + 2 + i * 2, y + 3);
      for (let i = 0; i < L; i++) px(ctx, blink(t, 2, i) ? 'L' : 'l', x + 2 + i * 2, y + 6);
    },
  },
  dock: {
    box: [-7, 0, 14, 10],
    draw(ctx, x, y, L, t) {
      const open = 2 + Math.round(Math.sin(t * 1.2) + 1);
      px(ctx, 'k', x - 3, y, 7, 3); px(ctx, 'G', x - 2, y, 5, 2);
      for (const d of [-1, 1]) {
        const ax = x + d * open;
        px(ctx, 'k', ax - 1, y + 2, 3, 6 + L); px(ctx, 'w', ax, y + 2, 1, 5 + L);
        px(ctx, 'k', ax - (d < 0 ? 0 : 2), y + 7 + L, 3, 2); px(ctx, 'y', ax - (d < 0 ? 0 : 1), y + 7 + L, 2, 1);
      }
    },
  },
  drive: {
    box: [-6, 0, 12, 14],
    draw(ctx, x, y, L, t) {
      px(ctx, 'k', x - 4, y, 9, 6); px(ctx, 'G', x - 3, y + 1, 7, 4); px(ctx, 'w', x - 3, y + 1, 7, 1);
      px(ctx, 'k', x - 5, y + 6, 11, 3); px(ctx, 'g', x - 4, y + 6, 9, 2);
      const fl = 2 + L + (Math.floor(t * 12) % 3);
      for (let i = 0; i < fl; i++) px(ctx, i < 2 ? 'W' : i < 4 ? 'c' : 'b', x - Math.max(0, 3 - (i >> 1)), y + 9 + i, Math.max(1, 7 - i), 1);
    },
  },
};
function ringPart(ctx, x, y, L, t, back) {
  const rx = 20, ry = 6;
  for (let a = 0; a < 360; a += 3) {
    const r = a * Math.PI / 180, sx = x + Math.cos(r) * rx, sy = y + Math.sin(r) * ry;
    if ((Math.sin(r) < 0) !== back) continue;
    px(ctx, back ? 'g' : 'G', sx, sy, 2, 2); px(ctx, 'k', sx, sy + 2, 2, 1);
  }
  if (!back) for (let i = 0; i < L * 3; i++) {
    const r = (i / (L * 3)) * Math.PI + t * .4 % Math.PI, sx = x + Math.cos(r) * rx, sy = y + Math.sin(r) * ry;
    if (Math.sin(r) > 0) px(ctx, blink(t, 1, i) ? 'y' : 'o', sx, sy);
  }
}

// ---- list icons: sprites drawn onto little canvases, cached as data URLs ----
const ICONS = {};
function icon(key) {
  if (ICONS[key]) return ICONS[key];
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const ctx = c.getContext('2d');
  const [kind, id, tier] = key.split(':');
  const center = name => { const [w, h] = sprSize(name), sc = Math.max(1, Math.min(3, Math.floor(20 / Math.max(w, h)))); ctx.save(); ctx.translate(12 - w * sc / 2, 12 - h * sc / 2); ctx.scale(sc, sc); drawSprite(ctx, name, 0, 0); ctx.restore(); };
  if (kind === 'mod') { const a = MOD_ART[id], [bx, by, bw, bh] = a.box, sc = Math.max(1, Math.min(2, Math.floor(22 / Math.max(bw, bh)))); ctx.save(); ctx.translate(12 - (bx + bw / 2) * sc, 12 - (by + bh / 2) * sc); ctx.scale(sc, sc); a.back && a.back(ctx, 0, 0, 3, 0); a.draw(ctx, 0, 0, 3, 0); ctx.restore(); }
  else center(id);
  if (tier !== undefined) { // a little rank badge
    const cols = ['l', 'c', 'y', 'o', 'p'], tt = +tier;
    px(ctx, 'k', 15, 15, 9, 9); px(ctx, cols[tt % 5], 16, 16, 7, 7);
    drawText(ctx, String(tt + 1), 18, 17, '#0b0d1a', null);
  }
  return (ICONS[key] = c.toDataURL());
}
const iconImg = (key, cls = 'ico') => `<img class="${cls}" src="${icon(key)}" alt="">`;
