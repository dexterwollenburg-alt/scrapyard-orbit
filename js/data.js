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
    { id: 'scanner', n: 'Deep Scanner',   unlock: 1.5e7,  cost: { scrap: 8e6, credits: 6e6, alloy: 2e3 }, max: 5, d: 'Finds the juicy bits.', fx: 'Ship sections pay double per level; drones +10% per level.' },
    { id: 'fab',     n: 'Fab Lab',        unlock: 2.5e8,  cost: { scrap: 1.2e8, credits: 9e7, alloy: 2e4 }, max: 5, d: 'Prints parts buyers love.', fx: 'Credits per scrap +30% per level.' },
    { id: 'drive',   n: 'Jump Drive',     unlock: 3e9,    cost: { scrap: 1.5e9, credits: 1e9, alloy: 2e5 }, max: 5, d: 'Folds space. Mostly safely.', fx: 'Opens the route to the next planet (on the last planet: a warp to a new galaxy). This station +10% per level.' },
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

  // Planets: each galaxy has five. Every planet gets its own station that keeps working when you leave.
  // Drones there salvage planetRate^i times more but cost planetCost^i times more, so each new planet pays better.
  const planets = [
    { id: 'rust',  n: 'Rustbelt',  d: 'The home yard. A rusty gas giant ringed with junk.', bonus: {}, bt: 'No special bonus' },
    { id: 'frost', n: 'Frostline', d: 'An ice world. Cold metal cracks clean.', bonus: { alloy: 2 }, bt: 'Alloy x2 here' },
    { id: 'verd',  n: 'Verdance',  d: 'A jungle moon. Smugglers lose cargo here.', bonus: { pods: 2 }, bt: 'Pods twice as often here' },
    { id: 'cind',  n: 'Cinder',    d: 'A lava world. Old warships drift in its heat.', bonus: { section: 2 }, bt: 'Ship sections pay x2 here' },
    { id: 'umbra', n: 'Umbral',    d: 'A violet giant at the galaxy rim. Capital ships come here to die.', bonus: { parts: 2 }, bt: 'Rare parts x2 here' },
  ];
  const planetRate = 1e7, planetCost = 1.7e8;
  const galaxies = ['Cinder Reach', 'Pale Spiral', 'Hollow Cluster', 'Gilded Veil', 'Shattered Wheel', 'Last Lantern'];

  // Ships to scrap. Bigger classes come in sections: tap any section to cut it loose; each pays something different.
  const sections = {
    hull:    { n: 'Hull',    pays: 'scrap' },
    cargo:   { n: 'Cargo',   pays: 'credits' },
    engine:  { n: 'Engine',  pays: 'alloy' },
    reactor: { n: 'Reactor', pays: 'rare parts' },
    turret:  { n: 'Turret',  pays: 'alloy + scrap' },
    bridge:  { n: 'Bridge',  pays: 'rare parts + scrap' },
  };
  const ships = [
    { id: 'shuttle',  n: 'Shuttle',      secs: ['hull'] },
    { id: 'freight',  n: 'Freighter',    secs: ['engine', 'cargo', 'bridge'] },
    { id: 'cruiser',  n: 'Cruiser',      secs: ['engine', 'hull', 'reactor', 'bridge'] },
    { id: 'warship',  n: 'Warship',      secs: ['engine', 'turret', 'reactor', 'hull', 'bridge'] },
    { id: 'capital',  n: 'Capital Ship', secs: ['engine', 'engine', 'cargo', 'reactor', 'turret', 'bridge'] },
  ];

  // Research: four branches, bought in order with rare parts. Resets when you warp.
  const research = [
    { id: 'c1', br: 'Cutting', n: 'Focused Lasers',    cost: 5,  d: 'Taps cut 2 points off a section instead of 1.' },
    { id: 'c2', br: 'Cutting', n: 'Auto-Cutter',       cost: 25,  d: 'A cutter arm cuts the ship once a second.' },
    { id: 'c3', br: 'Cutting', n: 'Section Scanner',   cost: 120, d: 'Ship sections pay x2.' },
    { id: 'c4', br: 'Cutting', n: 'Demolition Charges',cost: 500, d: 'Finishing a ship pays x3; the auto-cutter works 3 times as fast.' },
    { id: 'd1', br: 'Drones',  n: 'Swarm Logic',       cost: 5,  d: 'All drones +50%.' },
    { id: 'd2', br: 'Drones',  n: 'Bulk Fabrication',  cost: 25,  d: 'Drones cost 20% less.' },
    { id: 'd3', br: 'Drones',  n: 'Overdrive Cores',   cost: 120, d: 'All drones x2.' },
    { id: 'd4', br: 'Drones',  n: 'Hive Mind',         cost: 500, d: 'All drones x3.' },
    { id: 't1', br: 'Trade',   n: 'Trade Routes',      cost: 5,  d: 'Credits per scrap x1.5.' },
    { id: 't2', br: 'Trade',   n: 'Alloy Smelting',    cost: 25,  d: 'Alloy x2.' },
    { id: 't3', br: 'Trade',   n: 'Pod Magnet',        cost: 120, d: 'Pods come twice as often and pay x2.' },
    { id: 't4', br: 'Trade',   n: 'Market Monopoly',   cost: 500, d: 'Credits per scrap x3.' },
    { id: 'f1', br: 'Fleet',   n: 'Salvage Claims',    cost: 5,  d: 'Ship sections are 25% easier to cut.' },
    { id: 'f2', br: 'Fleet',   n: 'Rare Finds',        cost: 25, d: 'Rare parts x2.' },
    { id: 'f3', br: 'Fleet',   n: 'Deep Space Sonar',  cost: 120, d: 'Bigger ships show up one class early.' },
    { id: 'f4', br: 'Fleet',   n: 'Graveyard Charts',  cost: 500, d: 'Every ship you finish adds +1% to all drones (up to +100%).' },
  ];

  // Prestige: warp to a new galaxy from the last planet. Keep star charts, perks and achievements.
  const jump = { chartFrom: 30, chartPerDecade: 5, chartBonus: 0.05 }; // charts = 5 per power of ten of scrap past 1e30 this galaxy
  const perks = [
    { id: 'auto',   n: 'Autotap Drone', cost: 3,  d: 'Taps the ship 4 times a second for you.' },
    { id: 'seed',   n: 'Startup Grant', cost: 5,  d: 'Start each galaxy with 500 credits and 5 rare parts.' },
    { id: 'wings',  n: 'Folding Wings', cost: 8,  d: 'Every new station starts with Solar Wings level 1.' },
    { id: 'lure',   n: 'Pod Lure',      cost: 12, d: 'Derelict pods come twice as often.' },
    { id: 'offline',n: 'Night Shift',   cost: 20, d: 'Offline salvage at 100% instead of 50%, up to 12 hours.' },
    { id: 'cargo',  n: 'Parts Broker',  cost: 30, d: 'Rare parts x2.' },
    { id: 'charts', n: 'Star Cartographer', cost: 40, d: 'Star charts give +8% each instead of +5%.' },
  ];

  const start = { creditsPerScrap: 0.5, sellShare: 0.5, tap: 1, wreckHp: 25, offlineHours: 8, offlineRate: 0.5, alloyPerScrap: 1 / 40 };

  const DATA = { helpers, modules, moduleCostGrowth, upgrades, derelicts, planets, planetRate, planetCost, galaxies, sections, ships, research, jump, perks, start };
  if (typeof module !== 'undefined') module.exports = DATA; else root.DATA = DATA;
})(this);
