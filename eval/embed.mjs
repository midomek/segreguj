// Compute CLIP image embeddings for the TrashNet images (same model the browser app uses), saved to embeddings.json.
//   node embed.mjs <path to dataset-resized> [model]
import fs from 'node:fs';
import path from 'node:path';
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage } from '@huggingface/transformers';

const DIR = process.argv[2]; const MODEL = process.argv[3] || 'Xenova/clip-vit-base-patch32';
const OUT = path.resolve('embeddings.json');
const processor = await AutoProcessor.from_pretrained(MODEL);
const vision = await CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'q8' });
const done = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { model: MODEL, items: [] };
const seen = new Set(done.items.map((x) => x.file));
const classes = fs.readdirSync(DIR).filter((d) => fs.statSync(path.join(DIR, d)).isDirectory());
let n = 0; const t0 = Date.now();
for (const cls of classes) {
  for (const f of fs.readdirSync(path.join(DIR, cls)).filter((x) => /\.(jpe?g|png)$/i.test(x))) {
    const file = `${cls}/${f}`; if (seen.has(file)) continue;
    const img = await RawImage.read(path.join(DIR, cls, f));
    const { image_embeds } = await vision(await processor(img));
    const v = Array.from(image_embeds.data); const norm = Math.hypot(...v);
    done.items.push({ file, cls, emb: v.map((x) => +(x / norm).toFixed(5)) });
    if (++n % 100 === 0) { fs.writeFileSync(OUT, JSON.stringify(done)); console.log(`${n} images, ${((Date.now() - t0) / n).toFixed(0)} ms/image`); }
  }
}
fs.writeFileSync(OUT, JSON.stringify(done)); console.log(`done: ${done.items.length} embeddings in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
