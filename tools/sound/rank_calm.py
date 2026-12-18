import json, numpy as np
C = json.load(open('clap.json')); E = dict(np.load('clap_emb.npz')); A = json.load(open('aes.json'))
OURS = ['calm_parking_orbit.mp3', 'calm_belt.mp3', 'calm_titan_haze.mp3', 'calm_coasting.mp3']
ALL = [k for k in E if k.startswith('calm_')]
cen = lambda L: (lambda v: v / np.linalg.norm(v))(np.mean([E[k] for k in L], 0))
c, a = cen(OURS), cen(ALL)
S = lambda d: d['PQ'] + d['CE'] + 0.5 * d['PC']
rows = [dict(k=k, ours=float(E[k] @ c) * 100, all=float(E[k] @ a) * 100, calm=-C[k]['epic'], aes=S(A[k]), q=A[k]['quiet'], ons=A[k]['ons']) for k in E if k.startswith('c2') and k.endswith('.mp3')]
Z = {}
for key in ('ours', 'all', 'calm', 'aes'):
    v = np.array([r[key] for r in rows]); Z[key] = {r['k']: (r[key] - v.mean()) / v.std() for r in rows}
for r in rows: r['s'] = sum(Z[key][r['k']] for key in Z)
for k in ALL: print('REF %-30s ours %5.1f all %5.1f calm %5.1f' % (k, E[k] @ c * 100, E[k] @ a * 100, -C[k]['epic']))
for r in sorted(rows, key=lambda r: -r['s']): print('%5.2f %-22s ours %5.1f all %5.1f calm %5.1f aes %5.2f ons %4.2f' % (r['s'], r['k'], r['ours'], r['all'], r['calm'], r['aes'], r['ons']))
