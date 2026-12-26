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

Status: **the first plan (stages 1–19) is done, committed and pushed** (2026-12-17; the RTX 5080 measured in a browser, not yet in Wallpaper Engine).
**The second plan (stages 20–32, below) is agreed with the user (2026-12-17; 30–32 added 2026-12-18). Stages 20–28 done and pushed (2026-12-18). Stages 29 (in part: see docs/stage29.md), 30, 31 and 32 (the code review and its fixes) done (2026-12-18).**

## Done: the first plan (stages 1–19) — what each was; the sections below say how it is built
1 space, the planets and their maps · 2 the ships and the showroom · 3 transfers, the formation, the places · 4 `SIM`, the budget, the board,
saves · 5 the peaceful work seen · 6 the fight and the music's model · 7 the group grows (requests, refits, modules, crews, the radio) · 8 paint,
names, citations · 9 the finish (properties, README, preview, soak) · 10 the app · 11 a telephone's interface · 12 optimisation · 13 TIME and SKIP
hidden · 14 the interface's text cut · 15 TIME made over · 16 new missions (three parts and a pass over them) · 17 plumes that bend · 18 the
page's own sound (the branch `music`, merged) · 19 fights with teeth (threat tiers, raider strongholds, the factions both ways). Since: points of
interest, the text read over, code reviews.

## Plan (stages 20–32) — keep this list, it is the source of truth
**Stop rule: after each stage show the screenshots and STOP. Move to the next stage only when the user says so.**
Commits only with the user's leave; pushes only when asked. Update the status here when a stage is finished.
**The direction** (the user, 2026-12-17): **a simulation of a living system, X4's kind — no story**: no chains of operations, no named enemy.
The order is mine (the user may change it): security first — the outposts, the map, the traffic and the XO all read it.

20. **Security of the regions.** The system in regions (proposed: the Earth and the Moon · the inner planets (Venus, Mercury) · Mars · the belt ·
    Jupiter and its Trojans · Saturn · the far planets (Uranus, Neptune, the Kuiper belt)), each with a security 0–100 of its own (`S.sec`).
    - **It falls by itself** (the raiders grow where nobody looks) towards a floor, and rises with what the group does there: patrols,
      inspections, a guard, a station defended, a lane swept, an interception, **a base destroyed** (most). It never stays at the top: the
      fall goes on, so the raiders are never gone for good (the user).
    - **What it changes**: the odds of an ambush on a flight into or through it, the raiders' places found there (bases, strongholds, rich
      claims), the mix of offers (low: fights, distress calls, defense; high: trade, escorts, survey), the traffic (stage 23), the outposts'
      danger (stage 21). Away it is counted the same.
    - **The XO redeploys now and then** (the user: he takes only near missions, so the group stays at the Earth for ever): at a choice of
      missions a chance of 1–5 % (the longer the group has kept to one region, the likelier) that he takes the best distant offer, or goes to
      the region whose security is lowest, instead.
    - Interface: the region and its security on the books / the status line; PLACES' heads; a mission's card says what it does for it.
    - **Written** (see "Security of the regions").
