"""More for the inspections (2026-12-17): what comes of one — let go, stopped, contraband found, a hauler that fired disabled — and more of what there was"""
import json
D="D:/ace_step/tts_cast/"
L=json.load(open(D+"lines.json")); T=json.load(open(D+"tags_new.json"))
assert "cleared" not in T.values()
NEW={"calm":{
"hauler":[["Hauler, this is the task force. Cut your drive and stand by.","Standing by. Is there a problem?"],["Here's the next one. Looks heavy."],["She's a little nervous on the radio. Check her twice."],["Match speeds and hold her there."]],
"board":[["Cargo hold's open. This'll take a while."],["Counting containers. The list says forty.","And what do you see?"],["Crew's lined up in the galley. Polite so far."],["Papers look fine. Now let's see the cargo."],["Something smells funny in hold two.","Then look in hold two."]],
"cleared":[["She's clean. Let her go."],["All in order. Hauler, you're free to go.","Thank you. Safe flying."],["Nothing but machine parts. Wave her through."],["Inspection's done. Sorry for the wait, hauler."],["Papers match, cargo matches. Next one, please."]],
"stopped":[["She's cut her drive. She's stopping."],["Runner's dead in space. Go and get her."],["That got her attention. She's giving up."],["She's stopped. Keep a gun on her."]],
"found":[["Contraband in hold three. Crates of it."],["Found it. Weapons, under the grain.","Seal the hold. Command will want to see that."],["No wonder she ran. It's all undeclared."],["That's a false wall. Good catch, team."]]},
"fight":{"disabled":[["Hauler's disabled! Cease fire, cease fire!"],["Her drive's out! Hold your fire, we want that cargo!"],["She's done shooting! Boarding team, get ready!"],["That's enough! She's dead in space!"]]}}
for m in NEW:
    for k,runs in NEW[m].items():
        for r in runs: L[m].append(r); T[f"{m}_{len(L[m])}"]=k
json.dump(L,open(D+"lines.json","w"),indent=0); json.dump(T,open(D+"tags_new.json","w")); print("ok")
