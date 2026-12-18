"""Lines for what the second plan added (stage 28, 2026-12-18; read with the user — docs/stage28.md in the game's repository): appended to
   lines.json as runs, tags_new.json (run -> what it is for, js/radio.js NOTES), who.json (a run's speakers fixed: the Covenant's traffic
   control is always one voice), new answers to the player. The drill's "live fire" run left out (bad.json): a drill is on simulated rounds."""
import json, os, shutil

D = "D:/ace_step/tts_cast/"
if not os.path.exists(D + "lines_before_stage28.json"):
    shutil.copy(D + "lines.json", D + "lines_before_stage28.json")
    shutil.copy(D + "tags_new.json", D + "tags_before_stage28.json")
L = json.load(open(D + "lines_before_stage28.json"))
T = json.load(open(D + "tags_before_stage28.json"))
CTRL, CREW = "ctrl_04", ["ctrl_03", "calm_03", "c_comms", "ctrl_free_06"]

NEW = {
    "fight": {
        "postraid": [["This is the outpost, we are under attack!", "Hold on, we're coming."], ["Raiders in close, they're going for the tanks!"],
                     ["Outpost to anyone on this net. Raiders. We need help."]],
        "decoy": [["Decoys away!"], ["Launching decoys, port side.", "Copy, jamming up."], ["Decoys out! Give them something to chase!"]],
        "lured": [["Missile's taken the decoy!", "That's one less."], ["They're chasing ghosts. Two missiles off course."],
                        ["It went for the decoy! Clean miss!"]],
        "mines": [["Mines ahead! Point defense, clear us a lane."], ["Contact on the lane, a whole field of them.", "Guns free on the mines."],
                  ["Minefield. All ships hold your formation, no wandering."], ["Mines, dead ahead! Shoot them before they find us!"]],
        "minelay": [["That hauler is dropping mines behind her!"], ["Minelayer laying a field across our track.", "Take her out before she's finished."],
                    ["She's laying mines! Point defense, watch for them!"]],
    },
    "calm": {
        "secdown": [["All ships, raider traffic is up in that region. Travel in company."],
                    ["Command here. Raider activity rising out there.", "Copy. We'll keep an eye open."],
                    ["Merchant traffic is asking for escorts again.", "Understood. Not surprised."],
                    ["Three freighters reported shadowed this week.", "That's a pattern. Noted."]],
        "secup": [["Lanes are quiet. Nice work, Commander."], ["No raider contacts reported in a week.", "Let's keep it that way."],
                  ["Traders are moving without escorts again.", "Good to hear."],
                  ["Insurance rates on that run just came down.", "Ha. That's how you know."]],
        "postsite": [["Site is marked. Tugs, stand by to start building."], ["Command approves the site.", "Copy. Breaking out the frames."],
                     ["Construction crews, you are cleared to begin."]],
        "postup": [["Outpost reports power on, all sections pressurized."], ["Station is up. First lights on the habitat.", "Welcome to the map."],
                   ["Outpost is open for business. Tanks are filling."]],
        "postmod": [["New module's in and sealed.", "Copy, adding it to the board."]],
        "postmod:tanks": [["Extra tankage online. We can top off the whole group now."]],
        "postmod:bay": [["Repair bay's open. Send us your worst."]],
        "postmod:pier": [["Pier's rigged. The flagship can come alongside."]],
        "postmod:trade": [["Trade office open. First freighter's already asking for a berth."]],
        "postmod:def": [["Battery's up. Platforms are on station."]],
        "postheld": [["Batteries drove them off. No damage."], ["They tried us. Platforms sent them running.", "Good shooting."]],
        "postdmg": [["Outpost is hit. We're on emergency power."], ["We lost the tanks. We can't supply anyone.", "Copy. We'll get a crew out there."]],
        "postsafe": [["Raiders are gone. Thanks for coming, task force."], ["All clear at the outpost.", "Glad we made it in time."]],
        "postfixed": [["Repairs done. We're back in service."], ["Patched and pressurized. Open for business."]],
        "unpaid": [["Command. The outposts' upkeep is overdue. They're standing down.", "Understood."]],
        "paid": [["Upkeep's paid. Outposts back in service."]],
        "trade:big": [["Traffic, freighter inbound, requesting a berth.", "Cleared to the outer ring. Watch your closing speed."],
                      ["Station traffic, we're on final.", "Copy, berth two is yours."],
                      ["Departure control, hatches closed, ready to push off.", "Cleared to depart. Safe trip."],
                      ["Hold position, you've got a tanker crossing your bow.", "Holding."],
                      ["Approach, we're forty minutes late, any chance of our slot?", "Negative. Join the queue behind the ore carrier."],
                      ["Inbound lighter, you're drifting left of the beacon.", "Correcting."],
                      ["Cargo control, eight containers for the north yard.", "Cranes are waiting."],
                      ["Traffic, three ships in the pattern, keep your spacing.", "Copy, spacing."],
                      ["Request fuel and fresh water at berth eleven.", "Tanker's on the way."],
                      ["Departure, we're clear of the pier, lighting the drive in two minutes.", "No traffic behind you. Go ahead."]],
        "trade:small@post": [["Outpost, this is a freighter, can you take us for a day?", "One berth, and it's yours."],
                             ["Coming alongside the outpost, slow and easy.", "We see you. Arms are out."],
                             ["Outpost, we've got mail for your crew.", "Now that's a welcome sight."],
                             ["Hauler, mind the frames on the north side, they're new.", "Copy, giving them room."]],
        "trade:small": [["Is that fuel on offer, or just the coffee?", "Both, if you're paying."],
                        ["Thanks for the stop. Pushing off now.", "Fair winds. Come back soon."],
                        ["First ship we've seen in a week.", "Busy out here, isn't it?"],
                        ["Our hold's half empty, anything to go back with us?", "Six crates of ore. If you've got room."]],
        "pass": [["Unknown drive flare, bearing two-seven-zero.", "That's a hauler on her own burn. Ignore it."],
                 ["Freighter passing to port, no threat."], ["Traffic crossing our track, opening range."],
                 ["Hauler, this is a warship passing your starboard side.", "We see you. Good hunting."],
                 ["Who's that burning so hard?", "A courier. Somebody's in a hurry."]],
        "liftup": [["Lifter's up out of the air, burning for orbit.", "We have her. Cradle's open."], ["Ascent looks nominal. Cradle team, stand by."],
                   ["She's coasting up to us now. Arms out."]],
        "liftburn": [["Lifter's clear of the cradle, turning for her burn."],
                     ["Deorbit burn started. See you on the ground.", "Shield's ready. Thanks for the ride."],
                     ["She's falling away now. You'll see the glow in a minute."]],
        "exercise": [["Task force, exercise begins. Simulated rounds only.", "Copy, simulated rounds."],
                     ["Exercise control, both groups are free to engage."], ["Weapons in training mode. Let's make it look real."]],
        "ruledout": [["Sim kill on that destroyer. She's out of play.", "Nice shot."], ["Umpire rules her out. Next target."],
                     ["That one's ruled out. She'll be back in a minute."]],
        "drill": [["Gunnery drill, simulated rounds. Targets are out."], ["Drill begins. Nothing live, but shoot like it is."]],
        "courier:aboard": [["The case is aboard and sealed.", "Good. Let's make this quick."], ["Courier package secured. Clock's running."]],
        "courier:delivered": [["Package handed over. They're happy.", "Ahead of schedule, too."], ["Case delivered. Signed for and sealed."]],
        "dive": [["Shuttle's going down into the clouds.", "Keep her steady, it's rough down there."],
                 ["Starting the dive. Beacon bearing straight down."], ["We're into the haze. Visibility nil."]],
        "recorder": [["We have the recorder!", "Bring it home."], ["Recorder's aboard. Climbing out."],
                     ["Got the box. Some of these readings are strange."]],
        "silent:crew": [["Boarding party here. We've got survivors!", "Bring them over gently."],
                        ["Crew's alive and well. Just a very long week.", "Get them some hot food."]],
        "silent:lost": [["No survivors. We're bringing their names home.", "Understood. Take your time."]],
        "silent:empty": [["Nobody aboard, never was. She's a robot.", "Switch her transponder on and leave her."]],
        "silent:supplies": [["She's full of supplies, and nobody to claim them.", "Take what we can use."],
                            ["Boarding party. We found supplies, a lot of them.", "Start loading the shuttle."]],
        "silent:smuggler": [["False bulkhead. There's a hidden hold back here.", "Smuggler. Log it for the command."],
                            ["Somebody built a second hold into her. Empty now.", "Flag her. Someone will want to know."]],
        "silent:odd": [["Boarding party... you'd better see this yourself."], ["Every hatch sealed from the inside. No crew."],
                       ["There's a cat. Just a cat. She seems fine.", "Bring her. She's crew now."]],
    },
    "voice": {
        "build": ["Outpost construction approved. Moving to the site.", "Copy, starting construction.", "Building. Tugs are on it.",
                  "Understood, module goes up next.", "Frames are coming out of the hold.", "Roger. Laying out the site."],
        "handover": ["Handing the outpost to Command.", "Copy. It's Command's now.", "Transfer done. Budget credited.",
                     "She's the yard's now. Fair winds."],
    },
}
# the Covenant's traffic control (the user: a set of its own, only a little formal; the samples heard 2026-12-18). '~': the crew speaks first
COV = [["Bronze freighter, the Watch sees you. Keep to the marked lane.", "Keeping to the lane."],
       ["State your cargo and your crew, please.", "Water and seed stock. Crew of nine."],
       ["Approach is granted. Slowly, please. Our docks are old.", "Slow it is."],
       ["You are early. Hold where you are until the bell.", "Holding. We can wait."],
       ["Departing vessel, go in peace. Mind the edge of the zone.", "We'll mind it. Thank you, control."],
       ["Outside hauler, you are inside the zone. Turn back to the lane.", "Sorry, control. Turning now."],
       ["Berth four is yours. Your families are waiting.", "Then don't keep us long."],
       ["Two ships in the lane. Mind your spacing.", "Spacing, understood."],
       ["Inbound, your transponder is silent. Wake it, please.", "Apologies. It's on now."],
       ["~Control, we have the water you asked for.", "The Watch thanks you. Berth two, when you're ready."],
       ["Hold for inspection. Our people will come aboard.", "Hatch is open for them."],
       ["~Requesting fuel, if you can spare it.", "We can. Our fuel, not yours. Take it or leave it."]]

