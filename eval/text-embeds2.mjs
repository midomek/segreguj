// CLIP text embeddings of every item prompt (src/rules.js) for the model the browser uses to name items.
//   node text-embeds2.mjs <model> <feature id>   e.g. Xenova/mobileclip_s0 s0_q8
import fs from 'node:fs';
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';
import { ITEMS } from '../src/rules.js';
const [MODEL = 'Xenova/mobileclip_s0', FEATURE = 's0_q8'] = process.argv.slice(2);
const tok = await AutoTokenizer.from_pretrained(MODEL);
const text = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'fp32' }); // offline, so full precision
const prompts = ITEMS.map((it) => `a photo of ${it.prompt}, waste`);
const out = [];
for (const p of prompts) { const { text_embeds } = await text(tok([p], { padding: 'max_length', max_length: 77, truncation: true })); const v = Array.from(text_embeds.data); const n = Math.hypot(...v); out.push(v.map((x) => +(x / n).toFixed(5))); }
fs.writeFileSync('item-embeds-' + FEATURE + '.json', JSON.stringify({ model: MODEL, feature: FEATURE, scale: 100, prompts, embeds: out }));
console.log('wrote', out.length, 'x', out[0].length);
