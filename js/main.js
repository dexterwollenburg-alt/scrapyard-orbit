// Scrapyard Orbit - the game: loop, taps, pods, buying, and the lists under the scene.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3)), v = n / 1000 ** e;
  return e >= SUF.length - 1 && v >= 1000 ? n.toExponential(2) : (v < 100 ? v.toFixed(v < 10 ? 2 : 1) : Math.floor(v)) + SUF[e];
}
const RES = { scrap: 'scrap', credits: 'credits', alloy: 'alloy' };
const costHtml = (cost) => Object.entries(cost).map(([r, v]) => `<span class="${(S[r] || 0) >= v ? '' : 'no'}">${fmt(v)} ${RES[r]}</span>`).join(' + ');

let S = Save.load() || E.fresh();
let bulk = '1', tab = 'drones', dirty = true, podTimer = 0, autoAcc = 0;

// ---------- offline progress ----------
(function away() {
  const sec = (Date.now() - S.last) / 1000;
  if (sec < 60 || !E.scrapPerSec(S)) return;
  const cap = (S.perks.offline ? 12 : E.D.start.offlineHours) * 3600, rate = S.perks.offline ? 1 : E.D.start.offlineRate;
  const used = Math.min(sec, cap), before = { scrap: S.scrap, credits: S.credits, alloy: S.alloy };
  S.buffs = [];
  E.gain(S, E.scrapPerSec(S) * used * rate);
  const h = Math.floor(used / 3600), m = Math.floor(used / 60) % 60;
  setTimeout(() => modal(`<h2>Welcome back</h2><p>Your drones kept working for ${h ? h + 'h ' : ''}${m}m${rate < 1 ? ' at half speed' : ''}.</p>
    <p>${iconImg('spr:scrap')} +${fmt(S.scrap - before.scrap)} kept scrap<br>${iconImg('spr:credits')} +${fmt(S.credits - before.credits)} credits${S.alloy > before.alloy ? `<br>${iconImg('spr:alloy')} +${fmt(S.alloy - before.alloy)} alloy` : ''}</p>`), 300);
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

// ---------- the wreck and pods ----------
const goldNext = () => E.lv(S, 'beacon') > 0 && Math.random() < 0.08 + 0.02 * E.lv(S, 'beacon');
function tap(x, y, quiet) {
  const amt = E.tapPower(S);
  E.gain(S, amt); S.taps++; S.tapsEver++; S.wreckHp--;
  if (!quiet) Scene.tapFx(x, y, fmt(amt));
  if (S.wreckHp <= 0) {
    const bonus = E.wreckBonus(S) * (S.wreckGold ? 5 : 1);
    E.gain(S, bonus); S.wrecks++; S.wrecksEver++;
    Scene.breakFx(fmt(bonus));
    S.wreckSeed++; S.wreckMax = S.wreckHp = E.nextWreckHp(S); S.wreckGold = goldNext();
    Scene.newWreck(S.wreckSeed, S.wreckGold);
    if (S.wrecksEver === 1) toast('Wreck broken! Bonus scrap. Another one is drifting in.', 'spr:scrap');
  }
}
function catchPod(kind) {
  const d = E.D.derelicts.find(x => x.id === kind), pay = E.podPay(S), now = Date.now();
  S.pods++;
  if (kind === 'cargo') { const c = Math.max(25, 60 * E.flows(S).credits) * pay; S.credits += c; S.credAll += c; Scene.float('+' + fmt(c), 80, 40, '#ffd34d'); toast(`${d.n}: +${fmt(c)} credits`, 'spr:pod'); }
  else { S.buffs.push({ [d.mult ? 'mult' : 'tap']: d.mult || d.tap, until: now + d.time * 1000 * pay, n: d.n }); toast(`${d.n}! ${d.d}`, 'spr:pod'); }
  dirty = true;
}
function pickPod() {
  const tot = E.D.derelicts.reduce((t, d) => t + d.w, 0); let r = Math.random() * tot;
  return E.D.derelicts.find(d => (r -= d.w) < 0).id;
}

Scene.init($('scene'), { onTap: (x, y) => tap(x, y), onPod: catchPod });
Scene.newWreck(S.wreckSeed, S.wreckGold, false);

// ---------- buying ----------
function buyHelper(id) {
  const o = E.own(S, id), n = bulk === 'max' ? Math.max(1, E.maxBuy(id, o, S.credits)) : +bulk, c = E.helperCost(id, o, n);
  if (S.credits < c) return;
  S.credits -= c; S.own[id] = o + n;
  if (!o) toast(`${E.H[id].n} joins the yard`, 'spr:' + id);
  dirty = true;
}
function buyUpgrade(id) { const u = E.U[id]; if (!E.upgradeOpen(S, u) || S.credits < u.cost) return; S.credits -= u.cost; S.ups[id] = 1; dirty = true; }
function buildModule(id) {
  const l = E.lv(S, id), m = E.M[id]; if (l >= m.max) return;
  const c = E.moduleCost(id, l); if (!E.canPay(S, c)) return;
  E.pay(S, c); S.mods[id] = l + 1; dirty = true;
  toast(l ? `${m.n} upgraded to level ${l + 1}` : `${m.n} bolted onto the station!`, 'mod:' + id);
}
function buyPerk(id) { const p = E.D.perks.find(x => x.id === id); if (S.perks[id] || S.charts < p.cost) return; S.charts -= p.cost; S.perks[id] = 1; dirty = true; }
function doJump() {
  const g = E.chartsFor(S); if (g < 1) return;
  modal(`<h2>Jump to a new orbit?</h2><p>You start over with a fresh yard: scrap, credits, alloy, drones, upgrades and station modules are left behind.</p><p>You keep achievements and perks, and gain <b>${g} star chart${g > 1 ? 's' : ''}</b> (each +${Math.round(E.D.jump.chartBonus * 100)}% to all drones, and spendable on perks).</p>`,
    'Jump!', () => { S = E.jump(S); seenUnlock.clear(); Scene.newWreck(S.wreckSeed, false); Save.store(S); dirty = true; toast('Jump complete. A new orbit, a new junkyard.', 'spr:chart'); }, 'Not yet');
}

// ---------- lists ----------
function rowHtml(attrs, ico, name, desc, right, extra = '') {
  return `<button class="row" ${attrs}>${iconImg(ico)}<span><b>${esc(name)}</b><small>${desc}</small>${extra}</span><span class="r">${right}</span></button>`;
}
function drawDrones() {
  const list = E.D.helpers, firstLocked = list.findIndex((h, i) => !E.own(S, h.id) && i > 0 && !E.own(S, list[i - 1].id));
  $('drones').innerHTML = list.map((h, i) => {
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
    : '<p class="note">No upgrades right now. Buy more drones and keep tapping to find new ones.</p>') + `<p class="note">${got} of ${E.D.upgrades.length} upgrades owned.</p>`;
}
function drawMods() {
  let shownLocked = false;
  $('mods').innerHTML = '<p class="note">Modules bolt onto fixed slots on your station. Build them with kept scrap: lower the sell slider to keep more.</p>' + E.D.modules.map(m => {
    const l = E.lv(S, m.id);
    if (S.scrapAll < m.unlock) {
      if (shownLocked) return ''; shownLocked = true;
      return `<div class="row myst">${iconImg('spr:lock')}<span><b>Empty slot</b><small>Salvage ${fmt(m.unlock)} scrap this orbit to unlock (${fmt(S.scrapAll)} so far)</small></span><span></span></div>`;
    }
    const lv = `<span class="lvl">${Array.from({ length: m.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
    if (l >= m.max) return `<div class="row done">${iconImg('mod:' + m.id)}<span><b>${esc(m.n)}</b><small>${esc(m.fx)}</small>${lv}</span><span class="r">MAX</span></div>`;
    return rowHtml(`data-m="${m.id}"`, 'mod:' + m.id, m.n + (l ? '' : ' (new!)'), esc(l ? m.fx : m.d + ' ' + m.fx), '', lv + '<small class="cost mcost"></small>');
  }).join('');
}
function drawJump() {
  const g = E.chartsFor(S), dl = E.lv(S, 'drive');
  $('jump').innerHTML = `<h3>Jump Drive</h3>
    <p class="note">Jumping starts a fresh yard in a new orbit. You earn star charts from the scrap salvaged in this orbit (more scrap, more charts). Each chart gives every drone +${Math.round((S.perks.charts ? .08 : E.D.jump.chartBonus) * 100)}% for good.</p>
    <p>${iconImg('spr:chart')} You have <b>${S.charts}</b> chart${S.charts === 1 ? '' : 's'} (+${Math.round(S.charts * (S.perks.charts ? 8 : 5))}% drones).</p>
    <button class="big" id="jumpBtn" ${dl && g >= 1 ? '' : 'disabled'}>${!dl ? 'Build the Jump Drive first' : g < 1 ? `Need ${fmt(E.D.jump.chartScale)} scrap this orbit` : `Jump for ${g} chart${g > 1 ? 's' : ''}`}</button>
    <h3>Perks (spend charts)</h3>` + E.D.perks.map(p => S.perks[p.id] ? `<div class="row done">${iconImg('spr:star')}<span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span><span class="r">OWNED</span></div>`
    : rowHtml(`data-p="${p.id}"`, 'spr:star', p.n, esc(p.d), `<span class="cost">${p.cost} charts</span>`)).join('');
}
function achIcon(a) { return a.icon ? (E.M[a.icon] ? 'mod:' + a.icon : 'spr:' + a.icon) : a.id.startsWith('pod') ? 'spr:pod' : a.id.startsWith('wr') ? 'spr:scrap' : a.id.startsWith('j') ? 'spr:chart' : a.id.startsWith('tap') ? 'spr:glove' : 'spr:medal'; }
function drawLog() {
  const n = Object.keys(S.ach).length;
  $('log').innerHTML = `<h3>Achievements ${n} / ${E.ACH.length} (+${n}% drones)</h3><div class="ach">` +
    E.ACH.map(a => `<div class="${S.ach[a.id] ? '' : 'no'}" title="${esc(a.n + ': ' + a.d)}">${iconImg(achIcon(a))}</div>`).join('') + `</div>
    <h3>Stats</h3><p class="note">Scrap salvaged in all: ${fmt(S.scrapEver)}<br>This orbit: ${fmt(S.scrapAll)}<br>Taps: ${fmt(S.tapsEver)} · Wrecks broken: ${fmt(S.wrecksEver)} · Pods caught: ${S.pods} · Jumps: ${S.jumps}</p>
    <h3>Save</h3><p class="note">The game saves itself every few seconds in this browser. Copy the save code to move it to another device.</p>
    <div class="btns"><button id="bSave">Save now</button><button id="bExport">Copy save code</button><button id="bImport">Load save code</button><button id="bWipe" style="color:#e2453c">Erase save</button></div>
    <textarea id="saveTxt" placeholder="Save code appears here, or paste one to load" hidden></textarea>`;
}

// live numbers in the lists (cheap, every few frames)
function refresh() {
  const f = E.flows(S);
  $('rScrap').querySelector('b').textContent = fmt(S.scrap);
  $('rCred').querySelector('b').textContent = fmt(S.credits);
  $('rAlloy').hidden = !E.lv(S, 'foundry') && !S.alloy; $('rAlloy').querySelector('b').textContent = fmt(S.alloy);
  $('rate').innerHTML = `<b>${fmt(f.sps)}</b> scrap/s<br>tap: <b>${fmt(E.tapPower(S))}</b>`;
  $('sellTxt').textContent = `+${fmt(f.credits)} cr/s · keep ${fmt(f.kept)}/s`;
  $('buffs').innerHTML = S.buffs.map(b => `<div class="buff">${esc(b.n)} ${Math.ceil((b.until - Date.now()) / 1000)}s</div>`).join('');
  if (tab === 'drones') document.querySelectorAll('#drones [data-h]').forEach(el => {
    const id = el.dataset.h, o = E.own(S, id), n = bulk === 'max' ? Math.max(1, E.maxBuy(id, o, S.credits)) : +bulk, c = E.helperCost(id, o, n), ok = S.credits >= c;
    el.querySelector('.cost').innerHTML = `<span class="${ok ? '' : 'no'}">${bulk === 'max' ? 'x' + n + ' ' : n > 1 ? 'x' + n + ' ' : ''}${fmt(c)} cr</span>`;
    el.querySelector('.own').textContent = o;
    el.querySelector('.rt').textContent = `${fmt(E.helperRate(S, id))}/s each${o ? ' · ' + fmt(o * E.helperRate(S, id)) + '/s total' : ''}`;
    el.disabled = !ok; el.classList.toggle('ok', ok);
  });
  if (tab === 'ups') document.querySelectorAll('#ups [data-u]').forEach(el => { const ok = S.credits >= E.U[el.dataset.u].cost; el.disabled = !ok; el.classList.toggle('ok', ok); el.querySelector('.cost').classList.toggle('no', !ok); });
  if (tab === 'station') document.querySelectorAll('#mods [data-m]').forEach(el => { const id = el.dataset.m, c = E.moduleCost(id, E.lv(S, id)), ok = E.canPay(S, c); el.querySelector('.cost').innerHTML = costHtml(c); el.disabled = !ok; el.classList.toggle('ok', ok); });
  if (tab === 'jump') document.querySelectorAll('#jump [data-p]').forEach(el => { const ok = S.charts >= E.D.perks.find(p => p.id === el.dataset.p).cost; el.disabled = !ok; el.classList.toggle('ok', ok); });
  // tab dots
  const dot = (t, on) => { const d = document.querySelector(`#tabs [data-t="${t}"] .dot`); if (d) d.hidden = !on || tab === t; };
  dot('ups', openUps().some(u => S.credits >= u.cost));
  dot('station', E.D.modules.some(m => S.scrapAll >= m.unlock && E.lv(S, m.id) < m.max && E.canPay(S, E.moduleCost(m.id, E.lv(S, m.id)))));
  dot('jump', E.chartsFor(S) >= 1 && E.lv(S, 'drive') > 0);
  document.querySelector('#tabs [data-t="jump"]').hidden = !(S.scrapAll >= E.M.drive.unlock || S.chartsEver > 0);
}

// structure changes (what rows exist) only when something meaningful changed
let structKey = '';
function structure() {
  const key = [tab, bulk, JSON.stringify(S.own), Object.keys(S.ups).length, JSON.stringify(S.mods), E.D.modules.filter(m => S.scrapAll >= m.unlock).length,
    openUps().map(u => u.id).join(), S.charts, Object.keys(S.perks).length, E.chartsFor(S), tab === 'log' ? Object.keys(S.ach).length : 0].join('|');
  if (key === structKey && !dirty) return;
  structKey = key; dirty = false;
  ({ drones: drawDrones, ups: drawUps, station: drawMods, jump: drawJump, log: drawLog })[tab]();
}

// ---------- events ----------
document.querySelectorAll('img[data-icon]').forEach(im => { im.src = icon(im.dataset.icon); });
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.tab').forEach(x => { x.hidden = x.id !== 't-' + tab; }); $('panel').scrollTop = 0; dirty = true; });
$('bulk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; bulk = b.dataset.n; document.querySelectorAll('#bulk button').forEach(x => x.classList.toggle('on', x === b)); dirty = true; });
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.h) buyHelper(b.dataset.h);
  else if (b.dataset.u) buyUpgrade(b.dataset.u);
  else if (b.dataset.m) buildModule(b.dataset.m);
  else if (b.dataset.p) buyPerk(b.dataset.p);
  else if (b.id === 'jumpBtn') doJump();
  else if (b.id === 'bSave') { Save.store(S); toast('Saved.'); }
  else if (b.id === 'bExport') { const t = $('saveTxt'); t.hidden = false; t.value = Save.exportText(S); t.select(); try { navigator.clipboard.writeText(t.value); toast('Save code copied.'); } catch (_) { } }
  else if (b.id === 'bImport') { const t = $('saveTxt'); if (t.hidden || !t.value.trim()) { t.hidden = false; t.value = ''; t.focus(); toast('Paste a save code, then press Load again.'); return; } try { S = Save.importText(t.value); Scene.newWreck(S.wreckSeed, S.wreckGold, false); Save.store(S); dirty = true; toast('Save loaded.'); } catch (err) { toast('That save code did not work.'); } }
  else if (b.id === 'bWipe') modal('<h2>Erase everything?</h2><p>This deletes your save on this device. It cannot be undone.</p>', 'Erase', () => { Save.wipe(); S = E.fresh(); Scene.newWreck(S.wreckSeed, false, false); Save.store(S); dirty = true; }, 'Keep my save');
});
$('share').value = Math.round(S.sellShare * 100);
const shareUpd = () => { S.sellShare = $('share').value / 100; $('shareTxt').textContent = $('share').value + '%'; };
$('share').addEventListener('input', shareUpd); shareUpd();
document.addEventListener('visibilitychange', () => { if (document.hidden) Save.store(S); });
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); Save.store(S); toast('Saved.'); } });

