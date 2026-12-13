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

Status: **stage 1 done, accepted and committed (2026-12-13). Stage 2 under way: the kit, the showroom and the first ship (the frigate) as a concept — shown to the user, waiting for their word on the look before the other ships are built.**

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
   from the start.
3. **Motion and transfers**: attitude and thrust (RCS turns, the burn, the flip at midpoint, the braking burn, the
   coast), formation, leaving orbit, arrival; scene sets for places (an orbit, an asteroid field, a station, an enemy
   base); the route map.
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

## Ships (`js/hull.js`, `js/ships.js`, `showroom.html`) — stage 2, the concept
- **Concept first** (as the Iron Frame and Code 3's pedestrians were): one ship to the level wanted — the frigate —
  shown in the showroom and over a planet; the others (corvette, destroyer, flagship-dock, tanker, tug, mining ship,
  shuttle, drones, the three factions', freighters) only once the user accepts its look.
- **The kit** (`HULL`, the idea of Pit Wall's `KIT`): one writer of geometry — `open`, parts (`face`, `box`, `wedge`,
  `cyl`, `lathe`, `tank`, `ring`, `beam`, `truss`, `loft` + `side` / `span` for placing things on a lofted hull's flats),
  `at(matrix, fn)` nesting frames, `mesh(material)`. Every vertex carries its colour and `aKit` = (u, v, kind, par): the
  face's own metres and what it is made of (`HK`: paint, metal, dark, radiator, glow, foil, mark, glass, nozzle).
  **Every part along x is written from its low x to its high x** (that turns its faces outward). No `Math.random`:
  `HULL.rnd` is seeded.
- **One material** (`hullMaterial(U)`, a `MeshStandardNodeMaterial`): plating seams and each sheet's shade from the face's
  metres (sheets 6.4 × 2.9 m, rows shifted by chance — staggered rows read as brickwork; the seam a pixel wide at least
  and gone when sheets are smaller than pixels), foil's crinkle, a radiator's ribs, and the glows — windows and lamps
  (`U.lights`), radiators by the heat they shed (`U.heat`, hotter at the root: `par`), the nozzle's throat (`U.drive`).
  No textures: sharp at any distance. A ship has its own uniforms (`hullUniforms`).
- **A ship's frame: +X the bow, +Y up, +Z starboard, metres.** `buildShip(key, pal)` → `{ group, U, len, R, turrets,
  dishes, lamps, plume, tris, meshes, tick(dt, st) }`; `st = { drive, alert, T }`. The static hull is one mesh; what
  moves is a few more (a turret's house and guns share two geometries between all turrets). `tick` eases the drive
  (the nozzle lights at once, the radiators warm in seconds and cool slowly), sweeps the turrets and the dish at a
  limited rate (never a jump), blinks the strobes.
- **The frigate** (153 m, 18.7 k triangles, 21 meshes): an armoured eight-sided citadel forward (decks across the
  thrust axis inside, viewports of two decks), a railgun's housing along the top with capacitor banks and twin rails
  over the bow, torpedo cells on the upper flanks, a raised armour belt on the lower ones, a sensor gondola and a
  docking collar below, six point-defence turrets on the citadel and two aft; amidships a lattice spine with four
  tanks (two in gold foil, two white) behind stand-off armour; four long radiators of four hinged sections each
  (**rectangles: swept ones read as a rocket's fins**); the reactor behind a shadow shield; one fusion bell with
  field coils. Port red, starboard green, white strobes. The fleet's blue band; `FLEET_PAL` holds every colour (a
  builder reads the palette, never a bare hex — paint schemes come in stage 8).
- **The plume** (`plumeMesh`): two nested additive cones, bright enough to bloom; thin — the first one flooded the frame.
- **The showroom** (`showroom.html`, `js/showroom.js`): one ship, a hard Sun with its shadows (and a studio fill on a
  button), buttons for views, the drive, the alert, the spin; `?s= ?az= ?el= ?d= ?look=x,y,z ?drive=1 ?alert=1 ?fill=1
  ?sun=az,el ?t=`. The harness boots it with `boot({ page: 'showroom.html' })`. Sheets: `-g model`.
- **In the wallpaper** for now only by `?ship=frigate` (`&drive=1`, `&zoom=260`): one ship at the task force's place,
  with the Sun's shadow map fitted to it (stage 3 brings the group, its formation and a shadow map that follows).

## Cameras (`js/camera.js`)
- The near scene (ships, 1 unit = 1 m) hangs in `LOCAL`, the task force's own frame (+Y up away from the body, +X
  along the track). The far camera (`SPACE.cam`) shares the near camera's turn and field of view every frame.
- **`cine`** (default): `CAM.next` draws a shot by weight among those that make sense: `planet` (close: the limb low
  across the frame; over the night side it looks to the lit limb; far: the whole disc off centre, the field of view
  narrowed to it, the disc's pole up so its bands lie level), `sun` (the Sun just over the limb), `body` (a neighbour
  bigger than 0.15°), `stars`. Each drifts slowly; a short fade between shots (`CAM.fade` → `PIPE.fade`). `?shot=`
  (`CAM.force`) fixes the kind, `?shotlen=` the length.
- **`iso`**: the siblings' orthographic view (static / orbit / drift round the local vertical, `?iso=`, `?az=`); the far
  camera tilts further down when a far-off planet would fall out of the frame (an orthographic view has no horizon).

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
- Load order: `core → sol → maps → planets → space → hull → ships → camera → main` (the showroom: `core → sol → maps → planets → hull → ships → showroom`).

| File | Contents |
|---|---|
| `js/core.js` | utils (`V3`, `rand`, `clamp`, `lerp`, `smoothstep`, `seeded`…), `CFG`, the quality presets (`gpuName`, `weakGPU`, `CFG.low` / `samples` / `dpr` / `stars`, `CFG.perf`), canvas textures `TEX` (glow, glare) |
| `js/sol.js` | `AU`, `KEPLER`, `BODIES` (radius, flattening, pole, spin, moon orbits, GM, rings, atmosphere), `LOCATIONS`, vector helpers (`vsub`, `vnorm`…), `eqDir`, `SOL` (`update(ms)`, `pos`, `axes`, `orbit(loc, ms)`, `sunSeen`), `discOverlap` |
| `assets/planets/maps.js` | `MAP_V`, `MAP_FILES`: the real maps by body and kind (far / low / high); beside it the maps themselves, each packed as `<name>.jpg.js` / `.png.js` |
| `js/planets.js` | `SKY` uniforms, `surface` (procedural surfaces), `bodyMaterial`, `cloudMaterial`, `ATMOS` + `atmosMaterial`, `RING_PROFILES` / `ringData` / `ringMaterial`, `sunMaterial`, `GAL`, `buildStars`, `milkyWay` / `buildMilkyWay` |
| `js/space.js` | `SQUEEZE_K`, `FAR_PLANE`, `SKY_R`, `squeeze`, `MAPS`, `DOTS`, `SHINE`, `MAP_WAIT` / `MAPDATA` (a packed map's script calls it), `SPACE` (`image`, `loadMap`, `loadMaps`, `near`, `swapBack`, `build`, `makeBody`, `setLocation` → a promise, `update(ms)`, `dirTo`) |
| `js/hull.js` | `HK`, `HULL` (the geometry kit), `hullUniforms`, `hullMaterial`, `plumeMesh` |
| `js/ships.js` | `FLEET_PAL`, `turretParts`, `rcsBlock`, `hatch`, `buildFrigate`, `SHIPS`, `buildShip` |
| `js/showroom.js`, `showroom.html` | `SHOW`: one ship in the light of space, buttons and URL parameters |
| `js/camera.js` | `LOCAL`, `CAM` (`init`, `resize`, `setMode`, `frame`, `update`, `cine` / `next` / `aim`, `iso` / `isoTilt`, `place`, `local`) |
| `js/main.js` | URL parameters, WE properties, `init`, `buildProbe` (`?probe=1`: a grey test hull for the light, not a ship of ours), `warm` / `settle`, `PIPE` (`initPipeline`, `updatePipeline`, `renderFrame`), `updateLights`, `frame`, `step`, `VSYNC`, `RES`, `AUTOQ`, `PERF` / `GPU` / `perfFlags` / `perfReport`, `PERFUI` |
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
  `?fps=0`, `?perf=60`, `?tm=agx`, `?exp=1.2`, `?bloom=0`, `?maps=full|far|off`,
  `?date=2026-01-03T10:00Z` (the sky's date at the start), `?ts=N` (time scale), `?gl=webgl2`, `?probe=1`, `?gputime=1`.
- WE: "Open from File" → `project.json`.
- Tests: `powershell -ExecutionPolicy Bypass -File tools/test.ps1 [file / -g pattern]` (Playwright in Docker, no local
  Node, the volume `eftf-node-modules`; `$env:SEED = N`). The harness (`tests/support/harness.js`): seeded
  `Math.random`, a fixed date (the sky starts there and runs on sim time), no `requestAnimationFrame` (`wp.sim(sec)`),
  `__t.render()`, `__t.stats(lit)` (mean colour, spread, share of lit pixels), `wp.shot(file)`.
- Review sheets: `tools/test.ps1 -c tools/preview.config.js [-g "loc|iso|shot|earth|low"]` → `test-results/*.jpg` (every
  location, the isometric view, the other shot kinds, the probe in the light, the low quality, the Earth's night), with
  the fine maps. **A plain test run empties `test-results/`**: render the sheets after it.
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
  (WE's CEF caches aggressively). Current: `v=5`.
- **A WE dropdown option is at most 18 characters** (cut off in the list otherwise); `repo.spec.js` checks it.
- Personal git identity in this repo (`wladbelsky`, set locally); no remote yet.
- Match the siblings' style: dense one-liners, short comments, `const` scratch vectors at module level.
- No scrolling UI and no keyboard input in Wallpaper Engine (it passes neither); buttons for anything drag-based.
- In this repo do not rewrite files with PowerShell `Get-Content` / `Set-Content` (UTF-8 and BOM trouble in Motherbase):
  use Python or the editor.
- The interface (from stage 4) in **American English, plain words**, as in Motherbase.
