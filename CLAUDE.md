# Earth Fleet Task Force — Wallpaper Engine web wallpaper (idle game)

A task force of Earth's fleet in the Solar System of the near future, as a live wallpaper: a flagship-dock and its
escorts fly missions between real planets and moons, and the player (or the autopilot) runs the group on the
**budget** the command allots it. Hard science fiction in the spirit of the genre: **no artificial gravity, no sound
in space, Newtonian flight**. Runs 24/7 inside Wallpaper Engine (CEF/Chromium); also previewable in a normal browser.
Sibling projects, same author: `../Motherbase` (the idle game's architecture: `SIM`, saves, interface, raids under
music), `../CarrierWallpaper` (the stack, effects, missions), `../Danger Close` (model detail), `../ac-replay-wallpaper`
(Wireframe Skies: the schematic look for the tactical overlay), `../Forward Air Base`, `../Code 3`, and **`../pit-wall`
— the newest and most advanced of them technically (the user, 2026-12-13): the machinery round the frame is taken from
it** (see "What comes from Pit Wall").

**What this is:** an animated desktop background (a live wallpaper), a piece of entertainment in the style of a video
game — not a simulation, model or planning tool for anything real. The "enemies", "weapons", "battles" and "losses"
are game objects drawn for the look.

**Original work in the genre** (the user, 2026-12-13): nothing taken from the TV series or the space-tactics game that
set the mood — no names, ships, factions, logos, slang or recognisable silhouettes. **Real planets and moons, yes**;
every station, ship, faction and company is our own.

Status: **stages 1–4 done, accepted, committed and pushed (stage 4: 2026-12-14 — the game's core, the board split into local and distant work, the XO, the save, the interface). Stage 5 (the missions' work on the screen) is next, on the user's word.**

## Plan (stages) — keep this list, it is the source of truth
**Stop rule: after each stage show the screenshots and STOP. Move to the next stage only when the user says so.**
Commits only with the user's leave ("можешь закомитить"); pushes only when asked. Update the status here when a stage
is finished.

1. **Skeleton and space**: the siblings' frame without sea and weather; stars, the Sun; planets as spheres with a
   terminator and an atmosphere (the Earth with real maps once they are found — see "Planets"; Jupiter and Saturn
   with rings; the Moon, Mars), procedural where there is no map; light by the distance from the Sun; ephemerides;
   two cameras by a property; every location as a sheet; tests, frame times. — **done** (the user: "looks good"),
   with the real maps (the user asked for them before the commit).
2. **Ships and the showroom**: ours (flagship-dock, corvette, frigate, destroyer, tanker, tug, mining ship, shuttle,
   drones), raiders, the Consortium, the Covenant, civilian freighters; drive plume, radiators, point-defence guns,
   railgun, torpedo tubes; refit levels visible on the model; `showroom.html`. Models to the level of Danger Close's
   from the start. — **done** (the user: "stage 2 on the whole: fine; after the changes commit and push").
3. **Motion and transfers**: attitude and thrust (RCS turns, the burn, the flip at midpoint, the braking burn, the
   coast), formation, leaving orbit, arrival; scene sets for places (an orbit, an asteroid field, a station, an enemy
   base); the route map. — **done** (the user: "yes, good — start the next stage"; see "Transfers", "The group", "Places").
   Asked for on the way (the user, 2026-12-13): **more kinds of station, of different sizes, up to huge ones of several
   kilometres** — twelve built things now, 150 m to 3.5 km.
4. **`SIM`, the budget, the mission board, saves**: a generator of missions, picked by the player or the XO, the
   summary of time away.
5. **Peaceful missions on screen**: mining, resupply at a station, patrol, convoy, inspection.
6. **Battle and music**: combat missions and ambushes, the factions and standing, live-fire drills; settle the music
   model.
7. **The group grows**: requests for ships, refits, flagship modules, crew numbers, radio with light-lag.
8. **Looks**: paint schemes, camouflage, hull numbers and ship names, rewards.
9. **Finish**: WE properties, README, preview, soak test for leaks, frame times on both PCs.

## Design (agreed with the user, 2026-12-13)

### Lore and factions
- **Earth's fleet** — us: a task force, a flagship-dock and its escorts. HQ and yards in orbit of the Earth and the
  Moon, bases on Mars and at the Lagrange points. It runs on an allotted **budget** (never "money": a part of a fleet
  has none of its own — the user's word); missions come from the command.
- **Raiders** — pirates: converted freighters with bolted-on guns, fast corvettes, bases in derelict stations and
  asteroids of the belt, among the Trojans and at the system's edge. Always hostile.
- **The Halden-Vey Consortium** — a mining concern with its own security fleet: claims in the belt and among
  Jupiter's Trojans, works on Mars. New, expensive ships. Sometimes a partner (escort, convoy), sometimes a rival over
  claims.
- **The Covenant of the Long Watch** — a closed society that settles where Earth finds it awkward, **all over the
  system** (the user asked for one faction to span it): cities in the clouds of Venus, settlements on Mercury's
  terminator, communities in the belt, its capital on Titan, far stations at Uranus and Neptune. Heavily armoured,
  slow ships; an exclusion zone round every settlement. Neutral unless the zone is breached; missions: blockade,
  escort, scouting the border, talks under guard. Its standing matters on almost any route.
- Each faction has its own palette, silhouettes and way of fighting; standing with the Consortium and the Covenant
  changes which missions come.

### The map
- Real bodies on their real orbits at the game's date (`js/sol.js`): the Sun, Mercury, Venus, the Earth and the Moon,
  Mars (Phobos, Deimos), the belt (Ceres, Vesta), the Trojans, Jupiter (Io, Europa, Ganymede, Callisto), Saturn with
  its rings (Enceladus, Rhea, Titan, Iapetus), Uranus, Neptune (Triton), the Kuiper belt. They move, so distances and
  transfer times change from month to month of the game. The farther a mission, the more reaction mass and time,
  the higher the reward.

### Transfers and missions (the heart of the game; the user wants them early)
- **The mission board**: generated missions with a place, a deadline, a risk and a reward (an addition to the
  budget, materials, standing). The player picks, or leaves it to the XO.
- **Kinds**: mining (the belt, Saturn's rings, the Trojans: ships and drones cut rock, tugs haul ore), resupply (a
  station: docking, munitions, reaction mass, repairs, crew rotation — where the budget is spent), patrol (Lagrange
  points, orbits of moons), convoy, combat (a raider base, an enemy station, an interception at a planet), rescue /
  inspection (a drifting ship).
- **The transfer**: the group leaves orbit in formation on a long burn, coasts, flips at midpoint, brakes, enters
  orbit at the target. The target grows on screen, the planets shift, the stars stand still; the route map shows the
  trajectory and the time in game days. Time is compressed: a transfer takes minutes, not weeks. An ambush may come
  on the way.

### Physics that shows
- No artificial gravity: on a ship "down" is the drive's side (decks stacked like a tower); on the flagship only a
  spinning drum gives weight; the axis and the docks are weightless.
- Newtonian flight: RCS turns the hull, then the burn; braking is a flip and a burn the other way; coasting between.
- The drive plume is long and bright, the nozzle glows and cools. Radiators glow under thrust and in battle.
- Light: a hard Sun with no fill, the planet's own light from its side, black shadows; dimmer far from the Sun.
- No sound in space. The radio log shows the light-lag of distant ships and the command.

### Battle
Contacts appear far off as drive flares; missile and torpedo salvos with course corrections; a wall of tracers from
the point-defence guns; the railgun; decoys and jamming; a hit is a jet of air and frozen vapour, debris, a fire
that dies at once; a beaten enemy tumbles. The outcome is decided in `SIM` within a daily loss budget (Motherbase's
raids); damage is repaired in the flagship's dock or at a station.

### Music — a proposal, to settle after stage 6
- A fight on (a combat mission, an ambush): with music the guns fire on the beat; without it the fight goes on at
  its own pace, so missions never hang.
- No enemies, music playing: **live-fire drills** — target drones from the flagship, the guns on the beat, torpedoes
  at a towed target; the crews gain experience.
- Silence and no enemies: the group's ordinary life.

### Growth (idle)
The budget (regular allotments + additions for missions), reaction mass, munitions, materials, spares. Requests to
the command for new ships, refits (guns, torpedo tubes, railgun, armour, radiators, drive — seen on the model),
flagship modules built in stages (a frame, welding drones), a rating and ranks, paint and hull numbers.
**Crews are numbers only** (the user, 2026-12-13): each ship has a complement and how many are aboard (losses,
replacements at a station, experience from battles and drills — per ship, not per person); no names, no personal
records. A tactical overlay on a button (icons, vectors, bearing ellipses, gun zones).

## Planets (`js/sol.js`, `js/planets.js`, `js/space.js`)
- **Where things are** (`SOL`, pure astronomy): planets from JPL's approximate Keplerian elements (Standish, the
  1800–2050 table), the Moon from the Astronomical Almanac's low-precision series, every other moon a circle in its
  planet's equator at its real distance and period (made-up phase), poles and spin from the IAU (α0, δ0, W0, Ẇ; the
  centuries' rates left out); a moon keeps one face to its planet. Positions are heliocentric km in the **world frame:
  the J2000 ecliptic with +Y = ecliptic north** (world (x, y, z) = ecliptic (x, z, −y)), Float64 in JS. Tested against
  known dates (`tests/sol.spec.js`: perihelion / aphelion, full and new moon, oppositions, the Earth's turn at noon UTC
  on the solstice).
