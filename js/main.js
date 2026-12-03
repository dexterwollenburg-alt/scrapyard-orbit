// Scrapyard Orbit - the game: loop, cutting ships, pods, buying, and the lists under the scene.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3)), v = n / 1000 ** e;
  return e >= SUF.length - 1 && v >= 1000 ? n.toExponential(2) : (v < 100 ? v.toFixed(v < 10 ? 2 : 1) : Math.floor(v)) + SUF[e];
}
const RES = { scrap: 'scrap', credits: 'credits', alloy: 'alloy', parts: 'parts' };
const costHtml = cost => Object.entries(cost).map(([r, v]) => `<span class="${E.wallet(S, r) >= v ? '' : 'no'}">${fmt(v)} ${RES[r]}</span>`).join(' + ');
const planetName = (p = S.at) => E.D.planets[p].n;

let S = Save.load() || E.fresh();
let bulk = '1', tab = 'drones', dirty = true, podTimer = 0, autoAcc = 0, cutAcc = 0;

// ---------- offline progress: every station kept working ----------
(function away() {
  const sec = (Date.now() - S.last) / 1000;
  if (sec < 60 || !E.totalPerSec(S)) return;
  const cap = (S.perks.offline ? 12 : E.D.start.offlineHours) * 3600, rate = S.perks.offline ? 1 : E.D.start.offlineRate;
  const used = Math.min(sec, cap), before = { scrap: S.planets.reduce((t, p) => t + p.scrap, 0), credits: S.credits, alloy: S.alloy };
  S.buffs = [];
  S.planets.forEach((_, p) => E.gain(S, E.scrapPerSec(S, p) * used * rate, p));
  const kept = S.planets.reduce((t, p) => t + p.scrap, 0) - before.scrap;
  const h = Math.floor(used / 3600), m = Math.floor(used / 60) % 60;
  setTimeout(() => modal(`<h2>Welcome back</h2><p>Your drones kept working for ${h ? h + 'h ' : ''}${m}m${rate < 1 ? ' at half speed' : ''}${S.planets.length > 1 ? ` at all ${S.planets.length} stations` : ''}.</p>
    <p>${iconImg('spr:scrap')} +${fmt(kept)} kept scrap<br>${iconImg('spr:credits')} +${fmt(S.credits - before.credits)} credits${S.alloy > before.alloy ? `<br>${iconImg('spr:alloy')} +${fmt(S.alloy - before.alloy)} alloy` : ''}</p>`), 300);
})();

// ---------- toasts and modal ----------
function toast(html, ico) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = (ico ? iconImg(ico) : '') + `<span>${html}</span>`;
  $('toasts').appendChild(el); setTimeout(() => el.remove(), 3600);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
}
function modal(html, ok = 'OK', onOk = null, cancel = null) {
  $('mBody').innerHTML = html; $('mOk').textContent = ok; $('modal').hidden = false;
  const old = $('mNo'); if (old) old.remove();
  if (cancel) { const b = document.createElement('button'); b.id = 'mNo'; b.className = 'btn2'; b.textContent = cancel; b.style.cssText = 'width:100%;margin-top:8px;padding:8px;background:none;border:2px solid #3b4252'; b.onclick = () => { $('modal').hidden = true; }; $('mOk').after(b); }
  $('mOk').onclick = () => { $('modal').hidden = true; onOk && onOk(); };
}

