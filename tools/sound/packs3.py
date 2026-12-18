"""real voices only: air traffic control (atc2.py), NASA's tapes (seg/*.json), the Air Force's HF net -> packs of phrases (js/radio.js strings them together)
   out/packs/radio_<mood>_NN.wav (~100 s, 22.05 kHz mono), radio.json, voice_<order>_N.wav, voice.json. What does not fit in its words goes under interference."""
import glob, json, re, os, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
src = open('D:/ace_step/radio.py', encoding='utf-8').read()
BAD, GOOD, CHAT = (eval('re.compile(' + re.search(n + r' = re\.compile\((.*?re\.I)\)', src, re.S).group(1) + ')') for n in ('BAD', 'GOOD', 'CHAT'))
BAD2 = re.compile(r"\b(humanity|voyage|splash|parachute|chute|drogue|baja|california|reed|wiseman|glover|koch|hansen|commander|enterprise|747|edwards|fred|gordo|joe|dick|gemini|agena|atlantis|endeavour|station|spanish|africa|atlantic|pacific|hawaii|australia|texas|mexico|lightning|crater|earth|lunar|tranquility|eagle|snoopy|charlie brown|intrepid|yankee clipper|falcon|rover|program|history|congress|television|press|news|audience|crowd|people|family|birthday|baseball|football)\b", re.I)
EASY = re.compile(r"\b(tower|runway|takeoff|land|landing|taxi|taxiing|stand|startup|start|pushback|push|ground|lining|line|wind|information|clearance|departure|slot|squawk|qnh|please|sorry|stand|vacate|vacated|gate)\b")
WAR = re.compile(r"\b(turn|turning|heading|contact|climb|climbing|descend|descending|expedite|immediate(ly)?|traffic|break|negative|radar|standby|stop|unable|separation|closing|maximum|direct|position|confirm|affirm|roger|copied|wilco|say again|correct|maintain|level|reduce|miles|ahead|behind|speed|emergency|vectors?|vectoring|target|military|identified|intercept|feet|left|right)\b")
HOT = re.compile(r"\b(abort|alarm|altitude|attitude|go|copy|roger|mark|master|engine|pressure|throttle|throttles|pitch|roll|yaw|stage|fuel|warning|negative|affirmative|stand by|standby|lock|radar|range|feet|down|forward|rate|speed|knots|separation|clear|break|chase|target|lost|out|off|on|degrees|left|right|limits?|guidance|flight|control|power|bus|jet|thruster|fire|hit|contact|check|three|two|one|five|seven|nine|zero|\d+)\b", re.I)
TENSE = ('on12', 'on1_', 'on2_', 'on5_', 'shl', 'gt12', 'sts133', 'sts134', 'sts135', 'alt-', 'a11-550', 'a11-938', 'a15-550', 'artemis', 's1-613')
SKIP = ('a11-03703', 'a15-550', 's1-high', 'artemis', '_R.x')  # nearly nothing on it
SR = 16000; R = np.random.default_rng(9); OUT = 'D:/ace_step/out/packs/'
TOP = {'calm': 62 * 60, 'fight': 57 * 60}; HALF = {'calm': 34 * 60, 'fight': 28 * 60}  # s of speech; of it air traffic control at most
A = json.load(open('D:/ace_step/atc_all.json')); AX = np.load('D:/ace_step/atc_all.npz')['x']
def atc(mood):
    o = []
    for a, b, ws, bad, pi, t, hide in A:
        d = b - a; e = bool(EASY.search(t)); n = len(t.split())
        if mood == 'fight':
            if e or d > 5.5 or ws < 2.1 or bad > .2 or not WAR.search(t): continue
            s = ws * 1.2 + len(WAR.findall(t)) * .5 - bad * 6 + (.5 if pi else 0)
        else:
            if d > 12 or bad > .2 or n < 3 or not 1.4 < ws < 4.2: continue
            s = 3 - abs(ws - 2.6) - bad * 8 + (.8 if e else 0) + min(n, 12) * .08
        o.append((s + R.random() * 1.4, 'atc', a, b, t, AX, hide, 0))
    return sorted(o, key=lambda p: -p[0])
