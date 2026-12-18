"""every phrase of gen.py (out/, 16 kHz) through air.py -> aired/<id>.wav (22.05 kHz), which pack.py takes. --check: Whisper on a sample before and after"""
import json, os, sys, zlib

sys.path.insert(0, "D:/ace_step/tts_cast")
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from air import air, channels, KIND, SR

D = "D:/ace_step/tts_cast/"
LEVEL = {"calm": -13, "fight": -11.5, "voice": -13}  # the loud of a phrase, dB
items = json.load(open(D + "items.json"))
os.makedirs(D + "aired", exist_ok=True)
C = channels()
print({k: len(v) for k, v in C.items()}, "channels")
h = lambda s: zlib.crc32(s.encode())
raw = {k: sf.read(f"{D}out/{k}.wav", dtype="float32")[0] for k in items}
ids = {m: [k for k, v in items.items() if v["mood"] == m] for m in KIND}
for k, it in items.items():
    if os.path.exists(f"{D}aired/{k}.wav") and "--all" not in sys.argv:
        continue  # made already: kept as it is (stage 28 — what is in the game's packs does not change under it)
    m = it["mood"]
    s = h(k + "air")
    one = f"{m}{it.get('run')}{it['who']}" if m != "voice" else m + it["who"]  # a speaker keeps his channel through a run
    ch = C[m][h(one) % len(C[m])]
    others = [o for o in ids["calm" if m == "voice" else m] if items[o]["who"] != it["who"]]
    y = air(raw[k], m, ch, s, raw[others[s % len(others)]])
    e = np.sqrt((y[: len(y) // 441 * 441].reshape(-1, 441) ** 2).mean(1))
    y *= 10 ** (LEVEL[m] / 20) / np.percentile(e, 95)
    y = np.tanh(y / 0.95) * 0.95
    sf.write(f"{D}aired/{k}.wav", y.astype(np.float32), SR)
print(len(items), "done")
if "--check" in sys.argv:
    import re, torch
    os.environ["HF_HUB_OFFLINE"] = "1"
    from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as P
    wm = W.from_pretrained("D:/ace_step/hf/whisper", torch_dtype=torch.float16).cuda().eval()
    wp = P.from_pretrained("D:/ace_step/hf/whisper")
    NUM = "zero one two three four five six seven eight nine ten twenty thirty forty fifty eighty hundred".split()
    words = lambda t: [w for w in re.sub(r"[^a-z ]", " ", t.lower().replace("'", "")).split() if w not in NUM]

    def wer(ref, hyp):
        a, b = words(ref), words(hyp)
        d = list(range(len(b) + 1))
        for i in range(1, len(a) + 1):
            p, d[0] = d[0], i
            for j in range(1, len(b) + 1):
                p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
        return d[len(b)] / max(1, len(a))

    def hear(y):
        f = wp(y.astype(np.float32), sampling_rate=16000, return_tensors="pt").input_features.cuda().half()
        return wp.batch_decode(wm.generate(f), skip_special_tokens=True)[0].strip()

    for m in KIND:
        L = ids[m] if m == "voice" else ids[m][:: max(1, len(ids[m]) // 50)]
        a, b = [], []
        for k in L:
            a.append(wer(items[k]["text"], hear(raw[k])))
            t = hear(resample_poly(sf.read(f"{D}aired/{k}.wav", dtype="float32")[0], 320, 441))
            b.append(wer(items[k]["text"], t))
            if b[-1] > 0.34 and m == "voice":
                print("  ", k, b[-1], items[k]["text"], "|", t)
        print(m, len(L), "wer before", round(np.mean(a), 3), "after", round(np.mean(b), 3), "lost (>0.5):", sum(x > 0.5 for x in b), "before", sum(x > 0.5 for x in a))
