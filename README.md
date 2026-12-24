# Earth Fleet Task Force

[![tests](https://github.com/wladbelsky/Earth-Fleet-Task-Force/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/wladbelsky/Earth-Fleet-Task-Force/actions/workflows/tests.yml)

An idle game as a live wallpaper for [Wallpaper Engine](https://www.wallpaperengine.io/) — and a page any modern browser can
open. A task force of Earth's fleet in the Solar System of the near future: real planets and moons where they really are
today, no artificial gravity, no sound in space, ships that turn on their jets and fly on the physics.

**Wallpaper Engine: [Earth Fleet Task Force in the Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3862348361)**

**Play it in a browser: https://wladbelsky.github.io/Earth-Fleet-Task-Force/**

![The group over the Earth](docs/screens/1-earth.jpg)

Most of the time the screen shows the group: a flagship that is a dock of its own and her escorts, in orbit of a planet, at a
station, at work in the belt, or on the long flight between. You glance at it now and then. When you want to, you run it: pick
the missions the command offers, send the group where they are, spend the **budget** the fleet allots you on reaction mass,
munitions, repairs and new ships. A new game runs at *Brisk*: flights ten times shorter than the physics has them and the work three times
quicker; *Realistic* is one to one — the Moon five hours away, Saturn nearly two weeks. Whatever happened while the wallpaper was off is
worked out when you come back.

Everything in it is made up but the sky: the ships, stations, factions and companies are its own.

| | |
|---|---|
| ![The group under its burn over the Earth](docs/screens/2-flight.jpg) | ![Mining in the belt](docs/screens/3-mining.jpg) |
| *A flight is a burn all the way, a flip at the midpoint and a burn to stop; the route map shows the days.* | *At a claim the drones cut rock, the tugs bring pods and the mining ship works her own asteroid.* |
| ![A ship picked for her refit](docs/screens/4-upgrade.jpg) | ![Paint, numbers and names](docs/screens/5-paint.jpg) |
| *A ship picked: the camera goes to her, and her turrets change as she is refitted.* | *Schemes, camouflage and stripes; a number and a name on every hull, ribbons for each citation.* |

![Saturn, above the rings](docs/screens/6-saturn.jpg)
*Every planet and the larger moons where they are today, lit by a Sun that grows dim far out.*

| | |
|---|---|
| ![Meridian Spaceport over the Earth](docs/screens/7-spaceport.jpg) | ![A raiders' raft under fire](docs/screens/8-raft.jpg) |
| *A spaceport in a low orbit: haulers on its space side, rockets from the ground coming up into its cradles and falling back.* | *The raiders live in what they took: rocks, a derelict station, a raft of captured ships lashed together; the tactical plot in a fight.* |
| ![The system map](docs/screens/9-map.jpg) | ![An outpost of the group's own](docs/screens/10-outpost.jpg) |
| *The system map: every place known, the regions shaded by how safe they are, a card for each — go there, or build an outpost.* | *An outpost the group built: tanks, a repair bay, a pier, a battery and gun platforms; it supplies where nothing else does.* |

## Install
- **Wallpaper Engine**: subscribe [in the Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3862348361) and pick *Earth Fleet Task Force* from *Installed*.
  From the source: copy this folder into `…/wallpaper_engine/projects/myprojects/` (or open `project.json` with the
  editor's "Open from File") and pick *Earth Fleet Task Force* from *Installed*.
- **A browser**: open [the hosted page](https://wladbelsky.github.io/Earth-Fleet-Task-Force/), or serve the folder (`python -m http.server 8773`) and open `http://localhost:8773/`. WebGPU where the
  graphics card supports it, WebGL 2 otherwise. The gear holds the settings (the same as Wallpaper Engine's properties). Over http(s) it
  can be installed as an app (the browser's menu, or the settings' INSTALL button): its own icon, full screen, and it opens without a
  connection once it has run. A telephone gets a layout of its own: held upright, the board is a sheet along the bottom.

## How it plays
1. **The places.** Twenty-six fixed ones from Mercury to Neptune — orbits, Earth's shipyards and anchorages, the Consortium's
   depots and works, the Covenant's holds, a free port on the Moon — and more found and lost as the game goes: claims of rock,
   raiders' dens and strongholds, bare orbits, and **points of interest** with nothing to do but look — a comet, a derelict of the
   first wave, an old battlefield, a memorial beacon, another task force, a station scuttled into a giant's clouds — watched for a
   few minutes and logged on SIGHTS, a citation for seeing every kind of a group. The PLACES tab lists them, near and far, with what
   goes on at each; GO sends the group.
2. **The missions.** Destroy a raiders' base or stronghold, deliver ore, patrol, survey, a live-fire drill, guard the miners at a
   rich claim, defend a station, clear its approaches of mines, inspect haulers at a station or on a lane (now and then one carries
   contraband), answer a distress call, escort traders, carry passengers, evacuate a station, tow a disabled hauler, intercept a
   raider ship in flight, turn an asteroid aside — and the factions' own. Fighting missions carry a threat tier (●○○○ … ●●●●) and the
   group's odds against it; the heavier tiers open with rank. Accepted missions stay until done; the farther, the more the grant.
3. **Supplies.** Reaction mass for every flight, munitions for every fight, the hulls worn by fighting and mended at a station
   (a shipyard faster). The budget is allotted by the hour and added to by missions; it is never money of your own.
4. **The group grows.** Ships asked of the command at a shipyard (a corvette in an hour, a battleship in a day) come off the yard
   and fly to their place. Each ship's mounts are fitted in three groups — guns, missiles or point defense — and her systems
   improved; the flagship builds modules under her dock hull. Crews are numbers: a complement, how many are aboard, their
   experience.
5. **The factions.** Raiders are always hostile. The Halden-Vey Consortium and the Covenant of the Long Watch (its territories round
   settlements all over the system) can each come to trust the group — more missions, help in a fight, supply — or go to war with it,
   when its stations close and its ships open fire; peace comes back only through its own missions. The STANDING card says what each
   level gives and what comes next.
6. **Looks.** Paint for the whole group or one ship; a hull number and a name on every hull; citations from Earth for what the
   group has done, worn as ribbons, each opening a paint.

Or leave it to the **XO**: he accepts missions, flies them, mines and resupplies. Off by default.

With music playing (Wallpaper Engine passes it on), a fight's guns fire on the beat, and with no enemy about the group holds a
live-fire drill to it. In a browser the page has music of its own — calm in the quiet hours, another for a fight — and radio chatter in
the background; it starts at the first click, its switches and volumes are in the settings, and it falls silent when you play a file
of yours there. There is no keyboard: everything is a click; a long list scrolls under the wheel or a finger (in Wallpaper Engine it
gets ▲ ▼). A tab pressed again puts the board away; in Wallpaper Engine the interface can fade while the mouse is off it (a property) and comes back when the mouse is over it.

## Properties (Wallpaper Engine)
| | |
|---|---|
| Camera | Cinematic (shots of a ship, the group, the place, against the planet or the stars) or Isometric (static, orbit, drift) |
| Shot length, Camera zoom | how long a cinematic shot lasts; how close the cameras stand |
| Isometric camera, Camera angle, Rotation speed | the isometric view: static, orbit or drift, its angle and pace |
| XO flies the missions | the XO on or off |
| Time, Time controls | Realistic, Brisk, Fast, Very fast: how much shorter the flights (and, less so, the work at a place) are; whether the menu shows TIME and SKIP THE FLIGHT |
| Route map, Interface | the map in the corner; the status bar and the mission board |
| Hide the interface | it fades while the mouse is off it, back when the mouse is over it; off by default (an open tab is put away after a minute and a half unused either way) |
| Taskbar space, px | the room kept at the bottom for Windows' taskbar: the interface, the system map and the markers end above it (48 by default) |
| Import save code | paste a save code here (copied in MENU → SAVE, or exported from the browser) to load that game; you are asked first, and the present game is kept as a backup |
| Enemy markers, Own ship markers, Ally markers | a diamond, the name and the range on each enemy; ours and allies' in the isometric view |
| Guns follow the music, Audio sensitivity | fights and drills on the beat |
| Quality, Bloom | Auto (by the card, then by measuring), High, Low (a built-in GPU) |

## Running and testing
Playwright in Docker: `powershell -ExecutionPolicy Bypass -File tools/test.ps1` (the whole suite) or `tools/test.ps1 tests/soak.spec.js`
(a long game with the XO at the helm: nothing may pile up). Review sheets: `tools/test.ps1 -c tools/preview.config.js -g <name>`.
Frame times on a real card: `perfReport(60)` in the wallpaper's console (Wallpaper Engine: Settings → General → "CEF devtools
port"). See `CLAUDE.md` for the rest.

## Credits
- **Planet, ring and sky maps** (`assets/planets/`): [Solar System Scope](https://www.solarsystemscope.com/textures/),
  licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); based on NASA elevation and imagery data.
  Changes made: the files named `4k_earth_*`, `4k_moon`, `4k_mars`, `4k_mercury` and `4k_stars_milky_way` are smaller
  copies of the 8k originals; `8k_moon`, `8k_mercury`, `8k_mars` and `8k_earth_clouds` were saved again at a lower JPEG
  quality; and every map is stored as a script file (`<name>.js`, the picture's bytes in base64) so that the wallpaper
  can read it when opened from the disk — `tools/pack_maps.ps1 --unpack` gives the pictures back.
- [three.js](https://threejs.org) r187, MIT License.
- **The browser's music** (`assets/audio/`, the list in `tracks.js`; leveled and saved again as mp3, and each also stored as a script
  so that a page opened from the disk can play it):
  - "Tranquility Base", "Wisps of Whorls", "Floating Cities", "Lightless Dawn", "Mirage", "Five Armies", "Volatile Reaction",
    "Black Vortex", "Space Fighter Loop", "Clash Defiant" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By
    Attribution 4.0, https://creativecommons.org/licenses/by/4.0/
  - "Space ambient" by Osmic ([OpenGameArt](https://opengameart.org/)), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/);
    "Steller Dreams" by Synth-thetic and "Battle Theme A" by cynicmusic (OpenGameArt), CC0.
  - "Crusader", "Goliath", "Legionnaire", "Vanguard" by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au
    ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
  - The rest was made for this wallpaper with [ACE-Step 1.5](https://github.com/ace-step/ACE-Step-1.5) (MIT).
- **The answers to orders and the mission's end** (`voice_*`) **and part of the chatter** (`radio_*_ours_*`, `radio_*_on_*`): synthetic voices of our own,
  the game's lines spoken by voices made with [Ming-3.0-tts](https://github.com/inclusionAI/Ming-3.0-tts) (MIT); no real person's voice
  was cloned. Each is given the channel of a real phrase of the recordings below — its band and the noise of its pauses — so **these files
  are under CC BY-NC-SA 4.0 too**.
- **The rest of the radio's chatter** (`radio_*`): real voices, cut into phrases. Air traffic control from the
  [Air Traffic Control Communication corpus](https://hdl.handle.net/11858/00-097C-0000-0001-CCA1-0) (University of West Bohemia, Department of
  Cybernetics), licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/); a recording of the US Air Force's HF
  network ([archive.org](https://archive.org/details/EAMmessage115.016MHz18Feb2015), CC BY-NC-SA 3.0); NASA's tapes of Gemini, Apollo, the
  Shuttle and its landing tests (public domain, from [archive.org](https://archive.org/); NASA does not endorse this wallpaper). Changes made: cut,
  filtered, shuffled, names buried under interference. **These files are therefore under CC BY-NC-SA 4.0 too.**
- Orbits: JPL's approximate Keplerian elements for the planets; the Moon after the Astronomical Almanac's
  low-precision series; poles and rotation after the IAU's working group reports.

## Licence
[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) (`LICENSE.md`): free to use, change and share
for any noncommercial purpose — playing it, personal projects, study, hobby, nonprofits; any commercial use needs the author's permission.
The parts by others keep their own licences: the planet, ring and sky maps in `assets/planets/` (Solar System Scope,
CC BY 4.0, above), the music by others and the radio packs in `assets/audio/` (above) and three.js (MIT, above).
