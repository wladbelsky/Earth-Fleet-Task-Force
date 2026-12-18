"""more chatter for the cast: runs put together from parts (callsigns, orders, reports, bearings), so ours do not come round again
   within minutes; appended to tts_cast/lines.json after the written ones (their ids stay as they were)."""
import json, itertools, random
R = random.Random(42)
L = json.load(open('D:/ace_step/tts_cast/lines.json'))
L['calm'], L['fight'] = L['calm'][:45], L['fight'][:37]  # the written ones; what was added before is made again
N0 = {m: len(L[m]) for m in ('calm', 'fight')}
UNITS = ["Tug one", "Tug two", "Shuttle one", "Shuttle two", "Corvette one-one", "Frigate two", "Frigate three", "Tanker",
         "Mining ship", "Picket one", "Picket two", "Drone four", "Repair ship", "Destroyer"]
CTRL = ["Flight", "Dock control", "Station traffic", "Yard control"]
calm = []
G = []  # (group, quota) for the calm ones, then the fight's
for c, u, (act, ok) in itertools.product(CTRL, UNITS, [
        ("leave the formation", "Approved. Watch your spacing."), ("move to the starboard arm", "Approved, go ahead."),
        ("start the cutting run", "Granted. Keep the drones clear."), ("dump heat for ten minutes", "Approved. Keep it short."),
        ("run a drive test", "Negative. Hold until the shuttle is clear."), ("launch the survey drone", "Approved. Launch when ready."),
        ("bring the pod aboard", "Granted. Hangar door is opening."), ("come alongside for fuel", "Approved. Tanker is waiting for you.")]):
    calm.append([f"{c}, {u}. Request permission to {act}.", f"{u}, {c}. {ok}"])
G.append(calm); calm = []
for c, u, st in itertools.product(CTRL, UNITS, ["All green, holding station.", "Fuel at eighty percent, all systems normal.",
        "Crew rested, systems green.", "Minor fault in a pump. We're on it.", "Holding position, nothing to report.",
        "Radiators warm, everything else nominal."]):
    calm.append([f"{u}, {c}. Say your status.", f"{c}, {u}. {st}"])
G.append(calm); calm = []
for c, u, d, w in itertools.product(CTRL, UNITS, ["fifty", "one hundred", "two hundred", "three hundred"], ["forward", "aft", "up", "down", "to port", "to starboard"]):
    calm.append([f"{u}, {c}. Move {d} meters {w}.", f"Copy, moving {d} {w}."])
G.append(calm); calm = []
for c, u, n in itertools.product(CTRL, UNITS, ["five", "ten", "fifteen", "twenty", "thirty"]):
    calm.append([f"{u}, {c}. Time check, burn in {n} minutes.", f"Copy, {n} minutes. We'll be ready."])
G.append(calm); calm = []
for c, u, rc in itertools.product(CTRL, UNITS, ["Loud and clear.", "Five by five.", "Weak but readable.", "Reading you fine."]):
    calm.append([f"{c}, {u}. Radio check.", f"{u}, {c}. {rc}"])
G.append(calm); calm = []
for u, rep in itertools.product(UNITS, ["Back in our slot.", "Cargo is secure.", "Hatch is closed, pressure holding.", "Drive is warm, standing by.",
        "Starting our sweep now.", "Sweep complete, nothing found.", "We're done here, heading back.", "Spares are aboard and lashed down."]):
    calm.append([f"Flight, {u}. {rep}", "Copy that."])
G.append(calm); calm = []
FOES = ["skiffs", "raiders", "contacts"]; NUM = ["Two", "Three", "Four"]
BEAR = ["zero four five", "one two zero", "two seven zero", "three three zero", "zero nine zero", "one eight zero", "two two five"]
RNG = ["closing fast", "five kilometers out", "holding at range", "coming around"]
SHIPS = ["Corvette", "Frigate two", "Frigate three", "Destroyer", "Tanker", "Mining ship"]
fight = []
H = []
for n, f, b, rg, a in itertools.product(NUM, FOES, BEAR, RNG, ["Point defense up!", "Guns tracking!", "Bringing the railgun around!",
        "Turning to engage!", "Decoys ready!"]):
    fight.append([f"Contact! {n} {f}, bearing {b}, {rg}!", f"Copy! {a}"])
H.append(fight); fight = []
for n, side, a in itertools.product(["One", "Two", "Three"], ["port side", "starboard", "high", "low", "dead ahead"], ["Point defense, engage!",
        "Flak, flak, flak!", "Decoys out!", "Brace for impact!"]):
    fight.append([f"Missiles inbound, {n.lower()}, {side}!", a])
H.append(fight); fight = []
for s, dmg, resp in itertools.product(SHIPS, ["Fire in the aft section!", "She's venting air!", "Her drive is down!", "She's losing power!"],
        ["Damage control, go!", "Get her out of the line!", "Cover her, cover her!"]):
    fight.append([f"{s} is hit! {dmg}", resp])
H.append(fight); fight = []
for s, o in itertools.product(SHIPS, ["cover the tanker", "break left", "break right", "close up", "hold your fire", "shift fire to the base",
        "stay on him", "take the shot", "pull back", "fire at will"]):
    fight.append([f"{s}, {o}!", "Copy!" if R.random() < .5 else "On it!"])
H.append(fight); fight = []
for t, s in itertools.product(["the lead skiff", "the base", "the far contact", "the hulk"], ["Missiles away", "Railgun firing", "Main battery firing", "Launching"]):
    fight.append([f"{s}, target {t}!"])
H.append(fight); fight = []
for x in ["Splash one!", "Splash two!", "Target destroyed!", "He's breaking up!", "Good kill, good kill!", "That's a hit!"]:
    for s in SHIPS:
        fight.append([x, f"Good shooting, {s.lower() if s not in ('Frigate two', 'Frigate three') else s}!"])
H.append(fight); fight = []
for p in ["eighty", "sixty", "forty", "twenty"]:
    fight.append([f"Point defense at {p} percent ammo!"])
H.append(fight); fight = []
for n in ["ten", "twenty", "thirty"]:
    fight.append([f"Railgun recharging, {n} seconds!"])
H.append(fight)


def take(groups, quotas):
    out = []
    for g, k in zip(groups, quotas):
        g = [x for x in g if x]
        R.shuffle(g)
        out += g[:k]
    R.shuffle(out)
    return out


calm = take(G, [40, 30, 30, 25, 20, 35])
fight = take(H, [55, 25, 30, 30, 10, 20, 4, 3])
L['calm'] += calm; L['fight'] += fight
json.dump(L, open('D:/ace_step/tts_cast/lines.json', 'w'), indent=1)
print('calm', N0['calm'], '->', len(L['calm']), 'fight', N0['fight'], '->', len(L['fight']), 'new lines', sum(map(len, calm + fight)))
print(calm[:3], fight[:3])
