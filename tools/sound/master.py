"""chosen tracks -> assets/audio/*.mp3: levelled (calm -21 LUFS, fight -17), silence cut off the ends, mp3 VBR; the radio packs and the voice too.
   master.py <tracks.json: [[src, out name, calm|fight], ...]>"""
import subprocess, re, json, sys, os, glob
FF = 'D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'; OUT = 'C:/Users/wladbelsky/Desktop/Earth-Fleet-Task-Force/assets/audio/'
os.makedirs(OUT, exist_ok=True); run = lambda *a: subprocess.run([FF, '-hide_banner', '-nostdin', '-y', *a], capture_output=True, text=True, errors='replace')
CUT = 'silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse'
for src, name, mood in json.load(open(sys.argv[1])) if len(sys.argv) > 1 else []:
    e = run('-i', src, '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr; I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])
    g = {'calm': -21, 'fight': -17}[mood] - I
    r = run('-i', src, '-map', '0:a', '-map_metadata', '-1', '-af', f'{CUT},volume={g:.2f}dB,alimiter=limit=0.92:level=false', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '5' if mood == 'fight' else '6', OUT + name + '.mp3')
    d = re.findall(r'Duration: ([\d:.]+)', run('-i', OUT + name + '.mp3').stderr); print(name, f'{I} LUFS, {g:+.1f} dB', d, round(os.path.getsize(OUT + name + '.mp3') / 1e6, 1), 'MB', r.returncode or '')
if 'radio' in sys.argv or len(sys.argv) == 1:
    for f in glob.glob(OUT + 'radio_*') + glob.glob(OUT + 'voice_*'): os.remove(f)
    n = 0
    for w in glob.glob('D:/ace_step/out/packs/*.wav'):
        o = OUT + os.path.basename(w)[:-4] + '.mp3'; run('-i', w, '-map_metadata', '-1', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '32k' if 'radio' in o else '56k', o); n += os.path.getsize(o)
    print('radio and voice', round(n / 1e6, 1), 'MB')
