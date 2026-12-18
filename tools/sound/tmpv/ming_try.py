"""Ming-3.0-tts-0.5B tried on the radio's kind of phrase: built-in voices, voices designed from a description, freeform delivery.
   Clean wavs (44.1 kHz) -> out/tts_ming/clean, the same through the game's radio filter (packs3.voice) -> out/tts_ming/radio."""
import sys, os, time, json
import numpy as np, soundfile as sf, torch

sys.argv = sys.argv[:1]
sys.path.insert(0, "D:/ace_step/ming")
sys.path.insert(1, "D:/ace_step")
sys.path.insert(0, "D:/ace_step/pylib_ming_tf")  # Ming's own pins: transformers 4.46.3, tokenizers 0.20, accelerate 1.3, diffusers 0.33
sys.path.append("D:/ace_step/pylib_ming")  # only what the embedded Python lacks; its own torch and transformers win
os.environ["HF_HUB_OFFLINE"] = "1"
from ming_tts import MingTTS

OUT = "D:/ace_step/out/tts_ming/"
os.makedirs(OUT + "clean", exist_ok=True)
os.makedirs(OUT + "radio", exist_ok=True)

LINES = {
    "calm": [
        "Flight, Corvette one-one. Drive is cold, we are coasting. All green.",
        "Copy that, one-one. Hold your station and report at the hour.",
        "Tanker is alongside. Transfer starting now, ten minutes to full.",
    ],
    "fight": [
        "Contact! Two skiffs bearing zero four five, closing fast!",
        "Missiles away, missiles away! Point defense, cover the tanker!",
        "Splash one! The second one is breaking off, going after him.",
    ],
    "done": ["Good work, everyone. That's the job done.", "Copy, setting course now."],
}

VOICES = [
    ("george", dict(task="IP", controls={"ip": "UK_George"}, use_zero_spk_emb=True)),
    ("emma", dict(task="IP", controls={"ip": "US_Emma"}, use_zero_spk_emb=True)),
    ("design_ctrl", dict(task="VOICE_DESIGN", use_zero_spk_emb=True, controls={"style":
        "A middle-aged American man, a mission controller on a radio net. Low, steady voice, clipped and professional, "
        "short phrases, calm under pressure, no emotion wasted."})),
    ("design_pilot", dict(task="VOICE_DESIGN", use_zero_spk_emb=True, controls={"style":
        "A young American woman, a combat pilot on the radio. Clear, firm voice, fast and urgent, breathing hard, "
        "focused and tense but in control."})),
    ("free_calm", dict(task="FREEFORM", use_zero_spk_emb=True, instruction=
        "Speak like a calm, tired male flight controller on a radio channel at night: flat, clipped, matter-of-fact.")),
    ("free_fight", dict(task="FREEFORM", use_zero_spk_emb=True, instruction=
        "Shout urgently like a male officer calling targets in battle over the radio: fast, tense, loud but clear.")),
]

t0 = time.time()
m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
print("loaded", round(time.time() - t0, 1), "s", round(torch.cuda.memory_allocated() / 1e9, 2), "GB", flush=True)

import packs3 as P  # the game's radio filter
from scipy.signal import resample_poly

log = []
import transformers
print("transformers", transformers.__version__, flush=True)
ONLY = os.environ.get("ONLY")
for vk, kw in VOICES:
    if ONLY and vk not in ONLY.split(","):
        continue
    for mood, lines in LINES.items():
        if vk.startswith("free_") and (vk == "free_calm") != (mood != "fight"):
            continue  # each freeform voice only for its own mood
        for i, text in enumerate(lines, 1):
            name = f"{vk}_{mood}{i}"
            t = time.time()
            try:
                w = m.synthesize(text=text, language_id="English", **kw)
            except Exception as e:
                print("FAILED", name, repr(e)[:300], flush=True)
                continue
            y = w.detach().float().cpu().numpy().reshape(-1)
            sf.write(OUT + "clean/" + name + ".wav", y, 44100)
            x = resample_poly(y, P.SR, 44100).astype(np.float32)  # to the packs' rate
            r = P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), mood == "fight", False)
            sf.write(OUT + "radio/" + name + ".wav", np.clip(resample_poly(r, 441, 160), -1, 1), 44100)
            dt = time.time() - t
            log.append([name, text, round(len(y) / 44100, 2), round(dt, 2)])
            print(name, round(len(y) / 44100, 2), "s audio in", round(dt, 2), "s", flush=True)
print("peak VRAM", round(torch.cuda.max_memory_allocated() / 1e9, 2), "GB")
json.dump(log, open(OUT + "log.json", "w"), indent=1)
