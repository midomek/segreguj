// Image embeddings for TrashNet with any supported model, computed exactly like the browser does.
//   node embed2.mjs <dataset dir> <model> <dtype> <out.json> [kind=clip|dino]
import fs from 'node:fs'; import path from 'node:path';
import { AutoProcessor, CLIPVisionModelWithProjection, AutoModel, RawImage } from '@huggingface/transformers';
const [DIR, MODEL, DTYPE, OUT, KIND = 'clip'] = process.argv.slice(2);
const processor = await AutoProcessor.from_pretrained(MODEL);
const model = KIND === 'clip' ? await CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: DTYPE }) : await AutoModel.from_pretrained(MODEL, { dtype: DTYPE });
const items = []; const t0 = Date.now(); let n = 0;
for (const cls of fs.readdirSync(DIR).filter((d) => fs.statSync(path.join(DIR, d)).isDirectory()).sort()) for (const f of fs.readdirSync(path.join(DIR, cls)).filter((x) => /.(jpe?g|png)$/i.test(x)).sort()) {
  const img = await RawImage.read(path.join(DIR, cls, f)); const out = await model(await processor(img));
  const v = KIND === 'clip' ? Array.from(out.image_embeds.data) : Array.from((out.pooler_output ?? out.last_hidden_state).data.slice(0, out.last_hidden_state.dims.at(-1))); const nn = Math.hypot(...v);
  items.push({ file: `${cls}/${f}`, cls, emb: v.map((x) => +(x / nn).toFixed(5)) });
  if (++n % 500 === 0) console.log(MODEL, n, `${((Date.now() - t0) / n).toFixed(0)} ms/img`);
}
fs.writeFileSync(OUT, JSON.stringify({ model: MODEL, dtype: DTYPE, items })); console.log('done', MODEL, DTYPE, items.length, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
