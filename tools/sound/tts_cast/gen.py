"""The game's synthetic radio voices, from the cast the user chose (tts_cast/cast.json: Ming-3.0-tts, each speaker cloned from one take
   of the model's own). Every line of tts_cast/lines.json is spoken by a speaker of its mood (a chatter run: two speakers in turn; the
   answers to an order and the mission done: the calm ones in turn), heard again by Whisper and made again (another seed, three at most)
   when the words do not match; then through the game's radio. -> tts_cast/out/<id>.wav (16 kHz, as heard on the radio) + items.json.
   gen.py [only-ids-prefix]: what items.json has already is skipped (pack.py lays them into packs)"""
import sys, os, json, re, time, subprocess
import numpy as np, soundfile as sf, torch

ARG = sys.argv[1:]
sys.argv = sys.argv[:1]
sys.path.insert(0, "D:/ace_step/ming")
sys.path.insert(1, "D:/ace_step")
sys.path.insert(0, "D:/ace_step/pylib_ming_tf")
sys.path.append("D:/ace_step/pylib_ming")
sys.path.insert(0, "D:/ace_step/tmpv")
sys.path.insert(0, "D:/ace_step/tts_cast")
os.environ["HF_HUB_OFFLINE"] = "1"
from ming_tts import MingTTS
import packs3 as P
from scipy.signal import resample_poly
from ming_try2_harsh import harsh
from fx import noisy

D = "D:/ace_step/tts_cast/"
FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
os.makedirs(D + "out/clean", exist_ok=True)
CAST = {c["name"]: c for c in json.load(open(D + "cast.json"))}
BY = {m: [c for c in CAST if CAST[c]["mood"] == m] for m in ("calm", "fight")}
L = json.load(open(D + "lines.json"))
WHO = json.load(open(D + "who.json")) if os.path.exists(D + "who.json") else {}
RNG = np.random.default_rng(18)

# what is to be said, by whom
items = []
for mood in ("calm", "fight"):
    for r, run in enumerate(L[mood], 1):
        a, b = np.random.default_rng([18, mood == "fight", r]).choice(BY[mood], 2, replace=False)  # by the run: lines added later move nobody
        a, b = WHO.get(f"{mood}_{r}", (a, b))  # a run's speakers fixed (who.json: the Covenant's traffic control, stage 28)
        for i, text in enumerate(run):
            items.append(dict(id=f"{mood}_{r:02d}_{i}", mood=mood, run=r, who=str((a, b)[i % 2]), text=text))
for kind, lines in L["voice"].items():
    order = list(np.random.default_rng([19, len(kind), ord(kind[0])]).permutation(BY["calm"]))
    for i, text in enumerate(lines, 1):
        items.append(dict(id=f"voice_{kind}_{i}", mood="voice", kind=kind, who=str(order[(i - 1) % len(order)]), text=text))
if ARG:
    items = [it for it in items if it["id"].startswith(ARG[0])]

# Whisper, to hear each take again
from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as WP

wm = W.from_pretrained("D:/ace_step/hf/whisper", torch_dtype=torch.float16).cuda().eval()
wp = WP.from_pretrained("D:/ace_step/hf/whisper")
DIG = "zero one two three four five six seven eight nine".split()


NUMW = set(DIG + "ten eleven twelve fifteen twenty thirty forty fifty sixty eighty hundred percent".split())


def words(t):
    """the words to compare: numbers left out on both sides (Whisper writes "10" for "ten", "045" for "zero four five")"""
    t = re.sub(r"\d+", " ", t.lower().replace("-", " "))
    return [w for w in re.sub(r"[^a-z' ]", " ", t).replace("'", "").split() if w not in NUMW]


def wer(ref, hyp):
    a, b = words(ref), words(hyp)
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
    return d[len(b)] / max(1, len(a))


def hear(y16):
    f = wp(y16[: 16000 * 30], sampling_rate=16000, return_tensors="pt").input_features.cuda().half()
    return wp.batch_decode(wm.generate(f), skip_special_tokens=True)[0].strip()


def tempo(y, k):
    if k == 1.0:
        return y
    r = subprocess.run([FF, "-loglevel", "error", "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", "-", "-af", f"atempo={k}",
                        "-f", "f32le", "-"], input=y.astype(np.float32).tobytes(), capture_output=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def on_air(y, who, mood):
    """the clean take as the radio gives it, 16 kHz"""
    c = CAST[who]
    x = resample_poly(tempo(y, c["tempo"]), P.SR, 44100).astype(np.float32)
    if mood == "voice":
        return P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), False, True)  # an answer to the player: clearer, as the old ones
    r = P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), mood == "fight", False)
    if mood == "fight":
        r = harsh(r)
    if c["noise"]:
        r = noisy(r)
    return r


m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
done = json.load(open(D + "items.json")) if os.path.exists(D + "items.json") else {}
items = [it for it in items if it["id"] not in done]  # what is made already stays as it is
t0 = time.time()
for n, it in enumerate(items, 1):
    c = CAST[it["who"]]
    best = None
    for k in range(3):
        torch.manual_seed(1000 * n + k)
        w = m.synthesize(task="TTS", text=it["text"], language_id="English", prompt_wav_path=D + c["name"] + ".wav",
                         prompt_text=c["text"], use_spk_emb=True, temperature=0.8)
        y = w.detach().float().cpu().numpy().reshape(-1)
        if len(y) > 44100 * (1.2 + 0.09 * len(it["text"])):  # ran on past its words
            y = y[: int(44100 * (0.5 + 0.075 * len(it["text"])))]
        heard = hear(resample_poly(y, 16000, 44100).astype(np.float32))
        e = wer(it["text"], heard)
        if best is None or e < best[0]:
            best = (e, y, heard)
        if e <= 0.2:
            break
    e, y, heard = best
    sf.write(f"{D}out/clean/{it['id']}.wav", y, 44100)
    r = on_air(y, it["who"], it["mood"])
    sf.write(f"{D}out/{it['id']}.wav", np.clip(r, -1, 1), P.SR)
    done[it["id"]] = {**it, "heard": heard, "wer": round(e, 2), "tries": k + 1, "sec": round(len(r) / P.SR, 2)}
    print(f"{n}/{len(items)} {it['id']} {it['who']} wer {e:.2f} x{k + 1} | {it['text']} | {heard}", flush=True)
    if n % 10 == 0:
        json.dump(done, open(D + "items.json", "w"), indent=1)
json.dump(done, open(D + "items.json", "w"), indent=1)
print("all", len(items), "in", round((time.time() - t0) / 60, 1), "min; over 0.2:", sum(v["wer"] > 0.2 for v in done.values()))