// ---------- the ship ----------
const ensureShip = () => { if (!E.P(S).ship) E.newShip(S); };
function cutSection(i, x, y, tapped) {
  const sh = E.P(S).ship; if (!sh || !sh.secs[i] || sh.secs[i].hp <= 0) return;
  if (tapped) {
    const amt = E.tapPower(S);
    E.gain(S, amt); S.tapsEver++;
    if (x !== undefined) Scene.tapFx(x, y, fmt(amt));
    Scene.pick(i);
  }
  const cls = sh.cls, r = E.cut(S, i);
  if (!r || !r.broke) return;
  const bits = [];
  if (r.scrap) bits.push(fmt(r.scrap));
  if (r.credits) bits.push(fmt(r.credits) + ' CR');
  if (r.alloy) bits.push(fmt(r.alloy) + ' AL');
  if (r.parts) bits.push(r.parts + ' PARTS');
  Scene.sectionFx(i, '+' + bits.join(' '), r.parts ? '#c58bff' : r.credits ? '#ffd34d' : r.alloy ? '#7fd8ff' : '#a6f06a');
  if (r.parts && S.partsEver === r.parts) toast(`Rare parts! Spend them on research in the <b>Lab</b>.`, 'spr:parts');
  if (r.done) {
    Scene.shipDoneFx('+' + fmt(r.bonus));
    const C = E.D.ships[cls];
    if (S.classDone[C.id] === 1 && cls) toast(`First <b>${esc(C.n)}</b> scrapped! Bigger ships pay more.`, 'ship:' + C.id);
    else if (S.shipsEver === 1) toast('Ship scrapped! Bonus scrap. Another one is drifting in.', 'spr:scrap');
    ensureShip(); dirty = true;
  }
}
function randomLiveSection() {
  const sh = E.P(S).ship; if (!sh) return -1;
  const live = sh.secs.map((s, i) => (s.hp > 0 ? i : -1)).filter(i => i >= 0);
  const p = Scene.picked(); if (live.includes(p)) return p;
  return live.length ? live[Math.floor(Math.random() * live.length)] : -1;
}

// ---------- pods ----------
function catchPod(kind) {
  const d = E.D.derelicts.find(x => x.id === kind), pay = E.podPay(S), now = Date.now();
  S.pods++;
  if (kind === 'cargo') { const c = Math.max(25, 60 * E.flows(S).credits) * pay; S.credits += c; S.credAll += c; Scene.float('+' + fmt(c), 80, 30, '#ffd34d'); toast(`${d.n}: +${fmt(c)} credits`, 'spr:pod'); }
  else { S.buffs.push({ [d.mult ? 'mult' : 'tap']: d.mult || d.tap, until: now + d.time * 1000 * pay, n: d.n }); toast(`${d.n}! ${d.d}`, 'spr:pod'); }
  dirty = true;
}
function pickPod() {
  const tot = E.D.derelicts.reduce((t, d) => t + d.w, 0); let r = Math.random() * tot;
  return E.D.derelicts.find(d => (r -= d.w) < 0).id;
}

Scene.init($('scene'), { onTap: (x, y, i) => cutSection(i, x, y, true), onPod: catchPod });
ensureShip();

// ---------- buying ----------
function buyHelper(id) {
  const o = E.own(S, id), n = bulk === 'max' ? Math.max(1, E.maxBuy(S, id, o, S.credits)) : +bulk, c = E.helperCost(S, id, o, n);
  if (S.credits < c) return;
  S.credits -= c; E.P(S).own[id] = o + n;
  if (!o) toast(`${E.H[id].n} joins the ${esc(planetName())} station`, 'spr:' + id);
  dirty = true;
}
function buyUpgrade(id) { const u = E.U[id]; if (!E.upgradeOpen(S, u) || S.credits < u.cost) return; S.credits -= u.cost; S.ups[id] = 1; dirty = true; }
function buildModule(id) {
  const l = E.lv(S, id), m = E.M[id]; if (l >= m.max || !E.moduleUnlocked(S, id)) return;
  const c = E.moduleCost(S, id, l); if (!E.canPay(S, c)) return;
  E.pay(S, c); E.P(S).mods[id] = l + 1; dirty = true;
  toast(l ? `${m.n} upgraded to level ${l + 1}` : `${m.n} bolted onto the station!`, 'mod:' + id);
  if (id === 'drive' && !l) toast(S.at === E.LAST ? 'Jump Drive online. You can warp to a new galaxy: see the <b>Map</b>.' : `Jump Drive online. ${esc(planetName(S.at + 1))} is in reach: see the <b>Map</b>.`, 'spr:chart');
}
function buyResearch(id) {
  const r = E.R[id]; if (!E.researchOpen(S, r) || S.parts < r.cost) return;
  S.parts -= r.cost; S.research[id] = 1; dirty = true;
  toast(`Research done: <b>${esc(r.n)}</b>`, 'spr:flask');
}
function buyPerk(id) { const p = E.D.perks.find(x => x.id === id); if (S.perks[id] || S.charts < p.cost) return; S.charts -= p.cost; S.perks[id] = 1; dirty = true; }
function goTo(p) {
  if (p === S.at || p >= S.reached) return;
  S.at = p; afterMove();
  toast(`Back at <b>${esc(planetName())}</b>.`, 'planet:' + p);
}
function travel() {
  if (!E.canTravel(S)) return;
  const next = E.D.planets[S.reached];
  modal(`<h2>Fly to ${esc(next.n)}?</h2><p>${esc(next.d)}</p><p>You build a new station there from nothing. <b>${esc(planetName())}</b> keeps its station: its drones keep earning while you're away, and you can fly back any time.</p><p class="note">${esc(next.bt)}. Bigger ships drift in out there.</p>`,
    'Fly!', () => { E.travelNew(S); afterMove(); Save.store(S); toast(`Welcome to <b>${esc(planetName())}</b>. Time to build a new station.`, 'planet:' + S.at); }, 'Not yet');
}
function doWarp() {
  const g = E.chartsFor(S); if (g < 1) return;
  modal(`<h2>Warp to a new galaxy?</h2><p>You leave <b>${esc(E.galaxyName(S.galaxy))}</b> behind: every station, drone, upgrade, research, credit, alloy and part.</p><p>You keep achievements, perks and star charts, and gain <b>${g} star chart${g > 1 ? 's' : ''}</b> (each +${Math.round((S.perks.charts ? 0.08 : E.D.jump.chartBonus) * 100)}% to all drones, and spendable on perks). Rare parts come faster in every galaxy after the first.</p>`,
    'Warp!', () => { S = E.warp(S); afterMove(); seenUnlock.clear(); Save.store(S); toast(`Warp complete. Welcome to <b>${esc(E.galaxyName(S.galaxy))}</b>.`, 'spr:chart'); }, 'Not yet');
}
function afterMove() { Scene.clearPod(); podTimer = 0; ensureShip(); syncShare(); dirty = true; }