- **A body's frame**: local +Y the pole, local +X the prime meridian (`SOL.setQ`). three's `SphereGeometry` has
  u = 0.5 at +X and east towards −Z, so an equirectangular map with longitude 0 in the middle fits as it is.
- **Locations** (`LOCATIONS`): the task force on a circular orbit round a body (alt km over the surface or r in radii,
  inclination to its equator), its phase from the clock; `SOL.orbit` gives the position and the local frame (up away
  from the body, fwd along the track). Stage 1: picked by the property `location` / `?loc=`; later the game decides.
- **The far scene** (`SPACE`, 1 unit = 1 km, the task force at the origin): bodies placed relative to it; past
  `SQUEEZE_K` (2 Mkm) distances are squeezed by a logarithm and the body shrunk by the same factor (its size in the sky
  and the order along a line of sight stay right; everything fits the depth range). The sky (stars + Milky Way) is a
  sphere at `SKY_R`, past every squeezed body, depth-tested. A planet too small for a disc gets a dot (`DOTS`, its
  brightness from its albedo, size, distances and phase). The near plane follows the closest surface.
- **Looks** (`js/planets.js`): all lighting is in the shaders (`SKY.sun` the direction to the Sun, `SKY.expo` the
  exposure, `(1 / AU)^0.18`). Surfaces are procedural per pixel from the direction in the body's frame (`surface`:
  3-D noise, no seams, sharp at any distance) — airless bodies with the Lommel–Seeliger law (a flat full disc), rocky
  ones Lambert with a soft edge, gas giants with limb darkening. **A real map, when given, replaces the procedural
  colour** (`MAP_FILES` in `assets/planets/maps.js` → loaded into `MAPS` before anything is built). Atmospheres (`ATMOS`:
  the Earth, Venus, Mars, Titan): a shell whose glow is the optical depth along the view ray from its closest approach
  (exp(−h/H) above the surface), coloured by the Sun's height there; plus haze over the surface's limb. Clouds: a
  shell (the Earth). Rings: a 1-D mipmapped texture across them (`RING_PROFILES`; Saturn's real divisions), lit from
  either face, the planet's shadow across them, their shadow on Saturn.
- **The Sun**: a disc bright enough to bloom (HDR ×14) and a glare sprite faded by how much of it is seen
  (`SOL.sunSeen`: the discs of the location's body and its planet over the Sun's — eclipses, sunrise over a limb).
- **The near scene's light** (`updateLights`): a directional Sun (× exposure × seen) and a hemisphere light from below
  in the planet's colour (`SHINE`) × how much of the sky it fills × how much of it is day.
- **The real maps** (`assets/planets/`; the user, 2026-12-13: "find them yourself"): from Solar System Scope
  (CC BY 4.0 — **credited in README.md, keep it there**): the Earth (day, night lights, clouds), the Moon, Mars,
  Mercury, Venus (its cloud tops), Jupiter, Saturn and the strip across its rings, Uranus, Neptune, the sky (Milky Way
  and stars, galactic coordinates). `MAP_FILES` (`assets/planets/maps.js`) names them per body and kind; a test holds
  the folder and the list to each other. **Two tiers** (`SPACE.loadMaps` / `near`): a `far` map (2k) of every body is
  always loaded; the preset's fine map (low: 4k, high: 8k — as published; Jupiter's and Saturn's "8k" are 4096 wide) is
  loaded only for the body the task force is at and let go when it leaves, by swapping the texture in the material's
  texture node (`MAPS[body].nodes[kind].value`; **the nodes are made when the material is, not inside its `Fn`**, which
  runs only when the shader is built). All fine maps at once would be over a gigabyte on the card. `CFG.maps` /
  `?maps=`: `full`, `far` (the tests: fine maps take seconds on SwiftShader), `off` (all procedural: the fallback still
  works and is tested). 4k copies are made by `tools/resize_maps.ps1` (the tests' Chromium draws them on a canvas: there
  is no image tool on the PC; unpack the maps first, pack them again after).
- **A map is some km a texel and the frame far finer**, so near a body fine noise is laid over it (`U.detail`, 1 for
  the location's body): on the colour, on the clouds' edge (`SKY.cloudDetail`), and the city lights are broken into
  grains. The night map's dark blue is taken off so only the lights glow.
- **Longitudes**: the Earth's and the Moon's maps have longitude 0 in the middle, as the body frame wants. The sky's
  map has its galactic longitude growing to the left and its south at the top (found by the Magellanic Clouds):
  `buildMilkyWay` samples it so. The ring strip runs from 69 600 to 141 300 km (`RING_MAP`, fitted to the B ring's
  edges, the Cassini division and the Encke gap). With the real sky the procedural star sprites stay (crisp points
  over a map that is soft at a screen's scale).
- **No maps found for the moons** (Io, Europa, Ganymede, Callisto, Titan, the small ones) nor Ceres / Vesta: they stay
  procedural. Public-domain USGS / NASA mosaics exist; the NASA hosts could not be reached from this PC and Wikimedia's
  search gave nothing usable (2026-12-13) — the user was told; add them to `MAP_FILES` if they turn up.
- **The maps are packed as scripts, not kept as pictures** (the user, 2026-12-13: Wallpaper Engine has no web server —
  will textures load from `file://`?). Checked: a page opened from a file under Chromium's ordinary rules **may not put
  an image file into a texture** (every map was refused by CORS; the wallpaper fell back to procedural planets and went
  on). It may load scripts. So each map is `assets/planets/<name>.js` = `MAPDATA('<name>', '<mime>', '<base64>')`
  (`tools/pack_maps.ps1`; `--unpack` gives the pictures back, e.g. for `tools/resize_maps.ps1`), asked for with a
  `<script>` tag (`SPACE.image`), and `MAPDATA` (`js/space.js`) makes a picture of the page's own from the bytes (a
  blob) — that one may go into a texture on WebGL 2 and WebGPU alike. One way of loading everywhere, also over http.
  Held by `tests/maps.spec.js` (the page and the showroom opened from the disk: the maps come, their pictures are
  readable, the console is clean) and `tools/filecheck.ps1` (the same with the 8k maps and on WebGPU). **Whether
  Wallpaper Engine's own browser is as strict is not known (it is not installed on this PC): the wallpaper must never
  need more than a strict browser gives.** Anything else read from a file later (a font, a sound, JSON) needs the same
  care: a script, or data inside one — never `fetch` / `XMLHttpRequest` / an image, a video or a font file used by the
  renderer. `MAP_V` (maps.js) is the packed maps' cache-buster. `.gitattributes` keeps git from converting or diffing them.
- The four heaviest 8k maps (the Moon, Mercury, Mars, the Earth's clouds) were saved again at JPEG quality 0.72: half
  the size, no difference seen from orbit. The folder is 75 MB packed.
- **The air's glow dies out towards the terminator over the ground**; the sunset's colour is only a thin band at the
  limb (it flooded the whole twilight side orange).

## Ships (`js/hull.js`, `js/ships.js`, `showroom.html`) — stage 2
- **The frigate is the bar** (the user, 2026-12-13: "style and detail are excellent"). It was built first, alone, as a
  concept; the rest followed it.
- **Three lines of hull, each a base to build versions on** (the user, 2026-12-13: "the new ships are beautiful, but do
  not make every ship like that — at least two more variants to base versions on; and I want the sizes to vary"):
  1. **The spine** (Earth's fleet): a faceted armoured citadel forward, an open lattice spine with tanks outside it,
     radiators round the axis, the reactor behind a shadow shield, a bell on the axis. Put together from sections
     (`secCitadel`, `secBow`, `secBands`, `secRailgun`, `secCells`, `secPorts`, `secHatches`, `secOddPlates`,
     `secStrakes`, `secBelt`, `secSpine`, `secTanks`, `secRadiators`, `secReactor`, `secDrive`, `secLamps`; `dockCollar`,
     `gondola`, `rcsBlock`, `hatch`): frigate, corvette, destroyer, and the auxiliaries on the same parts.
  2. **The slab** (`buildSlab(o)`, laid out from its length `L`): an armoured six-sided monohull with a wedge bow,
     nothing outside it — a keep amidships, a missile deck, two tall radiator blades above and below aft, a row of
     drives across the flat stern under armoured brows, guns along the flanks. The Covenant's guardship and monitor,
     Earth's cruiser.
  3. **The outrigger** (`buildOutrigger(o)`, from `L` and `pods`): a smooth body of revolution with a band of glass
     and a sensor ring round the nose, tanks strung in line aft, **no drive on the axis** — two or three pods on
     radiator pylons, each a small reactor and its bell. The Consortium's cutter and warden, Earth's scout.
  And **the haulers** (`buildHauler(o)`: bays of 54 m on a long spine): the tanker (tanks, a refuelling boom), the
  freighter and the lighter (containers — the user asked for one on the tanker's lines), the raiders' hulk (a freighter
  taken: gaps in the stacks, guns where boxes were, plates welded on). The raiders' skiff is the tug's hull with guns
  for arms (`buildTug(pal, true)`). **A new class is a call of one of these with other numbers, or a new composition of
  sections — not a new kind of code.**
- **The classes** (`SHIPS[key] = { name, who, build }`; lengths measured, triangles, draw calls):

  | who | class | m | tris | meshes | what tells it apart |
  |---|---|---|---|---|---|
  | Earth | flagship | 507 | 57 k | 20 | a spinning habitat wheel (the only weight aboard), an armoured dock hull with a flight deck and a hangar on its back, two gangways and two mooring arms a side, a crane; eight radiators, four drives, 33 mounts |
  | Earth | battleship | 463 | 29 k | 18 | the slab at its largest: five great triple turrets on its centre line (L mounts), cannon along the flanks (M), no missile deck |
  | Earth | cruiser | 353 | 25 k | 14 | the slab: a missile deck, cannon along the flanks (M) |
  | Earth | destroyer | 225 | 32 k | 34 | two railguns (above, below), six tanks, six radiators, three drives |
  | Earth | frigate | 152 | 19 k | 21 | one railgun, four tanks, four radiators |
  | Earth | corvette | 91 | 13 k | 19 | no railgun; two tanks abeam, two radiators: flat |
  | Earth | scout | 49 | 14 k | 11 | the outrigger at its smallest, two pods |
  | Earth | tender | 189 | 28 k | 9 | the repair ship: a workshop hull with doors in its flanks, a work deck of lashed-down spares, two cranes, work arms, welding drones |
  | Earth | tanker | 200 | 26 k | 7 | twelve tanks in two banks, a boom |
  | Earth | miner | 216 | 30 k | 12 | a capture cage with four jaws at the bow, the crusher's drum behind it, sealed ore pods, a smelter and a centrifuge on top, a gantry crane |
  | Earth | tug | 47 | 10 k | 3 | four grapple arms, a drive too big for it |
  | Earth | shuttle | 24 | 8 k | 5 | a glazed nose, two small drives |
  | Earth | drone | 7 | 4 k | 3 | a dish, two panels |
  | civil | freighter / lighter | 254 / 146 | 22 k / 13 k | 9 | containers in three bays / one |
  | raiders | hulk / skiff | 200 / 45 | 21 k / 13 k | 9 / 5 | rust, red, guns bolted on, home-made fittings (`juryRig`) |
  | Consortium | warden / cutter | 197 / 72 | 19 k / 14 k | 21 / 11 | white and teal, smooth, three pods / two |
  | Covenant | monitor / guardship | 269 / 116 | 24 k / 14 k | 16 / 9 | bronze slabs, four drives / two; the monitor two siege railguns (L) |

  (meshes = draw calls of the main pass: turrets are instanced, two a kind of weapon.)
- **Weapons stand on mounts of three sizes** (the user, 2026-12-13, settling what "refit levels" are): `B.spot(frame,
  'S' | 'M' | 'L', kind, big)` makes a mount; **a mount takes any weapon of its size, and that is the refit that
  shows** (`FITS`, `WEAPONS`): S — `pdc` (twin point-defence guns), `rack` (a light missile rack); M — `gun` (twin
  cannon), `launcher` (eight cells that lift); L — `heavy` (a battleship's triple turret), `siege` (a turreted
  railgun). **What is built into the hull is never swapped** — a railgun, the missile cells (`secRailgun`, `secCells`):
  those are *improved* (more reach, more harm), and so are drives and the rest; **none of that changes the model**.
  The barbette (`barbette(P, size)`) is the hull's, the same for every weapon of the size. `ship.mounts`,
  `ship.refit(i, kind)`, `ship.refitAll()`, `ship.fit()`; the showroom's REFIT button and `?refit=1`. A weapon turns
  at its own pace (`slew`: an L one slowly). A battleship's main battery is an L mount made larger with the ship (`big`).
  **Turrets are drawn as instances**: one `InstancedMesh` for the houses and one for the guns of each kind of weapon
  on a ship (`arm` / `place` in `shipEnd`) — the flagship's 33 turrets are four draws, not 66. `ship.dispose()` lets
  everything go, the parts of weapons not fitted too.
- **The battleship** (the user: "one more class — battleships, with big turrets of longer reach and more harm") is
  the slab with `main` (L mounts on plinths on its back and belly) and `flank: 'M'`. The monitor carries two siege guns.
- **The flagship is its second design** (the user: "a few more guns to defend it, and a sturdier structure, not of
  these beams; a hangar / landing deck on the hull, a dock for large ships by a side gangway"): the lattice keel and
  the gantry berths are gone — an armoured dock hull, an armoured keel, an armoured neck to the reactor; `gangway`,
  `mooringArm`, `bigDoor`, `addCrane` (a box boom: also the repair ship's). **A main structure is plated hull, not
  lattice**; lattice is for booms, cranes' rails and the spine of the small auxiliaries.
- **The raiders build nothing** (the user: "they have no money for ships of their own, so they rebuild abandoned and
  captured ones; add details that look home-made, done by no professional"): two hulls is right. `juryRig`: slat
  armour on stand-offs not quite straight, drums strapped on, a crooked three-pole mast with a searchlight, slung
  cables, stripes daubed by hand; gun plates not quite level on unequal braces, radiators patched with odd plate, a
  cannon off some other ship under the hulk's bow.
- **Nothing lies loose** (the user, of the repair ship's deck: "the cargo looks comical because it is not made
  fast"): stores on a deck stand in racks of posts with clamp bars and straps down to pads (`lash`), reels on axle
  stands, bottles in a cage, a bell in a clamp ring; the deck is studded with tie-down points; the flagship's
  tractors are chained. The same goes for anything put on a deck later.
- **A thruster is black inside** (the user): its bore and bottom are painted black (`rcsBlock`), so no light shows in it.
- **The miner is its second design** (the user, 2026-12-13, of the first — cutter booms and open hoppers heaped with rock:
  "few details, and the open baskets of minerals look odd"). **Nothing loose is carried in the open**: rock goes into
  the cage, through the crusher, along closed conveyor tubes to the works, into sealed pods. An auxiliary gets as
  much detail as a warship: what it does must show in working parts (the drum and the centrifuge turn; vents glow —
  `P.hot`), not in a simpler model.
- **Palettes**: `FLEET_PAL` (Earth), `RAIDER_PAL`, `CONSORTIUM_PAL`, `COVENANT_PAL` — a faction's is laid over Earth's;
  a builder reads the palette, never a bare hex (paint schemes come in stage 8).
- **The kit** (`HULL`, the idea of Pit Wall's `KIT`): one writer of geometry — `open`, parts (`face`, `box`, `wedge`,
  `cyl`, `lathe`, `tank`, `ring`, `beam`, `truss`, `loft` + `side` / `span` for placing things on a lofted hull's flats),
  `at(matrix, fn)` nesting frames (`m4` a place and turns, `sc` a place and a size: a section reused at another scale —
  `HULL.K` keeps a face's metres right), `mesh(material)`. Every vertex carries its colour and `aKit` = (u, v, kind,
  par): the face's own metres and what it is made of (`HK`: paint, metal, dark, radiator, glow, foil, mark, glass,
  nozzle). **Every part along x is written from its low x to its high x** (that turns its faces outward; a test holds
  every part to it). No `Math.random`: `HULL.rnd` is seeded, so a ship is the same at every start.
- **One material** (`hullMaterial(U)`, a `MeshStandardNodeMaterial`): plating seams and each sheet's shade from the face's
  metres (sheets 6.4 × 2.9 m, rows shifted by chance — staggered rows read as brickwork; the seam a pixel wide at least
  and gone when sheets are smaller than pixels), foil's crinkle, a radiator's ribs, and the glows — windows and lamps
  (`U.lights`), radiators by the heat they shed (`U.heat`, hotter at the root: `par`), the nozzle's throat (`U.drive`).
  No textures: sharp at any distance. A ship has its own uniforms (`hullUniforms`).
- **A ship in the making** (`shipBegin` → `B`, the sections, `shipEnd`): `B.spot(m, k)` a turret's place (a frame with
  +Y out of the hull; `k` a smaller mount on a small hull), `B.dishAt(m)`, `B.lamp(…)`, `B.dyn.push({ make, tick })` a
  class's own moving part (the flagship's wheel and crane). `shipEnd` writes the barbettes, closes the hull into one
  mesh, makes the turrets (two shared geometries), dishes, lamps and plumes, **measures the length and the radius
  from the geometry**, and gives `tick`.
- **A ship's frame: +X the bow, +Y up, +Z starboard, metres.** `buildShip(key, pal)` → `{ key, name, group, U, len, R,
  turrets, dishes, lamps, plumes, tris, meshes, tick(dt, st) }`; `st = { drive, alert, T }`. `tick` eases the drive
  (the nozzle lights at once, the radiators warm in seconds and cool slowly), sweeps the turrets and the dishes at a
  limited rate (never a jump), turns what a class turns, blinks the strobes.
- Radiators are **rectangles of hinged sections** (swept ones read as a rocket's fins). The plume (`plumeMesh`) is two
  nested additive cones, thin (the first flooded the frame with bloom).
- **The showroom** (`showroom.html`, `js/showroom.js`): one ship, a hard Sun with its shadows (and a studio fill on a
  button), buttons by side for every class, views, the drive, the alert, the spin, and **LINE-UP** (`?lineup=1`, or
  `=earth` / `civil` / `raiders` / `consortium` / `covenant`): every class side by side to one scale, bows in line.
  `?s= ?az= ?el= ?d= ?look=x,y,z ?drive=1 ?alert=1 ?fill=1 ?sun=az,el ?t=`. The harness boots it with
  `boot({ page: 'showroom.html' })`. Sheets: `-g model` (the frigate close up), `-g fleet` (every class from two
  sides), `-g lineup`.
- **In the wallpaper**: the group (see "The group"); `?ship=<class>` is a group of that one ship (`&drive=1`: drives lit in orbit).
- To settle later with the game: which classes get which mounts as the game's balance wants; a docked escort at the
  flagship's gangways, shuttles on its deck; hull numbers and names (stage 8).

## Transfers (`js/nav.js`) — stage 3
- **The navigator owns where the group is and the game's date** (`NAV.ms`: real time in orbit, days a second on a
  transfer). `NAV.update(dt)` gives `NAV.at` = `{ pos (heliocentric km), fwd, up, right (the group's frame), head (where
  the bows should point), body (the one nearby), r, loc }` to the far scene (`SPACE.update(ms, at)`), the cameras
  (`CAM.frame`) and the fleet. No drawing in it; it can be asked about any date (`SOL.posAt`, `SOL.orbit(loc, ms)`: the
  astronomy moves nothing).
- **A torch ship's transfer**: a burn all the way, a flip at the midpoint, a burn the other way. At `NAV.accel`
  (0.3 m/s², 0.03 g: what the slowest ship holds for weeks) over d metres it takes Tg = 2·√(d/a): 20 h to the Moon,
  two to four weeks to Mars, three months to Neptune — **the days the route map shows, true to the flight**.
- **On the screen it takes minutes** (`dur` 80–300 s by the distance's logarithm, × `NAV.pace`): the distance flown is
  x = d/2·ξⁿ in the first half (ξ the share of the burn's screen time, n 4.5–6.5 by how far the midpoint is from the
  orbit) and its mirror in the second; the date follows from the physics (t = √(2x/a)). So the planet falls away at a
  pace the eye follows, the weeks between are passed in a minute or two, and the arrival is slow again. (A planet near
  at hand is seen to turn faster as the date speeds up: that is the time-lapse, and right.)
- **The path** (`pathAt(tr, x, ms)`) hangs between the two places as they move — each end rides with its own body, so
  the group leaves at rest beside one and arrives at rest beside the other. A straight line, with two corrections:
  1. **It never goes through the body at either end.** If the target lies below the horizon the group leaves *level*
     (along the horizon, towards the target: `E.f`) and pitches over to the line once clear (bent in over `E.x0`, four
     orbit radii); the same, mirrored, when it arrives from behind the planet it is going to. (The first design left
     along the orbit's track and turned to the target: with the target astern and below, the turn came back through
     the planet.)
  2. **Wherever the line would pass through the Sun, a planet or its rings it is pushed aside** (`near` walks the path
     in short legs, each in the body's own frame — the body moves too — and takes the worst miss of each; `clear` adds
     pushes, `tr.bumps`, a few rounds). A push has no part towards the body at an end it reaches (it would press the
     path into it) and is nothing at the ends themselves. Held by `tests/nav.spec.js`: every pair of places on several
     dates — no path inside a planet, the Sun's 0.08 AU or the rings; both ends joined to their orbits.
- **The group's frame** (LOCAL) is its orbit's while it circles a body and on a transfer **turns slowly** from the one
  orbit's to the other's (a slerp over the whole transfer's screen time): the formation never swings. **The ships
  turn, each about her own middle** (see "The group"). `head` is the path's tangent on the way (astern first while
  braking) and the orbit's track otherwise.
- **Phases**: `orbit` · `align` (the plan is made for the moment the burn starts — `go()` asks the fleet how long the
  slowest ship needs for the turn — and the ships turn to where the path leaves) · `burn1` · `flip` (drives out; waits
  for the fleet's word, `FLEET.aligned()`) · `burn2` · `arrive` (drives out, back along the track) · `orbit`.
- **Places** (`LOCATIONS`, js/sol.js): an orbit round a body (as stage 1), or **a place of its own**: `sun: { a, L0,
  inc }` a circle round the Sun (the belt's claim), `lead: 'jupiter', deg: 60` a point that far ahead of a planet (the
  Trojans). `set`: what stands there (see "Places"). Twenty-five places.
- **Stage 3 has no game yet, so the group tours** (`NAV.tour`, the property `tour`, `?tour=0`): after `NAV.stay` s in
  orbit it leaves for a place drawn at random, known half a stay ahead (`NAV.next`: the map names it). `?to=mars`
  leaves at once; `jumpTo(loc)` (the property `location`, the tests) puts the group somewhere with no transfer. Stage 4's
  mission board takes this over.
- **Found on the way: `SKY.expo` was never set** (stage 1: the assignment stood at the end of a comment). The planets
  were drawn at full exposure everywhere while the ships were dimmed by it. Set now: Jupiter × 0.74, Saturn × 0.67,
  Neptune × 0.54 against stage 1's sheets — **the user was told; if the old brightness is wanted, it is the exponent in
  `SPACE.update` (0.18)**.

## The group (`js/fleet.js`) — stage 3
- **Six ships by default** (`GROUP`, `?group=flagship,frigate,…`; stage 4 makes it the game's): flagship, destroyer, two
  frigates, corvette, tanker — each at her slot in LOCAL (`FLEET.SLOTS`, her middle; 350–660 m from the flagship). **No
  ship lies along the line of thrust behind another** (150 m across it at least: a plume is half a kilometre long) and
  each has room to turn end for end. The formation is tight for the look: escorts a kilometre off were specks.
- **Newtonian, and seen to be.** A ship turns about her own middle on her reaction jets: they fire to start the turn
  and again, the other way, to stop it; between the two she coasts round. **How fast she may turn is set by her
  length** — the crew at her ends must bear it, ω²·L/2 ≤ 2.5 m/s² — so a corvette goes end for end in 20 s, a frigate
  in 25, the flagship in 45; the flip is a set piece of most of a minute, each ship starting a moment apart and
  turning about her own axis. The rate she aims for is the one she can still stop from (`√(2·a·θ)`), gentle over the
  last of it (no hunting about the mark).
- **The drive** lights only when she points where the burn wants her, a moment after her neighbours, is kept while the
  path bends under her, and is out before she turns (`pend`: told to turn, drive not yet out).
- **The jets** are one instanced mesh for the whole group (`FLEET.jets`): a cone of cold gas at every nozzle that
  fires — those whose push turns her the way she is being turned (`tq`: each nozzle's torque about her middle; the
  blocks are recorded as the hull is written, `S.rcs`, five nozzles a block). In orbit a ship now and then rolls
  slowly (an even heat on her skin).
- **The Sun's shadow map is one for the scene**, fitted every frame to what the camera's shot is of (`CAM.focus` →
  `updateLights`): a ship outside it is lit without shadows (far off, or out of the frame). Its bias follows its texel.
- **A drive's plume carries nothing of its size in its shader** (its uv says how far along it a point is): every
  drive of every ship is the same two programs — a ship that comes later, moored at a station, makes no shader.

## Places: what stands beside the group (`js/sets.js`, `js/stations.js`) — stage 3
- **A set is built when the group is bound for its place and let go when it has left** (`SETS.at`, `clear`: a
  wallpaper runs for days). It hangs in the near scene in the place's frame and **stays behind when the group leaves**
  (`SETS.update`: where the place is, seen from the group) — a station falls astern as the drives light and grows
  ahead on the way in; past `SETS.FAR` it is hidden. What is at the other end is built at the flip.
- **`rocks`** (the belt's claim): a worked asteroid 1.7 km through some kilometres off, five of a few hundred metres,
  a cloud of rubble; all turning slowly; three strobes mark the claim. A rock is a sphere pushed out and in by noise
  and craters in JS (`rockShape` → `rockGeo`, normals from the surface beside each vertex), **two materials for every rock
  there will ever be** (`rockMaterial`, `ROCKMAT`: the rubble's, instanced, and a great rock's with the grain of its
  surface worked into the light), made once, never let go (`userData.keep`: the disposers pass them by) and drawn
  under the splash — a like material made anew is not sure to come out as the same program (three numbers a shader's
  uniforms as it meets them), and the rule is that no shader is made after the start.
- **The built things** (`STATIONS[key] = { name, who, build }`, js/stations.js) are written with the ships' kit and
  returned as a ship is (`setEnd` = `shipEnd` + `kids`: real ships moored to it by `moorKid`, ticked and let go with
  it; `heat`: how warm its radiators run). **Of every size (the user: "more kinds, different sizes, up to huge ones of
  several kilometres")**:

  | key | where | who | size | what tells it apart |
  |---|---|---|---|---|
  | `relay` | Neptune | Earth | 160 m | nobody aboard: a small hull, a mast with three great dishes |
  | `outpost` / `vigil` | Uranus / Mercury | Earth / Covenant | 250 m | a trunk, one small wheel, two wings; a corvette / a guardship at its berth (one builder, two palettes) |
  | `depot` | Europa | Consortium | 540 m | three banks of great tanks on a spine, fuelling booms, a tanker alongside |
  | `hold` | Venus | Covenant | 700 m | a keep of bronze slabs, siege guns, a drum round its waist, two bastions, the zone's red lights on booms |
  | `works` | Ceres | Consortium | 850 m | a ring of jaws with a rock in its grip, three furnaces, great hot radiators, rings of ore pods |
  | `yard` | Earth | Earth | 920 m | a trunk, two wheels turning against each other, solar wings, a building dock with a frigate in it |
  | `den` | the Trojans | raiders | 900 m | a rock and what they bolted to it: a terrace of old tanks, a reactor on a mast, a boom with a hulk alongside, pads, guns on plates |
  | `port` | the Moon | civil | 1.4 km | two great wheels, a terminal drum banded with glass, a spire of eighteen berths with haulers on them, racks of cargo |
  | `ring` | Earth | Earth | 2.1 km across | **a city that turns**: a rim a kilometre out (a turn in 63 s: full weight), the spindle with docks, wings, tanks |
  | `watch` | Titan | Covenant | 2.7 km | the Covenant's seat: an armoured drum 660 m through that turns whole between two keeps |
  | `anchorage` | Mars | Earth | 3.5 km | three trunks end to end, four wheels, eight wings, berths, two building docks side by side, a battleship in one |

  **A new station is the common parts with other numbers, or one new part**: `stTrunk` (an armoured trunk with its
  bands, plates, windows, thrusters, guns), `stTower`, `habWheel` (R, segments, width, thickness, period), `solarWing`,
  `stTanks`, `stAft` (the reactor), `stBerths`, `stDock` (the cage of box girders with its cranes). On the low preset
  the largest moor fewer ships. A set stands off the group by its own size (`SETS.DIR`).
- **Spin is the only weight** here too: every wheel's period is chosen for its radius (ω²R: 0.4–1 g on the rim), and
  what does not turn (docks, wings, tanks) is weightless.
- The showroom shows them (`?s=yard`). `tests/fleet.spec.js`: each is built at its place, clear of the formation, a
  subject for the cameras, and let go (nothing piles up); a station falls astern and comes up ahead.
- **Measured on the UHD 770 PC** (the Browser pane, WebGPU, the low preset, 1024 × 768, 2026-12-14): the group of six
  over the Earth — GPU 7.7 ms a frame (0.38 M triangles); the heaviest place, the anchorage with the group — GPU 11 ms,
  p95 14 (1.04 M triangles, 250 draw calls). The start at the anchorage takes about 15 s (the maps, the group, the
  station, every shader). Not measured: 1080p and above on either PC, Wallpaper Engine itself.
- Not done, to look at with the user: the den's structures are small against its rock; the Covenant's two are plain at
  a distance (slabs); nothing moves between a station and the group yet (stage 5: boats, docking).

### Stations are modular (the user, 2026-12-14) — this replaces the fixed drawings described above
The user, of the first eleven: "is there any variety among the stations? if not, cut them into modules and build from
those; and I saw no defence module". There was none — each was one drawing. Now:
- **`buildStation(recipe)`** (js/stations.js) lays modules end to end along +X; **`stationPlan(type, seed)`** writes the
  recipe from a seeded stream: which modules, how many, how large, **in what order** — inside what a type must have (a
  yard always ends in a dock, a port in its spire; anything with a crew carries a defence module). **The same type from
  another seed is another station**; a place names its seed (`SETS.SEED`). Showroom: `?s=yard&seed=3`, the VARIANT button.
- **Modules** (`MOD[name] = { len, make, def }`): `aft` (the reactor), `tanks`, `power` (radiators), `hab` (decks, the
  tower), `wheel` (one or a pair), `solar`, `berths` (with the ships that lie at them; `boom`: fuelling booms), `dock`,
  `docks2`, `spire`, `mast`, `cargo`, `terminal`, `greatring`; the Consortium's `pods`, `furnaces`, `jaws`; the
  Covenant's `blades`, `keep`, `waistdrum`, `bastions`, `prow`, `greatdrum`. Three trunk styles: `armour` (`stTrunk`),
  `smooth` (`smTrunk`, the Consortium), `slab` (the Covenant: its modules are written for one keep and made larger or
  smaller whole, `c.k`).
- **Defence modules**: `battery` (an armoured drum thicker than the trunk, a great turret on a plinth to each side —
  L on a large station, M on a small — lesser guns and missile cells between), `cells` (a drum of missile hatches),
  the Covenant's `keep` and `bastions` (siege guns on plinths). Every station but the unmanned relay has one or more
  (`S.defence`). And **gun platforms** (`buildPlatform`): 88 m armoured blocks with a great turret, standing off a
  station by themselves (`plan.plats`: 1–4; js/sets.js places them above and below it).
- Types and sizes now: relay 190–270 m · outpost 410–440 · vigil 350–400 · depot 570–660 · works 0.8–1.1 km · hold
  0.9–1.1 km · yard 1.3–1.5 km · port 1.45–1.6 km · ring 2.5 km (its rim 1.8–2.2 km across) · anchorage 3.4–3.5 km ·
  watch 3.6–4.2 km.
- **Rocks built on** (`js/bases.js`, `buildRockBase(basePlan(type, seed))`): the raiders' `den` (a rock of 0.8 km) and
  `lair` (0.5 km, at Mars's Trojans), the Consortium's `mine` (1.1 km: the belt claim's worked asteroid, rubble round
  it). The user, of the first den: "the buildings are small and the rock runs over them — more of them, lifted clear,
  and a large quarry (not on every base)". So **everything stands on a deck on legs** (`site`: the deck is put above
  the highest ground under its whole footprint, each leg as long as its own place needs — the ground is felt in the
  rock's own proportions, `SQ`), sites are dealt to places spread over the rock (habitats, a reactor mast, a boom with
  a ship alongside, pads, stores under a crane, guns on plates: 18–20 on the den), and **the quarry** is cut into the
  rock's own shape (`rockShape` `pits`: a floor and benches with sloped faces; cut rock is paler — the geometry's
  `color`, read by the rocks' material) with lights along every bench, drill rigs, a bucket-wheel excavator, a bridge
  crane across it, a closed conveyor up to the works on its rim. The den (most seeds) and the mine have one; the lair none.
- Held by `tests/fleet.spec.js`: seeds give different stations and the same seed the same; every crewed type carries a
  defence module; platforms stand clear of the station and the formation; on a rock base next to nothing is below the
  ground but the legs' feet, the den has a quarry and more sites than the lair.

## The game (`js/sim.js`, `js/ui.js`) — stage 4
- **`SIM` is rules over a plain state** (`SIM.S`: what the save writes) — nothing of the screen in it, so the time away
  is played through in a blink and the tests run it without a frame. Its own seeded stream (`SIM.rnd`, carried in the
  save). `SIM.on` (`?sim=0`: no game — the group tours as in stage 3, or stays with `?tour=0`; the tests' default).
- **The budget is allotted, never earned** (the user: "budget", never "money"): `GRANT` 60 an hour from the command,
  plus each mission's grant; spent on resupply (`bill()`: what filling the tanks, magazines and spares costs; never
  overdrawn — a poor group is filled in part). Other books: reaction mass (a transfer takes `burn(au)` % of the
  tanks: 4 to the Moon, ~11 to Mars, ~17 to Neptune), munitions, spares, ore, a rating, standing with the Consortium
  and the Covenant.
- **The board**: eight offers (`offer`, `fill`): a kind, a place of the sort its work wants (`KINDS[k].where`: by the
  place's set), the grant (by distance, risk and kind), the risk, the minutes on station, how long the offer stands.
  Always one resupply, two of any other kind at most. Kinds: mining run, resupply, patrol, convoy escort, inspection,
  strike (the raiders' rocks), border watch (the Covenant's stations).
- **Local and distant** (the user, 2026-12-14: split the board, and make it about 70–80 % local): an offer is *local*
  when the flight takes under three days (`LOCAL_DAYS`: here, or the same planet's family) — the board (eight offers)
  holds one resupply at the nearest station, `DISTANT` two offers of days away and the rest local, wherever the group
  is; after a long trip what is now far beyond that share goes. The interface shows the two under their own heads.
  Kinds added so that there is local work at any place: survey, live-fire drill, blockade; patrol and inspection at stations too.
- **Taken** (`take`): off the board, reaction mass spent, `NAV.go` — the job is `transit`, then `work` for its minutes on
  station (**stage 5 puts the work on the screen**), then `finish` books it and the board is filled again.
- **The XO** (`S.xo`, on by default — this is a wallpaper; the property `xo`, the button): lets an offer lie `XO_WAIT`
  22 s, then takes the one that grants most for its time (`choose`); resupplies first when the tanks, magazines or
  spares are low, or when nothing else can be reached.
- **The save** (`SAVE`): one slot in `localStorage` (`eftf.save`), written every half minute and on every event; the
  group's place and the game's date come back with it, a job in hand is found on station. `SAVE.code()` / `load()` carry
  it elsewhere (no interface for that yet). A save of another version is not read.
- **Away** (`SIM.away(sec)`): at the start the time since the save was last written is played through at the XO's
  pace (a mission in nine minutes, the grant accruing), capped at twelve hours; the card "WHILE YOU WERE AWAY" tells it
  once. With the XO off the group holds its station and only the grant accrues.
- **The interface** (`UI`, DOM over the picture; the property `interface`, `?ui=0`): the books along the top, the job
  in hand and the board down the right (TAKE on a card; XO on / off), the last lines of the log, the card for the time
  away. Buttons only. In Wallpaper Engine it dims when the pointer has been still for 25 s. American English, plain.
- `tests/sim.spec.js` holds all of it. Sheets: `-g game` (the page itself photographed: the interface is DOM).
- **A line comment that ends a line must not be followed by code on that line** — twice now an assignment was
  swallowed by the comment before it (`SKY.expo`, stage 1; `FLEET.force`, stage 4).
- To settle with the user: the numbers (grants, costs, how fast the budget grows); what the budget buys (stage 7);
  import / export of a save in the interface; whether offers should also come from the Consortium and the Covenant
  by standing.

## The route map (`js/chart.js`) — stage 3
- A 2-D canvas in a corner (`#chart`; the property `routemap`, `?map=0`), drawn four times a second: looking down on
  the ecliptic, the orbits, the bodies on the game's date, **the trajectory as it will be flown** (each point on the
  date the group is there, so the line ends where the target *will be*), the flown part solid, the rest dashed, the
  group an arrow. On a trip inside one planet's family (the Earth to the Moon) the chart is that planet's.
  Under it: the day of the flight of its days (hours for a short hop), the distance to go, the speed, 0.03 g, the date.
  In orbit: the Sun's chart, the place's name, where next and when.
- Words in American English, plain (the interface's rule). `TASK FORCE 7` is a placeholder until the game names it.

## Cameras (`js/camera.js`)
- The near scene (ships, 1 unit = 1 m) hangs in `LOCAL`, the group's own frame (js/nav.js: +X the way it goes, +Y up
  away from the body). The far camera (`SPACE.cam`) shares the near camera's turn and field of view every frame.
- **`cine`** (default): **a shot has a subject and a background.** The subject (`CAM.subjects()`): one ship, the whole
  group, what stands at the place, or the whole scene (group and station) — the camera stands off it by its size
  (`fill`), set off the frame's middle. The background says which way it looks, drawn by weight among what makes sense:
  `planet` (close: the limb low across the frame, over the night side towards the lit limb; far: the whole disc, the
  field narrowed to it, its pole up), `sun` (over the limb in orbit; anywhere else simply sunward), `body` (a
  neighbour bigger than 0.15°, or where the group is bound), `stars`, `ahead`. Each drifts slowly; a short fade between
  shots. A camera's place is tried until it is in no hull and none stands between it and its subject (`free`); the
  near plane goes as far out as the nearest hull lets it (`clip`).
- **The navigator's phases cut to shots of their own** (`watch`): leaving — the group against the planet it falls away
  from; the flip — the whole group; the last half minute of the braking burn — the place ahead growing.
- `?shot=` fixes the background, `?sub=scene|set|group|<class>` the subject, `?shotlen=` the length (sheets, tests).
- **`iso`**: the siblings' orthographic view of the whole group — and of the station with it, where there is one
  (static / orbit / drift, `?iso=`, `?az=`); the far camera tilts further down when a far-off planet would fall out of
  the frame.

## Stack & layout
- The siblings' stack: plain JS, `'use strict'` classic scripts sharing **global** scope (no modules; top-level names
  unique across files), no build step. three.js **r187** vendored as `js/three.min.js` (Motherbase's bundle: `three/webgpu`
  + `THREE.TSL` + `THREE.bloom` + `THREE.ClusteredLighting`; rebuilt by `tools/build_three.ps1`; never edit it).
  `WebGPURenderer` + TSL node materials, WebGL 2 as the fallback backend (`?gl=webgl2`).
- **Colour management is on** (as Pit Wall, unlike Motherbase / Carrier): colours are sRGB hex, lit in linear light,
  ACES at the end (`renderer.toneMapping`; `?tm=agx|neutral`, `?exp=`), light intensities physical (no × π). A shader
  returns linear light; a colour texture is `SRGBColorSpace`, a data one (clouds) `NoColorSpace`.
- **Two passes** (`PIPE` in `js/main.js`): the far scene (km) and the near scene (m), each a `pass()`; the near one laid
  over the far one by its alpha (both clear to transparent black), then bloom (threshold 1.6) times the cut fade; three's
  output transform (ACES, sRGB) after it. **The canvas has no multisampling and no depth** — each pass multisamples
  itself (`CFG.samples`). **Shaders are warmed one pass after the other** (two `compileAsync` at once break three's state and,
  on WebGPU, left the pipeline invalid).
- Load order: `core → sol → maps → planets → space → hull → ships → sets → stations → bases → nav → sim → fleet → camera → chart → ui → main` (the showroom: `core → sol → maps → planets → hull → ships → sets → stations → bases → showroom`).

| File | Contents |
|---|---|
| `js/core.js` | utils (`V3`, `rand`, `clamp`, `lerp`, `smoothstep`, `seeded`…), `CFG`, the quality presets (`gpuName`, `weakGPU`, `CFG.low` / `samples` / `dpr` / `stars`, `CFG.perf`), canvas textures `TEX` (glow, glare) |
| `js/sol.js` | `AU`, `KEPLER`, `BODIES` (radius, flattening, pole, spin, moon orbits, GM, rings, atmosphere), `LOCATIONS` (orbits, places of their own, their sets), vector helpers (`vsub`, `vnorm`…), `eqDir`, `SOL` (`update(ms)`, `posAt(k, ms)`, `pos`, `axes`, `orbit(loc, ms)`, `adrift`, `sunSeen`), `discOverlap` |
| `assets/planets/maps.js` | `MAP_V`, `MAP_FILES`: the real maps by body and kind (far / low / high); beside it the maps themselves, each packed as `<name>.jpg.js` / `.png.js` |
| `js/planets.js` | `SKY` uniforms, `surface` (procedural surfaces), `bodyMaterial`, `cloudMaterial`, `ATMOS` + `atmosMaterial`, `RING_PROFILES` / `ringData` / `ringMaterial`, `sunMaterial`, `GAL`, `buildStars`, `milkyWay` / `buildMilkyWay` |
| `js/space.js` | `SQUEEZE_K`, `FAR_PLANE`, `SKY_R`, `squeeze`, `MAPS`, `DOTS`, `SHINE`, `MAP_WAIT` / `MAPDATA` (a packed map's script calls it), `SPACE` (`image`, `loadMap`, `loadMaps`, `near`, `swapBack`, `build`, `makeBody`, `setBody` / `setLocation` → a promise, `update(ms, at)`, `dirTo`) |
| `js/hull.js` | `HK`, `HULL` (the geometry kit), `hullUniforms`, `hullMaterial`, `plumeMesh` |
| `js/ships.js` | the palettes, `MOUNTS` / `barbette` / `WEAPONS` / `FITS`, `rcsBlock`, `hatch`, `shipBegin` / `shipEnd`, the sections (`sec…`), `juryRig`, `addCrane`, `bigDoor`, `gangway`, `mooringArm`, the builders (`buildFrigate`, `buildCorvette`, `buildDestroyer`, `buildHauler`, `buildTug`, `buildMiner`, `buildShuttle`, `buildDrone`, `buildFlagship`, `buildTender`, `buildSlab`, `buildOutrigger`), `SHIPS`, `buildShip` |
| `js/sets.js` | `vnoise`, `rockShape` / `rockAt` / `rockGeo` / `rockMaterial`, `SETS` (`init`, `at(loc)`, `rocks`, `add`, `spin`, `clear`, `update`, `subjects`) |
| `js/stations.js` | the parts (`habWheel`, `solarWing`, `stTrunk`, `smTrunk`, `stTower`, `stTanks`, `stAft`, `stDock`, `fuelBoom`, `moorKid`, `setEnd`), `MOD` (the modules), `buildStation`, `stationPlan`, `buildPlatform`, `STATIONS` |
| `js/bases.js` | `basePlan`, `buildRockBase` (`site`, the sites, the quarry) |
| `js/nav.js` | `NAV`: the date, the place, the transfer (`init`, `jump`, `go`, `plan`, `end`, `anchor`, `pathAt`, `when`, `near`, `clear`, `update`, `frame`, `pick`) |
| `js/sim.js` | `SIM`: the game's state and rules (`KINDS`, `offer`, `fill`, `take`, `choose`, `finish`, `away`, `update`), `SAVE` |
| `js/ui.js` | `UI`: the books, the board, the job, the card for the time away |
| `js/fleet.js` | `FLEET`: the group in formation (`init`, `add`, `pose`, `order`, `reset`, `aligned`, `turnTime`, `update`, `draw`, `subjects`) |
| `js/chart.js` | `CHART`: the route map (`init`, `show`, `size`, `tick`, `orbit`, `line`, `draw`) |
| `js/showroom.js`, `showroom.html` | `SHOW`: one ship — or a station — in the light of space, buttons and URL parameters |
| `js/camera.js` | `LOCAL`, `CAM` (`init`, `resize`, `setMode`, `frame`, `subjects`, `all`, `update`, `cine` / `watch` / `cue` / `next` / `look` / `aim` / `free` / `clip` / `dist`, `iso` / `isoTilt`, `place`, `local`, `focus`) |
| `js/main.js` | URL parameters, `GROUP`, WE properties, `init`, `jumpTo`, `buildProbe` (`?probe=1`: a grey test hull in place of the group), `warm` / `settle`, `PIPE` (`initPipeline`, `updatePipeline`, `renderFrame`), `updateLights`, `frame`, `step`, `VSYNC`, `RES`, `AUTOQ`, `PERF` / `GPU` / `perfFlags` / `perfReport`, `PERFUI` |
| `project.json` | Wallpaper Engine: title, properties (`applyUserProperties` in main.js reads each) |
| `tests/`, `tools/test.ps1` | Playwright in Docker (SwiftShader, WebGL 2 backend); `tools/preview.spec.js` renders the review sheets |

### What comes from Pit Wall (`../pit-wall/js/main.js`, `core.js`; keep it in step when it is improved there)
- **Quality** (`CFG.quality`: `auto` / `low` / `high`; `js/core.js`): `low` = no multisampling (in Pit Wall it was more
  than half of every frame), pixel ratio ≤ 1.25, coarser spheres, fewer stars, one octave less of noise. `auto`: the
  card's name decides first (`gpuName`, `weakGPU`: Intel UHD / HD / Iris, AMD's built-in Radeon, a telephone's: low); a
  card it does not know starts on high and is measured a minute in (`AUTOQ`) — too slow, and it is low from then on
  (`eftf.autoq`, by the card's name). The presets build the sky and the spheres, so a change loads the page again;
  Wallpaper Engine gives its properties once, so the choice is kept in `eftf.quality` and read at the start.
- **`VSYNC`**: the frame limit — Wallpaper Engine's own, else 60 (`?fps=`, 0: none); in a browser a whole number of the
  screen's frames when that is near the limit, so frames stay even.
- **`RES`**: the picture's resolution follows the frame rate (the median frame of a second; `?res=0.7` fixes it).
- **`warm` + `settle`**: every shader before the splash goes — hidden things shown, empty instanced meshes given one,
  frustum culling off while it compiles, the passes one after the other, then a whole frame drawn (the bloom and the
  output are only made by drawing), then four frames more each waited for by the card (WebGPU). `tests/boot.spec.js`
  holds it: **no shader is made after the start**. A new thing that appears later (a ship, an effect) must exist,
  hidden, at the warm-up.
- **`perfReport(sec)`**, `perfFlags({ gputime: true | bloom: false })`, **`?perf=60`** (the numbers on the screen).
- Not taken (yet): the lens's blur (`LENS`: far background out of focus — to try with the ships, stage 2), cascaded
  shadows (`CSMShadowNode`: the ships will want a shadow map of their own instead), the television wipe between places
  (`WIPE`: a candidate for the cut into a transfer, stage 3), the save's transfer by file / QR (`SAVEIO`, stage 4),
  the app install (`sw.js`), the tests in six shards in CI (when the suite grows).

## Running & testing
- Browser preview: `python -m http.server 8773` in this folder (the launch config `eftf` in
  `PycharmProjects/.claude/launch.json`) → `http://localhost:8773/`. URL parameters: `?loc=saturn`, `?cam=iso`,
  `?iso=orbit`, `?az=60`, `?zoom=150`, `?shot=planet|sun|body|stars`, `?shotlen=60`, `?q=low|high|auto`, `?aa=0`, `?res=0.7`,
  `?fps=0`, `?perf=60`, `?tm=agx`, `?exp=1.2`, `?bloom=0`, `?maps=full|far|off`, `?group=flagship,frigate`, `?tour=0`, `?to=mars`,
  `?stay=60`, `?pace=0.3`, `?sub=scene|set|group|frigate`, `?map=0`, `?drive=1`, `?sim=0` (no game), `?ui=0`,
  `?date=2026-01-03T10:00Z` (the sky's date at the start), `?ts=N` (time scale), `?gl=webgl2`, `?probe=1`, `?gputime=1`.
- WE: "Open from File" → `project.json`.
- Tests: `powershell -ExecutionPolicy Bypass -File tools/test.ps1 [file / -g pattern]` (Playwright in Docker, no local
  Node, the volume `eftf-node-modules`; `$env:SEED = N`). The harness (`tests/support/harness.js`): seeded
  `Math.random`, a fixed date (the sky starts there and runs on sim time), no `requestAnimationFrame` (`wp.sim(sec)`),
  the group kept at its place (`tour=0`) unless the query sends it somewhere, the route map laid on a sheet's JPEG,
  `__t.render()`, `__t.stats(lit)` (mean colour, spread, share of lit pixels), `wp.shot(file)`.
- Review sheets: `tools/test.ps1 -c tools/preview.config.js [-g "loc|iso|shot|earth|low"]` → `test-results/*.jpg` (every
  location, the isometric view, the other shot kinds, the probe in the light, the low quality, the Earth's night), with
  the fine maps. Stage 3: `-g trip` (a transfer frame by frame, three of them), `-g set` (what stands at the places),
  `-g group` (the formation), `-g station` (the built things in the showroom). **A plain test run empties `test-results/`**: render the sheets after it.
- `tools/filecheck.ps1`: the wallpaper opened from the disk (`file://`) under a browser's strict rules — what maps came,
  whether their pictures may go into textures, what the console said. Run it after touching how anything is loaded.
- `repo.spec.js` checks the cache-buster, the load order line above, the three.js version and the dropdown labels.
- **The Browser pane** can lose its GPU context and keep it lost until it is reopened; trust the Docker sheets for the
  look and the pane only for WebGPU errors in the console.
- Performance on a real GPU: `perfReport(60)` (and `perfFlags({ gputime: true })` + reload for GPU times) in the
  wallpaper's console (WE: Settings → General → "CEF devtools port"). Targets: the UHD 770 PC — low, 30 fps; the
  RTX 5080 PC — high, a steady 60 (do not run the Docker tests on the UHD 770 while measuring).

## Rules / conventions
- **After changing any JS/CSS file, bump the cache-buster** `?v=N` on all `<script>`/`<link>` tags in `index.html`
  (WE's CEF caches aggressively). Current: `v=38`.
- **A WE dropdown option is at most 18 characters** (cut off in the list otherwise); `repo.spec.js` checks it.
- Personal git identity in this repo (`wladbelsky`, set locally). Remote: `origin` = github.com/wladbelsky/Earth-Fleet-Task-Force
  (first push 2026-12-13, at the user's word); later pushes only when asked. The stage-1 commit was rewritten once before
  that push (the user's choice: the unpacked JPG maps never went up) — **never rewrite pushed history**.
- Match the siblings' style: dense one-liners, short comments, `const` scratch vectors at module level.
- No scrolling UI and no keyboard input in Wallpaper Engine (it passes neither); buttons for anything drag-based.
- In this repo do not rewrite files with PowerShell `Get-Content` / `Set-Content` (UTF-8 and BOM trouble in Motherbase):
  use Python or the editor.
- The interface (from stage 4) in **American English, plain words**, as in Motherbase.
- Licence: PolyForm Noncommercial 1.0.0 (`LICENSE.md`, as Pit Wall's; the user, 2026-12-13); others' parts keep theirs
  (the maps CC BY 4.0, three.js MIT) — the README's Licence section says so.