// ---------- the loop ----------
let last = performance.now(), slow = 0, saveT = 0;
const seenUnlock = new Set(E.D.modules.filter(m => S.scrapAll >= m.unlock).map(m => m.id));
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  E.tick(S, dt);
  if (S.perks.auto) { autoAcc += dt * 4; while (autoAcc >= 1) { autoAcc--; tap(38, 54, true); } }
  podTimer += dt;
  if (podTimer > E.podGap(S) * (0.7 + Math.random() * 0.6) && !Scene.hasPod() && S.scrapEver > 50) { podTimer = 0; Scene.spawnPod(pickPod()); }
  Scene.frame(S, dt);
  slow += dt; saveT += dt;
  if (slow > 0.2) {
    slow = 0;
    for (const a of E.ACH) if (!S.ach[a.id] && a.t(S)) { S.ach[a.id] = 1; toast(`<b>${esc(a.n)}</b> · ${esc(a.d)} (+1%)`, achIcon(a)); }
    for (const m of E.D.modules) if (!seenUnlock.has(m.id) && S.scrapAll >= m.unlock) { seenUnlock.add(m.id); toast(`New station slot: <b>${esc(m.n)}</b>. See the Station tab.`, 'mod:' + m.id); }
    structure(); refresh();
  }
  if (saveT > 10) { saveT = 0; Save.store(S); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (!S.tapsEver) setTimeout(() => toast('Tap the wreck to salvage scrap!', 'spr:scrap'), 600);