// ---------- lists ----------
function rowHtml(attrs, ico, name, desc, right, extra = '') {
  return `<button class="row" ${attrs}>${iconImg(ico)}<span><b>${esc(name)}</b><small>${desc}</small>${extra}</span><span class="r">${right}</span></button>`;
}
function drawDrones() {
  const list = E.D.helpers, firstLocked = list.findIndex((h, i) => !E.own(S, h.id) && i > 0 && !E.own(S, list[i - 1].id));
  $('drones').innerHTML = (S.reached > 1 ? `<p class="note">Drones for the <b>${esc(planetName())}</b> station.</p>` : '') + list.map((h, i) => {
    if (firstLocked >= 0 && i > firstLocked) return '';
    if (i === firstLocked) return `<div class="row myst">${iconImg('spr:lock')}<span><b>Unknown signal…</b><small>Buy a ${esc(list[i - 1].n)} first</small></span><span></span></div>`;
    return rowHtml(`data-h="${h.id}"`, 'spr:' + h.id, h.n, esc(h.d), `<span class="own">${E.own(S, h.id)}</span><span class="cost"></span>`, '<small class="rt"></small>');
  }).join('');
}
function openUps() { return E.D.upgrades.filter(u => E.upgradeOpen(S, u)).sort((a, b) => a.cost - b.cost); }
function upIcon(u) { return u.kind === 'helper' ? `spr:${u.target}:${u.tier}` : u.kind === 'tap' ? (u.tier ? 'spr:torch:' + u.tier : 'spr:glove:0') : 'spr:press:' + u.tier; }
function drawUps() {
  const open = openUps(), got = E.D.upgrades.filter(u => S.ups[u.id]).length;
  $('ups').innerHTML = (open.length ? open.map(u => rowHtml(`data-u="${u.id}"`, upIcon(u), u.n, esc(u.d), `<span class="cost">${fmt(u.cost)} cr</span>`)).join('')
    : '<p class="note">No upgrades right now. Buy more drones and keep cutting to find new ones.</p>') + `<p class="note">${got} of ${E.D.upgrades.length} upgrades owned. Upgrades help every station.</p>`;
}
function drawMods() {
  let shownLocked = false;
  const pl = E.D.planets[S.at];
  $('mods').innerHTML = `<p class="note">The <b>${esc(pl.n)}</b> station. ${S.at ? esc(pl.bt) + '. ' : ''}Modules bolt onto fixed slots. Build them with this station's kept scrap: lower the sell slider to keep more.</p>` + E.D.modules.map(m => {
    const l = E.lv(S, m.id);
    if (!E.moduleUnlocked(S, m.id)) {
      if (shownLocked) return ''; shownLocked = true;
      return `<div class="row myst">${iconImg('spr:lock')}<span><b>Empty slot</b><small>Salvage ${fmt(m.unlock * E.pRate(S.at))} scrap at this station to unlock (${fmt(E.P(S).scrapAll)} so far)</small></span><span></span></div>`;
    }
    const lv = `<span class="lvl">${Array.from({ length: m.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
    if (l >= m.max) return `<div class="row done">${iconImg('mod:' + m.id)}<span><b>${esc(m.n)}</b><small>${esc(m.fx)}</small>${lv}</span><span class="r">MAX</span></div>`;
    return rowHtml(`data-m="${m.id}"`, 'mod:' + m.id, m.n + (l ? '' : ' (new!)'), esc(l ? m.fx : m.d + ' ' + m.fx), '', lv + '<small class="cost mcost"></small>');
  }).join('');
}
function drawLab() {
  const done = Object.keys(S.research).length;
  const brs = [...new Set(E.D.research.map(r => r.br))];
  $('lab').innerHTML = `<p class="note">Research uses ${iconImg('spr:parts')} rare parts. Cut reactors and bridges off big ships to find them. Each branch is bought in order. Research helps every station, and resets when you warp.</p>
    <p>${iconImg('spr:parts')} <b>${fmt(S.parts)}</b> rare parts · ${done} of ${E.D.research.length} done</p>` +
    brs.map(br => `<h3>${esc(br)}</h3><div class="tree">` + E.D.research.filter(r => r.br === br).map((r, k) => {
      const got = S.research[r.id], open = E.researchOpen(S, r);
      const tier = `<span class="tier">${'I'.repeat(k + 1).replace('IIII', 'IV')}</span>`;
      if (got) return `<div class="row done">${iconImg('spr:flask')}<span><b>${esc(r.n)}</b><small>${esc(r.d)}</small></span><span class="r">DONE</span></div>`;
      if (!open) return `<div class="row myst">${iconImg('spr:lock')}<span><b>${esc(r.n)}</b><small>${esc(r.d)}</small></span><span class="r"><span class="cost no">${r.cost} parts</span></span></div>`;
      return rowHtml(`data-r="${r.id}"`, 'spr:flask', r.n, esc(r.d), `<span class="cost">${r.cost} parts</span>`, tier);
    }).join('') + '</div>').join('');
}
function drawMap() {
  const rows = E.D.planets.map((pl, i) => {
    if (i === S.at) return `<div class="row here">${iconImg('planet:' + i)}<span><b>${esc(pl.n)} · you are here</b><small>${esc(pl.d)}${i ? ' ' + esc(pl.bt) + '.' : ''}</small><small class="pr" data-pr="${i}"></small></span><span class="r">HERE</span></div>`;
    if (i < S.reached) return rowHtml(`data-go="${i}"`, 'planet:' + i, pl.n, esc(pl.d) + (i ? ' ' + esc(pl.bt) + '.' : ''), '<span class="cost">Fly</span>', `<small class="pr" data-pr="${i}"></small>`);
    if (i === S.reached && E.canTravel(S)) return rowHtml('data-travel="1"', 'planet:' + i, pl.n + ' (new!)', esc(pl.d) + ' ' + esc(pl.bt) + '.', '<span class="cost">Fly</span>');
    if (i === S.reached) return `<div class="row myst">${iconImg('spr:lock')}<span><b>${esc(pl.n)}</b><small>Build the Jump Drive at ${esc(E.D.planets[i - 1].n)} to fly here.</small></span><span></span></div>`;
    return '';
  }).join('');
  const g = E.chartsPotential(S), can = E.canWarp(S);
  const warpTxt = can ? (g >= 1 ? `Warp for ${g} chart${g > 1 ? 's' : ''}` : `Need ${fmt(10 ** E.D.jump.chartFrom)} scrap this galaxy`)
    : `Build the Jump Drive at ${esc(E.D.planets[E.LAST].n)}`;
  $('map').innerHTML = `<h3>${esc(E.galaxyName(S.galaxy))}</h3>
    <p class="note">Each planet keeps its own station, and every station keeps earning while you're elsewhere. Build a Jump Drive to open the route to the next planet.</p>${rows}
    <h3>Warp</h3>
    <p class="note">From ${esc(E.D.planets[E.LAST].n)}'s Jump Drive you can warp to a new galaxy. You start again from one station, but earn star charts from the scrap salvaged in this galaxy (more scrap, more charts). Each chart gives every drone +${Math.round((S.perks.charts ? 0.08 : E.D.jump.chartBonus) * 100)}% for good.</p>
    <p>${iconImg('spr:chart')} You have <b>${S.charts}</b> chart${S.charts === 1 ? '' : 's'} (+${Math.round(S.charts * (S.perks.charts ? 8 : 5))}% drones).${S.galaxyScrap ? ` Warping now would give <b>${g}</b>.` : ''}</p>
    <button class="big" id="warpBtn" ${can && g >= 1 ? '' : 'disabled'}>${warpTxt}</button>
    ${S.chartsEver || can ? '<h3>Perks (spend charts)</h3>' + E.D.perks.map(p => S.perks[p.id] ? `<div class="row done">${iconImg('spr:star')}<span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span><span class="r">OWNED</span></div>`
    : rowHtml(`data-p="${p.id}"`, 'spr:star', p.n, esc(p.d), `<span class="cost">${p.cost} charts</span>`)).join('') : ''}`;
}
function drawLog() {
  const n = Object.keys(S.ach).length, cls = E.D.ships.filter(c => S.classDone[c.id]).map(c => `${c.n} ${S.classDone[c.id]}`).join(' · ');
  $('log').innerHTML = `<h3>Achievements ${n} / ${E.ACH.length} (+${n}% drones)</h3><div class="ach">` +
    E.ACH.map(a => `<div class="${S.ach[a.id] ? '' : 'no'}" title="${esc(a.n + ': ' + a.d)}">${iconImg(a.icon || 'spr:medal')}</div>`).join('') + `</div>
    <h3>Stats</h3><p class="note">Scrap salvaged in all: ${fmt(S.scrapEver)}<br>This galaxy: ${fmt(S.galaxyScrap)}<br>Taps: ${fmt(S.tapsEver)} · Ships scrapped: ${fmt(S.shipsEver)} · Sections cut: ${fmt(S.sectionsEver)}<br>${cls ? 'By class: ' + cls + '<br>' : ''}Rare parts found: ${fmt(S.partsEver)} · Pods caught: ${S.pods} · Warps: ${S.warps}</p>
    <h3>Save</h3><p class="note">The game saves itself every few seconds in this browser. Copy the save code to move it to another device.</p>
    <div class="btns"><button id="bSave">Save now</button><button id="bExport">Copy save code</button><button id="bImport">Load save code</button><button id="bWipe" style="color:#e2453c">Erase save</button></div>
    <textarea id="saveTxt" placeholder="Save code appears here, or paste one to load" hidden></textarea>`;
}

// live numbers in the lists (cheap, a few times a second)
function refresh() {
  const f = E.flows(S), pl = E.P(S);
  $('rScrap').querySelector('b').textContent = fmt(pl.scrap);
  $('rCred').querySelector('b').textContent = fmt(S.credits);
  $('rAlloy').hidden = !S.planets.some((_, p) => E.lv(S, 'foundry', p)) && !S.alloy; $('rAlloy').querySelector('b').textContent = fmt(S.alloy);
  $('rParts').hidden = !S.partsEver && !S.parts; $('rParts').querySelector('b').textContent = fmt(S.parts);
  const other = E.totalPerSec(S) - f.sps;
  $('rate').innerHTML = `<b>${esc(planetName().toUpperCase())}</b><br><b>${fmt(f.sps)}</b> scrap/s${other > 0 ? `<br>+${fmt(other)}/s elsewhere` : ''}<br>tap: <b>${fmt(E.tapPower(S))}</b>`;
  $('sellTxt').textContent = `+${fmt(f.credits)} cr/s · keep ${fmt(f.kept)}/s`;
  $('buffs').innerHTML = S.buffs.map(b => `<div class="buff">${esc(b.n)} ${Math.ceil((b.until - Date.now()) / 1000)}s</div>`).join('');
  const ok = (el, yes) => { el.disabled = !yes; el.classList.toggle('ok', yes); };
  if (tab === 'drones') document.querySelectorAll('#drones [data-h]').forEach(el => {
    const id = el.dataset.h, o = E.own(S, id), n = bulk === 'max' ? Math.max(1, E.maxBuy(S, id, o, S.credits)) : +bulk, c = E.helperCost(S, id, o, n), y = S.credits >= c;
    el.querySelector('.cost').innerHTML = `<span class="${y ? '' : 'no'}">${n > 1 || bulk === 'max' ? 'x' + n + ' ' : ''}${fmt(c)} cr</span>`;
    el.querySelector('.own').textContent = o;
    el.querySelector('.rt').textContent = `${fmt(E.helperRate(S, id))}/s each${o ? ' · ' + fmt(o * E.helperRate(S, id)) + '/s total' : ''}`;
    ok(el, y);
  });
  if (tab === 'ups') document.querySelectorAll('#ups [data-u]').forEach(el => { const y = S.credits >= E.U[el.dataset.u].cost; ok(el, y); el.querySelector('.cost').classList.toggle('no', !y); });
  if (tab === 'station') document.querySelectorAll('#mods [data-m]').forEach(el => { const id = el.dataset.m, c = E.moduleCost(S, id, E.lv(S, id)); el.querySelector('.cost').innerHTML = costHtml(c); ok(el, E.canPay(S, c)); });
  if (tab === 'lab') document.querySelectorAll('#lab [data-r]').forEach(el => { const y = S.parts >= E.R[el.dataset.r].cost; ok(el, y); el.querySelector('.cost').classList.toggle('no', !y); });
  if (tab === 'map') {
    document.querySelectorAll('#map [data-p]').forEach(el => ok(el, S.charts >= E.D.perks.find(p => p.id === el.dataset.p).cost));
    document.querySelectorAll('#map [data-pr]').forEach(el => { const p = +el.dataset.pr; el.textContent = `${fmt(E.scrapPerSec(S, p))} scrap/s · ${fmt(S.planets[p].scrap)} kept`; });
  }
  // tab dots
  const dot = (t, on) => { const d = document.querySelector(`#tabs [data-t="${t}"] .dot`); if (d) d.hidden = !on || tab === t; };
  dot('ups', openUps().some(u => S.credits >= u.cost));
  dot('station', E.D.modules.some(m => E.moduleUnlocked(S, m.id) && E.lv(S, m.id) < m.max && E.canPay(S, E.moduleCost(S, m.id, E.lv(S, m.id)))));
  dot('lab', E.D.research.some(r => E.researchOpen(S, r) && S.parts >= r.cost));
  dot('map', E.canTravel(S) || (E.canWarp(S) && E.chartsPotential(S) >= 1));
  document.querySelector('#tabs [data-t="lab"]').hidden = !(S.partsEver > 0 || S.warps > 0);
  document.querySelector('#tabs [data-t="map"]').hidden = !(S.reached > 1 || E.canTravel(S) || S.warps > 0 || E.moduleUnlocked(S, 'drive', 0));
}

// structure changes (what rows exist) only when something meaningful changed
let structKey = '';
function structure() {
  const pl = E.P(S);
  const key = [tab, bulk, S.at, S.reached, S.galaxy, JSON.stringify(pl.own), Object.keys(S.ups).length, JSON.stringify(pl.mods), E.D.modules.filter(m => E.moduleUnlocked(S, m.id)).length,
    openUps().map(u => u.id).join(), Object.keys(S.research).length, S.charts, Object.keys(S.perks).length, E.canTravel(S), E.canWarp(S), tab === 'map' ? E.chartsPotential(S) : 0,
    tab === 'log' ? Object.keys(S.ach).length + ':' + S.shipsEver : 0, tab === 'lab' ? S.parts : 0].join('|');
  if (key === structKey && !dirty) return;
  structKey = key; dirty = false;
  ({ drones: drawDrones, ups: drawUps, station: drawMods, lab: drawLab, map: drawMap, log: drawLog })[tab]();
}

// ---------- events ----------
document.querySelectorAll('img[data-icon]').forEach(im => { im.src = icon(im.dataset.icon); });
function showTab(t) {
  tab = t; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  document.querySelectorAll('.tab').forEach(x => { x.hidden = x.id !== 't-' + tab; }); $('panel').scrollTop = 0; dirty = true;
}
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.t); });
$('bulk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; bulk = b.dataset.n; document.querySelectorAll('#bulk button').forEach(x => x.classList.toggle('on', x === b)); dirty = true; });
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.h) buyHelper(b.dataset.h);
  else if (b.dataset.u) buyUpgrade(b.dataset.u);
  else if (b.dataset.m) buildModule(b.dataset.m);
  else if (b.dataset.r) buyResearch(b.dataset.r);
  else if (b.dataset.p) buyPerk(b.dataset.p);
  else if (b.dataset.go) goTo(+b.dataset.go);
  else if (b.dataset.travel) travel();
  else if (b.id === 'warpBtn') doWarp();
  else if (b.id === 'bSave') { Save.store(S); toast('Saved.'); }
  else if (b.id === 'bExport') { const t = $('saveTxt'); t.hidden = false; t.value = Save.exportText(S); t.select(); try { navigator.clipboard.writeText(t.value); toast('Save code copied.'); } catch (_) { } }
  else if (b.id === 'bImport') { const t = $('saveTxt'); if (t.hidden || !t.value.trim()) { t.hidden = false; t.value = ''; t.focus(); toast('Paste a save code, then press Load again.'); return; } try { S = Save.importText(t.value); afterMove(); Save.store(S); toast('Save loaded.'); } catch (err) { toast('That save code did not work.'); } }
  else if (b.id === 'bWipe') modal('<h2>Erase everything?</h2><p>This deletes your save on this device. It cannot be undone.</p>', 'Erase', () => { Save.wipe(); S = E.fresh(); afterMove(); Save.store(S); }, 'Keep my save');
});
function syncShare() { $('share').value = Math.round(E.P(S).sellShare * 100); $('shareTxt').textContent = $('share').value + '%'; }
$('share').addEventListener('input', () => { E.P(S).sellShare = $('share').value / 100; $('shareTxt').textContent = $('share').value + '%'; });
syncShare();
document.addEventListener('visibilitychange', () => { if (document.hidden) Save.store(S); });
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); Save.store(S); toast('Saved.'); } });

