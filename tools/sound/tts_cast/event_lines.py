"""Lines for what is seen (the user, 2026-12-15: ours not only by chance but to the point — a salvo on the screen, a line about the launch).
   Appended to lines.json as runs; tags.json: run -> the event it belongs to (js/radio.js `note`). The runs of before are tagged by their words."""
import json, re
D = "D:/ace_step/tts_cast/"
L = json.load(open(D + "lines_before_events.json"))
NEW = {
 "fight": {
  "launch": [["Birds away! Birds away!"], ["Cells open... launching now!"], ["Salvo away! Tracking clean!"], ["Missiles are off the rails!", "Copy, guiding!"],
   ["Full salvo, launch, launch!"], ["They're out! Good launch, good launch!"], ["Hatches open! Stand by... fire!"], ["Vampires for them this time! Launching!"],
   ["Launching! Clear the deck side!"], ["Missiles away, turning on target!"], ["Fire the cells! All of them!", "Cells firing!"], ["Launch confirmed! Closing the hatches!"]],
  "contact": [["Contact! Raider coming in!"], ["New drive flare, coming our way!", "I see it. Guns, stand by!"], ["Here comes another one!"], ["We've got company!", "All ships, weapons free!"],
   ["Raider on the scope! He's heading for us!"], ["Skiff inbound! Guns, find him!"]],
  "close": [["He's right on top of us!"], ["He's coming through the formation!"], ["Too close, too close! All guns on him!"], ["Skiff crossing the bow! Take him!"], ["He's inside our guns! Point defense, get him!"], ["Watch it! He's passing between us!"]],
  "inbound": [["Missile launch! They've fired on us!"], ["Incoming! Incoming!"], ["They've launched! Point defense, look alive!"], ["Missile in the air! It's coming for us!"]],
  "intercept": [["Got it! Missile down!"], ["Missile destroyed! Nice work, guns!"], ["Intercepted! That was close!"], ["Scratch one missile!"], ["Point defense got it!"], ["Missile's gone! Keep watching!"], ["Good intercept, good intercept!"], ["That one won't make it. Missile down!"]],
  "hit": [["Impact! Impact! We're hit!"], ["Something got through! Check the hull!"], ["We took one! Still holding!", "Damage teams, move!"], ["Hit on the hull! Armor held!"], ["That one got through! Sound off!"], ["We're hit, but we're still flying!"]],
  "hit:flagship": [["The flagship's hit!", "She can take it. Keep firing!"], ["Hit on the flagship! Damage control, go!"], ["Flagship's taken one, upper deck!"]],
  "splash": [["He's done! Drive's out!"], ["Raider down! He's drifting!"], ["That's a kill! Nice shooting!"], ["Scratch one raider!"], ["Got him! He's tumbling!"], ["He's finished! Find the next one!"], ["Good hits, good hits! He's dead in space!"], ["One less raider out there!"]],
  "rail:skiff": [["Railgun, on the raider! Fire!"], ["Slug away! Watch him!"], ["Railgun lined up... firing!"], ["Bow's on him! Shoot!"]],
  "rail:base": [["Slug away, on the base!"], ["Railgun firing on the base!", "Solid hit!"], ["Bow on the target... fire!"], ["Another slug into the rock! Good hit!"]],
  "guns:base": [["Main guns, keep pounding that base!"], ["Broadside on the base! Fire!"], ["Turrets on target! Keep it up!"], ["Guns are hitting! Pour it on!"]],
  "guns:skiff": [["Guns are on him! Keep firing!"], ["Tracking, tracking... firing!"], ["Lead him a little! There!"], ["Keep the fire on him!"]],
  "base": [["She's going up! The whole base is going up!"], ["Look at that! Base destroyed!"], ["That's it! The base is gone!", "All ships, keep clear of the debris!"], ["Target's breaking apart! All ships, hold fire!"], ["Secondary explosions all over it! She's finished!"]],
  "clear": [["Scope's clear. Nobody left out there.", "Good work. Stay alert."], ["No more contacts. Guns, stand easy."], ["That's the last of them, for now."], ["Sky's clear. Check your ammo."], ["All clear. Catch your breath, people."], ["Nothing on the scope. Cool the guns down."], ["All ships, contacts are down. Resume stations."]],
  "warn": [["One shot, across her bow! Make her stop!"], ["Warning shot away!"], ["That's your warning! Cut your drive!"], ["Across the bow, fire!"]],
  "rogue": [["She's firing at us! The hauler's firing!"], ["That's no hauler! She's armed!"], ["Hauler opened fire! All guns, disable her!"], ["She's got guns under the cargo! Take her drive out!"]],
  "ambush": [["Ambush! Raiders on our flank!"], ["They were waiting for us! Weapons free!"], ["Raiders coming in under the burn! Hold the formation!"], ["Contacts all around! Keep the drives lit and shoot!"], ["It's an ambush! Guns free, hold the burn!"]],
  "caught": [["There she is! Raider ship, dead ahead!"], ["We've caught her! Close in and take her!"], ["Target ship in range! Go for her drive!"]],
 },
 "calm": {
  "burn": [["All ships, main drives in three, two, one. Burn."], ["Drives lit. We're under way."], ["Burn confirmed on all ships. Here comes the weight."], ["All ships, we are leaving orbit. Keep your spacing.", "Copy, Flight. Right behind you."], ["Ignition. Good burn, good burn."], ["Course is laid in, drives are lit. See you on the other side."]],
  "turn": [["All ships, come about to the departure heading."], ["Turning to the burn heading. Thrusters only."], ["Formation, swing your bows round. Burn follows."], ["Bows on the mark, all ships. Drives on my word."]],
  "flip": [["Midpoint. All ships, drives out, stand by to flip."], ["Flip in progress. Mind your neighbors."], ["We're halfway there. Turning end for end."], ["Drives are cold. Swinging round to brake."], ["All ships flipping. Nice and slow.", "Copy, coming round."]],
  "brake": [["Braking burn. All ships, hold it steady."], ["Drives lit again. We're slowing down."], ["Braking burn is good. It's all downhill from here."], ["All ships braking. Numbers look right."]],
  "arrive": [["Drives out. We've arrived, people."], ["Orbit is good. All ships, take your stations."], ["That's the place. Parking orbit confirmed."], ["Braking complete. Welcome to the neighborhood."], ["We're on station. Boats, you're free to launch."], ["Drives are cold. Let's get to work."]],
  "dock": [["Flagship is coming in to the pier. Clear the approach."], ["Bringing the flagship in. Thrusters only."], ["Dock control, flagship on final. Slow and steady.", "We see you. Looking good."], ["Two hundred meters to the pier. Drifting in."]],
  "docked": [["Contact with the pier. Clamps are closed."], ["Flagship is fast to the pier. Open the gangways."], ["We're docked. Start the transfer."]],
  "fuel": [["Tanker is going alongside. Get the hoses ready."], ["Tanker at the station. Transfer's starting."], ["Reaction mass is flowing. Pressure's good."], ["Tanker, you're lined up. Come on in.", "Coming in, easy does it."]],
  "mine": [["Mining ship is at the rock. Starting the cut."], ["Jaws are on the rock. Crusher's running."], ["Good vein here. Keep the drones on it.", "Drones are on it."], ["Cutters are hot. Ore is coming in."], ["Mining ship, how's the rock?", "Hard as they come. We'll get it."], ["Crusher's running smooth. Pods are filling."]],
  "drone": [["Drone on the rock. Cutting beam's on."], ["Drones are cutting. Watch the dust."], ["Drone two is at the face, beam is steady."], ["Cutting drone's on target. Nice clean line."]],
  "pod": [["Tug has the pod. Bringing it home."], ["Full pod on the hook, heading back."], ["Tug's inbound with a load. Clear the arm."], ["Another pod on the way in.", "Arm's ready for it."]],
  "shuttle": [["Shuttle's away. Clear of the deck."], ["Shuttle in transit. All good."], ["Shuttle, we have you on the scope. Safe trip."], ["Shuttle run is on schedule."]],
  "escort": [["Escort coming alongside. Gangways, stand by."], ["Easy on the thrusters. You're almost there.", "Almost there. Thrusters only."], ["Come in port side. The gangway's yours."], ["Escort's drifting in. Looks good from here."]],
  "patrol": [["Escort's leaving formation for a sweep."], ["Going out for a look around.", "Copy. Don't go too far."], ["Sweep started. Scope is clean so far."], ["Patrol leg one. Nothing out here but us."]],
  "wreck": [["Shuttle's at the wreck. We're going across."], ["I can see lights inside. Somebody's alive in there.", "Copy. Bring them home."], ["Alongside the wreck. Lock is jammed, cutting it."], ["Boarding party is at the hull. She's in bad shape."], ["Docked with her. Going in."]],
  "hulk": [["She's dark. No drive, no answer.", "Send the shuttle over."], ["That hull's been drifting a long time."], ["No beacon, no lights. Go and have a look."], ["She's tumbling slowly. Watch your approach."]],
  "board": [["Boarding team is alongside the hauler."], ["We're at her airlock. Papers, please."], ["Inspection team going aboard."], ["Hauler, keep your drive cold. We're coming aboard.", "Understood. The lock's open."]],
  "hauler": [["Hauler coming in. She's slowing down for us."], ["Hauler, hold there for inspection.", "Holding. We've got nothing to hide."], ["One more hauler on the approach. Hail her."], ["She's lying to. Send the team."]],
  "runner": [["She's running! The hauler's running!"], ["Hauler, cut your drive! Cut your drive now!"], ["There she goes! She's got something to hide!"], ["Runner! Runner! Somebody stop that hauler!"]],
  "survey": [["Survey drone is on station. Taking pictures."], ["Scan's running. The ground looks quiet."], ["Drone's over the target. Data's coming in."], ["Good picture from the survey drone."]],
  "covenant": [["Covenant ship just came out. She's watching us.", "Let her watch. Stay off the line."], ["Guardship on the zone line. Nobody make a move."], ["They've sent a guardship. Keep it polite."]],
  "push": [["Drones are on the rock. Thrusters pushing."], ["She's starting to move. Slowly, but she's moving."], ["Keep pushing. Every meter counts."], ["The rock's course is changing. It's working."]],
  "tow": [["Tugs have her. Lines are tight."], ["Hauler's in tow. Take it slow, everybody."], ["Grapples are on. She's ours now."], ["Towing. Keep the thrust low."]],
  "convoy": [["Haulers are keeping formation. Nice flying."], ["Convoy's all together. No stragglers."], ["Haulers, stay close to us.", "Right beside you."]],
  "evac": [["Shuttle's loading people. Hurry it up."], ["Next group to the airlock. Keep moving."], ["We've got room for twelve more. Come on."], ["Shuttle's full, heading back.", "Medical's waiting."]],
  "passengers": [["Passengers are coming aboard. Mind the step."], ["Shuttle with passengers on the way."], ["Last of them are boarding now."]],
  "join": [["New ship leaving the yard. Welcome to the task force."], ["She's clear of the dock. Come and join us.", "On our way. Good to be here."], ["Make some room. We've got a new ship."]],
  "drill": [["Live fire drill. Targets are out."], ["This is a drill. Guns, show me something."], ["Practice targets away. Fire when ready."]],
  "sweep": [["Got one. That mine's gone."], ["Mine destroyed. Next one, left of it."], ["One more off the list. Keep clearing."], ["Good shot. The lane's getting cleaner."]],
  "station": [["That's a big station. Plenty of traffic today."], ["Station traffic, we have you in sight.", "Welcome. Keep to the outer lane."], ["Nice to see some lights out here."]],
 }}
NEW["fight"]["launch"] = [r for r in NEW["fight"]["launch"] if "Vampires" not in r[0]]
tags = {}
for mood in NEW:
    for k, runs in NEW[mood].items():
        for r in runs:
            L[mood].append(r)
            tags[f"{mood}_{len(L[mood])}"] = k
json.dump(L, open(D + "lines.json", "w"), indent=0)
json.dump(tags, open(D + "tags_new.json", "w"))
for m in NEW: print(m, len(NEW[m]), "events", sum(map(len, NEW[m].values())), "runs", sum(len(x) for r in NEW[m].values() for x in r), "lines")
