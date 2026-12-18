"""Round five (the user, of round four: xo and tactical kept; more of both moods wanted)
   Round four of Ming-3.0-tts: more candidates for the fight's net. Each candidate is a voice designed from a description, its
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
OUT = "D:/ace_step/out/tts_ming5/"
for d in ("clean", "radio", "listen"):
    os.makedirs(OUT + d, exist_ok=True)

FIRST = {"fight": "Contact! Bearing two seven zero, closing fast!", "calm": "Flight, Tug two. Pod is clamped, coming home now."}
LINES = {
    "fight": [
        "Missiles away! Point defense, cover the tanker!",
        "They're inside two kilometers! All guns, free fire!",
        "Splash one! The other one's breaking off!",
        "Hit! We're hit, port side! Damage control, go!",
        "Railgun charged... firing!",
    ],
    "calm": [
        "Tanker, Flight. You're clear to detach, take it slow.",
        "Picket drone reports nothing on the scope. Quiet out here.",
        "Two hours to the claim. Crews, get some rest while you can.",
        "Good work, everyone. That's the job done.",
        "Copy, setting course now.",
    ],
}
TAIL = {"fight": " Controlled urgency, no panic, no screaming; a strong, projecting voice, never breathy, never whispering.",
        "calm": " A normal speaking voice at an easy, moderate pace, natural rise and fall; never breathy, never whispering."}
CANDIDATES = [
    ("fight", "f_weapons", "A British man in his forties, a destroyer's weapons officer in battle. Clipped, firm, quick but composed."),
    ("fight", "f_cic", "An American woman in her forties, an officer in the combat information center. Steady, low, fast and precise, cool under fire."),
    ("fight", "f_helm", "A Canadian man in his thirties, a frigate's helmsman reporting in battle. Focused and firm, voice slightly raised."),
    ("fight", "f_lead", "An American man in his forties, a flight leader in combat. Confident, terse and authoritative."),
    ("fight", "f_gunnery", "A Scottish woman in her thirties, a ship's gunnery officer. Sharp, decisive and brisk."),
    ("fight", "f_captain", "An American man in his fifties with a deep voice, a battleship's captain giving orders in battle. Measured, heavy, commanding and intense."),
    ("calm", "c_night", "An American woman in her forties, a flight controller on the night shift. Warm and relaxed, a little dry humor."),
    ("calm", "c_tug", "An older American man, a tug pilot with decades in space. Easy-going, friendly, slightly gravelly."),
    ("calm", "c_traffic", "A British man in his thirties, a station's traffic controller. Polite, clear and relaxed."),
    ("calm", "c_shuttle", "An American man in his thirties, a shuttle pilot on the radio. Casual, friendly, confident, unhurried."),
    ("calm", "c_comms", "An American woman in her twenties, a junior communications officer. Clear, calm and professional."),
    ("calm", "c_master", "A middle-aged Irish man, a tanker's master. Calm, warm and steady."),
]

BEEP = (np.sin(2 * np.pi * 1000 * np.arange(int(0.12 * P.SR)) / P.SR) * 0.15).astype(np.float32)


def radio(y, mood):
    x = resample_poly(y, P.SR, 44100).astype(np.float32)
    r = P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), mood == "fight", False)
    return harsh(r) if mood == "fight" else r


def trim(y, text):
    if len(y) > 44100 * (1.2 + 0.09 * len(text)):  # ran on past its words: cut it back
        return y[: int(44100 * (0.5 + 0.075 * len(text)))], True
    return y, False


m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
for n, (mood, name, desc) in enumerate(CANDIDATES, 1):
    first = FIRST[mood]
    torch.manual_seed(n)
    w = m.synthesize(task="VOICE_DESIGN", text=first, language_id="English", controls={"style": desc + TAIL[mood]},
                     use_zero_spk_emb=True, temperature=0.8)
    y, cut = trim(w.detach().float().cpu().numpy().reshape(-1), first)
    ref = f"{OUT}clean/{name}_ref.wav"
    sf.write(ref, y, 44100)
    takes = [(first, y, cut)]
    for i, text in enumerate(LINES[mood], 1):
        torch.manual_seed(100 * n + i)
        w = m.synthesize(task="TTS", text=text, language_id="English", prompt_wav_path=ref, prompt_text=first,
                         use_spk_emb=True, temperature=0.8)
        z, c = trim(w.detach().float().cpu().numpy().reshape(-1), text)
        takes.append((text, z, c))
    parts = []
    for i, (text, z, c) in enumerate(takes, 1):
        r = radio(z, mood)
        sf.write(f"{OUT}radio/{name}_{i}.wav", np.clip(r, -1, 1), P.SR)
        parts += [BEEP, np.zeros(int(0.35 * P.SR), np.float32), r, np.zeros(int(0.7 * P.SR), np.float32)]
        print(f"{n}_{name}_{i}", round(len(z) / 44100, 1), "s", "CUT" if c else "", "|", text, flush=True)
    sf.write(OUT + "tmp.wav", np.concatenate(parts), P.SR)
    subprocess.run([FF, "-loglevel", "error", "-y", "-i", OUT + "tmp.wav", "-ar", "44100", "-q:a", "3", f"{OUT}listen/{n:02d}_{name}.mp3"])
os.remove(OUT + "tmp.wav")
