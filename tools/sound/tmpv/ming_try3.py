"""Round three of Ming-3.0-tts: a cast. Each speaker is one take the user liked in round two (the model's own voice, no real
   person's), cloned for every line, so the voice stays the same from phrase to phrase. Only the radio versions are kept for
   listening: out/tts_ming3/listen/<speaker>.mp3 (the phrases in order, a beep between them), wavs in out/tts_ming3/radio."""
import sys, os, time, subprocess
import numpy as np, soundfile as sf, torch

sys.argv = sys.argv[:1]
sys.path.insert(0, "D:/ace_step/ming")
sys.path.insert(1, "D:/ace_step")
sys.path.insert(0, "D:/ace_step/pylib_ming_tf")
sys.path.append("D:/ace_step/pylib_ming")
os.environ["HF_HUB_OFFLINE"] = "1"
from ming_tts import MingTTS
import packs3 as P
from scipy.signal import resample_poly
sys.path.insert(0, "D:/ace_step/tmpv")
from ming_try2_harsh import harsh

FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
R2 = "D:/ace_step/out/tts_ming2/clean/"
OUT = "D:/ace_step/out/tts_ming3/"
for d in ("radio", "listen"):
    os.makedirs(OUT + d, exist_ok=True)

T2 = {  # round two's lines, by take: the reference's own words
    "ctrl_03": "Survey drone is out. Signal's weak, but readable.",
    "ctrl_04": "All stations, next burn is in twenty minutes. Secure for thrust.",
    "ctrl_06": "Roger. Course is set, burn in two minutes.",
    "ctrl_free_06": "Roger. Course is set, burn in two minutes.",
    "calm_03": "Survey drone is out. Signal's weak, but readable.",
    "calm_04": "All stations, next burn is in twenty minutes. Secure for thrust.",
    "pilot_07": "Railgun charged... firing!",
    "fight_03": "Railgun charged... firing!",
}
CALM = [
    "Tanker, Flight. You're clear to detach, take it slow.",
    "Copy, Flight. Detaching now, thrusters only.",
    "Picket drone reports nothing on the scope. Quiet out here.",
    "Two hours to the claim. Crews, get some rest while you can.",
    "Shuttle one is on the pad. Deck crew, secure her.",
    "Good work, everyone. That's the job done.",
    "Copy, setting course now.",
]
FIGHT = [
    "Contact! Two skiffs, bearing zero four five, closing fast!",
    "Missiles away! Point defense, cover the tanker!",
    "They're inside two kilometers! All guns, free fire!",
    "Splash one! The other one's breaking off!",
    "Hit! We're hit, port side! Damage control, go!",
]
CAST = [(k, CALM) for k in ("ctrl_03", "ctrl_04", "ctrl_06", "ctrl_free_06", "calm_03", "calm_04")] + [
    (k, FIGHT) for k in ("fight_03", "pilot_07")
]

BEEP = (np.sin(2 * np.pi * 1000 * np.arange(int(0.12 * P.SR)) / P.SR) * 0.15).astype(np.float32)
m = MingTTS("D:/ace_step/hf/ming-3.0-tts-0.5b", text_normalization=False)
for ref, lines in CAST:
    fight = lines is FIGHT
    parts = []
    for i, text in enumerate(lines, 1):
        torch.manual_seed(i)
        t = time.time()
        w = m.synthesize(task="TTS", text=text, language_id="English", prompt_wav_path=R2 + ref + ".wav",
                         prompt_text=T2[ref], use_spk_emb=True, temperature=0.8)
        y = w.detach().float().cpu().numpy().reshape(-1)
        if len(y) > 44100 * (1.2 + 0.09 * len(text)):  # ran on past its words: cut it back
            y = y[: int(44100 * (0.5 + 0.075 * len(text)))]
            print("  cut", ref, i)
        x = resample_poly(y, P.SR, 44100).astype(np.float32)
        r = P.voice((0, "", 0.0, len(x) / P.SR, "", x, [], 0), fight, False)
        if fight:
            r = harsh(r)
        sf.write(f"{OUT}radio/{ref}_{i}.wav", np.clip(r, -1, 1), P.SR)
        parts += [BEEP, np.zeros(int(0.35 * P.SR), np.float32), r, np.zeros(int(0.7 * P.SR), np.float32)]
        print(f"{ref}_{i}", round(len(y) / 44100, 1), "s in", round(time.time() - t, 1), "s |", text, flush=True)
    sf.write(OUT + "tmp.wav", np.concatenate(parts), P.SR)
    subprocess.run([FF, "-loglevel", "error", "-y", "-i", OUT + "tmp.wav", "-ar", "44100", "-q:a", "3", f"{OUT}listen/{ref}.mp3"])
os.remove(OUT + "tmp.wav")
