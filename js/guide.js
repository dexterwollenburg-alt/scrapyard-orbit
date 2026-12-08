// Scrapyard Orbit - the in-game guide (Log > Guide). Numbers come from the game tables, so the guide stays right when they change.
const guideOpen = new Set(['basics']);
let guideChap = null; // which chapter is open, null = the chapter list
const UN = E.D.unlocks, dd = d => d < 1 ? Math.round(d * 24) + ' hours' : d === 1 ? 'a day' : d + ' days';
const OPENS = {
  interior: 'Opens when you build your first station module.',
  crew: 'Opens when you build your first room inside the station.',
  daily: `Opens when you have scrapped ${UN.daily.ships} ships (or ${UN.daily.min} once the game is ${dd(UN.daily.days)} old).`,
  contracts: `Opens when you have scrapped ${UN.contracts.ships} ships (or ${UN.contracts.min} once the game is ${dd(UN.contracts.days)} old).`,
  expeditions: 'Opens when you reach your second planet.',
  lab: `Opens when you have found ${UN.lab.parts} rare parts (or your first, once the game is ${dd(UN.lab.days)} old).`,
  workshop: `Opens when you have bought ${UN.workshopResearch} levels of research.`,
  market: 'Opens when you build a Foundry (it makes alloy).',
  museum: `Opens when you have found a relic and scrapped ${UN.museum.ships} ships (or ${UN.museum.min} once the game is ${dd(UN.museum.days)} old).`,
  boss: `Opens when you have scrapped a Freighter and ${UN.boss.ships} ships (or ${UN.boss.min} once the game is ${dd(UN.boss.days)} old).`,
  stories: `Opens when you have ${UN.storiesCrew} crew.`,
  mascot: `Opens when you have ${UN.mascotCrew} crew and have scrapped ${UN.mascot.ships} ships (or ${UN.mascot.min} once the game is ${dd(UN.mascot.days)} old).`,
  ops: `Opens when you have scrapped ${UN.opsBosses} boss wrecks.`,
  colony: `Opens when you have reached your second planet and scrapped ${UN.colony.ships} ships (or ${UN.colony.min} once the game is ${dd(UN.colony.days)} old).`,
  weekly: `Opens when you have scrapped ${UN.weekly.ships} ships (or ${UN.weekly.min} once the game is ${dd(UN.weekly.days)} old).`,
  freight: 'Opens when you found your first town.',
  defense: `Opens when you have reached ${E.D.defense.unlock} planets.`,
};
function drawGuide() {
  const D = E.D, pc = v => Math.round(v * 100) + '%';
  const li = items => '<ul class="gl">' + items.map(x => `<li>${x}</li>`).join('') + '</ul>';
  const it = (ico, name, text) => `<div class="gi">${iconImg(ico)}<span><b>${esc(name)}</b><small>${text}</small></span></div>`;
  const T = {};
  const sec = (id, ico, title, feat, body) => {
    const shut = feat && !S.feat[feat];
    return T[id] = `<details data-g="${id}" ${guideOpen.has(id) ? 'open' : ''}><summary>${iconImg(ico)}<b>${title}</b>${shut ? '<em>locked</em>' : ''}</summary>
      <div class="gb">${feat ? `<p class="gopen ${shut ? 'no' : ''}">${shut ? OPENS[feat] : 'Open. ' + OPENS[feat].replace('Opens', 'It opened')}</p>` : ''}${body}</div></details>`;
  };
  const tierTxt = [10, 25, 50, 100, 150, 200, 300, 400].join(', ');
  void (

  sec('basics', 'spr:scrap', 'The basics', null, `<p>You run a salvage station in orbit. Wrecked ships drift up to it and you cut them apart for <b>scrap</b>.</p>` + li([
    '<b>Tap a ship section</b> to cut it. Each tap salvages some scrap and cuts a little off the section. When a section is cut loose it pays a bonus.',
    '<b>Drones</b> (Yard tab) salvage scrap every second, even when you are not tapping.',
    '<b>The sell slider</b> under the picture splits your scrap: the share you sell turns into <b>credits</b> at once, the rest is <b>kept scrap</b>. Credits buy drones and upgrades. Kept scrap builds station modules and rooms. Slide it to whatever you need right now.',
    'Kept scrap belongs to the station it was made at. Credits, alloy and rare parts are shared by all your stations.',
    'The box in the top-right shows this station\'s scrap per second, your tap power, and the cutter drone\'s speed once you have one.',
    'Orange dots on tabs mean there is something you can afford or collect there.',
  ])) +

  sec('ships', 'ship:cruiser', 'Ships and sections', null, `<p>Every ship is made of sections. Each kind of section pays something different when it breaks off:</p>` +
    li(Object.values(D.sections).map(x => `<b>${x.n}</b>: ${x.pays}`)) +
    `<p>When the last section breaks, the whole ship is scrapped and pays a big bonus. A new one drifts in straight away.</p>` + li([
      `Ship classes, smallest to biggest: ${D.ships.map(c => c.n).join(', ')}. Bigger ships have more sections and pay more.`,
      'The first 15 ships at your home planet are Shuttles. After that, bigger classes start to turn up. Each new planet lets bigger ships through.',
      'Ships get tougher the more you scrap at a station, but they pay more too, because section pay grows with your scrap per second.',
      'Each class comes in several models with their own paint, shape and mix of sections, so two ships of the same class can pay quite differently. Collect them all in the Codex.',
      'Tap a section to make it the target: the cutter drone and the Autotap perk work on the section you last tapped.',
      'With a Signal Beacon module, rare <b>gold wrecks</b> appear. Their sections pay x5.',
    ])) +

  sec('drones', 'spr:drone', 'Drones', null, `<p>Drones are bought with credits at the station you are at, and work there forever. Each one costs 15% more than the last. Use x1, x10, x100 or Max to buy many at once.</p>` +
    D.helpers.map(h => it('spr:' + h.id, h.n, `${fmt(h.rate)} scrap/s each at Rustbelt · first one costs ${fmt(h.cost)} credits`)).join('') +
    `<p>New drone types show up in the list once you can almost afford them. On later planets drones salvage much more but cost much more (see Planets).</p>`) +

  sec('ups', 'spr:torch', 'Upgrades', null, li([
    `<b>Drone tiers</b>: when you own ${tierTxt} of one drone type, a tier upgrade opens for it. Each tier doubles that drone's salvage.`,
    `<b>Cutting tools</b> (${D.upgrades.filter(u => u.kind === 'tap').map(u => u.n).join(', ')}) make every tap salvage more. Most add a share of your scrap per second to each tap, so taps keep up with your drones. They open as you tap more.`,
    `<b>Recycler presses</b> (${D.upgrades.filter(u => u.kind === 'sell').map(u => u.n).join(', ')}) each give x1.5 credits per scrap you sell. They open as you earn more credits.`,
    'Upgrades help every station: buy one once and all your stations get it. They are lost when you warp to a new galaxy, and cost more in each new one.',
  ])) +

  sec('pods', 'spr:pod', 'Derelict pods', null, `<p>Small pods drift past the station about every ${Math.round(E.podGap(S))} seconds right now. Tap one before it floats away. What's inside is random:</p>` +
    D.derelicts.map(d => it('spr:pod', d.n, d.id === 'cargo' ? `Credits worth about ${Math.round(60 * E.podPay(S))} seconds of selling, straight away.` : `${d.mult ? `All drones salvage x${d.mult}` : `Every tap salvages x${d.tap}`} for ${Math.round(d.time * E.podPay(S))} seconds. Shown top-left while it lasts.`)).join('') +
    `<p>More pods: the Docking Clamp module, the Pod Magnet research, the Pod Whistle gadget, the Pod Lure perk, and the planet Verdance.</p>`) +

  sec('modules', 'mod:solar', 'Station modules', null, `<p>Modules bolt onto the outside of the station (Station tab, Outside). They cost kept scrap and credits, and later alloy. Each can be built up to level 5, and each level costs ${D.moduleCostGrowth}x the last. A module's slot appears once that station has salvaged enough scrap. Every station builds its own modules.</p>` +
    D.modules.map(m => it('mod:' + m.id, m.n, esc(m.fx))).join('') +
    `<p>The <b>Jump Drive</b> is how you reach the next planet, and on the last planet it lets you warp to a new galaxy.</p>`) +

  sec('inside', 'room:reactor', 'Inside the station: rooms', 'interior', `<p>Tap your station (or Station tab, Inside) to zoom inside. You see its decks from the side. Each deck has ${D.interior.perDeck} room slots.</p>` + li([
    'Tap an empty slot (the blinking +) and pick a room to build in it. Tap a built room to upgrade it (up to level 5) or clear it.',
    `You start with 1 deck open. Cut open more with the OPEN DECK plate, up to ${D.interior.decks}. Each deck costs a lot more than the one before.`,
    'Every room you build makes the next room cost more, so plan where you put them.',
    '<b>Power</b>: each station has one power pool. Every room needs 1 power to run at full strength (half without), and a 2nd power boosts it +50% (a lightning bolt shows on it). Reactor Rooms fill the pool: +3 power each level.',
    'Reactor Rooms, Refineries and Mess Halls only help the station they are in. Every other room counts toward your whole game, whichever station it is in. Past 15 of one kind (counting power), each extra one adds less.',
    'Crew walk around inside the rooms of the station they live at.',
  ]) + D.rooms.map(r => it('room:' + r.id, r.n, esc(r.fx) + (r.need !== 'interior' ? ` <i>(needs ${esc(D.features[r.need].n)})</i>` : ''))).join('')) +

  sec('crew', 'spr:person', 'Crew', 'crew', `<p>Hire crew in Station, Crew. Each one has a role and gets better as they level up.</p>` + li([
    `<b>Beds</b> limit how many crew you can have: 1 to start, +1 per Crew Bunks level and Hab Ring level (up to ${D.crewCfg.maxBeds}), plus research.`,
    `Recruits come on the shuttle: send it to the Transit Hub (back in ${D.crewCfg.shuttle.hub / 60} minute with 3 recruits) or to one of your colonies (a bit longer, but bigger towns send more recruits and more experienced ones). It can leave every ${D.crewCfg.recruitEvery / 60} minutes. Bring recruits aboard to hire them; each hire costs more than the last.`,
    `Crew gain experience every second, even offline, and level up on their own. Normal max level is ${D.crewCfg.maxLevel}; the Veterans research raises it. Each level takes longer than the last.`,
    'Level up faster with a Mess Hall where they live, the Field Training research, and the planet Galeheart.',
    'Every station has its own crew, and they only help the station they live at. The same goes for pets: each station adopts its own, and it only finds things there. Crew stories happen to the crew of the station you are at.',
    'Crew live and work at one station. A warp to a new galaxy starts the crew over.',
  ]) + D.roles.map(r => it('role:' + r.id, r.n, esc(r.d))).join('')) +

  sec('lab', 'spr:flask', 'Rare parts and research', 'lab', `<p><b>Rare parts</b> come from Reactor and Bridge sections, finishing big ships, boss wrecks, expeditions, contracts and daily goals. Spend them in Yard, Research.</p>` + li([
    'Research is a tree, drawn in the big picture when you open Yard, Research: drag it to look around, tap a project to read it in the list. Grip Servos at the top leads to the branches; Fleet grows out of Cutting, Expeditions out of Fleet, and Crew out of Drones.',
    'Inside a branch the path splits in two and joins again at its last project. A project opens once every project with a line into it has at least one level.',
    'Tap a project to see how it adds up: everything that changes the same thing (drone output, credits, tap damage...) is listed with its part, and parts shown as x multiply together.',
    `Most projects can be bought several times (the dots show levels). Each level costs ${D.researchGrow}x the last.`,
    `When you have ${24} research levels in a galaxy, <b>${D.deep.n}</b> opens: ${esc(D.deep.d)}`,
    'Research is shared by all your stations. It is lost when you warp, but every galaxy after the first gives more rare parts.',
  ]) + [...new Set(D.research.map(r => r.br))].map(br => `<p class="gsub">${esc(br)}</p>` + li(D.research.filter(r => r.br === br).map(r => `<b>${esc(r.n)}</b> (up to ${r.max}${r.gx ? ', +1 more in every new galaxy' : ''}${r.gal ? ', opens in galaxy ' + (r.gal + 1) : ''}): ${esc(r.d)}`))).join('')) +

  sec('cutter', 'spr:cutbot', 'The cutter drone', 'lab', li([
    'The Auto-Cutter research (Cutting branch) gives you a cutter drone. It flies around the ship, firing its beam at a section.',
    'Each level adds one cut per second, up to 10. Breach AI makes it 50% faster per level.',
    'It works on the section you last tapped, then moves on to the next section left.',
    'Its cuts do not salvage scrap the way taps do: they break sections faster, so sections and ships pay their bonuses sooner.',
  ])) +

  sec('stories', 'spr:person', 'Crew stories', 'stories', `<p>Every ${D.storyCfg.every[0] / 60} to ${D.storyCfg.every[1] / 60} minutes, one of your crew comes to you with something: a stowaway cat, a strange crystal, a dare. It waits at the top of <b>Station, Crew</b> until you answer.</p>` + li([
    'Pick one of two choices. Most pay credits, alloy, rare parts or a bit of experience; a few can find a relic or a survivor who wants to join.',
    'Choices marked <b>likely</b>, <b>risky</b> or <b>long shot</b> can go wrong. When they do, you still get a little something.',
    `Some stories give that crew member a title, like ${D.traits.slice(0, 3).map(t => '“' + t.n + '”').join(', ')}. A titled crew member’s bonus is x${D.storyCfg.traitMult}. Each can hold one title.`,
    'Stories for their own job come up more often. The last few stories are kept at the bottom of the Crew screen.',
  ])) +

  sec('mascot', 'pet:cat', 'Station mascot', 'mascot', `<p>Adopt a pet in <b>Station, Crew</b>. Each station can have its own pet, and it stays at that station. It wanders the rooms inside and finds things, one every ${D.petCfg.every / 60} minutes, even while the game is closed.</p>` + li([
    `Finds wait in its toy box (up to ${D.petCfg.box}). Tap the pet inside the station, or Collect in Station, Crew. A <b>!</b> above it means it has something for you.`,
    'Each kind has a favourite find: ' + D.pets.map(p => `${p.n} (${{ credits: 'credits', alloy: 'alloy', parts: 'rare parts', relic: 'relics' }[p.find]})`).join(', ') + `. It finds its favourite most often, worth double; the Void Cat instead turns up a relic about 1 time in ${Math.round(1 / D.petCfg.relicChance)}. You can swap kind for free any time.`,
    `Tap it with an empty toy box to give it a pat: it is happy for ${D.petCfg.happyMin} minutes and finds things ${D.petCfg.happyFast}x as fast. Happy pets show little hearts; bored ones nap.`,
    `Every find raises its friendship (up to ${D.petCfg.maxLvl}); each level makes finds ${Math.round(D.petCfg.lvlMult * 100)}% bigger.`,
  ])) +

  sec('workshop', 'spr:wrench', 'Workshop and gear', 'workshop', `<p>Craft gear in Yard, Workshop, from alloy and rare parts. Crafting takes a while; you can do other things meanwhile.</p>` + li([
    `Gear has a quality, rolled when it finishes: ${D.quality.map(q => `<b style="color:${q.c}">${q.n}</b> (${q.w}% chance, x${q.m} power)`).join(', ')}.`,
    'Gear made after you reach more planets is stronger (its tier is shown). Some recipes only open on later planets.',
    `Equip it into slots: ${Object.values(D.gearSlots).map(g => `${g.count} ${g.n}`).join(', ')}. If a slot is full, equipping swaps out the weakest piece there.`,
    `You can store up to 30 pieces. Scrap a piece (the ✕) to get back ${pc(D.craft.salvage)} of the alloy it cost.`,
    'Every Work Bay room, on any of your stations, adds a bench (up to 16 in all) and makes crafting faster. Tap a bench in the Workshop picture to pick what it makes.',
  ]) + D.recipes.map(r => it('gear:' + r.id, r.n, `${esc(D.gearSlots[r.slot].n)} · ${esc(r.d)} +${pc(r.base)} at Common${r.at ? ` · opens at ${esc(D.planets[r.at].n)}` : ''}`)).join('')) +

  sec('planets', 'planet:1', 'Planets and travel', null, `<p>There are ${D.planets.length} planets in each galaxy. Build a Jump Drive at your newest planet to open the route to the next one (Planets, Travel).</p>` + li([
    'Each new planet starts a brand new station from nothing. Your old stations keep salvaging while you are away, and you can fly back any time.',
    `Drones on each planet salvage ${fmt(D.planetRate)}x more than on the one before. They cost ${fmt(D.planetCost)}x more on the next two planets, then ${fmt(D.costLate)}x more on each one after.`,
    'Each planet has a bonus that only works there:',
  ]) + D.planets.map((p, i) => it('planet:' + i, p.n, esc(p.bt || 'No bonus. The home yard.'))).join('')) +

  sec('boss', 'spr:skull', 'Boss wrecks', 'boss', li([
    `Every ${Math.round(D.boss.gapMin / 60)} to ${Math.round(D.boss.gapMax / 60)} minutes a huge boss wreck drifts in and pushes your ship aside. It has a red outline and a timer bar.`,
    `You have ${D.boss.time} seconds to cut it apart. Its sections pay x${D.boss.secPay}, finishing it pays x${D.boss.donePay}, and relics are 3x as likely.`,
    'If time runs out it drifts away. Either way your normal ship comes back.',
    `Bosses: ${D.bosses.map(b => b.n).join(', ')}. More often with the Wreck Magnet research and on Bonefield.`,
  ])) +

  sec('exps', 'spr:rocket', 'Expeditions', 'expeditions', `<p>Send ships to far wrecks in Fleet, Expeditions. They come back after a set time with credits, alloy, rare parts, and maybe a relic or a new recruit. Tap Collect when they are home. They keep flying while you are offline.</p>` + li([
    'Your first ship is a gift from Rusk at the Breaker’s Yard. You build the rest in <b>Fleet, Shipyard</b>. Each ship needs a berth: Hangar rooms, research and the Standing Fleet perk add berths (6 at most).',
    'Further places take longer but pay more, and some open only after you reach more planets. Loot grows with your income.',
    'Pilots, the Expeditions research branch and Hangars make trips faster (at most 2.5x) and richer. If your income has dropped by the time a ship comes home, for example after a warp, its credits and alloy shrink to match.',
    'Tap a place to plan a fleet: pick any ships that are home. Each ship adds its own loot, so a fleet of three brings home about what three trips would. The fleet flies at its slowest ship.',
    'Every ship has a role, set when it is bought or built: Haulers bring more credits and alloy, Science ships more rare parts and relics, Gunships bring guns, Scouts are fast. Rusk\'s ships come with their role; Shipyard ships get theirs from their sections: turrets and armor add guns, sensors and bridges add science.',
    'Some places need guns (raiders) or science (anomalies). A fleet short of it still comes home, with part of the loot (at least half).',
    'Signals are random places that show up on the star chart: wrecks, asteroid fields, comets, pirate dens, battle sites, anomalies, distress calls and sealed vaults. A new one comes in every 8 to 20 minutes and each fades after 2 to 5 hours. A fleet sent to one uses it up.',
  ]) + D.dests.map(d => it('spr:rocket', d.n, `${esc(d.d)} ${Math.round(d.time / 60) >= 60 ? (d.time / 3600) + ' h' : Math.round(d.time / 60) + ' min'} · ${Object.keys(d.loot).join(', ')} · relic ${pc(d.relic)}${d.need ? ' · needs ' + Object.entries(d.need).map(([a, v]) => v + (a === 'guns' ? ' guns' : ' science')).join(' and ') : ''}${d.recruit ? ' · may bring a recruit' : ''}${d.tier ? ` · opens at ${esc(D.planets[Math.min(d.tier, D.planets.length - 1)].n)}` : ''}`)).join('')) +

  sec('contracts', 'spr:paper', 'Contracts', 'contracts', li([
    `Buyers post jobs in Trade, Contracts: deliver alloy or kept scrap, cut sections, scrap ships, catch pods, and so on. You can have ${D.contractCfg.slots} at a time (more with Trade Office rooms).`,
    `A new one is posted about every ${D.contractCfg.every / 60} minutes. Each has a time limit; if it runs out, the contract is gone.`,
    'Progress counts from when the contract was posted. Delivery jobs take the goods when you claim.',
    'Rewards are credits worth a few minutes of income, sometimes rare parts, and now and then a relic.',
  ])) +

  sec('daily', 'spr:calendar', 'Daily goals and streak', 'daily', li([
    `Every day you get ${D.dailyCfg.goals} small goals in Trade, Daily. Each one pays credits and rare parts.`,
    'Finish all three in a day for a relic crate, and your streak goes up by one.',
    `Every streak day gives all drones +${pc(D.dailyCfg.streakBonus)}, up to ${D.dailyCfg.streakMax} days. Miss a whole day and the streak starts again.`,
    'The day changes at midnight on your device.',
  ])) +

  sec('freight', 'col:hub', 'Galactic trade', 'freight', li([
    `Each town's <b>Extractors</b> dig up its planet's good (one crate every ${D.trade.mineSec / 60} minutes per level of output) into the town's <b>Warehouse</b>. Without a Warehouse there is only a shed for ${D.trade.shed}; each Warehouse level stores ${D.trade.store} more.`,
    `Wrecks sometimes carry <b>lost cargo</b> (cargo sections most often, boss wrecks ${D.trade.bossMult}x as often): ${D.goods.filter(g => g.wreck).map(g => g.n.toLowerCase()).join(', ')}. It goes straight down to the Warehouse on the planet you are at, or waits in the station hold (room for ${D.trade.hold}). The cargo lift sends the hold down as soon as there is room.`,
    `Every planet has its own prices. It pays about x${D.trade.want} for the three goods it wants, and only x${D.trade.own} for its own good. Prices drift, and every ${D.trade.rushMin} minutes the planet you are at has a <b>rush</b> on one good (x${D.trade.rush}). Selling a lot in one place makes the price there sag; it recovers by half every ${D.trade.satHalf / 60} minutes.`,
    `Sell by hand in <b>Trade, Market</b> (at the planet the goods are on, ${pc(D.trade.localFee)} fee), or build a <b>Freight Port</b>: each level runs one trade route that ships a crate every ${D.trade.routeSec} seconds to any planet you pick, and sells it there (${pc(D.trade.fee)} fee plus ${pc(D.trade.feePerJump)} for every planet away). Routes keep working while the game is closed.`,
    '<b>Planets, Galaxy</b> shows the whole galaxy: every planet, your towns and your routes. Tap a planet to see what it harvests, what it pays well for and what sells best there right now. Set up and stop trade routes in <b>Trade, Routes</b>; when picking where a route sells, you can tap the planet on the map.',
  ])) +
  sec('market', 'spr:graph', 'Market', 'market', li([
    'Sell scrap, alloy and rare parts for credits in Trade, Market, or buy alloy and rare parts with credits.',
    'Prices drift up and down through the day; the little line shows the last half hour. Sell when the arrow is green and high, buy when it is low.',
    `Every trade has a ${pc(D.market.fee)} fee (the Futures Desk research removes it).`,
    'Kept scrap is sold from the station you are at.',
  ])) +

  sec('relics', 'relic:navy0', 'Relics', 'museum', `<p>Relics are rare finds from cutting ships (bigger ships, better odds), boss wrecks, expeditions, contracts and daily crates. See them in Home, Log, Relics.</p>` + li([
    `There are ${D.relicSets.length} sets of 4. Each relic gives a bonus; finding one you already have adds a shard. Level 1 to 2 needs 2 shards, 2 to 3 needs 3, and so on up to level ${D.relicCfg.maxLevel}. After that, duplicates turn into rare parts.`,
    `A full set of 4 gives +${pc(D.relicCfg.setBonus)} on top.`,
    'Relic Gallery rooms make every relic stronger.',
  ]) + D.relicSets.map(r => it('relic:' + r.id + '0', r.n, `${r.items.join(', ')} · ${esc({ drones: 'all drones', credits: 'credits per scrap', alloy: 'alloy', parts: 'rare parts', tap: 'tap salvage', exp: 'expedition loot' }[r.key])} +${pc(r.per)} each per level`)).join('')) +

  sec('style', 'decor:flag', 'Station style', 'interior', li([
    `Station, Style: ${D.style.paints.length - 1} paint jobs and ${D.style.decor.length} decorations for your station. They are for looks only.`,
    'Each is bought once with credits (the price follows your income) and works on every station until you warp. Each station has its own paint and decorations.',
  ])) +
  sec('crates', 'spr:crate', 'Salvage crates', null, `<p>Now and then a section that breaks off leaves a glowing crate behind (cargo sections more often, after your first ${D.crate.minShips} ships). Tap it within ${D.crate.life} seconds. Inside is one of:</p>` + li([
    'Credits worth about 3 minutes of selling.', 'Alloy worth about 4 minutes of melting (once you make alloy).', 'A handful of rare parts (once you have found some).',
    'A relic (once the station interior is open).', '<b>Lucky streak:</b> ship sections pay x3 for 30 seconds.',
  ])) +
  sec('events', 'spr:star', 'Space events', null, `<p>Every ${Math.round(D.events.every[0] / 60)} to ${Math.round(D.events.every[1] / 60)} minutes (after your first ${D.events.minShips} ships) something happens for a short while. It shows top-left while it lasts.</p>` +
    D.events.list.map(e => it('spr:star', e.n, `${esc(e.d)} Lasts ${e.time} seconds.`)).join('')) +
  sec('hazards', 'spr:skull', 'Debris on the deeper planets', null, `<p>From <b>${D.planets[D.hazard.from].n}</b> on, wrecks break up and chunks fly at your station about every 1 to 2 minutes. Each has a blinking red light and a dotted line to the station. Tap it to shoot it down for scrap.</p>` + li([
    `If it hits, drones at that station lose ${pc(D.hazard.dmg)} of their speed for ${D.hazard.time} seconds (more on deeper planets, up to ${pc(D.hazard.dmgMax)}). Another hit refreshes the damage; it does not stack.`,
    'Research <b>Shielding</b> (Yard, Research): Deflector Plating softens hits, Point Defense shoots some down by itself, Scrap Nets make shot-down debris pay more.',
  ])) +
  sec('codex', 'spr:paper', 'The Codex', null, li([
    `Every wreck is a ship type: ${E.D.ships.reduce((t, c) => t + c.models.length, 0)} kinds across the classes, each with its own paint. Home, Log, Codex shows which you have scrapped and how often, and the ship you are cutting right now.`,
    `Unique wrecks (${E.D.uniques.length} of them) are rare one-off ships with their own names and stories. They show up about once in ${Math.round(1 / E.D.uniqueChance)} ships after your first 10, drop their own keepsake (paint, decoration, drone paint or trail) about 1 time in ${Math.round(1 / E.D.uniqueLoot)}, pay triple scrap, and ones you have not found come first.`,
    'Finding ship types and unique wrecks earns achievements.',
    '<b>Codex sets:</b> log every type in a group for a permanent bonus. Each group in the Codex shows its count and reward:',
  ]) + E.CODEX_SETS.map(c => it(c.id === 'uniques' ? 'spr:star' : c.id === 'bosses' ? 'spr:skull' : 'ship:' + c.id, c.n + ` (${E.setHave(S, c)}/${c.ids.length})`, esc(c.d) + (E.setDone(S, c) ? ' · <b>done</b>' : ''))).join('')) +
  sec('colonies', 'col:dome', 'Colonies', null, `<p>Towns open in the <b>Planets</b> tab once you have reached your second planet and scrapped ${D.unlocks.colony.ships} ships (or ${D.unlocks.colony.min} once the game is ${D.unlocks.colony.days} days old). Fly down to a planet you have reached and found a little town on it. </p>` + li([
    `Each town has ${D.colony.plots} plots along its street. Tap the blinking + to build, tap a building to upgrade it (up to level ${D.colony.maxLevel}). Prices are a few minutes of your credit income.`,
    'Buildings need colonists to work them. Short of colonists, every building in the town works at (colonists ÷ jobs). Habitat Domes add homes; new colonists move in while there are free homes, faster with Hydro Farms.',
    `<b>Ore deposits</b>: tap a planet on the galaxy map to zoom in on it. Drag to turn it (on a computer: drag with the mouse, or use the arrow keys or the mouse wheel), tap <b>Scout</b> to see its deposits. <b>Colonize</b> brings you here to pick the spot. You found a town by tapping where it goes. The best deposit of each ore inside the ring round the town gives +${Math.round(D.depCfg.normal * 100)}% (rich ones +${Math.round(D.depCfg.rich * 100)}%) to that ore's bonus, everywhere. Towns founded before the survey can stake their spot once.`,
    'Survivors from <b>habitat</b> sections you cut sometimes settle in your towns.',
    'A <b>Sun Field</b> powers the buildings on either side (+50%). A <b>Cantina</b> makes the whole town work 10% better per level.',
    `On ${D.planets[D.hazard.from].n} and deeper, storms sometimes knock a building out. Land there and tap it to fix it. Deflector Plating research makes storms rarer.`,
    'Each planet digs up its own good with Extractors:',
  ]) + D.colonyTowns.slice(0, D.planets.length).map((t, p) => it('planet:' + p, `${t.town} · ${D.planets[p].n}`, `${esc(t.good)}: ${t.key === 'section' ? 'ship sections pay' : t.key === 'exp' ? 'expedition loot' : t.key === 'pods' ? 'pods come' : t.key === 'relic' ? 'relic finds' : t.key === 'tap' ? 'taps' : t.key} +${pc(t.per)} per level, at every station.`)).join('')) +
  sec('defense', 'ftr:dart', 'Defense and dogfights', 'defense', `<p>Raiders come for your station. When raids begin, four new station parts open on <b>Station, Outside</b>: the <b>Attack Hangar</b>, <b>Point Defense</b>, the <b>Shield Generator</b> and the <b>Shuttle Port</b>. They are paid in credits, and each station builds its own, with its own fighters. Tap the hangar under the hab ring, or open <b>Station, Hangar</b>, to manage your fighters.</p>` + li([
    `Every so often while you play, an alarm sounds: a <b>raid</b> waits for you for ${D.defense.raidStay} minutes. Pirates, an alien swarm or a meteor storm, in three waves; the last brings something big (a gunboat, a hive ship, giant rocks that split).`,
    '<b>You fly the lead fighter</b>: hold a finger (or the mouse button) in the picture and drag. It flies there, turns to whatever is near and fires on its own. Your other fighters fly as wingmen. Keep the raiders off the station; tap LEAVE (or press Escape) to pull back.',
    `A won raid pays about ${Math.round(D.defense.pay.sec / 60)} minutes of credit income, the same of alloy, some rare parts, and a ${Math.round(D.defense.pay.relic * 100)}% chance of a relic. Every two raids won, the next ones get tougher. A lost fight still pays a little for what you shot down.`,
    `<b>Practice sorties</b> fly any time against a random raider and pay a quarter of a raid, at most every ${D.defense.practiceGap} minutes (after that you can still fly for fun).`,
    `A fighter shot down is back after ${Math.round(D.defense.repairSec / 60)} minutes of repairs. Tap a hangar bay to build or upgrade (+${Math.round(D.defense.perLv * 100)}% hit points and damage a level), pick who you fly, or keep one home.`,
    `<b>Attack Hangar</b>: one bay per level (up to ${D.defense.hangar.max}). Each level opens a better fighter and lets fighters train higher (level ${D.defense.hangar.cap.join(', ')}).`,
    `<b>Point Defense</b>: gun turrets on the truss. They shoot at raiders in a fight, shoot down some debris, and in a meteor shower shoot ${D.defense.turret.meteor} rocks a second per level for you (you still get the scrap).`,
    `<b>Shield Generator</b>: the station takes ${D.defense.shield.perLv} more hits in a fight per level, and ${Math.round(D.defense.shield.block * 100)}% of debris per level breaks up on the shield.`,
    `<b>Shuttle Port</b>: shuttles to your towns. Per level, every town gets ${D.defense.shuttle.homes} more homes and settlers arrive ${Math.round(D.defense.shuttle.grow2 * 100)}% faster.`,
  ]) + D.defense.fighters.map(f => it('ftr:' + f.id, f.n, esc(f.d))).join('')) +
  sec('shipwright', 'spr:wrench', 'The Shipyard', null, `<p>Once expeditions are open, <b>Fleet, Shipyard</b> lets you build your own ships.</p>` + li([
    'Every section you cut leaves a <b>spare</b> of its type (boss sections leave 3).',
    `Lay a keel on the frame of any ship class you have scrapped (bigger frames have more slots), then fill each slot with spares: ${D.wright.spareBase} + the frame's size per slot. You start with ${D.wright.berths} berths; Hangar rooms, Spare Hull and Armada research and the Standing Fleet perk add more, up to ${D.wright.maxBerths} in all.`,
    'A finished ship is an <b>extra expedition ship</b>. You pick which ships fly in <b>Fleet, Expeditions</b>, and their sections change the trip:',
    'Pick its paint and shape from any ship type in your Codex, unique wrecks included. Swap sections any time it is home.',
  ]) + Object.entries(D.wright.stats).map(([t, st]) => it('spr:scrap', D.sections[t].n, esc(st.t))).join('')) +
  sec('factions', 'spr:paper', 'Factions', null, `<p>Every contract is posted by one of three factions (Trade, Factions).</p>` + li([
    `Finishing a job earns +${D.facCfg.gain} standing with whoever posted it, and costs ${D.facCfg.rivalLoss} with their rival. The Free Traders and Red Corsairs can't stand each other; the Salvage Guild has no rival.`,
    `Ranks: ${D.facCfg.names.map((n, i) => n + ' ' + D.facCfg.ranks[i]).join(', ')}. Each rank gives that faction's bonus everywhere, for good.`,
    'Gifts on the way up: a salvage crate at Friend, a relic at Trusted, the faction’s own paint for your station and drones at Honored, and +1 contract slot at Legend.',
    `Every unique wreck belonged to a faction (the Codex shows whose). Scrapping it costs ${-D.facCfg.uniqueOwner} with the owner and earns +${D.facCfg.uniqueRival} with their rival (+${D.facCfg.uniqueOther} with the rest).`,
  ]) + D.factions.map(f => it('spr:paper', f.n, `${esc(f.d)} Bonus: ${f.key === 'tap' ? 'taps' : f.key === 'parts' ? 'rare parts' : f.key} +${pc(f.per)} per rank. Likes jobs: ${f.kinds.join(', ')}.`)).join('')) +
  sec('weekly', 'spr:medal', 'Weekly wreck', 'weekly', `<p>Every week (from Monday) a rare wreck turns up in <b>Fleet, Weekly</b>. It is the same wreck for everybody that week. Cut it apart as fast as you can.</p>` + li([
    'The clock starts on your first tap. Tap each section until it breaks off; the little bar over a section shows what is left of it.',
    'Only taps count: research and upgrades do not help, so it is a fair race at any point in the game.',
    'Each week has a twist: ' + D.weekly.mods.filter(m => m.id !== 'none').map(m => `<b>${m.n}</b> (${m.d.toLowerCase().replace(/\.$/, '')})`).join(', ') + ', or none at all.',
    'Bronze, Silver and Gold times are shown under the wreck. Each medal pays once a week (Gold adds a relic). The first clear each week pays credits and rare parts, and beating your best time pays a little more.',
    'Try as often as you like. Last weeks’ best times are kept in a list.',
  ])) +

  sec('ops', 'spr:skull', 'Salvage operations', null, `<p>After your first ${D.unlocks.opsBosses} boss wrecks, <b>Fleet, Operation</b> has a giant derelict for you every day. Start it and it stays parked for ${D.ops.hours} hours.</p>` + li([
    `It comes apart in four stages: ${D.ops.stages.join(', ')}. Each needs work: ${D.ops.work.join(', ')}.`,
    'Tap the hulk to cut it (Cutter research makes each tap count more). A salvage crew also does 1 work every ' + D.ops.crewSec + ' seconds, even while the game is closed.',
    'Every stage pays when it breaks. The vault pays the most: credits, rare parts, two relics and three salvage crates.',
    'If it drifts off before you finish, you keep what the stages paid. A different hulk comes each day.',
  ]) + D.hulks.map(h => it('spr:skull', h.n, esc(h.d))).join('')) +
  sec('ach', 'spr:medal', 'Achievements', null, li([
    `There are ${E.ACH.length} achievements in Home, Log, Codex (the Achievements drop-down). Each one gives all drones +1%, for good.`,
    'Achievements, relics and the Codex are kept when you warp.',
  ])) +

  sec('warp', 'spr:chart', 'Warping, star charts and perks', null, `<p>On the last planet, a Jump Drive lets you <b>warp</b> to a new galaxy (Planets, Travel). It is a fresh start that makes you stronger.</p>` + li([
    'You lose everything else: every station, crew member, fighter, ship, pet, town, faction standing, piece of gear, cosmetic, research level, credit, alloy and rare part.',
    'You keep your star charts, perks, achievements, daily streak, <b>relics</b> and <b>Codex</b>, so their bonuses carry on into the new galaxy.',
    `You gain <b>star charts</b>: ${D.jump.chartPerDecade} for every 10x scrap salvaged past 1e${D.jump.chartFrom} in that galaxy. That mark goes up with the prices in every new galaxy, so each warp pays about the same. The warp button shows how many you would get now.`,
    `Every star chart you earn multiplies all drones by x${1 + D.jump.chartBonus}, and they stack on each other: 20 charts make drones about x${Math.round((1 + D.jump.chartBonus) ** 20)}, 100 charts about x${Math.round((1 + D.jump.chartBonus) ** 100)}. Spending charts on perks below does not take the bonus away.`,
    'Rare parts come faster in every galaxy after the first, and bigger ships turn up sooner.',
    `Drones and modules cost more in each new galaxy (x${fmt((D.galaxySteps || [D.galaxyCost])[0])} at first; the step gets smaller in later galaxies, once they stop opening new research and Warp upgrades), so your star charts and perks speed you up without skipping the trip.`,
  ]) + D.perks.map(p => it('spr:chart', p.n, `${p.cost} charts · ${esc(p.d)}`)).join('')) +

  sec('overdrive', 'spr:bolt', 'Overdrive', null, li([
    `From your second galaxy on, if your production stops climbing for ${Math.round(D.overdrive.grace / 60)} minutes of play, <b>Overdrive</b> kicks in: all drones double every ${Math.round(D.overdrive.double / 60)} minutes after that, up to x${fmt(D.overdrive.most)}. It shows as an orange chip under the picture.`,
    `It ends as soon as your production (without Overdrive) climbs x${D.overdrive.step} above its best, so it only helps you over a wall. Time away counts at ${Math.round(D.overdrive.offline * 100)}%.`,
    'Overdrive Coils (Frontier Tech research) make it build up faster.',
  ])) +

  sec('offline', 'spr:star', 'Offline and saving', null, li([
    `While the game is closed, your drones keep salvaging at ${pc(D.start.offlineRate)} speed for up to ${D.start.offlineHours} hours (Night Shift perk: full speed, 12 hours; Cold Storage rooms add more hours).`,
    'Crew keep levelling and expeditions keep flying while you are away. Pod boosts and boss wrecks do not wait.',
    'Turn on <b>Notifications</b> in Home, Log, Settings to hear when an expedition is home, crafting is done, storage is full or new daily goals are up, while the game is in the background. Phones pause apps left in the background for a long time, so a notification can come late or not at all.',
    'The game saves by itself every few seconds in this browser. Use Copy save code (Home, Log, Settings) to move your game to another device.',
  ])));
  const CH = [
    ['start', 'spr:scrap', 'Getting started', 'Tapping, ships, pods, crates, offline and saving', ['basics', 'ships', 'pods', 'crates', 'offline']],
    ['grow', 'spr:drone', 'Growing your station', 'Drones, upgrades, modules, rooms and style', ['drones', 'ups', 'modules', 'inside', 'style']],
    ['people', 'spr:person', 'Crew, gear and relics', 'Hiring crew, crafting gear, collecting relics', ['crew', 'stories', 'mascot', 'workshop', 'relics']],
    ['lab', 'spr:flask', 'Research', 'Rare parts, research and the cutter drone', ['lab', 'cutter']],
    ['space', 'spr:rocket', 'Out in space', 'Planets, colonies, defense, events, debris, bosses, operations, the weekly wreck, expeditions and the shipyard', ['planets', 'colonies', 'defense', 'events', 'hazards', 'boss', 'ops', 'weekly', 'exps', 'shipwright']],
    ['trade', 'spr:credits', 'Trade', 'Contracts, factions, daily goals, the market and galactic trade', ['contracts', 'factions', 'daily', 'market', 'freight']],
    ['long', 'spr:chart', 'The long game', 'Achievements, the Codex, warping, star charts and perks', ['ach', 'codex', 'warp']],
  ];
  const ch = CH.find(c => c[0] === guideChap);
  if (!ch) return `<p class="note">Everything the game does, in ${CH.length} chapters. Pick one to read it.</p>` +
    CH.map(c => `<button class="row gch" data-gch="${c[0]}">${iconImg(c[1])}<span><b>${c[2]}</b><small>${c[3]}</small></span><span class="r">${c[4].length} topics ›</span></button>`).join('');
  const i = CH.indexOf(ch), prev = CH[i - 1], next = CH[i + 1];
  return `<div class="btns gnav"><button data-gch="">◀ All chapters</button></div><h3>${ch[2]}</h3>` + ch[4].map(id => T[id]).join('') +
    `<div class="btns gnav">${prev ? `<button data-gch="${prev[0]}">◀ ${prev[2]}</button>` : ''}${next ? `<button data-gch="${next[0]}">${next[2]} ▶</button>` : ''}</div>`;
}
