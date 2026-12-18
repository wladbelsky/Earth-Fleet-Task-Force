"""The user (2026-12-17): "contact N raiders bearing XXX" and "railgun firing" come too often in a fight. The templates are capped (pack.py CAPS); these, each one its own,
   take their place. Tagged ones are for what is seen; None: the chatter"""
import json
D="D:/ace_step/tts_cast/"
L=json.load(open(D+"lines_before_variety.json")); n0=len(L["fight"])
T={k:v for k,v in json.load(open(D+"tags_new.json")).items() if not k.startswith("fight_") or int(k[6:])<=n0}
NEW={
"contact":[["Something just lit its drive out there!","Yeah, I've got it. He's coming in."],["Eyes open! Drive plume, off the stern!"],["There! Behind the debris! He's hiding!"],["New track. Fast mover, no transponder!"],["He's burning straight at us! Is he crazy?","Crazy or desperate. Shoot him."],["Scope just lit up. Here they come again."],["I knew it was too quiet!"],["Another one wants to play. Guns, help him out."],["Hostile drive, close and getting closer!"],["They're not done yet! Stand to your guns!"]],
"contact:two":[["A pair of them, splitting up!","Take the near one first!"],["Two drives! One high, one low!"],["Two of them this time! Watch both sides!"]],
"contact:three":[["Three of them! They're coming all at once!"],["That's three plumes! Tighten the formation!"],["A whole pack of them! Pick your targets!"]],
"rail:skiff":[["Hold her steady... steady... shot!"],["Coils are hot. Sending it!"],["He's in my sights. Firing!"],["One slug, one ship. Let's see it."],["Bow's lined up. Let him have it!"],["Big shot going out! Clear the line!"]],
"rail:base":[["Coils charged. Put one through their front door!"],["Shot out! Straight through the plating!"],["Keep the bow on it. Fire when ready!","Ready. Firing!"],["Send another one! They felt that!"]],
"rail:station":[["Coils charged. Put one through her middle!"],["Shot out! Right through the armor!"],["Hold the bow steady. Sending it!"]],
"inbound":[["Missile's in the air! Who's got it?","I've got it, I've got it!"],["They're shooting back! Watch for missiles!"],["Fast one coming in! Guns, knock it down!"],["Something's locked on us! Countermeasures!"],["One missile, coming in hot!"]],
None:[["How's the ammo holding?","Enough for now. Don't waste it."],["Damage control to frame nine. We've got smoke."],["Somebody tell me that was our shot!","That was ours."],["Keep the flagship behind us. Whatever happens."],["Turret four is jammed! Give me a minute!","You've got thirty seconds."],["Radiators are in the red! Ease off!","Not yet. Two more minutes."],["Stay in formation! Nobody chases!"],["Medics to the aft lock, quickly!"],["He's good, that one.","Not good enough."],["I've lost the link to turret two. Switching to manual."],["Who's covering the port side?","We are. Nothing gets through."],["Power's back on deck three!"],["Nice and easy. Pick your shots."],["That was close. Too close."],["Breathe. Aim. Then shoot."],["Reload's complete! Back in the fight!"],["We're losing pressure in section six! Seal it!","Sealing! Everybody out!"],["Their shooting's getting better.","Then let's get better too."],["Watch the debris! Something big off the bow!"],["Hull's holding. She's a tough old girl."],["Comms are patchy. Say that again?","I said, stay close!"],["Spare barrel for turret one, on the double!"],["All right, people, they know we're here now."],["Don't let them get behind us!"],["Cooling's down to half! Watch your heat!"],["Check your fire! That's one of ours!"],["Somebody get that fire out!","It's out, it's out!"],["I can see the hits from here. Keep it up!"],["Gun crews, you're doing fine. Keep going."],["Any word from engineering?","They're swearing a lot. That's good."],["They're turning away! Don't let up!"],["Loader's stuck! Clear it, clear it!"],["We're drifting out of line. Bring her back."],["Three hundred rounds left on this mount."],["Hold on to something!"],["Where did he go?","Below us! Look below!"],["Drive's good, guns are good. What else do you want?"],["Keep talking to me, people. Who's hurt?"],["That's going to need a new coat of paint."],["Shift crews, now! Move, move!"]],
}
for k,runs in NEW.items():
    for r in runs:
        L["fight"].append(r)
        if k: T[f"fight_{len(L['fight'])}"]=k
json.dump(L,open(D+"lines.json","w"),indent=0); json.dump(T,open(D+"tags_new.json","w"))
print(sum(map(len,NEW.values())),"runs",sum(len(r) for v in NEW.values() for r in v),"lines")
