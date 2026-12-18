"""Samples for the user: the Covenant's own traffic talk (stage 28), spoken by the cast (gen.py's way), put on the air (air.py's way),
   runs one after another with a beep between, numbered. -> cov_try/covenant_radio.mp3. Touches nothing of lines.json / items.json."""
import sys, os, json, re, subprocess, zlib
sys.argv = sys.argv[:1]
for p in ("D:/ace_step/ming", "D:/ace_step"):
    sys.path.insert(0, p)
sys.path.insert(0, "D:/ace_step/pylib_ming_tf"); sys.path.append("D:/ace_step/pylib_ming")
sys.path.insert(0, "D:/ace_step/tmpv"); sys.path.insert(0, "D:/ace_step/tts_cast")
os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly
from ming_tts import MingTTS
import packs3 as P
from air import air, channels, SR as ASR

D = "D:/ace_step/tts_cast/"; O = D + "cov_try/"
FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
CAST = {c["name"]: c for c in json.load(open(D + "cast.json"))}
RUNS = json.load(open(O + "runs.json"))
CTRL = "ctrl_04"  # the Covenant's traffic control: always the same measured voice
CREW = ["ctrl_03", "calm_03", "c_comms", "ctrl_free_06"]

from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as WP
wm = W.from_pretrained("D:/ace_step/hf/whisper", torch_dtype=torch.float16).cuda().eval()
wp = WP.from_pretrained("D:/ace_step/hf/whisper")
words = lambda t: re.sub(r"[^a-z ]", " ", t.lower().replace("'", "")).split()
def wer(a, b):
    a, b = words(a), words(b); d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
    return d[len(b)] / max(1, len(a))
def hear(y16):
    f = wp(y16[: 16000 * 30], sampling_rate=16000, return_tensors="pt").input_features.cuda().half()
    return wp.batch_decode(wm.generate(f), skip_special_tokens=True)[0].strip()
def tempo(y, k):
    if k == 1.0: return y
    r = subprocess.run([FF, "-loglevel", "error", "-f", "f32le", "-ar", "44100", "-ac", "1", "-i", "-", "-af", f"atempo={k}", "-f", "f32le", "-"],
                       input=y.astype(np.float32).tobytes(), capture_output=True)
    return np.frombuffer(r.stdout, np.float32).copy()

m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
C = channels()["calm"]
said = []
for r, run in enumerate(RUNS, 1):
    crew = CREW[r % len(CREW)]
    for i, text in enumerate(run):
        who = CTRL if (i % 2 == 0) == (not run[0].startswith("~")) else crew
        text = text.lstrip("~")
        c = CAST[who]; best = None
        for k in range(3):
            torch.manual_seed(7000 + 10 * r + i + 100 * k)
            y = m.synthesize(task="TTS", text=text, language_id="English", prompt_wav_path=D + who + ".wav", prompt_text=c["text"],
                             use_spk_emb=True, temperature=0.8).detach().float().cpu().numpy().reshape(-1)
            if len(y) > 44100 * (1.2 + 0.09 * len(text)): y = y[: int(44100 * (0.5 + 0.075 * len(text)))]
            h = hear(resample_poly(y, 16000, 44100).astype(np.float32)); e = wer(text, h)
            if best is None or e < best[0]: best = (e, y, h)
            if e <= 0.2: break
        e, y, h = best
        x = resample_poly(tempo(y, c["tempo"]), P.SR, 44100).astype(np.float32)
        x = P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), False, False)
        s = zlib.crc32(f"cov{r}{i}".encode())
        a = air(x, "calm", C[zlib.crc32(f"cov{r}{who}".encode()) % len(C)], s, None)
        en = np.sqrt((a[: len(a) // 441 * 441].reshape(-1, 441) ** 2).mean(1))
        a = np.tanh(a * 10 ** (-13 / 20) / np.percentile(en, 95) / 0.95) * 0.95
        said.append((r, i, who, text, h, e, a.astype(np.float32)))
        print(f"{r}.{i} {who} wer {e:.2f} | {text} | {h}", flush=True)

beep = lambda n: np.concatenate([np.concatenate([0.25 * np.sin(2 * np.pi * 1000 * np.arange(int(0.12 * ASR)) / ASR), np.zeros(int(0.12 * ASR))]) for _ in range(n)])
out, last = [], None
for r, i, who, text, h, e, a in said:
    if r != last:
        out += [np.zeros(int(0.8 * ASR)), beep(1), np.zeros(int(0.5 * ASR))]; last = r
    else:
        out.append(np.zeros(int(0.35 * ASR)))
    out.append(a)
y = np.concatenate(out + [np.zeros(int(0.5 * ASR))]).astype(np.float32)
sf.write(O + "covenant_radio.wav", y, ASR)
subprocess.run([FF, "-y", "-loglevel", "error", "-i", O + "covenant_radio.wav", "-b:a", "128k", O + "covenant_radio.mp3"])
json.dump([dict(run=r, i=i, who=w, text=t, heard=h, wer=round(e, 2)) for r, i, w, t, h, e, _ in said], open(O + "said.json", "w"), indent=1)
print("done", round(len(y) / ASR, 1), "s")
