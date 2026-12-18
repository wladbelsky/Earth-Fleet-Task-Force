"""Round four of Ming-3.0-tts: more candidates for the fight's net. Each candidate is a voice designed from a description, its
   first line made by the description, the rest cloned from that line (the model's own voice), so one file is one voice.
   Only the radio versions: out/tts_ming4/listen/<n>_<name>.mp3 (a beep before each phrase), wavs in out/tts_ming4/radio."""
import sys, os, time, subprocess
import numpy as np, soundfile as sf, torch

sys.argv = sys.argv[:1]
sys.path.insert(0, "D:/ace_step/ming")
sys.path.insert(1, "D:/ace_step")
sys.path.insert(0, "D:/ace_step/pylib_ming_tf")
sys.path.append("D:/ace_step/pylib_ming")
sys.path.insert(0, "D:/ace_step/tmpv")
os.environ["HF_HUB_OFFLINE"] = "1"
from ming_tts import MingTTS
import packs3 as P
from scipy.signal import resample_poly
from ming_try2_harsh import harsh

FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
OUT = "D:/ace_step/out/tts_ming4/"
for d in ("clean", "radio", "listen"):
    os.makedirs(OUT + d, exist_ok=True)

FIRST = "Contact! Bearing two seven zero, closing fast!"
LINES = [
    "Missiles away! Point defense, cover the tanker!",
    "They're inside two kilometers! All guns, free fire!",
    "Splash one! The other one's breaking off!",
    "Hit! We're hit, port side! Damage control, go!",
    "Railgun charged... firing!",
]
LOUD = " A strong, projecting voice, never breathy, never whispering."
CANDIDATES = [
    ("veteran", "A gruff American man in his fifties, a veteran gunnery chief shouting over the radio in battle. Deep, rough, "
                "commanding, fast and loud, barking short orders."),
    ("gunner", "A young American man in his twenties, a gunner calling targets in battle. Excited, fast, high energy, a bit "
               "scared but doing his job, shouting into the radio."),
    ("xo", "A British woman in her forties, a ship's executive officer in battle. Crisp, authoritative, quick and sharp, "
           "urgent but perfectly controlled."),
    ("drone", "An American woman in her thirties, a drone operator under fire. Fast, tense and focused, clipped words, raised "
              "voice, adrenaline in every phrase."),
    ("skipper", "A middle-aged Australian man, a frigate captain in a firefight. Loud, hard, decisive, a gravelly voice, "
                "speaking fast with real anger."),
    ("tactical", "A calm but intense American man in his thirties, a tactical officer reading out the fight. Fast, precise, "
                 "steady low voice with urgency, every word clear."),
    ("pilotm", "A young American man, a fighter pilot in a dogfight. Breathing hard under strain, fast, loud, clipped, "
               "pushing through g-forces."),
    ("chief", "An older American woman, a damage control chief in battle. Loud, hoarse, tough and fast, yelling orders "
              "over alarms."),
]

BEEP = (np.sin(2 * np.pi * 1000 * np.arange(int(0.12 * P.SR)) / P.SR) * 0.15).astype(np.float32)


def radio(y):
    x = resample_poly(y, P.SR, 44100).astype(np.float32)
    return harsh(P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), True, False))


def trim(y, text):
    if len(y) > 44100 * (1.2 + 0.09 * len(text)):  # ran on past its words: cut it back
        return y[: int(44100 * (0.5 + 0.075 * len(text)))], True
    return y, False


m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
for n, (name, desc) in enumerate(CANDIDATES, 1):
    torch.manual_seed(n)
    w = m.synthesize(task="VOICE_DESIGN", text=FIRST, language_id="English", controls={"style": desc + LOUD},
                     use_zero_spk_emb=True, temperature=0.8)
    y, cut = trim(w.detach().float().cpu().numpy().reshape(-1), FIRST)
    ref = f"{OUT}clean/{name}_ref.wav"
    sf.write(ref, y, 44100)
    takes = [(FIRST, y, cut)]
    for i, text in enumerate(LINES, 1):
        torch.manual_seed(100 * n + i)
        w = m.synthesize(task="TTS", text=text, language_id="English", prompt_wav_path=ref, prompt_text=FIRST,
                         use_spk_emb=True, temperature=0.8)
        z, c = trim(w.detach().float().cpu().numpy().reshape(-1), text)
        takes.append((text, z, c))
    parts = []
    for i, (text, z, c) in enumerate(takes, 1):
        r = radio(z)
        sf.write(f"{OUT}radio/{name}_{i}.wav", np.clip(r, -1, 1), P.SR)
        parts += [BEEP, np.zeros(int(0.35 * P.SR), np.float32), r, np.zeros(int(0.7 * P.SR), np.float32)]
        print(f"{n}_{name}_{i}", round(len(z) / 44100, 1), "s", "CUT" if c else "", "|", text, flush=True)
    sf.write(OUT + "tmp.wav", np.concatenate(parts), P.SR)
    subprocess.run([FF, "-loglevel", "error", "-y", "-i", OUT + "tmp.wav", "-ar", "44100", "-q:a", "3", f"{OUT}listen/{n}_{name}.mp3"])
os.remove(OUT + "tmp.wav")