// ---------- the loop ----------
let last = performance.now(), slow = 0, saveT = 0;
const seenUnlock = new Set(E.D.modules.filter(m => E.moduleUnlocked(S, m.id)).map(m => S.at + m.id));
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  E.tick(S, dt);
  ensureShip();
  if (S.perks.auto) { autoAcc += dt * 4; while (autoAcc >= 1) { autoAcc--; const i = randomLiveSection(); if (i >= 0) cutSection(i, undefined, undefined, true); } }
  const acr = E.autoCutRate(S);
  if (acr) { cutAcc += dt * acr; while (cutAcc >= 1) { cutAcc--; const i = randomLiveSection(); if (i >= 0) cutSection(i); } }
  podTimer += dt;
  if (podTimer > E.podGap(S) * (0.7 + Math.random() * 0.6) && !Scene.hasPod() && S.scrapEver > 50) { podTimer = 0; Scene.spawnPod(pickPod()); }
  Scene.frame(S, dt);
  slow += dt; saveT += dt;
  if (slow > 0.2) {
    slow = 0;
    for (const a of E.ACH) if (!S.ach[a.id] && a.t(S)) { S.ach[a.id] = 1; toast(`<b>${esc(a.n)}</b> · ${esc(a.d)} (+1%)`, a.icon || 'spr:medal'); }
    for (const m of E.D.modules) if (!seenUnlock.has(S.at + m.id) && E.moduleUnlocked(S, m.id)) { seenUnlock.add(S.at + m.id); toast(`New station slot: <b>${esc(m.n)}</b>. See the Station tab.`, 'mod:' + m.id); }
    structure(); refresh();
  }
  if (saveT > 10) { saveT = 0; Save.store(S); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (!S.tapsEver) setTimeout(() => toast('Tap the ship to cut it up for scrap!', 'spr:scrap'), 600);
