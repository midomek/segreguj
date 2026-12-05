"""Choose the image model + probe for Segreguj without touching the test set.
Same 70/30 split as evaluate.mjs (seed 42). Model/probe choice = 5-fold stratified CV on the TRAIN part only;
the test part is scored once, for the chosen setup (and the old baseline for comparison).
  python -I probe.py <emb dir> [--final <feature set> <target> <C>]"""
import json, sys, os, numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
MAP = {'cardboard': 'paper', 'paper': 'paper', 'glass': 'glass', 'metal': 'yellow', 'plastic': 'yellow', 'trash': 'mixed'}
BINS = ['paper', 'glass', 'yellow', 'mixed']; CLS = list(MAP)
D = sys.argv[1]
def load(f):
    d = json.load(open(f, encoding='utf8')); return {it['file']: (it['cls'], np.array(it['emb'], dtype=np.float32)) for it in d['items']}
SETS = {'b32_q8': load(os.path.join(D, '..', '..', 'Users')) if False else None}
files = {'b32_q8': 'C:/Users/fniem/OneDrive/Pulpit/PROJEKTY/segreguj/eval/embeddings.json'}
for n in ('s0_q8', 's0_fp16', 's1_q8', 'dino_q8'):
    p = os.path.join(D, n + '.json')
    if os.path.exists(p): files[n] = p
SETS = {k: load(v) for k, v in files.items()}
# split, replicating the JS LCG exactly
seed = 42
def rnd():
    global seed; seed = (seed * 1664525 + 1013904223) % 2**32; return seed / 2**32
allf = SETS['b32_q8']; test = set()
for c in CLS:
    xs = sorted(f for f, (cc, _) in allf.items() if cc == c)
    for i in range(len(xs) - 1, 0, -1):
        j = int(rnd() * (i + 1)); xs[i], xs[j] = xs[j], xs[i]
    test.update(xs[:round(len(xs) * 0.3)])
train = sorted(f for f in allf if f not in test); testl = sorted(test)
def feats(name, fl):
    parts = name.split('+'); return np.hstack([np.stack([SETS[p][f][1] for f in fl]) for p in parts])
ytr6 = np.array([CLS.index(allf[f][0]) for f in train]); yte6 = np.array([CLS.index(allf[f][0]) for f in testl])
tobin = np.array([BINS.index(MAP[c]) for c in CLS])
def fit(X, y6, target, C):
    y = y6 if target == '6' else tobin[y6]
    return LogisticRegression(C=C, max_iter=3000, class_weight='balanced').fit(X, y)
def binprob(m, X, target):
    P = m.predict_proba(X)
    if target == '4': return P
    Q = np.zeros((len(X), 4))
    for k, c in enumerate(m.classes_): Q[:, tobin[c]] += P[:, k]
    return Q
def metrics(pred, ytrue):
    acc = (pred == ytrue).mean(); rec = [0, 1, 2]; sent = np.isin(pred, rec)
    return acc, ((pred != ytrue) & sent).sum() / max(sent.sum(), 1)
if '--final' in sys.argv:
    i = sys.argv.index('--final'); name, target, C = sys.argv[i + 1], sys.argv[i + 2], float(sys.argv[i + 3])
    m = fit(feats(name, train), ytr6, target, C); Xte = feats(name, testl); pred = binprob(m, Xte, target).argmax(1); yt = tobin[yte6]
    acc, cont = metrics(pred, yt); cm = np.zeros((4, 4), int)
    for t, p in zip(yt, pred): cm[t, p] += 1
    print(f'TEST {name} target={target} C={C}: accuracy {acc*100:.1f}%  contamination {cont*100:.1f}%  n={len(yt)}'); print(cm)
    out = {'features': name.split('+'), 'target': target, 'C': C, 'classes': [CLS[c] if target == '6' else BINS[c] for c in m.classes_],
           'toBin': [MAP[CLS[c]] if target == '6' else BINS[c] for c in m.classes_], 'W': np.round(m.coef_, 5).tolist(), 'b': np.round(m.intercept_, 5).tolist(),
           'test': {'n': int(len(yt)), 'accuracy': float(acc), 'contamination': float(cont), 'confusion': {BINS[t]: {BINS[p]: int(cm[t, p]) for p in range(4)} for t in range(4)},
                    'recall': {BINS[t]: float(cm[t, t] / cm[t].sum()) for t in range(4)}},
           'split': {'train': len(train), 'test': len(testl), 'seed': 42}}
    json.dump(out, open(sys.argv[i + 4], 'w')); print('wrote', sys.argv[i + 4]); sys.exit()
skf = StratifiedKFold(5, shuffle=True, random_state=0); Xs = {}
names = list(SETS) + [a + '+' + b for a in SETS for b in SETS if a < b and 'dino' in b and a != 's0_fp16']
for name in names:
    X = feats(name, train); best = None
    for target in ('4', '6'):
        for C in (1, 3, 10, 30, 100, 300):
            accs, conts = [], []
            for tr, va in skf.split(X, ytr6):
                m = fit(X[tr], ytr6[tr], target, C); pred = binprob(m, X[va], target).argmax(1); a, c = metrics(pred, tobin[ytr6[va]]); accs.append(a); conts.append(c)
            r = (np.mean(accs), np.mean(conts), target, C)
            if best is None or r[0] > best[0]: best = r
    print(f'CV {name:18s} acc {best[0]*100:.1f}%  contamination {best[1]*100:.1f}%  (target {best[2]}, C {best[3]})', flush=True)
