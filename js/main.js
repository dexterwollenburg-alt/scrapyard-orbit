// Scrapyard Orbit - the game: loop, cutting ships, pods, buying, menus, and everything the buttons do.
let S = Save.load() || E.fresh();
let bulk = '1', tab = 'home', sub = { home: 'main', yard: 'drones', station: 'outside', fleet: 'map', trade: 'contracts', log: 'codex', colony: 'galaxy' };
let labSel = null; // the research project picked on the tree (Yard, Research)
let refitSel = null; // the upgrade whose cradle was tapped (Yard, Upgrades)
let baySel = null; // the drone bay tapped (Yard, Drones): its row in the list is shown
let shopSel = null; // the bench picked in the workshop (a number), or 'more' for the dim one (Yard, Workshop)
let dirty = true, meteorAcc = 0, turAcc = 0, podTimer = 0, autoAcc = 0, cutAcc = 0, fxAcc = 0;
// the orange "something to do" dots on the menus can be hidden for a while (Log, Settings)
const Dots = (() => {
  const K = 'scrapyardOrbit.dotsOff';
  let until = +localStorage.getItem(K) || 0;
  return {
    off: () => Date.now() < until,
    until: () => until,
    hideFor(min) { until = min ? Date.now() + min * 60e3 : 0; try { localStorage.setItem(K, String(until)); } catch (e) { } },
  };
})();

// ---------- offline progress: every station kept working ----------
// Runs when the game opens, and again when it comes back after being hidden (the picture stops while the app is in the
// background, so without this an app left open but hidden earned nothing).
function away(sec) {
  if (sec < 60) return;
  const hours = (S.perks.offline ? 12 : E.D.start.offlineHours) + E.roomFx(S, 'storage');
  const cap = hours * 3600, rate = S.perks.offline ? 1 : E.D.start.offlineRate;
  const used = Math.min(sec, cap), before = { scrap: S.planets.reduce((t, p) => t + p.scrap, 0), credits: S.credits, alloy: S.alloy };
  S.buffs = [];
  if (E.totalPerSec(S)) S.planets.forEach((_, p) => E.gain(S, E.scrapPerSec(S, p) * used * rate, p));
  E.odAdd(S, sec * E.D.overdrive.offline); // a little of the time away counts toward Overdrive
  const ups = E.crewTick(S, sec);
  const kept = S.planets.reduce((t, p) => t + p.scrap, 0) - before.scrap;
  const h = Math.floor(used / 3600), m = Math.floor(used / 60) % 60, home = S.exps.filter(e => Date.now() >= e.end).length;
  if (!kept && !ups.length && !home) return;
  setTimeout(() => modal(`<h2>Welcome back</h2><p>Your drones kept working for ${h ? h + 'h ' : ''}${m}m${rate < 1 ? ' at half speed' : ''}${S.planets.length > 1 ? ` at all ${S.planets.length} stations` : ''}.</p>
    <p>${iconImg('spr:scrap')} +${fmt(kept)} kept scrap<br>${iconImg('spr:credits')} +${fmt(S.credits - before.credits)} credits${S.alloy > before.alloy ? `<br>${iconImg('spr:alloy')} +${fmt(S.alloy - before.alloy)} alloy` : ''}
    ${ups.length ? `<br>${iconImg('spr:person')} your crew gained ${ups.length} level${ups.length > 1 ? 's' : ''}` : ''}${home ? `<br>${iconImg('spr:rocket')} ${home} expedition${home > 1 ? 's are' : ' is'} home` : ''}</p>`), 300);
  dirty = true;
}
away((Date.now() - S.last) / 1000);
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (hiddenAt) { const sec = (Date.now() - hiddenAt) / 1000; hiddenAt = 0; away(sec); }
});

// ---------- messages: a news ticker and the bell ----------
// Messages no longer pop up as boxes you have to tap away. Each one slides along a thin ticker at the bottom of the
// picture for a few seconds (tap it to jump to the menu it names), and goes into the bell's list at the top, where
// the last ones can be read again. The same message is never queued twice, nor shown again within a few seconds.
const toastQ = [], toastSeen = new Map(), news = []; let toastCur = null, unread = 0;
const NEWS_MAX = 60;
function toast(html, ico, ms = 3800) {
  const now = Date.now();
  if ((toastCur && toastCur.html === html) || toastQ.some(t => t.html === html) || now - (toastSeen.get(html) || 0) < 6000) return;
  news.unshift({ html, ico, at: now }); if (news.length > NEWS_MAX) news.pop();
  unread++; bellCount();
  toastQ.push({ html, ico, ms });
  if (!toastCur) nextToast(); else toastCount();
}
function bellCount() { const n = $('bellN'); if (!n) return; n.hidden = !unread; n.textContent = unread > 99 ? '99+' : unread; }
function toastCount() { if (toastCur) toastCur.el.querySelector('.more').textContent = toastQ.length ? '+' + toastQ.length : ''; }
function nextToast() {
  toastCur = null; const t = toastQ.shift(); if (!t) return;
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = (t.ico ? iconImg(t.ico) : '') + `<span class="tx"><span>${t.html}</span></span><b class="more"></b>`;
  $('toasts').appendChild(el); toastCur = { ...t, el };
  // a message too long for one line scrolls along it
  const box = el.querySelector('.tx'), inner = box.firstChild, over = inner.scrollWidth - box.clientWidth;
  let stay = toastQ.length ? Math.min(t.ms, 2600) : Math.min(t.ms, 4000); // a line of messages moves along a bit faster
  if (over > 4) { const sec = 1 + over / 40; inner.style.setProperty('--dx', -over + 'px'); inner.style.animation = `tick ${sec}s linear 0.8s forwards`; stay = Math.max(stay, (sec + 1.8) * 1000); }
  toastCur.timer = setTimeout(() => dropToast(el), stay);
  toastCount();
}
function dropToast(el) {
  if (!toastCur || toastCur.el !== el) return;
  clearTimeout(toastCur.timer); toastSeen.set(toastCur.html, Date.now());
  el.classList.add('gone'); setTimeout(() => el.remove(), 350);
  nextToast();
}
// a message that names a menu, like "(Fleet, Expeditions)" or "the Station tab", takes you there when tapped
function placeIn(html) {
  const txt = html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), tabOf = {};
  document.querySelectorAll('#tabs button').forEach(b => { tabOf[b.querySelector('span').textContent] = b.dataset.t; });
  let m = txt.match(/\((\w+), ([^)]+)\)/);
  if (m && tabOf[m[1]]) { const t = tabOf[m[1]], sc = SCREENS[t].find(x => x[1] === m[2]); if (sc && subOpen(t, sc)) return [t, sc[0]]; }
  m = txt.match(/the (\w+) tab/);
  return m && tabOf[m[1]] && tabOpen(tabOf[m[1]]) ? [tabOf[m[1]]] : null;
}
$('toasts').addEventListener('pointerdown', e => {
  const el = e.target.closest('.toast'); if (!el) return;
  e.preventDefault();
  const go = toastCur && toastCur.el === el ? placeIn(toastCur.html) : null;
  dropToast(el);
  if (go) { Sfx.play('tab'); show(go[0], go[1]); redrawNow(); }
});
// the bell: the last messages, newest first; tap one to go to the menu it names
const ago = ms => { const s = Math.round(ms / 1000); return s < 60 ? 'now' : s < 3600 ? Math.round(s / 60) + 'm' : Math.round(s / 3600) + 'h'; };
function openNews() {
  unread = 0; bellCount();
  const now = Date.now();
  modal(`<h2>Messages</h2>` + (news.length ? `<div class="news">${news.map((n, i) => `<button class="nrow" data-news="${i}">${n.ico ? iconImg(n.ico) : ''}<span>${n.html}</span><small>${ago(now - n.at)}</small></button>`).join('')}</div>` : '<p class="note">Nothing yet. News from around your stations shows up here.</p>'), 'Close');
}
$('bell').addEventListener('click', () => { Sfx.play('tab'); openNews(); });
$('mBody').addEventListener('click', e => {
  const b = e.target.closest('[data-news]'); if (!b) return;
  const go = placeIn(news[+b.dataset.news].html); if (!go) return;
  $('modal').hidden = true; Sfx.play('tab'); show(go[0], go[1]); redrawNow();
});
function modal(html, okTxt = 'OK', onOk = null, cancel = null) {
  $('mBody').innerHTML = html; $('mOk').textContent = okTxt; $('mOk').disabled = false; $('modal').hidden = false; pk = null;
  const old = $('mNo'); if (old) old.remove();
  if (cancel) { const b = document.createElement('button'); b.id = 'mNo'; b.className = 'btn2'; b.textContent = cancel; b.onclick = () => { $('modal').hidden = true; }; $('mOk').after(b); }
  $('mOk').onclick = () => { $('modal').hidden = true; onOk && onOk(); };
}
const relicName = r => E.RL[r.id].n;
function relicToast(r, from) {
  if (!r) return;
  if (r.maxed) toast(`${esc(from)}: ${esc(relicName(r))} again, but it is maxed. +${r.parts} rare parts instead.`, 'relic:' + r.id);
  else if (r.shard) toast(`${esc(from)}: <b>${esc(relicName(r))}</b> shard ${r.shard} / ${r.need} toward level ${r.level + 1}`, 'relic:' + r.id);
  else toast(`${esc(from)}: relic <b>${esc(relicName(r))}</b>${r.level > 1 ? ' is now level ' + r.level : ' found!'}`, 'relic:' + r.id);
  dirty = true;
}

// ---------- the ship ----------
const ensureShip = () => { if (!E.P(S).ship) E.newShip(S); };
function cutSection(i, x, y, tapped) {
  const sh = E.P(S).ship; if (!sh || !sh.secs[i] || sh.secs[i].hp <= 0) return;
  if (tapped) {
    const amt = E.tapPower(S);
    E.gain(S, amt); S.tapsEver++; E.count(S, 'taps'); Sfx.play('tap');
    if (x !== undefined) Scene.tapFx(x, y, fmt(amt));
    Scene.pick(i);
  }
  const cls = sh.cls, r = E.cut(S, i);
  if (!r || !r.broke) return;
  Sfx.play('crack');
  const bits = [];
  if (r.scrap) bits.push(fmt(r.scrap));
  if (r.credits) bits.push(fmt(r.credits) + ' CR');
  if (r.alloy) bits.push(fmt(r.alloy) + ' AL');
  if (r.parts) bits.push(fmt(r.parts) + ' PARTS');
  Scene.sectionFx(i, '+' + bits.join(' '), r.parts ? '#c58bff' : r.credits ? '#ffd34d' : r.alloy ? '#7fd8ff' : '#a6f06a');
  if (r.parts && S.partsEver === r.parts) toast('Rare parts! Spend them on research in <b>Yard, Research</b>.', 'spr:parts');
  if (r.relic) relicToast(r.relic, r.boss || 'In the wreck');
  if (r.cargo) cargoToast(r.cargo);
  if (r.loot) { Sfx.play('fanfare'); toast(`<b>Keepsake!</b> The ${esc(E.MODEL[sh.model].n)} left behind <b>${esc(r.loot.n)}</b> (${{ paint: 'station paint', decor: 'decoration', dpaint: 'drone paint', trail: 'drone trail' }[r.loot.kind]}). Find it in Station, Style.`, r.loot.kind === 'decor' ? 'decor:' + r.loot.id : 'spr:star', 7000); }
  if (r.broke === 'habitat' && S.feat.colony && E.colonyList(S).length && Math.random() < E.D.colony.settleChance) {
    const st = E.settle(S, 1 + (Math.random() < 0.4 ? 1 : 0)); if (st) toast(`${st.n > 1 ? st.n + ' survivors' : 'A survivor'} from the habitat section settled in <b>${esc(E.town(st.p).town)}</b>.`, 'col:dome');
  }
  if (r.crate) { Scene.spawnCrate(i); if (!E.cn(S, 'crates') && !S.seen.crate) { S.seen.crate = 1; toast('A <b>salvage crate</b> fell out of the wreck! Tap it before it drifts away.', 'spr:crate', 5000); } }
  if (r.done) {
    if (sh.model && E.OWNER[sh.model]) { const u = E.uniqueRep(S, sh.model); if (u) { const o = E.FAC[u.owner]; toast(`That wreck belonged to the <b>${esc(o.n)}</b>. They are not pleased (${E.D.facCfg.uniqueOwner}); ${o.rival ? esc(E.FAC[o.rival].n) + ' loved it (+' + E.D.facCfg.uniqueRival + ')' : 'the others are amused'}.`, 'spr:paper'); u.changes.forEach(repToasts); } }
    Scene.shipDoneFx('+' + fmt(r.bonus), r.boss ? '#e2453c' : '#ffd34d'); Sfx.play(r.boss ? 'bossGone' : 'ship');
    if (r.found && !r.found.d && !r.found.boss && S.classDone[E.D.ships[cls].id] === 1 && cls) toast(`First <b>${esc(E.D.ships[cls].n)}</b> scrapped: a <b>${esc(r.found.n)}</b>, logged in the Codex. Bigger ships pay more.`, 'ship:' + r.found.id, 5000);
    else if (r.found) toast(r.found.d ? `Unique wreck! <b>${esc(r.found.n)}</b>: ${esc(r.found.d)} (triple scrap, see the Codex)` : `New in the Codex: <b>${esc(r.found.n)}</b>`, r.found.boss ? 'spr:skull' : 'ship:' + r.found.id, r.found.d ? 7000 : 3800);
    if (r.found) { const set = E.CODEX_SETS.find(c => c.ids.includes(r.found.id)); if (set && E.setDone(S, set)) { E.touch(S); Sfx.play('fanfare'); toast(`<b>Codex set complete: ${esc(set.n)}!</b> Permanent bonus: ${esc(set.d)}.`, 'spr:paper', 7000); } }
    if (r.boss) toast(`<b>${esc(r.boss)}</b> broken up! +${fmt(r.bonus)} scrap and ${fmt(r.parts)} rare parts.`, 'spr:skull');
    else {
      const C = E.D.ships[cls];
      if (S.classDone[C.id] === 1 && cls && !r.found) toast(`First <b>${esc(C.n)}</b> scrapped! Bigger ships pay more.`, 'ship:' + C.id);
      else if (S.shipsEver === 1) toast('Ship scrapped! Bonus scrap. Another one is drifting in.', 'spr:scrap');
    }
    ensureShip(); dirty = true;
  }
}
// the cutter drone works on the section you last tapped, or the first one still there
function cutterTarget() {
  const sh = E.P(S).ship; if (!sh) return -1;
  const p = Scene.picked(); if (sh.secs[p] && sh.secs[p].hp > 0) return p;
  return sh.secs.findIndex(x => x.hp > 0);
}