WHO = {}
for mood in ("fight", "calm"):
    for k, runs in NEW[mood].items():
        for r in runs:
            L[mood].append(r)
            T[f"{mood}_{len(L[mood])}"] = k
for j, r in enumerate(COV):
    crew = CREW[j % len(CREW)]
    first = r[0].startswith("~")
    L["calm"].append([r[0].lstrip("~"), r[1]])
    T[f"calm_{len(L['calm'])}"] = "trade:cov"
    WHO[f"calm_{len(L['calm'])}"] = [crew, CTRL] if first else [CTRL, crew]
for k, v in NEW["voice"].items():
    L["voice"][k] = v
json.dump(L, open(D + "lines.json", "w"), indent=0)
json.dump(T, open(D + "tags_new.json", "w"))
json.dump(WHO, open(D + "who.json", "w"), indent=0)
bad = json.load(open(D + "bad.json"))
if "calm_337" not in bad:
    bad.append("calm_337")  # "Live fire drill. Targets are out." — a drill is on simulated rounds now (stage 26)
    json.dump(bad, open(D + "bad.json", "w"))
n = {m: sum(len(r) for k in NEW[m] for r in NEW[m][k]) for m in ("fight", "calm")}
print("runs", {m: sum(map(len, NEW[m].values())) for m in ("fight", "calm")}, "+", len(COV), "cov; phrases", n, "+", sum(map(len, COV)),
      "; voice", {k: len(v) for k, v in NEW["voice"].items()})
