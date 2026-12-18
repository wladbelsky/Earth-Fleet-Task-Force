"""the ATC corpus (UWB-ATCC, University of West Bohemia, CC BY-NC-SA 4.0) -> atc/<mood>.npz + json: its phrases by recording, whole words only, no airline's, town's or navaid's name"""
import sys; sys.path.insert(0, 'D:/ace_step/pylib'); sys.path.insert(0, 'D:/ace_step/pytts')
import pyarrow.parquet as pq, collections, re, io, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
NUM = 'zero one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty sixty seventy eighty ninety hundred thousand decimal'.split()
ABC = 'alfa bravo charlie delta echo foxtrot golf hotel india juliett kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu'.split()
FIGHT = set(NUM + ABC + '''turn left right heading contact roger climb descend expedite immediate immediately confirm traffic hold break standby stand by affirm affirmative negative speed ahead behind copy copied maintain maintaining level
 direct proceed position radar radio check stop now go going again say correct correction able unable minutes minute seconds miles degrees reduce reducing increase report passing closing separation maximum minimum full first second number sector wilco
 point at to and is in the on you your we are for with from it have not no yes ok that will be out of off up down back north south east west reading read five stop short approaching follow following moment high low above below clear cleared crossing cross ready visual sight frequency flight feet knots final'''.split())
CALM = FIGHT | set('''runway tower ground approach departure wind takeoff land landing line lining taxi via holding wait continue established short established vacate vacating approved request requesting squawk information landing startup push pushback start clearance calm expect time
 after until then when if next more less half need use way just departing track vectors sequence delay intersection ahead established established a i us so or an this there'''.split())
WAR = re.compile(r'\b(turn|heading|contact|climb|descend|expedite|immediate(ly)?|traffic|break|negative|radar|standby|hold|stop|unable|separation|closing|maximum|direct|position|confirm|affirm|roger|copied|wilco|say again|correct|maintain|level|reduce|miles|ahead|behind)\b')
D = collections.defaultdict(list)
for b in (b for n in ('test', 'train0', 'train1') for b in pq.ParquetFile(f'D:/ace_step/src/atc/{n}.parquet').iter_batches(200)):
    for x in b.to_pylist():
        m = re.match(r'(.+)_(\d+)_(\d+)_([A-Z]+)$', x['id'])
        if m: D[m[1]].append((int(m[2]) / 100, int(m[3]) / 100, m[4], x['text'].strip().lower(), x['audio']))
X = {'fight': [], 'calm': []}; S = {'fight': [], 'calm': []}; T = {'fight': 0., 'calm': 0.}; last = {'fight': None, 'calm': None}; left = collections.Counter()
for k, L in D.items():
    L.sort(key=lambda q: q[0])
    for a, b, who, t, au in L:
        w = t.split(); d = b - a
        if len(w) < 2 or d < .9 or not 1.2 <= len(w) / d <= 5.5: continue
        bad = [q for q in w if q not in CALM]; left.update(bad)
        if bad: continue
        mood = 'fight' if d <= 4.2 and WAR.search(t) and all(q in FIGHT for q in w) else 'calm'
        if mood == 'calm' and d > 9: continue
        y, r = sf.read(io.BytesIO(au['bytes']), dtype='float32'); y = y if y.ndim == 1 else y.mean(1)
        if r != 16000: y = resample_poly(y, 16000, r)
        e = np.sqrt(np.convolve(y ** 2, np.ones(320) / 320, 'same')); on = np.where(e > e.max() * .08)[0]
        if len(on) < 4000: continue
        y = y[max(0, on[0] - 400):on[-1] + 800]
        l = last[mood]; T[mood] += .8 if l and l[0] == k and a - l[1] < 6 else 30; last[mood] = (k, b)
        z = T[mood]; X[mood].append((z, y)); T[mood] += len(y) / 16000; S[mood].append([round(z, 3), round(T[mood], 3), 0, 25, 0, t])
for m in X:
    x = np.zeros(int((T[m] + 2) * 16000), np.float32)
    for z, y in X[m]: x[int(z * 16000):int(z * 16000) + len(y)] = y
    np.savez(f'D:/ace_step/atc_{m}.npz', x=x.astype(np.float16)); json.dump(S[m], open(f'D:/ace_step/atc_{m}.json', 'w'))
    print(m, len(S[m]), round(sum(q[1] - q[0] for q in S[m]) / 60, 1), 'min'); print(' | '.join(q[5] for q in S[m][::max(1, len(S[m]) // 45)]))
print(left.most_common(70))
