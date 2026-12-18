"""which run is for which event (js/radio.js NOTES): the new ones (event_lines.py) and those of before that fit, by their words"""
import json, re
D = "D:/ace_step/tts_cast/"
CAP = 8  # of one kind
FEW = {"contact:two": 2, "contact:three": 2, "inbound": 2}  # of the templates, for what is seen
# the templates in the chatter: no more than so many of each kept at all (the user: they came too often)
CAPS = [(r"^Contact! (Two|Three|Four|One)", 4), (r"^Missiles inbound, ", 4), (r"^(Point defense at|Railgun recharging|Railgun firing)", 2), (r" is hit!", 3), (r"^Missiles away, target", 2)]
RX = [
    ("contact:two", r"^Contact! Two (skiffs|raiders|contacts)"), ("contact:three", r"^Contact! Three (skiffs|raiders|contacts)"),
    ("inbound", r"^(Missiles inbound, one|Incoming missile|Missile lock)"), ("hit:corvette", r"^Corvette is hit"), ("hit:destroyer", r"^Destroyer is hit"),
    ("hit:frigate", r"^(Frigate two is hit|Fire on the frigate)"), ("hit:tanker", r"^(Tanker is hit|The tanker's taking fire)"), ("hit:miner", r"^Mining ship is hit"),
    ("hit", r"^(Hit! We're hit|Damage report)"), ("splash", r"^(Splash one!$|Good kill, good kill|He's breaking up|Target is tumbling)"),
    ("rail:base", r"^Railgun firing, target the base"), ("rail:skiff", r"^Railgun firing, target the (lead skiff|far contact)"),
    ("guns:base", r"^Main battery(, target| firing, target) the base"), ("guns:skiff", r"^Main battery firing, target the (lead skiff|far contact)"),
    ("launch", r"^Launch, launch, launch"), ("base", r"^(Their base is breaking up|Cease fire, cease fire)"), ("close", r"^They're inside two"),
    ("pod", r"^(Flight, Tug one\. (Pod is clamped|One more pod))"), ("mine", r"^(Mining ship reports the hold|Mining drones are out)"), ("survey", r"^Survey drone is out"),
    ("covenant", r"^Covenant guardship on the scope"), ("shuttle", r"^Shuttle two lifting off"), ("patrol", r"^Picket two, extend"),
    ("dock", r"^Pier is clear"), ("docked", r"^Docking clamps engaged"),
]


def tags():
    L, T = json.load(open(D + "lines.json")), json.load(open(D + "tags_new.json"))
    n = {}
    for mood in ("fight", "calm"):
        for i, r in enumerate(L[mood], 1):
            k = f"{mood}_{i}"
            if k in T:
                continue
            for tag, rx in RX:
                if re.search(rx, r[0]) and n.get(tag, 0) < FEW.get(tag, CAP):
                    T[k] = tag
                    n[tag] = n.get(tag, 0) + 1
                    break
    return T


def spare(T):
    """runs of the templates over their cap: left out of the chatter"""
    L, out = json.load(open(D + "lines.json")), set()
    for rx, cap in CAPS:
        ks = [f"fight_{i}" for i, r in enumerate(L["fight"], 1) if f"fight_{i}" not in T and re.search(rx, r[0])]
        step = len(ks) / cap
        keep = {ks[int(j * step)] for j in range(min(cap, len(ks)))} if ks else set()
        out |= set(ks) - keep
    return out


if __name__ == "__main__":
    import collections
    print(collections.Counter(tags().values()))
