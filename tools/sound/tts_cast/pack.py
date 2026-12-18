"""tts_cast/aired/*.wav (gen.py, then air_all.py: the interference) -> the game's packs, beside the real ones in out/packs:
   - chatter: radio_<mood>_ours_NN.wav (22.05 kHz, ~100 s, its runs in radio.json under '<mood>_ours'; js/radio.js mixes them with the
     real packs, ours louder);
   - the answers to an order and the mission done: voice_<kind>_N.wav, voice.json — ours only now (the user: the player's actions get
     the generated voices alone); the real ones of before are dropped.
   Then: master.py radio, mktracks.py, tools/pack_audio.js (MUSIC_WORKFLOW.md)."""
import os, sys, json, glob
import numpy as np, soundfile as sf

D = "D:/ace_step/tts_cast/"
OUT = "D:/ace_step/out/packs/"
items = json.load(open(D + "items.json"))
BAD = json.load(open(D + "bad.json"))  # runs with a word said wrong at every try (Frigate -> "for gate")
R = np.random.default_rng(5)
R2 = np.random.default_rng(28)
OLDN = {}
sys.path.insert(0, D)
from tags import tags, spare
import re


def only(mood, texts, tag=''):
    """what must be so for the words to be true (js/radio.js `holds`): the raiders' skiffs, the raiders, a base on a rock"""
    t = ' '.join(texts).lower()
    if mood != 'fight' or re.match(r'(heavy|ambush|caught|rogue|warn)', tag):
        return ''
    return '@rock' if 'the rock!' in t else '@skiff' if 'skiff' in t else '@raiders' if re.search(r'raider|hulk', t) else ''


TAGS = tags()
OLD = set(json.load(open(D + "tags_before_stage28.json")).values()) | {t for t, _ in __import__("tags").RX} if os.path.exists(D + "tags_before_stage28.json") else set(TAGS.values())
BAD += sorted(spare(TAGS))
GAP = 3300  # samples at 22.05 kHz between two phrases, as packs3

index = json.load(open(OUT + "radio.json"))
for f in glob.glob(OUT + "radio_*_ours_*.wav") + glob.glob(OUT + "radio_*_on_*.wav"):
    os.remove(f)
for mood in ("calm", "fight"):
    runs = {}
    for it in items.values():
        if it["mood"] == mood and f"{mood}_{it['run']}" not in BAD:
            runs.setdefault(it["run"], []).append(it)
    # the runs kept for what is seen (tags.py): three packs of their own, every kind in each of them
    kinds = {}
    for r in list(runs):
        if f"{mood}_{r}" in TAGS:
            kinds.setdefault(TAGS[f"{mood}_{r}"], []).append(r)
    # how many runs each kind had before stage 28 (the drill's "live fire" one counted: it was in then)
    OLDN[mood] = {}
    if os.path.exists(D + "tags_before_stage28.json"):
        n_old = len(json.load(open(D + "lines_before_stage28.json"))[mood])
        for it in items.values():
            key = f"{mood}_{it.get('run')}"
            if it["mood"] == mood and it["id"].endswith("_0") and it["run"] <= n_old and key in TAGS and (key not in BAD or key == "calm_337"):
                OLDN[mood][TAGS[key]] = OLDN[mood].get(TAGS[key], 0) + 1
    on = [[], [], []]
    k = 0
    for tag in sorted(kinds):
        if tag in OLD:
            R.shuffle(list(range(OLDN[mood].get(tag, 0))))  # R drawn as it was before stage 28, so the packs of ours stay as they were
        R2.shuffle(kinds[tag])
        for j, r in enumerate(kinds[tag]):
            on[(k + j) % 3].append((tag, r))
        for j in range(len(kinds[tag]), 3):  # a kind of one or two runs: in every pack all the same (stage 28: the one read now may lack it)
            on[(k + j) % 3].append((tag, kinds[tag][j % len(kinds[tag])]))
        k += len(kinds[tag])
    index[mood + "_on"] = []
    for n, part in enumerate(on, 1):
        y_, at, rr = [], 0, []
        for tag, r in part:
            one = []
            for it in sorted(runs[r], key=lambda it: it["id"]):
                y, sr = sf.read(f"{D}aired/{it['id']}.wav", dtype="float32")
                one.append([round(at / 22.05), round(len(y) / 22.05)])
                y_ += [y, np.zeros(GAP, np.float32)]
                at += len(y) + GAP
            rr.append([tag + only(mood, [it['text'] for it in runs[r]], tag), one])
        f = f"radio_{mood}_on_{n:02d}"
        sf.write(OUT + f + ".wav", np.clip(np.concatenate(y_), -1, 1), 22050)
        index[mood + "_on"].append([f, rr])
        print(f, len(rr), "runs", round(at / 22050), "s; kinds", len({t for t, _ in rr}), "of", len(kinds))
    order = [r for r in runs if f"{mood}_{r}" not in TAGS]
    R.shuffle(order)
    key, packs, cur, at, idx, rd = mood + "_ours", [], [], 0, [], []

    def flush():
        global cur, at, idx, rd
        if not idx:
            return
        f = f"radio_{mood}_ours_{len(packs) + 1:02d}"
        sf.write(OUT + f + ".wav", np.clip(np.concatenate(cur), -1, 1), 22050)
        packs.append([f, idx, rd])
        cur, at, idx, rd = [], 0, [], []

    for r in order:
        rr = []
        for it in sorted(runs[r], key=lambda it: it["id"]):
            y, sr = sf.read(f"{D}aired/{it['id']}.wav", dtype="float32")
            rr.append([round(at / 22.05), round(len(y) / 22.05)])
            cur += [y, np.zeros(GAP, np.float32)]
            at += len(y) + GAP
        if only(mood, [it["text"] for it in runs[r]]):
            rd.append(len(idx))
        idx.append(rr)
        if at > 100 * 22050:
            flush()
    flush()
    index[key] = packs
    print(mood, len(packs), "packs of ours,", len(order), "runs")
json.dump(index, open(OUT + "radio.json", "w"))

for f in glob.glob(OUT + "voice_*.wav"):
    os.remove(f)
V = []
for it in sorted((it for it in items.values() if it["mood"] == "voice"), key=lambda it: (it["kind"], int(it["id"].rsplit("_", 1)[1]))):
    y, sr = sf.read(f"{D}aired/{it['id']}.wav", dtype="float32")
    f = it["id"]  # voice_<kind>_<n>
    sf.write(OUT + f + ".wav", np.clip(y, -1, 1), 22050)
    V.append([f, it["kind"], it["text"]])
json.dump(V, open(OUT + "voice.json", "w"))
print(len(V), "voice lines:", {k: sum(v[1] == k for v in V) for k in sorted({v[1] for v in V})})
