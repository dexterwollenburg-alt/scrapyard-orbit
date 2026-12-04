# Scrapyard Orbit

A pixel-art idle game: salvage space wrecks, send drones out, bolt new modules onto your station, then jump to a new orbit.

Open `index.html` in a browser to play (no install, no server needed). Built phone-first.

Play online and install it on a phone: https://dexterwollenburg-alt.github.io/scrapyard-orbit/ (in Chrome: menu, Add to Home screen / Install app).

## Files
- `js/data.js`: every number in the game (drones, modules, upgrades, pods, perks). Tune here.
- `js/econ.js`: the game maths, shared with the simulator.
- `js/systems.js`: crew, rooms, workshop, expeditions, contracts, daily goals, market, bosses (also shared with the simulator).
- `js/art.js`: palette, sprites, the 3x5 pixel font, station module drawings, list icons.
- `js/scene.js`: the canvas scene (wreck, station slots, drones, pods, cutter drone, bosses, the zoom into the station).
- `js/interior.js`: the inside of the station (decks, rooms, crew walking about).
- `js/save.js`: versioned save with migrations; export/import codes.
- `js/screens.js`: every menu screen and the tab/sub-tab map.
- `js/guide.js`: the in-game guide (Log, Guide), built from the game tables.
- `js/main.js`: game loop, buying, and what every button does.
- `manifest.webmanifest`, `sw.js`, `icons/`: make it installable as a phone app that works offline.
- `tools/sim.js`: pacing check. `node tools/sim.js 6 3` = 6 hours, 3 taps a second.

## Rules for changes
- New save fields get defaults from `E.fresh()`; if the save shape changes, bump `Save.VERSION` and add a migration.
- Every new drone, module or upgrade gets its icon in the same change (sprites in `art.js`).
- Every station module has a fixed slot in `scene.js` (`SLOT`) so the station never gets crowded.
- Run the simulator after changing numbers in `data.js`.
- Before each push run `node tools/bump.js "what changed"` so the in-game Check for update button sees the new version.

## Third-party code

- `lib/three.module.js`, `lib/three.core.js`: three.js r187 (MIT licence, see `lib/THREE-LICENSE`). Used for the 3D colony view (`js/colony3d.js`).
