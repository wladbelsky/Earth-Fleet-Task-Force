import json, numpy as np, sys
C = json.load(open('clap.json')); E = dict(np.load('clap_emb.npz')); A = json.load(open('aes.json'))
LIKED = ['fight_' + n + '.mp3' for n in ('broadside', 'long_range', 'closing_speed', 'hard_burn', 'flagship', 'iron_line', 'crusader', 'goliath', 'legionnaire', 'vanguard')]
OPEN = LIKED[6:]
c = np.mean([E[k] for k in LIKED], 0); c /= np.linalg.norm(c); o = np.mean([E[k] for k in OPEN], 0); o /= np.linalg.norm(o)
S = lambda d: d['PQ'] + d['CE'] + 0.5 * d['PC']
rows = []
for k in E:
    if not k.startswith('z2'): continue
    rows.append(dict(k=k, like=float(E[k] @ c) * 100, open=float(E[k] @ o) * 100, epic=C[k]['epic'], orch=C[k]['orch'], brass=C[k]['brass_g'], aes=S(A[k])))
z = lambda key: (lambda v: {r['k']: (r[key] - v.mean()) / (v.std() + 1e-9) for r in rows})(np.array([r[key] for r in rows]))
Z = {key: z(key) for key in ('like', 'open', 'epic', 'orch', 'brass', 'aes')}
W = dict(like=1, open=1, epic=1, orch=1, brass=1, aes=1)
for r in rows: r['score'] = sum(W[key] * Z[key][r['k']] for key in W)
ref = [dict(k=k, like=float(E[k] @ c) * 100, open=float(E[k] @ o) * 100, epic=C[k]['epic'], orch=C[k]['orch'], brass=C[k]['brass_g']) for k in LIKED]
for r in ref: print('REF %-28s like %5.1f open %5.1f epic %5.1f orch %6.1f brass %6.1f' % (r['k'], r['like'], r['open'], r['epic'], r['orch'], r['brass']))
for r in sorted(rows, key=lambda r: -r['score'])[:int(sys.argv[1]) if len(sys.argv) > 1 else 20]:
    print('%5.2f %-26s like %5.1f open %5.1f epic %5.1f orch %6.1f brass %6.1f aes %5.2f' % (r['score'], r['k'], r['like'], r['open'], r['epic'], r['orch'], r['brass'], r['aes']))
