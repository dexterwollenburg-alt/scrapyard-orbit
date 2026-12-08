// Scrapyard Orbit - the lists under the scene: one draw function per screen (builds the rows) and one live function (updates numbers).
// Helpers shared with main.js live here because this file loads first.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg', 'Uvg', 'Dvg', 'Tvg', 'Qavg', 'Qivg', 'Sxvg', 'Spvg', 'Ocvg', 'Novg', 'Tg'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3)), v = n / 1000 ** e;
  return e >= SUF.length - 1 && v >= 1000 ? n.toExponential(2) : (v < 100 ? v.toFixed(v < 10 ? 2 : 1) : Math.floor(v)) + SUF[e];
}
const pct = v => (v >= 10 ? fmt(v * 100) : Math.round(v * 100)) + '%';
function dur(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec >= 3600) return Math.floor(sec / 3600) + 'h ' + String(Math.floor(sec / 60) % 60).padStart(2, '0') + 'm';
  if (sec >= 60) return Math.floor(sec / 60) + 'm ' + String(sec % 60).padStart(2, '0') + 's';
  return sec + 's';
}
const RES = { scrap: 'scrap', credits: 'credits', alloy: 'alloy', parts: 'parts' };
const costHtml = (cost, p) => Object.entries(cost).map(([r, v]) => `<span class="${E.wallet(S, r, p) >= v ? '' : 'no'}">${fmt(v)} ${RES[r]}</span>`).join(' + ');
const planetName = (p = S.at) => E.D.planets[p].n;
const bar = (f, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%"></i></span>`;
const faceKey = c => `face:${c.role}:${c.skin}:${c.hair}`;
const qualCol = q => E.D.quality[q].c;
function rowHtml(attrs, ico, name, desc, right, extra = '') {
  return `<button class="row" ${attrs}>${iconImg(ico)}<span><b>${esc(name)}</b><small>${desc}</small>${extra}</span><span class="r">${right}</span></button>`;
}
const card = (ico, name, desc, right = '', extra = '', cls = '') => `<div class="row ${cls}">${iconImg(ico)}<span><b>${esc(name)}</b><small>${desc}</small>${extra}</span><span class="r">${right}</span></div>`;
const ok = (el, yes) => { el.disabled = !yes; el.classList.toggle('ok', yes); };

// ================= YARD =================
function drawDrones() {
  const list = E.D.helpers, firstLocked = list.findIndex((h, i) => !E.own(S, h.id) && i > 0 && !E.own(S, list[i - 1].id));
  return `<div class="bulk" id="bulk">${['1', '10', '100', 'max'].map(n => `<button data-n="${n}" class="${bulk === n ? 'on' : ''}">${n === 'max' ? 'Max' : 'x' + n}</button>`).join('')}</div>` +
    (S.reached > 1 ? `<p class="note">Drones for the <b>${esc(planetName())}</b> station.</p>` : '') + list.map((h, i) => {
    if (firstLocked >= 0 && i > firstLocked) return '';
    if (i === firstLocked) return card('spr:lock', 'Unknown signal…', `Buy a ${esc(list[i - 1].n)} first`, '', '', 'myst');
    return rowHtml(`data-h="${h.id}"`, 'spr:' + h.id, h.n, esc(h.d), `<span class="own">${E.own(S, h.id)}</span><span class="cost"></span>`, '<small class="rt"></small>');
  }).join('');
}
function liveDrones() {
  document.querySelectorAll('#view [data-h]').forEach(el => {
    const id = el.dataset.h, o = E.own(S, id), n = bulk === 'max' ? Math.max(1, E.maxBuy(S, id, o, S.credits)) : +bulk, c = E.helperCost(S, id, o, n), y = S.credits >= c;
    el.querySelector('.cost').innerHTML = `<span class="${y ? '' : 'no'}">${n > 1 || bulk === 'max' ? 'x' + n + ' ' : ''}${fmt(c)} cr</span>`;
    el.querySelector('.own').textContent = o;
    el.querySelector('.rt').textContent = `${fmt(E.helperRate(S, id))}/s each${o ? ' · ' + fmt(o * E.helperRate(S, id)) + '/s total' : ''}`;
    ok(el, y);
  });
}
const openUps = () => E.D.upgrades.filter(u => E.upgradeOpen(S, u)).sort((a, b) => a.cost - b.cost);
const upIcon = u => (u.kind === 'helper' ? `spr:${u.target}:${u.tier}` : u.kind === 'tapx' ? 'spr:glove:0' : u.kind === 'tap' ? (u.tier ? 'spr:torch:' + u.tier : 'spr:glove:0') : 'spr:press:' + u.tier);
// the next upgrades still hidden: the first one not yet open in each line (each drone you have, tapping, selling), closest first,
// as mystery cards that say what opens them; enough of them that the list never looks empty
function lockedUps(n) {
  const next = {};
  for (const u of E.D.upgrades) { const k = u.kind === 'helper' ? u.target : u.kind; if (S.ups[u.id] || next[k] || (u.need.gal || 0) > (S.galaxy || 0)) continue; next[k] = u; }
  return Object.values(next).filter(u => !E.upgradeOpen(S, u) && (u.kind !== 'helper' || E.ownMax(S, u.target) > 0)).map(u => {
    const q = u.need;
    if (q.own) { const h = E.H[q.own[0]], have = E.ownMax(S, q.own[0]); return { u, f: have / q.own[1], txt: `Own ${q.own[1]} ${esc(h.n)}s at one station (${have} now)` }; }
    if (q.taps !== undefined) return { u, f: S.tapsEver / q.taps, txt: `Tap the ship ${fmt(q.taps)} times (${fmt(S.tapsEver)} so far)` };
    return { u, f: S.credAll / q.credAll, txt: `Earn ${fmt(q.credAll)} credits in all (${fmt(S.credAll)} so far)` };
  }).sort((a, b) => b.f - a.f).slice(0, n);
}
function drawUps() {
  const here = E.D.upgrades.filter(u => (u.need.gal || 0) <= (S.galaxy || 0)), open = openUps(), got = here.filter(u => S.ups[u.id]).length, locked = lockedUps(Math.max(3, 7 - open.length));
  return (open.length ? open.map(u => rowHtml(`data-u="${u.id}"`, upIcon(u), u.n, esc(u.d), `<span class="cost">${fmt(E.upgradeCost(S, u))} cr</span>`)).join('')
    : '<p class="note">No upgrades to buy right now. The ones below open as you go.</p>') +
    (locked.length ? '<h3>Coming up</h3>' + locked.map(l => card('spr:lock', 'Unknown upgrade…', l.txt, '', bar(l.f), 'myst')).join('') : '') +
    `<p class="note">${got} of ${here.length} upgrades owned. Upgrades help every station.${S.galaxy ? ' Every galaxy adds Warp upgrades: one more x2 for each drone and x1.5 for taps.' : ''}</p>`;
}
function liveUps() { document.querySelectorAll('#view [data-u]').forEach(el => { const y = S.credits >= E.upgradeCost(S, E.U[el.dataset.u]); ok(el, y); el.querySelector('.cost').classList.toggle('no', !y); }); }

// ================= STATION =================
// station style: paint jobs, decorations, drone paint and trails (looks only). Keepsakes drop from unique wrecks.
// a folding group: title row always shown, body only when open; remembers each group's state while the game runs
const grpOpen = {};
const grp = (k, title, body, open = false) => `<details class="grp" ${(grpOpen[k] ?? open) ? 'open' : ''} ontoggle="grpOpen['${k}']=this.open"><summary><h3>${title}</h3></summary>${body}</details>`;
// Station, Style: each list is a grid of small tiles; tap one to use it (or see it, if you do not own it yet).
// The tapped tile's details show in a box under its grid, with a Buy button when it can be bought.
const styleSel = {};
function drawStyle() {
  const st = E.styleOf(S), steel = ['#6b7387', '#3b4252', '#c9d1e0'], cx = S.codex || {}, D = E.D.style;
  const sw = cols => `<span class="sw">${cols.map(x => `<i style="background:${PAL[x] || x}"></i>`).join('')}</span>`;
  const isOn = (kind, id) => kind === 'decor' ? !!(E.styleOwned(S, 'decor', id) && st.decor[id]) : st[{ paint: 'paint', dpaint: 'drone', trail: 'trail' }[kind]] === id;
  const icon = (kind, it) => kind === 'decor' ? iconImg('decor:' + it.id) : sw(kind === 'trail' ? it.c.slice(0, 3) : it.c || steel);
  const tile = (kind, it) => {
    const own = E.styleOwned(S, kind, it.id), on = isOn(kind, it.id), lock = !own && (it.fac || it.uq), sel = styleSel[kind] === it.id;
    const tag = on ? (kind === 'decor' ? 'up' : 'in use') : own ? '✓' : lock ? (it.fac ? 'gift' : 'keepsake') : fmt(E.styleCost(S, kind, it.id)) + ' cr';
    return `<button class="tile ${on ? 'on' : ''} ${own ? 'own' : ''} ${lock ? 'lock' : ''} ${sel ? 'sel' : ''}" data-stile="${kind}:${it.id}">${lock ? iconImg('spr:lock') : icon(kind, it)}<b>${lock && it.uq && !cx[it.uq] ? '???' : esc(it.n)}</b><small>${tag}</small></button>`;
  };
  const detail = (kind, list) => {
    const it = list.find(x => x.id === styleSel[kind]); if (!it) return '';
    const own = E.styleOwned(S, kind, it.id), on = isOn(kind, it.id);
    let txt = it.d ? esc(it.d) + ' ' : '', btn = '';
    if (!own && it.fac) txt += `A gift from the <b>${esc(E.FAC[it.fac].n)}</b> when you reach Honored (Trade, Factions).`;
    else if (!own && it.uq) txt += `A keepsake: it drops now and then from ${cx[it.uq] ? `the unique wreck <b>${esc(E.MODEL[it.uq].n)}</b>` : 'a unique wreck you have not found yet'}.`;
    else if (it.uq) txt += `<i>Keepsake from ${esc(E.MODEL[it.uq].n)}.</i> `;
    if (own) txt += on ? (kind === 'decor' ? 'Up on your station. Tap it again to take it down.' : 'In use now.') : (kind === 'decor' ? 'Tap it again to put it up.' : 'Owned.');
    else if (!it.fac && !it.uq) { const c = E.styleCost(S, kind, it.id); txt += 'Not yet owned. Tap the tile again, or the button, to buy it and use it straight away.'; btn = `<div class="btns"><button data-sty="${kind}:${it.id}" data-cost="${c}">Buy and use · ${fmt(c)} cr</button></div>`; }
    return `<div class="sdetail">${icon(kind, it)}<div><b>${!own && it.uq && !cx[it.uq] ? '???' : esc(it.n)}</b><p>${txt}</p>${btn}</div></div>`;
  };
  const name = (list, id) => (list.find(x => x.id === id) || list[0]).n;
  const { used } = E.decorSlots(S), have = list => list.filter(x => x.uq && E.styleOwned(S, Object.keys(E.STYLE_LIST).find(k => E.STYLE_LIST[k] === list), x.id)).length;
  const keeps = [D.paints, D.decor, D.dpaints, D.trails].reduce((t, l) => t + have(l), 0), keepAll = [D.paints, D.decor, D.dpaints, D.trails].reduce((t, l) => t + l.filter(x => x.uq).length, 0);
  const up = D.decor.filter(d => isOn('decor', d.id)).length;
  // the details open right under the row of the tapped tile, so its Buy button is where you are looking
  const group = (k, kind, title, list, extra = '') => { const i = list.findIndex(x => x.id === styleSel[kind]), after = i < 0 ? -1 : Math.min(list.length - 1, Math.floor(i / 4) * 4 + 3);
    return grp(k, title, extra + `<div class="tiles">${list.map((it, j) => tile(kind, it) + (j === after ? detail(kind, list) : '')).join('')}</div>`); };
  let h = `<p class="note">Make your station and drones yours: the picture shows them off. All of this is for looks only. What you buy works on every station (until you warp: then everything starts over), but each station has its own look: paint and decorate this one, and the others keep theirs. Tap a tile to use it, or to see it if you do not own it yet: its details open right under it, and tapping it again buys it. Bought items cost credits. <b>Keepsakes</b> cannot be bought: each unique wreck has one, and drops it about 1 time in ${Math.round(1 / E.D.uniqueLoot)} when you scrap it. Keepsakes found: <b>${keeps} / ${keepAll}</b>.</p>`;
  h += group('paint', 'paint', `Station paint · ${esc(name(D.paints, st.paint))}`, D.paints);
  h += group('decor', 'decor', `Decorations · ${up} up`, D.decor, `<p class="note">Room for ${D.topSlots} on top (${used.top} up), ${D.hangSlots} hanging below (${used.hang} up), one on the hub's cap and the string lights.</p>`);
  h += group('dpaint', 'dpaint', `Drone paint · ${esc(name(D.dpaints, st.drone))}`, D.dpaints);
  h += group('trail', 'trail', `Drone trails · ${esc(name(D.trails, st.trail))}`, D.trails);
  return h;
}
// the price grows with income, so it is worked out again each time (it was fixed when the menu was drawn and went stale)
function liveStyle() {
  document.querySelectorAll('#view [data-sty][data-cost]').forEach(b => {
    const [kind, id] = b.dataset.sty.split(':'), c = E.styleCost(S, kind, id);
    if (+b.dataset.cost !== c) { b.dataset.cost = c; b.textContent = `Buy and use · ${fmt(c)} cr`; }
    b.disabled = S.credits < c;
  });
}

function drawMods() {
  let shownLocked = false;
  const pl = E.D.planets[S.at];
  return `<h3>Station modules</h3><p class="note">The outside of the <b>${esc(pl.n)}</b> station. ${S.at ? esc(pl.bt) + '. ' : ''}${E.P(S, S.at).grant ? `Frontier grant: drones here cost ${fmt(1 / E.P(S, S.at).grant)}x less. ` : ''}Modules bolt onto fixed slots. Build them with this station's kept scrap: lower the sell slider on Home to keep more.</p>` + E.D.modules.map(m => {
    const l = E.lv(S, m.id);
    if (!E.moduleUnlocked(S, m.id)) {
      if (shownLocked) return ''; shownLocked = true;
      return card('spr:lock', 'Empty slot', `Salvage ${fmt(m.unlock * E.pRate(S.at))} scrap at this station to unlock (${fmt(E.P(S).scrapAll)} so far)`, '', '', 'myst');
    }
    const lv = `<span class="lvl">${Array.from({ length: m.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
    if (l >= m.max) return card('mod:' + m.id, m.n, esc(m.fx), 'MAX', lv, 'done');
    return rowHtml(`data-m="${m.id}"`, 'mod:' + m.id, m.n + (l ? '' : ' (new!)'), esc(l ? m.fx : m.d + ' ' + m.fx), '', lv + '<small class="cost mcost"></small>');
  }).join('') + drawGmods() + drawRift();
}
// the defense and colony parts: open once raids begin, paid in credits, built on each station
const GM_LEVELS = {
  hangar: l => { const f = E.D.defense.fighters.find(x => x.hl === l + 1); return `Next: bay ${l + 1}${f ? ', the ' + f.n : ''}, fighters up to level ${E.D.defense.hangar.cap[l]}.`; },
  turret: l => `Next: ${l + 1 === 2 ? 'a second turret, ' : l + 1 === 3 ? 'twin barrels, ' : ''}shoots ${((l + 1) * E.D.defense.turret.meteor).toFixed(1)} meteors a second in a shower, ${Math.round((l + 1) * E.D.defense.turret.autoChance * 100)}% of debris.`,
  shield: l => `Next: +${E.D.defense.shield.perLv} hits in a fight, stops ${Math.round((l + 1) * E.D.defense.shield.block * 100)}% of debris.`,
  shuttle: l => `Next: +${(l + 1) * E.D.defense.shuttle.homes} homes in every town, settlers ${Math.round((l + 1) * E.D.defense.shuttle.grow2 * 100)}% faster.`,
};
function drawGmods() {
  if (!E.gOpen(S)) return '';
  const K = E.D.defense;
  return `<h3>Defense and colony parts</h3><p class="note">Raiders are about. These parts are paid in credits and belong to this station only: each station builds its own. They are lost when you warp.${E.gLv(S, 'hangar') ? ' Manage your fighters on the Hangar tab.' : ''}</p>` + K.mods.map(g => {
    const l = E.gLv(S, g.id), max = K[g.id].max, lv = `<span class="lvl">${Array.from({ length: max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
    if (l >= max) return card('mod:' + g.id, g.n, esc(g.fx), 'MAX', lv, 'done');
    return rowHtml(`data-gm="${g.id}"`, 'mod:' + g.id, g.n + (l ? '' : ' (new!)'), esc((l ? '' : g.d + ' ') + g.fx + ' ' + GM_LEVELS[g.id](l)), '', lv + '<small class="cost mcost"></small>');
  }).join('');
}
// the Rift parts (end game): for the warp to a new galaxy
const RIFT_NEXT = {
  gate: l => `Stage ${l + 1} of 5.`,
  core: l => `Next: +${Math.round((l + 1) * E.D.rift.core.charts * 100)}% star charts when you warp.`,
  anchor: l => `Next: +${(l + 1) * E.D.rift.anchor.charts} star chart${l ? 's' : ''} when you warp.`,
  vault: l => `Next: +${Math.round((l + 1) * E.D.rift.vault.charts * 100)}% star charts when you warp.`,
};
function drawRift() {
  if (!E.riftOpen(S)) return S.reached > E.LAST ? `<h3>Rift parts · for the warp</h3><p class="note">The Rift Gate and the other Rift parts can only be built on the ${esc(planetName(E.LAST))} station, where the warp leaves from.</p>` : '';
  const K = E.D.rift;
  return `<h3>Rift parts · for the warp</h3><p class="note">The end of this galaxy is in sight. These parts are for the warp into the next universe: the <b>Rift Gate</b> must be finished before you can warp, and the others make the next galaxy start stronger. They are paid in credits and are used up by the warp, so you build them again each time.</p>` + K.mods.map(g => {
    const l = E.riftLv(S, g.id), max = K[g.id].max, lv = `<span class="lvl">${Array.from({ length: max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
    if (l >= max) return card('mod:' + g.id, g.n, esc(g.id === 'gate' ? 'Finished: the way is open. The next dimension awaits, traveler.' : g.fx), 'MAX', lv, 'done');
    return rowHtml(`data-rm="${g.id}"`, 'mod:' + g.id, g.n + (l ? '' : ' (new!)'), esc((l ? '' : g.d + ' ') + g.fx + ' ' + RIFT_NEXT[g.id](l)), '', lv + '<small class="cost mcost"></small>');
  }).join('');
}
function liveMods() {
  document.querySelectorAll('#view [data-rm]').forEach(el => { const c = E.riftCost(S, el.dataset.rm); el.querySelector('.cost').innerHTML = costHtml(c); ok(el, E.canPay(S, c)); });
  document.querySelectorAll('#view [data-m]').forEach(el => { const id = el.dataset.m, c = E.moduleCost(S, id, E.lv(S, id)); el.querySelector('.cost').innerHTML = costHtml(c); ok(el, E.canPay(S, c)); });
  document.querySelectorAll('#view [data-gm]').forEach(el => { const c = E.gCost(S, el.dataset.gm); el.querySelector('.cost').innerHTML = costHtml(c); ok(el, E.canPay(S, c)); });
}

function roomLevelDots(l) { return `<span class="lvl">${Array.from({ length: E.D.interior.roomMax }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`; }
// what each room does, as short bright tags (the grey line keeps the flavour). l = 0: per level, for the build list
const ROOM_TAGS = {
  bunk: l => [l ? `+${l} crew bed${l > 1 ? 's' : ''}` : '+1 crew bed / level'],
  reactor: l => [l ? `Drones here +${15 * l}%` : 'Drones here +15% / level', l ? `+${3 * l} power` : '+3 power / level'],
  refinery: l => [l ? `Alloy here +${30 * l}%` : 'Alloy here +30% / level'],
  storage: l => [l ? `Offline salvage +${l} h` : 'Offline salvage +1 hour / level'],
  mess: l => [l ? `Crew here level up +${25 * l}% faster` : 'Crew here level up +25% faster / level'],
  workbay: l => ['+1 workshop bench', l ? `Crafting +${10 * l}% faster` : 'Crafting +10% faster / level'],
  hangar: l => [E.berths(S) >= E.D.wright.maxBerths ? 'Shipyard berths maxed (6)' : '+1 Shipyard berth', l ? `Expedition loot +${10 * l}%` : 'Expedition loot +10% / level'],
  science: l => [l ? `Rare parts +${5 * l}%` : 'Rare parts +5% / level'],
  trade: l => ['+1 contract slot', l ? `Contract rewards +${15 * l}%` : 'Contract rewards +15% / level'],
  gallery: l => [l ? `Relic bonuses +${5 * l}%` : 'Relic bonuses +5% / level'],
};
const roomTags = (id, l, pw) => `<span class="tags">${(ROOM_TAGS[id] ? ROOM_TAGS[id](l) : []).map(x => `<i>${esc(x)}</i>`).join('')}${pw === 2 ? '<i class="pw">Boosted +50%</i>' : pw === 0 ? '<i class="nopw">No power: half strength</i>' : ''}</span>`;
// pw for room i: 0 no power / 1 powered / 2 boosted, or undefined for a Reactor (it makes power, it doesn't use it)
const roomPw = (pl, i) => pl.rooms[i] && pl.rooms[i].t !== 'reactor' ? E.powered(pl, i) : undefined;
function drawInside() {
  if (Scene.view() !== 'station') return `<button class="big" data-go-in="1">${iconImg('room:reactor')} Go inside the station</button>
    <p class="note">Tap the middle of your station in the scene, or this button, to go inside. Build rooms in any slot you like: you choose the layout.${roomCount()}</p>` + roomSummary();
  const pl = E.P(S), sel = Scene.selected();
  let html = '';
  if (sel === 'deck') {
    const c = E.deckCost(S);
    html += `<h3>Open deck ${pl.decks + 1}</h3><p class="note">Cut open the next sealed deck: 3 more room slots.</p>` + rowHtml('data-deck="1"', 'spr:crate', 'Open deck ' + (pl.decks + 1), 'Three more slots for rooms.', '', '<small class="cost mcost" data-cost="deck"></small>');
  } else if (typeof sel === 'number') {
    const r = pl.rooms[sel], where = `Deck ${E.deckOf(sel) + 1}, slot ${E.colOf(sel) + 1}`;
    if (!r) {
      html += `<h3>Build a room · ${where}</h3><p class="note">Every room needs 1 power from the station's pool to run at full strength (half without), and a 2nd power boosts it +50%. Reactor Rooms fill the pool: +3 power each level. Every room you add makes the next one cost more.</p>` +
        E.D.rooms.map(rm => E.roomOpen(S, rm.id)
          ? rowHtml(`data-room="${rm.id}"`, 'room:' + rm.id, rm.n, esc(rm.d), '', roomTags(rm.id, 0) + '<small class="cost mcost" data-cost="room"></small>')
          : card('spr:lock', rm.n, 'Opens with ' + esc(E.D.features[rm.need].n.toLowerCase()) + '.', '', '', 'myst')).join('');
    } else {
      const rm = E.RM[r.t], pw = roomPw(pl, sel);
      html += `<h3>${esc(rm.n)} · ${where}</h3>` + card('room:' + r.t, rm.n + ' · level ' + r.l, esc(rm.d), '', roomTags(r.t, r.l, pw) + roomLevelDots(r.l)) +
        (r.l < E.D.interior.roomMax ? rowHtml('data-rup="1"', 'spr:wrench', 'Upgrade to level ' + (r.l + 1), 'Then:', '', roomTags(r.t, r.l + 1) + '<small class="cost mcost" data-cost="rup"></small>') : '<p class="note">This room is at its highest level.</p>') +
        `<div class="btns"><button data-rclr="1" class="warn">Clear this room</button></div>`;
    }
  } else html += `<p class="note">Tap an empty slot (the blinking +) to build a room, a room to upgrade it, or <b>Open deck</b> for more space.${roomCount()}</p>` + roomSummary();
  return html;
}
// how many rooms and decks, for the Info note
const roomCount = () => { const pl = E.P(S); return ` Rooms at <b>${esc(planetName())}</b>: ${pl.rooms.filter(Boolean).length} built, ${pl.decks} of ${E.D.interior.decks} decks open.`; };
function roomSummary() {
  const pl = E.P(S), per = E.D.interior.perDeck, D = E.D.interior.decks;
  const pw = E.power(pl), dark = Math.max(0, pw.need - pw.have), plain = pw.need - dark - (pw.used - Math.min(pw.need, pw.have));
  let h = `<h3>Power · ${pw.used} of ${pw.have} used</h3><p class="note">Each room needs 1 power to run at full strength, and 2 to be boosted +50%. ${!pw.need ? '' : dark ? `<b class="warn">${dark} room${dark > 1 ? 's have' : ' has'} no power</b> and work${dark > 1 ? '' : 's'} at half strength (dark in the picture, with a bolt). Build or upgrade a Reactor Room for more.` : plain ? `Every room runs. ${plain} more power would boost ${plain < pw.need ? (plain > 1 ? 'the rest' : 'the last one') : 'them all'} +50%: a second Reactor Room does it.` : 'Every room is boosted +50%.'}</p>`;
  for (let d = 0; d < pl.decks; d++) {
    const slots = Array.from({ length: per }, (_, c) => d * per + c), built = slots.filter(i => pl.rooms[i]);
    h += `<h3>Deck ${d + 1} of ${D} · ${built.length} of ${per} built</h3>` + built.map(i => { const r = pl.rooms[i]; return card('room:' + r.t, E.RM[r.t].n + ' · level ' + r.l, esc(E.RM[r.t].d), '', roomTags(r.t, r.l, roomPw(pl, i)), 'slim'); }).join('');
  }
  return h;
}
function liveInside() {
  const pl = E.P(S), sel = Scene.selected();
  document.querySelectorAll('#view [data-cost]').forEach(el => {
    const k = el.dataset.cost, btn = el.closest('button');
    const c = k === 'deck' ? E.deckCost(S) : k === 'room' ? E.roomCost(S, btn.dataset.room, 0) : E.roomCost(S, pl.rooms[sel].t, pl.rooms[sel].l);
    el.innerHTML = costHtml(c); ok(btn, E.canPay(S, c));
  });
}

// Station, Crew: the crew and the pet together (the pet is part of the crew too)
// the pet sits on top (small), the crew list below it
function drawCrew() { return (S.feat.mascot ? `<h3>${E.pet(S) ? 'Pet · ' + esc(E.pet(S).n) : 'Pet'}</h3>` + drawPet() : '') + (S.feat.crew ? drawCrewList() : ''); }
// what one crew member gives right now, as short bright tags
function crewTags(c) {
  const v = Math.round(E.crewBonus(c) * E.crewMult(S) * 1000) / 10;
  const t = { cutter: [`Taps +${v}%`], engineer: [`Drones +${v}%`], pilot: [`Expedition loot +${v}%`, `${Math.round(c.lvl * 5) / 10}% faster`],
    trader: [`Credits +${v}%`], scientist: [`Rare parts +${v}%`], scav: [`Relic finds +${v}%`] }[c.role] || [];
  return c.trait ? t.concat(`Title x${E.D.storyCfg.traitMult}`) : t;
}
const titleOpen = new Set(); // crew whose title explanation is dropped down
function drawCrewList() {
  const beds = E.beds(S), cost = E.hireCost(S);
  const here = E.crewHere(S);
  const row = c => `<div class="row crew mini${c.trait ? ' titled' : ''}" ${c.trait ? `data-ctitle="${c.id}"` : ''}>${iconImg(faceKey(c))}<span><span class="cl"><b>${esc(c.n)}</b> <small class="lv">lv ${c.lvl}${c.lvl >= E.crewMax(S) ? ' max' : ''}</small>${c.trait ? ` <i class="trait">${esc(E.traitName(c))} ${titleOpen.has(c.id) ? '▴' : '▾'}</i>` : ''}<span class="tags">${crewTags(c).map(x => `<i>${esc(x)}</i>`).join('')}</span></span>
      ${c.trait && titleOpen.has(c.id) ? `<small class="tdesc"><b>${esc(E.traitName(c))}</b>: ${esc(E.TR[c.trait].d || '')} A title from a crew story: their ${E.ROLE[c.role].n} bonus is x${E.D.storyCfg.traitMult}.</small>` : ''}
      <small>${bar(c.lvl >= E.crewMax(S) ? 1 : c.xp / E.xpNeed(c.lvl), 'xp')} <span data-xp="${c.id}"></span></small></span><span class="r"><button class="x" data-dismiss="${c.id}" title="Let go">✕</button></span></div>`;
  const groups = E.D.roles.map(r => [r, here.filter(c => c.role === r.id)]).filter(([, l]) => l.length);
  return `<p class="note">Every station has its own crew. They live and work at <b>${esc(planetName())}</b>, level up over time, and help while you are here. ${E.D.roles.map(r => `<b>${r.n}</b>: ${esc(r.d)}`).join(' ')} Build Crew Bunks inside, or level the Hab Ring, for more beds here.</p>` +
    storyCard() + `<h3>Crew · ${here.length} of ${beds} beds</h3>` +
    (here.length ? groups.map(([r, l]) => `<p class="rolehd">${r.n}${l.length > 1 ? 's' : ''} · ${l.length}</p>` + l.map(row).join('')).join('') : '<p class="note">No crew at this station yet. Hire someone below.</p>') +
    shuttleHtml(cost);
}
// the recruit shuttle: out on a trip, or docked with whoever it brought, plus where it can go next
function shuttleHtml(cost) {
  const sh = S.shuttle, where = p => (p == null ? 'the Transit Hub' : E.town(p).town);
  let h = `<h3>Recruit shuttle</h3>`;
  if (sh) return h + card('spr:person', `Out to ${where(sh.p)}`, `Picking up recruits. <span data-shut-back></span>`, '', bar(0, 'gold').replace('<span class="bar', '<span data-shut-bar class="bar'));
  h += S.recruits.length ? `<p class="rolehd">On board · bring them aboard to hire</p>` + S.recruits.map(r => rowHtml(`data-hire="${r.id}"`, faceKey(r), r.n, `${E.ROLE[r.role].n} · level ${r.lvl} · ${esc(E.ROLE[r.role].d)}`, `<span class="cost">${fmt(cost)} cr</span>`)).join('')
    : '<p class="note">The shuttle is docked and empty. Send it to pick up recruits.</p>';
  const dests = [null, ...(E.colonyList ? E.colonyList(S) : [])];
  h += `<p class="rolehd">Send the shuttle <small data-shut-ready></small></p>` + dests.map(p => { const o = E.shuttleOffer(S, p);
    return rowHtml(`data-shut="${p == null ? 'hub' : p}"`, p == null ? 'spr:person' : 'col:dome', 'To ' + where(p), `Back in ${dur(o.time)} with <b>${o.n}</b> recruits${o.lvl ? `, <b>+${o.lvl}</b> level${o.lvl > 1 ? 's' : ''}` : ''}.${S.recruits.length ? ' Anyone not hired leaves with it.' : ''}`, '<span class="cost">Free</span>'); }).join('') +
    (dests.length < 2 ? '<p class="note">Found a colony and the shuttle can pick up recruits there too: more of them, with more experience.</p>' : '');
  return h;
}
// ================= PET =================
const FIND_N = { credits: 'credits', alloy: 'alloy', parts: 'rare parts', relic: 'relics' };
function drawPet() {
  const p = E.pet(S), C = E.D.petCfg;
  if (!p) return `<p class="note">A little critter has been sneaking around this station. Give it a home! It wanders the rooms and finds things for you, even while you are away. Each station has its own pet: one adopted here stays here.</p>` +
    E.D.pets.map(k => rowHtml(`data-adopt="${k.id}"`, 'pet:' + k.id, k.n, `${esc(k.d)} Best at finding <b>${FIND_N[k.find]}</b>.`, '<span class="cost">Adopt</span>')).join('');
  const k = E.PT[p.sp], need = E.petLvlNeed(p), prev = C.lvlFinds * (p.lvl - 1) * p.lvl / 2;
  return `<div class="row petrow">${iconImg('pet:' + p.sp)}<span><b>${esc(p.n)}</b> <small>${esc(k.n)} · friendship <b>${p.lvl}</b>${p.lvl >= C.maxLvl ? ' (max)' : ''} · finds x${E.petMult(p).toFixed(2)}</small>
      <small>${bar(p.lvl >= C.maxLvl ? 1 : (p.finds - prev) / (need - prev), 'xp')} <span data-pfind></span></small></span></div>
    <p class="note">${esc(p.n)} wanders the station and finds things (best at <b>${FIND_N[k.find]}</b>). Finds wait in the toy box (up to ${C.box}). Tap ${esc(p.n)} inside the station, or here, to collect them. A pat makes it happy for ${C.happyMin} minutes: happy pets find things ${C.happyFast}x as fast.</p>
    <p class="toybox"><b>Toy box:</b> ${p.box.length ? p.box.map(f => `<span>${iconImg({ credits: 'spr:credits', alloy: 'spr:alloy', parts: 'spr:parts', relic: 'spr:star' }[f])} ${f === 'relic' ? 'a relic' : FIND_N[f]}</span>`).join('') : '<i>Empty.</i>'}</p>
    <div class="btns"><button data-pcollect="1" ${p.box.length ? '' : 'disabled'}>Collect</button><button data-ppat="1">Pat ${esc(p.n)}</button>${!['station', 'rec'].includes(Scene.view()) ? '<button data-go-in="1">Go inside</button>' : ''}</div>
    ` + grp('petlook', 'Name and look', `<div class="btns"><button data-pname="1">Rename (${esc(p.n)})</button></div>` +
    E.D.pets.map(o => o.id === p.sp ? '' : rowHtml(`data-pswap="${o.id}"`, 'pet:' + o.id, 'Swap to a ' + o.n, `${esc(o.d)} Best at <b>${FIND_N[o.find]}</b>. Keeps the name and friendship.`, '<span class="cost">Free</span>')).join(''));
}
function livePet() {
  const p = E.pet(S), el = document.querySelector('#view [data-pfind]'); if (!p || !el) return;
  const full = p.box.length >= E.D.petCfg.box;
  el.textContent = (E.happy(S) ? 'happy · ' : '') + (full ? 'toy box full!' : `next find in ${dur(E.nextFind(S))}`);
}
// a crew member with something to tell you: their face, the story, two choices
let storyDone = null; // the outcome of the story you just answered, shown until closed
function storyCard() {
  if (storyDone) { const o = storyDone, c = o.crew;
    return `<div class="story done">${iconImg(faceKey(c))}<div><b>${esc(c.n)}</b> <small>${E.ROLE[c.role].n}${o.chance ? (o.hit ? ' · <i class="good">it worked</i>' : ' · <i class="bad">it went wrong</i>') : ''}</small>
    ${o.said ? `<p class="said">You said “${esc(o.said)}”.</p>` : ''}${o.lines.map(x => `<p>${x}</p>`).join('')}
    <div class="btns"><button data-story-ok="1">OK</button></div></div></div>`; }
  const st = E.storyOf(S), c = E.storyCrew(S); if (!st || !c) return '';
  return `<div class="story">${iconImg(faceKey(c))}<div><b>${esc(c.n)}</b> <small>${E.ROLE[c.role].n}</small><p>${esc(E.storyText(st.t, c))}</p>
    <div class="btns">${st.opts.map((o, k) => `<button data-story="${k}">${esc(o.n)}${E.optOdds(o) ? `<small>${E.optOdds(o)}</small>` : ''}</button>`).join('')}</div></div></div>`;
}
function storyLog() {
  const L = S.storyLog || []; if (!L.length) return '';
  return `<h3>Crew stories</h3>` + L.map(x => `<p class="note tale"><b>${esc(x.n)}</b>: ${esc(x.q)} <i>You said “${esc(x.a)}”.</i> ${esc(x.r)}</p>`).join('');
}
function liveCrew() {
  livePet();
  const full = E.crewHere(S).length >= E.beds(S), cost = E.hireCost(S);
  document.querySelectorAll('#view [data-hire]').forEach(el => { ok(el, !full && S.credits >= cost); el.querySelector('.cost').textContent = full ? 'no bed' : fmt(cost) + ' cr'; });
  document.querySelectorAll('#view [data-xp]').forEach(el => { const c = S.crew.find(x => x.id === +el.dataset.xp); if (!c) return; const b = el.parentNode.querySelector('.bar i'); if (b) b.style.width = Math.round((c.lvl >= E.crewMax(S) ? 1 : c.xp / E.xpNeed(c.lvl)) * 100) + '%'; el.textContent = c.lvl >= E.crewMax(S) ? '' : `next level in ${dur((E.xpNeed(c.lvl) - c.xp) / E.xpRate(S, c))}`; });
  const now = Date.now(), sh = S.shuttle, wait = now < S.recruitAt;
  const sr = document.querySelector('#view [data-shut-ready]'); if (sr) sr.textContent = wait ? `· ready in ${dur((S.recruitAt - now) / 1000)}` : '';
  document.querySelectorAll('#view [data-shut]').forEach(b => { b.disabled = wait; });
  if (sh) { const sb = document.querySelector('#view [data-shut-back]'); if (sb) sb.textContent = `Back in ${dur(Math.max(0, sh.back - now) / 1000)}.`;
    const bi = document.querySelector('#view [data-shut-bar] i'); if (bi) bi.style.width = Math.round(Math.min(1, (now - sh.sent) / (sh.back - sh.sent)) * 100) + '%'; }
}

// ================= LAB =================
function drawLab() {
  const intro = `<p class="note">Research uses ${iconImg('spr:parts')} rare parts: cut reactors and bridges off big ships to find them. Drag the tree in the picture to look around, and tap a project to see it here. A project opens once every project with a line into it has at least one level. Most can be researched several times, each level costing more. Research 24 levels in all to open ${E.D.deep.n}, which never runs out.</p>`;
  const top = `<p>${iconImg('spr:parts')} <b data-parts>${fmt(S.parts)}</b> rare parts · ${E.researchLevels(S)} levels researched</p>`;
  if (labSel === 'deep') return top + labBack() + labDeep();
  const r = labSel && E.R[labSel];
  if (!r) {
    const ready = E.D.research.filter(x => E.researchOpen(S, x));
    return intro + top + `<h3>Ready to research · ${ready.length}</h3>` + (ready.length ? ready.map(x => rowHtml(`data-lsel="${x.id}"`, 'spr:' + x.pic, x.n + (E.rl(S, x.id) ? ` (level ${E.rl(S, x.id) + 1})` : ''), esc(x.br) + ' · ' + esc(x.d), `<span class="cost">${fmt(E.researchCost(S, x))} parts</span>`)).join('')
      : '<p class="note">Nothing is open right now. Everything you can reach is fully researched.</p>') +
      (E.deepOpen(S) ? rowHtml('data-lsel="deep"', 'spr:chart', `${E.D.deep.n} (level ${S.deep + 1})`, 'Endless · ' + esc(E.D.deep.d), `<span class="cost">${fmt(E.deepCost(S))} parts</span>`) : '');
  }
  const l = E.rl(S, r.id), mx = E.rMax(S, r), dots = mx > 10 ? '' : `<span class="lvl">${Array.from({ length: mx }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
  let h = top + labBack() + `<h3>${esc(r.n)} <small>${esc(r.br)}</small></h3>` + card('spr:' + r.pic, r.n, `Level ${l} of ${mx}. ${esc(r.d)}${r.gx ? ' Goes one level deeper in every new galaxy (up to +' + E.D.researchDeep.most + ').' : ''}`, '', dots);
  const nx = LabTree.nextOf(S, r.id);
  if (!E.galOk(S, r)) h += `<p class="note">${iconImg('spr:lock')} Opens in galaxy ${r.gal + 1}: warp ${r.gal - (S.galaxy || 0)} more time${r.gal - (S.galaxy || 0) > 1 ? 's' : ''}.</p>`;
  else if (l >= mx) h += `<p class="note">Fully researched.${nx ? ' Its part: <b>' + esc(nx.now) + '</b>.' : ''}</p>`;
  else if (!E.researchReady(S, r)) h += `<p class="note">${iconImg('spr:lock')} Needs a level of <b>${r.req.filter(id => E.rl(S, id) < 1).map(id => esc(E.R[id].n)).join('</b> and <b>')}</b> first.</p>`;
  else h += rowHtml(`data-r="${r.id}"`, 'spr:flask', `Research level ${l + 1}`, nx ? `Its part: ${esc(nx.now)} now, ${esc(nx.next)} after this level.` : esc(r.d), `<span class="cost">${fmt(E.researchCost(S, r))} parts</span>`);
  h += labAdds(r.id);
  const kids = E.D.research.filter(x => (x.req || []).includes(r.id));
  if (kids.length) h += `<h3>Opens the way to</h3>` + kids.map(x => rowHtml(`data-lsel="${x.id}"`, 'spr:' + x.pic, x.n, esc(x.d), E.researchReady(S, x) ? '<small>open</small>' : `<small>needs ${x.req.filter(id => E.rl(S, id) < 1).length}</small>`)).join('');
  return h;
}
const labBack = () => `<div class="btns"><button data-lsel="none">◀ All research</button></div>`;
// how a project adds up with the others that change the same thing: the total now and every project's part in it
function labAdds(id) {
  const gs = LabTree.groupsOf(S, id); if (!gs.length) return '';
  return `<h3>How it adds up</h3>` + gs.map(g => `<p class="note keep"><b>${esc(g.n)}: ${esc(g.total)}</b><br>` + g.parts.map(p => `${p.id === id ? '<b>' : ''}${esc(p.n)}${p.id === 'deep' ? '' : ` (level ${p.lv})`}: ${esc(p.v)}${p.id === id ? '</b>' : ''}`).join(g.parts.every(p => p.num !== null) ? ' × ' : ' + ') + '</p>').join('') +
    (gs.some(g => g.parts.length > 1 && g.parts.every(p => p.num !== null)) ? '<p class="note keep">Parts shown as x multiply together, so a project counts for more once the others in its group have levels.</p>' : '');
}
function labDeep() {
  const nx = LabTree.nextOf(S, 'deep');
  let h = `<h3>${esc(E.D.deep.n)} <small>Endless</small></h3>` + card('spr:chart', E.D.deep.n, `Level ${S.deep}. ${esc(E.D.deep.d)}`);
  h += E.deepOpen(S) ? rowHtml('data-deep="1"', 'spr:flask', `Research level ${S.deep + 1}`, `Its part: ${esc(nx.now)} now, ${esc(nx.next)} after this level.`, `<span class="cost">${fmt(E.deepCost(S))} parts</span>`)
    : `<p class="note">${iconImg('spr:lock')} Opens after 24 levels of research in all. You have ${E.researchLevels(S)}.</p>`;
  return h + labAdds('deep');
}
function liveLab() {
  const p = document.querySelector('#view [data-parts]'); if (p) p.textContent = fmt(S.parts);
  document.querySelectorAll('#view [data-r]').forEach(el => { const y = S.parts >= E.researchCost(S, E.R[el.dataset.r]); ok(el, y); el.querySelector('.cost').classList.toggle('no', !y); });
  const d = document.querySelector('#view [data-deep]'); if (d) { const y = S.parts >= E.deepCost(S); ok(d, y); d.querySelector('.cost').classList.toggle('no', !y); }
}

function drawWorkshop() {
  const c = E.craftCost(S), n = E.benches(S), at = E.benchMap(S), slots = E.D.gearSlots, now = Date.now();
  const on = slot => S.gear.filter(g => g.eq && E.RC[g.r].slot === slot).length;
  const gearOnly = {}; S.gear.forEach(g => { if (g.eq) gearOnly[E.RC[g.r].key] = (gearOnly[E.RC[g.r].key] || 0) + g.v; });
  let h = `<p class="note">Craft gear from alloy and rare parts on the benches in the picture: tap a bench to pick it, then pick what it makes (or just tap Craft and it goes on the next free bench). Each piece comes out Common, Rare, Epic or Legendary. Equip the best ones: ${Object.entries(slots).map(([k, v]) => `${v.n} <b>${on(k)}/${v.count}</b>`).join(', ')}. Every Work Bay room adds a bench, up to ${E.BENCH_MAX}.</p>` +
    `<p>${fmt(c.alloy)} alloy + ${c.parts} parts · ${dur(E.craftTime(S))} each · <b>${S.crafting.length}/${n}</b> benches busy</p>`;
  const back = `<div class="btns"><button data-ssel="none">◀ All benches</button></div>`;
  if (shopSel === 'more') h += back + `<h3>More benches</h3><p class="note">You have ${n} bench${n > 1 ? 'es' : ''}. Every Work Bay room, on any of your stations, adds one (up to ${E.BENCH_MAX}) and makes crafting 10% faster per level. Build Work Bays inside your stations.</p>` +
    (S.feat.interior ? `<button class="big" data-go-in="1">${iconImg('room:workbay')} Go inside the station</button>` : '');
  else if (typeof shopSel === 'number' && shopSel < n) {
    const i = at[shopSel], k = i >= 0 ? S.crafting[i] : null;
    h += back + `<h3>Bench ${shopSel + 1}</h3>` + (k ? card('gear:' + k.r, E.RC[k.r].n, 'Crafting… It comes out Common, Rare, Epic or Legendary.', '', `<small>${bar((now - k.start) / (k.end - k.start))} <span data-craft-t="${i}"></span></small>`)
      : '<p class="note">This bench is free. Pick what it makes below.</p>');
  }
  h += `<h3>What you can craft</h3>` +
    E.D.recipes.map(r => E.recipeOpen(S, r) ? rowHtml(`data-craft="${r.id}"`, 'gear:' + r.id, r.n, `${E.D.gearSlots[r.slot].n} · ${esc(r.d)} +${pct(r.base * (1 + E.D.craft.tierBonus * E.craftTier(S)))} (common) to +${pct(r.base * (1 + E.D.craft.tierBonus * E.craftTier(S)) * 4)} (legendary)`, `<span class="cost">Craft</span>`)
      : '').join('') + (() => { const shut = E.D.recipes.filter(r => !E.recipeOpen(S, r)); return shut.length ? `<p class="note">${iconImg('spr:lock')} ${shut.length} more recipe${shut.length > 1 ? 's' : ''} open on later planets (next at ${esc(planetName(Math.min(...shut.map(r => r.at))))}).</p>` : ''; })();
  const eq = S.gear.filter(g => g.eq), spare = S.gear.filter(g => !g.eq);
  h += `<h3>Storeroom ${S.gear.length} / ${E.GEAR_MAX} <small>${eq.length} equipped · ${spare.length} spare</small></h3>` + (S.gear.length ? gearRows(eq) + (spare.length ? grp('spare', `Spare pieces <small>${spare.length}</small>`, gearRows(spare)) : '') : '<p class="note">Nothing crafted yet.</p>') +
    (Object.keys(gearOnly).length ? `<p class="note">Equipped gear: ${Object.entries(gearOnly).map(([k, v]) => `${k} +${pct(v)}`).join(', ')}.</p>` : '');
  return h;
}
function gearRows(list) {
  return list.slice().sort((a, b) => (b.eq - a.eq) || b.v - a.v).map(g => {
      const r = E.RC[g.r], q = E.D.quality[g.q];
      return `<div class="row gear ${g.eq ? 'eq' : ''}" style="--q:${q.c}">${iconImg('gear:' + g.r)}<span><b style="color:${q.c}">${esc(q.n)} ${esc(r.n)}</b><small>${E.D.gearSlots[r.slot].n} · ${esc(r.d)} +${pct(g.v)}</small></span>
        <span class="r"><button data-eq="${g.id}">${g.eq ? 'Take off' : 'Equip'}</button><button class="x" data-gscrap="${g.id}" title="Scrap for alloy">✕</button></span></div>`;
    }).join('');
}
function liveWorkshop() {
  const c = E.craftCost(S), y = S.alloy >= c.alloy && S.parts >= c.parts && S.crafting.length < E.benches(S) && S.gear.length + S.crafting.length < E.GEAR_MAX;
  document.querySelectorAll('#view [data-craft]').forEach(el => ok(el, y));
  const now = Date.now();
  document.querySelectorAll('#view [data-craft-t]').forEach(el => { const k = S.crafting[+el.dataset.craftT]; if (!k) return; el.textContent = dur((k.end - now) / 1000) + ' left'; const b = el.parentNode.querySelector('.bar i'); if (b) b.style.width = Math.round(Math.min(1, (now - k.start) / (k.end - k.start)) * 100) + '%'; });
}

// ================= FLEET =================
// ---- the galaxy map: every planet in this galaxy, the jump lanes between them and your trade routes ----
// ---- the galaxy (Galaxy tab; the picture is drawn by galaxy.js) ----
let galSel = null, routePick = null; // the planet looked at; a trade route being set up: { p: from town, g: good }
const goodIcon = g => 'good:' + g;
const goodName = g => esc(E.G[g].n);
function planetCard(i, fit) {
  const pl = E.D.planets[i], T = E.town(i), col = E.colony(S, i), seen = i < S.reached, here = i === S.at, F = !!S.feat.freight, now = Date.now(), TR = E.D.trade;
  const status = here ? 'you are here' : seen ? 'reached' : col ? 'your town' : 'not reached yet';
  let h = `<div class="pcard${fit ? ' fit' : ''}"><div class="pchead">${iconImg('planet:' + i)}<span><b>${esc(pl.n)}</b><small>${status}${pl.bt ? ' · ' + esc(pl.bt) : ''}</small></span></div><p>${esc(pl.d)}</p><dl>`;
  h += `<dt>Harvest</dt><dd>${goodName(E.ownGood(i))}, dug up by Extractors in ${esc(T.town)}${col ? `<span class="xtra"> (${fmt(E.minePerHour(col))} an hour now)</span>` : ''}.<span class="xtra"> Each Extractor level there also gives ${BONUS_N[T.key]} +${pct(T.per)} everywhere.</span></dd>`;
  h += `<dt>Pays well for</dt><dd>${E.wantsAt(i).map(goodName).join(', ')}<span class="xtra"> (about x${TR.want})</span>.</dd>`;
  h += `<dt>Cheap here</dt><dd>${goodName(E.ownGood(i))}<span class="xtra">: they dig it up themselves (x${TR.own})</span>.</dd>`;
  if (F) {
    const top = E.D.goods.map(g => ({ g: g.id, idx: E.goodIdx(S, i, g.id, now) })).sort((a, b) => b.idx - a.idx).slice(0, 3);
    h += `<dt>Best now</dt><dd>${top.map(x => `${goodName(x.g)} <b class="${x.idx >= 1 ? 'up' : 'down'}">${pct(x.idx)}</b>`).join(', ')}</dd>`;
    const r = E.rushAt(S, now); if (r.q === i) h += `<dt class="warn">Rush!</dt><dd>${goodName(r.g)} sells for x${TR.rush} more here for ${dur((r.end - now) / 1000)}.</dd>`;
  }
  if (T.storm && i >= E.D.hazard.from) h += `<dt class="warn">Weather</dt><dd>${esc(T.storm)} sometimes knocks a town building out until you tap it.</dd>`;
  h += `<dt>Town</dt><dd>${col ? `${esc(T.town)}: ${col.pop} colonists${F ? `, warehouse ${E.stock(col)}/${E.storeCap(col)}` : ''}.` : seen ? 'No town yet. Found one in Planets, Town.' : 'None.'}</dd>`;
  h += fit && seen ? '</dl>' : `<dt>Station</dt><dd>${seen ? `${fmt(E.scrapPerSec(S, i))} scrap/s.` : 'Build the Jump Drive at the planet before this one to fly here.'}</dd></dl>`; // on the Galaxy screen the line above the menu shows what it makes
  const zoomed = Galaxy.focused() !== null; // looking at the planet up close: just Fly here
  const btns = !zoomed ? `<button class="pview" data-globe="${i}">${iconImg('planet:' + i)}<span>View planet${E.canFound(S, i) && !col ? ' · colonize' : ''}</span></button>` : ''; // galaxy map: just View planet; up close: no buttons (fly from Travel)
  return h + (btns ? `<div class="btns">${btns}</div>` : '') + '</div>';
}
function drawMap() {
  const rows = E.D.planets.map((pl, i) => {
    const txt = esc(pl.d) + (i ? ' ' + esc(pl.bt) + '.' : '');
    if (i === S.at) return card('planet:' + i, pl.n + ' · you are here', txt, 'HERE', `<small class="pr" data-pr="${i}"></small>`, 'here');
    if (i < S.reached) return rowHtml(`data-go="${i}"`, 'planet:' + i, pl.n, txt, '<span class="cost">Fly</span>', `<small class="pr" data-pr="${i}"></small>`);
    if (i === S.reached && E.canTravel(S)) return rowHtml('data-travel="1"', 'planet:' + i, pl.n + ' (new!)', txt, '<span class="cost">Fly</span>');
    if (i === S.reached) return card('spr:lock', pl.n, `Build the Jump Drive at ${esc(E.D.planets[i - 1].n)} to fly here.`, '', '', 'myst');
    return '';
  }).join('');
  const g = E.chartsPotential(S), can = E.canWarp(S);
  const warpTxt = can ? (g >= 1 ? `Warp for ${g} chart${g > 1 ? 's' : ''}` : `Need ${fmt(10 ** E.D.jump.chartFrom * E.galCost(S))} scrap this galaxy`) : E.canWarpBase(S) ? `Finish the Rift Gate at ${esc(planetName(E.LAST))} (Station, Outside): ${E.riftLv(S, 'gate')} of 5` : `Build the Jump Drive at ${esc(E.D.planets[E.LAST].n)}`;
  return `<h3>${esc(E.galaxyName(S.galaxy))} · ${S.reached} of ${E.D.planets.length} planets</h3>${rows}
    <h3>Warp</h3>
    <p class="note">From ${esc(E.D.planets[E.LAST].n)}'s Jump Drive you can warp to a new galaxy. It is a complete restart: everything starts over except your star charts, perks, achievements, relics and Codex. You earn star charts from the scrap salvaged this galaxy. Every chart ever earned multiplies all drones by x${1 + E.chartBonus(S)}, and they stack: right now your drones run x${fmt(E.chartMult(S))} from charts. Spending charts on perks keeps that bonus.</p>
    <p>${iconImg('spr:chart')} You have <b>${S.charts}</b> chart${S.charts === 1 ? '' : 's'}.${S.galaxyScrap && can ? ` Warping now would give <b>${g}</b>.` : ''}</p>
    <button class="big" id="warpBtn" ${can && g >= 1 ? '' : 'disabled'}>${warpTxt}</button>
    ${S.chartsEver || can ? '<h3>Perks (spend charts)</h3>' + E.D.perks.map(p => S.perks[p.id] ? card('spr:star', p.n, esc(p.d), 'OWNED', '', 'done')
    : rowHtml(`data-p="${p.id}"`, 'spr:star', p.n, esc(p.d), `<span class="cost">${p.cost} charts</span>`)).join('') : ''}`;
}
function liveMap() {
  document.querySelectorAll('#view [data-p]').forEach(el => ok(el, S.charts >= E.D.perks.find(p => p.id === el.dataset.p).cost));
  document.querySelectorAll('#view [data-pr]').forEach(el => { const p = +el.dataset.pr; el.textContent = `${fmt(E.scrapPerSec(S, p))} scrap/s · ${fmt(S.planets[p].scrap)} kept`; });
}

// expeditions: pick a site (a known place or a signal), then the fleet that flies there
let expPick = null, expFleet = [], expSug = true; // expSug: the ship list puts the best ships for the place first
const siteIco = d => 'site:' + (d.k || (E.D.dests.find(x => x.id === (d.start ? d.d : d.id)) || {}).id || 'wreck'); // a known place by id, a signal by kind; d may be a trip (it has start)
const ROLE_ICO = { hauler: 'spr:credits', science: 'spr:flask', gunship: 'ftr:dart', scout: 'spr:rocket' };
const needText = (need, P) => Object.entries(need || {}).map(([a, v]) => { const have = P ? (a === 'guns' ? P.guns : P.sci) : null; return `${a === 'guns' ? 'guns' : 'science'} ${have !== null ? `<b class="${have >= v ? 'up' : 'down'}">${+have.toFixed(1)}</b> / ` : ''}${v}`; }).join(' · ');
const shipLine = x => { const st = x.st, b = [`guns ${+x.guns.toFixed(1)}`, `science ${+x.sci.toFixed(1)}`]; if (st.speed) b.push(`speed +${pct(st.speed)}`); if (st.all) b.push(`loot +${pct(st.all)}`); ['credits', 'alloy', 'parts'].forEach(k => { if (st[k]) b.push(`${k === 'parts' ? 'rare parts' : k} +${pct(st[k])}`); }); if (st.relic) b.push(`relics +${pct(st.relic)}`); if (st.recruit) b.push(`recruits +${pct(st.recruit)}`); return b.join(' · '); };
function drawExps() {
  const site = expPick && E.site(S, expPick);
  if (site && E.siteOpen(S, site)) return drawFleetPlan(site);
  expPick = null;
  const all = E.fleetShips(S), free = all.filter(x => !x.busy).length, now = Date.now();
  if (!all.length) return `<h3>Your ships · none yet</h3><p>${iconImg('site:yard')} You have no expedition ships yet. Go and visit Rusk at the <b>Breaker's Yard</b>, a shipbreaking yard nearby.</p><button class="big" data-gstation="1">${iconImg('site:yard')} Visit the Breaker's Yard</button>`;
  // your ships first: a compact grid, home or out with a timer. Each ship's role was set when it was bought or built.
  let h = `<h3>Your ships · ${free} of ${all.length} home</h3><div class="fships">` + all.map(x => {
    const R = E.D.shipRoles[x.role];
    const st = x.busy ? `<small data-fst="${x.key}"></small>` : '<small class="home">home</small>';
    return `<div class="fship ${x.role}${x.busy ? ' busy' : ''}">${x.sh ? yardImg(x.sh, 2) : iconImg(ROLE_ICO[x.role])}<b>${esc(x.n)}</b><small>${R.n}</small>${st}</div>`;
  }).join('') + '</div>';
  if (S.exps.length) h += `<h3>Out there</h3>` + S.exps.map((e, i) => { const names = (e.ships || []).map(k => (E.shipOf(S, k) || { n: '?' }).n); const ys = e.ship && E.yardShip(S, e.ship); if (ys) names.push(ys.n);
    return `<div class="row">${iconImg(siteIco(e))}<span><b>${esc(E.expName(S, e))}</b><small>${names.length ? esc(names.join(', ')) + ' · ' : ''}${lootText(e.loot)}</small><small>${bar(0)} <span data-exp-t="${i}"></span></small></span><span class="r"><button data-collect="${i}">Collect</button></span></div>`; }).join('');
  const row = (d, extra) => rowHtml(`data-epick="${d.id}"`, siteIco(d), d.n, `${esc(d.d)} ${dur(E.expTime(S, d))} trip${d.need ? ' · needs ' + needText(d.need) : ''}${extra || ''}`, '<span class="cost">Plan</span>');
  const sg = E.sigs(S).filter(x => E.siteOpen(S, x, now));
  h += `<h3>Signals · ${sg.length}</h3>` + (sg.length ? sg.map(x => row(x, ` · fades in <span data-sig-t="${x.id}"></span>`)).join('') : '<p class="note">No signals right now. New ones come in every so often.</p>');
  h += `<h3>Known places</h3>` + E.D.dests.map(d => E.destOpen(S, d)
    ? (S.exps.some(e => e.d === d.id) ? card(siteIco(d), d.n, esc(d.d) + ' A fleet is out there now.', '', '', 'slim') : row(d))
    : card('spr:lock', d.n, `Reach ${esc(planetName(Math.min(E.LAST, d.tier)))} to find the way.`, '', '', 'myst')).join('');
  return h;
}
// the ships at home in the order the plan lists them: with Suggested on, the best for this place first; off, smallest first
function expOrder(d) {
  const size = x => (x.sh ? x.sh.secs.length * 10 + x.sh.cls : 0);
  return E.freeShips(S).sort(expSug ? (p, q) => E.fitScore(d, q) - E.fitScore(d, p) : (p, q) => size(p) - size(q));
}
function drawFleetPlan(d) {
  // the place (tap it again on the map to let it go), what it needs, what the picked fleet brings; the map's strip launches it
  const P = E.plan(S, d, expFleet);
  let h = card(siteIco(d), d.n, esc(d.d) + (d.sig ? ` Fades in <span data-sig-t="${d.id}"></span>.` : ''), '', '', 'slim');
  // what the place needs, as bars that fill with the picked fleet's guns and science
  if (d.need) h += '<div class="needs">' + Object.entries(d.need).map(([a, v]) => {
    const have = P ? (a === 'guns' ? P.guns : P.sci) : 0, met = have >= v;
    return `<div class="need">${iconImg(a === 'guns' ? 'gun:x' : ROLE_ICO.science)}<span>${a === 'guns' ? 'Guns' : 'Science'}</span>${bar(have / v, met ? 'green' : 'red')}<b class="${met ? 'up' : 'down'}">${+have.toFixed(1)} / ${v}</b></div>`;
  }).join('') + '</div>';
  if (P) {
    h += `<p class="ftrip"><b>${P.list.length} ship${P.list.length > 1 ? 's' : ''}</b> · ${dur(P.time)} there and back</p><div class="loot">${lootChips(P.loot)}</div>`;
    if (P.short.length) h += `<p class="note"><b class="down">Only ${Math.round(P.f * 100)}% of the loot makes it home.</b> Add ${P.short.map(a => a === 'guns' ? 'Gunships' : 'Science ships').join(' or ')}.</p>`;
  }
  // the ships at home, in the Suggested order (expOrder). Tap one to put it in the fleet.
  const list = expOrder(d);
  h += `<div class="fhead"><h3>Ships at home · ${expFleet.length} picked</h3><button class="small ${expSug ? 'on' : ''}" data-fsug="1">Suggested: ${expSug ? 'on' : 'off'}</button></div>`;
  h += list.length ? list.map(x => E.tooFar(x, d) ? card(ROLE_ICO[x.role], `${x.n} · ${E.D.shipRoles[x.role].n}`, 'Too far for it: it only reaches nearby places.', '', '', 'slim myst')
    : `<button class="row ${expFleet.includes(x.key) ? 'ok' : ''}" data-fsel="${x.key}">${(x.sh ? yardImg(x.sh, 1) : iconImg(ROLE_ICO[x.role]))}<span><b>${esc(x.n)} · ${E.D.shipRoles[x.role].n}</b><small>${shipLine(x)}${x.range !== undefined ? ' · nearby places only' : ''}</small></span><span class="r">${expFleet.includes(x.key) ? '✓' : ''}</span></button>`).join('')
    : '<p class="note">Every ship is out. Wait for one to come home.</p>';
  return h;
}
// what a trip brings home, as little icon chips
function lootChips(L) {
  const c = (ico, v) => `<span>${iconImg(ico)}${v}</span>`, b = [];
  if (L.credits) b.push(c('spr:credits', fmt(L.credits))); if (L.alloy) b.push(c('spr:alloy', fmt(L.alloy))); if (L.parts) b.push(c('spr:parts', fmt(L.parts)));
  if (L.relic) b.push(c('spr:star', Math.round(L.relic * 100) + '% relic')); if (L.recruit) b.push(c('spr:person', Math.round(L.recruit * 100) + '% recruit'));
  return b.join('');
}
function lootText(L) {
  const b = [];
  if (L.credits) b.push(fmt(L.credits) + ' cr'); if (L.alloy) b.push(fmt(L.alloy) + ' alloy'); if (L.parts) b.push(fmt(L.parts) + ' parts');
  if (L.relic) b.push(Math.round(L.relic * 100) + '% relic'); if (L.recruit) b.push(Math.round(L.recruit * 100) + '% recruit');
  return b.join(' · ');
}
function liveExps() {
  const now = Date.now(), full = !E.canLaunch(S);
  document.querySelectorAll('#view [data-epick]:not([data-epick=""])').forEach(el => { ok(el, !full); el.querySelector('.cost').textContent = full ? 'No ship' : 'Plan'; });
  document.querySelectorAll('#view [data-sig-t]').forEach(el => { const g = E.site(S, el.dataset.sigT); el.textContent = g ? dur(Math.max(0, (g.until - now) / 1000)) : 'gone'; });
  document.querySelectorAll('#view [data-exp-t]').forEach(el => { const e = S.exps[+el.dataset.expT]; if (!e) return; const f = (now - e.start) / (e.end - e.start); el.textContent = now >= e.end ? 'Home!' : dur((e.end - now) / 1000) + ' left'; const b = el.parentNode.querySelector('.bar i'); if (b) b.style.width = Math.round(Math.min(1, f) * 100) + '%'; });
  document.querySelectorAll('#view [data-collect]').forEach(el => { const e = S.exps[+el.dataset.collect]; ok(el, e && now >= e.end); });
  document.querySelectorAll('#view [data-fst]').forEach(el => { const k = el.dataset.fst, e = S.exps.find(x => (x.ships || []).includes(k) || (x.ship && 'y' + x.ship === k)); el.textContent = !e ? 'out' : now >= e.end ? 'back!' : dur((e.end - now) / 1000); el.classList.toggle('home', !!e && now >= e.end); });
}
// ================= TRADE =================
let conSel = null; // the contract picked on the board (the panel shows it in full), or null for the overview
const conIcon = c => c.k === 'alloy' ? 'spr:alloy' : c.k === 'scrap' ? 'spr:scrap' : c.k === 'pods' ? 'spr:pod' : c.k === 'taps' ? 'spr:glove' : c.k === 'sec' ? 'spr:torch' : c.k === 'big' ? 'spr:skull' : 'spr:paper';
const conDeliver = c => c.k === 'alloy' || c.k === 'scrap';
const conPay = c => [fmt(c.credits) + ' credits', c.parts ? c.parts + ' rare parts' : '', c.relic ? 'a relic' : ''].filter(Boolean).join(' + ');
// a faction's standing: rank, bar to the next rank
function facLine(f, add = 0) {
  const F = E.D.facCfg, r = E.repOf(S, f.id), k = E.rankOf(S, f.id), nx = E.nextRank(S, f.id), lo = F.ranks[k];
  const after = Math.max(0, r + add); let k2 = 0; F.ranks.forEach((v, i) => { if (after >= v) k2 = i; });
  return { r, k, nx, lo, after, k2, bar: bar(nx === null ? 1 : (r - lo) / (nx - lo)) };
}
function drawContracts() {
  if (conSel !== null && !S.contracts.some(c => c.id === conSel)) conSel = null;
  const F = E.D.facCfg, slots = E.contractSlots(S);
  if (conSel !== null) { // one contract, in full
    const c = S.contracts.find(x => x.id === conSel), f = E.FAC[c.f], rv = f && f.rival ? E.FAC[f.rival] : null, deliver = conDeliver(c);
    let h = `<div class="btns"><button data-consel="">◀ All contracts</button><button data-claim="${c.id}">${deliver ? 'Deliver' : 'Claim'}</button></div>
      <h3>${esc(E.contractText(c))}</h3>`;
    h += `<div class="row">${iconImg(conIcon(c))}<span><b>The job</b><small>${deliver ? `Have ${fmt(c.a)} ${c.k === 'alloy' ? 'alloy' : 'kept scrap at ' + esc(planetName(c.p))} when you press Deliver. It is taken from your stock then, so time it.` : 'Counts everything you do from when it was posted. Once it is done it waits for you, even after the timer runs out.'}</small><small>${bar(0)} <span data-con="${c.id}"></span></small></span></div>`;
    h += `<div class="row">${iconImg('spr:credits')}<span><b>Pays</b><small><b>${conPay(c)}</b>${c.relic ? ' (the relic is rolled when you claim)' : ''}.${f ? ` Plus <b>+${F.gain}</b> standing with the ${esc(f.n)}.` : ''}</small></span></div>`;
    if (f) {
      const L = facLine(f, F.gain);
      h += `<h3>Who it helps</h3><div class="row fac" style="border-left:6px solid ${f.col}">${iconImg('spr:paper')}<span><b>${esc(f.n)} · ${F.names[L.k]}</b><small>They posted it. ${esc(f.d)}</small>
        <small>${L.bar} ${L.r} standing → <b>${L.after}</b> after this job${L.k2 > L.k ? `: up to <b>${F.names[L.k2]}</b>!` : L.nx !== null ? ` (${F.names[L.k + 1]} at ${L.nx})` : ''}</small>
        <small>Each rank with them gives ${BONUS_N[f.key] || f.key} <b>+${pct(f.per)}</b> everywhere, for good.</small></span></div>`;
      h += '<h3>Who won\'t like it</h3>';
      if (rv) { const R = facLine(rv, -F.rivalLoss);
        h += `<div class="row fac" style="border-left:6px solid ${rv.col}">${iconImg('spr:skull')}<span><b>${esc(rv.n)} · ${F.names[R.k]}</b><small>The ${esc(f.n)}' rivals. Doing this job costs you <b>-${F.rivalLoss}</b> standing with them.</small>
          <small>${R.bar} ${R.r} standing → <b>${R.after}</b>${R.k2 < R.k ? `: down to <b>${F.names[R.k2]}</b>, and you lose that rank's bonus.` : '. Your rank with them holds.'}</small></span></div>`; }
      else h += `<div class="row">${iconImg('spr:star')}<span><b>Nobody minds</b><small>The ${esc(f.n)} have no rival, so this job costs you nothing with anyone.</small></span></div>`;
    }
    return h;
  }
  // nothing picked: what is on the board, the slots, your standing, how it all works
  let h = `<p class="note">Tap a paper on the board to see it in full.</p>`;
  h += '<h3>Your standing</h3>' + E.D.factions.map(f => { const L = facLine(f);
    return `<div class="row fac" style="border-left:6px solid ${f.col}">${iconImg('spr:paper')}<span><b>${esc(f.n)} · ${F.names[L.k]}</b><small>${L.bar} ${L.r} standing${L.nx !== null ? ` · ${F.names[L.k + 1]} at ${L.nx}` : ''}</small><small>Now: ${L.k ? `${BONUS_N[f.key] || f.key} <b>+${pct(f.per * L.k)}</b>` : 'no bonus yet'}. ${f.rival ? `Rival: ${facTag(f.rival)}.` : 'No rival.'}</small></span></div>`; }).join('');
  h += `<h3>How contracts work</h3>
    <div class="row">${iconImg('spr:paper')}<span><b>Jobs get posted</b><small>A new one every ${Math.round(E.D.contractCfg.every / 60)} minutes while a slot is open. Each stays up for ${Math.round(E.D.contractCfg.life[0] / 60)} to ${Math.round(E.D.contractCfg.life[1] / 60)} minutes. More slots: a Trade Office room inside (up to 3), and one for each faction you make a Legend.</small></span></div>
    <div class="row">${iconImg('spr:glove')}<span><b>Two kinds</b><small>Counting jobs (cut, scrap, catch) count what you do after they're posted, and wait for you once done. Deliveries (alloy, kept scrap) need the goods in stock before time runs out.</small></span></div>
    <div class="row">${iconImg('spr:medal')}<span><b>Factions</b><small>Every job helps whoever posted it (+${F.gain}) and annoys their rival (-${F.rivalLoss}). Ranks give gifts and a bonus for good: see Factions.</small></span></div>`;
  return h;
}
function liveContracts() {
  const now = Date.now();
  document.querySelectorAll('#view [data-con]').forEach(el => {
    const c = S.contracts.find(x => x.id === +el.dataset.con); if (!c) return;
    const p = E.contractProgress(S, c), b = el.parentNode.querySelector('.bar i'); if (b) b.style.width = Math.round(p / c.a * 100) + '%';
    el.textContent = `${fmt(p)} / ${fmt(c.a)} · ${p >= c.a && !conDeliver(c) ? 'done, waiting for you' : now < c.end ? dur((c.end - now) / 1000) + ' left' : 'time up'}`;
  });
  document.querySelectorAll('#view [data-claim]').forEach(el => { const c = S.contracts.find(x => x.id === +el.dataset.claim); ok(el, c && E.contractReady(S, c)); });
  const nx = document.querySelector('#view [data-next-contract]'); if (nx) nx.textContent = S.contracts.length < E.contractSlots(S) ? `Next job in ${dur((S.contractAt - now) / 1000)}.` : '';
}
function drawDaily() { // kept short so it fits a phone without scrolling: the board up top shows the bounties themselves
  const dl = S.daily, pay = E.dailyPay(S), K = E.D.dailyCfg, st = dl.streak || 0, now = Math.min(K.streakMax, st) * K.streakBonus, done = dl.goals.filter(g => g.done).length;
  return `<h3>Today · ${done} of ${dl.goals.length} claimed · new in <span data-day-left></span></h3>
    ${dl.goals.map((g, i) => `<div class="row ${g.done ? 'done' : ''}">${iconImg('spr:' + ({ sec: 'torch', ships: 'paper', pods: 'pod', taps: 'glove', exps: 'rocket', crafts: 'wrench', contracts: 'paper', bosses: 'skull', trades: 'graph' }[g.k] || 'calendar'))}<span><b>${esc(E.dailyText(g))}</b><small>${bar(0)} <span data-dg="${i}"></span></small></span><span class="r">${g.done ? 'PAID' : `<button data-daily="${i}">Claim</button>`}</span></div>`).join('')}
    <div class="row">${iconImg('spr:crate')}<span><b>Each bounty: ${fmt(pay.credits)} credits + ${pay.parts} rare parts</b><small>Clear all three for a <b>relic crate</b> and a streak day. Tap a finished one on the board.</small></span></div>
    <h3>Streak · ${st} day${st === 1 ? '' : 's'} · all drones +${pct(now)}</h3>
    <div class="row">${iconImg('spr:star')}<span><small>${bar(Math.min(1, st / K.streakMax))} ${Math.min(st, K.streakMax)} / ${K.streakMax} days</small><small><b>+${pct(K.streakBonus)}</b> a day, up to +${pct(K.streakMax * K.streakBonus)}. Miss a day and it drops back to 0.</small></span></div>`;
}
function liveDaily() {
  document.querySelectorAll('#view [data-dg]').forEach(el => { const g = S.daily.goals[+el.dataset.dg]; const p = E.dailyProgress(S, g); el.textContent = `${fmt(p)} / ${g.a}`; const b = el.parentNode.querySelector('.bar i'); if (b) b.style.width = Math.round(p / g.a * 100) + '%'; });
  document.querySelectorAll('#view [data-daily]').forEach(el => { const g = S.daily.goals[+el.dataset.daily]; ok(el, E.dailyProgress(S, g) >= g.a); });
  const dl = document.querySelector('#view [data-day-left]'); if (dl) { const n = new Date(), mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); dl.textContent = dur((mid - n) / 1000); }
}
const MK = [['alloy', 'Alloy', 'spr:alloy'], ['parts', 'Rare parts', 'spr:parts'], ['scrap', 'Kept scrap', 'spr:scrap']];
let mkSel = 'alloy'; // what is picked on the exchange up top: alloy, parts, scrap or a trade good's id
const MKD = { alloy: 'Spent on upgrades. Sell what you can spare when the price is up, buy when it is down.', parts: 'Spent on research and rare upgrades. Hard to come by: sell only spares.', scrap: 'Scrap this station keeps instead of turning it straight into credits.' };
// Buy and Sell open a picker asking how much (see openPicker in main.js)
const pkBtns = k => `<div class="btns pkb"><button data-pk="${k}:buy">Buy</button><button data-pk="${k}:sell">Sell</button></div>`;
function drawMarket() {
  const now = Date.now(), r = E.rushAt(S, now), TR = E.D.trade, fee = Math.round(E.fee(S) * 100), main = MK.find(m => m[0] === mkSel);
  let h = '';
  if (main) {
    const [k, n, ic] = main;
    h += `<h3>${n} · tap a screen or a good up top</h3>` + pkBtns(k) + `
      <div class="row">${iconImg(ic)}<span><b data-mkh="${k}"></b><small data-mkr="${k}"></small><small>${MKD[k]}</small></span></div>`;
  } else {
    const g = E.G[mkSel], c = E.colony(S, S.at), inHold = (S.hold || {})[mkSel] || 0, inStore = c ? (c.goods || {})[mkSel] || 0 : 0;
    const best = E.bestAt(S, mkSel, now).slice(0, 3);
    h += `<h3>${goodName(mkSel)} · tap a screen or a good up top</h3>` + pkBtns(mkSel) + `
      <div class="row">${iconImg(goodIcon(mkSel))}<span><b>At ${esc(planetName())}</b><small>Sells for: <span data-gb="${mkSel}"></span></small><small>Buying costs <b data-gbuy="${mkSel}"></b> each.</small><small>${esc(g.d)} Normal price ${fmt(E.unitBase(S, mkSel))}.</small><small>You have <b>${inHold}</b> in the station hold${c ? ` and <b>${inStore}</b> in the ${esc(E.town(S.at).town)} warehouse` : ''}.</small></span></div>
      <div class="row">${iconImg('spr:graph')}<span><b>Best places to sell right now</b>${best.length ? best.map((x, i) => `<small>${i + 1}. ${esc(planetName(x.q))}${x.q === S.at ? ' (here)' : ''}: <b>${fmt(x.pr)}</b> (${pct(x.idx)})</small>`).join('') : '<small>Reach more planets to trade there.</small>'}</span></div>`;
  }
  h += S.feat.freight ? drawTrade(true) : `<div class="row">${iconImg('spr:lock')}<span><b>Trade goods are locked</b><small>Found your first town to open them: its mines dig up goods, and this is where you sell them.</small></span></div>`;
  const wants = E.D.wants[S.at % E.D.planets.length].map(x => goodName(x)).join(', ');
  h += `<h3>How the exchange works</h3>
    <div class="row">${iconImg('spr:graph')}<span><b>Prices drift</b><small>Up and down through the day. Every trade has a ${fee}% fee. Green is above the normal price, red below.</small></span></div>
    <div class="row">${iconImg('spr:bell')}<span><b>Rush: ${goodName(r.g)}</b><small>Sells for x${TR.rush} here for <b id="rushT"></b>. A new rush every ${TR.rushMin} minutes.</small></span></div>
    <div class="row">${iconImg('planet:' + S.at)}<span><b>${esc(planetName())} wants</b><small>${wants} (x${TR.want}). Its own good sells for half. Every planet is different.</small></span></div>
    <div class="row">${iconImg('spr:scrap')}<span><b>Selling a lot sags the price</b><small>Where you sell a good, its price drops, and climbs back by half every ${Math.round(TR.satHalf / 60)} minutes.</small></span></div>`;
  if (S.feat.freight) h += card('spr:crate', 'Prices on your goods', 'Each good you hold shows what it sells for here against its base price. Tap it up top to see its graph and the best places to sell it.');
  if (S.feat.freight && !E.colonyList(S).some(p => E.routeSlots(S, p))) h += card('spr:rocket', 'Routes', 'Build a Freight Port in a town to unlock Routes in the Trade menu: ships then carry goods to sell for you.');
  return h;
}
function liveMarket() {
  if (S.feat.freight) liveTrade(); // the prices on your goods
  const now = Date.now(), r = E.rushAt(S, now), rt = document.getElementById('rushT'); if (rt) rt.textContent = dur((r.end - now) / 1000);
  document.querySelectorAll('#view [data-gb]').forEach(el => { const g = el.dataset.gb, idx = E.goodIdx(S, S.at, g, now); el.innerHTML = `<b>${fmt(E.goodPrice(S, S.at, g, now))}</b> <span class="${idx >= 1 ? 'up' : 'down'}">${idx >= 1 ? '▲' : '▼'} ${pct(idx)}</span>`; });
  MK.forEach(([k]) => {
    const idx = E.priceIdx(k, now), h = document.querySelector(`#view [data-mkh="${k}"]`), have = k === 'scrap' ? E.P(S).scrap : S[k];
    if (h) h.innerHTML = `Sells for ${fmt(E.price(S, k, false, now))} each · <span class="${idx >= 1 ? 'up' : 'down'}">${idx >= 1 ? '▲' : '▼'} ${Math.round(idx * 100)}%</span>`;
    const rr = document.querySelector(`#view [data-mkr="${k}"]`); if (rr) { const hist = E.history(k, now, 45, 40), base = E.price(S, k, false, now) / idx; rr.innerHTML = `You have <b>${fmt(have)}</b>. Last half hour: low ${fmt(base * Math.min(...hist))}, high ${fmt(base * Math.max(...hist))}. Buying costs ${fmt(E.price(S, k, true, now))}.`; }
  });
  document.querySelectorAll('#view [data-gbuy]').forEach(el => { el.textContent = fmt(E.buyPrice(S, el.dataset.gbuy, now)); });
  document.querySelectorAll('#view [data-pk$=":sell"]').forEach(el => { el.disabled = pkHave(el.dataset.pk.split(':')[0]) <= 0; });
  if (typeof pkLive === 'function') pkLive();
}

// ================= LOG =================
function drawRelics() {
  const rb = E.relicBonus(S);
  return `<p class="note">Relics turn up when you cut ships (bigger ships, better odds), on expeditions, in boss wrecks, from contracts and from daily crates. Finding one again levels it up (up to ${E.D.relicCfg.maxLevel}). A full set of four gives +${Math.round(E.D.relicCfg.setBonus * 100)}%. A Relic Gallery inside boosts them all. Relics are kept when you warp.</p>` +
    E.D.relicSets.map(set => {
      const have = set.items.filter((_, i) => S.relics[set.id + i]).length;
      return `<h3>${esc(set.n)} <small>${have}/4 · ${set.key} +${pct(rb[set.key] || 0)} in all${have === 4 ? ' · set complete!' : ''}</small></h3><div class="relics">` +
        set.items.map((n, i) => { const id = set.id + i, l = S.relics[id] || 0, max = E.D.relicCfg.maxLevel;
          return `<button class="relic ${l ? '' : 'no'} ${relSel.id === id ? 'sel' : ''}" data-relic="${id}">${iconImg(l ? 'relic:' + id : 'spr:lock')}<small>${l ? esc(n) : '???'}</small>${l ? `<small class="rlv${l >= max ? ' max' : ''}">${l >= max ? 'Complete' : 'Level ' + l}</small>${l < max ? shardBoxes(id, l) : ''}` : ''}</button>`; }).join('') +
        (set.items.some((_, i) => relSel.id === set.id + i) ? relicDetail(set, +relSel.id.slice(set.id.length)) : '') + '</div>';
    }).join('');
}
// achievements: a drop-down in the Codex, closed until you open it
// tap a square to read it under its row; tap it again to put it away
const achSel = { id: null };
// relics: tap one to read about it under its set. The boxes are the shards the next level needs.
const relSel = { id: null };
const shardBoxes = (id, l) => { const have = (S.relicBits || {})[id] || 0; return `<span class="lvl">${Array.from({ length: l + 1 }, (_, k) => `<i class="${k < have ? 'on' : ''}"></i>`).join('')}</span>`; };
function relicDetail(set, i) {
  const id = set.id + i, n = set.items[i], l = S.relics[id] || 0, max = E.D.relicCfg.maxLevel, lore = E.D.relicLore[id] || ['', ''];
  if (!l) return `<div class="sdetail">${iconImg('spr:lock')}<div><b>???</b><p>Not found yet. Relics turn up in wrecks, on expeditions, in boss wrecks, from contracts and in daily crates.</p></div></div>`;
  const have = (S.relicBits || {})[id] || 0, bonus = `<span class="up">+${pct(set.per * l)} ${BONUS_N[set.key] || set.key}</span>`;
  if (l >= max) return `<div class="sdetail">${iconImg('relic:' + id)}<div><b>${esc(n)}</b> ${bonus}<p>${esc(lore[1])}</p></div></div>`;
  return `<div class="sdetail">${iconImg('relic:' + id)}<div><b>${esc(n)}</b> ${bonus} <small>· ${have}/${l + 1} shards</small><p><i>"${esc(lore[0])}"</i></p><p><small>Full story at level ${max}.</small></p></div></div>`;
}
function drawAch() {
  const n = Object.keys(S.ach).length, i = E.ACH.findIndex(a => a.id === achSel.id), after = i < 0 ? -1 : Math.min(E.ACH.length - 1, Math.floor(i / 5) * 5 + 4);
  const detail = a => `<div class="sdetail">${iconImg(a.icon || 'spr:medal')}<div><b>${esc(a.n)}</b><p>${esc(a.d)}</p><p>${S.ach[a.id] ? `<span class="up">Done: adds +1% to all drones</span>, 1 of the +${n}% your ${n} achievements give right now.` : `Not done yet: it would add +1% to all drones, on top of the +${n}% your ${n} achievements give right now.`}</p></div></div>`;
  return grp('ach', `Achievements ${n} / ${E.ACH.length}`, `<div class="ach">` +
    E.ACH.map((a, j) => `<button class="${S.ach[a.id] ? '' : 'no'} ${achSel.id === a.id ? 'sel' : ''}" data-achi="${a.id}" aria-label="${esc(a.n)}">${iconImg(a.icon || 'spr:medal')}</button>` + (j === after ? detail(E.ACH[i]) : '')).join('') + '</div><p class="note">Tap a square to read it; tap it again to put it away.</p>');
}
// the Codex: every ship type, unique wreck and boss; ones not found yet are dark shapes
function drawCodex() {
  const cx = S.codex || {}, sh = E.P(S).ship, cur = sh ? E.shipName(sh) : '';
  const card = (id, ico, name, sub, known) => `<div class="cx ${known ? '' : 'no'}">${iconImg(ico)}<div><b>${known ? esc(name) : '???'}</b><small>${known ? sub : 'not found yet'}</small></div></div>`;
  const times = id => `scrapped ${fmt(cx[id])} time${cx[id] > 1 ? 's' : ''}`;
  const reg = E.D.ships.flatMap(c => c.models), nReg = reg.filter(m => cx[m.id]).length, nUq = E.D.uniques.filter(u => cx[u.id]).length;
  let h = `<h3>Now scrapping</h3><p class="note">Every wreck is a ship type. Scrap one to log it here. Unique wrecks are rare, pay triple and have a story. Log every type in a group for a permanent bonus.</p><div class="cx now">${sh ? iconImg(sh.boss !== undefined ? 'spr:skull' : 'ship:' + (sh.model || E.D.ships[sh.cls].id)) : ''}<div><b>${esc(cur || 'Nothing yet')}</b><small>${sh ? (sh.boss !== undefined ? 'Boss wreck' : E.D.ships[sh.cls].n + (E.MODEL[sh.model] && E.MODEL[sh.model].d ? ' · unique' : '') + (sh.gold ? ' · golden' : '')) : ''}</small></div></div>`;
  const setHead = id => { const set = E.CODEX_SETS.find(c => c.id === id), have = E.setHave(S, set), done = have === set.ids.length; return `<p class="cxc ${done ? 'done' : ''}">${esc(set.n)} ${have}/${set.ids.length} <span>${done ? '✓ ' : 'Set bonus: '}${esc(set.d)}</span></p>`; };
  h += drawAch();
  h += `<h3>Ship types ${nReg} / ${reg.length}</h3>`;
  for (const c of E.D.ships) { const set = E.CODEX_SETS.find(x => x.id === c.id), have = E.setHave(S, set); h += `<details class="grp cxg" ${(grpOpen['cx' + c.id] ?? false) ? 'open' : ''} ontoggle="grpOpen['cx${c.id}']=this.open"><summary>${setHead(c.id)}</summary><div class="cxs">` + c.models.map(m => card(m.id, 'ship:' + m.id, m.n, times(m.id), cx[m.id])).join('') + '</div></details>'; }
  h += `<h3>Unique wrecks ${nUq} / ${E.D.uniques.length}</h3>` + setHead('uniques') + `<div class="cxs">` + E.D.uniques.map(u => { const lk = E.lootOf(u.id), got = lk && E.styleOwned(S, lk.kind, lk.id); return card(u.id, 'ship:' + u.id, u.n, `<i>${esc(u.d)}</i><br>${E.D.ships.find(c => c.id === u.cls).n} · ${times(u.id)}<br>Keepsake: ${got ? `<b>${esc(lk.n)}</b> ✓` : '???'}<br>Owner: ${facTag(E.OWNER[u.id])}`, cx[u.id]); }).join('') + '</div>';
  h += `<h3>Boss wrecks</h3>` + setHead('bosses') + `<div class="cxs">` + E.D.bosses.map(b => card('boss.' + b.id, 'spr:skull', b.n, times('boss.' + b.id), cx['boss.' + b.id])).join('') + '</div>';
  return h;
}
function drawStats() {
  const cls = E.D.ships.filter(c => S.classDone[c.id]).map(c => `${c.n} ${S.classDone[c.id]}`).join(' · '), cn = k => fmt(S.cnt[k] || 0);
  return `<h3>Stats</h3><p class="note">Scrap salvaged in all: ${fmt(S.scrapEver)}<br>This galaxy: ${fmt(S.galaxyScrap)}<br>Taps: ${fmt(S.tapsEver)} · Ships scrapped: ${fmt(S.shipsEver)} · Sections cut: ${fmt(S.sectionsEver)}<br>${cls ? 'By class: ' + cls + '<br>' : ''}Boss wrecks: ${cn('bosses')} · Pods: ${S.pods} · Expeditions: ${cn('exps')} · Contracts: ${cn('contracts')}<br>Gear crafted: ${cn('crafts')} · Market trades: ${cn('trades')} · Rare parts found: ${fmt(S.partsEver)} · Warps: ${S.warps}</p>
    <h3>Sound</h3>
    <div class="bulk"><button data-snd-on="1" class="${Sfx.on ? 'on' : ''}">${Sfx.on ? 'Sound on' : 'Sound off'}</button></div>
    <label class="snd">Effects <input type="range" min="0" max="100" value="${Math.round(Sfx.vol * 100)}" data-snd="vol"></label>
    <label class="snd">Ambience <input type="range" min="0" max="100" value="${Math.round(Sfx.amb * 100)}" data-snd="amb"></label>
    <label class="snd">Music <input type="range" min="0" max="100" value="${Math.round(Sfx.mus * 100)}" data-snd="mus"></label>
    <h3>Notifications</h3>${Notify.blocked ? '<p class="note"><b>Blocked in your phone settings.</b></p>' : ''}
    <div class="bulk"><button data-notify="1" class="${Notify.on ? 'on' : ''}">${Notify.on ? 'Notifications on' : 'Notifications off'}</button></div>
    ${Full.can ? `<h3>Full screen</h3>
    <div class="bulk"><button data-full="1" class="${Full.on ? 'on' : ''}">${Full.on ? 'Full screen on' : 'Full screen off'}</button></div>` : ''}
    <h3>Menu dots</h3>${Dots.off() ? `<p class="note"><b>Hidden until ${new Date(Dots.until()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.</b></p>` : ''}
    <div class="bulk">${[[15, '15 min'], [60, '1 hour'], [480, '8 hours']].map(([m, n]) => `<button data-dots="${m}">Hide ${n}</button>`).join('')}${Dots.off() ? '<button data-dots="0" class="on">Show now</button>' : ''}</div>
    <h3>Sizes</h3>
    ${[['ship', 'Ships'], ['station', 'Station'], ['pod', 'Pods'], ['drone', 'Drones']].map(([k, n]) => `<div class="sizeRow"><span>${n}</span><div class="bulk">${[1, 1.25, 1.5, 1.75].map(z => `<button data-size="${k}:${z}" class="${((S.sizes || {})[k] || 1) === z ? 'on' : ''}">${z * 100}%</button>`).join('')}</div></div>`).join('')}
    <h3>Developer</h3><p class="note">Version: build <b id="buildTxt">${BUILD.build || '?'}</b>${BUILD.date ? ` (${esc(BUILD.date)})` : ''}. The button saves your game, asks GitHub for the newest version, and reloads into it if there is one.</p>
    <div class="btns"><button id="bUpdate">Check for update</button></div>
    <h3>Save</h3>
    <div class="btns"><button id="bSave">Save now</button><button id="bExport">Copy save code</button><button id="bImport">Load save code</button><button id="bWipe" class="warn">Erase save</button></div>
    <textarea id="saveTxt" placeholder="Save code appears here, or paste one to load" hidden></textarea>`;
}

// ---- colonies: a town on each planet ----
const BONUS_N = { drones: 'drones', alloy: 'alloy', pods: 'pods come', section: 'ship sections pay', parts: 'rare parts', credits: 'credits', relic: 'relic finds', exp: 'expedition loot', tap: 'taps' };
const bonusTxt = b => Object.entries(b).filter(([, v]) => v > 0).map(([k, v]) => `${BONUS_N[k] || k} <b>+${pct(v)}</b>`).join(', ') || 'nothing yet';
// short, plain words for each building: what it does, and how that reaches the station
const colDoes = (id, p) => { const T = E.town(p), TR = E.D.trade; return ({
  pad: 'Shuttles land new colonists here. Homes for 2.',
  dome: `Homes for ${E.CB.dome.homes} colonists per level.`,
  farm: `New colonists arrive ${pct(E.CB.farm.grow)} faster per level.`,
  mine: `Digs up ${T.good.toLowerCase()}. Each level: ${BONUS_N[T.key]} +${pct(T.per)} at every station.`,
  post: `Credits +${pct(E.CB.post.per)} at every station, per level.`,
  cantina: `Every building in this town works ${pct(E.CB.cantina.boost)} better per level.`,
  sun: `Buildings right beside it work ${pct(E.D.colony.power - 1)} better.`,
  store: `Holds ${TR.store} goods per level, dug up or sent down from the station.`,
  hub: 'One trade route per level: ships goods to planets that pay more.',
})[id] || ''; };
const colHelps = { pad: 'Brings the colonists who staff everything.', dome: 'More colonists, so more buildings are staffed.', farm: 'Homes fill sooner, so buildings get staffed sooner.',
  mine: 'Its bonus counts at every station you own.', post: 'Its bonus counts at every station you own.', cantina: "Raises this town's Extractor and Trading Post bonus.",
  sun: "Raises its neighbours' output, bonus included.", store: 'Goods wait here to be sold for credits.', hub: 'Sells goods on other planets for credits.' };
const colNeeds = (id, l) => { const j = E.CB[id] && E.CB[id].jobs; return j ? `Needs ${j * l} colonist${j * l > 1 ? 's' : ''} to work.` : ''; };
// one built plot: its line in the list (status) and its drop-down (pluses, minuses, what it does for the station)
function colEntry(c, i, p) {
  const b = c.b[i], T = E.town(p), broke = c.dmg === i;
  if (b.t === 'pad') return { n: 'Landing Pad', lv: '', now: '2 homes', plus: ['Homes for 2 colonists.'], minus: [] };
  const cb = E.CB[b.t], o = E.colOutput(c, i), pw = E.colPowered(c, i), st = E.staffed(c), bo = E.colBoost(c), plus = [], minus = [];
  let now = '';
  if (b.t === 'dome') { now = `+${cb.homes * b.l} homes`; plus.push(`Homes for ${cb.homes * b.l} colonists.`); }
  else if (b.t === 'farm') { now = `colonists +${pct(cb.grow * o)} faster`; plus.push(`Colonists arrive ${pct(cb.grow * o)} faster.`); }
  else if (b.t === 'mine') { now = `${BONUS_N[T.key]} +${pct(T.per * o)}`; plus.push(`${BONUS_N[T.key][0].toUpperCase() + BONUS_N[T.key].slice(1)} +${pct(T.per * o)} at every station.`); if (E.D.trade && E.minePerHour) plus.push(`Digs about ${fmt(o * 3600 / E.D.trade.mineSec)} ${T.good.toLowerCase()} an hour.`); }
  else if (b.t === 'post') { now = `credits +${pct(cb.per * o)}`; plus.push(`Credits +${pct(cb.per * o)} at every station.`); }
  else if (b.t === 'cantina') { now = `town +${pct(broke ? 0 : cb.boost * b.l)}`; plus.push(`Every building here works ${pct(broke ? 0 : cb.boost * b.l)} better.`); }
  else if (b.t === 'sun') { const n = [i - 1, i + 1].filter(k => c.b[k] && c.b[k].t !== 'sun' && c.b[k].t !== 'pad').length; now = n ? `powers ${n}` : 'powers nothing'; if (n) plus.push(`Powers ${n} building${n > 1 ? 's' : ''} beside it (+${pct(E.D.colony.power - 1)}).`); else minus.push('Nothing beside it to power: build next to it.'); }
  else if (b.t === 'store') { now = `holds ${E.D.trade.store * b.l}`; plus.push(`Room for ${E.D.trade.store * b.l} goods.`); }
  else if (b.t === 'hub') { now = `${b.l} route${b.l > 1 ? 's' : ''}`; plus.push(`${b.l} trade route${b.l > 1 ? 's' : ''}.`); }
  if (cb.jobs && !broke && b.t !== 'sun') { if (pw) plus.push(`Powered by a Sun Field: +${pct(E.D.colony.power - 1)}.`); if (bo > 1 && b.t !== 'cantina') plus.push(`Cantina: +${pct(bo - 1)}.`); }
  if (broke) { plus.length = 0; now = 'knocked out'; minus.push('Knocked out by the storm: gives nothing until you tap it or Repair.'); }
  if (cb.jobs) { minus.push(colNeeds(b.t, b.l)); if (st < 1 && !broke) minus.push(`Short of colonists: working at ${pct(st)}.`); if (!pw && b.t !== 'sun' && !broke) minus.push('No Sun Field beside it.'); }
  return { n: cb.n, lv: b.l, now, plus, minus };
}
const tbOpen = new Set();
function drawColony() {
  const p = Colony.view(S), c = E.colony(S, p), T = E.town(p), here = Scene.view() === 'colony', sel = here ? Scene.selected() : null, C = E.D.colony;
  const sites = E.colonySites(S); // every planet gets a button; ones not reached yet show dark and do nothing
  let html = `<div class="bulk colp">${E.D.planets.map((_, q) => sites.includes(q) ? `<button data-colp="${q}" class="${q === p ? 'on' : ''} ${E.colony(S, q) ? 'has' : ''}" aria-label="${esc(planetName(q))}">${iconImg('planet:' + q)}</button>` : `<button class="lock" disabled aria-label="Not reached yet">${iconImg('planet:' + q)}</button>`).join('')}</div>`;
  html += here ? '' : `<button class="big" data-col-go="1">${iconImg('col:dome')} ${c ? 'Land at ' + esc(T.town) : 'Fly down to ' + esc(planetName(p))}</button>`;
  if (!c) {
    html += `<h3>${esc(planetName(p))} · no town yet</h3>`;
    html += E.canFound(S, p) ? rowHtml('data-found="1"', 'col:pad', 'Colonize', `Spin the planet and pick where ${esc(T.town)} goes (near ore deposits for a bonus). A landing pad and two colonists to start.`, '', '<small class="cost mcost" data-cost="found"></small>') : '';
    return html;
  }
  if (typeof sel === 'number') {
    const b = c.b[sel];
    if (!b) {
      html += `<h3>Build on plot ${sel + 1}</h3>` +
        E.D.colBuildings.filter(cb => !cb.need || S.feat[cb.need]).map(cb => rowHtml(`data-cb="${cb.id}"`, 'col:' + cb.id, cb.n, esc(colDoes(cb.id, p)) + (cb.jobs ? ` <span class="mute">Needs ${cb.jobs} colonist${cb.jobs > 1 ? 's' : ''} per level.</span>` : ''), '', '<small class="cost mcost" data-cost="cb"></small>')).join('');
    } else if (b.t === 'pad') {
      html += `<h3>Landing Pad</h3>` + card('col:pad', 'Landing Pad', 'Shuttles bring new colonists here. Homes for 2.');
    } else {
      const cb = E.CB[b.t], o = E.colOutput(c, sel), broke = c.dmg === sel;
      const state = broke ? '<b class="warn">Knocked out by the storm.</b> Tap it in the picture, or Repair.' : (cb.jobs || cb.id === 'sun' ? `Output <b>${pct(o / b.l)}</b>${E.colPowered(c, sel) ? ' (powered)' : ''}.` : '');
      html += `<h3>${esc(cb.n)} · plot ${sel + 1}</h3>` + card('col:' + b.t, cb.n + ' · level ' + b.l, esc(colDoes(b.t, p)) + ' ' + esc(colNeeds(b.t, b.l)) + ' ' + state, '', `<span class="lvl">${Array.from({ length: C.maxLevel }, (_, i) => `<i class="${i < b.l ? 'on' : ''}"></i>`).join('')}</span>`) +
        (broke ? `<div class="btns"><button data-cfix="1" class="ok">Repair</button></div>` : '') +
        (b.l < C.maxLevel ? rowHtml('data-cup="1"', 'spr:wrench', 'Upgrade to level ' + (b.l + 1), 'More of the same.', '', '<small class="cost mcost" data-cost="cup"></small>') : '<p class="note">This building is at its highest level.</p>') +
        `<div class="btns"><button data-cclr="1" class="warn">Knock it down</button></div>`;
    }
    return html;
  }
  const j = E.jobs(c), full = c.pop >= E.homes(c);
  html += `<h3>${esc(T.town)} · ${esc(planetName(p))}</h3>` +
    card('col:dome', `${c.pop} colonists · ${E.homes(c)} homes`, `${j} jobs · buildings working at <b>${pct(E.staffed(c))}</b>. <span id="colNext">${full ? 'Every home is taken: build domes for more.' : ''}</span>`) +
    card('col:mine', 'This town gives', bonusTxt(E.townBonus(p, c)) + '. It helps every station.') +
    (E.colonyList(S).length > 1 ? card('planet:' + p, 'All your towns give', bonusTxt(E.colonyBonus(S)) + '.') : '') +
    `<h3>Town buildings</h3>` + c.b.map((b, i) => {
      if (!b) return '';
      const e = colEntry(c, i, p), k = p + ':' + i;
      return `<details class="tb" data-tb="${k}"${tbOpen.has(k) ? ' open' : ''}><summary>${iconImg('col:' + b.t)}<span><b>${esc(e.n)}${e.lv ? ` <small>lv ${e.lv}</small>` : ''}</b><small class="${c.dmg === i ? 'warn' : ''}">${esc(e.now)}</small></span></summary>` +
        `<p>${esc(colDoes(b.t, p))}</p>${e.plus.map(x => `<p class="tp">+ ${esc(x)}</p>`).join('')}${e.minus.filter(Boolean).map(x => `<p class="tm">− ${esc(x)}</p>`).join('')}<p class="ts">Station: ${esc(colHelps[b.t] || '')}</p></details>`;
    }).join('') + (c.b.some((b, i) => !b) ? `<p class="note">${c.b.filter(b => !b).length} empty plot${c.b.filter(b => !b).length > 1 ? 's' : ''}: tap a blinking + in the picture to build.</p>` : '');
  return html;
}
function liveColony() {
  const p = Colony.view(S), c = E.colony(S, p), sel = Scene.selected();
  document.querySelectorAll('#view [data-cost]').forEach(el => {
    const k = el.dataset.cost, btn = el.closest('button');
    const cost = k === 'found' ? E.foundCost(S) : k === 'cb' ? E.buildCost(S, p, 0) : c && c.b[sel] ? E.buildCost(S, p, c.b[sel].l) : null;
    if (!cost) return; el.innerHTML = costHtml(cost); ok(btn, E.canPay(S, cost));
  });
  const n = document.getElementById('colNext');
  if (n && c && c.pop < E.homes(c)) n.textContent = `Next colonist in ${Math.max(1, Math.ceil((c.next - Date.now()) / 1000))}s.`;
}

// ---- the trade network (Planets, Goods): the hold, each town's warehouse, routes ----
function tradeKey() {
  // the counts are in it too, so what the hold and each warehouse holds stays up to date as mines dig and routes sell
  return JSON.stringify([S.hold || {}, E.colonyList(S).map(p => { const c = E.colony(S, p); return [c.goods || {}, E.routeSlots(S, p), E.storeCap(c)]; }), E.routes(S).map(r => r.id + E.routeState(S, r)), routePick, S.at]);
}
function goodLine(w, g, n, sell) {
  return card(goodIcon(g), `${n} ${E.G[g].n}`, `<span data-gp="${w}:${g}"></span>`, sell ? `<button data-pk="${g}:sell">Sell</button>` : '');
}
// setting up a trade route: first the good, then where to sell it (the list, or a tap on the galaxy map)
// a route being set up whose town is gone (after a warp, a wipe or a loaded save) is dropped
const routePickOk = () => { if (routePick && !E.colony(S, routePick.p)) routePick = null; return !!routePick; };
function routePicker() {
  const now = Date.now(), TR = E.D.trade;
  let h = '';
    const p = routePick.p, c = E.colony(S, p);
    if (!routePick.g) {
      const opts = [...new Set([E.ownGood(p), ...Object.keys(c.goods || {})])];
      h += `<h3>New route from ${esc(E.town(p).town)}: what to ship?</h3><p class="note">The route ships this good from the town's warehouse whenever there is some.</p>` +
        opts.map(g => { const b = E.bestAt(S, g, now)[0]; return rowHtml(`data-rg="${g}"`, goodIcon(g), E.G[g].n, `${(c.goods || {})[g] || 0} in the warehouse · best now at ${esc(planetName(b.q))} (${pct(b.idx)})`, '<span class="cost">Pick</span>'); }).join('');
    } else {
      const g = routePick.g;
      h += `<h3>Ship ${goodName(g)} to…</h3><p class="note">Prices right now, after the freight fee (${pct(TR.fee)} plus ${pct(TR.feePerJump)} per planet away). They move: check back now and then.${Scene.view() === 'galaxy' ? ' You can also tap a planet on the map.' : ''}</p>` +
        E.bestAt(S, g, now).map(b => rowHtml(`data-rq="${b.q}"`, 'planet:' + b.q, planetName(b.q) + (b.q === p ? ' (this planet)' : ''), `${pct(b.idx)} · about <b>${fmt(b.pr * (1 - E.tradeFee(p, b.q)))}</b> credits a crate`, '<span class="cost">Pick</span>')).join('');
    }
  return h + `<div class="btns"><button data-rcancel="1">Cancel</button></div>`;
}
function drawTrade(sell) {
  const now = Date.now(), TR = E.D.trade, r = E.rushAt(S, now), here = esc(planetName());
  let h = sell ? '' : `<div class="row">${iconImg('spr:graph')}<span><b>Sell goods at the Market</b><small>Your goods are kept here. Sell them on the exchange: Trade, Market.</small></span><span class="r"><button data-gomarket="1">Market</button></span></div>`;
  if (!sell && r.q === S.at) h += card('spr:graph', `Rush at ${here}`, `${goodName(r.g)} sells for x${TR.rush} more here for <b id="rushT">${dur((r.end - now) / 1000)}</b>.`);
  const hold = Object.entries(S.hold || {});
  h += `<h3>${here} station hold · ${E.holdN(S)}/${TR.hold}</h3>` + (hold.length ? hold.map(([g, n]) => goodLine('hold', g, n, sell)).join('')
    : '<p class="note">Empty. Lost cargo from wrecks waits here when there is no room below.</p>');
  const c = E.colony(S, S.at);
  if (c) h += `<h3>${esc(E.town(S.at).town)} warehouse · ${E.stock(c)}/${E.storeCap(c)}</h3>` + (E.stock(c) ? Object.entries(c.goods || {}).map(([g, n]) => goodLine(S.at, g, n, sell)).join('') : '<p class="note">Empty. Its Extractors fill it.</p>');
  const far = E.colonyList(S).filter(p => p !== S.at);
  if (far.length) h += '<h3>Your other towns</h3>' + far.map(p => { const g = E.ownGood(p), n = (E.colony(S, p).goods || {})[g] || 0;
    return card('planet:' + p, `${esc(planetName(p))} makes ${goodName(g)}`, `<span data-gp="far:${g}"></span> <span class="mute">${n} in its warehouse.</span>`); }).join('') +
    (sell || E.colonyList(S).some(p => E.routeSlots(S, p)) ? '' : '<p class="note">Build a Freight Port in a town to unlock Routes in the Trade menu.</p>');
  return h;
}
// what a good is worth at the planet you are at, next to its base price
function hereTxt(g, now) {
  const d = E.goodIdx(S, S.at, g, now) - 1, at = esc(planetName());
  return `Base price <b>${fmt(E.unitBase(S, g))}</b>. ${Math.abs(d) < 0.005 ? `Sells at base price at ${at}.` : `Sells for <span class="${d > 0 ? 'up' : 'down'}">${pct(Math.abs(d))} ${d > 0 ? 'more' : 'less'}</span> at ${at}.`}`;
}
function liveTrade() {
  const now = Date.now(), r = E.rushAt(S, now), TR = E.D.trade, rt = document.getElementById('rushT'); if (rt) rt.textContent = dur((r.end - now) / 1000);
  document.querySelectorAll('#view [data-gp]').forEach(el => { el.innerHTML = hereTxt(el.dataset.gp.split(':')[1], now); });
  document.querySelectorAll('#view [data-rt]').forEach(el => {
    const x = E.routes(S).find(y => y.id === +el.dataset.rt); if (!x) return;
    const st = E.routeState(S, x), each = E.goodPrice(S, x.q, x.g, now) * (1 - E.tradeFee(x.p, x.q));
    el.innerHTML = (st === 'ok' ? `selling at <b>${fmt(each)}</b> a crate (${pct(E.goodIdx(S, x.q, x.g, now))})` : st === 'empty' ? `<b class="warn">waiting</b>: no ${goodName(x.g)} in the warehouse` : st === 'noport' ? '<b class="warn">stopped</b>: no free Freight Port level' : '<b class="warn">stopped</b>: can’t reach that planet') +
      ` · sold ${fmt(x.sold)} for ${fmt(x.earned)}`;
  });
}

// a planet zoomed in on the globe: its ore deposits, and where your town is (or will go)
const finds = (p, site) => { const f = E.siteFinds(p, site), ks = Object.keys(f); return ks.length ? ks.map(k => { const D = E.D.deposits[k]; return `<b style="color:${D.c}">${esc(D.n)}</b>${f[k].rich ? ' (rich)' : ''}: ${BONUS_N[D.key]} <b>+${pct(f[k].v)}</b>`; }).join(', ') : ''; };
function globeCard(p) {
  const T = E.town(p), col = E.colony(S, p), pick = Galaxy.pick(), K = E.D.depCfg, deps = E.depositsOf(p);
  let h = `<div class="btns gbar"><button data-gback="1">${iconImg('planet:4')} Back to galaxy</button><button data-gscout="1" class="${Galaxy.scout() ? 'on' : ''}">${iconImg('spr:chart')} Scout${Galaxy.scout() ? ': on' : ''}</button></div>`;
  h += `<h3>Ore deposits</h3><div class="ores">` + (T.dep || []).map(k => {
    const D = E.D.deposits[k];
    return `<div><i style="background:${D.c}"></i><b>${esc(D.n)}</b> <span>${BONUS_N[D.key]} +${pct(K.normal)} (rich +${pct(K.rich)})</span></div>`;
  }).join('') + '</div>';
  const preview = site => { const f = finds(p, site); return f ? `Near: ${f}.` : 'No deposits inside the ring here. Try a spot among the markers.'; };
  if (col && col.site) h += `<p>${iconImg('col:dome')} <b>${esc(T.town)}</b> sits here. ${finds(p, col.site) ? `Near: ${finds(p, col.site)}.` : 'No deposits are close enough to give it a bonus.'}</p>`;
  else if (col) h += `<p class="note">Tap the planet to stake where ${esc(T.town)}'s mines dig (once).</p>` + (pick ? `<p>${preview(pick)}</p><button class="big found" data-gclaim="${p}">${iconImg('claim:town')}<span>Stake ${esc(T.town)}'s claim here</span></button>` : '');
  else if (E.canFound(S, p)) h += pick ? `<p>${preview(pick)}</p><button class="big found" data-gfound="${p}">${iconImg('claim:town')}<span>Found ${esc(T.town)} here<small>${fmt(E.foundCost(S).credits)} credits</small></span></button>`
    : `<p class="note">Tap a spot on the planet to choose where to found <b>${esc(T.town)}</b>.</p>`;
  else h += `<p class="note">${!S.feat.colony ? `Towns open once you reach your second planet and have scrapped ${E.D.unlocks.colony.ships} ships (or ${E.D.unlocks.colony.min} once the game is ${E.D.unlocks.colony.days} days old).` : p >= S.reached ? 'Reach this planet to found a town on it.' : ''}</p>`;
  return h;
}
// the Breaker's Yard, zoomed in from the galaxy map: Back, and Trade (which takes you inside to Rusk)
function stationCard() {
  const DL = E.D.dealer;
  return `<div class="btns gbar"><button data-gback="1">${iconImg('planet:4')} Back to galaxy</button><button data-gtrade="1" class="on">${iconImg('site:yard')} Trade</button></div>` +
    `<div class="pcard"><div class="pchead">${iconImg('site:yard')}<span><b>${esc(DL.station)}</b><small>shipbreaking station · run by ${esc(DL.owner)}</small></span></div><p>${esc(DL.d)}</p>` +
    ((S.cnt.exps || 0) ? '' : `<p class="note">${esc(DL.owner)} starts selling once you have been on your first expedition.</p>`) + `<h3>What ${esc(DL.owner)} sells</h3><dl class="sells">${(DL.sells || []).map(it => `<dt><b>${esc(it.n)}</b>${it.soon ? ' <small>(coming soon)</small>' : ''}</dt><dd>${esc(it.d)}<br><small>Pay with</small> ${it.pay.map(c => `${iconImg('spr:' + c)} ${CUR_NAME[c]}`).join(' and ')}</dd>`).join('')}</dl></div>`;
}
const CUR_NAME = { credits: 'credits', alloy: 'alloy', parts: 'rare parts' };
// inside, at Rusk's counter. The first visit he introduces himself and hands you the Rattler.
function dealerCard() {
  const DL = E.D.dealer, R = DL.ships.rattler;
  let h = `<div class="btns gbar"><button data-gback="1">◀ Leave the station</button></div>`;
  if (!S.dealer) {
    h += `<div class="say"><b>${esc(DL.owner)}:</b> Didn't hear you dock. Name's ${esc(DL.owner)}. I cut up old ships and sell whatever still flies. You look like you need a ride. Take the <b>${esc(R.n)}</b>, on the house. She only makes it to nearby places, but she'll get you started.</div>`;
    h += `<button class="big" data-dmeet="1">${iconImg(ROLE_ICO[R.role])} Take the ${esc(R.n)}</button>`;
    return h;
  }
  h += (S.cnt.exps || 0) ? `<div class="say"><b>${esc(DL.owner)}:</b> Back again? Still sorting through the new wrecks. Come by later and I'll have better ships and parts for you.</div>`
    : `<div class="say"><b>${esc(DL.owner)}:</b> Take the ${esc(R.n)} out on an expedition first (Fleet, Expeditions). Bring her back in one piece and I'll start selling to you.</div>`;
  return h;
}
// the Galaxy tab's menu: the planet you tapped
function drawGalaxy() {
  let h = Scene.view() !== 'galaxy' ? `<button class="big" data-galaxy="1">${iconImg('planet:4')} Show the galaxy</button>` : '';
  if (routePickOk()) return h + routePicker();
  if (Scene.view() === 'galaxy' && Galaxy.station()) return h + (Galaxy.station() === 'inside' ? dealerCard() : stationCard());
  if (Scene.view() === 'galaxy' && Galaxy.focused() !== null) return h + globeCard(Galaxy.focused()) + planetCard(Galaxy.focused());
  h += planetCard(galSel === null ? S.at : galSel, true);
  return h;
}
// Trade, Routes: the 3D map up top shows every lane. Nothing picked: your routes, the planets they touch, how routes work.
// A planet picked (on the map or here): what it ships out, what comes in, and who wants its good.
let routeSel = null;
function routeCard(x) { return card('col:hub', `${E.G[x.g].n}: ${E.town(x.p).town} to ${planetName(x.q)}`, `<span data-rt="${x.id}"></span>`, `<button data-rstop="${x.id}" class="warn">Stop</button>`); }
function drawRoutes() {
  if (routePickOk()) return routePicker();
  const N = E.D.planets.length, TR = E.D.trade, rs = E.routes(S), seen = q => q < S.reached || !!E.colony(S, q);
  const free = E.colonyList(S).filter(p => rs.filter(r => r.p === p).length < E.routeSlots(S, p));
  const newBtn = p => `<button class="big" data-rnew="${p}">+ New route from ${esc(E.town(p).town)}</button>`;
  const pRow = (q, sub) => rowHtml(`data-routesel="${q}"`, 'planet:' + q, planetName(q), sub, 'Look');
  if (routeSel !== null && (routeSel < 0 || routeSel >= N)) routeSel = null;
  if (routeSel !== null) { // one planet: everything connected to it
    const p = routeSel, nm = esc(planetName(p)), out = rs.filter(r => r.p === p), inn = rs.filter(r => r.q === p);
    let h = `<h3>${nm}${E.colony(S, p) ? ' · ' + esc(E.town(p).town) : ''}</h3><div class="btns"><button data-routesel="">All planets</button></div>`;
    if (!seen(p)) return h + card('planet:' + p, 'Not reached yet', 'Fly further out to find this planet and what it trades.');
    const g = E.ownGood(p), want = Array.from({ length: N }, (_, q) => q).filter(q => q !== p && seen(q) && E.wantsAt(q).includes(g));
    const sells = Array.from({ length: N }, (_, q) => q).filter(q => q !== p && seen(q) && E.wantsAt(p).includes(E.ownGood(q)));
    h += `<h3>Your routes from here · ${out.length}</h3>` + (out.length ? out.map(routeCard).join('') : card('col:hub', 'None', E.colony(S, p) ? (E.routeSlots(S, p) ? 'This town has a free Freight Port level: start one below.' : 'Build a Freight Port in this town to ship its goods out.') : 'Only your own towns ship goods out.'));
    if (free.includes(p)) h += newBtn(p);
    h += `<h3>Your routes coming in · ${inn.length}</h3>` + (inn.length ? inn.map(routeCard).join('') : card('col:hub', 'None', `None of your towns sell here yet.`));
    h += `<h3>Want its ${goodName(g)} · ${want.length}</h3>` + (want.length ? want.map(q => pRow(q, `pays about x${TR.want} for ${goodName(g)}`)).join('') : card(goodIcon(g), 'Nobody you know', 'No planet you have reached pays extra for it yet.'));
    h += `<h3>Its own wants · ${sells.length}</h3>` + (sells.length ? sells.map(q => pRow(q, `makes ${goodName(E.ownGood(q))}, which ${nm} pays well for`)).join('') : card('planet:' + p, 'Nobody you know', `It pays well for ${E.wantsAt(p).map(goodName).join(', ')}, but you haven't found who makes them.`));
    return h;
  }
  let h = `<h3>Trade routes · ${rs.length}</h3>` + rs.map(routeCard).join('') + free.map(newBtn).join('');
  const touched = Array.from({ length: N }, (_, q) => q).filter(q => rs.some(r => r.p === q || r.q === q));
  const list = touched.length ? touched : Array.from({ length: N }, (_, q) => q).filter(seen);
  h += `<h3>${touched.length ? 'Planets with trade routes' : 'Planets'} · tap one</h3>` + list.map(q => {
    const o = rs.filter(r => r.p === q).length, i = rs.filter(r => r.q === q).length;
    return pRow(q, touched.length ? [o ? `${o} going out` : '', i ? `${i} coming in` : ''].filter(Boolean).join(' · ') : `makes ${goodName(E.ownGood(q))}`);
  }).join('');
  return h + `<h3>How trade routes work</h3>
    ${card('col:hub', 'Freight Ports run them', 'Build a Freight Port in one of your towns (Planets, Town). Each level of it runs one route.')}
    ${card('spr:rocket', 'They sell while you are away', "A route ships a good from its town's warehouse to the planet you pick and sells it there, again and again.")}
    ${card('spr:graph', 'Follow the green lanes', `Every planet digs up one good. The dotted lanes show who wants it: they pay about x${TR.want} for it, while the planet that makes it pays only x${TR.own}.`)}
    ${card('spr:credits', 'Freight costs a little', `Each crate pays a fee of ${pct(TR.fee)}, plus ${pct(TR.feePerJump)} for each planet between the two.`)}`;
}
const liveGalaxy = () => liveTrade();

// ---- the shipyard: your own ships, built from spare sections ----
let yardSel = null, yardSlot = null;
const PICS = {};
function yardImg(sh, k = 2) {
  const key = sh.secs.join('.') + '|' + sh.model + '|' + sh.id + '|' + sh.cls;
  if (!PICS[key]) { const c = Scene.yardPic(sh); PICS[key] = { url: c.toDataURL(), w: c.width, h: c.height }; }
  const p = PICS[key]; return `<img class="shippic" src="${p.url}" style="width:${p.w * k}px;height:${p.h * k}px" alt="">`;
}
const secName = t => E.D.sections[t].n;
function statText(sh) {
  const st = E.shipStats(sh), b = [];
  if (st.speed) b.push(`speed +${pct(st.speed)}`); if (st.all) b.push(`all loot +${pct(st.all)}`);
  ['credits', 'alloy', 'parts'].forEach(k => { if (st[k]) b.push(`${k === 'parts' ? 'rare parts' : k} +${pct(st[k])}`); });
  if (st.relic) b.push(`relic chance +${pct(st.relic)}`); if (st.recruit) b.push(`recruit chance +${pct(st.recruit)}`);
  return b.join(' · ') || 'no sections fitted yet';
}
function shipState(sh) {
  const e = S.exps.find(x => x.ship === sh.id || (x.ships && x.ships.includes('y' + sh.id)));
  if (e) return `Out to ${esc(E.expName(S, e))}.`;
  const left = sh.secs.filter(t => !t).length;
  return left ? `In the yard: ${left} empty slot${left > 1 ? 's' : ''} to fill.` : 'Home and ready to fly.';
}
function drawYard() {
  const W = E.D.wright, yard = S.yard || [], sh = yardSel !== null ? E.yardShip(S, yardSel) : null;
  const sp = Object.keys(E.D.sections).filter(t => E.spare(S, t) > 0);
  const spares = `<p class="note">Spares: ${sp.length ? sp.map(t => `${esc(secName(t))} <b>${fmt(E.spare(S, t))}</b>`).join(' · ') : 'none yet. Every section you cut leaves one.'}</p>`;
  if (sh) {
    const busy = E.shipBusy(S, sh), m = sh.model ? E.MODEL[sh.model] : null;
    let html = `<div class="btns"><button data-ysel="">◀ All ships</button><button data-yname="1">Rename</button>${busy ? '' : '<button data-yscrap="1" class="warn">Scrap ship</button>'}</div>
      <h3>${esc(sh.n)} · ${esc(E.frameName(sh.cls))} frame</h3>
      <div class="shipview">${yardImg(sh, 3)}</div>
      <h3>Paint</h3><div class="btns yardedit"><button data-ypaint="-1">◀</button><span class="paint"><b>${m ? esc(m.n) : 'Bare metal'}</b></span><button data-ypaint="1">▶</button></div>`;
    if (busy) return html + '<p class="note">It is out on an expedition. Refit it when it is home.</p>';
    html += `<h3>Sections · ${sh.secs.filter(Boolean).length} of ${sh.secs.length} fitted</h3><p class="note">Engines go at the rear, the bridge at the nose.</p>` + sh.secs.map((t, k) => {
      const on = yardSlot === k;
      return `<button class="row ${on ? 'sel' : ''}" data-yslot="${k}">${iconImg('spr:wrench')}<span><b>Slot ${k + 1}${E.slotName(sh, k) ? ' (' + E.slotName(sh, k) + ')' : ''}: ${t ? esc(secName(t)) : 'empty'}</b><small>${t ? esc(W.stats[t].t) : 'Tap to fit a section.'}</small></span><span class="r">${on ? '▼' : ''}</span></button>` +
        (on ? Object.keys(W.stats).filter(x => E.slotFits(sh, k, x) || x === t).map(x => rowHtml(`data-yfit="${x}"`, 'spr:scrap', secName(x), esc(W.stats[x].t) + ` · costs ${fmt(E.fitCost(sh))}, you have ${fmt(E.spare(S, x))}`, x === t ? 'Fitted' : '')).join('') : '');
    }).join('');
    return html;
  }
  let html = '';
  if (yard.length) html += `<h3>Your ships · ${yard.length} / ${E.berths(S)} berths</h3>` + yard.map(x => `<button class="row yardrow" data-ysel="${x.id}">${yardImg(x)}<span><b>${esc(x.n)}</b><small>${esc(E.frameName(x.cls))} frame${x.gift ? ' (a gift from Rusk)' : ''}. ${statText(x)}.</small><small>${shipState(x)}</small></span></button>`).join('');
  if (yard.length >= E.berths(S)) html += `<p class="note">Every berth is full. ${E.berths(S) >= E.D.wright.maxBerths ? `${E.D.wright.maxBerths} berths is the most a Shipyard can have: scrap a ship to make room for a new one.` : `Hangar rooms, Spare Hull and Armada research and the Standing Fleet perk add berths, up to ${E.D.wright.maxBerths}.`}</p>`;
  else html += `<h3>Lay a new keel</h3>` + spares + E.frames(S).map(f => f.open
    ? rowHtml(`data-keel="${f.cls}"`, 'ship:' + f.id, f.n + ' frame', `${f.slots} section slots.${f.small ? ' Cheap, but it only reaches nearby places.' : ''}`, '', `<small class="cost mcost" data-cost="keel${f.cls}"></small>`)
    : card('spr:lock', f.n + ' frame', `Scrap a ${esc(f.n)} to learn its frame.`, '', '', 'myst')).join('');
  return html;
}
function liveYard() {
  document.querySelectorAll('#view [data-keel]').forEach(b => { const c = E.keelCost(S, +b.dataset.keel), el = b.querySelector('[data-cost]'); el.innerHTML = costHtml(c); ok(b, E.canPay(S, c)); });
  const sh = yardSel !== null ? E.yardShip(S, yardSel) : null;
  if (sh) document.querySelectorAll('#view [data-yfit]').forEach(b => ok(b, E.spare(S, b.dataset.yfit) >= E.fitCost(sh) && sh.secs[yardSlot] !== b.dataset.yfit));
}

// ---- factions ----
const facTag = id => { const f = E.FAC[id]; return f ? `<i class="fac" style="color:${f.col}">■</i> ${esc(f.n)}` : ''; };
let facSel = null; // the faction picked in the cantina (the panel tells its story), or null for the overview
// the story of each faction: who they are, where they came from, what they want, and how they see you
const FACLORE = {
  traders: {
    motto: 'A debt paid is a lane kept open.',
    who: 'A union of independent haulers, shopkeepers and freighter families. No single captain owns the Free Traders: the Ledger Council, seven old skippers who still fly their own ships, settles every argument by vote.',
    past: 'When the Concord fleets pulled out of the Reach and left it full of wrecks, the shipping lanes went dark and lawless. Lone haulers started flying in convoys for safety, then sharing fuel, then sharing books. A generation later the convoys had become a nation without a planet.',
    want: 'Lanes that stay open, beacons that stay lit and prices everyone can see. The price feeds on your exchange come from their ledgers, and the bounties on the Daily board are half theirs.',
    you: 'To them you are a supplier with a very big pair of scissors. Steady deliveries of alloy and scrap, and pods brought in on time, are what earn their trust.',
    rumour: 'Every Trader ship carries a sealed copy of the Ledger. They say if the last copy is ever lost, every debt in the Reach is forgiven, which is why the Corsairs keep trying.',
  },
  corsairs: {
    motto: 'Take the cargo, spare the crew, split it even.',
    who: 'Raiders, smugglers and toll-takers who fly under red sails. They call themselves a navy, and in a way they are one: every ship answers to the Admiral, and every crew lives by the Red Code.',
    past: 'They began as the crews of the Concord\'s last war fleet, who refused to stand down when the order came to scrap their ships. They kept the ships, painted out the old marks and went into business. Three wars later, nobody remembers which side they were on.',
    want: 'Tolls from anyone who uses "their" lanes, prizes worth taking and a reputation that makes the Traders pay up without a fight. They respect speed and nerve above everything.',
    you: 'Cut big ships fast and they notice. Tear through wrecks with quick hands and they start buying your drinks. Bring a Corsair-owned unique wreck to scrap, though, and expect a cold welcome.',
    rumour: 'Nobody has seen the Admiral in person for eleven years. Some say the orders come from an old warship\'s computer that never got the message the war was over.',
  },
  guild: {
    motto: 'Every rivet remembers.',
    who: 'The oldest shipbreakers in the Reach. Guild cutters train for years as apprentices before they are trusted with a torch, and they keep the Wreck Registry: every hull that ever drifted in, who built it and what is left inside.',
    past: 'The Guild was cutting ships long before the Concord came and was still cutting them after it left. It has outlasted three empires by staying out of their wars and selling spare parts to all of them.',
    want: 'Wrecks taken apart properly, section by section, with nothing wasted. Rare parts are the closest thing they have to money, and a clean cut is worth more to them than a fast one.',
    you: 'They think you are loud and rushed, but they cannot argue with the tonnage. Strip ships section by section and bring in good scrap and they slowly warm up. They are on good terms with everyone, so no one minds who you drink with.',
    rumour: 'Rusk at the Breaker\'s Yard learned the trade at a Guild bench. Neither Rusk nor the Guild will say why he left, and both change the subject fast.',
  },
};
function drawFactions() {
  const F = E.D.facCfg;
  if (facSel && !E.FAC[facSel]) facSel = null;
  if (facSel) { // one faction: where you stand, then its story
    const f = E.FAC[facSel], L = FACLORE[f.id], r = E.repOf(S, f.id), k = E.rankOf(S, f.id), nx = E.nextRank(S, f.id), lo = F.ranks[k];
    const gifts = ['', '', 'a salvage crate', 'a relic', `the ${f.n} paint for your station and drones`, '+1 contract slot'];
    const next = nx === null ? 'Top rank reached.' : `Next: <b>${F.names[k + 1]}</b> at ${nx} (${gifts[k + 1] ? 'gift: ' + gifts[k + 1] + ', ' : ''}${BONUS_N[f.key] || f.key} +${pct(f.per)}).`;
    const owns = Object.values(E.OWNER).filter(o => o === f.id).length;
    return `<h3 style="color:${f.col}">${esc(f.n)} · tap another table up top</h3>
      <div class="row fac" style="border-left:6px solid ${f.col}">${iconImg('spr:paper')}<span><b>${F.names[k]} · ${r} standing</b>
        <small>${bar(nx === null ? 1 : (r - lo) / (nx - lo))}</small><small>Now: ${k ? `${BONUS_N[f.key] || f.key} <b>+${pct(f.per * k)}</b> everywhere` : 'no bonus yet'}. ${next}</small>
        <small>${f.rival ? `Rival: ${facTag(f.rival)}.` : 'No rival: they get on with everyone.'} Owns ${owns} of the unique wrecks.</small></span></div>
      <div class="row">${iconImg('spr:star')}<span><b>"${esc(L.motto)}"</b><small>${esc(f.d)}</small></span></div>
      <h3>Their story</h3>
      ${card('spr:person', 'Who they are', esc(L.who))}
      ${card('spr:calendar', 'Where they came from', esc(L.past))}
      ${card('spr:graph', 'What they want', esc(L.want))}
      ${card('spr:medal', 'What they think of you', esc(L.you))}
      ${card('spr:skull', 'What people whisper', esc(L.rumour))}`;
  }
  // nobody picked: the three of them in short, and how standing works
  return '<h3>The Rusty Anchor · tap a table up top</h3>' + E.D.factions.map(f => {
    const k = E.rankOf(S, f.id);
    return `<button class="row fac" data-facsel="${f.id}" style="border-left:6px solid ${f.col}">${iconImg('spr:paper')}<span><b>${esc(f.n)} · ${F.names[k]}</b><small>"${esc(FACLORE[f.id].motto)}"</small><small>${esc(f.d)}</small></span><span class="r">Read</span></button>`;
  }).join('') + `<h3>How standing works</h3>
    ${card('spr:paper', 'Jobs earn standing', `Every contract is posted by a faction. Finishing it earns <b>+${F.gain}</b> standing with them, and costs ${F.rivalLoss} with their rival.`)}
    ${card('spr:medal', 'Ranks pay for good', `${F.names.slice(1).join(', ')}. Each rank gives that faction's bonus everywhere, and some come with a gift.`)}
    ${card('spr:skull', 'Unique wrecks have owners', `Each named wreck belongs to a faction. Scrapping one costs ${-F.uniqueOwner} with its owner and earns ${F.uniqueRival} with their rival.`)}`;
}

// ---- salvage operations: a giant hulk you take apart over a day ----
const OPA = {}; // per hulk: its pixels, each with a random value that decides when it breaks off
function opArt(h) {
  if (OPA[h.id]) return OPA[h.id];
  const a = Scene.hulkArt(h), pix = []; let q = 9;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  a.secs.forEach(sc => sc.pix.forEach(p => { const x = a.total / 2 + sc.dx + p.x, y = a.hmax / 2 + sc.dy + p.y; pix.push({ x, y, c: PAL[p.c] || p.c, h: r(), h2: r() }); }));
  const cx = a.total / 2, cy = a.hmax / 2, R = Math.max(cx, cy);
  pix.forEach(p => { p.d = Math.hypot((p.x - cx) / (cx || 1), (p.y - cy) / (cy || 1)) / 1.2; });
  return (OPA[h.id] = { pix, w: a.total, h: a.hmax });
}
const opFx = { sparks: [], floats: [], t: 0 };
const OPC = { x: 80, y: 104 }; // where the derelict sits in the big picture (world coordinates)
// the sparks and numbers move with the game clock (only while the Operation screen is open)
// ---- the salvage fleet round the derelict: cutter ships burning into it, crew in suits with torches, tugs hauling chunks
// off to a barge. They work the part of the hulk the stage is about (the outer edges, then the decks, the reactor core, the
// vault), hop to a new spot every few seconds, and fly over to the next area when a stage is cleared. ----
const OPU = ['cut', 'cut', 'cut', 'cut', 'cut', 'eva', 'eva', 'eva', 'eva', 'eva', 'eva']; // the cutters and the crew in suits (the tugs run on a timer)
const OPBARGE = { x: 80, y: 152 };
const opHash = n => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
// the hulk's pixels a stage works on: its outer edge, the decks, the reactor core, the vault
function opBand(A, st) {
  A.band = A.band || {}; if (A.band[st]) return A.band[st];
  const [lo, hi] = [[0.72, 9], [0.42, 0.8], [0.12, 0.36], [0, 0.18]][Math.min(3, st)];
  let l = A.pix.filter(p => p.d >= lo && p.d < hi); if (!l.length) l = A.pix;
  return (A.band[st] = l);
}
// where unit i wants to be: the spot it cuts (hulk pixel) and where it hovers to do it
function opAim(i, kind, A, ox, oy, st, t, done, k = 0) {
  if (done) return kind === 'cut' ? { x: OPBARGE.x - 32 + i * 16, y: OPBARGE.y - 26, tx: null } : { x: OPBARGE.x - 30 + (i - 5) * 12, y: OPBARGE.y - 16, tx: null }; // parked in two rows
  const slot = Math.floor((t + i * 3.7) / 15), l = opBand(A, st), p = l[opHash(i * 97 + st * 13 + slot * 7 + 1 + k * 7919) % l.length];
  const tx = ox + p.x, ty = oy + p.y, side = p.y < A.h / 2 ? -1 : 1, dx = (opHash(i * 31 + slot) % 9) - 4;
  return kind === 'cut' ? { x: tx + dx, y: ty + side * (10 + (opHash(i + slot * 3) % 5)), tx, ty } : { x: tx + Math.sign(dx || 1) * 2, y: ty + side * 3, tx, ty };
}
function opFrame(dt) {
  opFx.t += dt;
  if (S.op) {
    const h = E.hulkOf(S.op), A = opArt(h), ox = Math.round(OPC.x - A.w / 2), oy = Math.round(OPC.y - A.h / 2), done = E.opDone(S.op), live = E.opLive(S.op);
    const st = Math.min(E.D.ops.stages.length - 1, S.op.stage);
    if (opFx.stage !== undefined && opFx.stage !== S.op.stage && !done) opFx.banner = { s: 'CREWS TO THE ' + E.D.ops.stages[st].toUpperCase(), l: 3 };
    opFx.stage = S.op.stage;
    if (!opFx.u || opFx.u.hulk !== h.id) { opFx.u = OPU.map(k => ({ k, x: null, y: null })); opFx.u.hulk = h.id; }
    // how far apart two of them must keep (a cutter is 14 x 7, someone in a suit 5 x 5)
    const gap = (p, q) => (p === 'cut' && q === 'cut' ? [16, 9] : p === 'cut' || q === 'cut' ? [11, 7] : [7, 6]);
    opFx.u.forEach((u, i) => {
      // each keeps its spot until it is its own turn to move on; then it picks one clear of where every other one is
      // parked or headed (they may fly through each other on the way, but never stop on top of each other)
      const key = (done || !live) ? 'park' : st + ':' + Math.floor((opFx.t + i * 3.7) / 15);
      if (u.key !== key) {
        const others = opFx.u.filter(o => o !== u && o.aim);
        let a; for (let k = 0; k < 24; k++) { a = opAim(i, u.k, A, ox, oy, st, opFx.t, done || !live, k); if (!others.some(o => { const [gx, gy] = gap(o.k, u.k); return Math.abs(o.aim.x - a.x) < gx && Math.abs(o.aim.y - a.y) < gy; })) break; }
        u.aim = a; u.key = key;
      }
      const a = u.aim;
      if (u.x === null) { u.x = a.x; u.y = a.y; } // the first time: already at their spots
      const sp = u.k === 'cut' ? 0.45 : 0.6;
      u.x += (a.x - u.x) * Math.min(1, dt * sp); u.y += (a.y - u.y) * Math.min(1, dt * sp); u.tx = a.tx; u.ty = a.ty;
      u.on = a.tx !== null && Math.hypot(a.x - u.x, a.y - u.y) < 1 && Math.sin(opFx.t * 2 + i * 1.9) > -0.5;
      if (u.on && Math.random() < dt * (u.k === 'cut' ? 9 : 5)) opFx.sparks.push({ x: u.tx, y: u.ty, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.7) * 25, l: 0.25 + Math.random() * 0.3, c: Math.random() < 0.5 ? 'y' : 'W' });
      if (u.on && u.k === 'cut' && Math.random() < dt * 0.8) (opFx.debris = opFx.debris || []).push({ x: u.tx, y: u.ty, vx: (u.tx - OPC.x) * 0.08 + (Math.random() - 0.5) * 4, vy: (u.ty - OPC.y) * 0.15 + (Math.random() - 0.5) * 3, l: 3 + Math.random() * 2, c: Math.random() < 0.5 ? '#5a6070' : '#3b4252' });
    });
  }
  if (opFx.banner) { opFx.banner.l -= dt; if (opFx.banner.l <= 0) opFx.banner = null; }
  const db = opFx.debris || []; for (let i = db.length - 1; i >= 0; i--) { const d = db[i]; d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; if (d.l <= 0) db.splice(i, 1); }
  for (let i = opFx.sparks.length - 1; i >= 0; i--) { const s = opFx.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 40 * dt; s.l -= dt; if (s.l <= 0) opFx.sparks.splice(i, 1); }
  for (let i = opFx.floats.length - 1; i >= 0; i--) { const f = opFx.floats[i]; f.y -= 12 * dt; f.l -= dt; if (f.l <= 0) opFx.floats.splice(i, 1); }
}
// little sprites drawn facing right (f > 0) or flipped; the anchor is near their middle
const OPCUT = { ox: 6, oy: 3, rows: [
  '...kkkkkk....',
  '..kyyyyyyk...',
  '.kgoooooccWk.',
  'kgoooooooccGGG',
  'kggooooooook..',
  '.kkggggggkk...',
  '...k....k.....'] };
const OPEVA = { ox: 1, oy: 2, rows: ['.kkk.', 'kGWck', 'kGook', '.kook', '..g.g'] };
const OPSC = { k: '#0b0d1a', y: '#ffd34d', o: '#f08a24', g: '#8a4a1a', c: '#4fd6e8', W: '#ffffff', G: '#8a93a8' };
function opSprite(c, sp, x, y, f) {
  sp.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.') continue; c.fillStyle = OPSC[ch]; c.fillRect(f > 0 ? x - sp.ox + i : x + sp.ox - i, y - sp.oy + j, 1, 1); } });
}
let OPBP = null;
function opBargePic() {
  if (OPBP) return OPBP;
  const secs = ['engine', 'cargo', 'cargo', 'cargo', 'bridge'];
  OPBP = Scene.yardPic({ id: 3, cls: 2, model: 'freight.bulk', secs });
  // where the cargo sections' tops are: spread evenly over the middle three
  // where each cargo section's top edge is (the first solid pixel down from the top), so the scrap sits on the hull
  const w = OPBP.width, img = OPBP.getContext('2d').getImageData(0, 0, w, OPBP.height).data;
  const topAt = x => { for (let y = 0; y < OPBP.height; y++) if (img[(y * w + x) * 4 + 3] > 0) return y; return 0; };
  OPBP.bays = [0.32, 0.5, 0.68].map(f => { const x = Math.round(w * f) - 4; return [x, Math.min(topAt(x + 1), topAt(x + 4), topAt(x + 7))]; });
  return OPBP;
}
function opFleet(c, A, ox, oy, t, idle) {
  // the salvage barge parked below: a freighter built like your own ships (engine, three cargo sections, bridge), its
  // cargo bays open on top and filling with scrap as the operation goes on, a work light blinking on each bay
  const bp = opBargePic(), bx = OPBARGE.x, by = OPBARGE.y + Math.round(Math.sin(t * 0.6)), bl = Math.round(bx - bp.width / 2), bt = Math.round(by - bp.height / 2);
  c.drawImage(bp, bl, bt);
  const fill = S.op ? Math.min(1, E.opProgress(S.op) / 4) : 0;
  for (const [b, ty] of bp.bays) {
    const x0 = bl + b, top = bt + ty; // a heap of scrap on each cargo section, growing as the operation goes on
    const hgt = 1 + Math.round(fill * 4);
    for (let r = 0; r < hgt; r++) { const wd = 9 - r * 2; if (wd < 2) break; for (let k = 0; k < wd; k++) px(c, ['#5a6070', '#3b4252', '#8a93a8', '#6b4a2a'][(k * 3 + r + b) % 4], x0 + r + k, top - 1 - r); }
    px(c, 'k', x0 + 8, top - 5, 1, 5); px(c, blink(t, 0.9, b * 0.1) ? 'y' : 'o', x0 + 8, top - 6); // a work light on a little post
  }
  px(c, blink(t, 0.5) ? 'L' : 'l', bl + bp.width - 2, bt + Math.round(bp.height / 2)); // the bridge's nav light
  // chunks drifting off the hulk
  for (const d of opFx.debris || []) { c.globalAlpha = Math.min(1, d.l); px(c, d.c, d.x, d.y, 2, 2); c.globalAlpha = 1; }
  // two tugs: fly in, latch a chunk off the hull, haul it to the barge, drop it, go again
  for (let j = 0; j < 2; j++) {
    const per = 22, q = ((t + j * 11) % per) / per, cyc = Math.floor((t + j * 11) / per), l = opBand(A, Math.min(3, (S.op && S.op.stage) || 0)), p = l[opHash(j * 53 + cyc * 11) % l.length];
    const hx = ox + p.x, hy = oy + p.y + (p.y < A.h / 2 ? -5 : 5), dx = bx - 14 + j * 28, dy = by - 9, sm = v => v * v * (3 - 2 * v);
    let x, y, carry = false;
    if (idle) { x = dx; y = dy - 4; }
    else if (q < 0.35) { const k = sm(q / 0.35); x = dx + (hx - dx) * k; y = dy + (hy - dy) * k; }
    else if (q < 0.5) { x = hx; y = hy; carry = q > 0.42; }
    else if (q < 0.9) { const k = sm((q - 0.5) / 0.4); x = hx + (dx - hx) * k; y = hy + (dy - hy) * k; carry = true; }
    else { x = dx; y = dy; }
    x = Math.round(x); y = Math.round(y); const f = (q < 0.35 ? hx - dx : dx - hx) >= 0 ? 1 : -1;
    if (!idle && q >= 0.35 && q < 0.5) for (let k = 1; k < 4; k++) if ((k + Math.floor(t * 8)) % 2) px(c, '#4fd6e8', x, y + (hy > oy + A.h / 2 ? -k : k)); // the grapple
    px(c, 'k', x - 4, y - 2, 8, 5); px(c, 'G', x - 3, y - 1, 6, 3); px(c, 'y', x - 3, y - 1, 6, 1); px(c, 'c', f > 0 ? x + 1 : x - 3, y - 1, 2, 1);
    px(c, blink(t, 0.15, j) ? 'o' : 'y', f > 0 ? x - 5 : x + 4, y, 1, 1);
    if (carry) { px(c, 'k', x - 2, y + 3, 5, 4); px(c, '#5a6070', x - 1, y + 3, 3, 3); }
  }
  // the cutters and the crew in suits, with their beams and torches
  (opFx.u || []).forEach((u, i) => {
    const x = Math.round(u.x), y = Math.round(u.y), f = u.tx === null || u.tx === undefined ? 1 : u.tx >= x ? 1 : -1;
    if (u.on) { // the beam
      const n = Math.max(1, Math.round(Math.hypot(u.tx - x, u.ty - y))), sx = u.k === 'cut' ? (f > 0 ? x + 6 : x - 7) : x + f * 2, sy = u.k === 'cut' ? y + 1 : y + 1;
      for (let k = 0; k <= n; k++) { const a = k / n; px(c, (k + Math.floor(t * 20)) % 3 ? 'y' : 'W', Math.round(sx + (u.tx - sx) * a), Math.round(sy + (u.ty - sy) * a)); }
      c.globalAlpha = 0.35 + 0.25 * Math.sin(t * 30 + i); px(c, 'y', u.tx - 2, u.ty - 2, 5, 5); c.globalAlpha = 1; px(c, 'W', u.tx, u.ty);
    }
    const bob = Math.round(Math.sin(t * 0.8 + i * 1.3) * 0.6);
    if (u.k === 'cut') { // a salvage cutter: outlined hull in hazard orange, cockpit glass, a darker belly, an engine, a cutting arm on the nose
      opSprite(c, OPCUT, x, y + bob, f);
      if (blink(t, 0.08, i)) { px(c, 'y', f > 0 ? x - 7 : x + 6, y + bob, 1, 2); px(c, 'W', f > 0 ? x - 7 : x + 6, y + bob); }
      px(c, u.on ? 'W' : 'r', f > 0 ? x + 6 : x - 7, y + 1 + bob); // the arm's tip glows while it cuts
    } else { // someone in a suit: helmet and visor, orange suit, air pack, a torch in hand
      opSprite(c, OPEVA, x, y + bob, f);
      if (blink(t, 0.12, i)) px(c, 'y', f > 0 ? x - 2 : x + 2, y + 3 + bob);
    }
  });
}
// the derelict out in space, drawn in the big picture by the operations room once the operation is on (the scene's own
// stars and dust are behind it): the hulk coming apart stage by stage, the crew's welders crawling over it, what you are on
function opPaint(c, pad, cw) {
  if (!S.op) return;
  const h = E.hulkOf(S.op), A = opArt(h), P = E.opProgress(S.op), t = opFx.t, O = E.D.ops, live = E.opLive(S.op);
  const ox = Math.round(OPC.x - A.w / 2), oy = Math.round(OPC.y - A.h / 2);
  const strip = Math.min(1, P) * 0.8, hole = Math.max(0, Math.min(3, P - 1)) * 0.3, core = P >= 2, vault = P >= 3, gone = E.opDone(S.op);
  for (const p of A.pix) {
    let col = p.c;
    if (vault && p.d < 0.16) col = (Math.floor(t * 4 + p.x) % 5) ? '#ffd34d' : '#fff3c4';       // the vault: gold
    else if (core && p.d < 0.3) { if (gone) continue; col = Math.sin(t * 5 + p.x * 0.3) > 0 ? '#4fd6e8' : '#a6f06a'; } // the reactor core
    else {
      if (gone || p.h < hole) continue;                                    // torn away: space shows through
      if (p.h < strip) col = p.h2 < 0.14 ? (P < 2 && Math.sin(t + p.x) > -0.6 ? '#ffd34d' : '#3b4252') : '#1b2033'; // plating off: decks and their lights
    }
    c.fillStyle = col; c.fillRect(ox + p.x, oy + p.y, 1, 1);
  }
  opFleet(c, A, ox, oy, t, gone || !live);
  for (const s of opFx.sparks) px(c, s.c, s.x, s.y);
  for (const f of opFx.floats) drawText(c, f.s, Math.round(f.x - textWidth(f.s) / 2), Math.round(f.y), f.col);
  // the name, the stage you are on and its bar, up top
  const name = h.n.toUpperCase(); drawText(c, name, Math.round(80 - textWidth(name) / 2), 22, '#ffd34d', '#0b0d1a');
  if (gone) { drawText(c, 'CLEARED', 80 - textWidth('CLEARED') / 2, 31, '#a6f06a', '#0b0d1a'); return; }
  const st = Math.min(O.stages.length - 1, S.op.stage), line = 'STAGE ' + (st + 1) + ' OF ' + O.stages.length + ': ' + O.stages[st].toUpperCase();
  drawText(c, line, Math.round(80 - textWidth(line) / 2), 31, '#c9d1e0', '#0b0d1a');
  px(c, '#0b0d1a', 29, 39, 102, 4); px(c, '#2a3044', 30, 40, 100, 2); px(c, '#ffd34d', 30, 40, Math.round(100 * Math.min(1, S.op.work / O.work[st])), 2);
  if (opFx.banner && Math.floor(opFx.banner.l * 4) % 2) drawText(c, opFx.banner.s, Math.round(80 - textWidth(opFx.banner.s) / 2), 48, '#4fd6e8', '#0b0d1a');
  if (live && Math.floor(t * 1.6) % 2) drawText(c, 'TAP TO CUT', 80 - textWidth('TAP TO CUT') / 2, 182, '#ffd34d', '#0b0d1a');
}
function opBurst(x, y, n, cols) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 15 + Math.random() * 40; opFx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 15, l: 0.3 + Math.random() * 0.5, c: cols[i % cols.length] }); } }
// ================= WEEKLY WRECK =================
const WKA = {}; // per week: the wreck's art, with where each section sits on a canvas sized to fit it
function wkArt(w) {
  if (WKA[w.id]) return WKA[w.id];
  const a = Scene.hulkArt(w), W = Math.max(104, a.total + 20), H = Math.round(W * 0.62), ox = Math.round(W / 2 - a.total / 2), oy = Math.round(H / 2 + 1 - a.hmax / 2); let q = 5;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const secs = a.secs.map(sc => {
    const x0 = ox + a.total / 2 + sc.dx, y0 = oy + a.hmax / 2 + sc.dy;
    return { x0, y0, w: sc.w, h: sc.h, pix: sc.pix.map(p => ({ x: x0 + p.x, y: y0 + p.y, c: PAL[p.c] || p.c, h: r() })) };
  });
  // the wreck is drawn bigger than its own pixels (up to twice) so its sections are easy to hit against the clock
  const all = secs.flatMap(s => s.pix), x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x)) + 1;
  const z = Math.min(2, 150 / (x1 - x0)), cx = (x0 + x1) / 2, cy = oy + a.hmax / 2;
  return (WKA[w.id] = { secs, top: oy, bot: oy + a.hmax, W, H, z, cx, cy });
}
let wkRun = null;
const wkFx = { sparks: [], floats: [], flash: {}, t: 0, shake: 0 };
const MEDAL_C = ['#8a93a8', '#d08a4a', '#c9d1e0', '#ffd34d'];
// where the wreck's own canvas sits in the big picture (world coordinates)
const wkOff = A => ({ x: Math.round(80 - A.cx * A.z), y: Math.round(98 - A.cy * A.z), z: A.z });
const wkZ = (z, v) => Math.floor(v * z); // a wreck pixel's edge in the big picture
let wkBtn = null; // the TRY AGAIN button in the picture, once a run is over
// the sparks, numbers, flashes and shake move with the game clock (only while the Weekly screen is open)
function wkFrame(dt) {
  const st = E.weekState(S); if (!wkRun || wkRun.wk !== st.wk) wkRun = E.newRun(S);
  wkFx.t += dt; wkFx.shake = Math.max(0, wkFx.shake - dt * 3);
  for (const k in wkFx.flash) if (wkFx.flash[k] > 0) wkFx.flash[k] -= dt;
  for (let i = wkFx.sparks.length - 1; i >= 0; i--) { const s = wkFx.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt; s.l -= dt; if (s.l <= 0) wkFx.sparks.splice(i, 1); }
  for (let i = wkFx.floats.length - 1; i >= 0; i--) { const f = wkFx.floats[i]; f.y -= 12 * dt; f.l -= dt; if (f.l <= 0) wkFx.floats.splice(i, 1); }
}
// the weekly wreck in the big picture, over the scene's own moving stars and dust: the clock and the medal times up top,
// the wreck in the middle (tap its sections off), and when the run is over, the medal and a TRY AGAIN button
function wkPaint(c, pad, cw) {
  const st = E.weekState(S), w = E.weekWreck(st.wk), A = wkArt(w), t = wkFx.t, K = E.D.weekly;
  if (!wkRun || wkRun.wk !== st.wk) wkRun = E.newRun(S);
  const run = wkRun, o = wkOff(A), z = A.z, sk = wkFx.shake > 0 ? Math.round((Math.random() - 0.5) * wkFx.shake * 4) : 0;
  c.save(); c.translate(o.x, o.y);
  A.secs.forEach((sc, i) => {
    if (run.hp[i] <= 0) return;
    const dmg = 1 - run.hp[i] / run.max[i], fl = (wkFx.flash[i] || 0) > 0;
    for (const p of sc.pix) {
      if (p.h < dmg * 0.45) continue;                       // holes cut through
      c.fillStyle = fl ? '#ffffff' : p.h < dmg * 0.85 ? '#1b2033' : p.c;
      const X = wkZ(z, p.x), Y = wkZ(z, p.y); c.fillRect(X + sk, Y, wkZ(z, p.x + 1) - X, wkZ(z, p.y + 1) - Y);
    }
    if (run.start && !run.end) { const bx = wkZ(z, sc.x0), bw = wkZ(z, sc.x0 + sc.w) - bx - 1, by = wkZ(z, sc.y0) - 6; px(c, 'k', bx, by, bw, 3); px(c, 'o', bx, by, Math.max(1, Math.round(bw * run.hp[i] / run.max[i])), 2); }
  });
  for (const s of wkFx.sparks) { c.fillStyle = s.c; c.fillRect(Math.round(s.x * z), Math.round(s.y * z), 1, 1); }
  for (const f of wkFx.floats) drawText(c, f.s, Math.round(f.x * z - textWidth(f.s) / 2), Math.round(f.y * z), f.col);
  c.restore();
  // up top: the wreck's name, the clock, the three medal times
  const name = w.n.toUpperCase(); drawText(c, name, Math.round(80 - textWidth(name) / 2), 20, '#ffd34d', '#0b0d1a');
  const sec = E.runTime(run), m = run.end ? E.medalFor(w, sec) : 0, tt = sec.toFixed(2) + 's';
  drawText(c, tt, Math.round(80 - textWidth(tt) / 2), 30, run.end ? MEDAL_C[m] : run.start ? '#ffffff' : '#8a93a8', '#0b0d1a');
  [3, 2, 1].forEach((k, j) => { const s = K.medals[k][0] + ' ' + w.par[k] + 's', x = [30, 80, 130][j]; drawText(c, s, Math.round(x - textWidth(s) / 2), 40, sec > w.par[k] && run.start ? '#3b4252' : MEDAL_C[k], '#0b0d1a'); });
  wkBtn = null;
  if (!run.start) { if (Math.floor(t * 2) % 2) drawText(c, 'TAP TO START', 80 - textWidth('TAP TO START') / 2, 160, '#ffd34d', '#0b0d1a'); }
  else if (run.end) {
    const s = m ? K.medals[m].toUpperCase() + '!' : 'TOO SLOW'; drawText(c, s, Math.round(80 - textWidth(s) / 2), 150, MEDAL_C[m], '#0b0d1a');
    const bw = 52, bx = 80 - bw / 2, by = 160, lbl = 'TRY AGAIN';
    px(c, '#0b0d1a', bx - 1, by - 1, bw + 2, 15); px(c, '#f08a24', bx, by, bw, 13); px(c, '#ffd34d', bx, by, bw, 1); px(c, '#8a4a1a', bx, by + 12, bw, 1);
    drawText(c, lbl, Math.round(80 - textWidth(lbl) / 2), by + 4, '#0b0d1a', null);
    wkBtn = [bx - 2, by - 2, bw + 4, 17];
  }
}
function wkBurst(x, y, n, cols, sp = 40) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 10 + Math.random() * sp; wkFx.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, l: 0.4 + Math.random() * 0.6, c: cols[i % cols.length] }); } }
// a section breaks off: its pixels fly apart
function wkBreak(i) { const A = wkArt(E.weekWreck(wkRun.wk)), sc = A.secs[i]; sc.pix.forEach((p, k) => { if (k % 2) return; const a = Math.atan2(p.y - A.H / 2, p.x - A.W / 2) + (Math.random() - 0.5), v = 15 + Math.random() * 45; wkFx.sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.5 + Math.random() * 0.8, c: p.c }); }); wkFx.shake = 1; }
// which section a tap at (x, y) on the canvas lands on (a little forgiving at the edges)
function wkHit(x, y) {
  const A = wkArt(E.weekWreck(wkRun.wk)); if (y < A.top - 8 || y > A.bot + 8) return -1;
  let best = -1, bd = 4;
  A.secs.forEach((sc, i) => { if (wkRun.hp[i] <= 0) return; const d = x < sc.x0 ? sc.x0 - x : x > sc.x0 + sc.w ? x - sc.x0 - sc.w : 0; if (d < bd) { bd = d; best = i; } });
  return best;
}
let wkTab = 'week'; // the Weekly panel: this week's wreck and its medals, or your records
function drawWeekly() {
  const st = E.weekState(S), w = E.weekWreck(st.wk), mod = E.WMOD[w.mod], K = E.D.weekly, P = K.pay, inc = E.incomes(S);
  const tabs = `<div class="btns wktabs"><button data-wktab="week" class="${wkTab === 'week' ? 'on' : ''}">This week</button><button data-wktab="rec" class="${wkTab === 'rec' ? 'on' : ''}">Records</button></div>`;
  const date = wk => new Date(E.weekStart(wk)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const medalTag = m => (m ? ` · <b style="color:${MEDAL_C[m]}">${K.medals[m]}</b>` : '');
  if (wkTab === 'rec') {
    const past = S.weekLog || [], best = S.bestWeek;
    return tabs + '<h3>Best ever</h3>' + (best ? `<div class="row">${iconImg('spr:medal')}<span><b>${best.sec.toFixed(2)} s</b><small>${esc(E.weekWreck(best.wk).n)}, the week of ${date(best.wk)}</small></span></div>` : '<p class="note">No clears yet.</p>') +
      '<h3>This week</h3>' + `<div class="row">${iconImg('spr:medal')}<span><b>${st.best ? st.best.toFixed(2) + ' s' : 'Not cleared yet'}${medalTag(st.medal)}</b><small>${esc(w.n)} · ${st.runs} run${st.runs === 1 ? '' : 's'}</small></span></div>` +
      '<h3>Past weeks</h3>' + (past.length ? past.map(x => `<div class="row">${iconImg('spr:medal')}<span><b>${x.best.toFixed(2)} s${medalTag(x.medal)}</b><small>${esc(x.n)}, the week of ${date(x.wk)}</small></span></div>`).join('') : '<p class="note">Your best time each week shows up here.</p>');
  }
  const first = payText({ credits: Math.max(100, inc.credits * P.first.credits), parts: Math.max(1, Math.round(P.first.parts * (1 + S.reached) * E.partsMult(S))) });
  const pb = payText({ credits: Math.max(100, inc.credits * P.pb.credits) });
  const how = (ico, n, d) => `<div class="row">${iconImg(ico)}<span><b>${n}</b><small>${d}</small></span></div>`;
  const medalRow = k => `<div class="row ${st.medal >= k ? '' : 'myst'}">${iconImg('spr:medal')}<span><b style="color:${MEDAL_C[k]}">${K.medals[k]}: ${w.par[k]} s or faster${st.medal >= k ? ' ✓' : ''}</b><small>Pays ${payText(P.medal[k])}, once a week.${st.medal >= k ? ' Won this week.' : ''}</small></span></div>`;
  return tabs + `<h3>${esc(w.n)}</h3><p class="note"><b>${esc(mod.n)}.</b> ${esc(mod.d)}</p><p class="note" data-wkleft></p>` +
    '<h3>How it works</h3>' +
    how('spr:glove', 'Tap it apart', 'Tap a section again and again until it breaks off. The clock starts on your first tap and stops when the last section falls. Only your own taps count: research, drones and gear do not help.') +
    how('spr:medal', 'Beat the times', 'Finish under a medal time to win it. Each medal pays once a week; winning a better medal also pays any lower one you had not won yet.') +
    how('spr:star', 'First clear', `Your first clear each week pays ${first}, whatever your time.`) +
    how('spr:graph', 'Beat your best', `Beating your own best time this week pays ${pb}, up to 3 times a week${st.pbPaid ? ` (${Math.min(3, st.pbPaid)} used)` : ''}. Try as often as you like.`) +
    how('spr:chart', 'Same for everyone', 'Every salvager gets the same wreck each week. A new one arrives every week.') +
    '<h3>Medals</h3>' + [3, 2, 1].map(medalRow).join('') +
    `<p class="note">${st.best ? `Your best this week: <b style="color:${MEDAL_C[st.medal]}">${st.best.toFixed(2)} s</b> · ${st.runs} run${st.runs === 1 ? '' : 's'}.` : 'Not cleared yet this week.'}</p>`;
}
function liveWeekly() {
  const l = document.querySelector('#view [data-wkleft]'); if (l) l.textContent = `A new wreck in ${dur((E.weekEnds() - Date.now()) / 1000)}.`;
}
function payText(p) {
  return [p.credits ? fmt(p.credits) + ' credits' : '', p.alloy ? fmt(p.alloy) + ' alloy' : '', p.parts ? fmt(p.parts) + ' rare parts' : '', p.relics ? (p.relics === 1 ? 'a relic' : p.relics + ' relics') : '', p.crates ? (p.crates === 1 ? 'a salvage crate' : p.crates + ' salvage crates') : ''].filter(Boolean).join(' + ');
}
function drawOp() {
  const now = Date.now(), op = S.op, O = E.D.ops;
  const head = '';
  if (E.opReady(S, now)) {
    const h = E.todaysHulk(now);
    return head + `<h3>Today: ${esc(h.n)}</h3><p class="note">${esc(h.d)}</p><button class="big" data-opgo="1">${iconImg('spr:skull')} Start the operation</button>`;
  }
  if (!op) return head;
  const h = E.hulkOf(op), live = E.opLive(op, now), done = E.opDone(op);
  return head + `<h3>${esc(h.n)}${done ? ' · cleared!' : ''}</h3>
    <p class="note">${done ? 'Taken apart. A new one arrives tomorrow.' : live ? `Each tap does <b>${E.tapWork(S)}</b> work. <span id="opLeft"></span>` : 'It drifted away. You kept what each stage paid.'}</p>` +
    O.stages.map((n, i) => {
      const st = i < op.stage ? 'done' : i === op.stage && !done ? 'now' : 'later';
      return `<div class="row ${st === 'later' ? 'myst' : ''}">${iconImg(i === 3 ? 'spr:star' : i === 2 ? 'spr:parts' : 'spr:scrap')}<span><b>${i + 1}. ${n}${st === 'done' ? ' ✓' : ''}</b><small>Pays ${payText(E.stagePay(S, i))}.</small>${st === 'now' ? `<small>${bar(op.work / O.work[i])} <span id="opWork">${Math.floor(op.work)} / ${O.work[i]}</span></small>` : ''}</span></div>`;
    }).join('');
}
function liveOp() {
  const op = S.op; if (!op) return;
  const w = document.getElementById('opWork'); if (w && !E.opDone(op)) { w.textContent = `${Math.floor(op.work)} / ${E.D.ops.work[op.stage]}`; const b = w.parentNode.querySelector('.bar i'); if (b) b.style.width = Math.round(op.work / E.D.ops.work[op.stage] * 100) + '%'; }
  const l = document.getElementById('opLeft'); if (l) l.textContent = `It leaves in ${dur((op.end - Date.now()) / 1000)}.`;
}

// ================= ATTACK HANGAR =================
const fSel = {}; // the fighter tile picked in the build grid
const hTab = { v: 'squad' }; // the Hangar list: the squad, or the squad upgrades
function drawDefense() {
  const d = E.def(S), K = E.D.defense, view = Scene.view();
  if (view !== 'defense' && view !== 'fight') return `<button class="big" data-go-def="1">${iconImg('ftr:dart')} Go into the Attack Hangar</button>
    <p class="note">Tap this button to go into the hangar.</p>`;
  if (view === 'fight') return `<p class="note">Drag anywhere to move your squad; they fire on their own. LEAVE pulls back.</p>`;
  if (!E.defBuilt(S)) return `<p class="note">Raiders have found your stations. Build the <b>Attack Hangar</b> on this station's Station, Outside: it holds fighters you fly yourself. Each station has its own hangar, and the fighters built there are docked there: every station keeps its own squad. Raids come every so often while you play, and beating one pays well. You can also fly practice sorties any time.</p>` +
    `<button class="big" data-hgo="station:outside">${iconImg('mod:hangar')} Station, Outside</button>`;
  const sel = Scene.selected(), bay = sel && sel.bay !== undefined ? sel.bay : null, sq = squadOf();
  // the status box: a raid to fight, or practice
  let html = d.raid
    ? `<div class="dstat raid"><div class="gt">${iconImg('ftr:' + (d.raid.kind === 'aliens' ? 'alien' : 'pirate'))}<span><b>Raid: ${esc(E.RAID[d.raid.kind].n)}</b><small id="raidLeft"></small></span></div><button class="warn" data-dfight="raid">Defend!</button></div>`
    : `<div class="dstat"><div class="gt">${iconImg('ftr:dart')}<span><b>No raid right now</b><small id="pracNote"></small></span></div><button data-dfight="practice">Practice</button></div>`;
  // the switch: squad or upgrades
  html += `<div class="hseg"><button class="${hTab.v === 'squad' ? 'on' : ''}" data-htab="squad">Squad</button><button class="${hTab.v === 'up' ? 'on' : ''}" data-htab="up">Upgrades</button></div>`;
  if (hTab.v === 'up') {
    html += `<h3>Squad upgrades · every fighter at this station</h3>` + E.D.defense.tech.map(T => {
      const lv = E.techLv(S, T.id), top = lv >= T.max;
      return rowHtml(top ? 'disabled' : `data-tech="${T.id}"`, T.ico, `${T.n} · ${lv}/${T.max}`, esc(T.d), top ? '<span class="cost">Top</span>' : `<span class="cost">${costHtml(E.techCost(S, T.id))}</span>`);
    }).join('');
    return html + `<p class="note">These upgrades belong to this station's hangar.</p>`;
  }
  // an empty bay picked: the fighters to build, as tiles (tap one to see it, tap it again to build it)
  if (bay !== null && !d.fighters[bay]) {
    const list = K.fighters, i = list.findIndex(T => T.id === fSel.t), after = i < 0 ? -1 : Math.min(list.length - 1, Math.floor(i / 4) * 4 + 3);
    const detail = T => {
      const open = E.fighterOpen(S, T.id), c = E.fighterCost(S, T.id);
      return `<div class="sdetail">${iconImg('ftr:' + T.id)}<div><b>${esc(T.n)}</b><p>${esc(T.d)} Hit points ${T.hp}, speed ${T.spd}.${open ? ' Tap the tile again, or the button, to build it.' : ` Needs the Attack Hangar at level ${T.hl} (Station, Outside).`}</p>${open ? `<div class="btns"><button data-dbuild="${T.id}">Build · <span data-dcost="ftr"></span></button></div>` : ''}</div></div>`;
    };
    html += `<h3>Bay ${bay + 1} · build a fighter</h3><div class="tiles">` + list.map((T, j) => {
      const open = E.fighterOpen(S, T.id);
      return `<button class="tile ${open ? '' : 'lock'} ${fSel.t === T.id ? 'sel' : ''}" data-ftile="${T.id}">${iconImg(open ? 'ftr:' + T.id : 'spr:lock')}<b>${esc(T.n.split(' ')[0])}</b><small>${open ? costHtml(E.fighterCost(S, T.id)) : 'Hangar ' + T.hl}</small></button>` + (j === after ? detail(list[i]) : '');
    }).join('') + '</div>';
  }
  // the squad: short rows; the picked one opens its options right under it
  html += `<h3>Squad · ${sq.length} ready</h3>`;
  html += d.fighters.length ? d.fighters.map((x, i) => {
    const lead = d.lead === x.id || (sq[0] && sq[0].id === x.id), down = !E.fighterReady(x), open = bay === i;
    const tag = down ? `<i class="no" data-repair="${x.id}">Repair</i>` : x.home ? '<i class="mute">Home</i>' : lead ? '<i class="gold">Lead</i>' : '<i>Wingman</i>';
    let h = `<button class="row crew mini ${open ? 'titled' : ''}" data-dsel="${i}">${iconImg('ftr:' + x.t)}<span><b>${esc(x.n)}</b> <small>${esc(E.FT[x.t].n)} · level ${x.lv} · ${x.kills} kill${x.kills === 1 ? '' : 's'}</small></span><span class="tags">${tag}</span></button>`;
    if (open) {
      const st = E.fighterStats(x, S), cap = E.fighterCap(S);
      h += `<div class="sdetail ddrop"><div><p>Hit points ${fmt(st.hp)}, damage ${st.dmg.toFixed(1)}${st.miss ? `, missiles ${st.miss[0].toFixed(1)}` : ''}. ${down ? 'Being repaired.' : x.home ? 'Staying home: it sits out fights.' : lead ? 'You fly this one.' : 'Flies as your wingman.'}</p>` +
        `<div class="btns">${x.lv < cap ? `<button data-dup="${x.id}">Upgrade to ${x.lv + 1} · <span data-dcost="up"></span></button>` : `<span class="note">${cap < K.hangar.cap[K.hangar.max - 1] ? `Level ${cap} is the most this hangar trains.` : 'Top level.'}</span>`}` +
        `${!lead ? `<button data-dlead="${x.id}">Fly this one</button>` : ''}<button data-dhome="${x.id}">${x.home ? 'Back in the squad' : 'Stay home'}</button><button data-dscrap="${x.id}" class="warn">Scrap</button></div></div></div>`;
    }
    return h;
  }).join('') : '<p class="note">No fighters yet. Tap an empty bay in the picture to build one.</p>';
  html += `<p class="note">Attack Hangar level ${E.gLv(S, 'hangar')}: ${d.bays} bay${d.bays > 1 ? 's' : ''}, fighters up to level ${E.fighterCap(S)}. Point Defense level ${E.gLv(S, 'turret')}, Shield Generator level ${E.gLv(S, 'shield')}: build them up on Station, Outside. Raids won: ${d.wins}. Each two wins, raids get a little tougher (and pay the same share of a bigger income). A won raid pays about ${Math.round(K.pay.sec / 60)} minutes of income, alloy, rare parts and maybe a relic.</p>`;
  return html;
}
function liveDefense() {
  const d = E.def(S); if (!d) return;
  const sel = Scene.selected(), f = sel && sel.bay !== undefined ? d.fighters[sel.bay] : null;
  document.querySelectorAll('#view [data-dcost]').forEach(el => {
    const k = el.dataset.dcost, btn = el.closest('button');
    if (!btn) return; const c = k === 'ftr' ? E.fighterCost(S, btn.dataset.dbuild) : E.upCost(S, f); if (!c) return;
    el.innerHTML = costHtml(c); ok(btn, E.canPay(S, c) && (k !== 'ftr' || d.fighters.length < d.bays));
  });
  document.querySelectorAll('#view [data-repair]').forEach(el => { const x = E.fighter(S, +el.dataset.repair); if (x) el.textContent = E.fighterReady(x) ? 'Ready' : `Repair ${dur((x.down - Date.now()) / 1000)}`; });
  const rl = document.getElementById('raidLeft'); if (rl && d.raid) rl.textContent = `They leave in ${dur((d.raid.until - Date.now()) / 1000)}.`;
  document.querySelectorAll('#view [data-tech]').forEach(el => { const c = E.techCost(S, el.dataset.tech); el.querySelector('.cost').innerHTML = costHtml(c); ok(el, E.canPay(S, c)); });
  const pn = document.getElementById('pracNote'); if (pn) pn.textContent = Date.now() >= d.practiceAt ? 'A practice fight pays a quarter of a raid.' : `Practice pays again in ${dur((d.practiceAt - Date.now()) / 1000)} (you can still fly).`;
}

// the menu: main tabs and their sub screens. `open` says whether a sub screen is shown yet.
// ================= HOME =================
// the main screen: the station in space (a taller picture on a phone) and, under it, the goal you're working towards,
// what's ready to do in the other menus, and what's going on right now
function homeGoal() {
  const fr = Math.min(S.reached - 1, E.LAST), tgt = S.reached > E.LAST ? 'a warp to a new galaxy' : E.D.planets[S.reached].n;
  if (E.canTravel(S)) { const nx = E.D.planets[S.reached]; return { ico: 'planet:' + S.reached, t: `Fly to ${nx.n}`, d: `The Jump Drive is ready. ${esc(nx.d)}`, f: 1, b: [['data-hgo="colony:map"', 'Planets, Travel']] }; }
  if (E.canWarpBase(S) && !E.gateReady(S)) return { ico: 'mod:gate', t: 'Finish the Rift Gate', d: `Every planet of ${esc(E.galaxyName(S.galaxy))} is reached. The Rift Gate on the ${esc(planetName(E.LAST))} station opens the way into the next universe: ${E.riftLv(S, 'gate')} of 5 stages built.`, f: E.riftLv(S, 'gate') / 5, b: [['data-hgo="station:outside"', 'Station, Outside']] };
  if (E.canWarp(S)) return { ico: 'spr:chart', t: 'Warp to a new galaxy', d: `Every planet of ${esc(E.galaxyName(S.galaxy))} is reached. A warp now gives ${fmt(E.chartsPotential(S))} star charts; staying longer earns more.`, f: 1, b: [['data-hgo="colony:map"', 'Planets, Travel']] };
  if (S.at !== fr) return { ico: 'planet:' + fr, t: `Build the Jump Drive at ${E.D.planets[fr].n}`, d: `It opens the way to ${esc(tgt)}. You are at ${esc(planetName())} now.`, f: 0, b: [[`data-go="${fr}"`, 'Fly back there']] };
  if (!E.moduleUnlocked(S, 'drive')) {
    const need = E.M.drive.unlock * E.pRate(S.at) * E.galCost(S), have = E.P(S).scrapAll;
    return { ico: 'mod:drive', t: 'Find the Jump Drive', d: `It opens the way to ${esc(tgt)}. Its slot on the station opens after <b>${fmt(need)}</b> scrap earned here: <b>${fmt(Math.max(0, need - have))}</b> to go.`, f: have / need, b: [] };
  }
  const cost = E.moduleCost(S, 'drive', 0), f = Math.min(...Object.entries(cost).map(([r, v]) => E.wallet(S, r) / v));
  return { ico: 'mod:drive', t: 'Build the Jump Drive', d: `It opens the way to ${esc(tgt)}. It costs ${costHtml(cost)}.`, f, b: f >= 1 ? [['data-hgo="station:outside"', 'Station, Outside']] : [] };
}
const READY = {
  'colony:map': ['spr:chart', 'You can travel on', 'Planets, Travel'],
  'fleet:exps': ['spr:rocket', 'Ships to send out, or ships home', 'Fleet, Expeditions'],
  'colony:galaxy': ['site:yard', "Rusk has a free ship for you", 'Planets, Galaxy'],
  'trade:contracts': ['spr:paper', 'A contract is ready to hand in', 'Trade, Contracts'],
  'trade:routes': ['col:hub', 'A Freight Port has a free route', 'Trade, Routes'],
  'trade:daily': ['spr:calendar', 'A daily goal is done', 'Trade, Daily'],
  'station:outside': ['mod:solar', 'A station part you can build', 'Station, Outside'],
  'yard:ups': ['spr:wrench', 'An upgrade you can afford', 'Yard, Upgrades'],
  'yard:research': ['spr:flask', 'Research you can afford', 'Yard, Research'],
  'yard:workshop': ['spr:forge', 'A free bench to craft on', 'Yard, Workshop'],
  'station:inside': ['room:reactor', 'Room for a new room', 'Station, Inside'],
  'station:crew': ['spr:person', 'Crew to hire, a crew story, or a full toy box', 'Station, Crew'],
  'colony:town': ['col:dome', 'Something to do in a town', 'Planets, Town'],
  'trade:market': ['spr:crate', 'Goods to sell', 'Trade, Market'],
  'fleet:op': ['spr:skull', 'A salvage operation is ready', 'Fleet, Operation'],
  'fleet:weekly': ['spr:medal', "This week's wreck is waiting", 'Fleet, Weekly'],
};
function homeReady() {
  const can = readyNow(), keys = Object.keys(READY).filter(k => can[k]);
  return keys.length ? keys.map(k => rowHtml(`data-hgo="${k}"`, READY[k][0], READY[k][1], READY[k][2], '<span class="cost">Go</span>')).join('')
    : '<p class="note">Nothing waiting. Keep cutting: buy drones (Yard) and build the station (Station).</p>';
}
function homeNow() {
  const now = Date.now(), pl = E.P(S), sh = pl.ship, line = (ico, a, b) => `${iconImg(ico)}<span>${a}</span><span>${b}</span>`;
  let h = '';
  if (sh) { const left = sh.secs.filter(x => x.hp > 0).length; h += line('spr:scrap', `Cutting: <b>${esc(E.shipName(sh))}</b>`, `${left}/${sh.secs.length} left`); }
  const dr = E.D.helpers.reduce((t, x) => t + E.own(S, x.id), 0); h += line('spr:drone', `Drones at ${esc(planetName())}`, `<b>${dr}</b>`);
  if (S.feat.expeditions) {
    const home = S.exps.filter(e => now >= e.end).length, out = S.exps.length - home, soon = S.exps.filter(e => now < e.end).sort((a, b) => a.end - b.end)[0];
    h += line('spr:rocket', 'Expeditions', home ? `<b>${home} home!</b>` : out ? `${out} out · next ${dur((soon.end - now) / 1000)}` : 'none out');
  }
  if (S.feat.workshop) { const n = E.benches(S), soon = S.crafting.slice().sort((a, b) => a.end - b.end)[0]; h += line('spr:forge', 'Workshop benches', `${S.crafting.length}/${n} busy${soon ? ' · next ' + dur((soon.end - now) / 1000) : ''}`); }
  if (S.feat.daily) { const g = S.daily.goals; h += line('spr:calendar', 'Daily goals', `${g.filter(x => x.done).length}/${g.length} done`); }
  if (S.feat.contracts) h += line('spr:paper', 'Contracts', `${S.contracts.length} open`);
  if (S.feat.crew) h += line('spr:person', 'Crew here', `${E.crewHere(S).length}/${E.beds(S)}`);
  return h;
}
function drawHome() {
  return rowHtml('data-hgo="log"', 'spr:medal', 'Log', 'Relics, codex and achievements, guide, settings and save', '<span class="cost">Open</span>') +
    `<div class="goal"><div id="hgoal"></div><div class="btns" id="hgoalB"></div></div>
    <h3>Ready now</h3><div id="hready"></div>
    <h3>Right now</h3><div class="now" id="hnow"></div>`;
}
function liveHome() {
  const g = homeGoal(), set = (id, html) => { const el = $(id); if (el && el._h !== html) { el._h = html; el.innerHTML = html; } }; // only when it changed, so a button isn't swapped under a finger
  set('hgoal', `<div class="gt">${iconImg(g.ico)}<span><small style="margin:0">Goal</small><b>${esc(g.t)}</b></span></div><small>${g.d}</small>${g.f < 1 ? bar(g.f, 'gold') : ''}`);
  set('hgoalB', g.b.map(([a, t]) => `<button ${a}>${t}</button>`).join(''));
  set('hready', homeReady());
  set('hnow', homeNow());
}

const SCREENS = {
  home: [['main', 'Home', drawHome, liveHome]],
  yard: [['drones', 'Drones', drawDrones, liveDrones], ['ups', 'Upgrades', drawUps, liveUps], ['research', 'Research', drawLab, liveLab, s => s.feat.lab], ['workshop', 'Workshop', drawWorkshop, liveWorkshop, s => s.feat.workshop]],
  station: [['outside', 'Outside', drawMods, liveMods], ['inside', 'Inside', drawInside, liveInside, s => s.feat.interior], ['crew', 'Crew', s2 => drawCrew() + storyLog(), liveCrew, s => s.feat.crew || s.feat.mascot], ['style', 'Style', drawStyle, liveStyle, s => s.feat.interior], ['defense', 'Hangar', drawDefense, liveDefense, s => s.feat.defense]],
  colony: [['galaxy', 'Galaxy', drawGalaxy, liveGalaxy, s => s.reached > 1 || !!s.feat.colony || !!s.feat.expeditions], ['map', 'Travel', drawMap, liveMap, s => s.reached > 1 || E.canTravel(s) || s.warps > 0 || E.moduleUnlocked(s, 'drive', 0)], ['town', 'Town', drawColony, liveColony, s => s.feat.colony], ['trade', 'Goods', drawTrade, liveTrade, s => s.feat.freight]],
  fleet: [['exps', 'Expeditions', drawExps, liveExps, s => s.feat.expeditions], ['yard', 'Shipyard', drawYard, liveYard, s => s.feat.shipwright], ['op', 'Operation', drawOp, liveOp, s => s.feat.ops], ['weekly', 'Weekly', drawWeekly, liveWeekly, s => s.feat.weekly]],
  trade: [['contracts', 'Contracts', drawContracts, liveContracts, s => s.feat.contracts], ['daily', 'Daily', drawDaily, liveDaily, s => s.feat.daily], ['market', 'Market', drawMarket, liveMarket, s => s.feat.market], ['factions', 'Factions', drawFactions, null, s => s.feat.contracts], ['routes', 'Routes', drawRoutes, liveTrade, s => s.feat.freight]],
  log: [['relics', 'Relics', drawRelics, null, s => s.feat.museum], ['codex', 'Codex', drawCodex, null], ['guide', 'Guide', drawGuide, null], ['stats', 'Settings', drawStats, null]],
};
