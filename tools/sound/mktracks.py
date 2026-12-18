"""assets/audio/tracks.js from what lies in assets/audio: the open tracks' authors, our own, the radio's index, the orders' voice"""
import json, os, glob
OUT = 'C:/Users/wladbelsky/Desktop/Earth-Fleet-Task-Force/assets/audio/'; P = 'D:/ace_step/out/packs/'
K = ('Kevin MacLeod (incompetech.com)', 'CC BY 4.0')
T = {'calm_tranquility_base': ('Tranquility Base', *K), 'calm_wisps_of_whorls': ('Wisps of Whorls', *K), 'calm_floating_cities': ('Floating Cities', *K), 'calm_lightless_dawn': ('Lightless Dawn', *K), 'calm_mirage': ('Mirage', *K),
     'calm_steller_dreams': ('Steller Dreams', 'Synth-thetic', 'CC0'), 'calm_space_ambient': ('Space ambient', 'Osmic', 'CC BY 3.0'),
     'fight_five_armies': ('Five Armies', *K), 'fight_volatile_reaction': ('Volatile Reaction', *K), 'fight_black_vortex': ('Black Vortex', *K), 'fight_space_fighter_loop': ('Space Fighter Loop', *K), 'fight_clash_defiant': ('Clash Defiant', *K), 'fight_battle_theme_a': ('Battle Theme A', 'cynicmusic', 'CC0'),
     **{'fight_' + t.lower(): (t, 'Scott Buckley (scottbuckley.com.au)', 'CC BY 4.0') for t in ('Crusader', 'Goliath', 'Legionnaire', 'Vanguard')}}
V = json.load(open('D:/ace_step/audio_v.json')) if os.path.exists('D:/ace_step/audio_v.json') else 1
q = lambda s: "'" + s.replace("'", "\\'") + "'"
o = ["/* What there is to play (js/music.js): the music of the two moods with its authors (README.md credits them — keep it in step), the radio's\n   packs with the places of their phrases (js/radio.js: runs of [start ms, length ms]) and the voice that answers an order.\n   Raise AUDIO_V when a file changes under its name. The files: tools/pack_audio.js. */",
     f'const AUDIO_V = {V};', 'const AUDIO_FILES = {']
TENSE = set(json.load(open('D:/ace_step/tense.json')))  # fight tracks for a lull (intensity.py: the quieter drive)
GRAND = set(json.load(open('D:/ace_step/grand.json')))  # with a choir: a great threat's
for m, l in (('calm', 'calm'), ('tense', 'fight'), ('fight', 'fight'), ('grand', 'fight')):
    o.append(f'  {m}: [')
    for f in sorted(glob.glob(OUT + l + '_*.mp3')):
        n = os.path.basename(f)[:-4]
        if l == 'fight' and m != ('tense' if n in TENSE else 'grand' if n in GRAND else 'fight'): continue
        t = T.get(n) or (n.split('_', 1)[1].replace('_', ' ').capitalize(), 'made for this wallpaper with ACE-Step 1.5', 'ours')
        o.append(f"    {{ f: '{n}.mp3', title: {q(t[0])}, by: {q(t[1])}, lic: {q(t[2])} }},")
    o.append('  ],')
R = json.load(open(P + 'radio.json'))
for m, k in (('calm', 'radioCalm'), ('fight', 'radioFight')):
    o.append(f'  {k}: ['); o += [f"    {{ f: '{f}.mp3', runs: {json.dumps(r, separators=(',', ':'))} }}," for f, r in R[m]]
    o += [f"    {{ f: '{f}.mp3', ours: true, {'rd: ' + json.dumps(rd) + ', ' if rd else ''}runs: {json.dumps(r, separators=(',', ':'))} }}," for f, r, rd in R.get(m + '_ours', [])]  # our synthetic voices (tts_cast)
    o.append('  ],')
for m, k in (('calm', 'radioOnCalm'), ('fight', 'radioOnFight')):  # ours for what is seen: each run with what it is for (tts_cast/tags.py)
    o.append(f'  {k}: [')
    for f, rr in R.get(m + '_on', []):
        o.append(f"    {{ f: '{f}.mp3', ours: true, on: {json.dumps([t for t, _ in rr]).replace(chr(34), chr(39))}, runs: {json.dumps([r for _, r in rr], separators=(',', ':'))} }},")
    o.append('  ],')
o.append('  voice: ['); o += [f"    {{ f: '{f}.mp3', on: '{k}' }}, // {t}" for f, k, t in json.load(open(P + 'voice.json'))]; o += ['  ]', '};', '']
open(OUT + 'tracks.js', 'w', encoding='utf-8', newline='\n').write('\n'.join(o))
print(os.path.getsize(OUT + 'tracks.js'), 'bytes')
