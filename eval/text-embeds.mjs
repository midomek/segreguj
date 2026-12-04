// Precompute CLIP text embeddings for every item prompt in src/rules.js -> ../public/item-embeds.json
// (so the browser only has to download the ~15 MB quantized vision model, not the text model).
import fs from 'node:fs';
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';
import { ITEMS } from '../src/rules.js';

const MODEL = 'Xenova/clip-vit-base-patch32';
const tok = await AutoTokenizer.from_pretrained(MODEL);
const text = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'q8' });
const prompts = ITEMS.map((it) => `a photo of ${it.prompt}, waste`);
const { text_embeds } = await text(tok(prompts, { padding: true, truncation: true }));
const D = text_embeds.dims[1]; const out = [];
for (let i = 0; i < prompts.length; i++) { const v = Array.from(text_embeds.data.slice(i * D, (i + 1) * D)); const n = Math.hypot(...v); out.push(v.map((x) => +(x / n).toFixed(5))); }
fs.mkdirSync('../public', { recursive: true });
fs.writeFileSync('../public/item-embeds.json', JSON.stringify({ model: MODEL, prompts, embeds: out }));
console.log('wrote', out.length, 'item embeddings of size', D);