// ---------- salvage crates, meteors, debris ----------
// the mascot: tapping it collects the toy box, or gives it a pat
function petTap(from) {
  const p = E.pet(S); if (!p) return;
  if (p.box.length) {
    const r = E.collectPet(S); if (!r) return;
    Sfx.play('chime'); Interior.love(Scene.time());
    const pay = payText(r);
    toast(`<b>${esc(p.n)}</b> drops ${r.n === 1 ? 'a find' : r.n + ' finds'} at your feet${pay ? ': +' + pay : ''}.`, 'pet:' + p.sp, 5000);
    r.relicList.forEach(x => relicToast(x, esc(p.n) + ' found it'));
    if (r.lvlUp) toast(`<b>${esc(p.n)}</b> likes you more: friendship ${p.lvl}. Finds are now x${E.petMult(p).toFixed(2)}.`, 'spr:star', 5000);
  } else {
    E.petPet(S); Sfx.play('blip'); Interior.love(Scene.time());
    toast(`${esc(p.n)} ${{ cat: 'purrs', pup: 'wags its whole body', slug: 'wiggles its eye stalks', crab: 'clicks its claws happily' }[p.sp]}. Happy for ${E.D.petCfg.happyMin} minutes.`, 'pet:' + p.sp);
  }
  dirty = true; structKey = '';
}
// a crew story: answer it, then show what came of it
function storyAnswer(k) {
  const st = E.storyOf(S), said = st && st.opts[k] ? st.opts[k].n : '';
  const r = E.answerStory(S, k); if (!r) { dirty = true; return; }
  Sfx.play(r.hit ? 'chime' : 'no');
  const pay = payText(r), first = esc(r.crew.n.split(' ')[0]);
  // the outcome shows in the same box as the story, until you close it
  storyDone = { crew: r.crew, said, hit: r.hit, chance: r.chance, lines: [
    esc(r.txt),
    pay ? `<b class="good">+${pay}</b>` : '',
    r.xp ? `<b>${first}</b> gains ${r.xp === 1 ? 'a level' : Math.round(r.xp * 100) + '% of a level'}.` : '',
    r.trait ? `<b>${esc(r.crew.n)}</b> is now known as <b>${esc(r.trait.n)}</b>. Their crew bonus is x${E.D.storyCfg.traitMult}.` : '',
    r.recruit ? `<b>${esc(r.recruit.n)}</b> wants to join (see Recruits).` : '',
  ].filter(Boolean) };
  if (r.relic) relicToast(r.relic, first + ' found it');
  dirty = true; structKey = '';
}
// Station, Style: use (or buy and use) one item
function styleTap(kind, id) {
  const r = E.styleUse(S, kind, id), it = E.styleItem(kind, id);
  if (r === 'full' || r === 'bought-full') toast(`${r === 'bought-full' ? `Bought the ${esc(it.n)}, but there` : 'There'} is no room for it on the station. Take another decoration down first.`, 'decor:' + id);
  else if (r) { Sfx.play(r === 'bought' ? 'buy' : 'build'); if (r === 'bought') toast(`<b>${esc(it.n)}</b>: ${{ paint: 'your station is repainted', decor: 'put up on your station', dpaint: 'your drones are repainted', trail: 'your drones leave a new trail' }[kind]}!`, kind === 'decor' ? 'decor:' + id : 'spr:wrench'); }
  dirty = true; structKey = '';
}
function openCrate() {
  const r = E.openCrate(S); Sfx.play('chime'); dirty = true; E.touch(S);
  if (r.k === 'relic') { relicToast(r.relic, 'In the crate'); return; }
  const what = { credits: `+${fmt(r.v)} credits`, alloy: `+${fmt(r.v)} alloy`, parts: `+${fmt(r.v)} rare parts`, lucky: 'Lucky streak: ship sections pay <b>x3</b> for 30 seconds' }[r.k];
  Scene.float(r.k === 'lucky' ? 'LUCKY!' : '+' + fmt(r.v), 80, 30, { credits: '#ffd34d', alloy: '#7fd8ff', parts: '#c58bff', lucky: '#a6f06a' }[r.k]);
  toast(`Salvage crate: ${what}`, { credits: 'spr:credits', alloy: 'spr:alloy', parts: 'spr:parts', lucky: 'spr:crate' }[r.k]);
}
function onThing(kind, x, y, auto) {
  if (kind === 'crate') openCrate();
  if (kind === 'meteor') meteorHit(x, y, auto);
  if (kind === 'debris') debrisShot(x, y);
  if (kind === 'auto') debrisShot(x, y, true);
}

function meteorHit(x, y, auto) { const v = E.rockValue(S, 'meteor'); E.gain(S, v); E.count(S, 'meteors'); Sfx.play(auto ? 'zap' : 'crack'); Scene.float('+' + fmt(v), x, y, '#ffb08a'); }
function debrisShot(x, y, auto) { const v = E.rockValue(S, 'debris'); E.gain(S, v); E.count(S, 'debris'); Sfx.play(auto ? 'zap' : 'crack'); Scene.float('+' + fmt(v), x, y, '#a6f06a'); }
function debrisHit() {
  if (Math.random() < E.shieldBlock(S)) { Sfx.play('zap'); toast('Debris hit the shield and broke up. No harm done.', 'mod:shield'); dirty = true; return; } // the Shield Generator
  const d = E.debrisHit(S); Sfx.play('thud'); dirty = true;
  toast(`Debris hit the station! Drones at ${Math.round((1 - d) * 100)}% for a minute.${E.rl(S, 's1') ? '' : ' Research <b>Shielding</b> (Yard, Research) to soften it.'}`, 'spr:skull');
}

// ---------- pods ----------
function catchPod(kind) {
  const d = E.D.derelicts.find(x => x.id === kind), pay = E.podPay(S), now = Date.now();
  S.pods++; E.count(S, 'pods'); Sfx.play('pod');
  if (kind === 'cargo') { const c = Math.max(25, 60 * E.flows(S).credits) * pay; S.credits += c; S.credAll += c; Scene.float('+' + fmt(c), 80, 20, '#ffd34d'); toast(`${d.n}: +${fmt(c)} credits`, 'spr:pod'); }
  else {
    const sec = Math.round(d.time * pay);
    S.buffs.push({ [d.mult ? 'mult' : 'tap']: d.mult || d.tap, until: now + sec * 1000, n: d.n });
    toast(`<b>${d.n}!</b> ${d.mult ? `All drones salvage <b>x${d.mult}</b>` : `Every tap salvages <b>x${d.tap}</b>`} for ${sec} seconds.`, 'spr:pod');
  }
  if (S.pods === 1) toast('Pods drift past every couple of minutes. Tap them before they float away. Home, Log, Guide explains every pod (and everything else).', 'spr:pod', 7000);
  dirty = true;
}
function pickPod() {
  const tot = E.D.derelicts.reduce((t, d) => t + d.w, 0); let r = Math.random() * tot;
  return E.D.derelicts.find(d => (r -= d.w) < 0).id;
}

