// Scrapyard Orbit - all game tables live here. Change numbers here, not in the game code.
(function (root) {
  const helpers = [
    // id, name, description, base cost (credits), scrap per second
    { id: 'claw',  n: 'Grabber Claw',     d: 'A spring arm that snags loose bolts.',            cost: 10,     rate: 0.2 },
    { id: 'drone', n: 'Salvage Drone',    d: 'Buzzes out, pries panels, buzzes home.',          cost: 90,     rate: 1 },
    { id: 'tug',   n: 'Tug Pod',          d: 'Drags whole hull plates back to the yard.',       cost: 1.1e3,  rate: 8 },
    { id: 'net',   n: 'Magnet Net',       d: 'Sweeps up every ferrous crumb in its path.',      cost: 1.2e4,  rate: 47 },
    { id: 'crew',  n: 'Cutter Crew',      d: 'Three welders, one torch each, zero patience.',   cost: 1.3e5,  rate: 260 },
    { id: 'barge', n: 'Hauler Barge',     d: 'Swallows wrecks bigger than the station.',         cost: 1.4e6,  rate: 1400 },
    { id: 'swarm', n: 'Nanite Swarm',     d: 'Ten thousand tiny mouths, all chewing.',           cost: 2e7,    rate: 7800 },
    { id: 'tether',n: 'Gravity Tether',   d: 'Reels wrecks in from three orbits away.',          cost: 3.3e8,  rate: 44000 },
    { id: 'crawl', n: 'Wreck Crawler',    d: 'Walks across hulls, eating as it goes.',           cost: 5.1e9,  rate: 260000 },
    { id: 'rake',  n: 'Singularity Rake', d: 'A pocket black hole on a very long stick.',        cost: 7.5e10, rate: 1.6e6 },
  ];

  // Station modules: built with kept scrap (and credits, later alloy). Each has a fixed slot on the station.
  // Unlocked by total scrap ever salvaged this run ("levels" of the yard).
  const modules = [
    { id: 'solar',   n: 'Solar Wings',    unlock: 400,    cost: { scrap: 250, credits: 100 },         max: 5, d: 'Power for the yard.', fx: 'All drones +25% per level.' },
    { id: 'dock',    n: 'Docking Clamp',  unlock: 6e3,    cost: { scrap: 4e3, credits: 2e3 },         max: 5, d: 'Grabs passing derelicts.', fx: 'Derelict pods come 20% more often and pay 50% more per level.' },
    { id: 'foundry', n: 'Foundry',        unlock: 8e4,    cost: { scrap: 5e4, credits: 3e4 },         max: 5, d: 'Melts kept scrap into alloy.', fx: 'Turns 4% of kept scrap into alloy per level (40 scrap = 1 alloy).' },
    { id: 'hab',     n: 'Hab Ring',       unlock: 1e6,    cost: { scrap: 6e5, credits: 4e5, alloy: 200 }, max: 5, d: 'Bunks for a bigger crew.', fx: 'Each tap also salvages 2% of your scrap/sec per level.' },
    { id: 'scanner', n: 'Deep Scanner',   unlock: 1.5e7,  cost: { scrap: 8e6, credits: 6e6, alloy: 2e3 }, max: 5, d: 'Finds the juicy bits.', fx: 'Broken wrecks pay double per level; drones +10% per level.' },
    { id: 'fab',     n: 'Fab Lab',        unlock: 2.5e8,  cost: { scrap: 1.2e8, credits: 9e7, alloy: 2e4 }, max: 5, d: 'Prints parts buyers love.', fx: 'Credits per scrap +30% per level.' },
    { id: 'drive',   n: 'Jump Drive',     unlock: 3e9,    cost: { scrap: 1.5e9, credits: 1e9, alloy: 2e5 }, max: 5, d: 'Folds space. Mostly safely.', fx: 'Lets you Jump to a new orbit. Each level +10% star charts.' },
    { id: 'beacon',  n: 'Signal Beacon',  unlock: 6e10,   cost: { scrap: 3e10, credits: 2e10, alloy: 3e6 }, max: 5, d: 'Calls the rich wrecks in.', fx: 'All drones x1.5 per level; gold wrecks appear.' },
  ];
  const moduleCostGrowth = 8; // each level costs 8x the previous

  // Upgrades are generated: helper tiers, tap tools, recycler presses.
  const upgrades = [];
  const tierAt = [10, 25, 50, 100, 150];
  const tierCost = [12, 120, 1500, 25000, 4e5];
  const tierName = ['Tuned', 'Reinforced', 'Overclocked', 'Military', 'Alien-tech'];
  helpers.forEach((h, i) => tierAt.forEach((at, t) => upgrades.push({
    id: h.id + t, kind: 'helper', target: h.id, need: { own: [h.id, at] }, cost: h.cost * tierCost[t],
    n: tierName[t] + ' ' + h.n, d: h.n + ' salvage x2', tier: t,
  })));
  [['Mag Gloves', 'Taps salvage +1 scrap', 40, 0, 1],
   ['Plasma Cutter', 'Taps also salvage 1% of scrap/sec', 600, 0.01, 0],
   ['Diamond Saw', 'Taps also salvage 2% of scrap/sec', 6e4, 0.02, 0],
   ['Fusion Torch', 'Taps also salvage 3% of scrap/sec', 6e6, 0.03, 0],
   ['Quantum Shears', 'Taps also salvage 5% of scrap/sec', 6e8, 0.05, 0]]
    .forEach(([n, d, cost, pct, flat], t) => upgrades.push({ id: 'tap' + t, kind: 'tap', n, d, cost, pct, flat, tier: t, need: { taps: [0, 50, 300, 1000, 3000][t] } }));
  [['Scrap Compactor', 250], ['Magnetic Sorter', 2.5e4], ['Arc Furnace', 2.5e6], ['Market Uplink', 2.5e8], ['Galactic Exchange', 2.5e10]]
    .forEach(([n, cost], t) => upgrades.push({ id: 'sell' + t, kind: 'sell', n, d: 'Credits per scrap x1.5', cost, tier: t, need: { credAll: cost / 2 } }));

  // Derelict pods drifting past: tap one for a reward.
  const derelicts = [
    { id: 'cargo', n: 'Cargo pod', w: 5, d: 'Credits worth a minute of selling' },
    { id: 'core',  n: 'Hot reactor core', w: 3, d: 'Drones x3 for 30 seconds', mult: 3, time: 30 },
    { id: 'frenzy',n: 'Torch frenzy', w: 2, d: 'Taps x10 for 15 seconds', tap: 10, time: 15 },
  ];

  // Prestige: Jump to a new orbit, keep star charts.
  const jump = { chartScale: 1e10, chartBonus: 0.05 };
  const perks = [
    { id: 'auto',   n: 'Autotap Drone', cost: 3,  d: 'Taps the wreck 4 times a second for you.' },
    { id: 'seed',   n: 'Startup Grant', cost: 5,  d: 'Start each orbit with 500 credits.' },
    { id: 'wings',  n: 'Folding Wings', cost: 8,  d: 'Solar Wings level 1 is kept when you jump.' },
    { id: 'lure',   n: 'Pod Lure',      cost: 12, d: 'Derelict pods come twice as often.' },
    { id: 'offline',n: 'Night Shift',   cost: 20, d: 'Offline salvage at 100% instead of 50%, up to 12 hours.' },
    { id: 'charts', n: 'Star Cartographer', cost: 40, d: 'Star charts give +8% each instead of +5%.' },
  ];

  const start = { creditsPerScrap: 0.5, sellShare: 0.5, tap: 1, wreckHp: 25, offlineHours: 8, offlineRate: 0.5, alloyPerScrap: 1 / 40 };

  const DATA = { helpers, modules, moduleCostGrowth, upgrades, derelicts, jump, perks, start };
  if (typeof module !== 'undefined') module.exports = DATA; else root.DATA = DATA;
})(this);
