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
    { id: 'hive',  n: 'Hive Carrier',     d: 'A mothership that launches its own little drones.', cost: 1.1e12, rate: 1e7 },
    { id: 'forge', n: 'Star Forge',       d: 'Melts whole wrecks in the heart of a captive sun.', cost: 1.6e13, rate: 6.2e7 },
  ];

  // Station modules: built with kept scrap (and credits, later alloy). Each has a fixed slot on the outside of the station.
  const modules = [
    { id: 'solar',   n: 'Solar Wings',    unlock: 400,    cost: { scrap: 250, credits: 100 },         max: 5, d: 'Power for the yard.', fx: 'All drones +25% per level.' },
    { id: 'dock',    n: 'Docking Clamp',  unlock: 6e3,    cost: { scrap: 4e3, credits: 2e3 },         max: 5, d: 'Grabs passing derelicts.', fx: 'Derelict pods come 20% more often and pay 50% more per level.' },
    { id: 'foundry', n: 'Foundry',        unlock: 8e4,    cost: { scrap: 5e4, credits: 3e4 },         max: 5, d: 'Melts kept scrap into alloy.', fx: 'Turns 4% of kept scrap into alloy per level (40 scrap = 1 alloy).' },
    { id: 'hab',     n: 'Hab Ring',       unlock: 1e6,    cost: { scrap: 6e5, credits: 4e5, alloy: 200 }, max: 5, d: 'Bunks for a bigger crew.', fx: 'Each tap also salvages 2% of your scrap/sec per level; +1 crew bed per level.' },
    { id: 'scanner', n: 'Deep Scanner',   unlock: 1.5e7,  cost: { scrap: 8e6, credits: 6e6, alloy: 2e3 }, max: 5, d: 'Finds the juicy bits.', fx: 'Ship sections pay double per level; drones +10% per level.' },
    { id: 'fab',     n: 'Fab Lab',        unlock: 2.5e8,  cost: { scrap: 1.2e8, credits: 9e7, alloy: 2e4 }, max: 5, d: 'Prints parts buyers love.', fx: 'Credits per scrap +30% per level.' },
    { id: 'drive',   n: 'Jump Drive',     unlock: 3e9,    cost: { scrap: 1.5e9, credits: 1e9, alloy: 2e5 }, max: 5, d: 'Folds space. Mostly safely.', fx: 'Opens the route to the next planet (on the last planet: a warp to a new galaxy). This station +10% per level.' },
    { id: 'beacon',  n: 'Signal Beacon',  unlock: 6e10,   cost: { scrap: 3e10, credits: 2e10, alloy: 3e6 }, max: 5, d: 'Calls the rich wrecks in.', fx: 'All drones x1.5 per level; gold wrecks appear.' },
  ];
  const moduleCostGrowth = 8; // each level costs 8x the previous

  // Upgrades are generated: helper tiers, tap tools, recycler presses.
  const upgrades = [];
  const tierAt = [10, 25, 50, 100, 150, 200, 300, 400];
  const tierCost = [12, 120, 1500, 25000, 4e5, 1e7, 5e8, 4e10];
  const tierName = ['Tuned', 'Reinforced', 'Overclocked', 'Military', 'Alien-tech', 'Quantum', 'Void-forged', 'Starborn'];
  helpers.forEach(h => tierAt.forEach((at, t) => upgrades.push({
    id: h.id + t, kind: 'helper', target: h.id, need: { own: [h.id, at] }, cost: h.cost * tierCost[t],
    n: tierName[t] + ' ' + h.n, d: h.n + ' salvage x2', tier: t,
  })));
  [['Mag Gloves', 'Taps salvage +1 scrap', 40, 0, 1],
   ['Plasma Cutter', 'Taps also salvage 1% of scrap/sec', 600, 0.01, 0],
   ['Diamond Saw', 'Taps also salvage 2% of scrap/sec', 6e4, 0.02, 0],
   ['Fusion Torch', 'Taps also salvage 3% of scrap/sec', 6e6, 0.03, 0],
   ['Quantum Shears', 'Taps also salvage 5% of scrap/sec', 6e8, 0.05, 0],
   ['Graviton Hammer', 'Taps also salvage 8% of scrap/sec', 6e11, 0.08, 0],
   ['Star Splitter', 'Taps also salvage 12% of scrap/sec', 6e15, 0.12, 0],
   ['Entropy Blade', 'Taps also salvage 20% of scrap/sec', 6e20, 0.2, 0]]
    .forEach(([n, d, cost, pct, flat], t) => upgrades.push({ id: 'tap' + t, kind: 'tap', n, d, cost, pct, flat, tier: t, need: { taps: [0, 50, 300, 1000, 3000, 6000, 10000, 16000][t] } }));
  [['Scrap Compactor', 250], ['Magnetic Sorter', 2.5e4], ['Arc Furnace', 2.5e6], ['Market Uplink', 2.5e8], ['Galactic Exchange', 2.5e10],
   ['Hyperlane Brokers', 2.5e14], ['Quantum Ledger', 2.5e19], ['Infinite Bazaar', 2.5e25]]
    .forEach(([n, cost], t) => upgrades.push({ id: 'sell' + t, kind: 'sell', n, d: 'Credits per scrap x1.5', cost, tier: t, need: { credAll: cost / 2 } }));
  // warp upgrades: each galaxy after the first opens one more x2 for every drone (own 25 of it) and one more x1.5 for taps
  for (let g = 1; g <= 8; g++) {
    helpers.forEach(h => upgrades.push({ id: h.id + 'g' + g, kind: 'helper', target: h.id, need: { own: [h.id, 25], gal: g }, cost: h.cost * tierCost[Math.min(7, g)] * 4,
      n: 'Warp-' + g + ' ' + h.n, d: h.n + ' salvage x2 (galaxy ' + (g + 1) + ')', tier: 7 }));
    upgrades.push({ id: 'tapg' + g, kind: 'tapx', n: 'Warp-' + g + ' Gauntlet', d: 'Taps salvage x1.5 (galaxy ' + (g + 1) + ')', cost: 400 * 30 ** g, tier: 7, need: { taps: 100, gal: g } });
  }

  // Derelict pods drifting past: tap one for a reward.
  const derelicts = [
    { id: 'cargo', n: 'Cargo pod', w: 5, d: 'Credits worth a minute of selling' },
    { id: 'core',  n: 'Hot reactor core', w: 3, d: 'Drones x3 for 30 seconds', mult: 3, time: 30 },
    { id: 'frenzy',n: 'Torch frenzy', w: 2, d: 'Taps x10 for 15 seconds', tap: 10, time: 15 },
  ];

  // Planets: each galaxy has ten. Every planet gets its own station that keeps working when you leave.
  // Drones there salvage planetRate^i times more but cost planetCost^i times more.
  const planets = [
    { id: 'rust',  n: 'Rustbelt',    d: 'The home yard. A rusty gas giant ringed with junk.', bonus: {}, bt: '' },
    { id: 'frost', n: 'Frostline',   d: 'An ice world. Cold metal cracks clean.', bonus: { alloy: 2 }, bt: 'Alloy x2 here' },
    { id: 'verd',  n: 'Verdance',    d: 'A jungle world with a small red moon. Smugglers lose cargo here.', bonus: { pods: 2 }, bt: 'Pods twice as often here' },
    { id: 'cind',  n: 'Cinder',      d: 'A lava world. Old warships drift in its heat.', bonus: { section: 2 }, bt: 'Ship sections pay x2 here' },
    { id: 'umbra', n: 'Umbral',      d: 'A violet giant. Capital ships come here to die.', bonus: { parts: 2 }, bt: 'Rare parts x2 here' },
    { id: 'salt',  n: 'Saltmere',    d: 'A grey ocean world under the busiest trade lanes.', bonus: { credits: 2 }, bt: 'Credits per scrap x2 here' },
    { id: 'glass', n: 'Glasshollow', d: 'A cracked crystal moon full of old shrines.', bonus: { relic: 2 }, bt: 'Relics twice as likely here' },
    { id: 'gale',  n: 'Galeheart',   d: 'A storm giant. Its winds fling wrecks into orbit.', bonus: { xp: 2 }, bt: 'Crew here level up twice as fast' },
    { id: 'bone',  n: 'Bonefield',   d: 'A pale dead world circled by a graveyard of fleets.', bonus: { boss: 2 }, bt: 'Boss wrecks twice as often here' },
    { id: 'last',  n: 'Lastlight',   d: 'The last planet before the dark. Out here the sun is just a bright star.', bonus: { drones: 3 }, bt: 'Drones x3 here' },
  ];
  // from the third planet on, drone prices grow only as fast as what drones make (before, each planet was 70x harder than the
  // last and the game stalled around the sixth)
  // galaxyCost: every warp makes drones and modules this much dearer, so the kept bonuses do not make each new galaxy a walk
  const planetRate = 1e7, planetCost = 7e8, costKnee = 2, costLate = 5e7, galaxyCost = 300;
  // galaxySteps: how much dearer each warp makes things; the early warps keep the full x300, later ones step less so a deep run does not hit a wall
  const galaxySteps = [300, 300, 300, 300, 300, 150, 100, 70, 50, 40, 30, 25];
  // each planet's step up in drone prices from the one before (index = planet). The middle planets climb 4e7 a step;
  // from Galeheart on the steps are smaller, since by then the one-off boosts (yard upgrades and the like) have run out
  // and a steady step left a days-long wall there (tools/play.js: casual first warp ~day 12, idle ~day 20-25)
  const costSteps = [1, 7e8, 7e8, 4e7, 4e7, 4e7, 4e7, 1.2e7, 2e7, 2e7];
  const galaxies = ['Cinder Reach', 'Pale Spiral', 'Hollow Cluster', 'Gilded Veil', 'Shattered Wheel', 'Last Lantern'];

  // Ships to scrap. Bigger classes come in sections: tap any section to cut it loose; each pays something different.
  const sections = {
    hull:    { n: 'Hull',    pays: 'scrap' },
    cargo:   { n: 'Cargo',   pays: 'credits' },
    engine:  { n: 'Engine',  pays: 'alloy' },
    reactor: { n: 'Reactor', pays: 'rare parts' },
    turret:  { n: 'Turret',  pays: 'alloy + scrap' },
    bridge:  { n: 'Bridge',  pays: 'rare parts + scrap' },
    armor:   { n: 'Armor',   pays: 'lots of scrap (tough to cut)' },
    tank:    { n: 'Fuel tank', pays: 'credits + scrap' },
    sensor:  { n: 'Sensor mast', pays: 'rare parts + scrap' },
    solar:   { n: 'Solar wing', pays: 'alloy' },
    habitat: { n: 'Habitat', pays: 'scrap + credits, relics 3x as likely' },
    hangar:  { n: 'Hangar',  pays: 'scrap, and always drops a salvage crate' },
  };
  const ships = [
    { id: 'shuttle',  n: 'Shuttle',      secs: ['hull'] },
    { id: 'freight',  n: 'Freighter',    secs: ['engine', 'cargo', 'bridge'] },
    { id: 'cruiser',  n: 'Cruiser',      secs: ['engine', 'hull', 'reactor', 'bridge'] },
    { id: 'warship',  n: 'Warship',      secs: ['engine', 'turret', 'reactor', 'hull', 'bridge'] },
    { id: 'capital',  n: 'Capital Ship', secs: ['engine', 'engine', 'cargo', 'reactor', 'turret', 'bridge'] },
    { id: 'carrier',  n: 'Carrier',      secs: ['engine', 'hull', 'cargo', 'reactor', 'hull', 'turret', 'bridge'] },
    { id: 'titan',    n: 'Titan',        secs: ['engine', 'engine', 'reactor', 'turret', 'cargo', 'reactor', 'bridge'] },
  ];
  // Ship types: every wreck is one of these models of its class, each with its own paint (hull, shadow, highlight).
  // They fill the Codex (Log tab) as you scrap them.
  const GREY = ['G', 'g', 'w'], BLUE = ['b', 'B', 'c'], RUST = ['N', 'n', 'f'], ORANGE = ['o', 'n', 'y'], WHITE = ['w', 'G', 'W'],
    NAVY = ['m', 't', 'G'], RED = ['r', 'R', 'o'], GREEN = ['l', 'm', 'L'], PURPLE = ['p', 'P', 'w'], DARK = ['g', 't', 'G'], YELLOW = ['y', 'o', 'W'], TEAL = ['c', 'b', 'W'];
  // [id, name, paint, sections (default: the class's), shape]. Shapes: stagger, arch, sag, fins, stagger+fins, arch+fins;
  // shuttles: wings, long, twin.
  const E_ = 'engine', CA = 'cargo', R_ = 'reactor', B_ = 'bridge', H_ = 'hull', T_ = 'turret', AR = 'armor', TK = 'tank', SE = 'sensor', SO = 'solar', HA = 'habitat', HG = 'hangar';
  const models = {
    shuttle: [['rust', 'Rust Bucket', GREY], ['courier', 'Courier Skiff', BLUE, null, 'wings'], ['miner', 'Mining Shuttle', ORANGE, null, 'twin'], ['medic', 'Ambulance Shuttle', WHITE, null, 'long'],
      ['prison', 'Prison Transport', NAVY], ['yacht', 'Space Yacht', TEAL, null, 'wings'], ['taxi', 'Orbit Taxi', YELLOW, null, 'long'], ['drill', 'Drill Pod', RUST, null, 'twin']],
    freight: [['bulk', 'Bulk Hauler', GREY], ['ice', 'Ice Freighter', WHITE, [E_, CA, TK, B_]], ['ore', 'Ore Barge', RUST, null, 'sag'], ['tanker', 'Fuel Tanker', ORANGE, [E_, TK, TK, B_]],
      ['mail', 'Mail Runner', BLUE, null, 'fins'], ['reefer', 'Reefer Hauler', TEAL, [E_, CA, CA, B_], 'stagger'], ['solarb', 'Solar Barge', YELLOW, [E_, SO, CA, SO, B_]], ['express', 'Express Courier', RED, [E_, E_, CA, B_], 'fins']],
    cruiser: [['patrol', 'Patrol Cruiser', GREY], ['survey', 'Survey Cruiser', GREEN, [E_, SE, R_, B_]], ['raider', 'Pirate Raider', RED, null, 'fins'], ['liner', 'Luxury Liner', WHITE, [E_, HA, R_, B_], 'arch'],
      ['lab', 'Science Vessel', PURPLE, [E_, SE, R_, HA, B_], 'stagger'], ['scout', 'Scout Cruiser', BLUE, [E_, SE, R_, B_], 'fins'], ['armored', 'Armored Cruiser', DARK, [E_, AR, R_, AR, B_]], ['pilgrim', 'Pilgrim Liner', YELLOW, [E_, HA, HA, B_], 'arch']],
    warship: [['frigate', 'Frigate', GREY], ['corvette', 'Corvette', NAVY, null, 'sag'], ['gunboat', 'Gunboat', RED, [E_, T_, T_, R_, B_]], ['stealth', 'Stealth Destroyer', DARK, null, 'fins'],
      ['missile', 'Missile Boat', ORANGE, [E_, T_, TK, T_, B_]], ['ironclad', 'Ironclad', RUST, [E_, AR, T_, AR, B_]], ['picket', 'Picket Ship', GREEN, [E_, SE, T_, R_, B_], 'arch+fins'], ['lancer', 'Lancer', TEAL, [E_, E_, T_, T_, B_], 'stagger']],
    capital: [['battle', 'Battleship', GREY], ['command', 'Command Ship', BLUE, [E_, E_, SE, R_, T_, B_], 'arch'], ['factory', 'Factory Ship', RUST, [E_, E_, CA, SO, R_, B_]], ['hospital', 'Hospital Ship', WHITE, [E_, HA, CA, R_, HA, B_]],
      ['warbarge', 'War Barge', RED, [E_, E_, AR, R_, T_, B_], 'sag'], ['flagship', 'Flagship', NAVY, [E_, E_, AR, R_, T_, T_, B_], 'arch+fins'], ['refinery', 'Refinery Ship', ORANGE, [E_, TK, SO, R_, CA, B_]], ['seedark', 'Seed Ark', GREEN, [E_, HA, HA, R_, CA, B_], 'arch']],
    carrier: [['fleet', 'Fleet Carrier', GREY, [E_, H_, HG, R_, H_, T_, B_]], ['dronec', 'Drone Carrier', GREEN, [E_, HG, CA, R_, HG, T_, B_]], ['escort', 'Escort Carrier', NAVY, null, 'sag'], ['colony', 'Colony Carrier', WHITE, [E_, HA, CA, R_, HA, T_, B_], 'arch'],
      ['smuggler', 'Smuggler Carrier', PURPLE, [E_, CA, CA, R_, HG, B_], 'fins'], ['super', 'Supercarrier', BLUE, [E_, E_, HG, R_, HG, T_, B_], 'arch+fins'], ['tender', 'Repair Tender', YELLOW, [E_, HG, TK, R_, SO, B_]], ['swarmm', 'Swarm Mother', RED, [E_, HG, HG, R_, HG, B_], 'stagger']],
    titan: [['titan', 'Titan', GREY], ['ember', 'Ember Titan', ORANGE, null, 'fins'], ['void', 'Void Titan', PURPLE, [E_, E_, R_, SE, CA, R_, B_], 'arch'], ['frost', 'Frost Titan', WHITE, [E_, E_, R_, T_, TK, R_, B_]],
      ['iron', 'Iron Titan', RUST, [E_, AR, R_, T_, AR, R_, B_], 'sag'], ['storm', 'Storm Titan', BLUE, [E_, E_, R_, T_, AR, R_, B_], 'stagger+fins'], ['ancient', 'Ancient Titan', GREEN, [E_, AR, R_, SE, AR, R_, B_], 'arch'], ['sun', 'Sun Titan', YELLOW, [E_, SO, R_, SO, R_, SO, B_], 'fins']],
  };
  ships.forEach(c => { c.models = models[c.id].map(([id, n, paint, secs, shape]) => ({ id: c.id + '.' + id, n, paint, cls: c.id, secs: secs || null, shape: shape || null })); });
  // Unique wrecks: one of a kind, rare, pay triple, and each has a story. Each time you scrap one there is a chance
  // it drops its keepsake: a paint job, decoration, drone paint or drone trail you cannot buy (style.* with the same uq).
  const uniques = [
    { id: 'u.kettle', n: 'The Leaky Kettle', cls: 'shuttle', paint: ORANGE, shape: 'twin', d: 'A tug that boiled its own coolant. Still warm.' },
    { id: 'u.goodnight', n: 'Goodnight Moon', cls: 'shuttle', paint: NAVY, shape: 'wings', d: 'Its autopilot only knew lullabies.' },
    { id: 'u.lunchbox', n: 'The Lunchbox', cls: 'shuttle', paint: YELLOW, shape: 'long', d: 'A school shuttle. Every seat still has a name sticker.' },
    { id: 'u.hermit', n: "Hermit's Shell", cls: 'shuttle', paint: RUST, d: 'Someone lived alone in here for forty years. Tidy, though.' },
    { id: 'u.marigold', n: "Marigold's Last Delivery", cls: 'freight', paint: ['y', 'o', 'W'], d: 'Every crate is addressed to the same house.' },
    { id: 'u.snack', n: 'The Midnight Snack', cls: 'freight', paint: PURPLE, secs: [E_, CA, CA, B_], d: 'A vending-machine freighter. Mostly crisps.' },
    { id: 'u.postman', n: "Postman's Patience", cls: 'freight', paint: BLUE, shape: 'fins', d: 'Still carrying a letter marked URGENT. Dated 300 years ago.' },
    { id: 'u.bees', n: 'The Bumble', cls: 'freight', paint: ['y', 'k', 'o'], secs: [E_, TK, CA, B_], shape: 'stagger', d: 'A pollen freighter. The hull still buzzes.' },
    { id: 'u.circus', n: 'Grand Orbital Circus', cls: 'freight', paint: RED, secs: [E_, HA, CA, B_], shape: 'arch', d: 'The big top is folded in the hold. The clowns are not.' },
    { id: 'u.flames', n: 'Questionable Decisions', cls: 'cruiser', paint: RED, shape: 'fins', d: 'Somebody painted flames on the reactor.' },
    { id: 'u.hymn', n: 'Hymn of Rust', cls: 'cruiser', paint: RUST, d: 'The hull hums in a minor key when you cut it.' },
    { id: 'u.teapot', n: "Her Majesty's Teapot", cls: 'cruiser', paint: WHITE, secs: [E_, HA, R_, HA, B_], shape: 'arch', d: 'Fine china in every cabin, all of it unbroken.' },
    { id: 'u.ghost', n: 'The Grey Lady', cls: 'cruiser', paint: ['w', 'G', 'W'], shape: 'sag', d: 'Lights flicker on in rooms nobody is in.' },
    { id: 'u.brick', n: 'Big Brick', cls: 'warship', paint: DARK, secs: [E_, AR, AR, R_, B_], d: 'Designed by a committee of bricklayers.' },
    { id: 'u.polite', n: 'Peaceful Intentions', cls: 'warship', paint: WHITE, d: 'Forty guns and one very polite captain.' },
    { id: 'u.sorry', n: 'Apology Accepted', cls: 'warship', paint: NAVY, shape: 'stagger', d: 'Its guns were painted on. Nobody ever checked.' },
    { id: 'u.thunder', n: 'Thunderclap', cls: 'warship', paint: DARK, secs: [E_, T_, T_, T_, B_], shape: 'fins', d: 'Every shot it fired is still echoing somewhere.' },
    { id: 'u.duck', n: 'Rubber Duck', cls: 'warship', paint: YELLOW, shape: 'arch', d: 'The bravest yellow warship ever built.' },
    { id: 'u.whale', n: 'Blue Whale', cls: 'capital', paint: BLUE, shape: 'sag', d: 'The crew swore it sang to passing comets.' },
    { id: 'u.gravy', n: 'Gravy Train', cls: 'capital', paint: ORANGE, secs: [E_, E_, CA, HA, CA, B_], d: 'A battleship refitted as a soup kitchen.' },
    { id: 'u.cathedral', n: 'Cathedral of Stars', cls: 'capital', paint: PURPLE, secs: [E_, HA, SE, R_, HA, B_], shape: 'arch+fins', d: 'Stained glass from bow to stern.' },
    { id: 'u.casino', n: 'Lucky Seven', cls: 'capital', paint: GREEN, secs: [E_, E_, CA, CA, R_, CA, B_], d: 'The slot machines still pay out. Sometimes.' },
    { id: 'u.library', n: 'The Long Library', cls: 'capital', paint: RUST, secs: [E_, HA, HA, HA, R_, B_], shape: 'stagger', d: "Every book ever printed, and a few that weren't." },
    { id: 'u.nest', n: 'The Nest', cls: 'carrier', paint: GREEN, secs: [E_, HG, HG, R_, H_, T_, B_], d: 'Something lived in the hangar. It left.' },
    { id: 'u.mothership', n: 'Mother Goose', cls: 'carrier', paint: WHITE, secs: [E_, HG, HG, R_, HG, HG, B_], shape: 'arch', d: 'Carried a hundred little shuttles, and tucked them all in.' },
    { id: 'u.hive', n: 'The Hum', cls: 'carrier', paint: ['y', 'n', 'o'], secs: [E_, HG, HG, R_, HG, B_], shape: 'stagger', d: 'Something built wax walls in the hangars.' },
    { id: 'u.parade', n: 'Last Parade', cls: 'carrier', paint: RED, shape: 'fins', d: 'Confetti still floats in every corridor.' },
    { id: 'u.lighthouse', n: 'Lighthouse of Nowhere', cls: 'titan', paint: ['W', 'w', 'y'], secs: [E_, E_, R_, SE, SE, R_, B_], d: 'Its lights never went out. Nobody knows who kept them on.' },
    { id: 'u.afternoon', n: 'The Endless Afternoon', cls: 'titan', paint: PURPLE, shape: 'sag', d: 'Every clock aboard stopped at 4:15.' },
    { id: 'u.crown', n: 'Crown of the Deep', cls: 'titan', paint: YELLOW, secs: [E_, AR, R_, HA, AR, R_, B_], shape: 'arch+fins', d: "A king's titan. The throne room is empty but warm." },
    { id: 'u.whisper', n: 'The Whisper', cls: 'titan', paint: DARK, shape: 'fins', d: 'No sound inside. Not even your own footsteps.' },
    { id: 'u.eden', n: 'Eden Engine', cls: 'titan', paint: GREEN, secs: [E_, HA, R_, SO, HA, R_, B_], shape: 'arch', d: 'A forest grows in the reactor hall.' },
  ];
  const uniqueChance = 0.04, uniquePay = 3, uniqueLoot = 0.25; // a unique drops its keepsake 1 time in 4
  // Boss wrecks: huge derelicts that drift past on a timer. Cut them apart before they leave.
  const bosses = [
    { id: 'dread', n: 'Dreadnought',    secs: ['engine', 'engine', 'turret', 'reactor', 'turret', 'hull', 'bridge'] },
    { id: 'ark',   n: 'Colony Ark',     secs: ['engine', 'cargo', 'cargo', 'hull', 'reactor', 'cargo', 'bridge'] },
    { id: 'hulk',  n: 'Leviathan Hulk', secs: ['engine', 'reactor', 'hull', 'hull', 'reactor', 'turret', 'bridge'] },
  ];
  // Codex sets: log every type in a group for a permanent bonus (key = a bonus from E.bonuses, v = +x)
  const codexSets = [
    { id: 'shuttle', key: 'tap', v: 0.1, d: 'Tap salvage +10%' },
    { id: 'freight', key: 'credits', v: 0.1, d: 'Credits per scrap +10%' },
    { id: 'cruiser', key: 'drones', v: 0.1, d: 'All drones +10%' },
    { id: 'warship', key: 'section', v: 0.15, d: 'Ship sections pay +15%' },
    { id: 'capital', key: 'parts', v: 0.15, d: 'Rare parts +15%' },
    { id: 'carrier', key: 'pods', v: 0.15, d: 'Pods come 15% more often' },
    { id: 'titan', key: 'drones', v: 0.25, d: 'All drones +25%' },
    { id: 'uniques', key: 'relic', v: 0.25, d: 'Relic finds +25%' },
    { id: 'bosses', key: 'tap', v: 0.25, d: 'Tap salvage +25%' },
  ];
  // salvage crates: now and then a section that breaks off leaves a crate behind (cargo sections more often)
  const crate = { chance: 0.03, cargo: 0.08, minShips: 5, life: 12 };
  // space events: every so often something happens for half a minute
  const events = { every: [420, 780], minShips: 20, list: [
    { id: 'meteor', n: 'Meteor shower', d: 'Rocks are streaking past. Tap them for scrap!', time: 30, t: 'tap the rocks' },
    { id: 'flare', n: 'Solar flare', d: 'The sun flares: drones work at half speed, but every tap salvages x4.', time: 30, t: 'drones x0.5, taps x4', mult: 0.5, tap: 4 },
    { id: 'convoy', n: 'Derelict convoy', d: 'A line of light wrecks drifts in: ships are half as tough and pay x2 when finished.', time: 45, t: 'ships half as tough, pay x2', hp: 0.5, done: 2 },
  ] };
  // hazard on the deeper planets: debris heads for the station. Tap it before it hits, or drones lose speed for a while.
  const hazard = { from: 3, every: [55, 120], sec: 9, dmg: 0.25, dmgPer: 0.05, dmgMax: 0.6, time: 60 };
  // station style: paint jobs (base, shadow, highlight of the station's metal) and decorations. Bought once with credits, kept forever.
  const style = {
    // uq = only drops from that unique wreck (cannot be bought)
    paints: [
      { id: 'steel', n: 'Classic Steel', d: 'Bare hull metal, the way the yard first handed the station over. Honest, scratched, and still standing.', c: null },
      { id: 'white', n: 'Clean White', d: 'Polished until it shines. Every scrapper says they will keep it clean. Nobody ever has.', c: ['#d8dde8', '#8a93a8', '#ffffff'] },
      { id: 'rust', n: 'Rust Bucket', d: 'Not paint, strictly speaking. Old haulers swear the rust holds the hull together.', c: ['#b5733f', '#6a3a2a', '#e8a46a'] },
      { id: 'navy', n: 'Navy Blue', d: 'The deep blue of the old Orbital Navy. Their fleet is long gone, but their paint tins are everywhere.', c: ['#3a5a9a', '#1f3060', '#9ab8e8'] },
      { id: 'mint', n: 'Mint', d: 'Mixed by a cook who wanted the station to look like ice cream. It caught on.', c: ['#4fb890', '#2a6a58', '#b8f0d8'] },
      { id: 'hazard', n: 'Hazard Orange', d: 'So passing ships see you from far off and steer around you. Mostly they do.', c: ['#e07a24', '#8a4a1c', '#ffc070'] },
      { id: 'royal', n: 'Royal Purple', d: 'Worn by a kingdom of three moons that no longer exists. The paint outlasted the crown.', c: ['#7a4ac8', '#40287a', '#c8a8f0'] },
      { id: 'stealth', n: 'Stealth Black', d: 'Soaks up light. Good for hiding from pirates, bad for finding your own front door.', c: ['#2e3240', '#15171f', '#5a6070'] },
      { id: 'gold', n: 'Gold Plate', d: 'A thin gold skin over the hull. Completely useless, and it makes everyone feel rich.', c: ['#c8a030', '#7a5a18', '#fff0a0'] },
      { id: 'fac_traders', n: 'Merchant Gold', d: 'The colours of the Free Traders, given to friends who pay on time and never haggle too hard.', c: ['#d8b048', '#8a6a20', '#fff0a0'], fac: 'traders' },
      { id: 'fac_corsairs', n: 'Corsair Black', d: 'Black with a red edge: the Red Corsairs only hand this out to people they would not rob.', c: ['#3a3040', '#1a1420', '#e2453c'], fac: 'corsairs' },
      { id: 'fac_guild', n: 'Guild Teal', d: 'Salvage Guild teal, their very own colour. Old cutters nod at you when they see it.', c: ['#3a9aa8', '#1f5a64', '#b0f0f0'], fac: 'guild' },
      { id: 'moss', n: 'Hermit Moss', d: 'Grown, not painted. A hermit spent forty years coaxing moss to live on bare metal.', c: ['#6a8a3a', '#3a4a22', '#b0c870'], uq: 'u.hermit' },
      { id: 'bigtop', n: 'Big Top', d: 'Red and white stripes from a travelling circus that toured the outer stations. The show must go on.', c: ['#e2453c', '#8c2232', '#fff3e0'], uq: 'u.circus' },
      { id: 'hotrod', n: 'Hot Rod Flames', d: 'Someone loved their ship very, very much. Flames make it faster. Everyone knows that.', c: ['#e2662c', '#a8201c', '#ffd34d'], uq: 'u.flames' },
      { id: 'apology', n: 'Apology Pink', d: 'Painted on a ship that crashed into a lot of other ships. It was very sorry about it.', c: ['#f08ab8', '#a04a78', '#ffd8ec'], uq: 'u.sorry' },
      { id: 'gravy', n: 'Gravy Brown', d: 'Smells faintly of Sunday dinner, no matter how long it has been in vacuum.', c: ['#8a5a32', '#4a2a18', '#d8a46a'], uq: 'u.gravy' },
      { id: 'stained', n: 'Stained Glass', d: 'Coloured glass light from a drifting cathedral. The station looks like it is praying.', c: ['#4a9ad8', '#7a2a9a', '#ffd34d'], uq: 'u.cathedral' },
      { id: 'oldpaper', n: 'Old Paper', d: 'The soft cream of old library pages. Quiet, please.', c: ['#d8c8a0', '#8a7a58', '#fff8e0'], uq: 'u.library' },
      { id: 'honey', n: 'Honeycomb', d: 'Six-sided and sticky-looking. Something buzzed inside that wreck for a very long time.', c: ['#f0b020', '#9a6010', '#ffe890'], uq: 'u.hive' },
    ],
    decor: [
      { id: 'lights', n: 'String Lights', d: 'Coloured bulbs along the truss that twinkle.', at: 'line' },
      { id: 'flag', n: 'Station Flag', d: 'A little flag flapping on a pole.' },
      { id: 'dish', n: 'Radar Dish', d: 'A dish that slowly turns to listen.' },
      { id: 'garden', n: 'Space Garden', d: 'A glass bubble full of plants.' },
      { id: 'spinner', n: 'Spinning Beacon', d: 'A turning warning light.' },
      { id: 'neon', n: 'Neon Sign', d: 'A buzzing pink SCRAP sign.', at: 'hang' },
      { id: 'kettle', n: 'The Kettle', d: 'Always on the boil.', uq: 'u.kettle' },
      { id: 'moon', n: 'Night-light Moon', d: 'A sleepy little moon that glows.', uq: 'u.goodnight' },
      { id: 'flowers', n: 'Marigolds', d: 'A pot of orange flowers, delivered at last.', uq: 'u.marigold' },
      { id: 'vending', n: 'Vending Machine', d: 'Mostly crisps.', uq: 'u.snack' },
      { id: 'mailbox', n: 'Mailbox', d: 'The flag goes up when post arrives. It never does.', uq: 'u.postman' },
      { id: 'bell', n: 'Rusty Bell', d: 'Rings in a minor key.', uq: 'u.hymn' },
      { id: 'chimney', n: 'Brick Chimney', d: 'Puffs smoke. Nobody knows from where.', uq: 'u.brick' },
      { id: 'duck', n: 'Rubber Duck', d: 'The bravest duck in orbit.', uq: 'u.duck' },
      { id: 'whale', n: 'Whale Balloon', d: 'A blue whale balloon on a string.', uq: 'u.whale' },
      { id: 'nest', n: 'The Nest', d: 'Three eggs. Do not ask what laid them.', uq: 'u.nest' },
      { id: 'lamp', n: 'Lighthouse Lamp', d: 'Its beam sweeps the dark.', uq: 'u.lighthouse' },
      { id: 'clock', n: 'Stopped Clock', d: 'Always 4:15. It is always teatime.', uq: 'u.afternoon' },
      { id: 'crown', n: 'Deep Crown', d: 'A golden crown for the top of your hub.', uq: 'u.crown', at: 'cap' },
      { id: 'tree', n: 'Eden Sapling', d: 'A tiny tree that will not stop growing leaves.', uq: 'u.eden' },
    ],
    // drone paint: the drones' metal (G, g, w); trails: colours of the exhaust they leave flying home
    dpaints: [
      { id: 'factory', n: 'Factory Grey', d: 'The grey they come out of the factory in. Your drones do not mind. They are just happy to work.', c: null },
      { id: 'fac_traders', n: 'Merchant Gold', d: 'Merchant gold, so every drone looks like it is carrying a fortune. Sometimes it is.', c: ['#d8b048', '#8a6a20', '#fff0a0'], fac: 'traders' },
      { id: 'fac_corsairs', n: 'Corsair Black', d: 'Corsair black. Other drones get out of the way.', c: ['#3a3040', '#1a1420', '#e2453c'], fac: 'corsairs' },
      { id: 'fac_guild', n: 'Guild Teal', d: 'Guild teal, the mark of a drone that knows its rivets.', c: ['#3a9aa8', '#1f5a64', '#b0f0f0'], fac: 'guild' },
      { id: 'safety', n: 'Safety Yellow', d: 'Bright yellow so the crew can spot a drone before it bonks them on the head.', c: ['#e8c040', '#9a7a20', '#fff3b0'] },
      { id: 'racing', n: 'Racing Red', d: 'Red drones go faster. There is no proof. There does not need to be.', c: ['#d8403a', '#8a2030', '#ffb0a0'] },
      { id: 'ocean', n: 'Ocean Blue', d: 'The blue of oceans on worlds none of your drones will ever see. They like it anyway.', c: ['#3a7ad8', '#1f3a7a', '#a8d0ff'] },
      { id: 'toxic', n: 'Toxic Green', d: 'Glows a little in the dark. Probably fine.', c: ['#5ad84a', '#2a7a3a', '#c8ffb0'] },
      { id: 'candy', n: 'Candy Pink', d: 'A crew member painted one drone pink as a joke. Then the others got jealous.', c: ['#f08ad0', '#9a3a80', '#ffe0f4'] },
      { id: 'copper', n: 'Copper', d: 'Warm copper that goes greener every year. Old drones wear it with pride.', c: ['#c87a4a', '#7a3a22', '#f0c0a0'] },
      { id: 'midnight', n: 'Midnight', d: 'The colour of space just before the sun comes up over the planet.', c: ['#3a3a6a', '#1a1a3a', '#8a8ac8'] },
      { id: 'schoolbus', n: 'School Bus', d: 'From a little lunchbox found in a wreck. Your drones now arrive exactly on time.', c: ['#ffc020', '#2a2a2a', '#fff0a0'], uq: 'u.lunchbox' },
      { id: 'bumble', n: 'Bumblebee', d: 'Black and yellow stripes. Drones buzz a bit louder wearing it, somehow.', c: ['#ffd34d', '#1a1a1a', '#fff8d0'], uq: 'u.bees' },
      { id: 'ghost', n: 'Ghostly', d: 'Pale and see-through at the edges. The drones swear they hear whispers in the night shift.', c: ['#c8d8e8', '#8a9ab8', '#ffffff'], uq: 'u.ghost' },
      { id: 'polite', n: 'Diplomat White', d: 'Clean white with a blue trim, from a ship that only ever said please and thank you.', c: ['#f0f0f8', '#4a6ab8', '#ffffff'], uq: 'u.polite' },
      { id: 'goose', n: 'Goose', d: 'White with an orange beak. Your drones have started honking. Nobody taught them that.', c: ['#f4f0e8', '#f08a24', '#ffffff'], uq: 'u.mothership' },
      { id: 'shadow', n: 'Silent Black', d: 'Black so dark it eats sound too. The drones come home and nobody notices.', c: ['#1a1c24', '#0b0d14', '#3a3e4a'], uq: 'u.whisper' },
    ],
    trails: [
      { id: 'flame', n: 'Flame', d: 'Plain old fire out the back. Hot, orange, dependable.', c: ['y', 'o', 'R'] },
      { id: 'plasma', n: 'Blue Plasma', d: 'Blue plasma from a tuned engine. Engineers like to stare at it.', c: ['W', 'c', 'b'] },
      { id: 'ion', n: 'Green Ion', d: 'A clean green ion glow. Kinder to the planet below, they say.', c: ['L', 'l', 'm'] },
      { id: 'sparkle', n: 'Sparkle', d: 'Little sparkles that drift and fade. Purely for showing off.', c: ['W', 'w', 'G'], twinkle: 1 },
      { id: 'confetti', n: 'Confetti', d: 'From a parade float that never made it to the parade. Every trip home is a party now.', c: ['r', 'y', 'l', 'c', 'p'], rainbow: 1, uq: 'u.parade' },
      { id: 'steam', n: 'Teatime Steam', d: 'Little puffs of steam, as if every drone is a tiny flying teapot.', c: ['W', 'w', 'G'], puff: 1, uq: 'u.teapot' },
      { id: 'lightning', n: 'Lightning', d: 'Crackles and zigzags like a storm. The drones fly home grinning.', c: ['W', 'c', 'W'], zig: 1, uq: 'u.thunder' },
      { id: 'lucky', n: 'Lucky Sevens', d: 'Gold glitter from a floating casino. Feels lucky. Probably is not.', c: ['y', 'W', 'o'], twinkle: 1, uq: 'u.casino' },
    ],
    sec: 300, min: 150, grow: 0.35, // price = credits from this many seconds of income (at least min), x(1 + grow x its place in the list)
    topSlots: 4, hangSlots: 1,
  };
  const boss = { time: 75, gapMin: 540, gapMax: 900, secPay: 4, donePay: 3 };

  // Research: branches bought in order with rare parts. Most projects can be researched several times (max = levels).
  // Each level costs `grow` times the last. The next project in a branch opens once the one before has its first level.
  const rc = [10, 50, 300, 1500, 6000, 25000];
  const research = [
    // Grip Servos is first and cheap: holding to cut is meant to be one of the first things you research
    ['h', 'Handling', [['Grip Servos', 'Hold your finger (or the mouse button) on the ship to keep cutting: 2 taps a second, +1 per level.', 6, { cost: 3, grow: 2.5 }]]],
    ['c', 'Cutting', [['Focused Lasers', 'Taps cut +1 point off a section per level.', 5], ['Auto-Cutter', 'A cutter drone cuts the ship once a second per level.', 10],
      ['Section Scanner', 'Ship sections pay +100% per level.', 5], ['Demolition Charges', 'Finishing a ship pays +100% per level.', 5],
      ['Arc Splitter', 'Tap damage x1.5 per level.', 3], ['Breach AI', 'The cutter drone works 50% faster per level.', 5]]],
    ['d', 'Drones', [['Swarm Logic', 'All drones +25% per level.', 5], ['Bulk Fabrication', 'Drones cost 10% less per level.', 5], ['Overdrive Cores', 'All drones x1.25 per level.', 5],
      ['Hive Mind', 'All drones x1.3 per level.', 5], ['Quantum Drones', 'All drones x1.5 per level.', 3], ['Self-Replication', 'Drones cost 15% less per level.', 3]]],
    ['t', 'Trade', [['Trade Routes', 'Credits per scrap +25% per level.', 5], ['Alloy Smelting', 'Alloy x1.5 per level.', 5], ['Pod Magnet', 'Pods come 50% more often and pay 50% more per level.', 3],
      ['Market Monopoly', 'Credits per scrap x1.3 per level.', 5], ['Futures Desk', 'Market trades have no fee; contracts pay x2.', 1], ['Interstellar Bank', 'Credits per scrap x1.5 per level.', 3]]],
    ['f', 'Fleet', [['Salvage Claims', 'Ship sections 15% easier to cut per level.', 3], ['Rare Finds', 'Rare parts +50% per level.', 5], ['Deep Space Sonar', 'Bigger ships show up one class early per level.', 2],
      ['Graveyard Charts', 'Every ship you finish adds +1% to all drones per level (up to +100% per level).', 3], ['Wreck Magnet', 'Boss wrecks come 50% more often and pay 50% more per level.', 3], ['Ghost Fleet', 'Bigger ships one more class early; finishing a ship pays x2.', 1]]],
    ['r', 'Crew', [['Bunk Stacking', '+1 crew bed per level.', 3], ['Field Training', 'Crew level up 30% faster per level.', 5], ['Specialists', 'Crew bonuses +10% per level.', 5],
      ['Veterans', 'Crew can reach 5 more levels per level.', 2], ['Academy', 'New recruits start 2 levels higher per level.', 3], ['Legends', 'Crew bonuses x1.5; +2 crew beds.', 1]]],
    ['e', 'Expeditions', [['Long-range Tanks', 'Expeditions 8% faster per level.', 5], ['Spare Hull', '+1 Shipyard berth per level (6 berths at most).', 3], ['Deep Survey', 'Expedition loot +40% per level.', 5],
      ['Relic Hunters', 'Relics on expeditions 50% more likely per level.', 3], ['Warp Sails', 'Expeditions 15% faster per level.', 3], ['Armada', '+2 Shipyard berths (6 at most); expedition loot x2.', 1]]],
    ['s', 'Shielding', [['Deflector Plating', 'Debris that hits a station does 25% less damage per level.', 3], ['Point Defense', 'A station turret shoots down 25% of incoming debris by itself per level.', 3],
      ['Scrap Nets', 'Debris you shoot down pays x2 per level.', 3]]],
    // Galaxy Tech: one more project opens in every galaxy you reach (Plasma Edge in the 2nd galaxy, Star Forge in the 7th)
    ['g', 'Galaxy Tech', [['Plasma Edge', 'Taps cut x1.5 harder and salvage x1.5 scrap per level.', 3, { cost: 300, gal: 1 }],
      ['Drone Overclock', 'All drones x1.5 per level.', 3, { cost: 1000, gal: 2 }], ['Nano Foundry', 'Drones cost 10% less per level.', 3, { cost: 3000, gal: 3 }],
      ['Salvage Lenses', 'Ship sections pay x1.5 per level.', 3, { cost: 1e4, gal: 4 }], ['Swarm Singularity', 'All drones x2 per level.', 3, { cost: 3e4, gal: 5 }],
      ['Star Forge', 'Taps and all drones x1.5 per level.', 3, { cost: 1e5, gal: 6 }]]],
    // Frontier Tech: carries on where Galaxy Tech stops, one project in each of galaxies 8 to 13; after that every Galaxy and
    // Frontier project goes one level deeper in each new galaxy, with no end (econ.rMax), so there is always something new to raise
    ['x', 'Frontier Tech', [['Overdrive Coils', 'Overdrive builds up 50% faster per level.', 3, { cost: 3e5, gal: 7 }],
      ['Frontier Charter', 'Drones on the last four planets cost 25% less per level.', 3, { cost: 1e6, gal: 8 }], ['Chart Lens', '+10% star charts per level when you warp.', 3, { cost: 3e6, gal: 9 }],
      ['Hyper Swarm', 'All drones x2 per level.', 3, { cost: 1e7, gal: 10 }], ['Rift Engineers', 'Rift parts cost 25% less per level.', 3, { cost: 3e7, gal: 11 }],
      ['World Engine', 'Taps and all drones x2 per level.', 3, { cost: 1e8, gal: 12 }]]],
  ].flatMap(([p, br, list]) => list.map(([n, d, max, o], i) => ({ id: p + (i + 1), br, n, d, max, cost: (o && o.cost) || rc[i], grow: o && o.grow, gal: o && o.gal })));
  // deeper research: these projects can go one level higher in every galaxy after the first (up to +10), so a rebuilt tree is stronger each time
  ['c1', 'c3', 'c5', 'd1', 'd3', 'd4', 'd5'].forEach(id => { research.find(r => r.id === id).gx = 1; });
  const researchDeep = { most: 10, grow: 2.5, endlessFrom: 13 }; // extra levels: at most this many, and each costs x2.5 the one before
  const researchGrow = 4;
  // the research tree (Yard, Research, drawn on the big picture): Grip Servos at the top feeds the branches; inside a branch the
  // path splits in two and joins again at the end. [column -1/0/1 in its branch, row, the projects it needs (one level each),
  // picture]. A project you already have a level of can always be raised, whatever it needs.
  const researchLanes = ['e', 'f', 'c', 'd', 'r', 't', 's', 'g', 'x'];
  const researchTree = {
    h1: [0, 0, [], 'glove'],
    c1: [0, 0, ['h1'], 'torch'], c2: [-1, 1, ['c1'], 'cutbot'], c3: [1, 1, ['c1'], 'radar'], c6: [-1, 2, ['c2'], 'chip'], c4: [1, 2, ['c3'], 'press'], c5: [0, 3, ['c6', 'c4'], 'lance'],
    d1: [0, 0, ['h1'], 'swarm'], d2: [-1, 1, ['d1'], 'forge'], d3: [1, 1, ['d1'], 'bolt'], d6: [-1, 2, ['d2'], 'drone'], d4: [1, 2, ['d3'], 'hive'], d5: [0, 3, ['d6', 'd4'], 'star'],
    t1: [0, 0, ['h1'], 'credits'], t2: [-1, 1, ['t1'], 'alloy'], t4: [1, 1, ['t1'], 'graph'], t3: [-1, 2, ['t2'], 'pod'], t5: [1, 2, ['t4'], 'paper'], t6: [0, 3, ['t3', 't5'], 'medal'],
    f1: [0, 0, ['c1'], 'claw'], f2: [-1, 1, ['f1'], 'parts'], f3: [1, 1, ['f1'], 'radar'], f4: [-1, 2, ['f2'], 'chart'], f5: [1, 2, ['f3'], 'skull'], f6: [0, 3, ['f4', 'f5'], 'navy1'],
    r1: [0, 0, ['d1'], 'person'], r2: [-1, 1, ['r1'], 'calendar'], r3: [1, 1, ['r1'], 'wrench'], r4: [-1, 2, ['r2'], 'medal'], r5: [1, 2, ['r3'], 'paper'], r6: [0, 3, ['r4', 'r5'], 'star'],
    e1: [0, 0, ['f1'], 'rocket'], e2: [-1, 1, ['e1'], 'plate'], e3: [1, 1, ['e1'], 'crate'], e5: [-1, 2, ['e2'], 'antenna'], e4: [1, 2, ['e3'], 'parts'], e6: [0, 3, ['e4', 'e5'], 'navy2'],
    s1: [0, 0, ['h1'], 'plate'], s2: [-1, 1, ['s1'], 'lance'], s3: [1, 1, ['s1'], 'net'],
    g1: [0, 0, ['h1'], 'torch'], g2: [-1, 1, ['g1'], 'bolt'], g3: [1, 1, ['g1'], 'forge'], g4: [-1, 2, ['g2'], 'radar'], g5: [1, 2, ['g3'], 'hive'], g6: [0, 3, ['g4', 'g5'], 'star'],
    x1: [0, 0, ['h1'], 'bolt'], x2: [-1, 1, ['x1'], 'drone'], x3: [1, 1, ['x1'], 'chart'], x4: [-1, 2, ['x2'], 'hive'], x5: [1, 2, ['x3'], 'wrench'], x6: [0, 3, ['x4', 'x5'], 'star'],
  };
  research.forEach(r => { const t = researchTree[r.id]; r.col = t[0]; r.row = t[1]; r.req = t[2]; r.pic = t[3]; });
  // repeatable research for when the tree is done
  const deep = { n: 'Salvage Theory', d: 'All drones x1.12 per level (it stacks). Can be researched again and again.', cost: 2000, grow: 1.5 };

  // Prestige: warp to a new galaxy from the last planet. Everything starts over but star charts, perks and achievements.
  // ---- the Rift parts: end-game station parts for the warp. Open from the 3rd-to-last planet, paid in credits (minutes of
  // income), lost when you warp (you build them again for the next one). The Rift Gate must be finished before you can warp.
  const rift = {
    unlock: 8, // planets reached
    gate:   { sec: 2400, grow: 1.8, max: 5 },                 // the last thing you build: each stage costs more than any other Rift part at that level
    core:   { sec: 1200, grow: 1.8, max: 5, charts: 0.05 },  // +5% star charts per level when you warp
    anchor: { sec: 1200, grow: 1.8, max: 5, charts: 1 },      // +1 star chart per level when you warp
    vault:  { sec: 1500, grow: 1.8, max: 5, charts: 0.03 },  // +3% star charts per level when you warp
    mods: [
      { id: 'core', n: 'Singularity Core', d: 'A tiny black hole, held in a cage.', fx: 'More star charts when you warp: +5% per level.' },
      { id: 'anchor', n: 'Rift Anchor', d: 'A spike driven into the next universe.', fx: '+1 star chart per level when you warp.' },
      { id: 'vault', n: 'Echo Vault', d: 'Keeps a record of the galaxy you leave behind.', fx: 'More star charts when you warp: +3% per level.' },
      { id: 'gate', n: 'Rift Gate', d: 'A ring that tears a way into a parallel universe.', fx: 'The last and biggest part: no bonus, but you need all 5 stages built before you can warp.' },
    ],
  };
  // charts = 4 per power of ten of scrap past 1e64 this galaxy. Every chart you have ever earned multiplies all drones by
  // 1 + chartBonus (they compound, and spending them on perks doesn't take the bonus away); the Star Cartographer perk raises it
  // when each part of the game opens: spread over the first few days, so the first minutes aren't a flood of new menus
  // { ships, days, min }: open at that many ships scrapped, or once the game is that many days old with at least min ships
  // (so a player who mostly leaves it running isn't locked out for weeks)
  const unlocks = {
    daily: { ships: 20, days: 0.25, min: 3 }, contracts: { ships: 40, days: 1, min: 10 }, museum: { ships: 60, days: 1, min: 10 },
    boss: { ships: 100, days: 2, min: 20 }, colony: { ships: 150, days: 3, min: 30 }, mascot: { ships: 200, days: 3, min: 40 },
    weekly: { ships: 300, days: 5, min: 60 },
    lab: { parts: 10, days: 0.5, min: 1 }, workshopResearch: 3, storiesCrew: 4, mascotCrew: 4, opsBosses: 2,
  };
  const jump = { chartFrom: 64, chartPerDecade: 4, chartBonus: 0.035, chartBonusPerk: 0.05 };
  const perks = [
    { id: 'auto',   n: 'Autotap Drone', cost: 3,  d: 'Taps the ship 4 times a second for you.' },
    { id: 'seed',   n: 'Startup Grant', cost: 5,  d: 'Start each galaxy with 500 credits and 5 rare parts.' },
    { id: 'wings',  n: 'Folding Wings', cost: 8,  d: 'Every new station starts with Solar Wings level 1.' },
    { id: 'lure',   n: 'Pod Lure',      cost: 12, d: 'Derelict pods come twice as often.' },
    { id: 'offline',n: 'Night Shift',   cost: 20, d: 'Offline salvage at 100% instead of 50%, up to 12 hours.' },
    { id: 'cargo',  n: 'Parts Broker',  cost: 30, d: 'Rare parts x2.' },
    { id: 'charts', n: 'Star Cartographer', cost: 40, d: 'Every star chart multiplies drones by x1.05 instead of x1.035.' },
    { id: 'decks',  n: 'Prefab Decks',  cost: 50, d: 'Every new station starts with 2 decks open inside.' },
    { id: 'fleet',  n: 'Standing Fleet',cost: 60, d: '+2 Shipyard berths (6 at most).' },
  ];

  // ---- inside the station: rooms you place in the deck slots ----
  // need: which feature must be open before the room can be built
  const rooms = [
    { id: 'bunk',     n: 'Crew Bunks',     d: 'Beds, lockers and a lot of snoring.',      fx: '+1 crew bed per level.', need: 'interior' },
    { id: 'reactor',  n: 'Reactor Room',   d: 'A humming core that powers the whole station.', fx: "This station's drones +15% per level. Each level adds 3 power to the station. Every other room needs 1 power to run at full strength (half without), and a 2nd power boosts it +50%.", need: 'interior' },
    { id: 'refinery', n: 'Refinery',       d: 'Pipes, vats and a smell you get used to.',  fx: "This station's alloy +30% per level.", need: 'interior' },
    { id: 'storage',  n: 'Cold Storage',   d: 'Racks of frozen crates.',                   fx: 'Offline salvage lasts +1 hour per level.', need: 'interior' },
    { id: 'mess',     n: 'Mess Hall',      d: 'Hot food, loud stories.',                   fx: 'Crew at this station level up 25% faster per level.', need: 'crew' },
    { id: 'workbay',  n: 'Work Bay',       d: 'Benches, vices and a big welding arm.',     fx: '+1 workshop bench; crafting 10% faster per level.', need: 'workshop' },
    { id: 'hangar',   n: 'Hangar',         d: 'Room for one more ship in your Shipyard.', fx: '+1 Shipyard berth (6 at most); expedition loot +10% per level.', need: 'expeditions' },
    { id: 'science',  n: 'Science Lab',    d: 'Scopes, samples and blinking screens.',     fx: 'Rare parts +5% per level.', need: 'lab' },
    { id: 'trade',    n: 'Trade Office',   d: 'Screens full of buyers and sellers.',        fx: '+1 contract slot; contract rewards +15% per level.', need: 'contracts' },
    { id: 'gallery',  n: 'Relic Gallery',  d: 'Glass cases for the strange things you find.', fx: 'Relic bonuses +5% per level.', need: 'museum' },
  ];
  const interior = { decks: 5, perDeck: 3, roomMax: 5, roomCost: { scrap: 1500, credits: 800 }, roomGrow: 2, levelGrow: 6, deckCost: { scrap: 1e4, credits: 5e3 }, deckGrow: 40, power: 1.5, dark: 0.5, perReactor: 3 };

  // ---- crew ----
  const roles = [
    { id: 'cutter',    n: 'Cutter',    per: 0.025, d: 'Taps salvage +2.5% per level.' },
    { id: 'engineer',  n: 'Engineer',  per: 0.02, d: 'Drones at their station +2% per level.' },
    { id: 'pilot',     n: 'Pilot',     per: 0.015, d: 'Expedition loot +1.5% and 0.5% faster per level.' },
    { id: 'trader',    n: 'Trader',    per: 0.015, d: 'Credits per scrap +1.5% per level.' },
    { id: 'scientist', n: 'Scientist', per: 0.01, d: 'Rare parts +1% per level.' },
    { id: 'scav',      n: 'Scavenger', per: 0.02, d: 'Relic finds +2% per level.' },
  ];
  const firstNames = ['Mara', 'Joss', 'Tavi', 'Rook', 'Ines', 'Bram', 'Kesh', 'Lio', 'Nadia', 'Orrin', 'Pell', 'Quill', 'Rena', 'Sol', 'Tamsin', 'Uri', 'Vera', 'Wex', 'Yara', 'Zed', 'Ada', 'Cato', 'Dove', 'Fen', 'Gus', 'Hollis', 'Ivo', 'Juno', 'Kit', 'Lark'];
  const lastNames = ['Voss', 'Kade', 'Marlow', 'Okoro', 'Pike', 'Reyes', 'Strand', 'Tull', 'Vance', 'Wren', 'Ashby', 'Brask', 'Cole', 'Drey', 'Embry', 'Falk', 'Grell', 'Hale', 'Iver', 'Jarro', 'Kell', 'Lund', 'Moss', 'Nyx', 'Orr', 'Quist', 'Rusk', 'Sato', 'Thorn', 'Ulm'];
  const crewCfg = { maxBeds: 12, baseBeds: 1, maxLevel: 20, xpBase: 90, xpPow: 1.6, recruitEvery: 900, hireSec: 120, hireGrow: 1.35,
    shuttle: { hub: 60, colony: 150, perPop: 8, maxExtra: 2, lvlPop: 15, maxLvl: 3 } }; // the recruit shuttle: trip seconds; a colony sends +1 recruit per perPop colonists and +1 level per lvlPop

  // ---- workshop: craft gear from alloy and rare parts ----
  const gearSlots = { rig: { n: 'Drone rig', count: 3 }, tool: { n: 'Cutter', count: 1 }, gadget: { n: 'Station gadget', count: 2 } };
  const recipes = [
    { id: 'servo',    n: 'Servo Arms',     slot: 'rig',    key: 'drones',  base: 0.1,  at: 0, d: 'All drones' },
    { id: 'plating',  n: 'Nano Plating',   slot: 'rig',    key: 'drones',  base: 0.15,  at: 2, d: 'All drones' },
    { id: 'chip',     n: 'Overclock Chip', slot: 'rig',    key: 'drones',  base: 0.2, at: 5, d: 'All drones' },
    { id: 'edge',     n: 'Plasma Edge',    slot: 'tool',   key: 'tap',     base: 0.5,  at: 0, d: 'Tap salvage' },
    { id: 'lance',    n: 'Thermal Lance',  slot: 'tool',   key: 'section', base: 0.4,  at: 3, d: 'Section pay' },
    { id: 'antenna',  n: 'Market Antenna', slot: 'gadget', key: 'credits', base: 0.2,  at: 0, d: 'Credits per scrap' },
    { id: 'sifter',   n: 'Parts Sifter',   slot: 'gadget', key: 'parts',   base: 0.2,  at: 1, d: 'Rare parts' },
    { id: 'smelter',  n: 'Smelter Core',   slot: 'gadget', key: 'alloy',   base: 0.3,  at: 1, d: 'Alloy' },
    { id: 'detector', n: 'Relic Detector', slot: 'gadget', key: 'relic',   base: 0.3,  at: 4, d: 'Relic finds' },
    { id: 'whistle',  n: 'Pod Whistle',    slot: 'gadget', key: 'pods',    base: 0.2,  at: 2, d: 'Pod frequency' },
  ];
  const quality = [
    { n: 'Common', m: 1, w: 60, c: '#c9d1e0' },
    { n: 'Rare', m: 1.6, w: 30, c: '#4fd6e8' },
    { n: 'Epic', m: 2.5, w: 9, c: '#9b5cff' },
    { n: 'Legendary', m: 4, w: 1, c: '#ffd34d' },
  ];
  const craft = { alloySec: 240, alloyMin: 50, parts: 4, partsPerTier: 3, time: 90, tierBonus: 0.3, salvage: 0.4 };

  // ---- expeditions: send ships out to far wrecks; they come back with loot ----
  // x, y = place on the star chart (160 x 110). time in seconds. loot = how much of each thing. Only a few known places:
  // most of the chart is signals that come and go.
  const dests = [
    { id: 'ringfield', n: 'Ring Field',       x: 26,  y: 82, time: 300,   tier: 0, loot: { credits: 1, alloy: .5 },            relic: .04, d: 'Loose hulls tumbling in the home ring.' },
    { id: 'convoy',    n: 'Lost Convoy',      x: 30,  y: 36, time: 1800,  tier: 1, loot: { credits: 1.5, alloy: 1 },           relic: .12, recruit: .3, d: 'A freight convoy that never arrived.' },
    { id: 'grave',     n: 'Fleet Graveyard',  x: 96,  y: 48, time: 7200,  tier: 3, loot: { credits: 1.4, alloy: 1.5, parts: 1 }, relic: .3, need: { guns: 4 }, d: 'Hundreds of warships, frozen mid-battle.' },
    { id: 'ark',       n: 'Drifting Ark',     x: 132, y: 30, time: 14400, tier: 5, loot: { credits: 2, parts: 1.5 },           relic: .45, recruit: .6, d: 'A colony ship still full of sleepers.' },
    { id: 'void',      n: 'Edge of the Void', x: 150, y: 96, time: 43200, tier: 9, loot: { credits: 4, alloy: 3, parts: 3 },   relic: 1,   need: { guns: 6, sci: 6 }, d: 'Where the map ends. Bring snacks.' },
  ];
  const expCfg = { credSec: 0.12, alloySec: 0.3, partsPer600: 0.5,
    short: 0.5,        // a fleet short on guns or science brings home at least this share of the loot
    sigLife: [1.5, 4], // hours a signal stays on the chart
    sigGap: [6, 15],   // minutes between new signals
    sigMax: 3,         // signals at once (+1 at the 4th planet)
  };
  // ship roles for the fleet: set when a ship is bought (Rusk's ships) or built (Shipyard ships get theirs from their sections).
  // guns keep raiders off the haul, sci cracks anomalies; st are loot bonuses like the Shipyard's section stats
  const shipRoles = {
    hauler:  { n: 'Hauler',  st: { credits: 0.2, alloy: 0.2 }, guns: 0.5, sci: 0,   d: 'Big holds: more credits and alloy.' },
    science: { n: 'Science', st: { parts: 0.25, relic: 0.2 },  guns: 0,   sci: 2,   d: 'Scanners: more rare parts and relics, and it reads anomalies.' },
    gunship: { n: 'Gunship', st: {},                           guns: 2,   sci: 0,   d: 'Guns: keeps pirates off the haul.' },
    scout:   { n: 'Scout',   st: { speed: 0.25 },              guns: 0.5, sci: 0.5, d: 'Fast and light. A fleet flies at its slowest ship.' },
  };
  // the Breaker's Yard: Rusk's shipbreaking station on the Galaxy map. The first time you meet him he gives you the Rattler,
  // a cheap starter that only reaches nearby places (range = the highest place tier it can fly to)
  const dealer = {
    station: "Breaker's Yard", owner: 'Rusk',
    d: 'A shipbreaking station parked out in open space. Rusk cuts up old hulls and sells whatever still flies.',
    // what Rusk sells (shown on the station's card on the galaxy map) and what he takes for it (soon: 1 would mark one as coming soon)
    sells: [
      { n: 'Ships', d: 'Whole ships that still fly: haulers, gunships, science ships and scouts.', pay: ['credits', 'alloy'] },
      { n: 'Ship parts', d: 'Engines, guns, scanners and plating pulled from the wrecks, to fit on your ships.', pay: ['alloy', 'parts'] },
    ],
    ships: {
      rattler: { n: 'Rattler', role: 'hauler', guns: 0.5, sci: 0.5, st: {}, range: 1, d: 'A patched-up starter. Only reaches nearby places.' },
    },
  };
  // what each Shipyard section adds to a fleet's guns and science, and which role it leans to
  const secGuns = { turret: 2, armor: 1.5, hangar: 1, hull: 0.5 };
  const secSci = { sensor: 2, bridge: 1.5, reactor: 0.5 };
  const secRole = { cargo: 'hauler', tank: 'hauler', reactor: 'hauler', solar: 'hauler', habitat: 'hauler', bridge: 'science', sensor: 'science', turret: 'gunship', armor: 'gunship', hangar: 'gunship', engine: 'scout' };
  // signals: random sites that show up on the star chart for a few hours. need grows by 1 every 2 tiers.
  const sigKinds = [
    { k: 'wreck',    w: 4, c: 'L', loot: { credits: 1.3, alloy: .6 },  relic: .05,              names: ['Derelict Freighter', 'Dead Liner', 'Drifting Tug', 'Silent Barge', 'Cold Hauler'], d: 'A dead ship drifting alone. Easy pickings.' },
    { k: 'field',    w: 3, c: 'o', loot: { alloy: 1.6, credits: .5 },  relic: .03,              names: ['Asteroid Field', 'Metal Rocks', 'Shattered Moon', 'Iron Drift'], d: 'Rocks full of metal. Haulers fill up here.' },
    { k: 'comet',    w: 2, c: 'c', loot: { alloy: 2.2 },               relic: .05,              names: ['Ice Comet', 'Ore Comet', 'Rogue Comet'], d: 'A comet with a core of rare metal.' },
    { k: 'pirate',   w: 3, c: 'r', loot: { credits: 2.4, alloy: .8 },  relic: .1,  need: { guns: 3 }, names: ['Pirate Den', 'Raider Cache', 'Smuggler Hideout', 'Pirate Outpost'], d: 'Raiders sitting on stolen cargo. Bring guns.' },
    { k: 'battle',   w: 2, c: 'y', loot: { alloy: 1.4, parts: .8 },    relic: .15, need: { guns: 2 }, names: ['Battle Site', 'Burned Convoy', 'Shot-Up Patrol'], d: 'A fight just ended here. Someone may still be shooting.' },
    { k: 'anomaly',  w: 2, c: 'p', loot: { parts: 2 },                 relic: .3,  need: { sci: 3 },  names: ['Gravity Anomaly', 'Strange Signal', 'Time Echo', 'Glowing Cloud'], d: 'Strange readings. Science ships can make sense of it.' },
    { k: 'distress', w: 2, c: 'l', loot: { credits: .8 },              relic: .05, recruit: .6,   names: ['Distress Call', 'Stranded Shuttle', 'Lost Lifeboat'], d: 'Someone is calling for help. They might join you.' },
    { k: 'vault',    w: 1, c: 'W', loot: { credits: 1.6, parts: 1.4 }, relic: .45, need: { guns: 2, sci: 2 }, names: ['Sealed Vault', 'Old War Bunker', 'Locked Ark'], d: 'Locked tight and guarded. Bring guns and scanners.' },
  ];

  // ---- contracts: jobs from buyers, with a timer ----
  const contractKinds = [
    { k: 'alloy', n: 'Deliver {a} alloy', deliver: 'alloy', w: 3 },
    { k: 'scrap', n: 'Deliver {a} kept scrap from {p}', deliver: 'scrap', w: 2 },
    { k: 'sec',   n: 'Cut off {a} {t} sections', w: 4, min: 4, max: 12 },
    { k: 'ships', n: 'Scrap {a} ships', w: 3, min: 3, max: 8 },
    { k: 'big',   n: 'Scrap {a} cruisers or bigger', w: 2, min: 1, max: 4 },
    { k: 'pods',  n: 'Catch {a} derelict pods', w: 2, min: 1, max: 3 },
    { k: 'taps',  n: 'Cut ships {a} times', w: 2, min: 100, max: 400 },
  ];
  const contractCfg = { slots: 3, every: 420, life: [900, 2400], paySec: [60, 180], partsChance: .4, relicChance: .1 };

  // ---- daily goals ----
  const dailyPool = [
    { k: 'sec', n: 'Cut off {a} ship sections', a: 150 },
    { k: 'ships', n: 'Scrap {a} ships', a: 25 },
    { k: 'pods', n: 'Catch {a} derelict pods', a: 4 },
    { k: 'taps', n: 'Cut ships {a} times', a: 600 },
    { k: 'exps', n: 'Finish {a} expeditions', a: 2, need: 'expeditions' },
    { k: 'crafts', n: 'Craft {a} gear', a: 2, need: 'workshop' },
    { k: 'contracts', n: 'Complete {a} contracts', a: 2, need: 'contracts' },
    { k: 'bosses', n: 'Defeat {a} boss wreck', a: 1, need: 'boss' },
    { k: 'trades', n: 'Make {a} market trades', a: 3, need: 'market' },
  ];
  const dailyCfg = { goals: 3, paySec: 600, streakBonus: 0.02, streakMax: 20 };

  // ---- market: prices drift up and down ----
  const market = { fee: 0.1, alloyBase: 30, partsSec: 900, partsMin: 500 };

  // ---- relics: found in wrecks, on expeditions and in bosses. Duplicates level them up. Full sets give a bonus. ----
  const relicSets = [
    { id: 'navy',     n: 'Old Navy',       key: 'drones',  per: 0.03, items: ['Captain\'s Medal', 'Brass Compass', 'Fleet Ensign', 'Gun Sight'] },
    { id: 'guild',    n: 'Merchant Guild', key: 'credits', per: 0.04, items: ['Gold Ingot', 'Ledger Tablet', 'Guild Seal', 'Trade Coin'] },
    { id: 'core',     n: 'Deep Core',      key: 'alloy',   per: 0.05, items: ['Molten Pearl', 'Core Sample', 'Heat Crystal', 'Smelter Rune'] },
    { id: 'alien',    n: 'Alien Tech',     key: 'parts',   per: 0.05, items: ['Glowing Cube', 'Star Map Shard', 'Bio Lens', 'Hum Stone'] },
    { id: 'pirate',   n: 'Pirate Haul',    key: 'tap',     per: 0.08, items: ['Laser Cutlass', 'Skull Helmet', 'Treasure Chip', 'Spy Glass'] },
    { id: 'explorer', n: 'Lost Explorers', key: 'exp',     per: 0.06, items: ['Torn Flag', 'Field Journal', 'Old Helmet', 'Signal Flare'] },
  ];
  const relics = relicSets.flatMap(s => s.items.map((n, i) => ({ id: s.id + i, set: s.id, n })));
  // relic lore: [a scavenger's guess, the true story once every shard is in (level 5)]
  const relicLore = {
    "navy0": [
      "A shiny badge. Probably a prize from some cargo-hauling race.",
      "The Star of the Long Watch, given to Captain Ines Varro for holding the Kessel Gate for eleven days with one damaged frigate. She handed it to her drone mechanic, saying the drones had done the real work. It has rattled around in wrecks ever since, and drones near it seem to work a little harder."
    ],
    "navy1": [
      "A compass. In space. Someone was having a laugh.",
      "Navy cadets were handed brass compasses on their first day as a joke: there is no north in space. The joke stuck, and the compasses were tuned to point at the fleet's home dock instead. This one still points at a dock that was scrapped a century ago."
    ],
    "navy2": [
      "A scorched flag. Could be anyone's.",
      "The ensign of the carrier Steadfast, flown at the last stand of the Old Navy before its fleets were sold off as scrap. The crew cut it down and hid it in a drone bay so the buyers would never get it. You may be the first to unfold it since."
    ],
    "navy3": [
      "A targeting lens. Cracked, but the crosshair still glows.",
      "From the forward battery of the dreadnought Iron Saint. Its gunners swore the sight found targets before the scanner did. Navy engineers studied it for years and found nothing unusual, except that it never once missed."
    ],
    "guild0": [
      "Gold. Looks real. Probably painted lead.",
      "Real gold, stamped with the Guild mark from the first trade run between two galaxies. The Guild minted one ingot per ship on that run. Seven ships left and three came back. This one rode home in a smuggler's boot."
    ],
    "guild1": [
      "A cracked data slate full of numbers.",
      "The ledger of a Guild factor who wrote down every deal she made, to the last credit, for forty years. The final entry reads: Paid in full. Nobody knows what she bought."
    ],
    "guild2": [
      "A heavy stamp. Somebody's signature, maybe.",
      "The seal that made a deal binding across the whole Guild. Only twelve were made, and each was meant to be destroyed when its keeper died. This one clearly was not, which means some very old contracts are still open."
    ],
    "guild3": [
      "A coin. Worth a drink at most.",
      "Every Guild trader carried one coin minted on the day they joined, to be spent only on the deal they were proudest of. This one was never spent. Its owner either never made that deal or never found one good enough."
    ],
    "core0": [
      "A glassy bead, warm to the touch. Pretty, at least.",
      "Formed when a mining drill punched into a planet's core and the pressure squeezed molten metal into a perfect sphere. It has been cooling for three hundred years and is still warm. Smelters keep one by the furnace for luck."
    ],
    "core1": [
      "A tube of rock. Miners leave these everywhere.",
      "The deepest core sample ever pulled, from the dead world Hadra. The bottom layer is a metal no lab has managed to name. The survey team sealed it, labelled it do not open, and left the planet the next morning."
    ],
    "core2": [
      "A red crystal that glows. Could be a lamp.",
      "Grown inside a refinery that kept running for a century after its crew left. It soaked up the heat of every melt and still gives it back, slowly. Alloy poured near it sets cleaner."
    ],
    "core3": [
      "A metal tile scratched with odd marks.",
      "Old smelter crews scratched a rune into the first plate from every new furnace, for a good melt. Most were melted down later. This one survived. Its marks match no alphabet: the crews made them up as they went, and it worked anyway."
    ],
    "alien0": [
      "A cube that glows. Probably a toy.",
      "Not a toy. The cube is a seed: given time and scrap, it slowly turns metal into rare parts. Whoever made it planted thousands across the galaxy. We only ever find the ones that did not take."
    ],
    "alien1": [
      "A shard of glass with dots on it.",
      "A piece of a map showing stars that have not formed yet. Astronomers matched three of its dots to stars born in the last fifty years. Nobody wants to say out loud what that means."
    ],
    "alien2": [
      "A squishy lens. Some kind of eye? Gross.",
      "It is an eye: grown, not built. Held up to a wreck, it shows where the rare parts are buried. It also, now and then, blinks."
    ],
    "alien3": [
      "A stone that hums. Probably a loose battery inside.",
      "There is no battery. It hums at the same pitch as every other hum stone in the galaxy, all at once, all the time. It is a call sign, and something out there is still listening for the answer."
    ],
    "pirate0": [
      "A sword with a laser edge. Very impractical.",
      "The blade of Red Marrow, the pirate queen who boarded ships by cutting straight through their hulls. She said she never needed a cutting drone. Your cutters seem to agree: they slice quicker when it is near."
    ],
    "pirate1": [
      "A helmet painted like a skull. Subtle.",
      "Worn by the boarding chief of the raider Grinning Jack. The stripes are not decoration: every boarding he led added one. There are a lot of stripes."
    ],
    "pirate2": [
      "A data chip. Probably empty.",
      "A map to the hoard of the raiders who hit the Guild convoys for twenty years. Half the data is burned. The half that is left points somewhere inside this very scrapyard."
    ],
    "pirate3": [
      "An old telescope. It does not even zoom.",
      "Pirates used it to read the cargo tags on passing freighters from a safe distance. It does zoom: straight through hull plating. That is how they always picked the richest target."
    ],
    "explorer0": [
      "Half a flag. The other half is somewhere else.",
      "Planted by the Farlight expedition on the first world past the galaxy's edge. The other half was carried home to prove they made it. The two halves have never met since."
    ],
    "explorer1": [
      "A notebook. Mostly doodles.",
      "The journal of the Farlight's pilot. The doodles are star charts drawn from memory after the nav computer died, and every one is accurate. Expedition crews still copy them before a long run."
    ],
    "explorer2": [
      "A dented helmet. The visor is scratched.",
      "The scratches are a tally: one for every world the explorer Tomas Reede set foot on. There are two hundred and twelve. He was looking for one more, and wrote its name inside the rim."
    ],
    "explorer3": [
      "An unlit flare. Might still work.",
      "The last flare of the lost Seventh Expedition, saved to light the moment they found the way home. It is still unlit. Crews who carry it come home faster, as if it remembers its job."
    ]
  };
  const relicCfg = { maxLevel: 5, setBonus: 0.5, secChance: 0.001, find: 0.25 }; // find: scales relic odds from wrecks and expeditions

  // when each part of the game opens up (checked by the game; once open it stays open)
  const features = {
    interior:    { n: 'Station interior', d: 'Tap your station to go inside and build rooms.' },
    crew:        { n: 'Crew', d: 'Hire crew in the Station tab. They level up and give bonuses.' },
    daily:       { n: 'Daily goals', d: 'Three goals a day in the Trade tab. Keep a streak going.' },
    contracts:   { n: 'Contracts', d: 'Buyers post jobs in the Trade tab.' },
    expeditions: { n: 'Expeditions', d: "Get your first ship from Rusk at the Breaker's Yard (Planets, Galaxy), then send it to far wrecks from the Fleet tab." },
    workshop:    { n: 'Workshop', d: 'Craft gear from alloy and rare parts in Yard, Workshop.' },
    lab:         { n: 'Research', d: 'Spend rare parts on research in Yard, Research.' },
    market:      { n: 'Market', d: 'Trade alloy and rare parts in the Trade tab. Prices move.' },
    museum:      { n: 'Relics', d: 'Your relics are on show in the Log (a button on Home).' },
    stories:     { n: 'Crew stories', d: 'Your crew will come to you with things now and then: Station, Crew.' },
    mascot:      { n: 'Station mascot', d: 'A little pet wants to live on your station: Station, Crew.' },
    weekly:      { n: 'Weekly wreck', d: 'A rare wreck every week. Cut it apart as fast as you can: Fleet, Weekly.' },
    freight:     { n: 'Galactic trade', d: 'Wrecks carry lost cargo now. Store goods in town Warehouses and ship them to the planets that pay most: Planets, Galaxy and Planets, Goods.' },
    ops:         { n: 'Salvage operations', d: 'Once a day a giant derelict parks nearby for a day: Fleet, Operation.' },
    shipwright:  { n: 'Shipyard', d: 'Build your own ships from spare sections in Fleet, Shipyard. They fly expeditions for you.' },
    colony:      { n: 'Colonies', d: 'Found little towns on the planets in the new Planets tab (Town).' },
    boss:        { n: 'Boss wrecks', d: 'Huge wrecks drift past now and then. Cut them up before they leave.' },
    defense:     { n: 'Attack Hangar', d: 'Raiders have noticed you. New station parts are open on Station, Outside: an Attack Hangar for fighters, point defense turrets, a shield generator and a shuttle port.' },
  };

  // ---- defense: a platform moored beside the station, with hangar bays for fighters. Raids come now and then; you pick a squad
  // and fly the lead fighter yourself (drag to steer, it fires on its own). Costs are minutes of income.
  const defense = {
    unlock: 4,                       // planets reached
    platform: 1800,                  // seconds of credit income
    bay: { sec: 900, grow: 2.2, max: 4 },
    turret: { sec: 600, grow: 1.9, max: 5, autoChance: 0.15, meteor: 0.3 }, // shoots at raiders in a fight; shoots down incoming debris; in a meteor shower each level shoots 0.3 rocks a second for you
    shield: { sec: 600, grow: 1.9, max: 5, hp: 12, perLv: 5, block: 0.12 },  // the station's hit points in a fight; each level stops 12% of debris hits
    hangar: { sec: 1800, grow: 1.8, max: 5, cap: [4, 6, 8, 10, 12] }, // one bay per level; each level opens a better fighter and raises the top fighter level
    shuttle: { sec: 1200, grow: 1.9, max: 5, homes: 2, grow2: 0.2 },   // per level: +2 homes in every town, settlers come 20% faster
    // the station parts for defense and the colonies: open with raids, built on each station
    mods: [
      { id: 'hangar', n: 'Attack Hangar', d: 'Bays for the fighters you fly in raids.', fx: 'One bay per level. Each level opens a better fighter and lets fighters train higher.' },
      { id: 'turret', n: 'Point Defense', d: 'Gun turrets on the truss.', fx: 'Shoot raiders in fights, shoot down debris, and shoot meteors for you in a meteor shower (more each level).' },
      { id: 'shield', n: 'Shield Generator', d: 'Throws a shield round the station.', fx: 'The station takes more hits in a fight, and stops some debris before it hits.' },
      { id: 'shuttle', n: 'Shuttle Port', d: 'Shuttles up and down to your colonies.', fx: 'More homes in every town and settlers arrive faster, so towns fill up and work harder.' },
    ],
    fighters: [
      { id: 'dart', n: 'Dart interceptor', d: 'Fast and nimble, light guns.', sec: 600, hp: 4, spd: 78, gun: [1, 7], miss: 0, hl: 1 },
      { id: 'moth', n: 'Moth scout', d: 'Cheap and the fastest there is, with a quick light gun. It cannot take many hits.', sec: 450, hp: 3, spd: 92, gun: [0.8, 9], miss: 0, hl: 1 },
      { id: 'hammer', n: 'Hammer gunship', d: 'Slow and tough, twin heavy guns.', sec: 900, hp: 9, spd: 52, gun: [1.6, 5], twin: 1, miss: 0, hl: 2 },
      { id: 'wasp', n: 'Wasp missile boat', d: 'Homing missiles that hit hard, plus a light gun.', sec: 1200, hp: 5, spd: 62, gun: [0.7, 4], miss: [5, 0.9], hl: 3 },
      { id: 'bulwark', n: 'Bulwark guardian', d: 'A flying wall: very slow, very tough, twin guns. Good for soaking up fire.', sec: 1500, hp: 14, spd: 44, gun: [1.2, 5], twin: 1, miss: 0, hl: 3 },
      { id: 'lancer', n: 'Lancer heavy fighter', d: 'Quick for its size, twin cannons that hit very hard.', sec: 1800, hp: 8, spd: 70, gun: [2.2, 4.5], twin: 1, miss: 0, hl: 4 },
      { id: 'phantom', n: 'Phantom skirmisher', d: 'Very fast and light, it fires a steady stream of small homing missiles.', sec: 2100, hp: 6, spd: 84, gun: [1, 6], miss: [3.5, 1.8], hl: 4 },
      { id: 'valk', n: 'Valkyrie strike fighter', d: 'The best there is: tough, fast, twin guns and missiles.', sec: 2400, hp: 10, spd: 74, gun: [1.4, 6], twin: 1, miss: [6, 1.1], hl: 5 },
    ],
    // squad upgrades (Hangar, Upgrades): they help every fighter, cost minutes of credit income; each station's hangar has its own
    tech: [
      { id: 'guns', n: 'Laser Coils', ico: 'spr:torch', d: 'Lasers hit harder: +15% damage a level, for every fighter.', sec: 600, grow: 1.9, max: 8 },
      { id: 'rate', n: 'Rapid Cyclers', ico: 'spr:graph', d: 'Lasers fire faster: +10% a level.', sec: 700, grow: 1.9, max: 6 },
      { id: 'armor', n: 'Armor Plating', ico: 'spr:wrench', d: 'Tougher hulls: +15% hit points a level.', sec: 600, grow: 1.9, max: 8 },
      { id: 'engines', n: 'Afterburners', ico: 'spr:rocket', d: 'The squad keeps up with your finger better: +10% speed a level.', sec: 500, grow: 1.8, max: 5 },
      { id: 'spread', n: 'Spread Lasers', ico: 'spr:star', d: 'Two more lasers fanned out to the sides. Level 1: the lead fighter. Level 2: every fighter. Level 3: they hit as hard as the main laser.', sec: 1500, grow: 2.5, max: 3 },
      { id: 'seekers', n: 'Seeker Pods', ico: 'ftr:wasp', d: 'Fighters without missiles carry small homing missiles; each level fires them faster (and missile boats hit 10% harder).', sec: 1200, grow: 2.2, max: 4 },
      { id: 'repair', n: 'Repair Drones', ico: 'spr:drone', d: 'A fighter shot down is fixed sooner: 15% less repair time a level.', sec: 800, grow: 2, max: 4 },
    ],
    upSec: 480, upGrow: 1.6, maxLv: 10, perLv: 0.25,   // each fighter level: +25% hit points and damage
    repairSec: 240,                                    // a fighter shot down is back after 4 minutes
    raidEvery: [35, 70], raidStay: 5,                  // minutes between raids while you play; how long a raid waits for you
    raids: [
      { id: 'pirates', n: 'Pirate raid', d: 'Pirate fighters are diving at the station, and a gunboat is behind them.', col: '#e2453c' },
      { id: 'aliens', n: 'Alien swarm', d: 'Something is coming out of the dark: a swarm of alien drones, and their hive ship.', col: '#a6f06a' },
      { id: 'meteors', n: 'Meteor storm', d: 'A storm of rocks is heading for the station. Shoot them before they hit. Big ones split.', col: '#f08a24' },
    ],
    pay: { sec: 900, alloySec: 900, parts: 0.004, partsMin: 3, relic: 0.3 }, // a won raid; practice pays a quarter
    practice: 0.25, practiceGap: 10,                    // minutes between paid practice runs
  };

  // ---- colonies: little towns on the planets ----
  // Each planet's town digs up its own good (Extractor), which feeds one bonus everywhere. storm = its hazard (deeper planets only).
  // deposits: ore fields on each planet's surface (Planets, Galaxy: tap a planet, then Scout). A town founded near one gets a
  // small bonus to that ore's key, everywhere: the best deposit of each kind within reach counts, rich ones count double.
  const deposits = {
    iron:     { n: 'Iron',         key: 'drones',  c: '#d8dce8' },
    copper:   { n: 'Copper',       key: 'credits', c: '#f08a4a' },
    titanium: { n: 'Titanium',     key: 'alloy',   c: '#4fd6e8' },
    crystal:  { n: 'Void crystal', key: 'parts',   c: '#c08aff' },
    gold:     { n: 'Gold',         key: 'section', c: '#ffd34d' },
    uranium:  { n: 'Uranium',      key: 'exp',     c: '#a6f06a' },
    helium:   { n: 'Helium-3',     key: 'tap',     c: '#ff7ab0' },
  };
  const depCfg = { count: 9, reach: 0.42, normal: 0.05, rich: 0.1, richChance: 0.3, apart: 0.55 }; // reach and apart: angles on the globe (radians)
  const colonyTowns = [
    { town: 'Rivet Hollow', good: 'Scrap iron',    key: 'drones',  per: 0.03, dep: ['iron', 'copper', 'gold'] },
    { town: 'Icebridge',    good: 'Deep ice',      key: 'alloy',   per: 0.05, dep: ['titanium', 'helium', 'iron'] },
    { town: 'Mossgate',     good: 'Glow spores',   key: 'pods',    per: 0.05, dep: ['copper', 'uranium', 'iron'] },
    { town: 'Emberfall',    good: 'Magma glass',   key: 'section', per: 0.05, storm: 'Lava rain', dep: ['gold', 'iron', 'titanium'] },
    { town: 'Duskhaven',    good: 'Void crystal',  key: 'parts',   per: 0.05, storm: 'A void storm', dep: ['crystal', 'helium', 'uranium'] },
    { town: 'Brine Harbor', good: 'Sea salt',      key: 'credits', per: 0.04, storm: 'A sea squall', dep: ['copper', 'titanium', 'gold'] },
    { town: 'Prism Rest',   good: 'Shrine shards', key: 'relic',   per: 0.05, storm: 'A crystal quake', dep: ['crystal', 'gold', 'helium'] },
    { town: 'Windward',     good: 'Storm cells',   key: 'exp',     per: 0.05, storm: 'A lightning storm', dep: ['helium', 'uranium', 'copper'] },
    { town: 'Ossuary Rise', good: 'Bone ash',      key: 'tap',     per: 0.05, storm: 'A bone dust storm', dep: ['iron', 'crystal', 'titanium'] },
    { town: 'Final Ember',  good: 'Nightstone',    key: 'drones',  per: 0.05, storm: 'A comet swarm', dep: ['uranium', 'gold', 'crystal'] },
  ];
  // jobs: colonists needed per level. Short of colonists, every building in the town works at (colonists / jobs).
  const colBuildings = [
    { id: 'dome',    n: 'Habitat Dome', d: 'Bubble homes with a little garden on top.',       fx: '+4 homes per level.', homes: 4, jobs: 0 },
    { id: 'farm',    n: 'Hydro Farm',   d: 'Glowing grow racks and a water tower.',           fx: 'New colonists arrive 40% faster per level.', jobs: 1, grow: 0.4 },
    { id: 'mine',    n: 'Extractor',    d: 'A drill rig over a deep shaft.',                   fx: "Digs up this planet's good.", jobs: 2 },
    { id: 'post',    n: 'Trading Post', d: 'Stalls, crates and a lot of haggling.',            fx: 'Credits +2% everywhere per level.', jobs: 2, key: 'credits', per: 0.02 },
    { id: 'cantina', n: 'Cantina',      d: 'Neon sign, sticky floor, best soup on the planet.', fx: 'Everything in this town works 10% better per level.', jobs: 1, boost: 0.1 },
    { id: 'sun',     n: 'Sun Field',    d: 'Mirror panels that turn to follow the sun.',       fx: 'Powers the buildings on either side (+50%).', jobs: 1 },
    { id: 'store',   n: 'Warehouse',    d: 'A big shed with a rolling door, stacked to the roof.', fx: 'Stores 40 goods per level: what the Extractor digs up and cargo sent down from the station.', jobs: 1, need: 'freight' },
    { id: 'hub',     n: 'Freight Port', d: 'A launch tower. Little freighters come and go all day.', fx: 'One trade route per level: ships goods from this town to any planet that pays well.', jobs: 2, need: 'freight' },
  ];
  const colony = { plots: 8, maxLevel: 4, startPop: 2, padHomes: 2, growSec: 150, settleChance: 0.5,
    foundSec: 240, foundMin: 250, foundGrow: 1.45, buildSec: 60, buildMin: 100, buildGrow: 1.16, power: 1.5,
    hazardEvery: [300, 600], hazardChance: 0.6 };

  // ---- shipwright: build your own ships from the sections you cut. Every section cut leaves a spare of its type. ----
  // A finished ship flies expeditions as an extra ship; each fitted section adds its strength to that ship's trips.
  const wright = { berths: 3, maxBerths: 6, // the Shipyard keeps 6 ships at most: berths past that from upgrades count for nothing
    spareBase: 2, keelSec: 300, keelMin: 400,
    stats: {
      hull:    { all: 0.05,    t: 'loot +5%' },
      cargo:   { credits: 0.25, t: 'credits +25%' },
      engine:  { speed: 0.15,  t: 'speed +15%' },
      reactor: { alloy: 0.25,  t: 'alloy +25%' },
      turret:  { credits: 0.1, alloy: 0.1, t: 'credits and alloy +10%' },
      bridge:  { parts: 0.25,  t: 'rare parts +25%' },
      armor:   { all: 0.08,    t: 'loot +8%' },
      tank:    { speed: 0.08, credits: 0.08, t: 'speed and credits +8%' },
      sensor:  { relic: 0.3,   t: 'relic chance +30%' },
      solar:   { alloy: 0.12, speed: 0.05, t: 'alloy +12%, speed +5%' },
      habitat: { recruit: 0.15, t: 'recruit chance +15%' },
      hangar:  { all: 0.12,    t: 'loot +12%' },
    },
    names: ['Second Chance', 'Rust Bucket', 'Lucky Bolt', 'Patchwork', 'Hand-Me-Down', 'Old Faithful', 'Spare Parts', 'Junk Comet', 'Weld Line', 'No Refunds',
      'Scrapwing', 'Duct Tape Dawn', 'Last Rivet', 'Borrowed Time', 'Bolt Bucket', 'Sixth Try', 'Good Enough', 'Tin Lizzie', 'Mostly Airtight', 'Sparky'],
  };

  // ---- factions: they post the contracts. Jobs raise your standing with them (and lower it with their rival). ----
  // Each rank gives key +per everywhere. Unique wrecks each belong to a faction (by turn, in list order).
  const factions = [
    { id: 'traders',  n: 'Free Traders',  col: '#ffd34d', key: 'credits', per: 0.05, rival: 'corsairs', kinds: ['alloy', 'scrap', 'pods'], d: 'Merchants who run the busy lanes. They pay on time and hate pirates.' },
    { id: 'corsairs', n: 'Red Corsairs',  col: '#e2453c', key: 'tap',     per: 0.06, rival: 'traders',  kinds: ['big', 'taps', 'ships'],   d: 'Pirates with a code. Mostly. They respect anyone who cuts big ships fast.' },
    { id: 'guild',    n: 'Salvage Guild', col: '#4fd6e8', key: 'parts',   per: 0.05, rival: null,       kinds: ['sec', 'ships', 'scrap'],   d: 'Old cutters who know every rivet. Friendly with everyone, impressed by no one.' },
  ];
  const facCfg = { ranks: [0, 25, 75, 175, 350, 600], names: ['Stranger', 'Known', 'Friend', 'Trusted', 'Honored', 'Legend'], gain: 10, rivalLoss: 4,
    uniqueOwner: -4, uniqueRival: 6, uniqueOther: 2 };

  // ---- salvage operations: once a day a giant derelict parks nearby for a day. Four stages; tap it, and a crew chips away too. ----
  const hulks = [
    { id: 'dread',   n: 'Dreadnought Hulk', paint: DARK,   shape: 'fins', secs: ['engine', 'engine', 'armor', 'turret', 'reactor', 'turret', 'armor', 'hangar', 'bridge'], d: 'A flagship from a war nobody remembers winning.' },
    { id: 'rig',     n: 'Deep Mining Rig',  paint: ORANGE, shape: 'sag',  secs: ['engine', 'tank', 'tank', 'cargo', 'reactor', 'cargo', 'solar', 'sensor', 'bridge'], d: 'It drilled a moon hollow, then ran out of moon.' },
    { id: 'ark',     n: 'Sleeper Ark',      paint: WHITE,  shape: 'arch', secs: ['engine', 'solar', 'habitat', 'habitat', 'reactor', 'habitat', 'habitat', 'solar', 'bridge'], d: 'Ten thousand empty sleep pods. Where did they all go?' },
    { id: 'station', n: 'Derelict Station', paint: NAVY,   shape: 'stagger', secs: ['solar', 'hangar', 'habitat', 'sensor', 'reactor', 'sensor', 'habitat', 'hangar', 'solar'], d: 'Someone left the lights on for a hundred years.' },
    { id: 'carrier', n: 'Carrier Wreck',    paint: GREY,   shape: 'stagger+fins', secs: ['engine', 'engine', 'hangar', 'hangar', 'reactor', 'hangar', 'turret', 'armor', 'bridge'], d: 'Its fighters are still parked inside, waiting.' },
    { id: 'monolith',n: 'Alien Monolith',   paint: PURPLE, shape: 'arch', secs: ['sensor', 'armor', 'reactor', 'armor', 'reactor', 'armor', 'reactor', 'armor', 'sensor'], d: 'It hums. It was humming before we found it.' },
  ];
  const ops = { stages: ['Outer plating', 'Inner decks', 'Reactor core', 'The vault'], work: [300, 500, 700, 1000], crewSec: 30, hours: 24,
    pay: [{ credits: 180, alloy: 120 }, { credits: 360, parts: 1 }, { alloy: 600, parts: 2 }, { credits: 900, parts: 4, relics: 2, crates: 3 }] };

  // ---- crew stories: now and then a crew member brings you something. Two choices; credits/alloy are seconds of income,
  // parts scale with how far you have come, xp is levels' worth. A trait is a title that makes their role bonus x1.25. ----
  const traits = [
    { id: 'bold',   n: 'the Bold',      d: 'Tried a risky new cut on a hull and it worked. Not afraid of anything.' },
    { id: 'ace',    n: 'Ace',           d: 'Flew where nobody else would and came back ahead. The best hands on the stick.' },
    { id: 'tough',  n: 'the Tough',     d: 'Crawled through a hot reactor vent and came out grinning.' },
    { id: 'mentor', n: 'Mentor',        d: 'Teaches the newer crew in the evenings. The whole station looks up to them.' },
    { id: 'lucky',  n: 'Lucky',         d: 'Things just go their way. Nobody knows why, and nobody asks.' },
    { id: 'sharp',  n: 'Sharp',         d: 'Out-talked a merchant and sold for three times the price. Nothing gets past them.' },
    { id: 'ghost',  n: 'Ghost-touched', d: 'Went into a dark, empty wreck alone and found something very old.' },
    { id: 'cat',    n: 'Cat Whisperer', d: 'The station cat sleeps in their bunk. Nobody dares argue.' },
  ];
  const storyCfg = { first: [120, 300], every: [600, 1500], noRepeat: 8, traitMult: 1.25, log: 5 };
  const stories = [
    { id: 'cat', t: '{n} found a cat living in the cargo bay. It hisses at everyone except {n}.',
      opts: [{ n: 'Keep it', win: { t: 'The cat moves into {n}’s bunk. Nobody dares argue.', trait: 'cat' } },
             { n: 'Drop it at a colony', win: { t: 'The colonists love it and pay a finder’s fee.', credits: 240 } }] },
    { id: 'torch', role: ['cutter'], t: '{n} wants to cut a hull with the torch turned all the way up.',
      opts: [{ n: 'Let them', chance: 0.6, win: { t: 'It works! {n} goes through armour like butter.', trait: 'bold', alloy: 200 }, miss: { t: 'Singed eyebrows. Nothing else. {n} learned something, at least.', xp: 0.3 } },
             { n: 'Safety first', win: { t: '{n} sulks, then practises on scrap all night.', xp: 0.5 } }] },
    { id: 'drone', role: ['engineer'], t: '{n} rebuilt a dead drone from spare bits. It flies. Mostly.',
      opts: [{ n: 'Strip it for metal', win: { t: 'Good alloy in those old servos.', alloy: 400 } },
             { n: 'Sell it', win: { t: 'A trader buys it, wobble and all.', credits: 300 } }] },
    { id: 'storm', role: ['pilot'], t: '{n} spotted a shortcut through an ion storm.',
      opts: [{ n: 'Fly it', chance: 0.5, win: { t: '{n} threads the storm and finds a drifting cache.', trait: 'ace', relic: 1 }, miss: { t: 'Too rough. {n} turns back with a few loose parts.', parts: 1 } },
             { n: 'Go around', win: { t: 'The long way. {n} logs the storm for next time.', xp: 0.5 } }] },
    { id: 'maps', role: ['trader'], t: 'A merchant offers {n} “genuine” star maps. {n} smells a deal.',
      opts: [{ n: 'Haggle hard', chance: 0.7, win: { t: '{n} sells the maps on for three times the price.', credits: 600, trait: 'sharp' }, miss: { t: 'The merchant leaves in a huff. No harm done.', xp: 0.2 } },
             { n: 'Walk away', win: { t: 'Probably fake anyway. {n} buys a round of drinks instead.', xp: 0.4 } }] },
    { id: 'crystal', role: ['scientist'], t: '{n} found a strange crystal in a wreck’s lab. It is warm.',
      opts: [{ n: 'Study it', win: { t: 'It is full of tiny circuits. {n} pulls them out.', parts: 3 } },
             { n: 'Sell it', win: { t: 'The Guild pays well for oddities.', credits: 400 } }] },
    { id: 'knock', role: ['scav'], t: '{n} hears knocking from inside a sealed locker on a wreck.',
      opts: [{ n: 'Open it', chance: 0.5, win: { t: 'Nobody inside. Just an old treasure, and a cold draught.', relic: 1, trait: 'ghost' }, miss: { t: 'A loose pipe. {n} laughs, a bit too loudly.', xp: 0.3 } },
             { n: 'Leave it shut', win: { t: 'The knocking stops. Nobody talks about it.', xp: 0.2 } }] },
    { id: 'party', t: 'It is {n}’s birthday. The crew wants to throw a party.',
      opts: [{ n: 'Throw a party', win: { t: 'Cake made of ration bars. {n} has never been happier.', xp: 1 } },
             { n: 'Back to work', win: { t: 'A quiet shift. A little extra in the till.', credits: 180 } }] },
    { id: 'cards', t: '{n} won the station card game. The pot is a box of “junk”.',
      opts: [{ n: 'Open the box', win: { t: 'Not junk at all: rare parts, wrapped in socks.', parts: 2 } },
             { n: 'Sell the box', win: { t: 'Someone pays good money without looking inside.', credits: 300 } }] },
    { id: 'distress', t: 'A faint distress call. {n} wants to answer it.',
      opts: [{ n: 'Answer it', chance: 0.6, win: { t: 'A survivor in an escape pod! They want to join (see Recruits).', recruit: 1 }, miss: { t: 'Only an old beacon on a loop. {n} brings back its battery.', alloy: 200 } },
             { n: 'Ignore it', win: { t: '{n} does not talk much for a day.' } }] },
    { id: 'teach', t: '{n} has been teaching the newer crew in the evenings.',
      opts: [{ n: 'Give them time for it', win: { t: 'The whole station gets sharper. They call {n} “Mentor” now.', trait: 'mentor' } },
             { n: 'Pay a bonus', win: { t: '{n} spends it on a new welding mask.', xp: 0.5 } }] },
    { id: 'music', t: '{n} found an old music box in a wreck. It still plays.',
      opts: [{ n: 'Keep it in the mess', win: { t: 'Meals have a tune now. Everyone works a little happier.', xp: 0.6 } },
             { n: 'Sell to a collector', win: { t: 'Collectors pay silly money for these.', credits: 450 } }] },
    { id: 'vent', role: ['cutter', 'engineer'], t: 'A drone jammed deep in a reactor vent. {n} could crawl in after it.',
      opts: [{ n: 'Crawl in', chance: 0.7, win: { t: '{n} comes out sooty and grinning, with the drone and its cargo.', parts: 2, trait: 'tough' }, miss: { t: 'Too tight. {n} backs out with a few scrapes.', xp: 0.3 } },
             { n: 'Write it off', win: { t: 'The drone is scrapped for metal.', alloy: 150 } }] },
    { id: 'carve', t: '{n} carved a tiny ship out of scrap. It is really good.',
      opts: [{ n: 'Hang it in the mess', win: { t: 'The crew salutes it every morning.', xp: 0.5 } },
             { n: 'Sell it', win: { t: 'A colonist buys it for their kid.', credits: 250 } }] },
    { id: 'race', role: ['pilot', 'trader'], t: 'A corsair dares {n} to a race round the moon, for money.',
      opts: [{ n: 'Race', chance: 0.5, win: { t: '{n} wins by a nose! The corsair pays up, grumbling.', credits: 900, trait: 'ace' }, miss: { t: '{n} loses, but only just. The corsair is impressed.', xp: 0.3 } },
             { n: 'Decline', win: { t: 'Not worth the fuel. {n} tunes the engines instead.', xp: 0.3 } }] },
    { id: 'lights', t: 'Strange lights drift past the window. {n} wants to suit up and look.',
      opts: [{ n: 'Space walk', chance: 0.4, win: { t: 'The lights lead {n} to something very old.', relic: 1, trait: 'lucky' }, miss: { t: 'Just ice catching the sun. {n} grabs some debris anyway.', parts: 1 } },
             { n: 'Stay inside', win: { t: 'The lights fade. {n} writes about them in the log.', xp: 0.3 } }] },
    { id: 'coin', role: ['scav', 'scientist'], t: '{n} found a coin from a planet nobody has heard of.',
      opts: [{ n: 'Keep it for luck', win: { t: '{n} flips it before every job. It seems to work.', trait: 'lucky' } },
             { n: 'Trade it', win: { t: 'A trader swaps it for a crate of parts.', parts: 2 } }] },
    { id: 'still', t: 'Somebody built a still in the air ducts. {n} knows who.',
      opts: [{ n: 'Shut it down', win: { t: 'The copper pipe is good alloy.', alloy: 250 } },
             { n: 'Look the other way', win: { t: 'Fizzy fuel for everyone on Friday. The crew owes {n} one.', xp: 0.6 } }] },
  ];

  // ---- station mascot: a pet that wanders the station and finds things. Each kind is best at finding one thing. ----
  const pets = [
    { id: 'cat',  n: 'Void Cat',   find: 'relic',   d: 'Sleeps in the reactor. Finds shiny things nobody else can.' },
    { id: 'pup',  n: 'Scrap Pup',  find: 'parts',   d: 'A dog made from a drone and a lot of love. Digs up rare parts.' },
    { id: 'slug', n: 'Moon Slug',  find: 'alloy',   d: 'Eats rust, leaves alloy. Do not ask how.' },
    { id: 'crab', n: 'Hull Crab',  find: 'credits', d: 'Scuttles into every vent and comes back with coins.' },
  ];
  const petNames = ['Bolt', 'Nugget', 'Sprocket', 'Pixel', 'Comet', 'Biscuit', 'Rivet', 'Mochi', 'Gizmo', 'Pebble', 'Ziggy', 'Noodle', 'Tofu', 'Widget', 'Waffles', 'Orbit'];
  // finds come every `every` seconds (faster while happy); credits/alloy are seconds of income, parts scale with progress
  const petCfg = { every: 480, box: 3, happyMin: 30, happyFast: 1.5, lvlFinds: 4, maxLvl: 10, lvlMult: 0.25,
    pay: { credits: 150, alloy: 150, parts: 1 }, best: 2, relicChance: 0.25 };

  // ---- the weekly wreck: one rare wreck a week, the same for everyone. Cut it apart as fast as you can: a time trial,
  // taps only (research does not help), with medals and your best time. taps = taps to break each section. ----
  const weekly = {
    taps: { hull: 10, cargo: 8, engine: 7, reactor: 9, turret: 9, bridge: 12, armor: 14, tank: 8, sensor: 7, solar: 6, habitat: 9, hangar: 10 },
    tapSec: 0.17, moveSec: 0.4, silver: 1.45, bronze: 2.1, secs: [6, 9],
    adj: ['Silent', 'Rusted', 'Drowned', 'Burning', 'Frozen', 'Hollow', 'Crimson', 'Forgotten', 'Howling', 'Gilded', 'Shattered', 'Sleeping', 'Last', 'Black'],
    noun: ['Leviathan', 'Cathedral', 'Widow', 'Colossus', 'Lantern', 'Serpent', 'Monarch', 'Bastion', 'Pilgrim', 'Tempest', 'Reliquary', 'Juggernaut'],
    paints: [DARK, RUST, RED, NAVY, PURPLE, TEAL, GREEN, WHITE, ORANGE, YELLOW], shapes: ['', 'stagger', 'arch', 'sag', 'fins', 'stagger+fins', 'arch+fins'],
    mods: [
      { id: 'none',  n: 'Plain wreck', d: 'Nothing special. Just be quick.' },
      { id: 'chain', n: 'Chain reactors', d: 'Breaking a reactor blows half of each section next to it.' },
      { id: 'tough', n: 'Thick plating', d: 'Hull and armour sections take half as many taps again.' },
      { id: 'loose', n: 'Loose engines', d: 'Engines and tanks break off in half the taps.' },
    ],
    pay: { first: { credits: 600, parts: 3 }, pb: { credits: 90 }, medal: [null, { crates: 1 }, { crates: 2 }, { crates: 2, relics: 1 }] },
    medals: ['', 'Bronze', 'Silver', 'Gold'], log: 26,
  };

  // ---- galactic trade: goods dug up by town Extractors and lost cargo found in wrecks. Store them in town Warehouses,
  // sell them where they are wanted. v = seconds of credit income one unit is worth at a normal price.
  const goods = [
    ...colonyTowns.map((t, p) => ({ id: 'g' + p, n: t.good, from: p, v: 15 + 5 * p, d: `Dug up in ${t.town} (${planets[p].n}).` })),
    { id: 'mach',   n: 'Machine parts', wreck: 5, v: 30,  d: 'Gears, pumps and motors in grease paper.' },
    { id: 'med',    n: 'Medicine',      wreck: 3, v: 45,  d: 'Sealed medical crates. Wanted everywhere storms hit.' },
    { id: 'data',   n: 'Data cores',    wreck: 2, v: 55,  d: 'Old ship logs and star charts. Somebody wants them.' },
    { id: 'silk',   n: 'Star silk',     wreck: 2, v: 60,  d: 'Shimmering cloth woven in zero gravity.' },
    { id: 'wine',   n: 'Vintage wine',  wreck: 2, v: 70,  d: 'Bottles that crossed the galaxy and survived.' },
    { id: 'contra', n: 'Contraband',    wreck: 1, v: 110, d: 'Nobody asks what is in the box. It sells very well.' },
  ];
  // what each planet's market wants (x2 there); its own good sells cheap there (x0.5)
  const wants = [['g1', 'g2', 'med'], ['g3', 'silk', 'wine'], ['g0', 'contra', 'data'], ['g1', 'g5', 'med'], ['g6', 'g7', 'data'],
    ['silk', 'wine', 'g2'], ['g8', 'g4', 'med'], ['mach', 'g3', 'g0'], ['g9', 'contra', 'wine'], ['g7', 'data', 'silk']];
  const trade = { hold: 20, liftEvery: 15, store: 40, shed: 10, mineSec: 120, routeSec: 75, fee: 0.05, feePerJump: 0.02, localFee: 0.1,
    satK: 30, satHalf: 900, rushMin: 20, rush: 2.2, want: 2, own: 0.5, minCr: 8,
    chance: { cargo: 0.12, other: 0.025 }, bossMult: 4 };

  // Frontier grant (econ.travelNew): a new station's cheapest drone is made to cost at most sec seconds of credit income, but never
  // cut more than to most of its price. most 1 = off: tried in the sims, any useful grant made galaxies run away
  const frontier = { sec: 86400, most: 1 };
  // Overdrive (econ.odMult): after grace seconds played with no real gain (production up x step), drones double every
  // double seconds, up to x most; offline time counts at this share. Overdrive Coils research speeds it up by coil per level
  const overdrive = { grace: 1200, double: 1200, most: 1000, step: 1.25, offline: 0.1, coil: 0.5 };
  const start = { creditsPerScrap: 0.5, sellShare: 0.5, tap: 1, wreckHp: 25, offlineHours: 8, offlineRate: 0.5, alloyPerScrap: 1 / 40 };

  const DATA = { overdrive, frontier, rift, researchDeep, helpers, modules, moduleCostGrowth, upgrades, derelicts, planets, planetRate, planetCost, costKnee, costLate, costSteps, galaxyCost, galaxySteps, unlocks, galaxies, sections, ships, uniques, uniqueChance, uniquePay, uniqueLoot, bosses, boss, research, researchGrow, researchLanes, deep, jump, perks,
    rooms, interior, roles, firstNames, lastNames, crewCfg, gearSlots, recipes, quality, craft, dests, expCfg, shipRoles, dealer, secGuns, secSci, secRole, sigKinds, contractKinds, contractCfg, dailyPool, dailyCfg, market,
    relicSets, relics, relicLore, relicCfg, features, defense, start, deposits, depCfg, colonyTowns, colBuildings, colony, wright, factions, facCfg, hulks, ops, traits, storyCfg, stories, pets, petNames, petCfg, weekly, goods, wants, trade, codexSets, crate, events, hazard, style };
  if (typeof module !== 'undefined') module.exports = DATA; else root.DATA = DATA;
})(this);
