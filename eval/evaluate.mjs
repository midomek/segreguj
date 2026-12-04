// Measure how well the app sorts real photos into Polish bins (TrashNet, MIT licence).
// TrashNet class -> Polish bin: cardboard, paper -> paper; glass -> glass; metal, plastic -> yellow; trash -> mixed.
// A) zero-shot: CLIP text prompts from src/rules.js (no training on these photos)
// B) linear probe: softmax regression on CLIP image embeddings, trained on a fixed 70% split, tested on the other 30%
// Outputs: accuracy, per-bin recall/precision, confusion matrix, and "contamination" = share of items the app sends to a
// recycling bin (paper/glass/yellow) that do not belong there. Writes results.json (+ probe weights for the browser).
//   node evaluate.mjs [model]
import fs from 'node:fs';
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';
import { ITEMS } from '../src/rules.js';

const MODEL = process.argv[2] || 'Xenova/clip-vit-base-patch32';
const MAP = { cardboard: 'paper', paper: 'paper', glass: 'glass', metal: 'yellow', plastic: 'yellow', trash: 'mixed' };
const BINS = ['paper', 'glass', 'yellow', 'mixed'];
const E = JSON.parse(fs.readFileSync('embeddings.json', 'utf8')).items;
console.log('images', E.length);

// deterministic stratified split (seeded shuffle per class)
let seed = 42; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const test = new Set(), train = [];
for (const c of Object.keys(MAP)) { const xs = E.filter((e) => e.cls === c).map((e) => e.file).sort(); for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } xs.slice(0, Math.round(xs.length * 0.3)).forEach((f) => test.add(f)); }
for (const e of E) if (!test.has(e.file)) train.push(e);
const TEST = E.filter((e) => test.has(e.file));

function report(name, preds) {
  const cm = Object.fromEntries(BINS.map((t) => [t, Object.fromEntries([...BINS, 'bio', 'special'].map((p) => [p, 0]))]));
  let ok = 0; for (const [e, p] of preds) { const t = MAP[e.cls]; cm[t][p] = (cm[t][p] || 0) + 1; if (p === t) ok++; }
  const recall = Object.fromEntries(BINS.map((t) => [t, cm[t][t] / Object.values(cm[t]).reduce((a, b) => a + b, 0)]));
  const sentTo = (b) => BINS.reduce((a, t) => a + (cm[t][b] || 0), 0);
  const precision = Object.fromEntries(BINS.map((b) => [b, sentTo(b) ? cm[b][b] / sentTo(b) : null]));
  const recyc = ['paper', 'glass', 'yellow']; const sent = recyc.reduce((a, b) => a + sentTo(b), 0), wrong = recyc.reduce((a, b) => a + sentTo(b) - cm[b][b], 0);
  const r = { name, n: preds.length, accuracy: ok / preds.length, recall, precision, contamination: wrong / sent, confusion: cm };
  console.log(`\n${name}: accuracy ${(r.accuracy * 100).toFixed(1)}% (n ${r.n}) | contamination of recycling bins ${(r.contamination * 100).toFixed(1)}%`);
  console.log('  recall   ' + BINS.map((b) => `${b} ${(recall[b] * 100).toFixed(0)}%`).join('  '));
  console.log('  precision ' + BINS.map((b) => `${b} ${precision[b] == null ? '-' : (precision[b] * 100).toFixed(0) + '%'}`).join('  '));
  for (const t of BINS) console.log(`  true ${t.padEnd(7)} -> ` + Object.entries(cm[t]).filter(([, v]) => v).map(([p, v]) => `${p} ${v}`).join(', '));
  return r;
}

// A) zero-shot with the item prompts
const tok = await AutoTokenizer.from_pretrained(MODEL);
const text = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'q8' });
const prompts = ITEMS.map((it) => `a photo of ${it.prompt}, waste`);
const { text_embeds } = await text(tok(prompts, { padding: true, truncation: true }));
const D = text_embeds.dims[1]; const T = []; for (let i = 0; i < prompts.length; i++) { const v = Array.from(text_embeds.data.slice(i * D, (i + 1) * D)); const n = Math.hypot(...v); T.push(v.map((x) => x / n)); }
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const zs = TEST.map((e) => { let best = -1, bi = 0; T.forEach((t, i) => { const s = dot(e.emb, t); if (s > best) { best = s; bi = i; } }); return [e, ITEMS[bi].bin]; });
const A = report('A) zero-shot (item prompts, no training)', zs);

// B) linear probe: softmax regression, L2, full-batch gradient descent
const K = BINS.length, F = train[0].emb.length; const W = Array.from({ length: K }, () => new Float64Array(F)), b = new Float64Array(K);
const y = train.map((e) => BINS.indexOf(MAP[e.cls])); const lr = 2.0, lam = 1e-4;
const counts = BINS.map((_, k) => y.filter((v) => v === k).length); const cw = counts.map((c) => train.length / (K * c)); // class weights (trash is rare)
for (let it = 0; it < 400; it++) {
  const gW = Array.from({ length: K }, () => new Float64Array(F)), gb = new Float64Array(K);
  train.forEach((e, i) => { const z = W.map((w, k) => dot(w, e.emb) + b[k]); const m = Math.max(...z); const ex = z.map((v) => Math.exp((v - m) * 10)); const s = ex.reduce((a, c) => a + c, 0);
    for (let k = 0; k < K; k++) { const g = (ex[k] / s - (k === y[i] ? 1 : 0)) * cw[y[i]]; gb[k] += g; for (let f = 0; f < F; f++) gW[k][f] += g * e.emb[f]; } });
  for (let k = 0; k < K; k++) { b[k] -= lr * gb[k] / train.length; for (let f = 0; f < F; f++) W[k][f] -= lr * (gW[k][f] / train.length + lam * W[k][f]); }
}
const probe = TEST.map((e) => { const z = W.map((w, k) => dot(w, e.emb) + b[k]); return [e, BINS[z.indexOf(Math.max(...z))]]; });
const B = report('B) linear probe (trained on 70%, tested on the other 30%)', probe);
fs.writeFileSync('results.json', JSON.stringify({ model: MODEL, split: { train: train.length, test: TEST.length, seed: 42 }, zeroShot: A, probe: B, generatedAt: new Date().toISOString() }, null, 1));
fs.writeFileSync('probe-weights.json', JSON.stringify({ model: MODEL, bins: BINS, scale: 10, W: W.map((w) => Array.from(w, (x) => +x.toFixed(5))), b: Array.from(b) }));
console.log('\nwrote results.json and probe-weights.json');
