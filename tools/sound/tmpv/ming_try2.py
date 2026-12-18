"""Round two of Ming-3.0-tts on the radio: no built-in voices (too flat), livelier descriptions, temperature 0.8 (0 is the
   most likely voice every time, hence flat), new lines; the fight voice through a harsher radio than the game's own.
   -> out/tts_ming2/{clean,radio}/*.wav and out/tts_ming2/listen/*.mp3"""
import sys, os, time, subprocess
import numpy as np, soundfile as sf, torch

sys.argv = sys.argv[:1]
sys.path.insert(0, "D:/ace_step/ming")
sys.path.insert(1, "D:/ace_step")
sys.path.insert(0, "D:/ace_step/pylib_ming_tf")  # Ming's own pins: transformers 4.46.3, tokenizers 0.20, accelerate 1.3, diffusers 0.33
sys.path.append("D:/ace_step/pylib_ming")
os.environ["HF_HUB_OFFLINE"] = "1"
from ming_tts import MingTTS
import packs3 as P
from scipy.signal import resample_poly, butter, sosfilt

FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
OUT = "D:/ace_step/out/tts_ming2/"
for d in ("clean", "radio", "listen"):
    os.makedirs(OUT + d, exist_ok=True)

CALM = [
    "Flight, Tug two. Pod is clamped, coming home now.",
    "Roger, Tug two, you're cleared to the starboard arm.",
    "Survey drone is out. Signal's weak, but readable.",
    "All stations, next burn is in twenty minutes. Secure for thrust.",
]
FIGHT = [
    "Bandit, low, closing fast! Point defense, engage!",
    "Taking fire! Hull breach aft, sealing now!",
    "Railgun charged... firing!",
    "He's down! Target is tumbling, no drive!",
]
DONE = ["Nice flying, all of you. That's a wrap.", "Roger. Course is set, burn in two minutes."]

VOICES = [  # name, lines, synthesize kwargs, harsh radio
    ("ctrl", CALM + DONE, dict(task="VOICE_DESIGN", controls={"style":
        "A middle-aged American man, a mission controller on a radio net. Low, warm, slightly gravelly voice. Relaxed and "
        "conversational, natural rise and fall in pitch, leans on the key words, sometimes a hint of dry humor."}), False),
    ("ctrl_free", CALM + DONE, dict(task="FREEFORM", instruction=
        "Talk like an experienced flight controller on the radio, calm but engaged: natural, varied intonation, quick and "
        "efficient, a little warmth, never reading from a script."), False),
    ("pilot", CALM + FIGHT + DONE, dict(task="VOICE_DESIGN", controls={"style":
        "A young American woman, a combat pilot on the radio. Clear, firm voice, fast and urgent, breathing hard, "
        "focused and tense but in control."}), False),
    ("calm", CALM + DONE, dict(task="FREEFORM", instruction=
        "Speak like a calm, tired male flight controller on a radio channel at night: flat, clipped, matter-of-fact."), False),
    ("fight", FIGHT, dict(task="FREEFORM", instruction=
        "Shout urgently like a male officer calling targets in battle over the radio: fast, tense, loud but clear."), True),
]

SOS_N = butter(4, [500, 2700], "band", fs=P.SR, output="sos")
RNG = np.random.default_rng(3)


def harsh(y):
    """a cheap set pushed past its limit: narrower, overdriven, hiss under it, now and then a dropout"""
    y = sosfilt(SOS_N, y)
    y = np.tanh(y / (np.abs(y).max() + 1e-6) * 4.5) * 0.36
    hiss = sosfilt(SOS_N, RNG.normal(0, 1, len(y))).astype(np.float32)
    y = y + hiss / (np.abs(hiss).max() + 1e-6) * 0.035
    if RNG.random() < 0.5:  # a short dropout
        i, k = int(RNG.uniform(0.3, 0.7) * len(y)), int(0.07 * P.SR)
        y[i : i + k] *= 0.15
    return y.astype(np.float32)


m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
for vk, lines, kw, rough in VOICES:
    parts = {"clean": [], "radio": []}
    for i, text in enumerate(lines, 1):
        fight = text in FIGHT
        torch.manual_seed(i)
        t = time.time()
        w = m.synthesize(text=text, language_id="English", use_zero_spk_emb=True, temperature=0.8, **kw)
        y = w.detach().float().cpu().numpy().reshape(-1)
        if len(y) > 44100 * (1.2 + 0.09 * len(text)):  # ran on past its words: cut it back
            y = y[: int(44100 * (0.5 + 0.075 * len(text)))]
            print("  cut", vk, i)
        x = resample_poly(y, P.SR, 44100).astype(np.float32)
        r = P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), fight, False)
        if rough:
            r = harsh(r)
        name = f"{vk}_{i:02d}"
        sf.write(OUT + "clean/" + name + ".wav", y, 44100)
        sf.write(OUT + "radio/" + name + ".wav", np.clip(r, -1, 1), P.SR)
        parts["clean"] += [y, np.zeros(int(0.8 * 44100), np.float32)]
        parts["radio"] += [r, np.zeros(int(0.8 * P.SR), np.float32)]
        print(name, round(len(y) / 44100, 1), "s in", round(time.time() - t, 1), "s |", text, flush=True)
    for kind, sr in (("clean", 44100), ("radio", P.SR)):
        sf.write(OUT + "tmp.wav", np.concatenate(parts[kind]), sr)
        subprocess.run([FF, "-loglevel", "error", "-y", "-i", OUT + "tmp.wav", "-ar", "44100", "-q:a", "3", f"{OUT}listen/{vk}_{kind}.mp3"])
os.remove(OUT + "tmp.wav")