Scene.init($('scene'), {
  onTap: (x, y, i) => cutSection(i, x, y, true),
  holdRate: () => { const l = E.rl(S, 'h1'); return l ? l + 1 : 0; }, // Grip Servos research: taps a second while held
  onPod: catchPod,
  onThing,
  onThingHit: kind => { if (kind === 'debris') debrisHit(); },
  onStation: () => { if (!S.feat.interior) { toast('Build a module on your station first. Then you can go inside.', 'mod:solar'); return; } goInside(); },
  onColony: h => {
    if (h === 'back') { goOutside(); return; }
    if (h === 'found') { foundColony(); return; }
    if (h === 'miss') { if (Scene.selected() !== null) { Scene.select(null); dirty = true; } return; } // a tap on the dirt outside the plots lets go of the building
    const c = E.colony(S, Colony.view(S));
    if (c && c.dmg === h) { colAction('cfix'); return; } // tapping a broken building fixes it
    Scene.select(h === Scene.selected() ? null : h); dirty = true;
  },
  onGalaxy: h => {
    if (h === 'back') { if (Galaxy.focused() !== null || Galaxy.station()) { Galaxy.unfocus(); Sfx.play('whoosh'); dirty = true; } else goOutside(); return; }
    if (h === 'scout') { Sfx.play('blip'); dirty = true; return; }
    if (h === 'station') { Galaxy.focusStation(); Sfx.play('whoosh'); dirty = true; if (tab !== 'colony' || sub.colony !== 'galaxy') show('colony', 'galaxy'); return; } // the Breaker's Yard zooms in
    if (h && h.spot) { Sfx.play('blip'); dirty = true; return; }
    if (routePick && routePick.g) { if (E.canReach(S, h)) pickRouteTo(h); else toast(`You can't reach ${esc(planetName(h))} yet.`, 'planet:' + h); return; }
    galSel = h; Sfx.play('blip'); dirty = true; // pick it: its card shows below; View planet zooms in
    if (tab !== 'colony' || sub.colony !== 'galaxy') show('colony', 'galaxy');
  },
  onPlatform: goDefense,
  labSel: () => labSel,
  shopSel: () => shopSel,
  onBays: h => {
    if (h === 'back') { goOutside(); return; }
    baySel = h === 'none' || h.h === baySel ? null : h.h; Sfx.play('blip');
    const row = baySel && document.querySelector(`#view [data-h="${baySel}"]`);
    if (row) { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
  },
  baySel: () => baySel,
  onOps: h => opTap(h.x, h.y),
  onWeekly: h => wkTap(h.x, h.y),
  onRouteMap: p => { if (p === null) { if (routeSel !== null) { routeSel = null; Sfx.play('tab'); $('panel').scrollTop = 0; dirty = true; structKey = ''; } return; } if (p === routeSel) return; routeSel = p; Sfx.play('blip'); $('panel').scrollTop = 0; dirty = true; structKey = ''; },
  onCantina: id => { if (!id) { if (facSel) { facSel = null; Sfx.play('tab'); $('panel').scrollTop = 0; dirty = true; structKey = ''; } return; } if (id === facSel) return; facSel = id; Sfx.play('blip'); $('panel').scrollTop = 0; dirty = true; structKey = ''; },
  onExchange: k => { if (!k || k === mkSel) return; if (!S.feat.freight && E.G[k]) { Sfx.play('no'); toast('Trade goods open when you found your first town.', 'spr:lock'); return; } mkSel = k; Sfx.play('blip'); $('panel').scrollTop = 0; dirty = true; structKey = ''; },
  onBoard: h => { if (!h) return; if (h.daily !== undefined) { const g = S.daily.goals[h.daily]; if (!g) return; if (g.done) { Sfx.play('no'); toast('Already claimed today. New bounties at midnight.', 'spr:calendar'); } else if (E.dailyProgress(S, g) >= g.a) claimDailyGoal(h.daily); else { Sfx.play('no'); toast(`Not done yet: <b>${fmt(E.dailyProgress(S, g))} / ${fmt(g.a)}</b>. ${esc(E.dailyText(g))}.`, 'spr:calendar'); } return; }
    const id = h && h.id !== undefined ? h.id : null; if (id === null && conSel === null) return; conSel = id === conSel ? null : id; Sfx.play('blip'); $('panel').scrollTop = 0; dirty = true; structKey = ''; },
  onDocks: h => { // a ship tapped in the Shipyard docks opens it below; tapping it again (or empty space) goes back to the list
    const id = h && h.ship !== undefined ? h.ship : null; yardSel = id === yardSel ? null : id; yardSlot = null; Sfx.play('blip'); $('panel').scrollTop = 0; dirty = true; structKey = '';
  },
  onRefit: h => {
    if (h === 'back') { goOutside(); return; }
    refitSel = h === 'none' || h.u === refitSel ? null : h.u; Sfx.play('blip');
    const row = refitSel && document.querySelector(`#view [data-u="${refitSel}"]`);
    if (row) { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
  },
  refitSel: () => refitSel,
  onShop: h => {
    if (h === 'back') { goOutside(); return; }
    const v = h === 'none' ? null : h === 'more' ? 'more' : h.bench;
    shopSel = v === shopSel ? null : v; Sfx.play('blip'); dirty = true; redrawNow(); $('panel').scrollTop = 0;
  },
  onLab: h => {
    if (h === 'back') { goOutside(); return; }
    labSel = h === 'none' || h === labSel ? null : h; if (labSel) LabTree.focus(labSel);
    Sfx.play('blip'); dirty = true; redrawNow();
  },
  onExp: h => {
    if (h === 'back') { goOutside(); return; }
    if (h === 'unpick') { if (expPick) { expPick = null; expFleet = []; Sfx.play('blip'); } }
    else if (h === 'add') { const k = expOrder(E.site(S, expPick)).find(x => !expFleet.includes(x.key) && !E.tooFar(x, E.site(S, expPick))); if (k) { expFleet = [...expFleet, k.key]; Sfx.play('blip'); } }
    else if (h === 'launch') launchExp();
    else if (h.site) { if (h.site === expPick) { expPick = null; expFleet = []; } else pickExp(h.site); Sfx.play('blip'); }
    else if (h.drop) { expFleet = expFleet.filter(k => k !== h.drop); Sfx.play('blip'); }
    else if (h.collect !== undefined) collectExp(h.collect);
    dirty = true; structKey = ''; redrawNow();
  },
  onDefense: h => {
    if (h === 'back') { goOutside(); return; }
    if (h && h.bay !== undefined) { const cur = Scene.selected(); Scene.select(cur && cur.bay === h.bay ? null : h); Sfx.play('blip'); dirty = true; if (tab !== 'station' || sub.station !== 'defense') show('station', 'defense'); }
  },
  onInside: h => {
    if (h === 'back') { goOutside(); return; }
    if (h === 'pet') { petTap(); return; }
    Scene.select(h === Scene.selected() ? null : h); dirty = true;
  },
});
ensureShip();
// desktop: the arrow keys turn the planet globe, Escape backs out of it
addEventListener('keydown', e => {
  if (e.key === 'Escape' && Scene.view() === 'fight') { Dogfight.retreat(); return; }
  if (Scene.view() !== 'galaxy' || (Galaxy.focused() === null && !Galaxy.station()) || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
  const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
  if (k) { e.preventDefault(); Galaxy.nudge(k[0], k[1]); }
  else if (e.key === 'Escape') { Galaxy.unfocus(); Sfx.play('whoosh'); dirty = true; }
});
function goInside() { show('station', 'inside'); }
// the defense and colony station parts
function buildGmod(id) {
  if (!E.gBuild(S, id)) { dirty = true; return; }
  const g = E.GM[id], lv = E.gLv(S, id); Sfx.play('build'); Save.store(S);
  const more = { hangar: lv === 1 ? ' Tap it to build your first fighter.' : ` Bay ${lv} is open${E.D.defense.fighters.find(f => f.hl === lv) ? ', and the ' + E.D.defense.fighters.find(f => f.hl === lv).n + ' can be built' : ''}.`, turret: '', shield: '', shuttle: '' }[id];
  toast(`<b>${esc(g.n)}</b> is now level ${lv}.${more}`, 'mod:' + id, 5000); dirty = true; structKey = '';
}
// ---------- the defense platform and its fights ----------
function goDefense() { show('station', 'defense'); }
function squadOf() {
  const d = E.def(S); if (!d) return [];
  const list = E.readyList(S).filter(f => !f.home);
  const lead = list.find(f => f.id === d.lead); if (lead) list.splice(list.indexOf(lead), 1), list.unshift(lead);
  return list;
}
function launchFight(practice) {
  const d = E.def(S); if (!d || !d.on || Dogfight.active()) return;
  const sq = squadOf();
  if (!sq.length) { Sfx.play('no'); toast(d.fighters.length ? 'No fighter is ready to fly: wait for repairs, or send one that is staying home.' : 'Build a fighter in a hangar bay first (tap a bay).', 'spr:wrench'); return; }
  const raid = !practice && d.raid;
  Dogfight.start({ kind: raid ? raid.kind : E.D.defense.raids[Math.floor(Math.random() * 3)].id, tier: raid ? E.raidTier(S) : Math.max(1, E.raidTier(S) - 1), raid: !!raid, hp: E.stationHp(S), turret: d.turret,
    squad: sq.map(f => ({ id: f.id, t: f.t, n: f.n, st: E.fighterStats(f, S) })), tech: { ...(d.tech || {}) }, pad: Scene.pad() }, fightOver);
  Scene.select(null); Scene.enter('fight'); Sfx.play(raid ? 'alarm' : 'whoosh'); dirty = true;
}
function fightOver(r) {
  const out = E.fightDone(S, r); Scene.enter('defense'); follow(); dirty = true; structKey = '';
  if (!out) return;
  const pay = [out.credits && `${fmt(out.credits)} credits`, out.alloy && `${fmt(out.alloy)} alloy`, out.parts && `${fmt(out.parts)} rare parts`].filter(Boolean).join(', ');
  const lost = r.lost.length ? ` ${r.lost.length} fighter${r.lost.length > 1 ? 's were' : ' was'} shot down and ${r.lost.length > 1 ? 'are' : 'is'} under repair (${Math.round(E.repairSec(S) / 60)} min).` : '';
  if (out.win) toast(`<b>${out.raid ? 'Raid beaten!' : 'Practice won.'}</b>${pay ? ' +' + pay + '.' : out.raid ? '' : ' (Practice pays again in a few minutes.)'}${lost}`, 'spr:medal', 7000);
  else toast(`<b>${out.raid ? 'The raiders got away.' : 'Practice over.'}</b>${pay ? ' You still salvaged ' + pay + '.' : ''}${lost}`, 'spr:skull', 7000);
  if (out.relic) relicToast(out.relic, 'Raider wreckage');
  Save.store(S);
}
// the Galaxy tab: the whole galaxy in the picture
function goGalaxy() { show('colony', 'galaxy'); }
// the last step of a new trade route: where to sell (from the list, or a tap on a planet in the galaxy view)
function pickRouteTo(q) {
  if (routePick && routePick.g) { const r = E.addRoute(S, routePick.p, routePick.g, q); if (r) { Sfx.play('build'); toast(`New trade route: <b>${esc(E.G[r.g].n)}</b> from ${esc(E.town(r.p).town)} to <b>${esc(planetName(r.q))}</b>.`, 'col:hub'); galSel = q; } }
  routePick = null; dirty = true;
}
function goPlanets(sb) { show('colony', sb); }
function goColony(keep) { show('colony', 'town', keep); }

// colonies
// founding starts on the globe: you pick where the town goes (near ore deposits for a bonus), then found it there
function foundColony(p = Colony.view(S)) {
  const T = E.town(p);
  if (!E.canFound(S, p)) return;
  galSel = p; goGalaxy(); Galaxy.focus(p); dirty = true;
  toast(`Pick where <b>${esc(T.town)}</b> goes: tap a spot on ${esc(planetName(p))}. Turn on Scout to see its ore deposits.`, 'planet:' + p, 6000);
}
function foundAt(p) {
  const T = E.town(p), site = Galaxy.pick();
  if (!E.canFound(S, p) || !site) return;
  if (!E.canPay(S, E.foundCost(S))) { toast(`Founding ${esc(T.town)} costs ${fmt(E.foundCost(S).credits)} credits.`, 'col:pad'); return; }
  if (E.found(S, p, Date.now(), site)) { Galaxy.unfocus(); S.colView = p; Sfx.play('fanfare'); toast(`<b>${esc(T.town)}</b> is founded! Two colonists step off the shuttle. Tap an empty plot to build.`, 'col:dome', 6000); if (Scene.view() !== 'colony') goColony(true); Save.store(S); }
  dirty = true;
}
function colAction(kind, id) {
  const p = Colony.view(S), c = E.colony(S, p), sel = Scene.selected(); if (!c) return;
  if (kind === 'cb' && typeof sel === 'number') { if (E.colBuild(S, p, sel, id)) { Sfx.play('build'); toast(`${E.CB[id].n} built in ${esc(E.town(p).town)}.`, 'col:' + id); } }
  if (kind === 'cup' && typeof sel === 'number') { if (E.colUpgrade(S, p, sel)) { Sfx.play('build'); toast(`${E.CB[c.b[sel].t].n} is now level ${c.b[sel].l}.`, 'col:' + c.b[sel].t); } }
  if (kind === 'cfix') { const b = c.b[c.dmg]; if (b && E.colRepair(S, p)) { Sfx.play('build'); toast(`${E.CB[b.t].n} repaired.`, 'col:' + b.t); } }
  if (kind === 'cclr' && typeof sel === 'number' && c.b[sel]) modal(`<h2>Knock down the ${esc(E.CB[c.b[sel].t].n)}?</h2><p>The plot becomes empty. You do not get anything back.</p>`, 'Knock it down', () => { E.colClear(S, p, sel); dirty = true; }, 'Keep it');
  dirty = true;
}
function goOutside() {
  if (placeOf(tab, sub[tab]) === 'out' || !placeOf(tab, sub[tab])) { Sfx.play('whooshOut'); Galaxy.unfocus(); Scene.leave(); Scene.select(null); dirty = true; return; }
  if (tab === 'station') show('station', 'outside'); else show('home');
}

// ---------- buying ----------
function buyHelper(id) {
  const o = E.own(S, id), n = bulk === 'max' ? Math.max(1, E.maxBuy(S, id, o, S.credits)) : +bulk, c = E.helperCost(S, id, o, n);
  if (S.credits < c) return;
  S.credits -= c; E.P(S).own[id] = o + n; Sfx.play('buy');
  if (!o) toast(`${E.H[id].n} joins the ${esc(planetName())} station`, 'spr:' + id);
  dirty = true;
}
function buyUpgrade(id) { const u = E.U[id]; const c = E.upgradeCost(S, u); if (!E.upgradeOpen(S, u) || S.credits < c) return; S.credits -= c; S.ups[id] = 1; Sfx.play('buy'); dirty = true; }
function buildModule(id) {
  const l = E.lv(S, id), m = E.M[id]; if (l >= m.max || !E.moduleUnlocked(S, id)) return;
  const c = E.moduleCost(S, id, l); if (!E.canPay(S, c)) return;
  E.pay(S, c); E.P(S).mods[id] = l + 1; dirty = true; E.touch(S); Sfx.play('build');
  toast(l ? `${m.n} upgraded to level ${l + 1}` : `${m.n} bolted onto the station!`, 'mod:' + id);
  if (id === 'drive' && !l) toast(S.at === E.LAST ? 'Jump Drive online. You can warp to a new galaxy (Planets, Travel).' : `Jump Drive online. ${esc(planetName(S.at + 1))} is in reach (Planets, Travel).`, 'spr:chart');
}
function buyResearch(id) {
  const r = E.R[id]; if (!E.researchOpen(S, r)) return;
  const c = E.researchCost(S, r); if (S.parts < c) return;
  S.parts -= c; S.research[id] = E.rl(S, id) + 1; E.touch(S); dirty = true; Sfx.play('buy');
  toast(`Research: <b>${esc(r.n)}</b>${r.max > 1 ? ' level ' + S.research[id] : ''}`, 'spr:flask');
}
function buyDeep() { const c = E.deepCost(S); if (!E.deepOpen(S) || S.parts < c) return; S.parts -= c; S.deep++; dirty = true; Sfx.play('buy'); toast(`${E.D.deep.n} level ${S.deep}`, 'spr:chart'); }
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
    'Fly!', () => { Sfx.play('warp'); E.travelNew(S); afterMove(); show('home'); Save.store(S); const gr = E.P(S, S.at).grant; toast(`Welcome to <b>${esc(planetName())}</b>. Time to build a new station.` + (gr ? ` Frontier grant: drones here cost ${fmt(1 / gr)}x less.` : ''), 'planet:' + S.at); }, 'Not yet');
}
function doWarp() {
  const g = E.chartsFor(S); if (g < 1) return;
  modal(`<h2>Warp to a new galaxy?</h2><p>The whole game starts over: you leave <b>${esc(E.galaxyName(S.galaxy))}</b> behind with every station, crew member, fighter, ship, pet, town, faction standing, research level, piece of gear, cosmetic, credit, alloy and part.</p><p>You keep only your star charts, perks, achievements, <b>relics</b> and <b>Codex</b> (and their bonuses), and gain <b>${g} star chart${g > 1 ? 's' : ''}</b> (each one multiplies all drones by x${1 + E.chartBonus(S)}, stacking with the charts you already earned, and they can still be spent on perks). Rare parts come faster in every galaxy after the first.</p>${E.riftLv(S, 'core') || E.riftLv(S, 'anchor') || E.riftLv(S, 'vault') ? `<p>Your Rift parts add <b>${E.riftBonusCharts(S)}</b> of those charts.</p>` : ''}`,
    'Warp!', () => { Sfx.play('warp'); S = E.warp(S); afterMove(); show('home'); seenUnlock.clear(); told.clear(); routePick = null; Save.store(S); toast(`Warp complete. Welcome to <b>${esc(E.galaxyName(S.galaxy))}</b>.`, 'spr:chart'); }, 'Not yet');
}
function afterMove() { Scene.clearPod(); if (Scene.view() !== 'galaxy') Scene.leave(); Scene.select(null); Scene.resetShip(); podTimer = 0; ensureShip(); syncShare(); dirty = true; }

// salvage operation: stages finished (by your taps or the crew)
function opStages(list) {
  list.forEach(({ stage, pay }) => {
    const last = stage === E.D.ops.stages.length - 1;
    Sfx.play(last ? 'fanfare' : 'ship');
    toast(`<b>${last ? 'The vault is open!' : E.D.ops.stages[stage] + ' cleared!'}</b> +${payText(pay)}.`, last ? 'spr:star' : 'spr:skull', 6000);
    (pay.relicList || []).forEach(r => relicToast(r, 'In the vault'));
    for (let i = 0; i < (pay.crates || 0); i++) openCrate();
    opBurst(OPC.x, OPC.y, last ? 80 : 40, ['y', 'o', 'W', 'G']);
  });
  if (list.length) dirty = true;
}
// tapping the derelict in the big picture
// claiming one of the day's bounties (from the board or the panel)
function claimDailyGoal(i) { const r = E.claimDaily(S, i); if (!r) return; Sfx.play('chime'); toast(`Bounty paid: +${fmt(r.credits)} credits and ${r.parts} rare parts.`, 'spr:calendar'); if (r.crate) { toast(`All three done! Streak: <b>${r.streak}</b> day${r.streak > 1 ? 's' : ''}.`, 'spr:star'); relicToast(r.crate, 'Daily crate'); } dirty = true; structKey = ''; }
function opTap(x, y) {
  if (!E.opLive(S.op)) return;
  const n = E.tapWork(S);
  Sfx.play('tap'); opBurst(x, y, 6, ['y', 'o', 'W']); opFx.floats.push({ x, y: y - 4, s: '+' + n, col: '#ffd34d', l: 0.7 }); S.tapsEver++; E.count(S, 'taps');
  opStages(E.opWork(S, n));
  liveOp();
}

// tapping the weekly wreck in the big picture (world coordinates); TRY AGAIN once a run is over
function wkTap(wx, wy) {
  if (!wkRun) return;
  if (wkRun.end) { if (wkBtn && wx >= wkBtn[0] && wx <= wkBtn[0] + wkBtn[2] && wy >= wkBtn[1] && wy <= wkBtn[1] + wkBtn[3]) { Sfx.play('tap'); wkRun = E.newRun(S); wkFx.sparks.length = 0; wkFx.floats.length = 0; dirty = true; } return; }
  const o = wkOff(wkArt(E.weekWreck(wkRun.wk))), x = (wx - o.x) / o.z, y = (wy - o.y) / o.z;
  const i = wkHit(x, y); if (i < 0) return;
  const h = E.hitRun(wkRun, i); if (!h) return;
  S.tapsEver++; E.count(S, 'taps'); wkFx.flash[i] = 0.06; wkBurst(x, y, 4, ['y', 'o', 'W'], 30);
  if (h.broke.length) { Sfx.play('crack'); h.broke.forEach(wkBreak); if (h.chain) { Sfx.play('zap'); wkFx.floats.push({ x: wkArt(E.weekWreck(wkRun.wk)).W / 2, y: 26, s: 'CHAIN!', col: '#4fd6e8', l: 1 }); } } else Sfx.play('tap');
  if (h.done) weeklyDone();
  liveWeekly();
}
function weeklyDone() {
  const r = E.finishRun(S, wkRun); if (!r) return;
  const K = E.D.weekly, pay = payText(r);
  Sfx.play(r.medal ? 'fanfare' : 'ship');
  toast(`<b>${r.sec.toFixed(2)} seconds!</b> ${r.medal ? K.medals[r.medal] + ' medal.' : 'No medal this time.'}${r.pb ? ` A new best (was ${r.oldBest.toFixed(2)}).` : ''}${r.first ? ' First clear this week.' : ''}${pay ? ' +' + pay + '.' : ''}`, 'spr:medal', 7000);
  r.relicList.forEach(x => relicToast(x, 'The weekly wreck'));
  for (let i = 0; i < r.crates; i++) openCrate();
  Save.store(S); dirty = true; structKey = '';
}
// faction rank changes and their gifts
function repToasts(ch) {
  if (!ch || (!ch.up && !ch.down)) return;
  ch.gifts.forEach(g => {
    const f = E.FAC[g.f], n = E.rankName(g.rank);
    Sfx.play('fanfare');
    toast(`<b>${esc(f.n)}: ${n}!</b> ${BONUS_N[f.key] || f.key} +${pct(f.per * g.rank)} everywhere.` + (g.crate ? ' They sent a salvage crate.' : '') + (g.relic ? ' They sent a relic.' : '') + (g.paint ? ` Their colours are yours: <b>${esc(E.D.style.paints.find(p => p.fac === g.f).n)}</b> paint for station and drones (Station, Style).` : '') + (g.slot ? ' +1 contract slot.' : ''), 'spr:paper', 7000);
    if (g.crate) openCrate();
    if (g.relic) relicToast(g.relic, f.n);
  });
  if (ch.up && !ch.gifts.length) toast(`Back to <b>${E.rankName(ch.rank)}</b> standing.`, 'spr:paper');
  if (ch.down) toast(`Your standing slipped to <b>${E.rankName(ch.rank)}</b>.`, 'spr:paper');
}

// rooms
function roomAction(kind, id) {
  const sel = Scene.selected(), pl = E.P(S);
  if (kind === 'deck') { if (E.openDeck(S)) { toast(`Deck ${pl.decks} cut open. Three new slots.`, 'spr:crate'); Scene.select(null); } }
  if (kind === 'room' && typeof sel === 'number') { if (E.buildRoom(S, sel, id)) toast(`${E.RM[id].n} built!`, 'room:' + id); }
  if (kind === 'rup' && typeof sel === 'number') { if (E.upgradeRoom(S, sel)) toast(`${E.RM[pl.rooms[sel].t].n} is now level ${pl.rooms[sel].l}`, 'room:' + pl.rooms[sel].t); }
  if (kind === 'rclr' && typeof sel === 'number' && pl.rooms[sel]) modal(`<h2>Clear the ${esc(E.RM[pl.rooms[sel].t].n)}?</h2><p>The slot becomes empty. You do not get anything back.</p>`, 'Clear it', () => { E.clearRoom(S, sel); dirty = true; }, 'Keep it');
  dirty = true;
}

// ---------- menus ----------
function show(t, s, keep) {
  const wasHome = tab === 'home', wasTown = tab === 'colony' && sub.colony === 'town';
  tab = t; if (s) sub[t] = s; document.body.dataset.tab = t; // the sell slider shows only where you spend: Home, Yard and Station
  if (t === 'colony' && sub.colony === 'town' && !wasTown && !keep && S.colView !== S.at) { S.colView = S.at; Scene.select(null); } // Town opens on the planet you are at
  if (wasHome !== (t === 'home')) fitScene(); // Home has the taller picture
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.t === (t === 'log' ? 'home' : t))); // the Log opens from a button on Home
  $('panel').scrollTop = 0; dirty = true; structKey = '';
  follow();
}
// the picture follows the menu: each screen has a place it shows (none: the picture stays where it is)
const PLACE = {
  home: 'out',
  yard: { drones: 'bays', ups: 'refit', research: 'lab', workshop: 'shop' }, fleet: { exps: 'exps', yard: 'docks', op: 'ops', weekly: 'weekly' },
  trade: { contracts: 'board', daily: 'board', market: 'exchange', factions: 'cantina', routes: 'routes' },
  station: { outside: 'exterior', style: 'showcase', inside: 'station', crew: 'rec', pet: 'rec', defense: 'defense' },
  colony: { galaxy: 'galaxy', map: 'galaxy', town: 'colony', trade: 'colony' },
};
const placeOf = (t, s) => { const p = PLACE[t]; return p && typeof p === 'object' ? p[s] || null : p || null; };
function follow() {
  const want = placeOf(tab, currentScreen()[0]), now = Scene.view();
  document.body.dataset.sub = currentScreen()[0]; // Yard, Research hides the sell bar: the list below explains the tree instead
  if (!want || want === now || now === 'fight' || Dogfight.active()) return; // a fight in progress keeps the picture
  if ((want === 'station' || want === 'rec') && !S.feat.interior) return;
  if (want === 'out') { Sfx.play('whooshOut'); Galaxy.unfocus(); Scene.leave(); }
  else { Scene.enter(want); Sfx.play('whoosh'); if (want === 'lab' && labSel) LabTree.focus(labSel); }
  Scene.select(null);
}
const subOpen = (t, sc) => !sc[4] || sc[4](S);
const tabOpen = t => SCREENS[t].some(sc => subOpen(t, sc));
function currentScreen() {
  const list = SCREENS[tab].filter(sc => subOpen(tab, sc));
  if (!list.length) { show('yard'); return SCREENS.yard[0]; }
  let sc = list.find(x => x[0] === sub[tab]); if (!sc) { sc = list[0]; sub[tab] = sc[0]; }
  return sc;
}
function drawSub() {
  const list = SCREENS[tab].filter(sc => subOpen(tab, sc));
  $('sub').innerHTML = list.length > 1 ? list.map(sc => `<button data-s="${sc[0]}" class="${sub[tab] === sc[0] ? 'on' : ''}">${sc[1]}<i class="dot" hidden></i></button>`).join('') : '';
  $('sub').hidden = list.length < 2;
}
// structure changes (what rows exist) only when something meaningful changed
let structKey = '', panelDown = false;
$('panel').addEventListener('pointerdown', () => { panelDown = true; });
addEventListener('pointerup', () => { panelDown = false; }); addEventListener('pointercancel', () => { panelDown = false; });
function menuBusy() {
  const a = document.activeElement, t = $('saveTxt');
  return !!(a && $('view').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!(t && !t.hidden);
}
function structure() {
  const pl = E.P(S), sc = currentScreen();
  const key = [tab, sub[tab], bulk, S.at, S.reached, S.galaxy, JSON.stringify(pl.own), Object.keys(S.ups).length, JSON.stringify(pl.mods), E.D.defense.mods.map(g => E.gLv(S, g.id)).join(), !!S.feat.defense, JSON.stringify(S.rift || {}), E.riftOpen(S), E.D.modules.filter(m => E.moduleUnlocked(S, m.id)).length,
    openUps().map(u => u.id).join(), JSON.stringify(S.research), S.deep, S.charts, Object.keys(S.perks).length, E.canTravel(S), E.canWarp(S), Object.keys(S.feat).length,
    tab === 'fleet' ? (S.sigs || []).map(g => g.id).join() + expPick + expFleet.join() + E.freeShips(S).length + ':' + S.exps.length + JSON.stringify(S.yard || []) + yardSel + ':' + yardSlot + (sub.fleet === 'yard' ? JSON.stringify(S.spares || {}) : '') + E.opReady(S) + (S.op ? S.op.h + S.op.stage + E.opLive(S.op) : '') + (S.week ? S.week.wk + ':' + S.week.best + S.week.medal : '') : 0, tab === 'log' ? Object.keys(S.ach).length + ':' + JSON.stringify(S.relics) : 0,
    Scene.view(), tab === 'colony' ? JSON.stringify(E.colony(S, Colony.view(S)), (k, v) => (k === 'next' || k === 'mineAt' || k === 'goods' ? undefined : v)) + Colony.view(S) + Scene.selected() + E.colonySites(S).length : 0,
    tab === 'station' ? JSON.stringify(S.def || 0) + (S.def ? JSON.stringify(E.def(S).fighters) + E.def(S).lead + JSON.stringify(E.def(S).tech || 0) : '') + Dogfight.active() + JSON.stringify(pl.rooms) + pl.decks + Scene.inside() + JSON.stringify(Scene.selected() ?? null) + S.crew.map(c => c.id + ':' + c.lvl + ':' + c.at).join() + S.recruits.map(r => r.id).join() + (S.story ? S.story.id + S.story.c : '') + !!storyDone + (S.shuttle ? S.shuttle.back : 0) + (S.storyLog || []).length + S.crew.map(c => c.trait || '').join() + (E.pet(S) ? E.pet(S).sp + E.pet(S).n + E.pet(S).lvl + E.pet(S).box.join() + E.happy(S) : '') : 0,
    tab === 'yard' && sub.yard === 'ups' ? lockedUps(7).map(l => l.u.id + Math.floor(l.f * 20)).join() : 0, // Coming up: redrawn as each one gets 5% closer
    tab === 'yard' ? labSel + ':' + shopSel + ':' + E.benches(S) + ':' + E.benchMap(S).join() + ':' + S.crafting.length + ':' + S.gear.length + ':' + S.gear.filter(g => g.eq).length : 0,
    tab === 'colony' && sub.colony === 'trade' ? tradeKey() : 0, tab === 'trade' && (sub.trade === 'routes' || sub.trade === 'market') ? tradeKey() : 0, tab === 'colony' && sub.colony === 'map' ? E.chartsPotential(S) : 0, tab === 'colony' && sub.colony === 'galaxy' ? galSel + ':' + Galaxy.focused() + Galaxy.station() + !!S.dealer + (S.dships || []).length + JSON.stringify(Galaxy.pick()) + Galaxy.scout() + ':' + E.routes(S).map(r => r.id + E.routeState(S, r)).join() + JSON.stringify(routePick) + E.colonyList(S).map(p => E.routeSlots(S, p)).join() + S.at : 0,
    tab === 'trade' ? mkSel + ':' + conSel + ':' + facSel + ':' + routeSel + ':' + S.contracts.map(c => c.id).join() + S.daily.day + S.daily.goals.map(g => g.done).join() : 0].join('|');
  if (key === structKey && !dirty) return;
  // nothing on the menu itself changed: wait while a finger is down on it or something is being typed or pasted, so a
  // rebuild can't swallow a tap, close the save code box or reset a slider mid-drag
  if (key === structKey && (panelDown || menuBusy())) return;
  structKey = key; dirty = false;
  drawSub();
  $('view').innerHTML = sc[2]();
  foldNotes(tab + '.' + sc[0]);
  fitCard();
}
// the planet card on the Galaxy screen sizes its text to fill the menu exactly, so it never needs scrolling
function fitCard() {
  const c = document.querySelector('#view .pcard.fit'), pn = $('panel'); if (!c) return;
  pn.scrollTop = 0;
  const fits = f => { c.style.fontSize = f + 'px'; return pn.scrollHeight <= pn.clientHeight + 1; };
  const fill = lo => { let hi = 16; if (fits(hi)) return true; if (!fits(lo)) return false; while (hi - lo > 0.2) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; } fits(lo); return true; };
  c.classList.remove('tight', 'tighter');
  if (fill(9)) return;
  c.classList.add('tight'); if (fill(8)) return;     // a very small screen: drop the extra clauses
  c.classList.add('tighter'); fill(7);                // and the description
}
// fit again whenever the menu's space changes: the picture above settling, the line over the tabs wrapping, the
// browser bar sliding away, the font arriving
let fitQ = 0; const refit = () => { if (!fitQ) fitQ = requestAnimationFrame(() => { fitQ = 0; fitCard(); }); };
addEventListener('resize', refit);
if (window.ResizeObserver) new ResizeObserver(refit).observe($('panel'));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
// explanations fold into a one-line "Info" that opens on a tap, so the menus stay short. Short status notes stay out;
// notes next to each other share one Info. Each one remembers whether you left it open. A note marked keep always stays open.
const infoOpen = (() => { try { return JSON.parse(localStorage.getItem('scrapyardOrbit.info')) || {}; } catch (e) { return {}; } })();
const INFO_MIN = 90; // characters: shorter notes are status lines and stay as they are
function foldNotes(k, root = $('view')) {
  const long = p => p.tagName === 'P' && p.classList.contains('note') && !p.classList.contains('keep') && !p.closest('details.info, button, .row') && p.textContent.trim().length >= INFO_MIN;
  let n = 0;
  [...root.querySelectorAll('p.note')].filter(long).forEach(p => {
    if (!p.isConnected || p.closest('details.info')) return;
    const group = [p]; let x = p.nextElementSibling; while (x && long(x)) { group.push(x); x = x.nextElementSibling; }
    const d = document.createElement('details'), id = k + ':' + n++; d.className = 'info';
    d.innerHTML = '<summary>Info</summary>'; p.before(d); group.forEach(g => d.append(g));
    d.open = infoOpen[id] === 1;
    d.firstChild.addEventListener('click', () => { infoOpen[id] = d.open ? 0 : 1; try { localStorage.setItem('scrapyardOrbit.info', JSON.stringify(infoOpen)); } catch (e) {} });
  });
}

