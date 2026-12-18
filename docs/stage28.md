# Stage 28 — voices for what is new (notes to start from)

Prepared at the end of stage 27 (2026-12-18) for the next session. The plan's item 28 (CLAUDE.md): go over what the second plan added and
decide which of it needs lines of its own on the page's radio; where it does, make them the way the others were made (CLAUDE.md, "The
page's own sound"). **The lines below are drafts to be read with the user first** — cut, change, add, then generate.

## How a new event is voiced (the way of stage 18)
1. **A kind in `RADIO.NOTES`** (js/radio.js): `[mood, s between two of a kind, how often when it is not on the screen, how much it matters]`.
   Mood `calm` or `fight` picks the pack (`radioOnCalm` / `radioOnFight`); the weight 1–7 decides what wins when two want the air at once.
2. **A `note` where it happens**: `BATTLE.note(kind, { wait, see, sub })` from js/battle.js and js/work.js, or `RADIO.watch` (js/radio.js) seeing
   it change by itself. `sub` picks lines tagged `kind:sub` beside the plain `kind` ones; a tag `kind@cond` is said only while `RADIO.holds(cond)`.
3. **SIM's events** (the outposts, security, the courier — they happen in js/sim.js, away as well as live): SIM knows nothing of the screen or
   the radio. Proposed: `SIM.evq` — SIM pushes a kind (`this.evq.push(['postup', sub])`, only while not away: `this.awayUp == null`), and
   `RADIO.watch` drains it into `note`. (Or `RADIO.watch` reads new `S.log` lines by `from` / text — less clean.)
