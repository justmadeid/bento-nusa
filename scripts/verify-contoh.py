"""Independent arithmetic check for the generated teaching example; no JS engine imports."""
import json
import math
from pathlib import Path

root = Path(__file__).resolve().parents[1]
r = json.loads((root / 'examples/hasil-latihan.json').read_text())
keys = r['data']['criteriaOrder']
a = r['data']['pairwiseMatrix']
n = len(keys)
sums = [sum(row[j] for row in a) for j in range(n)]
w = [sum(row[j] / sums[j] for j in range(n)) / n for row in a]
aw = [sum(v * weight for v, weight in zip(row, w)) for row in a]
lam = sum(x/y for x, y in zip(aw, w)) / n
cr = ((lam-n)/(n-1))/1.24

def close(actual, expected):
    assert math.isclose(actual, expected, rel_tol=1e-10, abs_tol=1e-12), (actual, expected)

for actual, expected in zip(r['ahp']['weightVector'], w):
    close(actual, expected)
close(r['ahp']['cr'], cr)
rows = r['data']['candidates']
x = [list(c['scores'][k] for k in keys) for c in rows]
mins = [min(col) for col in zip(*x)]
maxs = [max(col) for col in zip(*x)]
norms = [math.sqrt(sum(v*v for v in col)) for col in zip(*x)]
y = [[val/norm*weight for val, norm, weight in zip(row, norms, w)] for row in x]
costs = {0, 5}
pos = [min(col) if j in costs else max(col) for j, col in enumerate(zip(*y))]
neg = [max(col) if j in costs else min(col) for j, col in enumerate(zip(*y))]
for j, k in enumerate(keys):
    close(r['topsis']['columnNorms'][k], norms[j])
    close(r['topsis']['idealPositive'][k], pos[j])
    close(r['topsis']['idealNegative'][k], neg[j])
scores_s, scores_t = {}, {}
for i, c in enumerate(rows):
    sr = next(v for v in r['saw']['rows'] if v['candidateId'] == c['id'])
    tr = next(v for v in r['topsis']['rows'] if v['candidateId'] == c['id'])
    ns = [mins[j]/v if j in costs else v/maxs[j] for j, v in enumerate(x[i])]
    ss = sum(v*weight for v, weight in zip(ns, w))
    dp = math.dist(y[i], pos)
    dn = math.dist(y[i], neg)
    st = dn/(dp+dn)
    for j, k in enumerate(keys):
        close(sr['normalizedScores'][k], ns[j])
        close(sr['weightedScores'][k], ns[j]*w[j])
        close(tr['normalizedScores'][k], x[i][j]/norms[j])
        close(tr['weightedScores'][k], y[i][j])
    close(sr['score'], ss)
    close(tr['distPositive'], dp)
    close(tr['distNegative'], dn)
    close(tr['score'], st)
    scores_s[c['id']] = ss
    scores_t[c['id']] = st
rs = {k:i+1 for i,k in enumerate(sorted(scores_s, key=scores_s.get, reverse=True))}
rt = {k:i+1 for i,k in enumerate(sorted(scores_t, key=scores_t.get, reverse=True))}
m = len(rows)
rho = 1 - 6*sum((rs[k]-rt[k])**2 for k in rs)/(m*(m*m-1))
close(r['comparison']['spearmanRho'], rho)
for row in r['comparison']['rows']:
    assert row['sawRank'] == rs[row['candidate']['id']]
    assert row['topsisRank'] == rt[row['candidate']['id']]
assert list(sorted(scores_t,key=scores_t.get,reverse=True)) == ['L3','L1','L4','L2']
assert list(sorted(scores_s,key=scores_s.get,reverse=True)) == ['L3','L2','L4','L1']
print('PASS: independent AHP weights/CR, SAW R/weighted/scores, TOPSIS R/Y/ideals/distances/scores, ranks, Spearman.')
# Verify the teaching slide SAW correction from original input values.
dani = .35*(82/85) + .25*(70/75) + .25*(65/85) + .15
close(dani, .912156862745098)
print(f'SAW materi, Dani = {dani:.6f}; maksimum contoh TOPSIS = {max(2.9440,1.9627,3.5328):.4f}.')