// live numbers in the lists (cheap, a few times a second)
// the top bar: short numbers (at most 3 digits) so the letters (K, M, B, T, Qa...) always show; a number still too wide shrinks to fit
function topNum(id, n) {
  const b = $(id).querySelector('b'), txt = n >= 1000 && isFinite(n) && n < 1e300 ? fmt(n).replace(/^(\d)\.(\d)\d/, '$1.$2').replace(/^(\d\d)\.\d/, '$1') : fmt(n);
  if (b.textContent === txt) return;
  b.textContent = txt; b.style.fontSize = '';
  for (let fs = 15; fs >= 10 && b.scrollWidth > b.clientWidth; fs--) b.style.fontSize = fs + 'px';
}
function refresh() {
  const f = E.flows(S), pl = E.P(S);
  topNum('rScrap', pl.scrap);
  topNum('rCred', S.credits);
  $('rAlloy').hidden = !S.planets.some((_, p) => E.lv(S, 'foundry', p)) && !S.alloy; topNum('rAlloy', S.alloy);
  $('rParts').hidden = !S.partsEver && !S.parts; topNum('rParts', S.parts);
  const other = E.totalPerSec(S) - f.sps, sh = pl.ship;
  // Planets (Galaxy, Travel, Town): the line shows what the planet you are looking at makes
  const gp = tab !== 'colony' ? null : sub.colony === 'town' ? Colony.view(S) : sub.colony === 'galaxy' || sub.colony === 'map' ? (Galaxy.focused() !== null ? Galaxy.focused() : galSel === null ? S.at : galSel) : null;
  let rh;
  if (gp !== null) { // the Galaxy screen: what the picked planet makes
    const col = E.colony(S, gp), g = gp < S.planets.length ? E.flows(S, gp) : null, own = E.G[E.ownGood(gp)];
    rh = `<span class="where">${esc(planetName(gp))}</span>` + (g ? `<span><b>${fmt(g.sps)}</b> scrap/s</span><span><b>${fmt(g.credits)}</b> cr/s</span>${g.alloy > 0 ? `<span><b>${fmt(g.alloy)}</b> alloy/s</span>` : ''}` : '<span>not reached yet</span>') + (col ? `<span><b>${fmt(E.minePerHour(col))}</b> ${esc(own.n)}/h</span>` : '');
  } else
  rh = `<span class="where">${esc(planetName())}</span><span><b>${fmt(f.sps)}</b> scrap/s${other > 0 ? ` <i>+${fmt(other)} elsewhere</i>` : ''}</span><span>tap <b>${fmt(E.tapPower(S))}</b></span>${E.autoCutRate(S) ? `<span>cutter <b>${fmt(E.autoCutRate(S))}</b>/s</span>` : ''}`;
  $('rate').hidden = tab === 'fleet' || tab === 'trade'; // the Fleet and Trade screens have no use for the station's scrap line
  if ($('rate').dataset.h !== rh) { $('rate').dataset.h = rh; $('rate').innerHTML = `<div class="rin">${rh}</div>`; }
  $('sellTxt').textContent = `+${fmt(f.credits)} cr/s · keep ${fmt(f.kept)}/s`;
  const secs = u => Math.max(0, Math.ceil((u - Date.now()) / 1000)) + 's';
  const bh = (sh && sh.boss !== undefined ? `<span class="buff boss">${esc(E.D.bosses[sh.boss].n)} <i>${secs(sh.until)}</i></span>` : '') + S.buffs.map(b => `<span class="buff">${esc(b.n)} <i>${secs(b.until)}</i></span>`).join('')
    + (E.odMult(S) >= 1.1 ? `<span class="buff od">Overdrive <i>x${fmt(E.odMult(S) < 10 ? Math.round(E.odMult(S) * 10) / 10 : Math.round(E.odMult(S)))}</i></span>` : ''); // stuck: the drones push harder until production climbs again
  if ($('buffs').innerHTML !== bh) $('buffs').innerHTML = bh;
  $('buffs').hidden = !bh;
  // when the line wraps or event chips show, the bar's top edge moves up over the bottom of the picture by that much
  // (and the ticker with it), so the menu below stays put
  { const i = $('rate').firstChild, bf = $('buffs'), up = (i && i.firstElementChild ? Math.max(0, Math.round(i.offsetHeight - i.firstElementChild.offsetHeight)) : 0) + (bf.hidden ? 0 : Math.round(bf.offsetHeight + 4)), px_ = up + 'px';
    if ($('toasts').style.bottom !== px_) { $('toasts').style.bottom = px_; $('stage').style.marginBottom = up ? -up + 'px' : ''; } }
  const live = currentScreen()[3]; if (live) live();
  // dots: something to do in a menu
  const can = readyNow();
  if (Dots.off()) for (const k in can) can[k] = false; // hidden for a while (Log, Settings)
  for (const t in SCREENS) {
    const b = document.querySelector(`#tabs [data-t="${t}"]`); if (!b) continue; b.hidden = !tabOpen(t);
    const any = SCREENS[t].some(sc => can[t + ':' + sc[0]] && subOpen(t, sc));
    b.querySelector('.dot').hidden = !any || tab === t;
  }
  document.querySelectorAll('#sub button').forEach(b => { b.querySelector('.dot').hidden = !can[tab + ':' + b.dataset.s] || sub[tab] === b.dataset.s; });
}