def nasa(mood):
    F = mood == 'fight'; o = []
    for f in sorted(glob.glob('D:/ace_step/seg/*.json')):
        n = os.path.basename(f)[:-5]
        if any(k in n for k in SKIP): continue
        eam = n[:3] == 'eam'; tense = any(k in n for k in TENSE)
        if not eam and tense != F: continue
        x = None
        for a, b, lev, snr, conf, t in json.load(open(f)):
            d = b - a; w = re.findall(r"[\w']+", t)
            if eam and F: continue
            if not .8 <= d <= (6 if F else 13) or len(w) < 2: continue
            if len(w) >= 4 and len(set(x.lower() for x in w)) < len(w) * .45: continue
            if len(w) / d < .5 or len(w) / d > 6.5 or conf < -1.1: continue
            if n[:3] == 'sts' and (d > 4 or len([q for q in w if len(q) > 7]) > 1 or len(HOT.findall(t)) / len(w) < .3): continue  # a narrator talks over these
            off = bool(BAD.search(t) or BAD2.search(t)); hot = len(HOT.findall(t)) / len(w)
            if re.search(r'(mission control|launch control|this is (shuttle|nasa)|minutes.*(into|to) the flight|public|announcer|thank you for watching|music)|^\W*(thank you|thanks|bye|bye bye|okay bye)\W*$', t, re.I): continue  # a narrator
            if F and len(w) / d > 2.2 and d > 4.5 and hot < .25: continue  # a narrator's even flow
            if off and not F: continue
            hide = 1 if off or (F and (hot < .2 or CHAT.search(t))) else 0
            if x is None: x = np.load(f.replace('.json', '.npz'))['x']
            s = min(snr, 25) / 10 + conf * 1.5 + (hot * 3 + min(len(w) / d, 4) * .5 if F else len(GOOD.findall(t)) * .3) - hide * 1.2 + (5 if eam else 0)
            o.append((s + R.random() * .8, n, a, b, t, x, [], hide))
    return sorted(o, key=lambda p: -p[0])