21. **Outposts** (the user: not a home port — many of them, a coverage of the system, the group tied to none). **One at a body at most**
    (the user: a planet one, each of its moons one more; in the belt one at Ceres and one at Vesta, among the Trojans one at each point —
    to settle), built by the group in the body's orbit: the budget and **ore from the holds** (a use for ore at last), and hours of the
    group's lying there (the tender, the drones and the tugs seen at work; TIME shortens it as any work).
    - **Seen growing** of the stations' modules: a frame of girders first, then the trunk, tanks, a habitat, power; it is a `STATIONS` recipe
      of its own (`stationPlan('outpost', seed)` made small and plain), its seed its own.
    - **It supplies**: reaction mass, munitions, spares and crews where there was nothing (Venus, Mercury, the far planets — the gaps of
      `supplies`); repairs slower than a yard; no shipyard. `nearestOf`, `stranded`, the XO and the called tanker see it.
    - **Modules bought later at it**: more tanks (more stock), a repair bay (repairs at a yard's pace), a pier (the flagship docks), **a defense
      module** (a battery and platforms: **slows the fall of its region's security, does not stop it** — the user).
    - **Not safe for nothing**: where security is low the raiders come for it — a defense mission offered there; left alone too long it is
      damaged and supplies nothing until mended (never lost for good: a wallpaper runs unwatched). An upkeep from the budget each day (the
      budget piles up now — a sink; to settle the numbers with the user), and a cap on how many by the rank.
    - Their names our own (a list, as the ships'); PLACES tags them OUTPOST; their stocks on their card.
    - **Written** (see "Outposts").
22. **The system map, full screen** (the user: the route map made larger). A button on the route map (and on the board) opens it over the whole
    screen: the Sun, the planets on their orbits, the regions shaded by their security, every known place (stations, outposts, bases, points
    of interest, claims) by its icon, the group, its route and the flights of the traffic; a tap on a place — its card: GO / REROUTE, the
    missions there, **BUILD OUTPOST** where one may be built. Zoom by buttons (to a planet's family and back), no wheel in Wallpaper Engine;
    under a finger on a telephone. The same drawing as the route map (`CHART`), at another scale.
    **Written** (see "The system map").
23. **Civilian traffic** (the user: the stations are empty when there is no mission). Haulers come in to the stations and the outposts, dock or
    lie to, and leave on their drives; ships met on a flight (a drive's flare far off, a hauler passing on the opposite burn). By the station's
    kind (a port many, a relay none) and by the region's security (low: fewer, and now and then one in trouble — a distress call). **The
    Consortium's own ships**: an ore carrier (sealed pods, the lines of the haulers) with an escort between its claims and its works, a repair
    barge (cranes, arms) at its stations. Seen, not traded (no economy of goods: the user wants it to look alive, not a market); what is
    there comes from the places and the regions, not a timer by chance.
    **Written** (see "Civilian traffic").
24. **Spaceports** (the user, 2026-12-17: not a space elevator — the Earth's needs a cable stronger than anything made today — but a port
    between the ground and space). A great station in a low orbit of the Earth and of Mars: container yards, haulers moored on one side —
    the space side, the traffic of stage 23 — and on the other **rockets from the ground**: one comes up from below (a plume out of the
    atmosphere, the burn to the orbit, coming alongside), docks and is unloaded; another undocks, burns retrograde and falls away towards
    the planet, glowing as she goes into the air. A supply and trade station, much traffic.
    **Written** (see "Spaceports").
25. **New ships.** **Earth's electronic-warfare ship** (dishes and arrays, a mast of emitters; in the game the enemy's hits fewer — a share off
    `hit` a ship, with a cap; on the screen their missiles lured off by decoys, some go astray) — asked for at a yard as any class. **The
    raiders' minelayer** (a converted hauler with a mine rail astern): **mines on a lane** — a flight may meet a field (the point defense
    clears the way, a hit now and then: the `sweep` mines, `BATTLE.mines`), and she lays them in a fight. The Consortium's ore carrier and
    repair barge are stage 23's.
    **Written** (see "New ships: the EW ship and the minelayer").
26. **New missions.**
    - **An exercise with another task force** (a war game): two groups fight a mock battle — guns and missiles fly, nothing is spent and
      nothing hurt (the experience is gained). Said plainly: **SIMULATED ROUNDS** (on the status line, the plot's head, the markers: EXERCISE ·
      simulated rounds — the user: so the player knows why there is no damage and no ammunition spent). The other group in our paint, another
      number (`L.tf`), the plot's other colour. **Every drill says so too** (the user: the drill to the music as well) — the drill costs
      nothing either, so "LIVE-FIRE DRILL" becomes a drill on SIMULATED ROUNDS.
    - **A courier run**: a small cargo to another station on a hard deadline (as a distress call's air), paid for the speed; a fast flight.
    - **A flight recorder recovered**: from the rings of Saturn or a low orbit over a giant's clouds — the shuttle (or drones) dive and come
      back with it; a little risk to the hulls; the director on the dive.
    **Written** (see "New missions (stage 26)").
27. **A pass over all of it** (the balance with the user: the fall and the rise of security, the outposts' cost and upkeep, the XO's
    redeployments; the soak with outposts and traffic; frame times at the busiest place with traffic).

28. **Voices for what is new** (the user, 2026-12-17): go over the mechanics this plan added (security and its radio, outposts — built, raided,
    damaged, mended, handed over —, the system map, the traffic, the spaceports, the electronic-warfare ship, the minelayer and mines on a lane,
    the exercise, the courier run, the flight recorder, a contact on patrol) and decide which need lines of their own on the page's radio
    (`RADIO.note` kinds, `NOTES`, `tts_cast/event_lines.py`); if any do, generate them the way the others were (see "The page's own sound").
    **Notes to start from: `docs/stage28.md`** (2026-12-18: what needs lines, the proposed kinds and where they are noted, draft lines to read
    with the user first, the steps of the generation on the RTX 5080 PC). **Written** (see "Voices for what is new").
29. **Optimisation** (the user, 2026-12-17): frame times again on both PCs (the UHD 770 on low, the RTX 5080 on high), and
    memory — RAM and video memory (the measures of stage 12: `perfReport`, what WebGPU is asked for, the process's own) — with the outposts,
    the traffic and the spaceports in. (The code review is stage 31, by the user's own command.)
    **The light of flashes** (the user, 2026-12-17): stage 25's way is a light in each hull's own material (`U.blast*`, `BATTLE.light` /
    `lightHulls`: the strongest gun flash or blast near a ship lights her, the shadowed side too) — a few operations a pixel of a hull, no new
    program. **To measure it here**, and beside it Code 3's way (`../Code 3`: `renderer.lighting = new THREE.ClusteredLighting(…)`, a pool of
    PointLights fed each frame — `GLOW` in its js/effects.js; the bundle has `ClusteredLighting` already, tools/three-clustered.js): real lights
    on everything (stations, rocks, the missiles' bodies), but a cluster loop in every lit material always — keep it only if the UHD 770 holds
    30 on low with it. **Done** (2026-12-26): it holds — see "Real lights for the flashes".
    **Notes to start from: `docs/stage29.md`** (2026-12-18: the UHD 770 measured — the Earth from a low orbit is the heavy frame, not the
    spaceport; a lighter Earth for low proposed; hitches when the traffic's ships appear).
30. **Raider bases that are not rocks** (the user, 2026-12-18: "so we do not only fire at asteroids"): one or two kinds of base beside the
    den, the lair (both rocks) and the stronghold (a station, from ●●) — found where the raiders are, fought as a base is, with an end of
    their own. Proposed (to settle with the user first): **a derelict station taken over** (an old station of the first wave, dark, half its
    modules broken, the raiders' lights and guns bolted on — the lore's "bases in derelict stations"), and **a raft of hulks** (captured
    freighters and hulks lashed together round a reactor on a frame, cables and gangways between them, guns on every deck — it breaks up
    into its ships at the end). Built of what exists (`stationPlan` + `capture`, `buildHauler` hulls, `CAPTURED_PAL`), no new kind of code.
    **Written** (see "Raider bases that are not rocks").
31. **The screenshots anew** (the user, 2026-12-18): the README's pictures (`docs/screens/*.jpg`, `-c tools/preview.config.js -g readme`)
    made again with the game as it is now, and **a few more** of what the second plan added (to choose with the user: e.g. a spaceport with a
    lifter, an outpost, the system map, a fight with the raiders' heavies, the exercise); the README's text beside them brought up to date.
32. **A code review of the whole second plan's work** (the user, 2026-12-18): the user runs the `/code-review` command after stage 31;
    its findings fixed as the user decides. **Done** (2026-12-18, the user: "fix what you think right"): a traffic ship kept for the next
    no longer let go under the next one (gone guests dropped under way too, js/work.js); BUILD AN OUTPOST never puts the group there by a
    jump (`postHop`: no site while a tanker is called or without reaction mass for the hop); the time away without the XO played an hour
    at a time (a region's security no longer at its floor where the group lay); mines laid in a fight cleared once it is over, none
    through to a hull; a courier's deadline reckoned again from where it is accepted; the XO does not wait at a raided or damaged
    outpost of ours with a deadline held. **And the second review's** (this PC's session, the same day): outposts take none of the 15
    places kept (`fill`: with many, every place found went at once); a Covenant lifter kept in the pool as a `clifter` (`lnext.key`: her
    hull's key is 'lifter' — one came up in bronze at Meridian); traffic made ready for another owner's station pooled, not sent there
    (`tnext.who`); an exercise blows nothing up (a simulated round shot down or lured, a railgun's hit on its ships: the marker's flash);
    no tanker called at a station being evacuated (`stranded`), nor a yard's work there (`atYard`); an outpost handed over gives back half
    of a module begun and takes its accepted defense with it; OUTPOST · UNPAID while its upkeep is unpaid; truces over forgotten (`fill`);
    no block comment mid-line before an `else`. `tests/review.spec.js`. Left: buttons to move the system map (it is moved by a drag only)
    — done since (the user, 2026-12-18: "as Motherbase has them"), see "The system map".
33. **Frame times of the Earth from a low orbit, made finer** (the user, 2026-12-19; `v=248`: the clouds' and the ground's detail near by —
    see "The clouds from a low orbit" and "The ground from a low orbit"): the full-screen Earth was already the heaviest frame (stage 29's
    notes), and each of its pixels now reads four taps more of the clouds' map and noise, and on high four of the day map's. **The RTX 5080 on
    high**: asked of the other PC's session ("Музыка и ace-step 1.5") the same day — `perfReport(60)` in the isometric view straight over the
    Earth at a low orbit, before (`v=246`) and after. **The UHD 770 on low: later, with the user** (no Docker tests while measuring). If either
    falls short: fewer taps (two of the clouds', none of the day map's on low), the clouds' fine noise an octave less, or the detail only
    while the Earth fills the frame.
    **The RTX 5080, measured** (the other PC's session, 2026-12-19: headless Chrome, WebGPU, res 1, the 8k maps in, `gputime=1`, `fps=0`
    with vsync off, the day side, one date; old and new in turn, the median of 6 runs of 8 s): GPU ms a frame, `v=246` → `v=248` — 1080p:
    iso straight down 1.09 → 1.34 (+23 %), iso with the horizon 0.95 → 1.07, cine `shot=planet` 0.58 → 0.55 (noise); 1440p: 1.98 → 2.35,
    1.51 → 1.81, 0.73 → 0.84. At most +0.37 ms of 16.7: **fine on high**. Not measured: low, 4K, WE itself.
    **TO DO — the UHD 770 on low, with the user** (the user, 2026-12-19: "запиши, что надо сделать замер на UHD 770"): the same scene
    (`?loc=earth&cam=iso&sim=0&ui=0&map=0`, straight down by `CAM.isoTilt`, and the cine `shot=planet`), `v=246` (4e483c1) against
    `v=248` and later, the Browser pane shown and the PC unlocked (stage 12's way), **no Docker tests meanwhile**; the target 30 fps steady
    (stage 29 found this frame the heaviest already). The clouds' four taps and fine noise are on low too; the ground's sharpening is not.

To settle with the user as we go: the regions' borders; the outposts' prices, upkeep, cap and build time; whether an outpost may be built in a
Covenant territory or in a region at war with the Consortium.

**Released in the Steam Workshop** (the user, 2026-12-24): https://steamcommunity.com/sharedfiles/filedetails/?id=3862348361. `project.json` is the one Wallpaper
Engine wrote on publishing (`workshopid`, `workshopurl`, its own `order` numbers, 100 and up) — **keep `workshopid`**, an update goes to that
item by it. The browser's settings are cut into sections by the property each begins with (`GROUPS`, js/settings.js), not by those numbers.
`?perf=` came out with the release, as agreed (`perfReport` stays).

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
- No sound in space. A radio log (stage 7) — without light-lag (the user dropped it, 2026-12-14).

### Battle
Contacts appear far off as drive flares; missile and torpedo salvos with course corrections; a wall of tracers from
the point-defence guns; the railgun; decoys and jamming; a hit is a jet of air and frozen vapour, debris, a fire
that dies at once; a beaten enemy tumbles. The outcome is decided in `SIM` within a daily loss budget (Motherbase's
raids); damage is repaired in the flagship's dock or at a station.

### Music — settled (the user, 2026-12-15: "yes, 1 and 2")
- A fight on (a combat mission, a rich claim): with music the guns fire on the beat; without it the fight goes on at
  its own pace, so missions never hang.
- No enemies, music playing: **live-fire drills** on the beat — targets put out and shot down (the crews' experience
  comes with stage 7).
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
- **The clouds from a low orbit** (the user's screenshot, 2026-12-19: squares — an 8k texel is 5 km, some 15 px straight down from 400 km,
  and the JPEG's 8 × 8 blocks showed): near by (`near`: `SKY.cloudDetail` and a texel over about a pixel) `cloudMaterial` reads the map
  as how much cloud there is — four taps (`M.taps.clouds`, kept with the node's map by `SPACE.put`) round a point moved by a noise — and
  makes the clouds of a noise over it, ~10 km down to a few hundred metres, strongest at a cloud's edge (`edge = 4c(1 − c)`): torn edges,
  clear sky clear, the thin haze kept soft (`c × 0.45`), a little relief on the tops (`shade`). Afar it is the map as it was. Sheets:
  `-g clouds` (`clouds down`: straight down in the isometric view, as the screenshot; `… low`; `… zoom`: fov 12, what a pixel holds).
- **The ground from a low orbit** (the user, 2026-12-19: "soap"), the Earth only: the day map read askew by a noise (about a texel, every
  few km: a bilinear blur's straight slopes wind), and on high, while a texel takes more than a pixel, its brightness sharpened from the
  map itself (unsharp against four taps a texel off, `M.taps.day`; on land, hardly on the sea). **A fine noise (1–3 km) was tried and
  dropped**: at 400 km it is a few pixels across — sandpaper, not ground. Not on the Moon, Mars, Mercury: their 8k maps are JPEG 0.72,
  sharpened their blocks show.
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
| Consortium | ore carrier / repair barge | 256 / 202 | — | — | the haulers' lines (stage 23): six sealed six-sided ore pods a bay, banded and clamped / a work deck above and below, spares racked, a crane a bay |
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
  (**4.9 m/s², half a g** — the user, 2026-12-15: "a little faster, still within reason: Saturn should not be 49
  days"; it was 0.3) over d metres it takes Tg = 2·√(d/a): five hours to the Moon, three to six days to Mars, twelve
  to Saturn, three weeks to Neptune; never over 2 % of light — **the days the route map shows, true to the flight**.
- **In the game it is flown at the game's rate** (×1 by default: see "The game"); what follows is the tour's and the
  tests' time-lapse. **On the screen it takes minutes** (`dur` 80–300 s by the distance's logarithm, × `NAV.pace`): the distance flown is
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
- **Seven ships by default** (`GROUP`, `?group=flagship,frigate,…`; the game's later): flagship, destroyer, two
  frigates, corvette, tanker, and since stage 5 the mining ship — each at her slot in LOCAL (`FLEET.SLOTS`, her middle; 350–660 m from the flagship). **No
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
- **Light added in the near scene never writes alpha** (`glowBlend`, js/hull.js: plumes, jets, lamps). The near pass is
  laid over the far one by its alpha; an additive material that wrote it cut a black hole in the planet behind (the
  user's screenshot, 2026-12-14: a plume over the Earth as black and white dashes). Any new glow in the near scene uses it.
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

## The game (`js/sim.js`, `js/ui.js`) — stage 4 (its second design)
The first design (a board of missions, each a flight and a timer, the XO on) was committed as 9a46aef; the user then
asked for this one (2026-12-14), which replaces it:
- **`SIM` is rules over a plain state** (`SIM.S`: what the save writes; `V` 2) — nothing of the screen in it, so the time
  away is played through in a blink and the tests run it without a frame. Its own seeded stream (`SIM.rnd`). `SIM.on`
  (`?sim=0`: no game — the group tours as in stage 3, or stays with `?tour=0`; the tests' default).
- **Places and missions are two things.** *A place* is somewhere to go, for any reason or none (`go(to)`): some are
  always there (the stations of `LOCATIONS`), some are **found and lost again** (`spawn(set, local)`: a claim of rocks
  with so much ore, a raiders' den or lair, a bare orbit round any body, a Covenant vigil — near: in the same planet's
  family, or another point of the same swarm; far: anywhere else). A found place is a `LOCATIONS` entry of its own
  (`gen`, its `seed` picks the station's variant) kept in `S.places`; spent ones and forgotten ones are dropped (`fill`).
  So twelve strikes are twelve different dens.
- **The hours were cut to sit beside the flights** (the user, 2026-12-15, after the drive was sped up: "under an hour's
  flight and twelve hours on station"): missions ask 1–12 hours (a patrol 3–8), paid about as before by the hour's
  higher grant; the holds fill at 20 t an hour (40 at a rich claim), stocks at 25 % an hour, a base is worn down at
  12 % an hour, hulls mended at 6 % (18 at a yard). **The numbers written further down in this section are the first
  ones; js/sim.js has the present ones.**
- **The tour never runs with the game** (`NAV.update`): the user saw "NEXT … DEPARTING IN 0:00" and the group leaving
  by itself when the game had failed to start — the tour's switch was still on.
- **What goes on at a place goes on for as long as the group stays** (`work(h)`, by `op(loc)`): `mine` at rocks — the
  holds fill at 6 t an hour up to `HOLD` 200 t, the rock's `rich` runs down; `supply` at the fleet's and the civil
  stations — reaction mass, munitions and spares fill at 8 % an hour up to full, **paid from the budget as they do**
  (never overdrawn); `strike` at a raiders' rock — its `hp` is worn down while there are munitions, until it is gone;
  `watch` / `idle` — the group keeps its station.
- **Shipyards are only where the fleet holds the ground** (the user, 2026-12-14): `YARDS` — the yard and the ring at the
  Earth, the anchorage at Mars (they resupply too; from stage 7 they build and refit). **Supply is commoner but not
  everywhere**: the yards, the port, the depots and the outpost, and one depot *found* at some moon (`DEPOT_AT`), there
  for forty days and then another elsewhere; Venus, Mercury, Neptune's far side of things and the Trojans have none at
  hand. **The list of places is always headed by the nearest shipyard and the nearest supply station** (`nearestOf`),
  however far.
- **A rich claim** (the user, 2026-12-14: "guarding mining ships from raiders — a mining place, but with enemies and a
  higher yield: valuable asteroids draw pirates"): rocks with `raid` (`spawn('rocks', local, true)`: "Rich claim N",
  700–1600 t; one is always to be had). There the holds fill at 12 t an hour, munitions are spent for as long as the
  group lies there (0.6 % an hour) and **without munitions nothing is mined**. Its sort is `contested`; the mission
  `guard` ("Guard the miners", the Consortium's) asks for hours there. On the screen (js/work.js): the Consortium's
  mining ship at a rock of her own, two raider skiffs prowling well off the group; the fight itself is stage 6.
- (Superseded by "TIME made over", 2026-12-17: the date no longer runs fast.) **The game's clock is real time by default** (the user, 2026-12-14, after playing it: "why are flights so fast? I meant
  one to one, perhaps with a multiplier switch, one to one by default"). `S.rate` (`RATES` 1, 10, 100, 1000; the MENU's
  TIME card) is the game's seconds a real second **on a flight and on station alike**: at ×1 the Moon is 20 hours away
  and Mars weeks. `NAV.rate` > 0 makes the flight's plan even (x = a·t²/2 as flown, `H` = Tg/2/rate, n = 2, `tr.k` 0);
  `NAV.setRate` re-times a flight under way without a leap. **A flight is saved and taken up again** (`S.trip` = from,
  to, t0, T; `NAV.resume`): time away is flown at the rate, and only a flight that is over by then ends at its place.
  **A pause of the wallpaper** (thirty seconds and more between frames — it was two minutes; the user, 2026-12-16: a hidden tab must lose no time, the wallpaper lives in the background: a game on the screen, the PC asleep) is played
  through as time away (`SIM.wall`). Offers stand 3–10 hours of the game (16–48 until the user, 2026-12-17, cut it by five). The job card says when the group arrives.
  **Speeding the clock divides the grant for the distance** (the user): `m.k` = the real seconds the flight to a
  mission's place took over the game's (`S.trip.w` / `T`; 1 at ×1, 0.01 at ×100), set on arrival, in `pay`. The
  property `timescale` sets the rate too (given at the start, as `xo`).
  **`SIM.cine`** (`?pace=`: most tests, the sheets) keeps the first clock — a flight in minutes on the screen, `RATE` 120
  on station, a saved flight ends at its place; the tour without a game (`NAV.rate` 0) is that time-lapse too.
- **In the time-lapse, time on station is the game's hours** (`RATE` 120: two hours a minute; the user: "flying ten hours and working
  five minutes jars"). The sky's own date runs on in real time while the group is in orbit (an orbit at 120× would
  spin); the hours worked are kept in `S.extra` (`SIM.date()` = the sky's date + them: what the chart shows) and put
  onto the sky's date when the group leaves, in the dark between two shots (`leaving`).
- **A mission** (`TYPES`) points at a place and asks one of three things there: `destroy` the base; `deliver` so many
  tons of ore to the station (mined anywhere); `stay` so many hours (patrol, survey, drill, inspection, convoy, border
  watch, blockade). **Offers lapse; an accepted mission stays until it is done** (`accept`, `JOBS` 5 at once). Its grant
  is `base` (for the work) + `far` (for the distance from where it was offered).
- **Local and distant**: an offer or a place is local when the flight is under `LOCAL_DAYS` 2 (it was 3 at the slower drive). The board holds six
  offers, `DISTANT` two of them far, the rest local (the user: about 70–80 % local), wherever the group is; `fill`
  also keeps rock to mine both near (if the family allows: the Moon, Mars, the giants) and far.
- **The budget is allotted, never earned**: `GRANT` 60 an hour, plus the missions' grants; spent on resupply.
- **The grant for the distance** (`SIM.farPay`): `FAR_K` × log10(1 + 12 × AU), to the nearest 5 — `FAR_K` 82.5 since the user asked for half as
  much again (2026-12-15; it was 55). Measured by `-c tools/preview.config.js -g economy` (four games, the XO, seven days; and the offers from
  the Earth): distant offers 110 → 173 on average (a third to a half of their pay), near ones 8 → 10 (most were 0, now a third); the XO
  takes near missions, so what he earns for distance stays next to nothing (0 a day at Realistic, 5–8 at Brisk, where it is ÷ 10). The
  command's grant (1440 a day) is most of the income; the XO's missions add some 640 (Realistic) to 1000–1500 (Brisk) a day; spending is
  40–140 a day (resupply, repairs, crews) — the budget piles up unless ships are asked for.
- **Under way the board is the place's it is bound for** (`SIM.here()`; the user, 2026-12-16: halfway to Neptune the local offers were still the
  Earth's): once the burn has begun (not while forming up) what is local, what is offered and found near, the pay for the distance and the
  board's distances are reckoned from `S.next || S.dest`; the heads say "near Neptune"; far offers past `DISTANT` go, the latest kept; the board
  is filled under way too (it was only in orbit). The flight's own sums (reaction mass, an ambush's odds) stay from where it set out. No call with a deadline by air (distress, evacuation) is offered or kept under way: weeks off, it could not be met. PLACES under way keeps the places near the one left too (under DISTANT: to turn back to).
- **A mission's card lists its facts one by one** (`.card.mis small.facts em`; the user, 2026-12-17: on a telephone the line wrapped anywhere): the distance, the flight, the work, her air, the standing — chips that never break inside, on a desktop as on a telephone; the passengers the first chip, brighter.
- **Passengers counted** (`m.paxN`, the user, 2026-12-17: for the feel of it, nothing set apart for them aboard): "36 marines", "a survey team of 9" on the card and under way ("· 36 marines aboard").
- **A station with nobody aboard** (`SIM.UNCREWED`: the relay; the user, 2026-12-17: marines carried to it): tagged RELAY STATION, and only the missions marked `empty` (defend, sweep) go to it — no passengers, cargo, haulers or evacuation.
- **An evacuation goes to a small station only** (`SIM.SMALL`, `evac.at: 'habitat'`; the user, 2026-12-18: "Tharsis Spaceport" to evacuate — a
  yard's or a spaceport's would be too great an event): one found for it (`SIM.spawn('habitat')`: a mining or works habitat, a research or
  survey station — `stationPlan('habitat')`, a small civil one round a hab ring or wheel, tanks, panels, a mast), or now and then one that
  is there already: Halcyon Outpost, Thera Depot, Occator Works, Kasei and Asgard stations (none of the group's own, none at war with it).
  Never a yard, a spaceport, the port, the ring or the anchorage. Sheets `mission evac habitat`, `station habitat`.
  **Two shapes of a habitat** (`o.shape`, else the seed's; the user, 2026-12-18: they were all alike): the spine (a wheel or decks) and
  the cross (`MOD.cluster`: one or two nodes on the axis, cans of decks out to the sides — four, three or two, their lengths the seed's).
  A bola (two pods on trusses turning) was tried and not liked. **A depot found at a moon** (`gen`) is a cross half the time (the cluster
  where its decks are; Thera's stays). **Two small civil stations for good** (`kasei`: Kasei Station, high Mars orbit; `asgard`: Asgard
  Station, Callisto; both crosses, `SETS.SEED` 4 and 7): nobody's, tagged STATION, sort `station` (missions to a station go there; a
  habitat found for an evacuation alone sorts `habitat`), no supply. Sheets `station habitat cross`, `station depot cross`, `place kasei`,
  `place asgard`.
- **A skiff is a boat with a gun** (`BATTLE.small`; the user, 2026-12-18: so many hits on her and she held together — some six hundred tracers seen to strike before she went): of the point defense's tracers that reach her 6 % are seen to strike, each 1 of her harm (a heavy's: 35 %, 0.065); a shell's strike 4 (a heavy 0.6); she goes at 6–12 (× the odds, at most 1.5) — six to twelve strikes seen (ten to twenty first: still a little many, the user). A skiff only (`key`): a heavy, a guardship, a cutter, a hauler turned rogue as before. The next skiff of a fight comes sooner (16–42 s, was 45–115: `WORK.foeT`) so the guns are not idle.
- **A flash or a fireball is never taken while it burns if one is spent** (`BATTLE.slot`; the user, 2026-12-18: under many hits a blast was gone at the next): the pools (80 flashes, 24 fireballs) give a spent one, else the one nearest its end — they were taken in turn, and the guns' own flashes took the fireballs of hits still burning.
- **The missile mounts keep six in the air of their own** (`m.tur`; the user, 2026-12-18: were they firing at all? — they were, once a minute: the cells' salvos filled the six the launchers were held to, and a launcher held waited its whole 10–22 s again). The cells' salvos are not counted against them.
- **The review of 2026-12-18 (evening)**: an ally's tracers count where they land (`lead`, `landOn`: as each left the gun before); a missile
  out of time (`m.t` > 40) hurts nobody; a ship ruled out of an exercise is not marked nor hurt by what was still in flight; a base's words
  on its middle again (the isometric view's lowering wrote over it); Kasei and Asgard sort `station` (they sorted `orbit`); the family
  view's line from a moon's place out of the family kept (points dropped near the place itself, not within twice its distance from the
  planet). Left as it is: a missile or a slug that strikes a skiff takes her out at once — a blast that big is seen.
- **The camera at a minefield as at a drill** (the user, 2026-12-19: as jerky as the drill's was): the shot over a ship's shoulder at what she fights is not taken at a field on the lane nor at the approaches cleared unless a ship of theirs is there (a minelayer), and never aims at a mine or a target drone (`aimOf`: what has no `pos`, the hulk excepted) — they go in a blink and the shot swung from one to the next.
- **Bought to the last of the budget, never under it** (the user, 2026-12-18: "−0" after a resupply near nothing): resupply and mending take what the budget allows and clamp it at 0 (a float's hair under nothing); `UI.n` never writes −0.
- **A new course while under way** (`SIM.reroute`, `NAV.halt` / `back`; the user, 2026-12-15, of a TURN BACK button made
  first: "better not a button to turn back — once a course is set the other places' buttons are not BUSY but override,
  with an 'are you sure', and the group re-routes"). The places' and the missions' buttons read REROUTE under way, then
  SURE? (six seconds), then act. Not yet under way: the order is withdrawn, its reaction mass given back, the new one
  given. Before the midpoint: the bows go round, a burn as long as she had flown stops the group at twice the distance
  — that point becomes a place (`LOCATIONS.way`: `fix`, the group's own frame kept, so nothing swings) — and it sets
  out from there for the new place (`S.next`). Past the midpoint it is braking for where it is bound already, and goes
  on from there. The place it left is on the list while it is away (turning back is re-routing home: three times the
  time flown, as the physics has it).
- **Skip the flight** (`skip`, in the MENU tab on purpose — the user: hidden, so it is no habit): the group is put where
  it was bound, and every mission at that place loses `far`.
- **The XO is off by default** (the user). On (`act`, every `XO_WAIT` s): stays at a supply station until full,
  goes to resupply when low, accepts the best offers (three at most), goes where the missions want it, mines first
  for a delivery. **Best** is the pay for the hours a mission takes (`effort`: the flight there, the work at the place
  by the TIME's work factor, the second flight of a two-place one, twice as long in tow) — the user, 2026-12-17: an
  18-day flight to Uranus for one interception was taken over the work next door; the time is weighed, the pay is
  not cut. (Time away in the screen's pace, `cine`, meets the interception's raider ship on the flight too.)
- **Away** (`away(sec)`, up to **a cap by TIME** — `AWAY_CAPS`, `awayCap()`: a month at Realistic, a week at Brisk, two days at Fast, a day at
  Very fast, some three to four weeks of the game's work at any of them (the user, 2026-12-18: at Realistic a week did not reach the far planets,
  at Very fast every region fell to its floor while the group waited); the time-lapse's `AWAY_CAP` seven days. Thirty at first, seven from 2026-12-17): a flight under way ends, the work on station goes on for
  the whole time (so the holds are full, the tanks are full), the XO, if on, carries on; **the grant accrues for the first 24 hours only** (`GRANT_CAP`: the user — else a month off was 43 000 for nothing). Told once, **and only after ten minutes away** (`TELL`; a shorter absence is played through without the card).
- **The save** (`SAVE`): one slot in `localStorage` (`eftf.save`), every half minute and on every event; the found
  places come back with it. A save of another version is not read.
- **Export and import** (`SAVEIO`, js/transfer.js; the user, 2026-12-20: as Pit Wall has it, without the QR code): the code is
  `EF1.<base64>.<checksum>` (`SAVE.exportCode` / `importCode`: FNV-1a of the JSON; a code of another version, a broken one or none
  refused with its reason; < > " ` taken out of every string, an apostrophe kept). MENU's SAVE card and, in a browser, the settings'
  Save section: EXPORT TO A FILE, IMPORT FROM A FILE, COPY THE SAVE CODE, IMPORT A COPIED CODE — in Wallpaper Engine COPY alone, and
  the property `savecode` ("Import save code", a text box; taken once — `eftf.prop.savecode` — since every property comes at each
  start). Asked first (`#ask`: rank, rating, budget, ships, where, when saved); IMPORT keeps the present game (`eftf.save.backup`),
  writes the new one with `seen` now (no time away for the time since it was exported) and starts the page again. `#toast`: what
  came of it. `tests/sim.spec.js` "the save exported as a code …".
- **The interface** (`UI`): the books along the top; where the group is and what goes on there; three tabs — MISSIONS
  (accepted, with how far along; offers local / distant, ACCEPT), PLACES (local / distant, what goes on at each, GO),
  MENU (the XO, SKIP THE FLIGHT); ▲ ▼ page a long list (no wheel in Wallpaper Engine). Dims in Wallpaper Engine when
  the pointer is still. The property `interface`, `?ui=0`.
- `tests/sim.spec.js` holds all of it. Sheets: `-g game` (the page itself photographed: the interface is DOM).
- **A line comment that ends a line must not be followed by code on that line** — twice an assignment was swallowed
  by the comment before it (`SKY.expo`, stage 1; `FLEET.force`, stage 4).
- To settle with the user: the numbers (rates, grants); what the budget buys
  (stage 7); a use for ore beyond deliveries; import / export of a save in the interface.

## The work at a place, seen (`js/work.js`) — stage 5
Purely for the eye: nothing in it changes the game; it shows what the game says goes on (`opAt`: the game's `op`; a
full hold or full tanks — nothing more to fetch). `?boats=0`: none of it.
- **The flagship's boats** (`WORK.craft`): two shuttles, two tugs, three drones, built at the start. **They are seen
  aboard** (the user: not out of thin air): the shuttles stand on the flight deck's two pads, the tugs lie at the
  mooring arms of her starboard side, the drones are in the hangar (hidden; they come out of its door). Parked, a boat
  is the flagship's child (`aboard`) and turns with her; where each lies is measured from the hull (`span`: the deck's
  height, how far an arm reaches).
- **Sorties by the place**: `mine` — the drones cut (a hot spot on a rock's skin that stays under the drone as the rock
  turns, a thin beam now and then) and go between the rocks, the mining ship and the hangar; the tugs bring sealed pods
  from the worked asteroid. `supply` — tugs bring stores from the station to the flagship or first to an escort,
  shuttles go between the station, the ships and the flagship. Anything else — a shuttle goes the round of the ships
  now and then, a drone flies out on picket. At the raiders' rocks nobody is out (stage 6).
- **A boat flies as the ships do, only quicker** (2 m/s²): a burn, a turn end for end at the middle, a burn to stop;
  **its reaction jets fire as a turn starts and stops** (`WORK.jets`: the twin of the group's jet mesh, the same
  geometry and material). Its way is a cubic that leaves a deck, an arm, a hull, a rock straight out and comes in
  straight on (`path`), pushed aside from a ship in its middle.
- **The group's own ships go on errands** (the user, 2026-12-14: "the other ships should take part — the mining ship
  flying to the asteroid"). **The mining ship is in the default group now** (seven ships). A ship on an errand leaves
  her slot (`sh.slot` is moved, `sh.slot0` is her place; `sh.work` = where to point and when to burn — js/fleet.js
  turns her on her jets as ever and lights her drive), flies with a coast for the turn end for end, and comes back
  (`send`, `errand`, `move`): **the mining ship** to the rock nearest her, her cage towards it, for as long as there
  is ore to take; **the tanker** alongside the station while the group resupplies; **the flagship docks at the
  station's pier, where it has one** (the user: "a dock module of its own for her — where there is one, she docks
  too"): `MOD.pier` + `stPier` (js/stations.js) — a box-girder arm to each side of a plain length of trunk, out past
  everything the station has within a flagship's length (measured when the rest stands), a landing 84 m long at each
  tip; in the plans of the yard, the anchorage and the port (put in after the seed's own choices, which stay as they
  were). She comes off the landing first, then sideways in on no drive until her two port gangways touch it — turned
  end for end if it is on her starboard hand; her boats go with her and fly on from where she lies; **an escort** (corvette, frigate,
  destroyer; one at a time, every four to nine minutes) **alongside the flagship's port gangways** — off her beam
  first, then sideways in on no drive, a few minutes there, out and back. (The tugs lie to starboard, so port is free.)
- **Who else is there**, by the missions held at the place (`scene`; `?scene=convoy|inspect` without the mission):
  a **convoy** — two of the Consortium's haulers come in from afar, lie off the station bows as the group's, and leave
  when it is done; an **inspection** — a dark hull adrift, tumbling, and the shuttles go across to it. They hang in
  the place's own frame (`WORK.root`) and stay behind when the group leaves; built when wanted (no new shader: a
  ship's programs exist), let go with the place.
- **Leaving**: the boats run for home (twelve seconds, whatever burn it takes; home follows the flagship as she moves).
  **The ships away on errands fly back first** (the user, 2026-12-14: not put back at once): `callIn` — each finishes
  the leg she is on, does not lie where she was going, and flies the way back briskly (× 2.5; sideways × 3); the game
  (`leaving`, js/sim.js: "FORMING UP") and the tour wait for `WORK.busy()` to clear, seven minutes at most, and only
  then is the burn planned. `recall(true)` — at once — is left for when the group is put somewhere (a save, the skip,
  the tests' `jumpTo`) and as the last resort.
- A tug or a shuttle with a good way to go, the haulers and the hull adrift are subjects for the cameras.
- `tests/work.spec.js`; sheets `-g work`.
- Not done: a boat's last metres onto a pad are a straight descent, with no deck crew or tractor; a docked escort is
  not joined to the gangway by anything that moves; the haulers do not load.

## The fight, seen (`js/battle.js`) — stage 6, its first part
For the eye, as the work is: the game wears a base down by the hour and spends the munitions; this shows a fight
going on while it does. No sound; every shot is a thing that flies.
- **When** (`kindAt`, in orbit only): `strike` — off a raiders' rock that still stands, with munitions; `raid` — at a
  rich claim; `drill` — a live-fire drill is held here (the mission, or `?scene=drill`). `?scene=battle` without the game.
- **Turrets train and fire.** A ship's `tick` takes `aimS` (the small mounts) and `aimL` (the rest): a point in her own
  frame; a mount that cannot bear on it sweeps as ever; `t.on` — laid on it; `S.muzzle(t, out)`. js/fleet.js passes
  `sh.aimS` / `sh.aimL` (the group's frame) and `sh.alert`. Point-defence guns throw tracers at what comes in (a
  missile first, then a skiff, then a drill's target), cannon and the great turrets fire shells at the base or a skiff.
- **A ship with a railgun in her hull turns her bow to the target** (`sh.aim`; the frigates, the destroyer) and fires
  when she bears: a streak across the field, a flash where it lands.
- **Missiles** steer all the way: ours at the base (three in ten are shot down short of it), the base's and the
  skiffs' at our ships — the point defence meets them (`under` > `hp`, or their fate, a few hundred metres out); about
  one in sixteen gets through (a flash on the hull; `hitsOnUs`).
- **The skiffs** are js/work.js's prowlers (two at a time; in a fight every other leg is a pass close by); one that
  has been under the guns long enough is knocked out — dark, tumbling away (`dead`) — and another comes after a while.
- **Drawn as**: `bolts` — one instanced mesh, a rod along its flight, coloured per instance (460 at most); `flashes` —
  a pool of 28 glow sprites. Both exist from the start. Light added: `glowBlend`.
- **In the game: the hulls** (`S.hull`, the HUD's HULLS): a strike wears them 0.35 % an hour, the raiders at a rich
  claim 0.08; under a quarter the group strikes at half strength. Mended wherever it resupplies, a shipyard three
  times as fast (6 % an hour), 1.5 of the budget a point. The XO goes for repairs under 45 %.
- **Music** (js/audio.js: Motherbase's analysis of Wallpaper Engine's spectrum — `AUD.armed` after five seconds of
  sound, beats per band; no sound is ever played; `?demo=124` a synthetic beat). **The user chose (2026-12-15): with
  music a fight's guns fire on the beat, and with music and no enemy the group holds a live-fire drill on the beat; in
  silence everything goes at its own pace.** On the kick the cannon and the great turrets fire in turn, the railguns
  on every eighth; missiles on the mid beats; the point defence in bursts on the high ones; flashes swell with the
  kick. The drill under music goes on for as long as the music plays (the user: all the time, not in rounds), the place's
  own work beside it, and costs nothing. Properties `music` (off: never), `audiosensitivity`.
- `tests/battle.spec.js`; sheets `-g battle`.
- **A ship that moves is hit where she will be, and harmed only when hit** (the user, 2026-12-18: guarding the miners the shells never touched
  the skiff and she was gone — her harm was counted as each shot left the gun): `BATTLE.lead` aims a shell or a tracer ahead of her by her
  way (`c.vel`, js/work.js), `landOn` counts the harm when the shot gets there and she is still where it was aimed — a small blast on her (a
  third of the tracers a flash), a simulated round's mark at an exercise. A wreck drifts on her own way (40 m/s at most).
- **An ambush on a flight** (`S.trip.amb`: one flight in ten of the short, one in three of the long, at a share of the
  way; `SIM.ambush`): munitions and hulls are spent, far more of the hulls with no munitions. Live, three skiffs fly
  with the group under its burn for a couple of minutes (`ambushT`, `WORK.ambush`: in the group's own frame), the guns
  free, no ship turned from the burn; away, it is only counted.
- **Damage that shows** (`BATTLE.dmg`): the game keeps one number for the hulls; each ship's share is read from it —
  the same ships always take the most (the save's seed; the flagship the least). Over 35: lights failing, a vent
  streaming from her side. **A vent is puffs of white gas** (`BATTLE.puffs`, a pool of 56 glows of the flashes' kind made at the
  start, `puff`: out of her side in a cone, swelling as they thin — the user, 2026-12-18: four rods in a line read as a dashed line). Over 70: out of action — dark, her guns still (HUD: "1 OUT"). Mended with the hulls.
  (No ship is lost for good: that comes with the requests for ships, stage 7.)
- **Standing** (`S.standing`; the MENU's card): **the Covenant** — every hour inside one of its zones is held against
  the group (0.25), forgotten slowly elsewhere; at −25 it fires: its place fights as a base does, its guardships come
  out, munitions and hulls are spent there, and it offers nothing. **The Consortium** — a trusted group is offered more
  of its missions and granted more for them; from +15 one of its cutters fights beside the group at a rich claim.
- **Not done**: the base firing from guns of its own; hits that leave marks; a tactical overlay; the Consortium as a
  rival over claims.

## The group grows (`js/sim.js`, `js/group.js`, the GROUP tab) — stage 7 (its second design)
The first design (guns or missiles for a whole ship, marks, one long list) was shown; the user then asked for this one (2026-12-15):
- **The group is the game's** (`S.ships`: class, crew aboard, experience 0–100, `fit` — what each of her three groups of
  mounts is for, `up` — her improvements; js/main.js builds the formation from the save's). `S.fp0` is the firepower the
  game began with; what the group does to a base is measured against it (`power`). A save of the first design is read.
- **A new ship is asked of the command at a shipyard** (`order`; `CLASS`: the budget, the rating she wants, the hours to
  build — **a corvette an hour, a battleship a day**, the user's numbers) and joins when the group lies at a yard and she
  is ready; it may leave meanwhile. **Joining while the group is there, she is seen to** (`GROW.join`): she comes off the
  yard beside its building dock and flies to her slot as a ship on an errand does; the camera is cued to her.
- **Weapons: three roles, three groups of mounts** (the user: "point defence too, and a choice of what goes where — the
  mounts in three groups, all the turrets of a group changed"). `ROLES` (js/ships.js): guns / missiles / pd, and the
  weapon of each on a mount of each size — S `auto` · `rack` · `pdc`; M `gun` · `launcher` · `flak`; L `heavy` · `salvo` ·
  `bastion` (the last two are the M ones twice the size, `grown`). `ship.groups` — bow, midships, stern, by where the
  mounts stand (mounts abreast stay together); `ship.fitGroup(g, role)`, `ship.roleOf(g)`. In the game (`refit(i, g, role)`,
  150 a group, at a yard): missiles strike harder and cost more munitions and hulls; point defence spares the hulls and
  strikes less. **A new ship has the roles her groups were built with** (`SIM.BUILT`, held to the models' `roleOf` by tests/group.spec.js;
  the user, 2026-12-20: BOW read "point defense, as built" with no button lit, counted for nothing, and DEFENSE cost 150 for nothing seen);
  a save's "as built" (null) is read as them and its `fp0` scaled by as much, so its power stays. **In a fight a mount does what it is for** (js/battle.js): point
  defence throws tracers at what comes in, guns fire shells, missile mounts launch missiles that steer.
- **A ship's systems** (`UPS`, three steps each, at a yard; the user: no marks — "the general improvement goes to modules
  of its own"): the main battery (what is built into the hull: a tenth more of her firepower a step), **the drive — a
  percent more thrust a step for the whole group** (the user: a small bonus to all, else it is felt only when every ship
  has it; `NAV.accel` = `SIM.ACC` × `thrust()`), armour (the group's hulls wear a percent slower a step), and the working
  gear of the mining ship, the tanker and the repair ship.
- **The flagship's modules** (`MODS`, built anywhere over three or four hours, seen under her dock hull — a frame of
  girders with welding sparks, then the thing): the bunker, the ore works, the quarters. They are on her own page.
- **The GROUP tab has three of its own** (the user): REQUEST (new ships, what is being built), UPGRADE (**a ship is picked
  first — the camera goes to her and stays, `CAM.hold`, so the turrets are seen to change** — then her mounts, her
  systems, and on the flagship the modules), PAINT (empty until stage 8).
- **More of a kind**: a second mining ship half as much ore again; a second tanker a tenth less reaction mass; a
  repair ship mends the hulls a little anywhere.
- **Crews are numbers** (the user's rule): a complement by class, how many are aboard; they fall with the hulls
  (`casualties`), are made up where the group resupplies (3 % of a complement an hour, half a budget a head), and
  learn — per ship — in a strike, at a rich claim, in a drill, in an ambush. A short crew fights worse.
- **The radio** (`radio(from, text)`: lines in the log with who speaks — no light-lag, the user's word): the command
  grants a request, the yard hands a ship over, the Covenant closes its zones, the Consortium offers its cutters, and
  **after a break of a day or more Earth says the group has not been heard from**.
- **An idea kept for later** (the user, 2026-12-15: "do nothing yet"): in the browser (not Wallpaper Engine) background
  radio chatter cut from open recordings. Found: NASA's own uploads at archive.org (Mercury, Gemini, Apollo air-to-ground
  and flight-director loops, Shuttle and ISS items, marked public domain), NASA's Artemis audio library, the Apollo 11
  loops of "Explore Apollo"; military: DVIDS audio (public-affairs material mostly, not radio traffic). A sound file
  must be packed as a script (see "The maps are packed as scripts").
- `tests/group.spec.js`; sheets `-g "group (tab|upgrade|flagship|join|modules)"`. Not done: ranks; the tactical overlay;
  ships lost for good; the yard's dock does not open for the ship that leaves it (she starts beside it).

## Looks (`js/hull.js`, `js/group.js` `DECAL`, the PAINT tab) — stage 8
- **Paint is in the shader, not in the geometry.** A painted face carries in `aKit`'s fourth number which of the fleet's
  paints it has (`HULL.slots`: 1 hull, 2 the darker hull, 3 plates, 4 the stripe; found by its colour as it is written).
  A ship's uniforms give each its colour (`c1`…`c4` — the fleet's own until a scheme is chosen, so nothing else changed),
  and a **camouflage** lays two tones (`cc`, `cd`) over the first three by a pattern in the hull's own space (`pat`:
  splinter, dazzle, blotch). No shader is made by repainting; `GROW.paint` sets the uniforms.
- **The game** (js/sim.js): `S.paint` (scheme, camo, stripe) is the group's; a ship may have her own (`s.paint`). Six
  schemes, three camouflages, six stripes (`SCHEMES`, `CAMOS`, `STRIPES`). Paint costs nothing, anywhere. The flagship's
  boats wear the group's.
- **Hull numbers and names** (`s.no` from 101 by joining, `s.name` from `NAMES`: the flagship's, the warships', the
  auxiliaries' — rivers; ships have names, crews do not). No keys in Wallpaper Engine: NEXT NAME takes the next one free.
  On the hull: **one canvas and one material for the whole group** (`DECAL`: ten rows, a row a ship), a quad on each
  flank showing her row, laid where rays from the side find her forward flank flat enough (three sizes tried).
- **Citations** (`AWARDS`, `S.awards`; "rewards" of the plan): eleven, for what the group has done (missions, bases,
  an ambush, the rating, ore, guards, convoys, ten ships); told on the radio by Earth, **worn as ribbons** beside the
  name on every hull, and each opens a scheme, a camouflage or a stripe.
- The PAINT tab: the whole group or one ship picked (the camera goes to her), then scheme / camouflage / stripe; the
  citations listed under the list. Sheets `-g paint`.
- Not done: text only on the two flanks (in shadow it is not read); no free typing of a name; the showroom has no paint
  buttons; station and faction hulls are never repainted.

## The finish — stage 9
- **The soak** (`tests/soak.spec.js`): three hours of the screen's time with the XO at the helm, the time-lapse (`pace=0.1`) and a
  synthetic beat (drills, fights), the paint changed every minute — some twenty places and missions. The group is put back at the
  Earth before and after, and the two counts held to each other: geometries, textures, objects in both scenes; the save, the log
  (30) and the places found stay small. First run: 148 / 35 / 380 before, 146 / 35 / 380 after.
- **The preview** (`preview.gif`, project.json `preview`): `-g "preview gif"` films three (`drill` — a destroyer over the Earth,
  `group` — the group over the Earth, `strike`) into `test-results/preview-*.gif` with `tools/gif.js` (Pit Wall's writer); the
  one chosen is copied to `preview.gif` (under 1 MB: the group's, 0.74 MB). **Since 2026-12-21 it is `-g "preview gif flyflag"`** (the user:
  little movement, hard to see what goes on): a camera of its own beside the flagship on her sunlit side, turning slowly round her, the orbit over
  the Earth ten times its pace (sixty was too quick) — the ground and the clouds run below; 320 px, 28 frames at 0.12 s, 0.97 MB (`RIGS`).
- **The README** shows the game and its properties; its pictures are `docs/screens/*.jpg`, made by `-g readme` (each sheet waits for
  the group to be in sunlight over the day side; the interface's ones are the page photographed).
- **No 'Start at' property any more** (the user, 2026-12-19: removed from Wallpaper Engine's properties): a new game begins where `CFG.loc` says (`?loc=` in the tests and sheets); `SIM.startAt` and `CFG.locNew` are gone.
- **Frame times — not measured here**: the Browser pane counts as a hidden page (no frames at all; `perfReport` gave 0 frames).
  To be measured by the user in Wallpaper Engine on both PCs (`perfReport(60)`, `perfFlags({ gputime: true })` + reload).

## The app and the telephone — stages 10 and 11, and the desktop interface looked over (the user, 2026-12-16)
- **The app** (Pit Wall's way): `manifest.webmanifest`, `sw.js` (the network first, a kept copy without a connection; a `?v=N` file never
  changes under its name, so it is served from the copy; the planets' maps are kept as they are asked for), `favicon.svg` (our own mark: a
  planet's limb, an orbit, a ship on her burn) → `icons/icon-32|192|512.png` (`-g icons`). `appInit` (js/main.js) puts them in only in a
  browser over http(s) — never in Wallpaper Engine, never from a file, never under the tests unless `?app` (`?app=0`: never).
- **The settings of a browser** (`js/settings.js`, Pit Wall's drawer; `js/properties.js` made from project.json by
  `tools/gen_properties.py` — **run it after changing a property**): a gear (bottom right on a desktop, top right on a small screen), every
  property but 'Start at' (the user, 2026-12-16: a new game's place is no setting of a browser's); **the music, as the other wallpapers have
  it** (Danger Close's `FILE_AUDIO`): a demo beat with its tempo (`AUD.demo`), or an audio file played in the drawer — play, pause, stop,
  seek, volume — and heard through Web Audio as Wallpaper Engine's 128 bands (`AUD.feed`); the guns follow it as they follow Wallpaper
  Engine's; only what differs from the default is kept (`eftf.settings`) and given at the start, so the XO and the clock
  chosen in the game are not undone at every start. They go through `applyUserProperties(p, 'web')`, which does not set `CFG.we`. Install
  and reset at its foot. `tests/app.spec.js`.
- **The board scrolls** under a wheel or a finger wherever there is one (▲ ▼ for Wallpaper Engine only — not shown in a browser, the user,
  2026-12-16); the picture alone takes no
  gestures (`#c { touch-action: none }` — it was the whole page's, and the user's telephone would not scroll the board). The tests swipe
  with the touch screen's own events (`Input.dispatchTouchEvent`): a synthesized scroll gesture scrolls nothing in their Chromium.
- **The page starts once every script has run** (`init` on `DOMContentLoaded`): the settings are in before the game starts.
- **The interface** (the user: "the buttons so narrow MISSIONS almost spills out; the menu on the right cannot be closed and hides the
  view; in Wallpaper Engine let it hide by itself"): the column is 344 px, the tabs padded; **the open tab pressed again puts the board
  away**; in Wallpaper Engine, **with the property `autohide` ("Hide the interface", off by default: the user,
  2026-12-19, as Motherbase has it)**, it dims after `UI.DIM` 20 s with the pointer off it and is gone after `UI.HIDE` 60 s (no click lands on it then), back
  when the pointer moves, clicks or touches within `UI.OVER` 12 px of one of its panels, hidden or not (`UI.near`) — a move over the scene
  does not count (the user, 2026-12-19: the mouse moves over the windows all day, it would never go) — the route map stays (a property of its
  own). **Counted from the last such event, not kept while the pointer rests there** (the user, 2026-12-20: it never went — Wallpaper Engine
  sends the page nothing while the pointer is over a window, so a pointer left over the board "rested" for ever). **An open tab is put away
  after `UI.CLOSE` 90 s of it** (the user, 2026-12-20), in Wallpaper Engine, the property on or off; a press on the column counts as use.
- **In a browser none of it hides**: `CFG.autohide` is never set there, and `classList.toggle(name, undefined)` flips the class — `dim` and
  `gone` came and went every frame, the interface faded under the mouse (2026-12-20 to `v=257`; a player's comment, 2026-12-25). **The second
  argument of a toggle is always a boolean.**
- **The taskbar's room** (the user, 2026-12-19: "in WE there is no room for the taskbar and the map is cut"): the property `taskbar` ("Taskbar
  space, px", 0–120, 48 by default, Wallpaper Engine's alone — `src === 'web'` is ignored and the browser's drawer skips it) → `setTaskbar`
  in js/main.js: `CFG.tb` and the CSS variable `--tb`. `#ui`, `#marks` and `#sysmap` end `--tb` above the bottom (`MAP.size` draws its
  canvas that much lower; the board's and the map card's heights take it off too), the route map stands above it, the isometric marks'
  edge frame is moved up by it (`tbY`, `hy` in `MARKS.update`); the picture itself stays full. `?tb=48` shows it in a browser. Panels are darker (0.72) and the section heads carry a shadow: over the
  Earth's clouds they could not be read.
- **A small screen** (`UI.layout`: `body.small`; `phone` — narrower than 700 px and held upright; `flat` — lower than 480 px): larger
  targets, the board scrolls under a finger (no ▲ ▼), the safe edges of a telephone. Upright the books wrap across the top, the board is a
  sheet along the bottom with the tabs under it (the thumb), closed at the start, the route map at the top right and hidden while the sheet
  is open; a ship held for an upgrade or paint is framed above the sheet (`CAM.up`). Sideways: a narrow column on the right. The route map
  is smaller on a narrow screen (`CHART.size`). Sheets `-g "ui "` (a desktop at two sizes, a telephone upright and sideways, the settings).
- Not done: the welcome / help; the save's import and export (the settings have no SAVE section yet); the camera does not keep a
  subject clear of the board on a desktop except when one is held.

## Optimisation — stage 12 (begun 2026-12-16)
- **The low preset holds 30 frames a second, the high one 60** (`fpsLimit`, Pit Wall's; Wallpaper Engine's own limit wins). It held 60
  everywhere, so on a telephone `RES` fought for 60 and drew the picture at half its size — the user: "the resolution on the telephone is
  simply awful". `tests/boot.spec.js`.
- **Measured on the UHD 770 PC** (the Browser pane shown and the PC unlocked — a hidden or locked pane draws no frames; WebGPU, 1920 × 1080,
  `perfReport`, nothing else running): the low preset over the Earth — 30.0 fps steady, p95 40 ms, no hitches, the resolution kept whole,
  the processor 0.5 ms of steps and 3.1 of drawing, 184 draw calls, 0.56 M triangles; **the anchorage, the heaviest place** — 30.0 fps, no
  hitches, **the card 8.0 ms a frame (p95 10) of 33**, 310 draw calls, 0.99 M triangles. The high preset at the anchorage: 45 fps, the card
  18 ms (p95 19), hitches — the high preset is not for this card, as `auto` decides.
- **Measured on the user's telephone** (2026-12-16, `?perf=120&gputime=1` on the hosted page: Adreno 750, Chrome 158 for Android, WebGPU, the
  low preset by `auto`, 360 × 702 css, device pixel ratio 3.5, on a burn from the yard): 30.1 fps steady, p95 33.3 ms, max 49.8, no hitches
  of 3598; the processor 0.8 ms of steps and 9.8 of drawing; **the card 4.5 ms** (p95 5.7); 128 draw calls, 0.26 M triangles — drawn at
  1.25, a third of the screen's pixels. So **on a telephone the low preset is drawn at 2** (`CFG.phone`: a coarse pointer and a small
  screen); `RES` takes it down where one cannot keep up. To measure again at 2.
- **Video memory** (the user, 2026-12-16: "is it not a lot? there are hardly any textures"), measured by what WebGPU is asked for and the process's own, the high preset, 1440p: over the
  Earth 1.3 GB of textures (2.0 the process), at Titan 0.8 (1.3), the low preset 0.3 (0.6, without the fine maps). The Earth's three 8k maps 510 MB, the two passes with
  their samples 395, the sky 128, the shadow map 128; every ship's geometry 50–70. **176 MB taken off with the picture the same**: the clouds' map in one channel
  (js/space.js), the shadow map's unread colour in one channel (js/main.js). Tried and not possible: the far pass in `rg11b10ufloat` — three gives a target without alpha
  no alpha in the shader, and every additive material of the far scene fails. Left, at a small loss: the night map at 4k (−128).
- **The second round, on the RTX 5080** (the user, 2026-12-16; measured in headless Chrome, WebGPU, 1440p, the high preset):
  - **A map's picture is let go once it is on the card** (`MAPDATA`: an `ImageBitmap`, `loadMap`'s `onUpdate` closes it and keeps its size alone): an
    `<img>`'s unpacked copy stayed with the browser, 120 MB of video memory over the Earth. **The city lights in one channel** (`SPACE.lights`): the map's
    red, linear, in half floats, its smaller copies made here from the linear light (averaged in sRGB a town from afar had half its light) — 86 MB for
    171; the colour by the brightness and the distance (`LIGHTS`, js/planets.js), fitted to the map's own.
  - **The far pass keeps its samples on the high preset**: without them the Moon's and Saturn's edges are steps at 1080p and 1440p, hardly at 4K (−155 MB at
    1440p, −350 at 4K). The low preset has none anyway.
  - **`VSYNC` left a frame out every eight seconds** (33 ms at 60 Hz, 24 at 164): the browser gives tenths of a millisecond, the median of 90 of them was
    off by as much, and the error added up. The mean now, and whole frames counted from the one just shown.
  - **`AUTOQ` put an RTX 5080 on low for good** while tests ran beside it. Late frames are the game's only if the card or the page needs over 0.6 of the step;
    three slow windows running; tried afresh after three days; an old verdict of low is not believed.
  - **Made ready unseen** (`UNSEEN`, js/sets.js): the first frame a thing is in takes 15–90 ms. Its parts are drawn beforehand at a size nobody sees, one a frame, in
    the dark between two shots all at once. For **the next ships of a fight** (`WORK.prepare`, `spares`: built in the dark, the wrecks' pieces cut there too) and
    **the place at the other end of a flight** (`SETS.at(loc, true)`: the hull at once, what is moored to it and its platforms one a frame).
  - **Whatever the dark between two shots hides needs a way without it** (the user: "you have not forgotten the isometric camera?"): the isometric view, a ship
    held by the player and a long shot have no dark. There: one thing every three seconds, early.
  - **The isometric camera is three's perspective one with an orthographic matrix** (`IsoCamera`, js/camera.js): by the camera's kind three made everything ready
    anew at the first change of view — one frame of 3.2 s; none now. Never put an `OrthographicCamera` in the near pass.
  - Not done: a great station's own hull is still one frame of up to 270 ms, once a flight (unseen but where there is no dark).
- **A ship let go from the interface** (the user: after a ship picked for an upgrade the camera stayed on her once the menu was left — the
  held shot ran its 40 s): letting go cues a new shot at once (js/ui.js). `tests/group.spec.js`.
- **Measured on the RTX 5080 PC** (2026-12-14, headless Chrome, WebGPU, 2560 × 1440 at 164 Hz, the high preset, a light game using 16 % of the card
  beside it): with the 60 limit 54.7 fps steady (every third frame of the screen), p95 18.3 ms, no hitches, the resolution whole. Unlimited: the
  anchorage 309 fps (p95 4.8 ms), Titan 398, a battle at the Trojans 356, the Earth 325; the processor 0.2–0.35 ms of steps and 1.9–2.9 of drawing.
  Right after the start a battle had 12 hitches, the longest 133 ms. Still to measure: in Wallpaper Engine itself.

### Real lights for the flashes (the user, 2026-12-26: "make the clustered light")
- **On WebGPU a gun's flash and a blast are real lights** (`clusteredLights`, `GLOW`, js/main.js; `renderer.lighting = new THREE.ClusteredLighting`,
  as in Code 3): the card sorts them into tiles of the screen and slices of depth, a pixel reads those that reach it. They light everything the
  Sun lights — hulls, stations, rocks, wreckage, missiles — and all of them add up (before: the strongest one, on ships alone). Point lights come
  and go and no shader is made (0 pipelines in 70 s of a fight). `?glow=0` / `perfFlags({ glow: false })`: off.
- **`BATTLE.light(p, col, I, R, life)` is still the one way to ask** (p in LOCAL; as bright as I at its middle, half at R, gone at 6 R). New ones: a
  railgun's muzzle, a launcher's missile leaving, the great blast at a base's end. Over the cap the weakest goes, not the oldest.
- **WebGL 2 keeps the old way** (`U.blast*`, `BATTLE.lightHulls`): there every light in the scene is a part of every shader. The term is left out of
  the hulls' shader on WebGPU (`GPU.lights`, asked when the shader is written).
- **The cap (`GLOW.CAP`: low 16, high 32) is also what one cluster holds**: with 16 a cluster and more lights about, those left out ended at
  the tiles' edges — squares on the tanks. Never set the two apart.
- **tools/three-clustered.js is this project's own now** (the siblings' copies differ): the camera's kind read from its matrix (`IsoCamera` is a
  perspective camera by class: its lights would have gone to the wrong tiles), a fall-off of 1 / (1 + (d / R)²) with R in `decay`, no compute
  while nothing burns. After changing it: `tools/build_three.ps1`.
- **Measured on the UHD 770** (low, 1920 × 1080 whole, WebGPU, frames driven by hand and the card's own timestamps, median): the anchorage filling
  the frame 12.3 ms → 12.6–14.3 with no light, 17.4 with 16 on one spot; a fight ●●● at the den to a beat, 70 s: 10.3 → 13.0, p95 12.3 → 20.9, the
  longest 22 ms of the 33. Not measured: the RTX 5080 on high, the telephone. `tests/lights.spec.js`.

### The fight seen better, and other fixes (the user, 2026-12-16)
- **On-board cameras clear of the hull** (the user's screenshot: a camera inside the tanker's tanks): heights and offsets from her whole
  extent, each view aimed at a point of her further along (she stands in the frame), tried twice as far out, kept only if the hull leaves
  the view open (`CAM.clear`: no hull within 2 m, the middle of the frame and most of its upper rows free nearer than a quarter of her
  length); none under her keel (her shadow side). Rays through the frame in `tests/fleet.spec.js` hold every class to it.
- **A ship let go from the interface** cues a new shot at once (the held close shot ran on for its 40 s).
- **The tactical plot** (`CHART.radar`): in a fight the route map is the group's own plot — its way up, rings at round ranges, ours as
  arrows by their bows, the enemy red, the base a square, missiles, the drill's targets (no sweep line: the user).
  Our boats out (shuttles, tugs, drones) small blue dots (the user, 2026-12-16).
- **Markers on the enemy** (`MARKS`, js/battle.js; the property `markers`, on by default, `?marks=0`): brackets, the name and the range.
- **Markers in the isometric view** (the user, 2026-12-18; they were not drawn there at all): the enemy's too (red) and, each its own
  property, **our ships** (`markersown`, `?marksown=0`: blue, her name — her class without the game) and **allies** (`markersally`,
  `?marksally=0`: green, a guardship or a cutter fighting beside the group, the haulers escorted or in convoy, with the range); ours and
  allies a small diamond of one size. The isometric frame holds the group: **an enemy or an ally out of it is marked at its edge**, the
  way it lies (`edge`). **Marks too close together are one** (each within 48 px of another of its side): the largest named and how many
  more ("DESTROYER +1", "3 × RAIDER SKIFF"), the nearest's range; words that would lie over others go lower. Sheets `-g "iso marks"`.
- **The director in a fight** (`CAM.fight`): cuts in 18–28 s (the user, twice: less quick, yet quicker than the 28–52 outside one; it was 7–17, then 14–24); a ship that fired these four seconds weighs three times, one that did not a
  quarter; the enemy's ships are subjects; the kind `foe` — over a subject's shoulder at what she fights (`aimOf`); **gun cameras**
  (`gunShot`, a cut in five, 11–15 s): behind and above a mount that has just fired, along its line of fire, the great mounts likelier; on-board
  shots rarer (8 %).
- **Tracers with a body**: bright at the head, dying along the tail (the bolt material), never thinner than 1.5 px nor shorter than a dash
  however far the camera (`put(..., grow)`), a hot head on every shell and tracer; 900 instances. **The least width is a pixel and a half
  of the camera in use, and a streak made wider is dimmer** (k = √(w ÷ the least), at least 0.3; `px`: the lens and the drawing buffer's
  height, the isometric view's own frame — the user, 2026-12-21: on a flight with music, from astern with a long lens at 1440p, tracers of
  0.6 px were drawn 5 px wide at full light; the least was 1.2 mrad whatever the lens, the screen or the view). The dash's least length stays
  by the angle (0.02 rad; 30 px in the isometric view). Sheet `-g "fight tracers far"` (1440p, a fixed camera astern at fov 20). **Never longer than the way it has
  flown** (`s.p0`, `put`'s `max`), and **a shot leaves from the barrels' end** (`S.muzzle`: the gun geometry's own reach, `t.arm.tip`, at the
  drawn elevation `t.ev`; it was 16 / 7 / 3.2 m by the mount's size, inside a great gun's 23.6 m barrel — the user, 2026-12-18: tracers began
  behind the gun). `tests/shots.spec.js`.
- **DOCKING** (`WORK.docking`): while the flagship comes in to a pier or the tanker alongside, before RESUPPLYING; the director shows the
  flagship coming in six times in ten.
- **Music on a flight** (the user: "I liked the ambush on a flight"): **a drill all the way while the music plays**, as in orbit, and every
  `BATTLE.RAID_GAP` 6–10 min raiders shadow the burn for two or three minutes instead (`BATTLE.fl`: `raid`, `end`; a bout ends with its skiffs;
  after the game's own ambush the drill again) — the user, 2026-12-21: it was in bouts with lulls of two to five minutes, half of them raiders,
  and in WE the drill seemed to stop though the music went on. For the eye only — nothing spent (the game's own ambushes stay as they were).
  Railgun ships never turn from a burn.
- **The card of the time away** says "Now on the way to …" when the group is under way (it named the place left). It says nothing when there was no flight (the user, 2026-12-17: "The group kept its station" read oddly).
- **The markers are a thin diamond** with a tick at its top and bottom points and a leader down to the name and the range (the user: the
  corner brackets were another wallpaper's).
- **Shots against the Sun** (the user's screenshot at the yard: every shot backlit): a far planet's disc with the Sun behind it (its night
  side) is taken for the stars, a neighbour with the Sun behind it is no background, and straight into the Sun (a sunrise over the limb too)
  is rarer (`sun` 0.9 / 0.4) — the lit test used to fail every try of such a kind and take the last. `tests/fleet.spec.js`: under 15 %
  against the Sun and under 15 % into it, at the yard, over the Earth, at the Moon.
- **The group never upside down nor on its side** (the user, 2026-12-17, at Neptune): a shot of a neighbouring body took that body's pole for
  the frame's up — now only Jupiter's and Saturn's (their bands and rings level), and any pole (a planet's whole disc too) is taken the way
  nearer the group's own up, and not at all when it lies across it (`s.psign`; a moon in its planet's equator). `tests/fleet.spec.js`.
- A base gets no diamond (plain enough to see): its name and range only.
- **Ranks** (`SIM.RANKS`, `rank`, `rankFor`, `promote`; the user: the rating a number underneath, a rank in the interface, each with its
  insignia, from an officer's): Lieutenant 0, Lieutenant Commander 4, Commander 10, Captain 20, Commodore 35, Rear Admiral 60, Vice Admiral
  100, Admiral 160, Fleet Admiral 250 — the thresholds are the ratings the classes ask for (the miner's 6 became 4), so REQUEST says
  "commander and up". The insignia (`UI.badge`): sleeve lace of our own — stripes, a thin one for a lieutenant commander, a broad one for
  flag rank — and an orbit above them, inline SVG; on the books and on the MENU's RANK card (what the next asks). A promotion is told on the
  radio (`S.rk`, the rank held). The citation for a rating of 20 reads "Promoted to captain".
- **Missile cells that open** (the user: a turret stood on the flagship's cells; "a launch from the VLS with the hatches opening and the
  missiles leaving, and a shot following a missile"): the flagship's cells are four columns now, clear of the guns at 218 (a test holds every
  class: no mount within its barbette and 2 m of a cell). Each cell's place is kept (`B.cells`), its mouth dark, and **its lid an instance of
  one mesh a ship** (`lids`, hinged on the cell's edge; `S.cells[i].want` opens it over 0.7 s; `S.cellAt`). **A salvo** (js/battle.js `sh.vls`):
  two to four cells open, a missile leaves each in turn along the cell and turns on the target, the lids close; at a base, at a skiff of a
  raid or an ambush (a ship without cells fires from her side as before). **The director**: now and then (`CAM.salvo`, a third of the salvos, once in `SALVO_GAP` 90 s at most, never into a shot younger than 10 s — the user: at a station's defense a launch every forty seconds, each cutting the shot before short; it was 45 % of every salvo) a shot from off
  her side over her lit cells, the Sun behind the camera, never over a salvo or a missile already shown; 2.4 s in it cuts to **riding one of
  the missiles** (`chase`: behind and above her, the way she goes ahead), away before she strikes (700 m: the flash would fill the frame).
  `CAM.cue({ make })` is a shot made by whoever cued it.
- **No code behind a line comment**: a guard in `tests/repo.spec.js` (the trap caught us five times) — it reads every line of js/.
- The tactical plot has no sweep line (the user).
- **A missile has a body** (the user: "just a beam"): 6.4 m, a nose, four fins, a band of her side's colour, in a hull material of its own
  (`BATTLE.bodies`: ours and theirs, 20 each, the Sun lights them); the glow is her exhaust behind her — **a cold launch** from a cell (lit
  0.45 s out), and never longer than the way she has come (it showed through small hulls).
- Sheets `-g "fight "` (wide, foe, gun, raid, flight, salvo, chase), `-g board`, `-g "flagship cells"`.
- **A flight taken up mid-burn** (a save, the page started anew; the user, 2026-12-16): `FLEET.snap` puts every ship on her course with her
  drive lit — she was turning from her orbit's pose, the small ones done in seconds and burning while the flagship still turned; and
  `WORK` calls everybody in at once on any move but a departure. `tests/sim.spec.js`.
- **A ship handed back** (the user, 2026-12-16: "no button to sell a ship — fill every slot and no new one can be had"): `SIM.retire(i)` at a
  shipyard, never the flagship, half her class's cost back to the budget (`backOf`), her crew with her, the yard says so on the radio; on
  her UPGRADE page HAND BACK, asked twice (SURE?). On the screen (`GROW.part`, `leaving`): each `FLEET.ships` entry knows its record
  (`sh.rec`, matched afresh by place when the list is a new game's), so the one gone is found; she flies off to the yard on her drive and
  is let go there; those after her take the next places in the list and fly to their new slots (an errand that ends away from a slot that
  moved meanwhile flies on to it, no jump). `DECAL.mat` is kept (`userData.keep`): it is every ship's. `tests/group.spec.js`.
- **A promotion on a card** (the user, 2026-12-15): `SIM.promote` sets `SIM.promoted` (never with the XO on); `UI.promo` shows `#promo` —
  PROMOTED, the insignia, the rank — outside `#ui` (so it shows when the board has dimmed away), gone by itself after `UI.PROMO` 9 s or at a
  click, and only once the card of the time away is gone. **That card goes by itself too** (`UI.AWAY` 30 s, fading over the last).
  `tests/group.spec.js`; sheets `-g promoted`.
- **The splash on a telephone** (the user: crooked): two lines, EARTH FLEET / TASK FORCE, the spacing balanced; `-g splash`.

### A code review (2026-12-17; the user: "fix what you think right — it closes stage 12"), and the user's fight requests
- Code that had gone behind line comments put back: the flagship's ports on faces 2 / 4 and her hatches at 245 / 236, `?aa=`. The guard in
  `tests/repo.spec.js` now also sees a bare call and a guarded assignment after a `//`.
- **The chart is the route map in a fight that is not a real one** (`BATTLE.real`: not a drill, not a bout for the eye on a flight).
- **The bolts' order**: missiles' trails and the vents are drawn before the shots, so at the cap (900) it is the farthest tracers that go; a
  tracer's hot head is drawn only near enough for it to show; a missile's body has her own direction (`_bv`).
- **`CAM.clear`** reads a thinned cloud of her hull (some 6000 points, kept on the ship: `CAM.cloud`) and stops once the answer is known; an
  on-board shot tries its views one by one, the likelier first, till one is open (it tested all ten every cut: a frame lost).
- **The markers** are placed once a frame, just before it is drawn (`MARKS.update` in `frame`, the camera's matrices brought up to date), and a
  style is written only when it changed. Tests call `MARKS.update()` themselves (no frames in them).
- **The `foe` shot** aims at a base's middle (not where the guns wander over it), turns to a new target smoothly (`s.fd`), and a base as the
  subject looks at the nearest of ours (it looked at its own middle: the camera stood inside it).
- A ship knocked out mid-salvo shuts her lids; over a Covenant settlement fought for the marker and the plot name it, not "raider base"
  (`BATTLE.cov`); the insignia's lace is squeezed under its orbit for flag ranks; lids only on ships (`shipEnd({ lids: false })` for stations
  and platforms), let go with her.
- **A missile's blast** (the user: "an explosion on a hit"): `BATTLE.boom` — a white core, an orange ball gone in a second, glowing
  fragments; smaller where one is shot down. 40 flashes in the pool.
- **Riding a missile** (the user: the camera went through the raiders' station with her; and none under five seconds): `CAM.rideD` — to
  700 m off her target and 450 m off a station's or base's hull; `rideT` from her drive (+90 m/s² to 460); under five seconds of riding, no
  chase. Never over a ship the player chose or a shot cued meanwhile.
- **Her exhaust bends with her** (the user: it did not curve in a hard turn): a point every 8 m of her flight, streaks from one to the next
  back to 110 m, dimmer and thinner to the tail.
- The skiffs at a rich claim pick their next place on their own side of the group (`WORK.offPath`): a way to the far side cut through it.
  Boats on supply go on to an escort in turn, not by chance.
- Sheets `-g "fight boom"`, `-g "ui desk rank"`.

### TIME made over, and hidden with SKIP (stages 13 and 15, 2026-12-17)
- **A new game begins at Brisk** (`SIM.RATE0` 10, the property's default too; the user, 2026-12-17: the most comfortable); a saved game keeps its own; the time-lapse of the tests (`cine`) is untouched.
- **TIME shortens, it does not speed** (the user, 2026-12-16): the date always runs with the clock now (`S.extra` only in the time-lapse);
  `S.rate` (`RATES` 1 / 10 / 100 / 1000, named `TIMES`: Realistic, Brisk, Fast, Very fast) is how many times shorter a flight and the work at a
  place are — **a flight more, the work less** (the user, 2026-12-17: `WORKR` 1 / 3 / 10 / 30 for the work). A flight is shorter as if her drive pushed `rate²` times harder (`SIM.drive`: `NAV.accel` = `ACC` × `thrust()` × b², `NAV.boost`
  = b; the date then follows the flight's own physics at `NAV.rate` 1); **a flight under way keeps the TIME it began with** (`S.trip.b`), the
  new one counts from the next — so a save taken up mid-flight plans the same flight again. On station the hours go `WORKR` times quicker
  (`SIM.rate()`, `work(dt · R)`), the picture at its own pace. The map shows her real drive and speed (÷ b², ÷ b). A shortened flight earns that many times
  less for the distance (`m.k` ÷ `tr.b`). The card strikes the grant for the distance through **only for a skipped flight** (the user, 2026-12-17: TIME's
  cut is not to be told every time; a near mission's "+0" struck through read as a fine). The property `timescale` has the words.
- **TIME and SKIP THE FLIGHT are hidden** unless asked for (the user, 2026-12-15): `CFG.timectl`, the property `timecontrols` ("Time controls
  (TIME, SKIP)", off) — in Wallpaper Engine and the browser's drawer alike; `timescale` (the TIME itself) is always shown — the switch hides only the menu's TIME and SKIP cards (the user, 2026-12-17).
- `tests/sim.spec.js` "the clock is one to one …".

### New missions, part one (stage 16, 2026-12-17)
- **The game** (`SIM.TYPES`): `defend` "Defend the station" (3–6 raiders) and `sweep` "Clear the approaches" (16–36 mines) are of a new kind,
  `clear` — so many put out of the way at `rate` an hour × the group's firepower, munitions (and for raiders the hulls) spent meanwhile, done
  with the last; a couple of hours, never a siege. `board` "Station inspection" and `lane` "Lane inspection" are hours on station with a
  chance an hour (`contra` 0.35) of **contraband** (`SIM.contraband`: +25 to the mission's grant; she runs or fires — a little munitions and
  hull for that; `SIM.contra` tells the screen). `rescue` "Distress call": offered near only, **her air** (`m.air`: half as long again as
  the flight there and a few hours) is a deadline from the acceptance (`m.dl`); there in time (`lapse`: `m.met`) the shuttles take the crew
  off for an hour or two; too late — the mission is lost and a point of the rating with it. The card says how long her air lasts.
- **On the screen**: `defend` (`BATTLE.kind`) — skiffs come in three at a time at most, as many as are left, and one is knocked out
  (`BATTLE.down`: dark, tumbling, a blast) each time the game counts one; the last as the mission is done. `sweep` — mines and wreckage
  (`BATTLE.mines`: two instanced meshes in the missiles' material, made at the start) drift between the group and the station, a dozen at
  most, blinking red; the point defense fires at them and one goes each time the game counts one. Inspections (`WORK`, role `insp`):
  haulers (`CIVIL_PAL` or the Consortium's) come one at a time — past the group along a lane, or in to a station — lie to, a shuttle goes
  alongside, and they are let go (to the station first); the next comes while one leaves. Contraband: she **runs** — a shot across her bow
  from a railgun ship (`BATTLE.warn`) and she stops, is boarded and let go — or **fires**: `rogue`, fought until she is disabled. The scene
  alone (`?scene=board|lane`) has contraband now and then. `rescue` — a freighter adrift (`WORK.drifter.distress`), lights failing, air
  streaming from two places, an amber beacon; the shuttles go across. A fight that ends sends the skiffs left away. The radar's names:
  DEFENSE, CLEARING, CONTRABAND. `?scene=defend|sweep|board|lane|rescue`.
- `tests/missions.spec.js`; sheets `-g "mission "`.
- **On the way** (the user, 2026-12-17):
  - **Shots are spindles** (the user's screenshots: from afar tracers and a blast's fragments were square, flat-ended columns): `BATTLE.bolts`
    is a lathe pointed at both ends, thickest near the head; trails and vents are rods of their own mesh (`trails`, 700); a blast's fragments
    are thin, short and die as they fly (`frag`); the least width far off 1.2 mrad.
  - **City lights near by are points**: the night map read a little askew by noise (no texel's straight edge), its light gathered into small
    round points (cellular noise) where a point is bigger than a pixel, the map as it is farther off (`fwidth`).
  - **A base's end** (the user: a reward for the wait — some 8 game hours at Realistic): `BATTLE.over` = `END` 12 s — blasts all over
    it for eight seconds, quicker and quicker, its lights failing, the director on the whole of it; then `finale`: a white core brought out
    in front of the rock and a fireball of eighteen billows flung out every way (a flash may drift, `flash(…, v)`; the first was a flat disc
    behind the station — the user), a few blasts more for three seconds,
    sparks, fourteen pieces of wreckage tumbling away for a minute (the mines' wreckage mesh, made large), everything built on it gone, and
    **the rock split** (the user's idea): seven shards of the same stone (`shard`, made one a second during the chain, hidden till then) pushed
    apart from its middle, drifting slowly away and turning. `tests/battle.spec.js` "a base's end".
  - The auxiliaries' names: rivers, winds, lakes, mountains and seas in turn; no Limpopo (a ship of that name is named anew).
  - **The interface's times follow TIME**: a flight's (`SIM.flightH`: with the TIME chosen now, whatever the flight under way keeps), the
    hours on station, what is left of a mission, a ship's and a module's building (`UI.hrs`); a ship ordered is ready that much sooner.
  **The MENU's captions short** (the user, 2026-12-18): RANK the grant and the next rank, STANDING / SECURITY / SIGHTS a line each, BUILD AN
  OUTPOST none; the XO's, TIME's and SKIP's as they were.
  - **An accepted mission given up**: DROP, then SURE? (six seconds), `SIM.drop` — a point of the rating, two for a base, never below none.
  - **A salvo is seen from its start**: when the director takes it (`CAM.salvo`) the launch waits for the shot to fade in (`V.wait`), and the
    missile is ridden only once the last has left.
  - **PLACES lists every place with something at it**, near or far (Venus and Mercury never showed: a distant place was listed only for a
    mission or a supply station); **of the empty orbits the three nearest** (from the Earth: Venus, Mars…); of the orbits found, those a mission wants.
  - **Out of reaction mass where there is none** (`SIM.stranded`: not enough to reach any supply station, none here): CALL A TANKER (asked
    twice) on PLACES — a tanker of the command (`callTanker`) brings enough for the nearest supply station and a little over, two points of
    the rating (never below none); the XO calls her himself. On the screen she comes alongside the flagship's port side a minute and a half.
  - **The group waits for the tanker** (the user, 2026-12-15): once she is called nothing sets out — not the player (GO reads TANKER, PLACES
    has a card TANKER ON HER WAY IN / ALONGSIDE), not the XO — until she casts off (`SIM.tanking`, `S.tank`: cleared by js/work.js as she leaves
    the flagship, `TANK_S` 420 s at most; time away counts it out). She comes only where she was called (`SIM.tanker` = the place). **Her way in
    on the plot**: the tactical plot stands in for the route map while she is with the group (`WORK.called`, `callSay`): TANKER, her range, a
    dashed line to where she lies alongside. Sheet `-g "tanker plot"`.
  - **Guard the miners**: three of the Consortium's mining ships, each at a rock of her own (`m.miner`).
  - **The plot's colours**: friends (the Consortium's miners and cutter, a convoy's haulers) green squares; a hauler not yet inspected a yellow
    square (UNKNOWN) — the plot stands in for the route map while an inspection is held (`WORK.insp`, the head INSPECTION in yellow).

### New missions, part three (stage 16, 2026-12-17)
- **A tow** (`tow`, two legs): a hauler adrift at an orbit; the tugs take her (`join` 1 h), and she is brought to **the nearest shipyard on a
  quarter of the thrust** (`SIM.drive`: ×0.25 while a tow is on its second leg — a longer flight). On the screen she lies dark, the tugs go
  to her; taken, she has a place in the group's own frame (as the escort's haulers) with **two tugs at her sides** burning with the flagship
  (models of her own; the flagship's tugs are hidden meanwhile — `towHid`); at the yard she is let go there and the tugs come home.
- **An interception** (`intercept`): flying to the place named, about halfway (`S.trip.icp` 0.42–0.54) the raider ship is caught
  (`SIM.intercept`: munitions and a little hull; away, counted the same) and the mission is done on arrival. Live (`interceptT` 120 s,
  `BATTLE.kind` 'intercept', INTERCEPTION on the plot) a raiders' hulk (tough) and a skiff are met under the burn in the group's frame;
  at the end the hulk, if she still stands, is disabled (`WORK.interceptOff`).
- **An asteroid turned aside** (`deflect`, hours at a plain claim — `find('rocks')`): the large rock nearest the group (`WORK.defRock`);
  drones sit on its near face and push (`push`: nose on it, drive lit, carried with it), the mining ship cuts at it; it moves off as the
  game's hours go by — up to 6 m/s — and keeps going after.
- `?scene=tow|deflect` (an interception needs a flight: `SIM.interceptT`). `tests/missions.spec.js` "part three"; sheets `-g "mission (tow|deflect|intercept)"`.

### The missions looked over (stage 16's last pass, the user, 2026-12-17)
- **The status line says the mission** (`UI.task`, `TASK`; the user: an inspection said ON STATION and no more): what is held where the
  group lies — a fight first (`FIRST`) — and how far along: "ON PATROL · 3 h 36 min to go", "DEFENDING THE STATION · 2 of 5 raiders",
  "DISTRESS · air for 3 h", "THE TUGS TAKE HER IN TOW · 30 min"; the place's own work after it (resupplying, mining) when there is
  some. What is seen of it now (`WORK.say`): a hauler coming in / lying to / boarded / running / firing, a shuttle at the wreck, drones
  pushing, the rock moving off, drones out surveying, the frigate on a sweep, a Covenant guardship watching. Under way: "a hauler in
  tow", "the haulers with us", INTERCEPTING. Sheet `-g "status lines"`.
- **The director is cued to a mission's moments** (`WORK.show`: most times, once in a minute and a half; `must` always; never over a
  ship the player chose or a cued shot): a shuttle alongside a hull adrift or a hauler boarded — **over her shoulder at the hull**
  (the `foe` shot with the subject's `at`, `W.over`); a runner or a hauler that fires (always); the first drone on a rock to be
  turned aside; the Covenant's guardship come to watch. Subjects: those boats (2.5), a survey drone at her station, the rock with its
  drones, the runner, the mine most under fire in a sweep, and **under way** the escort's haulers and a hauler in tow (`WORK.subjects(way)`).
  A subject listed twice (the rock: the set's and the mission's) no longer blocks its own view (`CAM.free`). Sheets `-g "cue "`.
- **A little life where there was none**: a patrol sends an escort out on a sweep now and then (two points 1.8–2.6 km off, a while at
  each); a survey sends the drones out far and below the group for a minute or two; a border watch brings one of the Covenant's
  guardships out to lie off the group (`role: 'shadow'`) until it is over. Sheets `-g "life "`. `WORK.contraNext` asks for a runner (sheets).
- **An offer's time says what it is** (the user): "expires in 16 h 00 min", not a bare clock; under an hour "28 min" (`UI.span`: it read "28:15"), so do the arrival and a distress call's air.

### Boats and names put right (the user, 2026-12-17)
- **Taken up where it was** (the user, 2026-12-17: after a reload the asteroid's push began again from the hangar, as the docking did): when
  the page starts anew with the group at work at its place (a save, a pause played through: `WORK.fresh`), `WORK.update` plays what goes on
  there through for `WARP` 180 s of the screen at once, unseen (`FLEET.update` and its own, a quarter second a step; some 50 ms) — the boats
  at their work, the guests come in and lying to, the ships on their errands; the game only (`SIM.on`, not the time-lapse: the tests' scenes
  start from the beginning). `tests/missions.spec.js` "taken up where it was".
- **No two boats to one place** (two shuttles went to the same spot by a hull adrift and through each other): `WORK.fly` moves a place
  another boat is bound for or lies at 60 m aside, across the way in (then the other way, then twice as far); so the tugs at a hauler
  to be towed lie at her two sides too.
- **A boat comes down level** (she stood on her drive and fell a quarter turn as she touched): over the last seconds of the way home she
  turns on her jets, at half her rate, to lie as she is parked (the flagship's own way), her drive out. `tests/work.spec.js`.
- **A name is laid on the plating** (on the mining ship it stood off her as a flat card): `DECAL.wrap` — the hull's own triangles under
  the rectangle, facing out, cut to it, lifted 8 cm, the row's picture spread by where each point lies. Where it goes (`place`): felt
  on a grid of 17 × 3 rays (`PROBE`; her triangles binned along x, `bin`), **a gap or a step under it rules a place out, a curve or a
  bump does not**; not in a trough (something standing out just above or below it — the mining ship's pods over her spine), nor where
  a turret stands (`H.mounts`: the rays do not see them); four sizes, the outer plating first. `m.userData.at` keeps where it lies.
  Sheets `-g "paint (number|miner)"` (a camera on the hull square to the sunlit name).
- **The ribbons smaller** (they stood as tall as the name): 20 × 15 of a 96-pixel row.
- **A drill to the music is said so** (the user): the plot stands in for the route map in orbit (LIVE-FIRE DRILL, "N TARGETS · PRACTICE"),
  the status line LIVE-FIRE DRILL · to the music; **no `foe` shot at a drill but at its hulk** (its targets go in a blink: the shot swung from one to the
  next; the hulk is there a minute or more — the user, 2026-12-18: `CAM.aimOf` at a drill is the hulk or nothing). `tests/shots.spec.js`. `tests/battle.spec.js`; sheet `-g "drill said"`.
- **The drill's targets** (the user): now and then two put out at once; and **a target drone on her drive** every 18–35 s — out of the
  dark 3.5 km off, across the field at 110–150 m/s a kilometre or so from the group, tougher (18–30), a missile's body (theirs) and a
  streak behind her; gone past 4 km if she lives. Sheet `-g "drill drone"`.
- **A hulk for the great guns** (the user: the targets went so quickly the destroyers never turned to them): `BATTLE.hulk` (`hulkOut`,
  `hulkEnd`, `hulkGo`) — an old freighter's hull (`RAIDER_PAL`, dark) 2.5–3.5 km off, drifting 1–3 m/s and turning slowly, in orbit only.
  Every ship's great mounts take her before the small targets; the point defense and missiles never fire at her; the railgun ships turn
  their bows to her. `HULK_HP` 220–320: some 45–60 s under the default group; broken up — blasts along her, eight pieces of wreckage — and
  another 15–30 s later. TARGET HULK on the markers, a larger cross on the plot, a subject for the camera. `tests/battle.spec.js`; sheet `-g "drill hulk"`.
- **No log panel under the board** (the user: its lines — "the flight was skipped", "on station" — said nothing); MISSIONS with none
  accepted says "None yet." and no more. **The radio came back on its own** (the user, 2026-12-15: it had gone with the panel unseen):
  **RADIO LOG** (`#radio`, `UI.radioLines`) — a panel under the books on a desktop, the last `UI.RADIO` 5 lines, newest first, each with
  its time (`UI.stamp`: the clock's, local; the day too if not today) and who speaks; only lines with a speaker (`SIM.radio`), never
  `SIM.note`'s; a line under a minute old bright; its head folds it (`eftf.radio`). On a small screen a card on MENU (8 lines). A line
  said in the time away is stamped with the hour it was said (`SIM.clock`, set by `away`). Sheets `-g "ui (desk|phone) radio"`.

### Plumes that bend (plan item 17, 2026-12-17)
- **A plume bends as she turns under her drive** (`plumeMesh`, js/hull.js): the gas at a plume's tail left her nozzle a while ago, when
  she pointed elsewhere; in her own frame it lies turned back by her turn since and swung by how far her nozzle moved. Per vertex
  d = −(s · spin) × (at + p): s the way along the plume, `at` the nozzle (a uniform of its own), `U.spin` her turn rate × 2.2 s ÷ her
  longest plume (the tail's gas 2.2 s old, whatever her size); capped so it never folds. Her turn is felt in her `tick` from her pose
  frame to frame (eased; a leap over 0.4 rad — put somewhere, taken aboard — is no turn): ships, boats, skiffs, haulers alike.
  Uniforms only: every drive is still the same two programs. (A missile's exhaust bent already: points along her flight.)
- **No plume through the flagship** (`WORK.plumeCut`): a boat's plume ends where its line meets the flagship's box (her hull's
  bounding box, her own frame), nothing of it from inside the box; faded over the last metres (`U.cut`).
- **A plume ends where it meets a surface** (the user, 2026-12-17: a drone braking at a rock, then turning to it as her drive died,
  bent her plume round the rock): `WORK.plumeCut` ends a boat's plume at any of the group's ships (her hull's box) or a rock of the claim
  (`rockHit`: marched in the rock's own turning shape, `it.f` = the geometry's `userData.shape`). (A glow spread flat where it met was tried
  and taken out at the user's word.) **A plume bends only while her drive is on**
  (js/ships.js: put out, what is left is not fed and turns with her); a boat at a rock puts her braking burn out before she turns to it, her
  cutting beam on once she faces it, a pushing drone lit once her nose is on it.
- Sheets `-g "plume "` (shape: a corvette's at 0.15 rad/s in the showroom; turn: a drone; cut: a tug by the flagship; rock: a drone braking at a rock, frame by frame).

### The guns at twice the pace (the user, 2026-12-17)
- Cannon and the great turrets reload in 1.2–2 s / 3–4.5 s (it was 2.4–4 / 6–9); under music on every kick / every other. Only the pace:
  no broadside turned to a base, the frigates' fit as it was (the user's choice).

### New missions, part two (stage 16, 2026-12-17)
- **Two legs** (`kind: 'two'`): met at a station (`to`), then on to another (`dest`, near or far; the grant for the distance is for both legs).
  `join` hours at the first — the haulers form up (`escort`, the Consortium's, 0.5 h) or the passengers board (`ferry`, 1 h; who they are:
  `m.pax`) — and `to` becomes `dest`, told in the log; at the second the escort is done on arrival, the passengers go ashore (`drop` 1 h).
  An escort's flight draws an ambush more often (+0.2). The card: A → B, the passengers, "onward flight …" (the user, 2026-12-17: it read "then on, flight …"); under way: waiting /
  forming up / boarding / under way / going ashore.
- **Evacuate the station** (`evac`): hours on station against a deadline, as a distress call (offered near only, `air`). **While it is held the station serves nobody** (`SIM.evacAt`: its `op` is idle, `supplies` false, tagged EVACUATION; `op(loc, true)` — what it is for — keeps its `sort`; the user, 2026-12-18: the group resupplied from it).
- **On the screen**: the escort's three haulers (`CIVIL_PAL` / the Consortium's) come in and lie off the station; on the second leg they
  take places in the group's own frame (`WORK.ESCORT`, clear of the formation and the plumes; parented to `LOCAL` as an ambush's skiffs,
  kept through a move — `clearGuests`), their bows as the flagship's and their drives lit with hers; at the far end they go in to the
  station and away. Passengers: the shuttles between the station and the flagship, the flagship at the pier where there is one. An
  evacuation: the station's lights failing, air streaming from three places, now and then a fire's blast; two escorts at its airlocks; the
  shuttles across. `?scene=escort|ferry|evac`. The card's second flight is from the first place (`UI.far(dest, to)`; it read "then on, undefined"
  when the second place was where the group lay). A bare point found among the Trojans or in the belt is "Jupiter's Trojans, open space"
  (`SIM.open`; it was "… orbit, NaN km" — an old save's is renamed as it is read). `tests/missions.spec.js`; sheets `-g "mission (escort|evac)"`.

### The enemy farther off (the user, 2026-12-17: "within a kilometre is too near for space")
- The skiffs lie 3.5–5.5 km off the group (`WORK.prowl`), a pass in a fight 1.6–2.4 km — one in four still right through the formation (the user: now and then close in); an ambush comes in
  from 6–7.5 km and leaves to 10; they manoeuvre at 2 m/s² (an ambush's 2.4). The guns reach as far: a ship's point defence 2.6 km, her
  great mounts at a skiff 7 km, a skiff's fire 4 km, the Consortium's cutter 6 km. The plot scales itself.
- **Guns at rest** (the user: they looked about too quickly and too often): a new bearing every 15–45 s (÷ √slew), a short way (±1 rad),
  at a third of the old rate; two mounts in five stay put. On alert with nothing in reach (a rich claim: the skiffs kilometres off) a new
  bearing every 4–10 s (÷ slew), not every second as it was; laid on a target, as quick as ever.

## Threat tiers (plan item 19, part one, 2026-12-15)
- **The game** (`SIM.THREATS`, `FIGHT`): the fighting missions — destroy, blockade, guard, defend, intercept — have a tier 1–4 (a base's and a
  rich claim's are their place's, `L.tier`, dealt when it is found; the rest the mission's, `m.tier`; an old save's: 1). Each tier an enemy
  firepower `E` (5, 7, 14, 24 — the group the game begins with is 10, against the first tier's 5 a `ratio` of 1). **The fight goes by the
  ratio** (`ratio` = `power()` × E₁ / E, measured from the group the game began with): `gain` (how fast a base is worn down, raiders driven
  off), `hit` (the hulls' wear × ratio^−1.3, also in an ambush and an interception, with casualties), `ammoK` (√(E/5)). On the card
  **THREAT ●●○○** and the group's odds (`odds`: superior from 1, even from 0.65, outmatched below). A tier is offered from a rating up
  (`maxTier`: ●● lieutenant commander, ●●● captain, ●●●● commodore); its grant × `pay` (1, 1.6, 2.5, 3.8); a mission done adds tier − 1 to
  the rating. **Under `BREAK` 15 % of the hulls the group cannot fight** (`broken`): nothing done, nothing spent, it stands off (the status
  line: TOO BADLY DAMAGED TO FIGHT) — it must go and be mended (the old "under a quarter, half strength" is gone). The XO takes no offer
  where the group is outmatched. An ambush has a tier of its own (`S.trip.at`: a long way, up to ●●●).
- **The screen** (`WORK.HEAVY`, `heavies`, `HEAVY_K`; `BATTLE.tier`, `?tier=` without the game): ● skiffs as before; ●● a hulk too; ●●● a
  hulk and a captured frigate or destroyer; ●●●● a captured destroyer or cruiser and **the raiders' flagship** (a captured battleship).
  The raiders' heavies carry guns on every group of mounts but the stern's (point defense) — a captured frigate came out all point defense and the tier's fire hung on the hulk's one gun (2026-12-16) — and **roll their backs to their target** (`WORK.deck`: about their own length, course and burn kept).
  They hang 5.6 km and more off, come about slowly, another is put out a minute or two after the last is beaten; an interception and an
  ambush bring them by their tier. **Their own turrets train and fire** (`BATTLE.heavyFire`; the guest's tick takes `aimS` / `aimL`):
  tracers, shells that burst on our hulls (a flash, now and then a blast: `hitsOnUs`), missiles. Markers and the plot name them.
- **The captured warships** (`SHIPS` `rfrigate`, `rdestroyer`, `rcruiser`, `rflag`; `CAPTURED_PAL`, rustier than the hulk's): our own hulls
  built with `P.jury`, which calls `capture` (js/ships.js) over the citadel — `juryRig` (now with the fittings' size `k` and the flats to use,
  for the slab's six) and plates welded over holes in rust, scorch and odd plate. Sheets `-g "captured|raider flagship"`, `-g "fight tier"`,
  `-g "ui desk threat"`. `tests/battle.spec.js` "threat tiers …".
- **A battered group fights worse** (the user, 2026-12-15): each ship's share of the hulls' damage is the game's now (`SIM.dmgOf(i, n)`, moved
  from js/battle.js — `BATTLE.dmg` asks it, so the screen and the game agree); in `fp` a ship over 35 % damaged counts half, over 70 %
  nothing. At a fifth of the hulls four of the default seven are out of action and the group has under half its firepower — a long hard
  fight slows itself.
- **Manoeuvre in a fight** (the user, 2026-12-17: the ships stood still in a fight): in a strike, a raid or a station's defense, every 40–90 s
  an escort (corvette, frigate, destroyer, cruiser, EW ship, scout; two out at most) leaves the formation for a point 300–700 m out towards the
  nearest enemy (or the base), between him and the group, fights from there 30–60 s and comes back (`WORK.errand`, `sh.work.man`: an errand
  as the others, 0.7 m/s²); a railgun ship keeps her bow on her target, the rest lie broadside on. The flagship, the tanker, the mining ship
  and the repair ship keep their places. `tests/battle.spec.js` "manoeuvre in a fight".
- **Outmatched shows** (the user, 2026-12-17: at ●●●● "outmatched" the hulls stayed at 100 % and the raiders' flagships went down as quickly):
  the repair ship mends a quarter as fast while the hulls are being lost (`grow`: it had mended 1–2 % an hour in a fight, as much as an
  outmatched strike wears); the enemy's ships on the screen are tougher by the odds (`BATTLE.toughK` = 1 ÷ `SIM.gain(tier)`, 0.7 – 3).
- Not done: the slab hulls' patches read less than the spine's; the heavies' hits are for the eye (what they cost is the game's `hit`).

## Raider strongholds (plan item 19, part two, 2026-12-15)
- **The place** (`set: 'fort'`, "Raider stronghold, …"): found among the raiders' places once the rank allows the second tier (`find('raider')`:
  two in five then), tier 2–4, as many gun platforms as its tier (`L.plats`); its op `strike`, a mission's sort `raider`; to destroy one pays
  × 1.3. **Fought in steps** (`SIM.FORT`, `fort(loc)`): the platforms take the first 40 of its 100 (each a share), the batteries the next 30,
  the station the rest; while they stand the hulls wear faster (`fortK`: + 0.2 a platform, + 0.4 the batteries). The status line says which
  ("ENGAGING · gun platforms 2 of 3 · 74 %", "the batteries", "the station").
- **The station** (`stationPlan('fort')`, `STATIONS.fort`): an armoured trunk in `CAPTURED_PAL`, two batteries and a missile drum, a hulk and a
  captured frigate (or another hulk) at its berths; `buildPlatform` in the same paint off it (js/sets.js: the place's `plats`). Showroom `?s=fort`.
- **The screen** (`BATTLE.fortNow`): the guns lay on the platform nearest the group, then the batteries (`batPt`: a battery module's middle),
  then the station; each platform the game takes out is blown up and drifts off dark, turning (`platDown`, `fortDead`); the batteries put
  out — blasts on them and fires a while after (`batDown`); **its own guns fire** — the platforms' and, while the batteries stand, the
  station's (`heavyFire`; `SETS` passes each set's `aim` to its turrets, `setEnd` hands it on). Markers RAIDER STRONGHOLD and GUN PLATFORM.
  **Its end**: the base's chain and great blast, then **it breaks up** (`breakUp`: the hull's triangles cut at the module joins nearest its
  thirds into three meshes of the same material, flung apart and turning; the moored ships gone in the blast). Without the game (sheets):
  a platform every 40 s, then the batteries. `tests/battle.spec.js` "a raiders stronghold …"; sheets `-g "fort fight|station fort"`.
- **Its look** (the user, 2026-12-16): what the raiders bolted on — `capture` (slat armour, strapped drums, a crooked mast with a searchlight,
  daubs, welded plates) over two plain lengths of trunk of its own (`MOD.junk`, only in its plan; `buildStation` keeps them in `trunks`;
  `P.jury`, at the size of the station) — on nothing else, so nothing of theirs runs through radiators, gangways, a wheel or a platform's
  dish (the review, 2026-12-16). Sheet `-g "station fort close"`.
- Not done: the pieces are dark (no fires on them).

## The factions both ways (plan item 19, part three, 2026-12-15)
- **Whose a place is** (`SIM.owner`): the Covenant's settlements (op `watch`); the Consortium's depots, works and **claims** (`L.hv`, "Halden-Vey
  claim N": a plain claim of its own, one always somewhere — `fill`; a mission's sort `hvclaim`). **War** at `WAR` −25 (`atWar`; `deep` −50):
  `hostile(loc)` is a faction at war at its own place — it fires there (munitions and hulls by tier 3 the Covenant, 2 the Consortium; `tierAt`),
  its stations serve the group no more (`supplies(loc)`: a supply station not hostile, or a Covenant settlement from +30 — used by the XO,
  `nearestOf`, `supplyNear`, `stranded`, the repairs and the refills). `SIM.stand(f, d)` moves a standing; the radio speaks as a line is crossed
  (`grow`'s `S.told`: war and peace with either, the Consortium's +15, the Covenant's +15 and +30). `tag` says HALDEN-VEY · AT WAR, COVENANT ·
  AT WAR, HALDEN-VEY CLAIM, COVENANT · RESUPPLY.
- **The missions** (`TYPES`: `who` — its own, +3, **+10 when it is at war with the group**: peace by missions only, `peace` the ones it still
  offers then; `against` — the command's, its `cost` when done; `war` / `deep` — offered only at war; `tier` — a fight's least and most):
  - the Covenant's own: `talks` "Talks under guard" (hours at a settlement), `pilgrim` "Escort a Covenant ship" (two legs between settlements,
    `destAt`, its ship in its paint);
  - the command's against the Covenant: `watch` (now `against`, −1), `scout` "Scout the border" (−4), `cblock` "Blockade a settlement" (−6);
    at war `breach` "Break the blockade" (guardships, ●●●–●●●●), and at −50 `cstrike` "Strike a settlement" (its gun platforms blown up one by
    one as the game counts them, then its guardships — ●●●●);
  - the Consortium's own peace-maker: `escort` (`peace`); against it: `claim` "Hold a disputed claim" (a fight with its guards, ●●–●●●, −4),
    `hvboard` "Board a Halden-Vey convoy" (its haulers inspected, −3); at war `hvwar` "Drive off its security" (wardens, at its station).
  - Offers by standing: at war a faction offers only its `peace` missions (twice as likely), the command's `war` ones come; a trusted
    Covenant offers more of its own. Its own mission given up: −5. Contraband found on a hauler: a quarter of them the Consortium's, one in
    ten the Covenant's — −3 (not on the command's own boarding). Mining a Halden-Vey claim: −0.5 an hour. **The Covenant's zone costs only
    under +15, or while the command's business there is against it.** **Nor on its own business** (`SIM.truce`; the user, 2026-12-17: escorting a Covenant ship the standing
    fell): a mission of its own that goes to this place or on to it (both ends of a two-leg one), and **for as long as the group lies where it
    did one or a leg of one** (`S.stay`, let go once it is elsewhere; the user, 2026-12-18: no hours after it — left there, or the PC off,
    it lost its standing; an old save's `S.truce` is let go). Escorting its ship the way reads "the Covenant ship with us" (it read "passengers aboard"), its forming up THE COVENANT
    SHIP FORMS UP. Standing above war is forgotten slowly elsewhere; at war it is not.
    The XO takes no mission against a faction that would bring it under −15.
- **The screen** (`BATTLE.faction()`: a faction at war at its place, else the one a fighting mission here is against, else the raiders;
  `?faction=`): the fight's ships are that faction's (`WORK.FOE`: skiffs, guardships, cutters; `HEAVY_F`: ●●● a monitor / wardens, ●●●● the
  monitor and **the Covenant's citadel** — `SHIPS.citadel`, the slab at 340 m, two siege guns above and three below); a faction's station
  fought fires its own guns and its platforms' (as a stronghold's); the clear-kind fights (`BATTLE.CLEARS`) go as a station's defense; a
  claim held is a `raid`. **A trusted Covenant's guardship fights beside the group** (+15, in any real fight not against it), as the
  Consortium's cutter does at a rich claim. The plot's head HALDEN-VEY or COVENANT, the markers the faction's names. The STANDING card (the user, 2026-12-16: a list, not a
  sentence): each faction's name, number and AT WAR / TRUSTED, then a list — what it gives now (+, green), what it costs now (−, red), what
  comes next and where war is (›, dim) (`UI.standLine`, `ul.stand-l`); the lines say no "it" / "its" (the user: under the faction's name
  each is said without one — "Stations closed to you", "Ships come to help at rich claims" — the user, 2026-12-17: not "cutters" nor "stand by you", nor "held against you": "Standing drops each hour you stay in the territories"; in a territory on the Covenant's own mission, or lying where one was done, "Not dropping here for now: on mission" — the user, 2026-12-18 — and on the command's mission against it while trusted, that it drops), and **the Covenant keeps territories, not
  zones** (the user, 2026-12-16: in every word the player reads — the code keeps `zone`); a mission's card its effect ("Covenant +3",
  "Halden-Vey −4", `UI.standOf`). `tests/battle.spec.js` "the factions …"; sheets `-g "faction |covenant citadel|ui desk standing"`.
- **The contraband hauler in her owner's paint** (the user, 2026-12-16): `SIM.contraband` says whose she is (`contraWho`; the note "A Halden-Vey
  hauler …", "A Covenant ship …"). **Every hauler inspected has an owner from the start** (`c.who`: as the game deals them, a quarter the
  Consortium's, one in ten the Covenant's; a Halden-Vey convoy's all its), built in its paint; the runner is one of the owner the game named
  (`WORK.contraWant`) — one of another goes on, and the next to come is that owner's (the review, 2026-12-16: repainting under the eye showed).
  `WORK.contraWho` for the sheets, `-g "contraband owner"`. **A ship's paint slots are her own palette's while she is written** (`shipBegin`:
  `HULL.slots` from P, `B.slots`, her uniforms set to P's colours; her weapons made later take hers again, `arm`; `shipEnd` puts the fleet's
  back, `HULL.FLEET_SLOTS`, for what is written outside a ship; `HULL.c` keeps a colour with a slot apart from the same without).
- Not done: a Covenant settlement is never destroyed (its defenses are) — the user is content with that.

## Ships blown apart, and the great guns seen firing (the user, 2026-12-16)
- **An enemy ship destroyed is blown apart** (`BATTLE.down` → `breakShip`): a blast her size and a chain of two (five for a heavy) more along
  her over a second or two (`chains`); her hull cut across into two pieces (three past 120 m: `splitGeo`, the triangles by x, the same
  material — no new shader), what stood on her gone, the pieces flung from her middle at 9–18 m/s (more for a long hull) and turning, while
  the wreck tumbles away as before; kept in `BATTLE.pieces` (apart from a base's rock shards, which are counted) and let go with her (80 s).
  Not a hauler disabled for contraband (she is boarded). Sheet `-g "fight apart"`.
- **A camera on the great guns as they fire** (`CAM.turretShot`, `?shot=`… `CAM.force = 'turret'`): fixed to her hull ahead of a great turret,
  off its sunlit flank and above, looking back along the barrels at the house — the muzzles and each shot's flash in the frame; a
  battleship's main battery three times as likely, a mount on her sunlit side three times; the size from the mount's own scale (`k`: a
  battleship's are larger). In a fight one cut in five or six with a battleship in the group (one in twelve without). Sheet `-g "fight turret"`.
  `tests/battle.spec.js` "an enemy ship blown apart …".

## Raiders left behind, and a short hop on the map (the user, 2026-12-16)
- **Leaving a fight's place** (a rich claim, a base): the fight goes on while the group forms up and turns (`BATTLE.kindAt` in `orbit` and
  `align` with `S.dest` set at a place with raiders or a base standing); once the burn begins no more are put out (`WORK` `fight` only in
  orbit / align), and **those still out are left behind** (`c.left`, role `left`: their place in the place's frame kept, `rp` / `rq`, carried
  into the group's own frame every frame — `others` — so they fall astern as the group draws away); the guns on both sides at work while
  any is within 9 km (`kindAt` → `raid` on a flight); past 12 km they are let go. `tests/battle.spec.js` "raiders left behind …".
- **A short hop on the route map** (`CHART.draw`): the chart's middle (the Sun, the planet) is kept in the frame only when the trip is not
  small beside how far it is from it — else the trip fills the chart; the ends are marked where the group meets them (left at the start,
  found at the arrival: a place in the belt moves on faster than a short hop flies); names that would lie one over another are moved apart.
  Sheet `-g "chart hop"`.

## The page's own sound (`js/music.js`, `js/radio.js`, `assets/audio/`) — stage 18
- **A browser only** (`MUSIC.allowed`: not in Wallpaper Engine, not under the tests; `?sound=1` / `?sound=0` decides it anywhere): calm music in the
  quiet hours, the fight's own in a real fight (not a drill, not a sweep) and 18 s after it, radio chatter behind it, a voice that answers an order
  (a course, a re-route, a mission accepted: `MUSIC.say`) and says a mission is done (`SIM.S.done` grown). **The voice of the player's
  actions is ours alone** (the user, 2026-12-15: synthetic, see "Our own voices"; it was real phrases from NASA's tapes). The first click of the page starts it (a browser's rule). Switches and volumes in
  js/settings.js (`eftf.settings`, `sound`). **Only the fight's music feeds `AUD`** — calm music would hold a live-fire drill all day.
- **The user's own file, or the demo beat, silences all of ours** (the user; `MUSIC.theirs`). **Only theirs calls a live-fire drill** (`BATTLE.theirMusic`; the user,
  2026-12-16: a smuggler disabled at an inspection, and a drill at once — our fight's track was still playing).
- **One track after another** (the user, 2026-12-15: the music stopped at some point): every track of a mood once, shuffled, before any again
  (`MUSIC.bags`); the next is loaded while one ends (`ahead`) and **comes in under it as it dies away** (`cross`, `CROSS` 4–6 s: no
  silence between two, in a fight above all). **The page hidden — a telephone locked — is silent** (the user,
  2026-12-15; `shown`): the music and the voice paused where they are, the audio context (the radio) suspended, nothing new begun; shown
  again, on from there. A `play()` refused (`NotAllowedError`) waits for a click; any other failure is no lock (it was: every sound stopped
  until a tap). A context put to sleep by the system is woken (`wake`).
- **With the sound off nothing is asked for; a file that is not there is no error** (the user): it is crossed off (`miss`), and with none left
  `MUSIC.state` is 'none' and the settings' switches are off and dead ("No sound files in this copy"). The browser itself still writes its
  own line about a file not found to the console: a page cannot stop that.
- **Every sound is kept twice** (the user): `<name>.mp3` and `<name>.mp3.js` = `AUDIODATA(…)`, for `file://` as the maps (`tools/pack_audio.js`, run
  after any change of an mp3). `assets/audio/tracks.js` lists them (`AUDIO_FILES`: calm, fight, radioCalm, radioFight, voice; `AUDIO_V` their
  cache-buster: raise it when a file changes under its name). The authors are credited in README.md — keep it there.
- **Two strengths of a fight's music** (the user, 2026-12-15): `AUDIO_FILES.tense` — while little goes on — and `fight`, by the heat smoothed (`MUSIC.strength`:
  a raider a minute does not swing it). Which tracks are tense: `D:\ace_step\tense.json` (measured by `intensity.py`), read by mktracks.py. Ten now, five of them
  ours made for it and chosen by the user (2026-12-16): Dark watch, Long silence, On the scope, Prowler, Slow approach. **By the threat tier**: a fight of ●●●
  and over begins with the full music, a light one takes longer to come to it; a heavy far off is hot by her tier (`BATTLE.heat`). **`grand`** — mighty
  tracks with a choir (the user: a choir only for a great threat, and always with the instruments, never alone): all of ●●●●, every other track of ●●●
  (`MUSIC.which`; `D:\ace_step\grand.json`). **None was taken** (the user, 2026-12-16, after three rounds: "we will not add them, and that is it with the music"), so the list is
  empty and the full tracks play.
- **What is seen is spoken of** (the user, 2026-12-15): the game tells the radio what happens (`BATTLE.note` → `RADIO.note(kind, { wait, see, sub })`: a salvo —
  timed to the first missile when the director shows it —, a contact, a hit on this ship, a raider down, the base's end, a boat at a wreck, a ship that joins),
  `RADIO.watch` sees the rest for itself (the flight's phases, a dock, a tow, the last raider gone, **what the director has cut to**: `shown`), and one of ours kept
  for it answers (`NOTES`: the mood, the gap, how often off the screen, how much it matters; `AUDIO_FILES.radioOnCalm` / `radioOnFight`, `on` beside `runs`). The lines:
  `tts_cast/event_lines.py`, the old ones that fit `tags.py`. **A new event: a kind in `NOTES`, lines of that tag, a `note` where it happens.**
  What came with the threat tiers and the factions (2026-12-16, `merge_lines.py`): a heavy by what she is, a heavy down, a gun platform, the batteries, an ally, the
  group too damaged, the target hulk, the called tanker, war / peace / trust with either faction, talks, a Covenant ship escorted. **A line true of some only** has a
  condition after its tag (`launch@raiders`, `@skiff`, `@rock`: `RADIO.holds`); the chatter's own that name the raiders (`rd`) are left out while the enemy is
  somebody else (`RADIO.draw`).
  **No templates over and over** (the user, 2026-12-16: "contact N raiders bearing XXX" and "railgun firing" came too often — a third of our own chatter in a fight):
  the lines made from a pattern are capped at two to four of a kind (`tags.py` `CAPS`, `FEW`), 74 runs each its own in their place (`variety_lines.py`), a contact spoken
  of once in 40 s, a railgun once in 110, and the real voices the more of the two (`RADIO.OURS` 0.4). An inspection has its end spoken too (`insp_lines.py`: let go,
  a runner stopped, contraband found, a hauler that fired disabled — not "a raider down"). The voice answers DROP, CALL A TANKER and a promotion too (`MUSIC.say(kind, after)`: after the one being said).
- **The chatter is strung together in the game** (the user asked which, 2026-12-14): the packs hold separate phrases (a hundred seconds each, already
  filtered and driven like a radio) and their places (runs: a question and its answer stay together). `RADIO.pace` swells and dies away over
  minutes; in a fight missiles in the air and a hit on one of ours make it livelier. **It goes by the enemy that is there** (`BATTLE.heat`; the user,
  2026-12-15: guarding the miners they talked as in a great battle, with a raider a minute): far off, or only a base under the guns — sparse; nobody
  for 6 s — the calm talk, the music still the fight's. No run twice until every pack has been read: two
  to three hours of each mood. The hiss, rare beeps, a far second net and jamming are made in the page;
  **a voice comes in and goes out softly, no click of a key** (the user: the crack at both ends was harsh).
- **Our own voices** (the user, 2026-12-15, after five rounds of listening): the game's own lines (`D:\ace_step\tts_cast\lines.json`: chatter runs of
  two speakers, the answers to an order, the mission done) spoken by a cast of eleven voices made with **Ming-3.0-tts-0.5B** (MIT; five calm, six
  for a fight; each speaker cloned from one take of the model's own — never a real person's), each line heard again by Whisper and made again
  when it is wrong (`gen.py`), **given the channel of a real phrase** (`air.py`, the user: ours stood out for want of interference — its band and the noise of its
  pauses, crackle, fading, static, a whistle, a voice far off; `compare.py` holds ours against the real ones), laid into packs as the real ones (`pack.py` → `radio_<mood>_ours_NN`, `ours: true` in `AUDIO_FILES`). **The
  answers to the player's actions are ours only; the chatter is mixed run by run with the real voices, ours the louder** (`RADIO.OURS`,
  `THEIRS`), and **a second voice often steps on the first** (`RADIO.OVER`: one phrase in five, in a fight one in three — the user: more than at first; never three at once). How it is made: `D:\ace_step\MUSIC_WORKFLOW.md`.
- **Where the real voices come from** (the user, 2026-12-15, at first: synthesised ones stand out beside them; the first fight had Kokoro's — a small TTS of 2025): about an hour of speech
  a mood, half air traffic control, half space. The UWB-ATCC corpus (CC BY-NC-SA 4.0 — **so the radio and the voice files are too**): every word found in the
  sound by a CTC model; an airline's or a town's name, a greeting, a word cut short is cut off at a phrase's ends and **buried under interference** in its
  middle (the user's idea). NASA's tapes from archive.org (public domain): calm — Apollo 10 / 11 loops, STS-1, Gemini 8; fight — the Apollo 11 landing, Apollo 12's
  launch on board, the Shuttle's landing tests (test pilots), launches; read by Whisper so that narrators and the press stay out; a phrase that does not fit comes
  through badly. A recording of the US Air Force's HF net. Orders are answered with pilots' and controllers' own "roger, copy".
  Looked at and not used: LiveATC (its terms forbid third-party products), ATCOSIM and ATCO2 (their agreements forbid redistribution), the FAA's recordings on archive.org (they are of 11 September
  2001), Freesound (closed to robots; the user may fetch by hand), recordings of real fighting.
  Music: Kevin MacLeod, OpenGameArt, Scott Buckley (CC BY 4.0: Crusader, Goliath, Legionnaire, Vanguard — the user likes the open ones best), and
  our own by ACE-Step 1.5 (the XL-SFT model, 50 steps) — the calm ones; of the battle ones six the user chose (2026-12-15): Broadside, Long range,
  Closing speed (prog-metal and trailer orchestra, 156–165 bpm) and Hard burn, Flagship, Iron line (the same asked for heavy low brass —
  trombones, tuba), and of the next round (ranked by the CLAP music model, converted afresh in `D:\ace_step\clapconv.py`: the Hub's
  `laion/larger_clap_music` is an untrained model, every bias zero) Full broadside, Cold iron, Main battery, Extreme range; a variation is
  made by ACE-Step's `cover` of a track of ours (never of anyone else's). Calm of the next round: Dark belt, High orbit, Titan dusk (the user: the others too quick or too cheerful). In all: calm 14
  (85 min), fight 15 and tense 10 (73 min). The makers' scripts are not in the repository: `D:\ace_step` on the RTX 5080 PC (serve.py, aes.py, atc2.py, packs3.py,
  master.py, mktracks.py). **No copyrighted track is given to a model or kept here**; the user's examples were described in words.
- **Every channel goes through the audio context** (the review, 2026-12-16): element → (the guns' analyser, before the loudness) → a gain → out;
  the element's own volume stays 1 (read-only on iOS, and it weakened what `AUD` heard at a low volume). The service worker does not keep the
  music and the radio's packs (`sw.js`: only `tracks.js` and the voice lines). With every switch off the settings ask for nothing (a switch put on asks).
- `tests/music.spec.js`.
- **How it is all made, in the repository** (the user, 2026-12-18: for another PC or somebody else): `tools/sound/` mirrors `D:\ace_step` —
  every script of the music, the real voices and ours, the cast's takes, the lines, the prompts; `tools/sound/README.md` (what to install, what
  is not there and why, how to add lines), `tools/sound/WORKFLOW.ru.md` (the notes kept during the work). No model, no generated audio, no
  `proxy.env`.

## Points of interest (`js/sim.js` `POI`, `js/poi.js`; the user, 2026-12-17)
- **Places with nothing to do but go and look** (the user: no gameplay beyond seeing them; a citation for every kind of a sort). Found and lost
  as the other places (`SIM.poiSpawn(local, kind)`, `fill`: one near where the planet's family has any, two far; the kinds not yet seen three
  times as likely, events less; a near one in the belt or among the Trojans beside the point the group is at or bound for, as `spawn`'s, and
  one asked for near that is not near is not made — the review, 2026-12-17: one was made every five seconds), `set: 'poi'`, `poi` its kind, `obs` 10–30 minutes of the game to watch (by TIME as any work), op `observe`
  (sort `poi`: no mission goes there). Fourteen kinds in three sorts (`cat`): **natural** — a comet (its own circle in the inner system,
  20–40 days), a binary asteroid (the belt, the Trojans), Saturn above its sunlit pole (`L.pole`: js/sol.js holds the group over the pole on
  its drive); **traces of people** — a derelict of the first wave (`OLD_SHIPS`), an old battlefield, a graveyard orbit, a memorial beacon,
  a construction site, a Covenant shrine, abandoned Halden-Vey works, a raider ship graveyard; **events** (`life` 1–2 days + the flight there:
  `L.until`, gone after — `alive`) — another task force, a station scuttled into a giant, drive trials.
- **Watched** (`work`: `L.watched` minutes): `SIM.observe` — `L.seen`, the log `S.atlas` (60), the kinds seen `S.poiK`, a line on the radio
  (SURVEY, or the other task force; `POISAY`, `L.say`), the citations looked at. Seen ones are forgotten once the group is gone (`fill`).
  The status line OBSERVING · N min to go / OBSERVED · logged; PLACES' tag POINT OF INTEREST / EVENT (· ends in N h, · SEEN).
- **Citations** (`AWARDS`): Sky watcher (every natural kind) → the teal stripe, Keeper of the record (every trace) → bronze, Witness (every
  event) → orange, Explorer (all fourteen) → the Deep space scheme. **SIGHTS** on MENU (`UI.sights`): each sort's kinds as chips, bright once
  seen, "N of M", the last four logged.
- **On the screen** (`POIS.make`, from `SETS.at` for kind 'poi'; motion in `SETS.ptick`; a set item's `drive` lights its plume): built of what
  exists — rocks (`POIS.rock`), ships laid up (`dead`: lights and heat out; `OLD_PAL` sun-bleached), hulls broken (`broken`: `BATTLE.splitGeo`),
  the mines' wreckage made large (`junk`; that geometry and `BATTLE.bodyMat` marked `keep`, so `SETS.clear` leaves them), stations
  (`STATIONS.vigil`, `.mine`, `.outpost`), the kit (the beacon; the construction's ring of box girders, open frames at its ends, welders'
  flashes), glow sprites (the coma, the shrine's lamps). **The comet's two tails are the one thing of their own**: two open cones and two
  materials made at the start (`POIS.init`, warmed with the rest), kept, laid away from the Sun each frame (`SKY.sun`), the dust's lagging.
  **A scuttled station really falls** (the user, 2026-12-17): the place is a low orbit (350–600 km over a giant's clouds); two tugs on her upper
  end push her down head first for two minutes, let go and climb back; she falls the whole way in fifteen minutes, quicker and quicker, her
  lower end glowing as she goes into the air (a glow never smaller than a point from far above, flashes), a last bloom, then nothing — timed
  from when the group is there (built at the flip, her clock waits while the group is bound for her: the review, 2026-12-17). A trial ship (`TRIAL_PAL`) runs 24 km past on her drive and back, two corvettes watching.
  **The memorial beacon** (the user, 2026-12-17): a plinth, a column of sixteen faces with a gold band and a plaque, a ring, a spire, two solar
  wings, a dish and a whip aerial; **floodlights** on the plinth's rim — and the light itself is the hull's own (`hullUniforms` `flood`,
  `floodAx`, `floodX`: her albedo lit from below along an axis, fading up; 0 on every other ship — no light in the scene, so no new program).
  Hailed as the group comes, **its record answers on the radio** (MEMORIAL BEACON: one to three names — `SIM.FIRST` / `LAST` — the first
  crew to reach the place). The comet's nucleus is icy (`POIS.rock(…, icy)`: the geometry's colour, frost over a dark crust). The construction's
  ring is the kit's ring part way round (`HULL.ring(…, to, from)`), fine enough that its bands never sink into it.
  **A city going up** (`city`, traces; the user, 2026-12-18, a picture of a drum city in its scaffold — ours of our own): a drum 460 m across;
  one section sealed, banded, a row of windows, its fore end open on six spokes to the hub, the town's lights on its inner floor and a dark
  bulkhead far in; the next section bare rib rings and stringers, plated in patches (fewer aft); a spindle along the axis, a port and a mast;
  a square cage of trusses in red primer round it all — its edges, square frames of truss at seven stations, short struts square to the
  drum (no braces across its faces, no long stays: a tangle from afar) — red lamps blinking at its fore corners; the spokes meet a hub
  round the spindle; the town's lights small, in clusters (the user, 2026-12-18: a gap at the hub, the lights too big, the scaffold
  poor). **The machines** (the same): four yellow arms on the cage's edges each pressing a plate to the open drum, two gantries across
  faces with a plate hung from the trolley, two freighters lying off it, two tugs at its open end; work lights, three drones and the
  welders' flashes at the open plating. At the Earth, the Moon, Mars, Ganymede, Saturn.
  `tests/poi.spec.js`; sheets `-g "poi "` (the camera put by hand on the sunlit side; `comet close`, `memorial dark`, `scuttle late`,
  `city close`: on its open end).

### A code review of the board under way and the places (2026-12-17; the user: "fix what you think right")
- **A course given past the midpoint is kept** (`S.next` among the places `fill` keeps; `here()` takes it only while it exists).
- **A Covenant ship's second settlement is near the first** (`find(at, local, T, from)` / `spawn(…, from)`: reckoned from the first, not from here).
- **A pier built on a flight is measured after the ships moored** (`stPier` goes into `MOOR.later` after them: the same station by its seed
  whether built at the start or on the way).
- **A set made ready unseen is finished at once when it comes in sight** (`SETS.update`: the rest of `todo` and `UNSEEN.end`; it came in at 1e-5
  after a short hop or a skip).
- **A map asked for twice while it loads**: the second asker gets a copy of the bitmap (`SPACE.image`); the first closed it under the second.
- "ready in 1 hour"; "kilometers".

## Security of the regions (stage 20, `js/sim.js`, 2026-12-17)
- **Seven regions** (`SIM.REGIONS`: name, `short`, `start`, `floor`): Earth and the Moon 80 / 55, Venus and Mercury 55 / 30, Mars 70 / 45, the belt
  40 / 15, Jupiter (its moons and Trojans) 45 / 20, Saturn 45 / 20, the far planets 30 / 10. `regionOf(loc)` — a place's or a body's (a body by its
  family; a point in the belt or round the Sun by its distance; Mars's Trojans are Mars's; a stop in deep space the one it set out from).
- **`S.sec`** (a new game's `start`; an old save is given them in `init`). **It falls by itself** (`drift`, by the date since `S.secT` — **by the clock,
  not quickened by TIME** since stage 27 (the user: at Brisk every region the group was not in lay at its floor); in the time-lapse by `SIM.date()`): security − floor shrinks by e^(−h / `SEC_TAU` 120). Reckoned in `fill` and
  `work`. **It is raised** (`secAdd`, clamped 0–100): the group lying in a region `SEC_HERE` 0.2 an hour (not at a hostile place); a mission done by
  `SEC[type]` (blockade, defend 8 · patrol, intercept 6 · guard, lane 5 · board, sweep, convoy 4 · escort 3 · rescue, inspect 2 · tow 1; not the
  missions against a faction or the Covenant's own); a base destroyed `SEC_BASE` 15, a stronghold `SEC_FORT` 22 (whoever asked for it); an ambush
  driven off +2 to the region it was bound for, one with no munitions −3.
- **What it weighs** (as before at a security of 50): an ambush's odds × (0.4 + 0.6 × the two regions' danger, from and to — `danger` = 1 − sec/100),
  and none heavier than ● where it is over 70; the board (`offer`'s weights by the region of `here()`): the work against the raiders × (0.4 + 1.2 d),
  `CIVIL` (deliver, survey, ferry, convoy, escort, drill, deflect) × (1.6 − 1.2 d), a faction's own and the command's against one unchanged; **the
  raiders' places** (`spawn` of a den, lair, stronghold, rich claim, far): the belt, Jupiter's Trojans, Mars's, or a giant — each with its old
  share × (0.05 + its region's danger) (`wpk`).
- **The XO redeploys** (`roam`: 1 % + 4 % × the share of 240 hours the group has worked in one region, `S.regK` / `S.regH`): at a mission he takes,
  when the best is near and that chance falls, the best distant offer instead, weighted by its region's danger; a note says so.
- **The radio** (`secTell`, once each way, only after the first mission): under 25 "Raider activity is rising around …" (again under 25 once it has
  been over 35); over 80 "… quiet: the lanes are safe" (again once it has been under 70).
- **Shown**: the status card's last line — the region and its security (red under 30, green over 70; under way the one bound for); a mission's chip
  "Security +N"; MENU's SECURITY card — a bar a region, the group's own marked ‹.
- `tests/security.spec.js`; sheets `-g "ui (desk|phone) menu security"`.

## Outposts (stage 21, `js/sim.js` `POST`, `js/stations.js` `post`, `js/sets.js` `post`, 2026-12-17)
- **One at a body** (`postAt`; a planet, each moon, Ceres, Vesta — not the Trojans, nor the belt's open points), **no cap** (the user: the
  upkeep is the limit). `postWhy(loc)` says why not (here, under way, one is here, under fire, the budget, the ore). **BUILD AN OUTPOST** on
  PLACES where the group lies at a body (a card folded at first — its head says the body and what is lacking; asked twice): `buildPost` pays
  `POST.cost` 1200 and `POST.ore` 120 t at once, lays out a place of its own in the body's orbit (`own`, `set: 'post'`, `prog` 0, `mods` {},
  a name from `POST_NAMES` — "Cairn Outpost, Earth"; EARTH COMMAND: "Site approved…") and sends the group to it (a short hop).
- **Built by the group lying there** (`postWork`): `POST.hours` 12 of work (TIME shortens it as any work; a repair ship a third quicker);
  op `build` meanwhile (OUTPOST · BUILDING N%), then `supply` (EARTH COMMAND: "… is up and running"). **It supplies at half a station's pace
  (12 % an hour) and repairs at 3** until its modules (`POSTMODS`, built the same way, one at a time — `L.mk`): **tanks** (the full pace),
  **a repair bay** (12 an hour), **a pier** (the flagship docks), **a defense** (a battery and two gun platforms: seven raids in ten driven off
  by itself, and its region's security falls half as slowly again for each — `drift`'s `guard`), **a trade office** (the user: a module that
  brings the upkeep down — berths leased to traders: 40 a day and its region's security, while it is not raided nor damaged; `upkeepOf` may
  be under nothing: it earns). No mission goes to one (`sort` 'post') but
  its own defense.
- **The upkeep** (`postTick`; `upkeepOf(k)`, `upkeep()` all of them): `POST.upkeep` 100 a day and each module's (10–40), less a trade office's;
  **half of it while damaged** (stage 27). The raids go by the clock's hours too (`drift`).
  **Paid by the clock, as the grant** (`h / rate()`: TIME quickens the world, not the budget — at Fast it was ten days' upkeep a day), **and
  away for the first day only** (`awayUp` against `GRANT_CAP`, as the grant). **The budget gone** (`S.unpaid`): the outposts supply nobody
  (`supplies`) until a day's upkeep is there again; EARTH COMMAND says both. On the command's grant alone (1440 a day for a lieutenant) some
  thirteen bare outposts are kept, six or seven with every module; a trade office in a safe region pays its own way.
- **Handed over** (the user: can one be sold?): YOUR OUTPOSTS on PLACES (a section: how many and their upkeep, UNPAID) lists them — the
  state, what each costs a day, how far and the flight (the user, 2026-12-21; each kept whole, `.nw`), GO, HAND OVER (asked twice): `sellPost` — half of what it and its modules cost back (`backOfPost`), the place a
  bare orbit again. In the other lists (NEAREST, LOCAL, DISTANT) an outpost of the group's is tagged **YOUR OUTPOST** in green; in its own list only its state (the user).
- **The grant by rank** (the user, 2026-12-17): `SIM.grant()` = `GRANT` × (1 + 0.1 × the rank's index) — 60 an hour for a lieutenant to 108
  for a fleet admiral; the RANK card says it and the next.
- **The board's sections fold** (the user: LOCAL, DISTANT and the rest; `UI.sect(key, title, sub, body)`, open at first; a card's `fold(…, dflt)`). **Raids**: where its region's security is under 30, a chance by the hour (more the lower); `raided` (OUTPOST · UNDER ATTACK, the
  outpost's own voice on the radio — "CAIRN OUTPOST"), a `defend` mission offered there for a day (`offer(…, at)`); done, or the group lying
  there an hour and a half with munitions (`held`), it is safe. **Left alone a day it is damaged** (`dmg`: op `mend`, supplies nobody; the
  lights low) — mended by four hours of the group there at 60 of the budget an hour. Never lost, never forgotten by `fill`.
- **On the screen** (`STATIONS.post`, `stationPlan('post', seed, { prog, mods, mk })`): small and plain — a reactor, tanks, radiators, a
  habitat, a solar wing, then what was added (more tanks, a battery, a repair bay — a small building dock —, a pier). Going up: what is built
  of the five and **a frame** of the next (`MOD.frame`: a cage of girders the module's length); a module being added a frame at its end.
  **The tugs build it** (the user, 2026-12-17: the welders' flashes looked poor and are gone): while it goes up or is mended (`op` build / mend) the flagship's tugs fly out again and again with a section on the collar to a frame (`WORK.frameAt`: off it on the group's side, the bow turned on it, `fit`), hold it there while it is fitted (the section then gone: the frame's), now and then on to a second frame; the drones look it over; the director has a tug at a frame as a subject. **Built again as it grows** (`SETS.lookOf`: the fifths of
  the building, the modules, the one in hand, damage) — in the dark between two shots (or after 45 s), the boats taken aboard first.
- Interface: PLACES' OUTPOST card (its state, each module: what it does, its price, BUILD); the status line (BUILDING THE OUTPOST · N%,
  BUILDING THE TANKS, REPAIRING THE OUTPOST, RAIDERS AT THE OUTPOST).
- `tests/outpost.spec.js`; sheets `-g "outpost (site|half|built|full)"`, `-g "ui (desk|phone) places outpost"`.
- **The XO looks after them** (stage 27, the user): one raided or damaged near at hand (`isLocal`, reachable), nothing with a deadline held —
  he takes its defense if offered and goes ("The XO takes the group to … : raiders there / to repair it"), and stays while the raiders are
  there or it is being mended (`act`). He builds none.

## The system map (stage 22, `js/map.js` `MAP`, 2026-12-17)
- **Opened** by OPEN THE MAP at the foot of PLACES (no MAP tab: the user, 2026-12-17, it looked out of place there) or a tap on the route map (on a telephone
  it says TAP FOR THE MAP where the distance from the Sun was); **in Wallpaper Engine only its button** (`CHART.knobAt`, `knob`: a square in the
  route map's top right corner, four arrows out to the corners, amber under the pointer; the words at the top right stand left of it): the
  user, 2026-12-19 — the desktop is clicked for other things; CLOSE, or Escape in a browser. `#sysmap` over everything (`body.mapon` puts the
  board and the route map away under it); a canvas drawn four times a second while open (`MAP.tick` from `frame`).
- **The whole system** (`view` 'sun'): the ecliptic from its north, the Sun in the middle, **the distance on a logarithm** (`R(r)` = Rm ×
  ln(1 + r/r0) / ln(1 + rmax/r0), r0 a quarter of an AU, rmax 34 AU: Mercury and Neptune on one screen), angles true. **The regions as rings
  shaded by their security** (`BANDS`: the distances `regionOf` gives a place in open space — 0.85, 1.25, 1.9, 4, 7, 14 AU; red under 30, amber,
  green over 70), each named with its number. The planets (and Ceres, Vesta) on their orbits (`CHART.orbit`), the group (TF 7) and its route
  (`CHART.line(tr, 'sun')`, dashed).
- **Every place known as a mark by its kind** (`kind`: a station's square, our outpost's green diamond, the raiders' red triangle, the
  Covenant's bronze hexagon, a claim's grey dot, a point of interest's violet star; a bare orbit only if a mission wants it): **round its
  body** (on the system's view the planet of its family; the marks go round from the top, the right first) or **where it is** (the belt, the
  Trojans, a comet — named on a desktop). A mission's place ringed amber (thicker: one accepted). A legend along the foot (a desktop).
- **A planet's family** (EARTH, MARS, JUPITER, SATURN, URANUS, NEPTUNE on the bar, or a tap on the planet): the planet in the middle (`disc`: never a
  great flat disc), its moons on their orbits, the places round each body, the region and its security at the top.
- **A tap** (`hits`, the nearest within reach): **a body** — its card: the region and its security, our outpost there (its state) or **BUILD AN
  OUTPOST** from afar (asked twice; `SIM.postWhyAt(b)`: here, under way, one is here, the budget, the ore, **too far** — the reaction mass for the
  flight, reckoned on a place laid out for a moment; `buildPost(b)` lays the site out and sends the group to it), then the places at it with
  GO / REROUTE (asked twice); **a place** — its card: the region, its tag, the missions there, GO. On a telephone the card is along the
  foot, the bar one row that scrolls sideways, no names but the bodies' and the regions' numbers alone.
- **Zoom and pan** (the user, 2026-12-17: a must on a telephone): a pinch and a finger's drag; the wheel (about the pointer) and a drag in a
  browser; + − ⟲ on the bar everywhere (Wallpaper Engine has no wheel). `MAP.z` 1–14, `ox` / `oy` the middle's shift: the drawing's middle and
  scale only (marks and words keep their size); a drag or a pinch is no tap (`dragT`); a new view or opening resets it (`unzoom`).
  **◀ ▲ ▼ ▶ on the bar** (the user, 2026-12-18, Motherbase's way: Wallpaper Engine passes no drag to speak of) move it a quarter of the screen,
  kept within the drawing (`MAP.Rm`); idle until zoomed; **in Wallpaper Engine only** (`CFG.we`: a browser has the drag and the wheel —
  the user). The tests' harness gives its properties as Wallpaper Engine's: `CFG.we` is true there.
  **And the pointer at an edge moves it** (the user, 2026-12-22): `MAP.edges()` — four bands along the edges under the bar (its measured foot: its buttons take two rows on a narrow screen; 5 % of the screen,
  30–72 px), drawn faint with an arrow, brighter under the pointer; `edgeAt()` from `hov` (where the pointer rests over the canvas), the deeper
  the quicker, up to `EDGE_V` 0.6 of the screen's height a second, every frame while it moves (`tick`); zoomed in, Wallpaper Engine, not a
  telephone. Sheet `-g "ui big map edges"`.
- **A flight within a planet's family is drawn there** (the user, 2026-12-18: from the Earth to the Moon no line): the route seen from the
  planet (`MAP.line`, its own cache — the route map keeps `CHART.line`'s), what lies past the family not drawn; the group under way on it;
  **where it set out from a point and its name** (the user: the line began in the empty — a low orbit is far out on the map's logarithm);
  **the marks stand round their body as drawn, not where the places are**, so (the user, 2026-12-18: zoomed, the line stopped short of
  the mark; bent onto it, it made a V the route map did not show) a hop within the family is a straight dash from where it set out to where
  it is bound — a mark, or a point and a name where there is none — the group on it by the way flown; a flight in from or out to another
  family is its way until near the place at this end (twice its distance from the planet), then straight to it. Sheets
  `-g "map family (trip|zoom|mars)"`.
  `tests/map.spec.js`; sheet `-g "map family trip"`.
- **A telephone's back button closes the map** (the user: it closed the page): opening pushes a step of the history, `popstate` puts the map
  away, CLOSE takes the step back itself (`pushed`).
- **On a telephone the planets' buttons scroll sideways with an arrow at a side there is more** (`.vw.r` / `.l`, `›` / `‹` over a fade).
- **A body's card lists every place at it, a bare orbit too** (the user, 2026-12-17: Triton's orbit was on LOCAL, not on the map); a body
  with no bare orbit offers one — "Io orbit", GO lays it out (`SIM.orbitAt(b)`, as `spawn` does a found orbit) and sends the group.
- **Security's colours as MENU's** (the user: 30–70 read as red): red under 30, green over 70, between a ring in the bars' blue and a word white
  (`secCol`, `secTxt`).
- **The marks grow as the map is zoomed** (the user, 2026-12-17: Neptune's marks stayed as small): `zk` = z^0.6 up to 3.5 — the planets' dots,
  the places' marks, the group, the hit areas, the words up to 1.4×; **the ring of marks round a body spreads faster** (`sp` = z^0.9 up to 7: the user, they should draw apart too). **No MAP tab** (the user: out of place among the
  tabs): OPEN THE MAP at the foot of PLACES, or a tap on the route map.
- **The marks by the screen, not by the scale** (the user, 2026-12-22: on a large screen a family's places were hard to hit — marks of a few
  pixels huddled round their body): `uk` = the screen's height ÷ 760 (1–2.2), × 1.4 in a planet's family, a telephone 1 — on the marks, the
  bodies' dots, the planet's disc, the hit areas and the ring round a body (`zk`, `sp` × `uk`; the words by the zoom alone, `zz`); round a
  body the marks a mark and a half apart, a ring full the next one out. Sheets `-g "ui big map"` (2560 × 1440).
- `tests/map.spec.js`; sheets `-g "ui (desk|phone|laptop) map"`, `-g "ui desk map zoom"`.
- **PLACES' DISTANT only what matters** (the user, 2026-12-17: with the map there is no need of the rest): the missions' places, the stations that
  supply, the shipyards, the outposts; every other far place is gone to from the map (OPEN THE MAP at the list's foot — the user). LOCAL keeps everything near. **The map's
  place rows say whose it is and whether it supplies** (Earth fleet · RESUPPLY · resupply here; the user: at Uranus one could not tell); the
  card's first line is never hidden on a low screen (the board's rule `.card small:first-of-type` hid it).
- **A contact on patrol** (the user, the same stage: can raiders not come at a patrol?): `SIM.contact` — by the hour of a patrol at its place a
  chance `PATROL_P` 0.12 × (0.4 + 1.2 × the region's danger) (once in eight hours at a security of 50); munitions, a little of the hulls (much
  more with none), the crews' experience; +20 to the mission's grant and +2 to the region (−2 with no munitions). Live (`contactT` 150 s,
  `contactTier` by the region: ● over 70, up to ●● over 40, ●●● under): BATTLE's `raid` at the place — skiffs (and the tier's heavies) come
  out and fight, the plot, the markers; the status line PATROL · CONTACT. Away it is counted the same, unseen. `tests/security.spec.js`.

## Civilian traffic (stage 23, `js/work.js` `traffic`, 2026-12-17)
- **At a station or an outpost** (`trafficAt`, in orbit at a set with a station): haulers come in from 7.5 km on its far side (`station(…, back)`),
  lie 90–210 m off it for 1–2½ minutes and leave on their drives (role `trade`; their last stop `home`: let go there). How often: `TRAFFIC`
  [seconds of the screen between two, at most at once] by the set — the port 70 / 3, the anchorage 100 / 2, the yard and the ring 110 / 2, the
  works 130 / 2, a depot 150 / 2, the Long Watch 170 / 2, a hold 200 / 1, the outpost 220 / 1, ours 260 / 1 (× 0.55 with a trade office), a vigil
  300 / 1, a relay none — divided by (0.4 + 0.6 × the region's security / 100). None at a place at war with the group, an outpost being built,
  damaged or raided, nor while a real fight or a boarding of haulers (inspections, a hauler that fired) or an evacuation goes on there.
- **Whose** (`trafficPick`, by the station's `STATIONS[set].who`): Earth's and the civil a freighter or a lighter, civil paint (one in ten the
  Consortium's, a few the Covenant's); the Consortium's **its ore carrier with a cutter beside her** (half), **its repair barge**, or its
  freighter; the Covenant's a freighter or lighter in its bronze. Ships `orecarrier`, `barge` (js/ships.js `buildHauler` cargo `pods`, `deck`).
- **On a flight** (burn1, flip, burn2; no fight, no ambush, no interception): a ship met — a hauler on her own burn crossing the group's way
  2.5–5 km off its side, 18 km of her course in the group's own frame (role `pass`, `LOCAL`, kept by `clearGuests`); one every 2–5 minutes of the
  screen, fewer where it is less safe.
- **Made ready unseen before it is wanted** (`trafficReady`, `tnext`: as a fight's next ships — built, then drawn at 1e-5 one part a frame by
  `UNSEEN`; in the dark between two shots where the cinema has one, else — **the isometric view**, a ship held, a long shot — one thing every three
  seconds: the user, 2026-12-17: "do not forget the isometric camera"); she comes in only when it is done. Let go after two idle minutes.
- `tests/traffic.spec.js` (a test draws no frames: it calls `UNSEEN.tick` itself); sheets `-g "traffic (port|yard|works|pass)"`, `-g "model (orecarrier|barge)"`.
- None beside a mission's own haulers (a convoy, an escort) either.
- **A sheet that ran for long may end in the dark between two shots** (the port's came out black: the director's shot was at 582 s of 600 and
  fading — `PIPE.fade` = `CAM.fade`, 0 black): the traffic sheets set `CAM.fade = 1` before they draw. Not a fault of the game.
- Not done: the traffic is not drawn on the system map; a hauler that lies off a station does not dock to it.

## Spaceports (stage 24, `js/stations.js` `spaceport` / `cradles`, `js/work.js` `lifts`, `js/ships.js` `buildLifter`, 2026-12-17)
- **Two places** (js/sol.js): **Meridian Spaceport**, low Earth orbit (450 km, `spaceport`), and **Tharsis Spaceport**, low Mars orbit (400 km,
  `marsport`), both `set: 'spaceport'` (`SETS.SEED` 1 / 2), the civil's, a supply station (`OPS`); start places among the properties. Not a space
  elevator (the user: the Earth's would want a cable stronger than anything made) — a port between the ground and space.
  **A third, the Covenant's** (the user's choice of three offered: the Moon, Titan, Callisto): **the Kraken Gate**, low Titan orbit (700 km,
  `titanport`, `set: 'cspaceport'`) — its seat, thick air and little weight. A Covenant settlement in the game (`OPS` 'watch': its territory,
  supplies from +30, its missions, at war it fights); `stationPlan('cspaceport')` its slabs (`blades`, a keep, `prow`) with the cradles under
  armoured trunks in bronze, no pier; its lifters `SHIPS.clifter` (the lifter in `COVENANT_PAL`), its haulers the Covenant's (`WORK.PORTS`).
- **The station** (`stationPlan('spaceport')`, `SPACEPORT_PAL` cool white and teal, 1.2–1.5 km): container yards (`cargo`), a habitat, a battery,
  a terminal, berths with a freighter and a lighter, the flagship's pier, one gun platform (above it) and **two runs of cradles** (`MOD.cradles`):
  under the trunk — the planet's side, −Y — a lifter lies along the station in each, held by two half-collars on pylons, an umbilical down to
  her; the first has one moored for good (being loaded, `kid`). Where each lies: `S.cradles` = [x, y, taken].
- **The lifter** (`SHIPS.lifter`, civil, 62 m; `LIFTER_PAL`): a stout round hull, a dark heat shield across her stern with seven bells set into
  it — **she comes down stern first** —, four legs folded along her, a docking collar on a blunt nose, windows, a cargo door. Our own: no fins,
  no grid, no wings.
- **The rockets from the ground** (`WORK.lifts` / `liftStep`, at a spaceport, in its traffic's time — not in a fight or a boarding): one comes up
  at a time, every 70–140 s ÷ (0.4 + 0.6 × security / 100), into a free cradle — `up`: from 52 km below and 26–34 km behind, her drive a light
  climbing out of the air (`glows[0]`, a sprite made at the start, kept a few pixels across while she is kilometres off), a burn to the orbit
  and a burn to stop 1.5 km under the station (`path`, 11 m/s², a coast between) · `close`: up on her jets in 50 s, turned to lie along the
  station · `dock`: 80–180 s · `undock`: down clear of the station's box · `turn`: her nose aft · `burn`: 24 s retrograde · `fall`: stern
  first towards the planet, **her shield glowing as she goes into the air** (`glows[1]`, from 5 km off), gone past 60 km. The director is
  cued to her coming in and to her burn; she is a subject then. Made ready unseen as the haulers are (`lnext`, `liftReady`).
- **The haulers lie on its space side** (`WORK.station(…, side)`: +Y): in from above, out the same way.
- `tests/spaceport.spec.js`; sheets `-g "spaceport "` (`titan`: at the Kraken Gate), `-g "model lifter|station c?spaceport"`.

## New ships: the EW ship and the minelayer; mines on a lane (stage 25, 2026-12-17)
- **Earth's electronic-warfare ship** (`SHIPS.ewar`, 'EW ship', 160 m, `buildEwar`: the spine's lines, no railgun): phased arrays on her flanks and
  belly, **a rotodome on two struts on her back, turning** (`B.dyn`; the user: the first mast of emitters looked comic — "a disc like an
  airborne early-warning plane's"), two great dishes on pylons, racks of decoy tubes (black inside: a bore, a bottom deep in it, a lip — the
  user, 2026-12-20, saw the deck lit through them; sheets `-g "model ewar decoys"`), point defense only. Asked for at a yard (`CLASS.ewar`:
  3400, rating 10, 4 h; REQUEST no longer says "enemy hits −15%": no other class has such a line, the user, 2026-12-18). **In the game** `SIM.ew()`: each in action (not over 70 % damaged)
  takes 15 % off the enemy's hits (`hit` × (1 − ew)), +5 a step of her gear (`GEAR.ewar`), `EW_CAP` 35 %. **On the screen** (`BATTLE.missile`):
  an enemy missile may be lured — a decoy put out off her side, a flare drifting away (`decoys`, flashes) — the missile goes for it and bursts
  on nothing (`lured`); the point defense leaves lured ones be; the chance × 1.6 of her share.
- **The raiders' minelayer** (`SHIPS.minelayer`, 200 m, `buildHauler` `cargo: 'mines'`, rough): a hauler taken, her bays mine racks (a rail on
  each quarter of the spine, six mines hung from it, `mineBody`), two chutes aft below. A heavy of ●● (a third of the time instead of the
  hulk) and ●●● (half); **in a fight she lays mines** — one out of a chute every 5–9 s, drifting to the group (`BATTLE.laid`).
- **Mines on a lane** (`SIM.minefield`, `S.trip.mf`: `MINE_P` 0.12 × the two regions' danger, a share 0.2–0.8 of the way): munitions spent
  (2–5), a hit now and then (0–2 of the hulls); with no munitions the field takes 3–7. Live (`mineT` 90 s, not during an ambush):
  `BATTLE.kind` 'field' — mines streaming past from ahead under the burn (`laid`, in the missiles' mine mesh), the point defense takes them
  (they are its targets after missiles), one within a hull's reach bursts on it. The status line MINEFIELD, the plot MINEFIELD · N MINES AHEAD.
  **Mines get no markers** (the user asked: too many) — red rings on the tactical plot, "· N MINES" on its count line. `?scene=field` on a flight.
- **Her jammers' housings** (the user, 2026-12-17: the two dishes looked comic — a picture of a ship's EW suite): on each flank aft of the
  arrays a plinth, two boxy wings set at an angle each faced with three rounded radomes (`pill`: a cylinder flattened), an upright drum
  between them. Our own shape. Sheet `-g "model ewar close"`.
- **The great guns, seen closer** (the user, 2026-12-17, for the turret camera): **recoil** — a gun's barrels thrown back at the shot (L 3.2 m,
  M 1.3) and run out over a second; **the reload** — brought to the loading angle (`ELOAD` 5°), held, raised to the target again before the
  next (`S.fired(t, cyc)` from js/battle.js, `recoil`, `laidAt` in `place`: for the eye only); **a gun's flash** (`BATTLE.gunFlash`): a white-hot
  core for a blink, the propellant's gas in a glowing tongue thrown forward and gone in a fraction of a second, burning grains in a narrow cone
  (no smoke, no ball that hangs: vacuum) — ours, the heavies', the stations'; the flash pool 80. **Every turret trains on the target's bearing**
  even when her hull is in the way (laid low), not looking about elsewhere (the user: one turret looked another way). **A launcher's missile
  leaves along its rails** (`S.bore`, `m.boost` 0.6 s) and only then turns on her target (they went through the hull). **The light of a flash**
  (`BATTLE.light`, `lightHulls`, `U.blast*` in js/hull.js): a gun fired or a blast lights the hulls near it for a moment, their shadowed sides
  too — a light of each hull's own, no light in the scene (WebGL 2 only since 2026-12-26: "Real lights for the flashes"). Sheets `-g "fight turret"`
  (recoil, reload).
- **What the boarding party found** (`SIM.silent`, `SILENT`; the user, 2026-12-17: a silent contact inspected should say how it ended): at
  the end of an inspection the radio's BOARDING PARTY tells one of fourteen outcomes by weight — survivors in the shelter, a crew in cold
  sleep, all hands lost, a dead reactor and a bored crew, an automated freighter, salvage (+6 spares), a full magazine (+5 munitions), a
  smuggler, and the strange ones (warm coffee and nobody, airlocks open from the inside, a log that stops mid-sentence, the clocks all at one
  minute, a memorial ship, the ship's cat); rescues +1 to the rating. `tests/missions.spec.js`.
- **Fireballs** (the user, 2026-12-17: the flashes looked flat; the sibling projects' fire — Forward Air Base, Danger Close — is sprites of a
  radial picture, its look from many short tongues rising with smoke: no up and no smoke here, so its way is kept, not its parts):
  `BATTLE.fires`, 24 sprites with a shader of their own (`SpriteNodeMaterial`: turbulent fractal noise — a white-hot middle, tongues, a torn
  edge — swelling and cooling white → orange → red over `age`; one program, a material each only for its uniforms, made at the start and
  drawn once under the splash, `fireWarm`). `fireball(p, size, life, v, heat)`: every blast (`boom`: a short white core, the fireball, two
  more billows for a great one), a gun's flash (the gas thrown forward), a shell's hit. Sheet `-g fireballs`. Fill rate to measure in stage 29
  (a large one close to the camera).
- `tests/ewar.spec.js`; sheets `-g "model (ewar|minelayer)"`, `-g "ew "` (field, decoys, minelayer).

## New missions (stage 26, 2026-12-17)
- **Simulated rounds** (the user): a drill costs nothing and says so — the mission is a "Gunnery drill" (no munitions spent, none needed), and
  every drill reads DRILL · SIMULATED ROUNDS (the status line, the plot's head, the menu's TASK), the music's one too.
- **An exercise** (`exercise`, at an orbit, 2–4 h, `m.tf` the other group's number): nothing spent, the crews learn as at a drill; at its end
  the other group's commander on the radio. On the screen (`BATTLE.kind` 'exercise', `WORK` role 'exercise'): three or four of ours in our
  paint (a destroyer, frigates, corvettes) out at 3–4.5 km, fighting back on simulated rounds — their shells and every missile only mark a
  hit (a small amber flash, `COL.sim`, `m.sim`), a ship "killed" is **ruled out** 12–20 s (`simOut`: nobody's target, her guns still, a
  hollow mark on the plot) and comes back in; never blown up. The plot EXERCISE · SIMULATED ROUNDS, amber marks, "TF 12 · N IN PLAY · M RULED
  OUT"; the markers "TF 12 · FRIGATE", not as the enemy. `?scene=exercise`.
- **A courier run** (`courier`, two legs between stations, `join`/`drop` 0.2 h): a sealed case wanted by an hour (`cdlH` from the flights
  there and on × 1.35 + 2–5 h; `m.cdl` from the acceptance) — **paid for the speed** (`m.bonus`: up to 60 % of the base by the time left),
  **lost when late** (`lapse`: a point of the rating, the command says so). The card "wanted within / wanted in …", under way "the case aboard,
  wanted in …".
- **A flight recorder** (`recorder`, `at: 'giant'` — a low orbit over Jupiter's, Saturn's, Uranus's or Neptune's clouds, found as it is
  offered; 1–2 h; `risk` 0.4 of the hulls an hour): a shuttle goes down 2.8–3.6 km under the group to the recorder's beacon (`WORK.recP`, a
  red blink), a drone with her now and then; the director on the dive (`show`, the boat a subject, `atD`); the shuttle on the radio at the end.
- **Those escorted fly with the group** (the user, 2026-12-17): on the second leg, under way with none of them about (the page started on the
  flight, a pause played through), they are put in their places beside the group at once (`WORK.others`, before `quiet`); **the Covenant's
  ship is one** (it was three haulers in its paint); a Covenant ship escorted draws an ambush as traders do (+0.2).
- **Hits are blasts** (the user: "funny balls"): the soft ball of light that hung 1.25 s after every `boom` is gone, the white core shorter;
  a shell's or a slug's hit, a drill's target, a base hit are small blasts of their own (`boom`: the fireball, the fragments, the light).
- **The scuttled station abandoned and broken** (the user): what was moored gone, nothing turning (`S.still`: no wheel, no dishes, no lamps),
  her guns off, her hull broken across — the far part a few metres off and bent, what stood on it gone (js/poi.js `scuttle`).
- **City lights from a low orbit** (the user: at 450 km heaps of squares — a texel 5–10 km): near by the map is a density — each small cell has
  a light or not, the likelier the brighter (`has`), each lit point brighter where they are few — and the map read askew a second, finer way.
  Sheets `-g "earth night (spaceport|low close)"`.
- `tests/stage26.spec.js`; sheets `-g "fight exercise|mission recorder|fight destroyer guns"`.
- **The great guns again** (the user, 2026-12-17): the barrels' elevation seen eases to the one wanted (`t.ev`, 0.5 rad/s for a great mount) — a
  shot before the reload was over snapped them up; **a ship's turrets fire in turn** (`t.pend`: 0.22 s apart); **a gun's flash by its size**
  (`gunFlash(…, size)`: a great mount by its own scale × 0.85, an M one 0.26 — a destroyer's flashed as a battleship's) and **dimmer near the
  camera** (to 0.45 within 150 m × its size).

## The balance (stage 27, 2026-12-18)
- **Measured** (`-g balance`, `test-results/balance.json`: games with the XO for fourteen days, day by day — every region's security, where the group
  is, the budget, the upkeep, redeployments, raids; at Brisk, at Realistic, at Brisk with four outposts). Before: at Brisk the budget grew some 3300 a
  day (8–9 missions a day), every region the group was not in lay at its floor within two or three days (four or five of seven red), the outposts in
  unsafe regions (Europa, Titan) were raided and damaged within the fortnight and never mended, at full upkeep. The XO redeployed one to three times
  a fortnight at Brisk, never at Realistic (flights of weeks).
- **Settled with the user**: **a mission's grant for the work by TIME** (`PAYR` 1 / 0.6 / 0.5 / 0.5, `payK`, set as it is offered: the card says
  what is paid); **security by the clock**; **a damaged outpost at half its upkeep, the XO looks after one near at hand** (see "Outposts").
  After: at Brisk some 2700 a day, the regions he works in held at 45–80, the others falling over five days, not under two.
- **Found**: a flight of no time made the grant for the distance 0 / 0 and the budget NaN (`arrive`); a save so spoiled is repaired in `init`.
- **The soak with the second plan's things** (`tests/soak.spec.js` "a round of …"): six rounds of the spaceport, the port, an outpost going up and the
  yard, flown — haulers, lifters and ships met on the way seen, nothing left behind.
- **Frame times at the busiest place** (the spaceport with its traffic and lifters) are left to stage 29: the Browser pane was hidden.
- `tests/balance.spec.js`.

## Voices for what is new (stage 28, 2026-12-18)
- **Read with the user first** (docs/stage28.md: what needs lines, the kinds, the lines as said). **The group is never named on the air** (the
  user: Task Force 7 stays in the interface; a line says "Commander" or "task force").
- **The lines** (`D:\ace_step\tts_cast\stage28_lines.py` → lines.json, tags_new.json, `who.json`): 104 runs and 12 of the Covenant's own,
  185 phrases, 10 answers to the player, by the same cast, heard again by Whisper, put on the air (`air_all.py`: only the new — what is in
  the packs stays as it was), into the event packs (`pack.py`: a kind of one or two runs in every one of the three; stage 28's kinds shuffled
  by a stream of their own so the packs of ours are byte for byte the same). The drill's "Live fire drill" run left out (`bad.json`): a
  drill is on simulated rounds. `AUDIO_V` 8.
- **The Covenant's traffic control** (`trade:cov`; the user heard samples first: "only a little formal"): always the one measured voice
  (ctrl_04, fixed by `who.json` in gen.py), the haulers' crews the others.
- **The kinds** (`RADIO.NOTES`): `secdown` / `secup`, `postsite`, `postup`, `postmod` (sub the module), `postraid` (fight), `postheld`,
  `postdmg`, `postsafe`, `postfixed`, `unpaid` / `paid`, `trade` (sub `big` / `small` — `@post` lines at an outpost of ours only,
  `RADIO.holds('post')` — / `cov`), `pass`, `liftup` / `liftburn`, `decoy`, `lured`, `mines`, `minelay`, `exercise`, `ruledout`, `courier`
  (sub `aboard` / `delivered`), `dive`, `recorder`, `silent` (sub the sort: `SIM.SILENT_S` — crew, lost, empty, supplies, smuggler, odd;
  the log keeps each outcome's own words). Weights low for the traffic (1): it never steps on the work's own lines.
- **The game's own events** (`SIM.ev(kind, sub)` → `SIM.evq`, taken by `RADIO.watch` through `SIM.events()`): **live only** — nothing
  of the time away (`awayUp`), one older than 30 s let go unsaid, eight at most kept. The screen's by `BATTLE.note` where they happen
  (a decoy put out and a missile lured, a minelayer laying, a ship ruled out, a dive, a hauler in to a station, a ship met, a lifter).
- **The voice** answers BUILD AN OUTPOST and a module's BUILD (`build`), HAND OVER and a ship's HAND BACK (`handover`).
- `tests/music.spec.js` "what the second plan brought …": every `NOTES` kind has lines in the packs; a security event said live and none from
  the time away; a boarding party's sort.

## Raider bases that are not rocks (stage 30, 2026-12-18)
- **The hideout** (`set: 'hideout'`, "Raider hideout", `stationPlan('hideout')`, `DERELICT_PAL`: a station of the first wave bleached by the Sun):
  a reactor, tanks, a wheel, solar wings, a habitat, `junk` lengths with what the raiders bolted on (`jury`), berths with a skiff and a hulk or
  the minelayer, a missile drum; now and then a gun platform. **The raft** (`set: 'raft'`, "Raider raft", `plan.raft`): a thin spine of junk
  round an old reactor, a spire's collars and berths with a freighter, a lighter and hulks moored all round in their rust (`kidPal`: a module's
  moored ships in a paint of the plan's, `moorKid(S, key, m, pal)`); the frigate taken now and then.
- **In the game** as a den is (`OPS` strike, `L.hp` 100, a tier, `rocky` placement, `SIM.BASES`: den 0.32, lair 0.2, hideout 0.26, raft 0.22 —
  a stronghold first as before); on the screen a station's fight (no rock: `@rock` lines are not said), its marker RAIDER HIDEOUT / RAIDER RAFT.
  **Its end**: a station's (`breakUp`: cut at the module joins); **the raft comes apart into its ships** — each moored ship (`h.userData.kid`)
  dark (`still`), drifting away and turning, not gone in the blast.
- `tests/battle.spec.js` "raider bases that are not rocks"; sheets `-g "station (hideout|raft)"`, `-g "base fight"`.
- Far out they are dark — at 2.4 AU the Sun gives a sixth of the Earth's light, and a station has no light of its own on its shadowed side
  (the showroom's pictures have a fill light): physics, not a fault.

## The README's pictures anew (stage 31, 2026-12-18)
- **1920 × 1080 on the high preset** (the user): `tools/shots.config.js` — the review sheets in a Chrome on the PC's own card (WebGPU), the
  harness's `EFTF_Q` / `EFTF_GL` (`?q=`, `?gl=` for every page): `EFTF_Q=high EFTF_GL=webgpu npx playwright test -c tools/shots.config.js -g
  "readme|base fight|outpost full|ui desk map$"`, then copied as jpg (quality 86) into `docs/screens/` (1–6 as before, 7 the spaceport, 8 a
  raft under fire, 9 the system map, 10 an outpost with every module). A sheet that puts the camera by hand also sets `CAM.focus` (the
  shadow map is fitted to it) and the far camera's turn (`SPACE.cam`), or the sky and the shadows are another shot's.
- README: a second table of the four new ones; a new game's TIME (Brisk) said.

## The director looks at where the group is bound (the user, 2026-12-18: flying sunwards to Mercury it was never seen)
- A shot of a body (`kind: 'body'`) is of the body, not of the ships: **no lit side asked** (`free` without the Sun; `ahead` the same). The body
  the group is bound for and the nearest one (the largest in the sky) are in the list even with the Sun behind them; on a flight `body` weighs
  4 (2 elsewhere) and its target is the destination six times in ten. Ships are still filmed from their lit side in every other shot.
- `tests/fleet.spec.js` "on a flight the director looks at where the group is bound …" (to Mercury: a quarter of the shots, all sunwards).
- **At a point of interest, it is the shot's subject** (the user, 2026-12-18: at the comet it was never filmed — a subject of a kilometre and
  more, the camera kilometres off, failed its lit side or had the ships between it, and another subject was taken): its subjects are marked
  `poi` (js/poi.js); half the shots take one of them, from any side the light may be, the ships between welcome. `tests/poi.spec.js`.
- **Painting the whole group shows one of it close** (the user, 2026-12-18): `UI.groupFace()` — an escort in the group's paint (frigate,
  destroyer, corvette, cruiser, EW ship), else any, else the flagship — held as a ship picked is. `tests/group.spec.js`.

## MENU's cards fold (the user, 2026-12-17: on a telephone the menu had grown long)
- RANK, RADIO LOG (a small screen's), STANDING, SECURITY, SIGHTS: the head a button (`UI.fold(key, title, summary, body, cls)`, `data-fold`) with what
  matters in a line (the rank and the rating; the last speaker; both standings; the region the group is in and its security — not the lowest: the user; N of 14 seen), the body only when open;
  **all folded at first**, what is opened kept (`eftf.menu`, `UI.open`). The cards with a switch on them (the XO, TIME, SKIP) stay as they are.
  (Folded cards rather than a submenu: the summary is seen without a tap.) The tests and the sheets open them all with `UI.unfold()`.
  Sheets `-g "ui (desk|phone) menu"`.

## The text read over (the user, 2026-12-17)
- Every word the player reads went over once more; the user's choices: "Drive off Halden-Vey security" (no "its"), the settlement strike's and
  the passengers' lines said plainly, "OUT OF MUNITIONS · mining stopped", "CLAIM WORKED OUT", "Three claims guarded", "Unlocked: …" on a
  citation, "Report your status", STANDING "How the factions regard the group", the XO's card "On: … Off: the group does only what you order",
  TIME "… A change made in flight applies once that flight is over", RANK "destroying a base gives three times the rating", the away card
  "(only the first seven days count)", a command tanker, SIGHTS "See every kind in a group to earn a citation", "Scuttled station", the
  settings' reset and install notes, the property "Interface (status bar, mission board)". The radio says a ship ordered is ready in the
  time TIME makes it (it said the class's hours). **Left as they are** (the user): the characters' own speech ("The Watch has let it rest").
  README and project.json brought up to date (the flight times at 0.5 g, twenty-six places, every mission, threat tiers, strongholds, both
  factions both ways, points of interest, scrolling, every property) and American spelling (defense, leveled, kilometers).

## The route map (`js/chart.js`) — stage 3
- **A way that passes under the planet is hidden by its disc** (the user, 2026-12-17: Neptune to Triton went straight across it): the chart looks
  down from the ecliptic's north, and a way may pass radii under a planet (never through it: js/nav.js); `line` keeps each point's height, and a
  point under the planet inside its disc is not drawn. Sheet `-g "chart under"`.
- A 2-D canvas in a corner (`#chart`; the property `routemap`, `?map=0`), drawn four times a second: looking down on
  the ecliptic, the orbits, the bodies on the game's date, **the trajectory as it will be flown** (each point on the
  date the group is there, so the line ends where the target *will be*), the flown part solid, the rest dashed, the
  group an arrow. On a trip inside one planet's family (the Earth to the Moon) the chart is that planet's.
  Under it: the day of the flight of its days (hours for a short hop), the distance to go, the speed, 0.03 g, the date.
  In orbit: the Sun's chart, the place's name, where next and when.
- Words in American English, plain (the interface's rule). `TASK FORCE 7` is a placeholder until the game names it.
- **With the game the map's clock is the system's own, local** (the user, 2026-12-15: "the system's time, not the
  simulation's"); the sky still stands as the game's date has it. Without the game it shows the sky's date, UTC.

## Cameras (`js/camera.js`)
- **A lit subject, and one that is doing something** (the user, 2026-12-15): a shot's place is first looked for on the
  subject's sunlit side (`CAM.lit`: strict for five tries, then eased), an on-board view with the light behind the
  camera is the likelier; a ship away on an errand or one that has just fired weighs three times and more
  (`FLEET.busy`), a drone at its cutting and a tug with a pod are subjects too.
- **On-board cameras** (the user, 2026-12-15): one shot in five is from a camera fixed to a ship's hull (`boardShot`: on
  her back looking aft, at her stern looking forward, off either flank; on the flagship over the flight deck too) — it
  turns and burns with her. `?shot=board`. **Shots fade in and out over 1.3 s** (`CAM.F`; the user: slower, smoother).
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
- Load order: `core → sol → maps → planets → space → hull → ships → sets → stations → bases → poi → nav → sim → fleet → work → audio → music → radio → battle → group → camera → chart → map → ui → transfer → main → properties → settings` (the showroom: `core → sol → maps → planets → hull → ships → sets → stations → bases → showroom`).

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
| `js/poi.js` | `OLD_PAL`, `TRIAL_PAL`, `POIS`: the points of interest on the screen (`init` — the comet's tails, `make`, a builder a kind) |
| `js/nav.js` | `NAV`: the date, the place, the transfer (`init`, `jump`, `go`, `plan`, `end`, `anchor`, `pathAt`, `when`, `near`, `clear`, `update`, `frame`, `pick`) |
| `js/sim.js` | `SIM`: the game's state and rules (`KINDS`, `offer`, `fill`, `take`, `choose`, `finish`, `away`, `update`), `SAVE` |
| `js/ui.js` | `UI`: the books, the board, the job, the card for the time away |
| `js/fleet.js` | `FLEET`: the group in formation (`init`, `add`, `pose`, `order`, `reset`, `aligned`, `turnTime`, `update`, `draw`, `subjects`) |
| `js/work.js` | `WORK`: the flagship's boats at work (`span`, `init`, `home` / `ship` / `station` / `rock` / `picket` / `miner` / `wreck`, `opAt`, `scene`, `sortie`, `path` / `fly`, `aboard`, `recall`, `send` / `errand` / `move`, `guest` / `others`, `update`, `subjects`) |
| `js/audio.js` | `AUD`: the music's level, beats and the latch `armed` (`feed`, `beat`, `update`, `stood`, `demoFrame`) |
| `js/music.js` | `AUDIODATA`, `bandsOf` / `analyserFor`, `MUSIC`: the page's own music and the voice that answers an order (a browser only) |
| `js/radio.js` | `RADIO`: the chatter strung together from packs of phrases (`pace`, `fetch`, `say`, `tick`) |
| `js/battle.js` | `BATTLE`: the fight on the screen (`init`, `kindAt`, `flash`, `shot`, `missile`, `foes`, `update`) |
| `js/group.js` | `GROW`: the game's group on the screen — ships that join, refits, the flagship's modules, paint (`init`, `update`, `join`, `paint`, `make`); `DECAL`: numbers, names and ribbons on the hulls |
| `js/chart.js` | `CHART`: the route map (`init`, `show`, `size`, `tick`, `orbit`, `line`, `draw`) |
| `js/map.js` | `MAP`: the system map over the whole screen (`open`, `close`, `tick`, `draw`, `bar`, `card`, `click`) — stage 22 |
| `js/showroom.js`, `showroom.html` | `SHOW`: one ship — or a station — in the light of space, buttons and URL parameters |
| `js/camera.js` | `LOCAL`, `CAM` (`init`, `resize`, `setMode`, `frame`, `subjects`, `all`, `update`, `cine` / `watch` / `cue` / `next` / `look` / `aim` / `free` / `clip` / `dist`, `iso` / `isoTilt`, `place`, `local`, `focus`) |
| `js/properties.js` | `WE_PROPERTIES`: project.json's properties, made by `tools/gen_properties.py` — never edit by hand |
| `js/settings.js` | the settings of a browser (a gear and a drawer); never in Wallpaper Engine |
| `sw.js`, `manifest.webmanifest`, `favicon.svg`, `icons/` | the installed app (stage 10) |
| `js/main.js` | URL parameters, `GROUP`, WE properties, `init`, `jumpTo`, `buildProbe` (`?probe=1`: a grey test hull in place of the group), `warm` / `settle`, `PIPE` (`initPipeline`, `updatePipeline`, `renderFrame`), `updateLights`, `frame`, `step`, `VSYNC`, `RES`, `AUTOQ`, `PERF` / `GPU` / `perfFlags` / `perfReport`, `APP` / `appInit` / `appInstall` |
| `project.json` | Wallpaper Engine: title, properties (`applyUserProperties` in main.js reads each) |
| `tests/`, `tools/test.ps1` | Playwright in Docker (SwiftShader, WebGL 2 backend); `tools/preview.spec.js` renders the review sheets, the README's pictures and the preview films (`tools/gif.js`) |

### What comes from Pit Wall (`../pit-wall/js/main.js`, `core.js`; keep it in step when it is improved there)
- **Quality** (`CFG.quality`: `auto` / `low` / `high`; `js/core.js`): `low` = no multisampling (in Pit Wall it was more
  than half of every frame), pixel ratio ≤ 1.25, coarser spheres, fewer stars, one octave less of noise. `auto`: the
  card's name decides first (`gpuName`, `weakGPU`: Intel UHD / HD / Iris, AMD's built-in Radeon, a telephone's: low); a
  card it does not know starts on high and is measured a minute in (`AUTOQ`) — too slow, and it is low from then on
  (`eftf.autoq`, by the card's name). The presets build the sky and the spheres, so a change loads the page again;
  Wallpaper Engine gives its properties once, so the choice is kept in `eftf.quality` and read at the start.
- **`VSYNC`**: the frame limit — Wallpaper Engine's own, else 60 (`?fps=`, 0: none); in a browser a whole number of the
  screen's frames when that is near the limit, so frames stay even.
- **`RES`**: the picture's resolution follows the frame rate (the median frame of a second; `?res=0.7` fixes it) — **on the low preset only**
  (the user, 2026-12-16: the high one is drawn whole; a card too slow for it is put on low by `AUTOQ`).
- **`warm` + `settle`**: every shader before the splash goes — hidden things shown, empty instanced meshes given one,
  frustum culling off while it compiles, the passes one after the other, then a whole frame drawn (the bloom and the
  output are only made by drawing), then four frames more each waited for by the card (WebGPU). `tests/boot.spec.js`
  holds it: **no shader is made after the start**. A new thing that appears later (a ship, an effect) must exist,
  hidden, at the warm-up.
- **`perfReport(sec)`**, `perfFlags({ gputime: true | bloom: false })`.
- Not taken (yet): the lens's blur (`LENS`: far background out of focus — to try with the ships, stage 2), cascaded
  shadows (`CSMShadowNode`: the ships will want a shadow map of their own instead), the television wipe between places
  (`WIPE`: a candidate for the cut into a transfer, stage 3), the save's transfer by file / QR (`SAVEIO`, stage 4).
  (The app install and the settings drawer came in stage 10; the tests in six shards in CI on 2026-12-15 — one runner
  went over its 30 min: `.github/workflows/tests.yml`, `--shard=N/6`, a report per shard on failure.)

## Running & testing
- Browser preview: `python -m http.server 8773` in this folder (the launch config `eftf` in
  `PycharmProjects/.claude/launch.json`) → `http://localhost:8773/`. URL parameters: `?loc=saturn`, `?cam=iso`,
  `?iso=orbit`, `?az=60`, `?zoom=150`, `?shot=planet|sun|body|stars`, `?shotlen=60`, `?q=low|high|auto`, `?aa=0`, `?res=0.7`,
  `?fps=0`, `?tm=agx`, `?exp=1.2`, `?bloom=0`, `?maps=full|far|off`, `?group=flagship,frigate`, `?tour=0`, `?to=mars`,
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
- **Without Docker** (the RTX 5080 PC): a portable Node 26 and Playwright's browsers lie in `D:\ace_step` (`node\…`, `pwbrowsers`); with that Node on `PATH` and
  `PLAYWRIGHT_BROWSERS_PATH` set, `npx playwright test …` and `npx prettier --write …` run in the repository as they are.
- `tools/format.ps1`: Prettier over the project's own JavaScript (in Docker, as the tests).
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
  (WE's CEF caches aggressively). Current: `v=260`.
- **A WE dropdown option is at most 18 characters** (cut off in the list otherwise); `repo.spec.js` checks it.
- Personal git identity in this repo (`wladbelsky`, set locally). Remote: `origin` = github.com/wladbelsky/Earth-Fleet-Task-Force
  (first push 2026-12-13, at the user's word); later pushes only when asked. The stage-1 commit was rewritten once before
  that push (the user's choice: the unpacked JPG maps never went up) — **never rewrite pushed history**.
- **Formatted code, not the siblings' dense one-liners** (the user, 2026-12-17: "you keep slipping on comments" — a `//` added mid-line swallowed
  the code after it some eight times): Prettier (`.prettierrc.json`: width 120, single quotes; `.prettierignore`: three.min.js, properties.js,
  the packed maps) — `powershell -ExecutionPolicy Bypass -File tools/format.ps1` after editing (`--check` to look only). A comment on a line of
  its own or at a line's end; `const` scratch vectors at module level still. No minified copy for a release (files from disk; size no matter).
- No scrolling UI and no keyboard input in Wallpaper Engine (it passes neither); buttons for anything drag-based.
- In this repo do not rewrite files with PowerShell `Get-Content` / `Set-Content` (UTF-8 and BOM trouble in Motherbase):
  use Python or the editor.
- The interface (from stage 4) in **American English, plain words**, as in Motherbase.
- Licence: PolyForm Noncommercial 1.0.0 (`LICENSE.md`, as Pit Wall's; the user, 2026-12-13); others' parts keep theirs
  (the maps CC BY 4.0, three.js MIT) — the README's Licence section says so.