// what can be done right now, menu by menu (the orange dots, and the Ready now list on Home)
function readyNow() {
  const pl = E.P(S);
  return {
    'yard:ups': openUps().some(u => S.credits >= E.upgradeCost(S, u)),
    'station:outside': E.D.modules.some(m => E.moduleUnlocked(S, m.id) && E.lv(S, m.id) < m.max && E.canPay(S, E.moduleCost(S, m.id, E.lv(S, m.id)))) || (E.gOpen(S) && E.D.defense.mods.some(g => E.gLv(S, g.id) < E.D.defense[g.id].max && E.canPay(S, E.gCost(S, g.id)))) || (E.riftOpen(S) && E.D.rift.mods.some(g => E.riftLv(S, g.id) < E.D.rift[g.id].max && E.canPay(S, E.riftCost(S, g.id)))),
    'station:inside': S.feat.interior && (pl.decks < E.D.interior.decks && E.canPay(S, E.deckCost(S)) || pl.rooms.slice(0, pl.decks * 3).some(r => !r) && E.canPay(S, E.roomCost(S, 'bunk', 0))),
    'colony:town': S.feat.colony && (E.colonyList(S).some(p => E.colony(S, p).dmg >= 0) || E.colonySites(S).some(p => E.canFound(S, p)) && E.canPay(S, E.foundCost(S))),
    'station:crew': !!S.story || S.feat.crew && E.crewHere(S).length < E.beds(S) && (S.recruits.length > 0 && S.credits >= E.hireCost(S) || !S.shuttle && Date.now() >= S.recruitAt) || !!S.feat.mascot && (!E.pet(S) || E.pet(S).box.length >= E.D.petCfg.box), // the pet lives on the Crew screen
    'yard:research': E.D.research.some(r => E.researchOpen(S, r) && S.parts >= E.researchCost(S, r)),
    'yard:workshop': S.feat.workshop && S.crafting.length < E.benches(S) && S.alloy >= E.craftCost(S).alloy && S.parts >= E.craftCost(S).parts && S.gear.length + S.crafting.length < E.GEAR_MAX,
    'fleet:op': E.opReady(S),
    'fleet:weekly': !!S.feat.weekly && !(S.week && S.week.wk === E.weekNo() && S.week.clears),
    'colony:map': E.canTravel(S) || (E.canWarp(S) && E.chartsPotential(S) >= 1),
    'fleet:exps': S.feat.expeditions && (S.exps.some(e => Date.now() >= e.end) || E.canLaunch(S) && (E.D.dests.some(d => E.siteOpen(S, d)) || E.sigs(S).length > 0)), // a free ship AND somewhere to send it
    'colony:galaxy': !!S.feat.expeditions && !S.dealer, // Rusk's free starter ship is waiting
    'trade:market': !!S.feat.freight && E.holdN(S) >= E.D.trade.hold,
    'trade:routes': !!S.feat.freight && E.colonyList(S).some(p => E.routes(S).filter(r => r.p === p).length < E.routeSlots(S, p)),
    'trade:contracts': S.contracts.some(c => E.contractReady(S, c)),
    'trade:daily': S.daily.goals.some(g => !g.done && E.dailyProgress(S, g) >= g.a),
  };
}

