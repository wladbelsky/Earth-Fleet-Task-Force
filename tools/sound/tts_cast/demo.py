"""A listening demo of the mixed net, put together as js/radio.js does it: runs of the real packs and of ours, ours OURS of the time and
   louder (the real at THEIRS), often a second voice over the first (OVER). And the answers to the player's actions in a row.
   -> tts_cast/demo/{calm,fight}_mix.mp3, actions.mp3"""
import json, random, subprocess, os
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

D = "D:/ace_step/tts_cast/"
PK = "D:/ace_step/out/packs/"
FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
SR = 22050
OURS, THEIRS, OVER = 0.55, 0.65, {"calm": 0.2, "fight": 0.35}
BAD = json.load(open(D + "bad.json"))
R = random.Random(4)
os.makedirs(D + "demo", exist_ok=True)
items = json.load(open(D + "items.json"))
index = json.load(open(PK + "radio.json"))


def ours_runs(mood, top):
    runs = {}
    for it in items.values():
        if it["mood"] == mood and it["run"] <= top and f"{mood}_{it['run']}" not in BAD:
            y, _ = sf.read(f"{D}aired/{it['id']}.wav", dtype="float32")
            runs.setdefault(it["run"], []).append((it["id"], y))
    return [[y for _, y in sorted(r)] for r in runs.values()]


def real_runs(mood, n):
    out = []
    for f, idx in R.sample(index[mood], 3):
        y, _ = sf.read(PK + f + ".wav", dtype="float32")
        for run in idx:
            out.append([y[int(a * SR / 1000) : int((a + l) * SR / 1000)] for a, l in run])
    R.shuffle(out)
    return out[:n]


def mix(mood, sec, top):
    fight = mood == "fight"
    ours, real = ours_runs(mood, top), real_runs(mood, 200)
    R.shuffle(ours)
    out = np.zeros(int((sec + 90) * SR), np.float32)
    t = 0.5
    while t < sec and ours and real:
        mine = R.random() < OURS
        run, g = (ours.pop(), 1.0) if mine else (real.pop(), THEIRS)
        for i, y in enumerate(run):
            a = int(t * SR)
            out[a : a + len(y)] += y * g
            d = end = len(y) / SR
            if R.random() < OVER[mood]:  # somebody steps on it
                other = (real if mine else ours) or (ours if mine else real)
                j = next((j for j, r in enumerate(other) if len(r) == 1), -1)  # a phrase that stands alone, if there is one
                z = other.pop(j)[0] * (0.8 * (THEIRS if mine else 1.0))
                w = R.uniform(0.35, max(0.5, d * 0.6))
                b = a + int(w * SR)
                end = max(d, w + len(z) / SR)
                out[b : b + len(z)] += z[: len(out) - b]
            t += end + (R.uniform(0.2, 0.9) if fight else R.uniform(0.5, 2.6))
        t += R.uniform(0.2, 1.4) + R.uniform(0, 3) if fight else R.uniform(1, 4) + R.uniform(0, 6)
    return np.clip(out[: int(t * SR)], -1, 1)


def mp3(y, name):
    sf.write(D + "demo/tmp.wav", y, SR)
    subprocess.run([FF, "-loglevel", "error", "-y", "-i", D + "demo/tmp.wav", "-ar", "44100", "-q:a", "3", D + "demo/" + name])
    os.remove(D + "demo/tmp.wav")


mp3(mix("calm", 120, 999), "calm_mix.mp3")
mp3(mix("fight", 90, 999), "fight_mix.mp3")
beep = (np.sin(2 * np.pi * 1000 * np.arange(int(0.12 * SR)) / SR) * 0.15).astype(np.float32)
parts = []
for kind in ("course", "reroute", "accept", "done"):
    for it in sorted((v for v in items.values() if v.get("kind") == kind), key=lambda v: int(v["id"].rsplit("_", 1)[1])):
        y, _ = sf.read(f"{D}aired/{it['id']}.wav", dtype="float32")
        parts += [beep, np.zeros(int(0.3 * SR), np.float32), y, np.zeros(int(0.7 * SR), np.float32)]
    parts.append(np.zeros(int(1.5 * SR), np.float32))
mp3(np.concatenate(parts), "actions.mp3")
print("ok")
