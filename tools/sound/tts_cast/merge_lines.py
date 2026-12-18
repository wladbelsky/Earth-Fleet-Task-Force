"""Lines for what came with main's threat tiers, strongholds and factions (2026-12-16): appended to lines.json, tags_new.json; new answers to the player"""
import json
D = "D:/ace_step/tts_cast/"
L = json.load(open(D + "lines_before_merge.json"))
T = {k: v for k, v in json.load(open(D + "tags_new.json")).items() if int(k.split("_")[1]) <= len(L[k.split("_")[0]])}
NEW = {
 "fight": {
  "heavy:hulk": [["Big contact! Armed hulk, holding at range!"], ["There's a hulk out there with guns on her!", "Main battery, she's yours!"], ["Old freighter, new guns! Big guns on the hulk!"]],
  "heavy:warship": [["That's one of ours! They've captured a warship!"], ["Captured warship, coming about! Watch her guns!"], ["She's got our hull and their crew! Open fire!"], ["Warship on the scope! She's no skiff, people!", "Main battery, shift to the warship!"]],
  "heavy:rflag": [["Raider flagship! She's a battleship!"], ["Big one! Biggest I've ever seen them fly!", "All ships, everything on the flagship!"], ["Their flagship's here! Hold the line!"]],
  "heavy:monitor": [["Covenant monitor, coming about! Siege guns!"], ["Monitor on the scope! Keep moving, all ships!"], ["That's a monitor! Her armor's thick, keep hitting!"]],
  "heavy:citadel": [["Citadel! They've sent the citadel!"], ["Covenant battleship, dead ahead! All guns on her!"], ["I've never seen one that size. Open fire!", "All guns, fire!"]],
  "heavy:warden": [["Consortium warden, closing! She's fast for her size!"], ["Warden on the scope! Company security, weapons hot!"], ["Two drives, big hull! That's a warden!"]],
  "contact:guardship": [["Covenant guardship, coming out at us!"], ["Guardship inbound! She's slow, but she hits hard!"], ["Covenant ship, weapons hot! Guns, stand by!"]],
  "contact:cutter": [["Company cutter, coming in fast!"], ["Consortium cutter on the scope! She's hostile!"], ["Cutter inbound! Guns, track her!"]],
  "bigkill": [["She's breaking up! The big one's down!"], ["That's it! She's dead in space!", "Good shooting, all ships!"], ["Heavy's down! She's drifting!"], ["Her drive's out, her guns are silent! We got her!"], ["Big kill! Big kill! She's finished!"], ["Scratch one heavy!", "Find me the next one!"]],
  "plat": [["Gun platform's gone! Next one!"], ["Platform down! Shift fire!"], ["That platform's scrap! Keep going!"], ["One less gun platform! Who's next?"], ["Platform's burning! Good hits!"]],
  "bat": [["Their batteries are out! Now the station!"], ["Batteries are silent! All guns on the station!"], ["That's their heavy guns gone! Finish it!"]],
  "guns:plat": [["Guns on the platform! Take it apart!"], ["Hit the platform first! Keep firing!"], ["Platform's still shooting! More fire on it!"]],
  "guns:station": [["Guns on the station! Keep it up!"], ["Steady fire! Make every shell count!"], ["Their armor's holding. Hit it again!"]],
  "rail:station": [["Slug away, at the station!"], ["Railgun's firing! Solid hit on the station!"], ["Bow's on the target! Fire!"]],
  "ally:cutter": [["Company cutter's fighting with us! Don't shoot her!"], ["Friendly cutter, on our side! Good to see her!"], ["Consortium ship's joining in! She's a friend!"]],
  "ally:guardship": [["Covenant guardship's with us! Check your targets!"], ["The Covenant's on our side today! Watch your fire!"], ["Guardship's covering our flank! She's a friend!"]],
  "broken": [["We can't take any more! Break off, break off!"], ["All ships, hold fire and stand off! We're too badly hurt!"], ["No more! We need a yard, not a fight!"]],
 },
 "calm": {
  "called": [["Command's tanker is on the scope, coming in."], ["There's our tanker. Hold position, all ships."], ["Tanker on her way in. Port side, clear the approach."]],
  "calledin": [["Tanker's alongside. Reaction mass is flowing."], ["Hoses are on. Fill her up."], ["Command's tanker is fast to us. Start the transfer."]],
  "calledoff": [["Tanker's casting off. Thanks for the ride home."], ["Transfer complete. Tanker's clear, we're free to go."], ["Hoses off. Safe trip, Tanker."]],
  "hulkout": [["Target hulk is out. Main battery, she's yours."], ["Old freighter's in position. Big guns, take your time."], ["Hulk is drifting into range. Railguns, line her up."]],
  "hulkend": [["Hulk's breaking up. Nice work, big guns."], ["Target hulk destroyed. Send out another."], ["That's the hulk done. Good grouping."]],
  "war:covenant": [["Word from Command. The Covenant is hostile now. Stay out of their space."], ["Covenant's closed its borders to us. Weapons stay warm out there."], ["It's official. We're at war with the Covenant."]],
  "war:consortium": [["Word from Command. The Consortium's turned on us. Their stations are closed."], ["Company ships are hostile now. Keep your eyes open."], ["It's official. We're at war with the Consortium."]],
  "peace:covenant": [["The Covenant's standing down. It's peace."], ["Good news. The Covenant will let us pass again."], ["War with the Covenant is over. Easy on the triggers."]],
  "peace:consortium": [["The Consortium's calling it off. It's peace."], ["Good news. Company stations are open to us again."], ["War with the Consortium is over. Easy on the triggers."]],
  "trust:covenant": [["The Covenant trusts us now. Never thought I'd say that."], ["Covenant says we may pass. And they'll stand by us."]],
  "trust:consortium": [["The Consortium trusts us now. Their cutters will back us up."], ["Company's happy with us. That's good to have."]],
  "talks": [["Talks are under way. Guns cold, everybody."], ["Keep it quiet out here while they talk."], ["Nobody points a turret at anybody. Let them talk."], ["We're guests here. Best behavior, all ships."]],
  "pilgrim": [["Covenant ship's keeping formation with us."], ["Stay close to the Covenant ship. She's slow, be patient."], ["Covenant ship, how's your heading?", "Steady. We follow you."]],
 },
 "voice": {
  "tanker": ["Copy. Tanker's on her way to you. Stay where you are.", "Call received. Tanker is under way. Sit tight.", "Understood. We'll send a tanker. Hold your position.", "Roger, tanker dispatched. She'll find you."],
  "drop": ["Copy. Mission dropped. Command's been told.", "Understood, we're standing down from that one.", "Roger. That mission's off the board.", "Aye. Mission's canceled. Not our best day."],
  "promoted": ["Congratulations. Your promotion's come through.", "Word from Command. You've been promoted. Well earned.", "New rank's confirmed. Congratulations from all ships.", "Promotion's official. The whole task force sends congratulations."],
 }}
for mood in ("fight", "calm"):
    for k, runs in NEW[mood].items():
        for r in runs:
            L[mood].append(r)
            T[f"{mood}_{len(L[mood])}"] = k
for k, v in NEW["voice"].items():
    L["voice"][k] = v
json.dump(L, open(D + "lines.json", "w"), indent=0)
json.dump(T, open(D + "tags_new.json", "w"))
print({m: (len(NEW[m]), sum(map(len, NEW[m].values()))) for m in NEW})