// ---------- events ----------
// the page itself must never scroll (a closing keyboard or a stray swipe could leave the tab bar off screen)
const unscroll = () => { if (scrollX || scrollY) scrollTo(0, 0); const r = document.documentElement; if (r.scrollTop) r.scrollTop = 0; if (document.body.scrollTop) document.body.scrollTop = 0; };
addEventListener('scroll', unscroll, { passive: true }); addEventListener('resize', unscroll);
if (window.visualViewport) visualViewport.addEventListener('resize', unscroll);
document.addEventListener('focusout', () => setTimeout(unscroll, 300));
document.querySelectorAll('img[data-icon]').forEach(im => { im.src = icon(im.dataset.icon); });
// tabs switch as the finger goes down (not when it lifts), which feels instant on a phone
const press = e => e.button === 0 || e.pointerType !== 'mouse';
$('tabs').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && press(e)) { Sfx.play('tab'); show(b.dataset.t); redrawNow(); } });
// a soft click for every other button (purchases add their own sound on top)
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('#tabs, #sub')) Sfx.play(b.disabled ? 'no' : 'click'); }, true);
$('sub').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || !press(e)) return;
  Sfx.play('click'); show(tab, b.dataset.s);
  redrawNow();
});
// redraw the menus on the same frame as the tap, instead of waiting for the next list update
const redrawNow = () => { structure(); refresh(); slow = 0; };
document.addEventListener('click', redrawNow);
document.addEventListener('change', redrawNow);
$('view').addEventListener('input', e => { const k = e.target.dataset.snd; if (k) { Sfx.set(k, +e.target.value / 100); if (k === 'vol') Sfx.play('buy'); } });
$('view').addEventListener('change', e => {
  const a = e.target.dataset.assign; if (!a) return;
  const c = S.crew.find(x => x.id === +a); if (c) { c.at = +e.target.value; E.touch(S); dirty = true; toast(`${esc(c.n)} moves to ${esc(planetName(c.at))}.`, faceKey(c)); }
});
$('view').addEventListener('click', e => {
  const b = e.target.closest('button') || e.target.closest('[data-ctitle]'); if (!b || b.disabled) return;
  const d = b.dataset, now = Date.now();
  if (d.gch !== undefined) { guideChap = d.gch || null; if (guideChap) { const first = { start: 'basics', grow: 'drones', people: 'crew', lab: 'lab', space: 'planets', trade: 'contracts', long: 'ach' }[guideChap]; guideOpen.add(first); } dirty = true; structKey = ''; $('panel').scrollTop = 0; }
  else if (d.sndOn !== undefined) { Sfx.set('on', !Sfx.on); Sfx.unlock(); dirty = true; structKey = ''; }
  else if (d.n) { bulk = d.n; dirty = true; }
  else if (d.h) buyHelper(d.h);
  else if (d.u) buyUpgrade(d.u);
  else if (d.m) buildModule(d.m);
  else if (d.r) buyResearch(d.r);
  else if (d.ssel !== undefined) { shopSel = null; }
  else if (d.lsel !== undefined) { labSel = d.lsel === 'none' ? null : d.lsel; if (labSel) LabTree.focus(labSel); $('panel').scrollTop = 0; }
  else if (d.deep) buyDeep();
  else if (d.p) buyPerk(d.p);
  else if (d.go) goTo(+d.go);
  else if (d.hgo) { const [t2, s2] = d.hgo.split(':'); Sfx.play('click'); show(t2, s2); }
  else if (d.travel) travel();
  else if (d.goIn) goInside();
  else if (d.goDef) goDefense();
  else if (d.gm) buildGmod(d.gm);
  else if (d.rm) { if (E.riftBuild(S, d.rm)) { const g = E.RIFT[d.rm], l = E.riftLv(S, d.rm); Sfx.play('build'); Save.store(S); toast(d.rm === 'gate' ? (l >= 5 ? '<b>The Rift Gate is finished.</b> The way into the next universe is open: warp from Planets, Travel.' : `<b>Rift Gate</b>: stage ${l} of 5 built.`) : `<b>${esc(g.n)}</b> is now level ${l}.`, 'mod:' + d.rm, 5000); structKey = ''; } dirty = true; }
  else if (d.dbuild) { const f = E.buildFighter(S, d.dbuild); if (f) { Sfx.play('build'); toast(`<b>${esc(f.n)}</b>, a ${esc(E.FT[f.t].n)}, rolls into the hangar.`, 'spr:rocket'); fSel.t = null; } dirty = true; structKey = ''; }
  else if (d.ftile) { // tap to see a fighter type; tap it again to build it
    const id = d.ftile, again = fSel.t === id; fSel.t = id;
    if (again && E.fighterOpen(S, id)) { if (E.canPay(S, E.fighterCost(S, id))) { const f = E.buildFighter(S, id); if (f) { Sfx.play('build'); toast(`<b>${esc(f.n)}</b>, a ${esc(E.FT[f.t].n)}, rolls into the hangar.`, 'spr:rocket'); fSel.t = null; } } else toast(`Not enough for the <b>${esc(E.FT[id].n)}</b>.`, 'spr:credits'); }
    else Sfx.play('blip');
    dirty = true; structKey = ''; }
  else if (d.dup) { const f = E.fighter(S, +d.dup); if (E.upgradeFighter(S, +d.dup)) { Sfx.play('build'); toast(`<b>${esc(f.n)}</b> is now level ${f.lv}.`, 'spr:wrench'); } dirty = true; }
  else if (d.dlead) { E.def(S).lead = +d.dlead; const f = E.fighter(S, +d.dlead); if (f) f.home = 0; Sfx.play('blip'); dirty = true; }
  else if (d.dhome) { const f = E.fighter(S, +d.dhome); if (f) { f.home = f.home ? 0 : 1; Sfx.play('blip'); } dirty = true; }
  else if (d.dscrap) { const f = E.fighter(S, +d.dscrap); if (f) modal(`<h2>Scrap ${esc(f.n)}?</h2><p>The bay is freed. You do not get anything back.</p>`, 'Scrap it', () => { E.scrapFighter(S, f.id); Scene.select(null); dirty = true; }, 'Keep it'); }
  else if (d.dfight !== undefined) launchFight(d.dfight === 'practice');
  else if (d.htab) { hTab.v = d.htab; Sfx.play('blip'); dirty = true; structKey = ''; }
  else if (d.tech) { const T = E.TECH[d.tech]; if (E.buyTech(S, d.tech)) { Sfx.play('build'); toast(`<b>${esc(T.n)}</b> is now level ${E.techLv(S, d.tech)}.`, T.ico); } dirty = true; structKey = ''; }
  else if (d.dsel !== undefined) { const cur = Scene.selected(); Scene.select(cur && cur.bay === +d.dsel ? null : { bay: +d.dsel }); Sfx.play('blip'); dirty = true; structKey = ''; }
  else if (d.leave) goOutside();
  else if (d.opgo) { const op = E.startOp(S, now); if (op) { Sfx.play('fanfare'); toast(`The <b>${esc(E.hulkOf(op).n)}</b> is parked nearby. Tap it to start cutting!`, 'spr:skull'); } dirty = true; }
  else if (d.ysel !== undefined) { yardSel = d.ysel === '' ? null : +d.ysel; yardSlot = null; $('panel').scrollTop = 0; dirty = true; }
  else if (d.keel) { const sh = E.layKeel(S, +d.keel); if (sh) { Sfx.play('build'); toast(`Keel laid for the <b>${esc(sh.n)}</b>. Fill its slots with spare sections.`, 'spr:wrench'); yardSel = sh.id; yardSlot = 0; } dirty = true; }
  else if (d.yslot !== undefined) { yardSlot = yardSlot === +d.yslot ? null : +d.yslot; dirty = true; }
  else if (d.yfit) { const r = E.fitSection(S, yardSel, yardSlot, d.yfit); if (r) { Sfx.play('build'); const sh = E.yardShip(S, yardSel); if (r === 'done') { Sfx.play('fanfare'); toast(`The <b>${esc(sh.n)}</b> is finished! It flies expeditions now (Fleet, Expeditions).`, 'spr:rocket', 6000); yardSlot = null; } else { const k = sh.secs.findIndex(t => !t); yardSlot = k >= 0 ? k : null; } } dirty = true; }
  else if (d.yname) { E.renameShip(S, yardSel); dirty = true; }
  else if (d.ypaint) { E.repaintShip(S, yardSel, +d.ypaint); dirty = true; }
  else if (d.yscrap) { const sh = E.yardShip(S, yardSel); if (sh) modal(`<h2>Scrap the ${esc(sh.n)}?</h2><p>Its berth is freed. You do not get the spares back.</p>`, 'Scrap it', () => { E.scrapShip(S, sh.id); yardSel = null; dirty = true; }, 'Keep it'); }
  else if (d.colp !== undefined) { S.colView = +d.colp; Scene.select(null); dirty = true; }
  else if (d.colGo) goColony();
  else if (d.found) foundColony();
  else if (d.cb) colAction('cb', d.cb);
  else if (d.cup) colAction('cup');
  else if (d.cfix) colAction('cfix');
  else if (d.cclr) colAction('cclr');
  else if (d.deck) roomAction('deck');
  else if (d.room) roomAction('room', d.room);
  else if (d.rup) roomAction('rup');
  else if (d.rclr) roomAction('rclr');
  else if (d.hire) { const m = E.hire(S, +d.hire); if (m) { toast(`<b>${esc(m.n)}</b> joins the crew (${E.ROLE[m.role].n}).`, faceKey(m)); dirty = true; } }
  else if (d.dismiss) { const c = S.crew.find(x => x.id === +d.dismiss); if (c) modal(`<h2>Let ${esc(c.n)} go?</h2><p>They leave the crew for good, with all their levels.</p>`, 'Let go', () => { E.dismiss(S, c.id); dirty = true; }, 'Keep them'); }
  else if (d.story !== undefined) storyAnswer(+d.story);
  else if (d.ctitle) { const id = +d.ctitle; titleOpen.has(id) ? titleOpen.delete(id) : titleOpen.add(id); dirty = true; structKey = ''; }
  else if (d.storyOk) { storyDone = null; dirty = true; structKey = ''; }
  else if (d.wktab) { wkTab = d.wktab; dirty = true; }
  else if (d.wkagain) { wkRun = E.newRun(S); wkFx.sparks.length = 0; dirty = true; }
  else if (d.adopt) { const p = E.adopt(S, d.adopt); if (p) { Sfx.play('fanfare'); toast(`Welcome aboard, <b>${esc(p.n)}</b> the ${esc(E.PT[p.sp].n)}! Find it wandering inside the station.`, 'pet:' + p.sp, 6000); dirty = true; } }
  else if (d.pcollect) petTap();
  else if (d.ppat) { E.petPet(S); Interior.love(Scene.time()); Sfx.play('blip'); toast(`You pat ${esc(E.pet(S).n)}. Happy for ${E.D.petCfg.happyMin} minutes.`, 'pet:' + E.pet(S).sp); dirty = true; }
  else if (d.pname) { E.renamePet(S); dirty = true; }
  else if (d.pswap) { if (E.swapPet(S, d.pswap)) { toast(`${esc(E.pet(S).n)} is now a ${esc(E.PT[d.pswap].n)}. Same old friend.`, 'pet:' + d.pswap); dirty = true; } }
  else if (d.shut !== undefined) { if (E.sendShuttle(S, d.shut === 'hub' ? null : +d.shut, now)) { Sfx.play('build'); dirty = true; structKey = ''; } }
  else if (d.craft) { if (E.startCraft(S, d.craft, now, typeof shopSel === 'number' ? shopSel : -1)) { shopSel = null; toast(`Crafting a ${esc(E.RC[d.craft].n)}…`, 'gear:' + d.craft); dirty = true; } }
  else if (d.eq) { E.equip(S, +d.eq); dirty = true; }
  else if (d.gscrap) { const g = S.gear.find(x => x.id === +d.gscrap); if (g) modal(`<h2>Scrap this ${esc(E.D.quality[g.q].n)} ${esc(E.RC[g.r].n)}?</h2><p>You get back ${fmt(Math.floor((g.cost || 0) * E.D.craft.salvage))} alloy.</p>`, 'Scrap it', () => { E.scrapGear(S, g.id); dirty = true; }, 'Keep it'); }
  else if (d.epick !== undefined) { pickExp(d.epick || null); $('panel').scrollTop = 0; dirty = true; structKey = ''; }
  else if (d.fsel) { expFleet = expFleet.includes(d.fsel) ? expFleet.filter(k => k !== d.fsel) : [...expFleet, d.fsel]; Sfx.play('blip'); dirty = true; }
  else if (d.fsug) { expSug = !expSug; Sfx.play('blip'); dirty = true; structKey = ''; } // the ship list: best for this place first, or smallest first
  else if (d.fgo) launchExp();
  else if (d.collect) collectExp(+d.collect);
  else if (d.routesel !== undefined) { routeSel = d.routesel === '' ? null : +d.routesel; Sfx.play(routeSel === null ? 'tab' : 'blip'); $('panel').scrollTop = 0; dirty = true; structKey = ''; }
  else if (d.facsel) { facSel = d.facsel; Sfx.play('blip'); $('panel').scrollTop = 0; dirty = true; structKey = ''; }
  else if (d.consel !== undefined) { conSel = d.consel === '' ? null : +d.consel; $('panel').scrollTop = 0; dirty = true; structKey = ''; }
  else if (d.claim) { const r = E.claimContract(S, +d.claim); if (r) { toast(`Contract done: +${fmt(r.credits)} credits${r.parts ? ` and ${r.parts} rare parts` : ''}.${r.f ? ` ${esc(E.FAC[r.f].n)} +${r.rep}` + (r.rival ? `, ${esc(E.FAC[r.rival].n)} -${E.D.facCfg.rivalLoss}` : '') + '.' : ''}`, 'spr:paper'); relicToast(r.relic, 'Contract bonus'); repToasts(r.change); repToasts(r.rivalChange); dirty = true; } }
  else if (d.daily) claimDailyGoal(+d.daily);
  else if (d.tsell) { const [w, g] = d.tsell.split(':'), n = w === 'hold' ? (S.hold || {})[g] : (E.goodsOf(E.colony(S, +w))[g] || 0), got = w === 'hold' ? E.sellHold(S, g, n) : E.sellTown(S, +w, g, n); if (got) { Sfx.play('buy'); toast(`Sold ${n} ${esc(E.G[g].n)} at ${esc(planetName(w === 'hold' ? S.at : +w))} for <b>${fmt(got)}</b> credits.`, 'spr:credits'); } dirty = true; }
  else if (d.rnew !== undefined) { routePick = { p: +d.rnew, g: null }; dirty = true; }
  else if (d.rg) { if (routePick) routePick.g = d.rg; dirty = true; }
  else if (d.rq !== undefined) pickRouteTo(+d.rq);
  else if (d.rcancel) { routePick = null; dirty = true; }
  else if (d.rstop) { E.removeRoute(S, +d.rstop); dirty = true; }
  else if (d.gsel !== undefined) { galSel = +d.gsel; dirty = true; }
  else if (d.gback) { Galaxy.unfocus(); Sfx.play('whoosh'); dirty = true; }
  else if (d.gtrade) { Galaxy.enterStation(); Sfx.play('whoosh'); dirty = true; } // through the doors to Rusk's counter
  else if (d.gstation) { goGalaxy(); Galaxy.focusStation(); Sfx.play('whoosh'); dirty = true; }
  else if (d.dmeet) { if (E.meetDealer(S)) { Sfx.play('fanfare'); toast(`Rusk hands you the keys to the <b>Rattler</b>. It is in your Shipyard and flies expeditions to nearby places (Fleet, Expeditions).`, 'site:yard', 6000); Save.store(S); } dirty = true; }
  else if (d.gscout) { Galaxy.toggleScout(); Sfx.play('blip'); dirty = true; }
  else if (d.gfound !== undefined) foundAt(+d.gfound);
  else if (d.gclaim !== undefined) { const p = +d.gclaim; if (E.claimSite(S, p, Galaxy.pick())) { Galaxy.clearPick(); Sfx.play('build'); toast(`${esc(E.town(p).town)} stakes its claim.`, 'col:mine'); Save.store(S); } dirty = true; }
  else if (d.globe !== undefined) { const p = +d.globe; galSel = p; goGalaxy(); Galaxy.focus(p); dirty = true; }
  else if (d.galaxy) goGalaxy();
  else if (d.gtown !== undefined) { S.colView = +d.gtown; Scene.select(null); goColony(true); }
  else if (d.tradego || d.gomarket) show('trade', 'market');
  else if (d.mk) { const [k, side, f] = d.mk.split(':'); marketTrade(k, side, +f); }
  else if (d.pk) { const [k, side] = d.pk.split(':'); openPicker(k, side); }
  else if (b.id === 'warpBtn') doWarp();
  else if (b.id === 'bSave') { Save.store(S); toast('Saved.'); }
  else if (b.id === 'bUpdate') checkUpdate(b);
  else if (d.relic) { relSel.id = relSel.id === d.relic ? null : d.relic; Sfx.play('blip'); dirty = true; structKey = ''; }
  else if (d.achi) { achSel.id = achSel.id === d.achi ? null : d.achi; Sfx.play('blip'); dirty = true; structKey = ''; }
  else if (d.stile) { // tap to see it (or use it, if owned); tap an unowned one again to buy it
    const [kind, id] = d.stile.split(':'), it = E.styleItem(kind, id), again = styleSel[kind] === id; styleSel[kind] = id;
    if (E.styleOwned(S, kind, id)) styleTap(kind, id);
    else if (again && !it.fac && !it.uq) { if (S.credits >= E.styleCost(S, kind, id)) styleTap(kind, id); else toast(`Not enough credits for the <b>${esc(it.n)}</b>.`, 'spr:credits'); }
    dirty = true; structKey = ''; }
  else if (d.sty) { const [kind, id] = d.sty.split(':'); styleTap(kind, id); }
  else if (d.notify !== undefined) {
    Notify.toggle().then(r => { toast({ on: 'Notifications on. You will hear about expeditions, crafting, full storage and new daily goals while the game is in the background.', off: 'Notifications off.', denied: 'Notifications are blocked for this app. Allow them in your phone settings (Apps, Chrome or Scrapyard Orbit, Notifications), then try again.', unsupported: 'This browser cannot show notifications.' }[r], 'spr:calendar', 6000); structKey = ''; dirty = true; redrawNow(); });
  }
  else if (d.dots !== undefined) { Dots.hideFor(+d.dots); structKey = ''; }
  else if (d.full !== undefined) { Full.toggle(); structKey = ''; }
  else if (d.size) { const [k, v] = d.size.split(':'); S.sizes = { ...(S.sizes || {}), [k]: +v }; fitScene(); dirty = true; structKey = ''; }
  else if (b.id === 'bExport') { const t = $('saveTxt'); t.hidden = false; t.value = Save.exportText(S); t.select(); try { navigator.clipboard.writeText(t.value); toast('Save code copied.'); } catch (_) { } }
  else if (b.id === 'bImport') { const t = $('saveTxt'); if (t.hidden || !t.value.trim()) { t.hidden = false; t.value = ''; t.focus(); toast('Paste a save code, then press Load again.'); return; } try { S = Save.importText(t.value); newSave(); afterMove(); Save.store(S); toast('Save loaded.'); } catch (err) { toast('That save code did not work.'); } }
  else if (b.id === 'bWipe') modal('<h2>Erase everything?</h2><p>This deletes your save on this device. It cannot be undone.</p>', 'Erase', () => { Save.wipe(); S = E.fresh(); newSave(); afterMove(); Save.store(S); }, 'Keep my save');
});
// lost cargo from a wreck: where it went
function cargoToast(c) {
  const g = E.G[c.g], what = `<b>${c.n} ${esc(g.n)}</b>`;
  const where = c.down ? `sent down to the warehouse in <b>${esc(E.town(S.at).town)}</b>` : c.up ? 'stowed in the station hold (Planets, Goods)' : '';
  Sfx.play('chime');
  toast(`Lost cargo! ${what}${where ? ' ' + where : ''}.${c.lost ? ` No room for ${c.lost === c.n ? 'it' : c.lost}: build a Warehouse${E.colony(S, S.at) ? '' : ' in a town on this planet'}.` : ''}`, 'col:store', 5000);
  dirty = true;
}
// expeditions: pick a place (a suggested fleet comes with it), and launch
function pickExp(id) { expPick = id; expFleet = []; }
function launchExp() {
  const site = E.site(S, expPick), P = site && E.launchFleet(S, expPick, expFleet, Date.now());
  if (P) { Sfx.play('ship'); toast(`${P.list.length > 1 ? `A fleet of <b>${P.list.length}</b>` : `<b>${esc(P.list[0].n)}</b>`} launched to <b>${esc(site.n)}</b>.`, 'spr:rocket'); expPick = null; expFleet = []; Save.store(S); }
  dirty = true; structKey = '';
}
function collectExp(i) {
  const e = S.exps[i]; if (!e) return;
  const name = E.expName(S, e), r = E.collect(S, i);
  if (!r) return;
  toast(`Back from <b>${esc(name)}</b>: ${lootText(r)}${r.short ? r.short.map(a => a === 'guns' ? ' Raiders took part of the haul: send more guns next time.' : ' Some of it went over their heads: send more science next time.').join('') : ''}`, 'spr:rocket', r.short ? 6000 : 3800);
  relicToast(r.relic, name);
  if (r.recruit) toast(`They brought back a survivor: <b>${esc(r.recruit.n)}</b> wants to join (see Crew).`, faceKey(r.recruit));
  dirty = true;
}
// ---- the Market's buy / sell picker: how many, what it comes to, and a confirm ----
let pk = null; // { k, side, n } while the picker is open
const PKN = { alloy: 'alloy', parts: 'rare parts', scrap: 'kept scrap' };
const pkName = k => PKN[k] || E.G[k].n.toLowerCase();
function pkHave(k) { return E.G[k] ? E.haveHere(S, k) : k === 'scrap' ? E.P(S).scrap : S[k]; }
function pkPrice(k, side) { const now = Date.now(); return E.G[k] ? (side === 'buy' ? E.buyPrice(S, k, now) : E.goodPrice(S, S.at, k, now) * (1 - E.D.trade.localFee)) : E.price(S, k, side === 'buy', now); }
const pkWhole = k => !!E.G[k] || k === 'parts';
// the most you could pick: all you have when selling; when buying, goods are capped by room (credits are checked, not capped)
const pkSellable = k => E.G[k] ? pkHave(k) : E.sellable(S, k);
function pkCap(k, side) { return side === 'sell' ? (pkWhole(k) ? Math.floor(pkSellable(k)) : pkSellable(k)) : E.G[k] ? E.buyRoom(S) : Infinity; }
function pkAfford(k) { const m = S.credits / pkPrice(k, 'buy'); return pkWhole(k) ? Math.floor(m) : m; }
// steps go 1, 2, 5, 10, 20, 50...
const LAD = i => +([1, 2, 5][i % 3] + 'e' + Math.floor(i / 3));
function pkStep(n, dir) { let i = 0; if (dir > 0) { while (LAD(i) <= n * 1.0000001 && i < 400) i++; return LAD(i); } while (LAD(i + 1) < n * 0.9999999 && i < 400) i++; return LAD(i) < n ? LAD(i) : n; }
function openPicker(k, side) {
  if (!E.G[k] ? false : !S.feat.freight) return;
  const cap = pkCap(k, side);
  if (side === 'sell' && cap <= 0) { Sfx.play('no'); toast(!E.G[k] && pkHave(k) > 0 ? `What you bought at the market can't be sold back. Spend it first.` : `You have no ${pkName(k)} here to sell.`); return; }
  if (side === 'buy' && cap <= 0) { Sfx.play('no'); toast('No room: the hold and the warehouse here are full.', 'spr:crate'); return; }
  // start at about a quarter of what you have (selling), or of what you can afford (buying)
  const top = side === 'sell' ? cap : Math.min(cap, pkAfford(k)); let n = 1; while (pkStep(n, 1) <= top / 4) n = pkStep(n, 1);
  if (E.G[k] && side === 'sell') n = cap; if (n > cap) n = cap;
  modal(`<h2>${side === 'buy' ? 'Buy' : 'Sell'} ${pkName(k)}</h2><p class="pkq">How many?</p>
    <div class="pkrow"><button data-pq="down">−</button><b id="pkN"></b><button data-pq="up">+</button></div>
    <div class="btns pkq"><button data-pq="one">1</button><button data-pq="half">Half</button><button data-pq="max">Max</button></div>
    <p id="pkC"></p><p class="note" id="pkI"></p>`, side === 'buy' ? 'Buy' : 'Sell', () => pkDo(k, side), 'Cancel');
  pk = { k, side, n }; pkLive();
}
function pkLive() {
  if (!pk || $('modal').hidden) return;
  const { k, side } = pk, pr = pkPrice(k, side), cap = pkCap(k, side), top = side === 'sell' ? cap : Math.min(cap, Math.max(1, pkAfford(k)));
  pk.n = Math.min(pk.n, cap); const tot = pk.n * pr, ok = pk.n > 0 && (side === 'sell' || S.credits >= tot);
  $('pkN').textContent = fmt(pk.n);
  $('pkC').innerHTML = side === 'sell' ? `You get <b>${fmt(tot)}</b> credits.` : ok ? `Costs <b>${fmt(tot)}</b> credits.` : `<span class="down">Not enough credits: costs ${fmt(tot)}, you have ${fmt(S.credits)}.</span>`;
  $('pkI').innerHTML = `${fmt(pr)} each, the fee included. ` + (side === 'sell' ? `You have ${fmt(pkHave(k))}${!E.G[k] && E.held(S, k) > 0 ? `, ${fmt(E.held(S, k))} of it bought here (that can't be sold back)` : ''}.` : `You have ${fmt(S.credits)} credits${E.G[k] ? `, room for ${cap}` : ''}.`);
  $('mOk').disabled = !ok; $('mOk').textContent = (side === 'buy' ? 'Buy ' : 'Sell ') + fmt(pk.n);
  document.querySelectorAll('#mBody [data-pq]').forEach(b => { const q = b.dataset.pq; b.disabled = (q === 'down' || q === 'one') ? pk.n <= 1 : q === 'up' ? pk.n >= cap : q === 'max' ? Math.abs(pk.n - top) <= top * 1e-9 : false; });
}
$('mBody').addEventListener('click', e => {
  const b = e.target.closest('[data-pq]'); if (!b || !pk) return;
  const q = b.dataset.pq, cap = pkCap(pk.k, pk.side), top = pk.side === 'sell' ? cap : Math.min(cap, Math.max(1, pkAfford(pk.k)));
  pk.n = q === 'up' ? Math.min(cap, pkStep(pk.n, 1)) : q === 'down' ? Math.max(1, pkStep(pk.n, -1)) : q === 'one' ? 1 : q === 'max' ? top : Math.max(1, pkWhole(pk.k) ? Math.floor(top / 2) : top / 2);
  Sfx.play('blip'); pkLive();
});
function pkDo(k, side) {
  const n = pk ? pk.n : 0, before = S.credits, name = pkName(k); pk = null;
  let ok;
  if (E.G[k]) ok = side === 'buy' ? E.buyGood(S, k, n) : E.sellHere(S, k, n);
  else ok = E.trade(S, k, n, side === 'buy');
  if (ok) { Sfx.play('buy'); toast(side === 'buy' ? `Bought ${fmt(n)} ${name} for <b>${fmt(before - S.credits)}</b> credits.` : `Sold ${fmt(n)} ${name} for <b>${fmt(S.credits - before)}</b> credits.`, 'spr:credits'); }
  else { Sfx.play('no'); toast(side === 'buy' ? 'Could not buy: the price moved, or there is no room.' : 'Could not sell that many.'); }
  dirty = true; structKey = '';
}
function marketTrade(k, side, f) {
  const have = k === 'scrap' ? E.P(S).scrap : S[k];
  let amt = side === 'sell' ? have * f : S.credits * f / E.price(S, k, true);
  if (k === 'parts') amt = Math.floor(amt);
  if (amt <= 0) { toast(side === 'sell' ? 'Nothing to sell.' : 'Not enough credits for even one.'); return; }
  const before = S.credits;
  if (E.trade(S, k, amt, side === 'buy')) toast(side === 'sell' ? `Sold ${fmt(amt)} ${RES[k] || 'scrap'} for ${fmt(S.credits - before)} credits.` : `Bought ${fmt(amt)} ${RES[k]} for ${fmt(before - S.credits)} credits.`, 'spr:graph');
  dirty = true;
}
function syncShare() { $('share').value = Math.round(E.P(S).sellShare * 100); $('shareTxt').textContent = $('share').value + '%'; }
$('share').addEventListener('input', () => { E.P(S).sellShare = $('share').value / 100; $('shareTxt').textContent = $('share').value + '%'; });
syncShare();
document.addEventListener('visibilitychange', () => { if (document.hidden) Save.store(S); });
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); Save.store(S); toast('Saved.'); } });