hiss = butter(2, [450, 3200], 'band', fs=SR, output='sos'); ramp = np.ones(480) / 480
def crackle(n):
    e = np.interp(np.arange(n), np.arange(0, n + 640, 640), R.uniform(.35, 1.3, n // 640 + 2)[:len(np.arange(0, n + 640, 640))]); y = sosfilt(hiss, R.standard_normal(n)); return y / (np.sqrt(np.mean(y ** 2)) + 1e-6) * e
def voice(p, F, clear=False):
    x = p[5]; i0 = int(max(0, p[2] - .05) * SR); y = x[i0:int((p[3] + .08) * SR)].astype(np.float32)
    y = sosfilt(butter(4, [280, 3800] if clear else [360, 3000] if F else [320, 3100], 'band', fs=SR, output='sos'), y)
    r = np.sqrt(np.mean(y ** 2)) + 1e-6; y = np.clip(y / r * .16, -.9, .9); n = len(y)
    m = np.zeros(n, np.float32)
    for a, b in p[6]: m[max(0, int((a - .03) * SR) - i0):max(0, int((b + .03) * SR) - i0)] = 1  # a name: the voice nearly gone under interference
    if p[7]:  # words that do not fit: the whole phrase comes through badly
        m = np.maximum(m, np.interp(np.arange(n), np.arange(0, n + 2400, 2400), R.choice([.35, .6, .95], len(np.arange(0, n + 2400, 2400)))).astype(np.float32))
    if m.any(): m = np.convolve(m, ramp, 'same')[:n]; y = y * (1 - .9 * m) + crackle(n) * .1 * m
    elif F and R.random() < .12: i = int(R.uniform(.2, .7) * n); k = int(R.uniform(.06, .2) * SR); q = np.zeros(n); q[i:i + k] = 1; y = y * (1 - .85 * np.convolve(q, ramp, 'same')[:n])
    k = 1.3 if clear else R.uniform(2, 3.8) if F else R.uniform(1.2, 2.2); y = np.tanh(y * k) / np.tanh(k * .5) * .34
    i, j = min(n // 5, 1000), min(n // 4, 1700); y[:i] *= np.sin(np.linspace(0, np.pi / 2, i)) ** 2; y[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2
    return y
def f0(y):
    o = []
    for i in range(0, len(y) - 1280, 480):
        f = y[i:i + 1280]; f = f - f.mean()
        if np.sqrt((f ** 2).mean()) < .06: continue
        a = np.correlate(f, f, 'full')[1279:]; j = 46 + a[46:230].argmax()
        if a[j] > .5 * a[0]: o.append(SR / j)
    return float(np.median(o)) if len(o) > 5 else 0
if __name__ == '__main__':
    for f in glob.glob(OUT + 'radio_*') + glob.glob(OUT + 'voice_*'): os.remove(f)
    index = {}; taken = set()
    for mood in ('fight', 'calm'):
        F = mood == 'fight'; cut = []; tot = {'atc': 0, 'nasa': 0}
        for kind, L, top in (('nasa', nasa(mood), TOP[mood] - HALF[mood]), ('atc', atc(mood), 0)):
            if kind == 'atc': top = TOP[mood] - tot['nasa']
            for p in L:
                if tot[kind] > top: break
                if (p[1], p[2]) in taken: continue
                cut.append(p); taken.add((p[1], p[2])); tot[kind] += p[3] - p[2]
        print(mood, 'kept', len(cut), {k: round(v / 60, 1) for k, v in tot.items()}, 'whole phrases buried', sum(p[7] for p in cut), 'with a name buried', sum(bool(p[6]) for p in cut))
        cut.sort(key=lambda p: (p[1], p[2])); runs = []
        for p in cut:
            if runs and runs[-1][-1][1] == p[1] and p[2] - runs[-1][-1][3] < (4 if F else 10) and len(runs[-1]) < (4 if F else 7): runs[-1].append(p)
            else: runs.append([p])
        R.shuffle(runs); index[mood] = []; cur = []; at = 0; idx = []
        def flush():
            global cur, at, idx
            if not idx: return
            f = f'radio_{mood}_{len(index[mood]) + 1:02d}'; sf.write(OUT + f + '.wav', np.clip(np.concatenate(cur), -1, 1), 22050); index[mood].append([f, idx]); cur = []; at = 0; idx = []
        for r in runs:
            rr = []
            for p in r:
                y = resample_poly(voice(p, F), 441, 320).astype(np.float32); rr.append([round(at / 22.05), round(len(y) / 22.05)]); cur += [y, np.zeros(3300, np.float32)]; at += len(y) + 3300
            idx.append(rr)
            if at > 100 * 22050: flush()
        flush(); print(mood, len(index[mood]), 'packs', len(runs), 'runs')
    json.dump(index, open(OUT + 'radio.json', 'w'))
    # answers to orders: pilots' own readbacks, low voices, nothing hidden
    pool = [(a, b, t, AX, bool(re.match(r'^(roger |ok |yes )?(proceed(ing)? direct|direct|turn(ing)? (left|right)|heading|own navigation|cleared direct|left heading|right heading|left turn|right turn)\b', t)), bool(re.search(r'\b(new heading|changing|change|turn(ing)? (left|right)|descending now|now)\b', t)), False)
            for a, b, ws, bad, pi, t, hide in A if pi and not hide and 1.1 <= b - a <= 3.4 and ws > 1.6 and not EASY.search(t)]
    for f in sorted(glob.glob('D:/ace_step/seg/*.json')):
        n = os.path.basename(f)[:-5]
        if any(k in n for k in SKIP + ('sts', 'eam')): continue
        x = None
        for a, b, lev, snr, conf, t in json.load(open(f)):
            if not .7 < b - a < 3 or conf < -.55 or snr < 13: continue
            q = re.sub(r"[^a-z' ]", '', t.lower()).strip()
            ok = bool(re.match(r"^((okay|ok|roger|copy|wilco|affirmative|understand|understood|we copy|that's affirmative|copy that|copy all|we have it|got it|will do|standing by|we're go|go|we got it|very good|good|all right|loud and clear)\s*)+$", q)) and len(q.split()) > 1
            go = bool(re.match(r"^((okay|roger|copy)\s*)*(we're (going|go|on our way)|here we go|coming (left|right|around|up)|turning|maneuvering|starting|heading|let's go|on the way|burn)\b.*", q)) and len(q.split()) < 9
            if ok or go:
                if x is None: x = np.load(f.replace('.json', '.npz'))['x']
                pool.append((a, b, '~' + t, x, go, go and bool(re.search(r'coming|turn|maneuver', q)), ok))
    V = []; used = set()
    for j, k in ((4, 'course'), (5, 'reroute'), (6, 'accept')):
        c = []
        for e in pool:
            if not e[j]: continue
            h = f0(sosfilt(butter(2, [90, 900], 'band', fs=SR, output='sos'), np.clip(e[3][int(e[0] * SR):int(e[1] * SR)].astype(np.float32), -1, 1)) * 6)
            if 80 < h < 155: c.append((R.random() + (1 if e[2][0] == '~' else 0), h, e))
        c.sort(key=lambda q: -q[0]); n = 0; print(k, len(c))
        for s, h, e in c:
            if n == 8: break
            if e[2] in used: continue
            used.add(e[2]); n += 1; f = f'voice_{k}_{n}'; y = voice((0, '', e[0], e[1], '', e[3], [], 0), False, True); sf.write(OUT + f + '.wav', np.clip(resample_poly(y, 441, 320), -1, 1), 22050); V.append([f, k, e[2].strip('~')]); print('  ', round(h), e[2])
    json.dump(V, open(OUT + 'voice.json', 'w'))