4. **The lines** — on the RTX 5080 PC, in `D:\ace_step\tts_cast` (not in this repository): new runs in `event_lines.py` (each run one or two
   phrases, two speakers, a tag), then as before `gen.py` (Ming-3.0-tts, the cast of eleven; Whisper hears each again), `air.py` (a real
   phrase's channel), `pack.py` → `radio_<mood>_ours_NN` with `on`; `mktracks.py` → `assets/audio/tracks.js`; `node tools/pack_audio.js`
   (the `.mp3.js` twins); **raise `AUDIO_V`**. The whole of it: `D:\ace_step\MUSIC_WORKFLOW.md`.
5. **The voice that answers the player** (`MUSIC.say(kind)`, `AUDIO_FILES.voice`, `on` = the kind): lines of its own for new orders.
6. Tests: tests/music.spec.js holds every voice kind in use to a file (`AUDIO_FILES.voice.some(f => f.on === on)`); a new `say` kind needs
   lines or that test fails. A test that each new `NOTES` kind has at least one run with its tag in the packs is worth adding.

## What is new, and whether it needs lines (my proposal)
| what | lines? | why |
|---|---|---|
| security of the regions (its radio: rising raiders, quiet lanes) | **yes**, calm | EARTH COMMAND already says it in the log; a voice makes it felt |
| outposts — site, up and running, a module, raided, driven off, damaged, mended, raiders gone, handed over, upkeep unpaid / paid | **yes** | the outpost's own voice ("CAIRN OUTPOST") is in the log already |
| the system map | no | the interface only |
| civilian traffic at a station; a ship met on a flight | **yes**, calm, low weight | traffic control talk is what a port sounds like |
| spaceports — a lifter coming up, in her cradle, her deorbit burn, into the air | **yes**, calm | the director shows her: a voice on it |
| the EW ship — decoys out, a missile lured off | **yes**, fight | new and seen |
| the minelayer, mines on a lane | **yes**, fight | a field on the way; a minelayer laying in a fight |
| the exercise | **yes**, calm | "simulated rounds" said aloud; a ship ruled out |
| the courier run | **yes**, calm, few | the case aboard / handed over |
| the flight recorder | **yes**, calm | the dive and the find, the director on it |
| a contact on patrol | no | the `contact` lines fit it |
| an inspection of a silent contact — its outcomes (stage 25) | **maybe** | the BOARDING PARTY lines are in the log; a few spoken would do |
| the XO taking the group to an outpost / further afield | no | the log is enough |
| player's orders: BUILD AN OUTPOST, a module, HAND OVER | **yes**, voice | as the other orders are answered |

## Proposed kinds (`NOTES`) and where they are noted
| kind | NOTES | where |
|---|---|---|
| `secdown` | `['calm', 600, 1, 4]` | SIM `secTell` (under 25) → `evq` |
| `secup` | `['calm', 600, 1, 4]` | SIM `secTell` (over 80) → `evq` |
| `postsite` | `['calm', 30, 1, 5]` | SIM `buildPost` |
| `postup` | `['calm', 30, 1, 6]` | SIM `postWork` (prog reaches 1) |
| `postmod` | `['calm', 60, 1, 4]`, sub the module | SIM `postWork` (`L.mk` done) |
| `postraid` | `['fight', 30, 1, 6]` | SIM `postTick` (raided) |
| `postheld` | `['calm', 60, 1, 4]` | SIM `postTick` (its defense drove them off) |
| `postdmg` | `['calm', 60, 1, 5]` | SIM `postTick` (damaged) |
| `postsafe` | `['calm', 60, 1, 5]` | SIM `postSafe` |
| `postfixed` | `['calm', 60, 1, 4]` | SIM `postWork` (mended) |
| `unpaid` / `paid` | `['calm', 600, 1, 4]` | SIM `postTick` |
| `trade` | `['calm', 150, 0.3, 1]`, sub `big` / `small` (`@post`) / `cov` | js/work.js `traffic`: a hauler starting her way in, by the set's size |
| `pass` | `['calm', 200, 0.3, 1]` | js/work.js: a ship met on a flight put out |
| `liftup` | `['calm', 120, 0.6, 3]` | js/work.js `liftStep`: phase `up` → `close` |
| `liftburn` | `['calm', 120, 0.6, 3]` | `liftStep`: `turn` → `burn` |
| `decoy` | `['fight', 40, 0.5, 3]` | js/battle.js: a decoy put out (`decoys.push`), sub `lured` when one takes a missile |
| `mines` | `['fight', 60, 1, 5]` | BATTLE kind `field` begins (`SIM.mineT`) |
| `minelay` | `['fight', 60, 0.6, 4]` | js/battle.js `laid`: a minelayer laying in a fight |
| `exercise` | `['calm', 30, 1, 4]` | RADIO.watch: BATTLE kind becomes `exercise` |
| `ruledout` | `['calm', 25, 0.7, 3]` | js/battle.js: `c.simOut` set (ours or theirs: sub `ours` / `theirs`) |
| `courier` | `['calm', 60, 1, 3]`, sub `aboard` / `delivered` | SIM: the case aboard / `finish` of a courier |
| `dive` | `['calm', 60, 1, 4]` | js/work.js: a boat's stop with `dive` begins (where the director is cued) |
| `recorder` | `['calm', 60, 1, 5]` | SIM `finish` of `recorder` (or the boat back from the dive) |
| `silent` | `['calm', 60, 1, 4]`, sub `crew` / `lost` / `empty` / `supplies` / `smuggler` / `odd` | SIM `silent` (a sort beside each outcome) |

Voice (`MUSIC.say`): `build` — BUILD AN OUTPOST and BUILD on a module (js/ui.js, js/map.js); `handover` — HAND OVER an outpost (and the
ship's HAND BACK, which has none now).

## Draft lines, second round (2026-12-18, with the user's first remarks)
English; two speakers A / B; a run is one or two phrases. Our own words, short, as the radio says them; no names of real people, ships
or services. Lines changed or added since the first round are marked +.

### The group's name (settled, the user, 2026-12-18)
**Task Force 7 stays** (the interface as it is). **No line names it**: a line to the group says "Commander" (to the player) or "task force".

### Security
**secdown** (calm)
- A: "All ships, raider traffic is up in that region. Travel in company."
- A: "Command here. Raider activity rising out there." / B: "Copy. We'll keep an eye open."
- A: "Merchant traffic is asking for escorts again." / B: "Understood. Not surprised."
- + A: "Three freighters reported shadowed this week." / B: "That's a pattern. Noted."

**secup** (calm)
- A: "Lanes are quiet. Nice work, Commander."
- A: "No raider contacts reported in a week." / B: "Let's keep it that way."
- A: "Traders are moving without escorts again." / B: "Good to hear."
- + A: "Insurance rates on that run just came down." / B: "Ha. That's how you know."

### Outposts
**postsite**
- A: "Site is marked. Tugs, stand by to start building."
- A: "Command approves the site." / B: "Copy. Breaking out the frames."
- A: "Construction crews, you are cleared to begin."

**postup**
- A: "Outpost reports power on, all sections pressurized."
- A: "Station is up. First lights on the habitat." / B: "Welcome to the map."
- A: "Outpost is open for business. Tanks are filling."

**postmod** (a plain run, or sub the module: `tanks`, `bay`, `pier`, `trade`, `def`)
- A: "New module's in and sealed." / B: "Copy, adding it to the board."
- tanks: "Extra tankage online. We can top off the whole group now."
- bay: "Repair bay's open. Send us your worst."
- pier: "Pier's rigged. The flagship can come alongside."
- trade: "Trade office open. First freighter's already asking for a berth."
- def: "Battery's up. Platforms are on station."

**postraid** (fight)
- A: "This is the outpost, we are under attack!" / B: "Hold on, we're coming."
- A: "Raiders in close, they're going for the tanks!"
- A: "Outpost to anyone on this net. Raiders. We need help."

**postheld**
- A: "Batteries drove them off. No damage."
- A: "They tried us. Platforms sent them running." / B: "Good shooting."

**postdmg**
- A: "Outpost is hit. We're on emergency power."
- A: "We lost the tanks. We can't supply anyone." / B: "Copy. We'll get a crew out there."

**postsafe**
- A: "Raiders are gone. Thanks for coming, task force."
- A: "All clear at the outpost." / B: "Glad we made it in time."

**postfixed**
- A: "Repairs done. We're back in service."
- A: "Patched and pressurized. Open for business."

**unpaid / paid** (EARTH COMMAND's voice)
- unpaid: A: "Command. The outposts' upkeep is overdue. They're standing down." / B: "Understood."
- paid: A: "Upkeep's paid. Outposts back in service."

### Traffic (+ split by the size of the place, the user)
`trade:big` — the port, the anchorage, the yard, the ring, the spaceports, the works, a depot, the Long Watch (a place with traffic
control, rings, many berths); `trade:small` (a run that names the outpost is `trade:small@post`, said only at one of ours) — an outpost (ours), the Earth's outpost at Uranus, a vigil, a hold (one ship at a time, a
few people, no control tower). A Covenant station's has a third (`trade:cov`).

**trade:big** (calm, low weight; ten so the port's busy hour does not repeat)
- A: "Traffic, freighter inbound, requesting a berth." / B: "Cleared to the outer ring. Watch your closing speed."
- A: "Station traffic, we're on final." / B: "Copy, berth two is yours."
- A: "Departure control, hatches closed, ready to push off." / B: "Cleared to depart. Safe trip."
- A: "Hold position, you've got a tanker crossing your bow." / B: "Holding."
- + A: "Approach, we're forty minutes late, any chance of our slot?" / B: "Negative. Join the queue behind the ore carrier."
- + A: "Inbound lighter, you're drifting left of the beacon." / B: "Correcting."
- + A: "Cargo control, eight containers for the north yard." / B: "Cranes are waiting."
- + A: "Traffic, three ships in the pattern, keep your spacing." / B: "Copy, spacing."
- + A: "Request fuel and fresh water at berth eleven." / B: "Tanker's on the way."
- + A: "Departure, we're clear of the pier, lighting the drive in two minutes." / B: "No traffic behind you. Go ahead."

**trade:small** (calm, low weight)
- + @post A: "Outpost, this is a freighter, can you take us for a day?" / B: "One berth, and it's yours."
- + @post A: "Coming alongside the outpost, slow and easy." / B: "We see you. Arms are out."
- + A: "Is that fuel on offer, or just the coffee?" / B: "Both, if you're paying."
- + @post A: "Outpost, we've got mail for your crew." / B: "Now that's a welcome sight."
- + A: "Thanks for the stop. Pushing off now." / B: "Fair winds. Come back soon."
- + A: "First ship we've seen in a week." / B: "Busy out here, isn't it?"
- + A: "Our hold's half empty, anything to go back with us?" / B: "Six crates of ore. If you've got room."
- + @post A: "Hauler, mind the frames on the north side, they're new." / B: "Copy, giving them room."

**trade:cov** (calm, low weight; a Covenant station's own control, the user: a set of its own, only a little formal — samples first)
A is the Covenant's control (always the one measured voice: ctrl_04), B the crew of a hauler. Samples: `D:\ace_step\tts_cast\cov_try`.
- A: "Bronze freighter, the Watch sees you. Keep to the marked lane." / B: "Keeping to the lane."
- A: "State your cargo and your crew, please." / B: "Water and seed stock. Crew of nine."
- A: "Approach is granted. Slowly, please. Our docks are old." / B: "Slow it is."
- A: "You are early. Hold where you are until the bell." / B: "Holding. We can wait."
- A: "Departing vessel, go in peace. Mind the edge of the zone." / B: "We'll mind it. Thank you, control."
- A: "Outside hauler, you are inside the zone. Turn back to the lane." / B: "Sorry, control. Turning now."
- A: "Berth four is yours. Your families are waiting." / B: "Then don't keep us long."
- A: "Two ships in the lane. Mind your spacing." / B: "Spacing, understood."
- A: "Inbound, your transponder is silent. Wake it, please." / B: "Apologies. It's on now."
- B: "Control, we have the water you asked for." / A: "The Watch thanks you. Berth two, when you're ready."
- A: "Hold for inspection. Our people will come aboard." / B: "Hatch is open for them."
- B: "Requesting fuel, if you can spare it." / A: "We can. Our fuel, not yours. Take it or leave it."

**pass** (calm, low weight; a ship met on a flight)
- A: "Unknown drive flare, bearing two-seven-zero." / B: "That's a hauler on her own burn. Ignore it."
- A: "Freighter passing to port, no threat."
- A: "Traffic crossing our track, opening range."
- + A: "Hauler, this is a warship passing your starboard side." / B: "We see you. Good hunting."
- + A: "Who's that burning so hard?" / B: "A courier. Somebody's in a hurry."

### Spaceports
**liftup**
- A: "Lifter's up out of the air, burning for orbit." / B: "We have her. Cradle's open." (+ no number: there are two)
- A: "Ascent looks nominal. Cradle team, stand by."
- A: "She's coasting up to us now. Arms out."

**liftburn**
- A: "Lifter's clear of the cradle, turning for her burn."
- A: "Deorbit burn started. See you on the ground." / B: "Shield's ready. Thanks for the ride."
- A: "She's falling away now. You'll see the glow in a minute."

### The fight's new things
**decoy** (fight; sub `lured`)
- A: "Decoys away!"
- A: "Launching decoys, port side." / B: "Copy, jamming up."
- lured: A: "Missile's taken the decoy!" / B: "That's one less."
- lured: A: "They're chasing ghosts. Two missiles off course."

**mines** (fight)
- A: "Mines ahead! Point defense, clear us a lane."
- A: "Contact on the lane, a whole field of them." / B: "Guns free on the mines."
- A: "Minefield. All ships hold your formation, no wandering."

**minelay** (fight)
- A: "That hauler's dropping mines astern!"
- A: "Minelayer laying a field across our track." / B: "Take her out before she's finished."

### The new missions
**exercise** (calm)
- A: "Task force, exercise begins. Simulated rounds only." / B: "Copy, simulated rounds."
- A: "Exercise control, both groups are free to engage."
- A: "Weapons in training mode. Let's make it look real."

**ruledout** (sub `ours` / `theirs`)
- theirs: A: "Sim kill on that destroyer. She's out of play." / B: "Nice shot."
- theirs: A: "Umpire rules her out. Next target."
- ours: A: "Umpire says we're out. Going dark for now." / B: "Copy. Sit this one out."

**courier** (sub `aboard` / `delivered`)
- aboard: A: "The case is aboard and sealed." / B: "Good. Let's make this quick."
- aboard: A: "Courier package secured. Clock's running."
- delivered: A: "Package handed over. They're happy." / B: "Ahead of schedule, too."

**dive**
- A: "Shuttle's going down into the clouds." / B: "Keep her steady, it's rough down there."
- A: "Starting the dive. Beacon bearing straight down."
- A: "We're into the haze. Visibility nil."

**recorder**
- A: "We have the recorder!" / B: "Bring it home."
- A: "Recorder's aboard. Climbing out."
- A: "Got the box. Some of these readings are strange."

### A silent contact boarded (+ the fourteen outcomes in six sorts, the user)
The BOARDING PARTY's line in the log stays as it is (each outcome its own words); the voice says the sort:

| sub | outcomes (`SIM.SILENT`) |
|---|---|
| `crew` | survivors in the shelter · a crew in cold sleep · a dead reactor and a bored crew |
| `lost` | all hands lost · a memorial ship |
| `empty` | an automated freighter |
| `supplies` | salvage (spares) · a full magazine (munitions) |
| `smuggler` | a false bulkhead, a hold behind it |
| `odd` | warm coffee and nobody · airlocks open from the inside · a log that stops mid-sentence · the clocks at one minute · the ship's cat |

- crew: A: "Boarding party here. We've got survivors!" / B: "Bring them over gently."
- + crew: A: "Crew's alive and well. Just a very long week." / B: "Get them some hot food."
- + lost: A: "No survivors. We're bringing their names home." / B: "Understood. Take your time."
- + empty: A: "Nobody aboard, never was. She's a robot." / B: "Switch her transponder on and leave her."
- + supplies: A: "She's full of supplies, and nobody to claim them." / B: "Take what we can use."
- + supplies: A: "Boarding party. We found supplies, a lot of them." / B: "Start loading the shuttle."
- + smuggler: A: "False bulkhead. There's a hidden hold back here." / B: "Smuggler. Log it for the command."
- + smuggler: A: "Somebody built a second hold into her. Empty now." / B: "Flag her. Someone will want to know."
- odd: A: "Boarding party... you'd better see this yourself."
- odd: A: "Every hatch sealed from the inside. No crew."
- + odd: A: "There's a cat. Just a cat. She seems fine." / B: "Bring her. She's crew now."

### The voice that answers the player
**build** — BUILD AN OUTPOST, BUILD on a module (js/ui.js, js/map.js)
- "Outpost construction approved. Moving to the site."
- "Copy, starting construction."
- "Building. Tugs are on it."
- "Understood, module goes up next."
- + "Frames are coming out of the hold."
- + "Roger. Laying out the site."

**handover** — HAND OVER an outpost, and a ship's HAND BACK (none now)
- "Handing the outpost to Command."
- "Copy. It's Command's now."
- "Transfer done. Budget credited."
- + "She's the yard's now. Fair winds." (a ship)

## Also to look at in stage 28
- How often each new kind may sound: traffic (`trade`, `pass`) is the background of a quiet hour — keep it rare and low (weight 1), so
  it never steps on the work's own lines.
- `secdown` / `secup` fire rarely (once each way per region, as the log): a gap of 600 s is only a guard.
- SIM events while away must not be spoken (nothing plays then); `evq` filled only live.
- The real voices' chatter has nothing about outposts or spaceports — none to look for there.