// ---------- updates: compare version.json on the server with the one this copy started with ----------
let BUILD = {};
fetch('version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { BUILD = v; dirty = true; }).catch(() => {});
async function checkUpdate(btn) {
  btn.disabled = true; btn.textContent = 'Checking…';
  Save.store(S);
  try {
    const v = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json());
    if (v.build && v.build !== BUILD.build) {
      toast(`Build ${v.build} found${v.note ? ': ' + esc(v.note) : ''}. Updating…`, 'spr:star', 6000);
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
      setTimeout(() => location.reload(), 900);
      return;
    }
    toast(`You have the newest version (build ${BUILD.build || '?'}).`, 'spr:star');
  } catch (e) { toast('Could not reach GitHub. Check your connection and try again.'); }
  btn.disabled = false; btn.textContent = 'Check for update';
}

// ---------- the loop ----------
let bossKey = (() => { const sh = E.P(S).ship; return sh && sh.boss !== undefined ? sh.seed + ':' + sh.until : ''; })();
// ---------- phone notifications ----------
// While the app is in the background, timers ring for things that finish then (expeditions, crafting, full storage, new daily goals).
// Phones pause apps that stay in the background for long, so these are best effort: a closed app cannot ring without a push server.
const Notify = (() => {
  const KEY = 'scrapyardOrbit.notify';
  let on = localStorage.getItem(KEY) === '1', timers = [];
  const ok = () => on && 'Notification' in window && Notification.permission === 'granted';
  async function ring(title, body, tag) {
    if (!ok() || document.visibilityState === 'visible') return;
    try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(title, { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); }
    catch (e) { try { new Notification(title, { body, tag, icon: 'icons/icon-192.png' }); } catch (_) { } }
  }
  function upcoming(now) {
    const out = [];
    S.exps.forEach(e => { if (e.end > now) out.push([e.end, 'Expedition home', `Your fleet is back from ${E.expName(S, e)}. Collect it in Fleet.`, 'exp' + e.end]); });
    if (E.pet(S) && E.pet(S).box.length < E.D.petCfg.box) out.push([E.pet(S).next + (E.D.petCfg.box - E.pet(S).box.length - 1) * E.D.petCfg.every * 1000, 'Toy box full', `${E.pet(S).n} has found lots of things. Come and collect them!`, 'pet' + E.pet(S).next]);
    if (S.feat.stories && !S.story && S.storyAt > now && S.crew.length) out.push([S.storyAt, 'Crew story', 'Someone on your crew wants a word. See Station, Crew.', 'story' + S.storyAt]);
    S.crafting.forEach(c => { if (c.end > now) out.push([c.end, 'Crafting done', `Your ${E.RC[c.r].n} is ready in the Workshop.`, 'craft' + c.end]); });
    const hours = (S.perks.offline ? 12 : E.D.start.offlineHours) + E.roomFx(S, 'storage');
    if (E.totalPerSec(S) > 0) out.push([now + hours * 3600e3, 'Storage full', `Your drones have worked ${hours} hours and their holds are full. Come back to keep salvaging.`, 'full']);
    if (S.feat.daily) { const m = new Date(now); m.setHours(24, 0, 5, 0); out.push([+m, 'New daily goals', 'Three new goals are up in the Trade tab. Keep your streak going!', 'daily']); }
    return out;
  }
  function schedule() {
    clear(); if (!ok()) return;
    const now = Date.now();
    for (const [at, title, body, tag] of upcoming(now)) {
      // where the phone supports it, the notification is booked with the system and rings even if the app is closed
      if ('TimestampTrigger' in window) navigator.serviceWorker.ready.then(reg => reg.showNotification(title, { body, tag, icon: 'icons/icon-192.png', showTrigger: new TimestampTrigger(at) })).catch(() => { });
      else if (at - now < 2 ** 31 - 1) timers.push(setTimeout(() => ring(title, body, tag), at - now));
    }
  }
  function clear() {
    timers.forEach(clearTimeout); timers = [];
    if ('TimestampTrigger' in window && navigator.serviceWorker) navigator.serviceWorker.ready.then(reg => reg.getNotifications({ includeTriggered: true })).then(list => list.forEach(n => n.close())).catch(() => { });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') schedule(); else clear(); });
  return {
    get on() { return on; },
    get blocked() { return 'Notification' in window && Notification.permission === 'denied'; },
    supported: 'Notification' in window && 'serviceWorker' in navigator,
    async toggle() {
      if (on) { on = false; localStorage.setItem(KEY, '0'); clear(); return 'off'; }
      if (!this.supported) return 'unsupported';
      const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (p !== 'granted') return 'denied';
      on = true; localStorage.setItem(KEY, '1'); return 'on';
    },
  };
})();

// full screen (Log > Settings): hides the phone's status bar and Android buttons; a swipe from the edge shows them over the game for a moment
const Full = (() => {
  const de = document.documentElement, can = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  let on = localStorage.getItem('scrapyardOrbit.full') !== '0';
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const enter = () => { if (!on || !can || isFull()) return; try { const p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  const leave = () => { if (!isFull()) return; try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => { }); } catch (e) { } };
  // browsers only allow full screen right after a tap, so ask on the next tap (also after coming back from another app)
  document.addEventListener('pointerup', enter, true); document.addEventListener('click', enter, true);
  return {
    can, get on() { return on; },
    toggle() { on = !on; localStorage.setItem('scrapyardOrbit.full', on ? '1' : '0'); on ? enter() : leave(); },
  };
})();

// the old speed meter is gone; anyone who had it on gets it switched off
const Meter = { on: false, frame() {} };
try { localStorage.removeItem('scrapyardOrbit.meter'); } catch (e) { }
let last = performance.now(), slow = 0, saveT = 0, sysT = 0;
const seenUnlock = new Set(E.D.modules.filter(m => E.moduleUnlocked(S, m.id)).map(m => S.at + m.id));
const told = new Set();
// a different save (wiped or loaded): forget what this one was told, and anything half set up
function newSave() { seenUnlock.clear(); E.D.modules.filter(m => E.moduleUnlocked(S, m.id)).forEach(m => seenUnlock.add(S.at + m.id)); told.clear(); routePick = null; }
function loop(nowMs) {
  requestAnimationFrame(loop); // first, so one bad frame can't stop the picture for good
  const jsStart = performance.now();
  const dt = Math.min(0.25, (nowMs - last) / 1000); last = nowMs;
  const now = Date.now();
  E.tick(S, dt, now);
  ensureShip();
  if (S.perks.auto) { autoAcc += dt * 4; while (autoAcc >= 1) { autoAcc--; const i = cutterTarget(); if (i >= 0) cutSection(i, undefined, undefined, true); } }
  const acr = E.autoCutRate(S);
  if (acr) {
    cutAcc += dt * acr; fxAcc += dt;
    let fired = -1;
    while (cutAcc >= 1) { cutAcc--; const i = cutterTarget(); if (i >= 0) { fired = i; cutSection(i); } ensureShip(); }
    if (fired >= 0 && fxAcc > 0.09) { fxAcc = 0; Scene.autoCutFx(fired); Sfx.play('cutter'); }
  }
  if (E.eventOn(S, 'meteor') && !Scene.inside() && E.turretMeteorRate(S)) { turAcc = Math.min(2, turAcc + dt * E.turretMeteorRate(S)); while (turAcc >= 1) { turAcc--; Scene.shootMeteor(S); } } // Point Defense shoots rocks for you
  if (E.eventOn(S, 'meteor') && !Scene.inside()) { meteorAcc += dt; if (meteorAcc > 0.9) { meteorAcc = Math.random() * 0.4; Scene.spawnMeteor(); } }
  podTimer += dt;
  if (podTimer > E.podGap(S) * (0.7 + Math.random() * 0.6) && !Scene.hasPod() && S.scrapEver > 50) { podTimer = 0; Scene.spawnPod(pickPod()); }
  Scene.frame(S, dt);
  { const sh = E.P(S).ship, bk = sh && sh.boss !== undefined ? sh.seed + ':' + sh.until : ''; if (bk && bk !== bossKey) Sfx.play('boss'); bossKey = bk; }
  Sfx.tick(dt, { inside: Scene.inside(), drones: Object.keys(E.H).reduce((t, id) => t + E.own(S, id), 0), splash: !!document.getElementById('splash') });
  slow += dt; saveT += dt; sysT += dt;
  if (sysT > 1) { sysT = 0; systems(now); }
  if (slow > 0.2) {
    slow = 0;
    for (const a of E.ACH) if (!S.ach[a.id] && a.t(S)) { S.ach[a.id] = 1; E.touch(S); Sfx.play('ach'); toast(`<b>${esc(a.n)}</b> · ${esc(a.d)} (+1%)`, a.icon || 'spr:medal'); }
    if (E.riftOpen(S) && !seenUnlock.has('rift' + S.galaxy)) { seenUnlock.add('rift' + S.galaxy); if (!Object.keys(S.rift || {}).length) toast('<b>New: Rift parts.</b> The end of this galaxy is near. Build the Rift Gate (and more) on Station, Outside to warp into the next universe.', 'mod:gate', 8000); }
    for (const m of E.D.modules) if (!seenUnlock.has(S.at + m.id) && E.moduleUnlocked(S, m.id)) { seenUnlock.add(S.at + m.id); toast(`New station slot: <b>${esc(m.n)}</b>. See the Station tab.`, 'mod:' + m.id); }
    structure(); refresh();
  }
  if (saveT > 10) { saveT = 0; Save.store(S); }
  if (tab === 'fleet' && sub.fleet === 'op') opFrame(dt);
  if (tab === 'fleet' && sub.fleet === 'weekly') wkFrame(dt);
  Meter.frame(dt, performance.now() - jsStart);
}
// surprises (events, boss wrecks, debris, colony storms) only count down while you play: time away (game closed or in
// the background) is added to their timers, so they don't all go off the moment you come back
let sysLast = S.last || Date.now();
function pauseSurprises(now) {
  const gap = now - sysLast; sysLast = now;
  if (gap < 5000) return;
  for (const k of ['eventAt', 'bossAt', 'hazAt', 'colHazAt']) if (S[k]) S[k] = Math.max(S[k] + gap, now + 60e3);
}
// once a second: everything with a timer
function systems(now) {
  pauseSurprises(now);
  E.checkFeatures(S).forEach(k => { const f = E.D.features[k]; toast(`<b>New: ${esc(f.n)}</b>. ${esc(f.d)}`, { interior: 'room:reactor', crew: 'spr:person', daily: 'spr:calendar', contracts: 'spr:paper', expeditions: 'spr:rocket', workshop: 'spr:wrench', lab: 'spr:flask', market: 'spr:graph', museum: 'spr:navy0', boss: 'spr:skull', colony: 'col:dome', ops: 'spr:skull', shipwright: 'spr:wrench', stories: 'spr:person', mascot: 'pet:cat', weekly: 'spr:medal', freight: 'col:hub', defense: 'spr:rocket' }[k]); dirty = true; });
  E.crewTick(S, 1).forEach(c => { if (c.lvl % 5 === 0) toast(`<b>${esc(c.n)}</b> reached level ${c.lvl}!`, faceKey(c)); dirty = true; });
  // recruits only come on the shuttle now (Station, Crew)
  E.finishCrafts(S, now).forEach(g => { const q = E.D.quality[g.q]; toast(`Crafted: <b style="color:${q.c}">${esc(q.n)} ${esc(E.RC[g.r].n)}</b> (+${pct(g.v)}).`, 'gear:' + g.r); dirty = true; });
  S.exps.forEach(e => { const k = e.d + e.start; if (now >= e.end && !told.has(k)) { told.add(k); toast(`A fleet is home from <b>${esc(E.expName(S, e))}</b>. Collect it in (Fleet, Expeditions).`, 'spr:rocket'); dirty = true; } });
  const ct = E.contractTick(S, now); if (ct && (ct.added || ct.expired)) dirty = true;
  if (E.signalTick(S, now)) dirty = true;
  if (E.dailyTick(S, now)) { toast('New daily goals are up (Trade tab).', 'spr:calendar'); dirty = true; }
  const b = E.bossTick(S, now);
  if (b === 'spawn') { const sh = E.P(S).ship; toast(`<b>${esc(E.D.bosses[sh.boss].n)}</b> drifting past! You have ${E.D.boss.time} seconds to cut it apart.`, 'spr:skull'); Scene.resetShip(); }
  if (b === 'gone') { toast('The boss wreck drifted away.', 'spr:skull'); Scene.resetShip(); }
  const ev = E.eventTick(S, now);
  if (ev) { Sfx.play('fanfare'); toast(`<b>${esc(ev.n)}!</b> ${esc(ev.d)}`, { meteor: 'spr:scrap', flare: 'spr:star', convoy: 'ship:freight' }[ev.id], 6000); dirty = true; if (ev.id === 'convoy' && E.P(S).ship && E.P(S).ship.boss === undefined) { E.P(S).ship = null; Scene.resetShip(); ensureShip(); } }
  opStages(E.opTick(S, now));
  if (E.petTick(S, now) && E.pet(S).box.length >= E.D.petCfg.box) toast(`<b>${esc(E.pet(S).n)}</b>’s toy box is full. Tap it inside the station.`, 'pet:' + E.pet(S).sp);
  const sy = E.storyTick(S, now);
  if (sy) { Sfx.play('chime'); toast(`<b>${esc(sy.crew.n)}</b> wants a word (Station, Crew).`, faceKey(sy.crew), 6000); dirty = true; }
  const shu = E.shuttleTick(S, now);
  if (shu) { Sfx.play('chime'); toast(`The shuttle is back from <b>${esc(shu.p == null ? 'the Transit Hub' : E.town(shu.p).town)}</b> with ${shu.got.length} recruits. Bring them aboard in Station, Crew.`, 'spr:person'); dirty = true; structKey = ''; }
  if (E.colonyTick(S, now)) dirty = true;
  E.marketTick(S);
  const fullFight = Scene.view() === 'fight' && innerWidth < 900;
  if (fullFight !== document.body.classList.contains('fight')) { document.body.classList.toggle('fight', fullFight); fitScene(); }
  if (E.giftTick(S)) { toast(`A berth came free: <b>Rusk's gift ship</b> is in your Shipyard now.`, 'spr:rocket'); dirty = true; }
  if (S.feat.freight) {
    E.mineTick(S, now);
    const up = E.liftTick(S); if (up) toast(`Cargo lift: ${up} crate${up > 1 ? 's' : ''} sent down to the warehouse in <b>${esc(E.town(S.at).town)}</b>.`, 'col:store');
    E.routeTick(S, now);
  }
  const rd = Dogfight.active() ? null : E.raidTick(S, now);
  if (rd === 'raid') { const R = E.RAID[E.def(S).raid.kind]; Sfx.play('alarm'); toast(`<b>${esc(R.n)}!</b> ${esc(R.d)} Tap the Attack Hangar under your station to scramble your fighters.`, 'spr:skull', 9000); dirty = true; }
  if (rd === 'gone') { toast('The raiders gave up and left. Another raid will come.', 'spr:skull'); dirty = true; }
  const ch = E.colonyHazard(S, now);
  if (ch) { const T = E.town(ch.p), b = E.colony(S, ch.p).b[ch.i]; Sfx.play('no'); toast(`<b>${esc(T.storm)}</b> hit ${esc(T.town)}: the ${esc(E.CB[b.t].n)} is down. Land there and tap it to fix it.`, 'col:' + b.t, 7000); dirty = true; }
  if (!Scene.inside()) {
    const hz = E.hazardTick(S, now);
    if (hz) {
      if (!S.seen.hazard) { S.seen.hazard = 1; toast('<b>Debris incoming!</b> Out here, wrecks break up and pieces fly at the station. Tap them before they hit.', 'spr:skull', 7000); }
      Sfx.play('no'); Scene.spawnDebris(E.D.hazard.sec, hz === 'auto' ? 2 + Math.random() * 3 : 0);
    }
  }
}
requestAnimationFrame(loop);
// the 3D colony is big: fetch it in the background a few seconds in, so landing shows the town straight away
setTimeout(() => Colony.preload(), 4000);
if (!S.tapsEver) setTimeout(() => toast('Tap the ship to cut it up for scrap!', 'spr:scrap'), 600);
// guide topics stay open or shut while the list redraws
$('view').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.g) d.open ? guideOpen.add(d.dataset.g) : guideOpen.delete(d.dataset.g); if (d.dataset && d.dataset.tb) d.open ? tbOpen.add(d.dataset.tb) : tbOpen.delete(d.dataset.tb); }, true);
// fill the screen from side to side; S.sizes grows the ships, station, pods and drones (the sky stays the same)
function fitScene() {
  const c = $('scene'), st = $('stage'); c.style.width = c.style.height = '';
  const dpr = window.devicePixelRatio || 1;
  // Home on a phone: a taller picture with the same size pixels (the world grows downwards); measure the usual height too
  let tall = 0;
  if (document.body.dataset.tab === 'home' && innerWidth < 900) { tall = c.getBoundingClientRect().height * dpr; c.style.height = 'min(125vw, 46dvh)'; }
  // a fight on a phone: the menus step aside and the battle fills the screen down to the tabs
  if (document.body.classList.contains('fight')) tall = st.clientHeight * dpr;
  if (!S.sizes) { const z = S.zoom || 1; S.sizes = { ship: z, station: z, pod: z, drone: z }; } // older saves had one size for all
  Scene.setView(c.getBoundingClientRect().height * dpr, st.clientWidth * dpr, dpr, S.sizes, tall);
}
window.addEventListener('resize', fitScene); fitScene();
// on a computer the picture fills the left side, so it must fit again whenever that area changes size
// (the bars under it grow when their text fills in, a window is resized, the browser zooms)
if (window.ResizeObserver) {
  let was = '';
  new ResizeObserver(() => { const st = $('stage'), k = st.clientWidth + 'x' + st.clientHeight; if (k !== was) { was = k; fitScene(); } }).observe($('stage'));
}
// draw the icons of the big lists in quiet moments after start, so opening Codex or Guide the first time doesn't stall
{ const warm = [drawCodex, drawGuide, drawAch], idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  const step = () => { const f = warm.shift(); if (!f) return; try { f(); } catch (e) { } idle(step); };
  // never while the start-up cards play (each list takes a moment to draw and made the studio card hitch): wait till they're gone
  const wait = () => (document.getElementById('splash') ? setTimeout(wait, 500) : setTimeout(() => idle(step), 2500)); setTimeout(wait, 6000); }
