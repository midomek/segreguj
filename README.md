# Segreguj — which bin does it go in?

Take a photo of a piece of waste (or type its name) and get the right bin under Poland's five-bin system, plus a warning when the item is one of the classic traps: receipts, greasy pizza boxes, drinking glasses, mirrors, bulbs, milk cartons.

It runs entirely in the browser. The image model (CLIP ViT-B/32, 8-bit, about 15 MB) is downloaded once and cached; **photos never leave the phone**. No account, no server, no tracking.

**Live:** https://midomek.github.io/segreguj/  ·  Arbiter Hacks V1, track "Rethinking Waste"

## Why

Poland moved to one national sorting system in 2017 (Jednolity System Segregacji Odpadów: paper, glass, metals & plastics, bio, mixed). Most people know the colours. They get the edge cases wrong. A receipt in the paper bin, a drinking glass in the glass bin or a Tetra Pak carton with paper contaminates a whole batch of recyclables. Segreguj is built around those edge cases, not around the easy ones.

## How it works

1. **Rules** (`src/rules.js`): 48 items with Polish and English names, search synonyms, the correct bin, a short reason, and a `varies` flag where municipalities differ. When rules differ, the app says so instead of guessing.
2. **Bin from the photo**: CLIP image embedding → a linear probe trained on TrashNet (4 bins: paper, glass, metals & plastics, mixed).
3. **Item from the photo**: the same embedding is compared with precomputed text embeddings of all 48 item descriptions. This lets it name the item and catch bio and special items (batteries, bulbs, medicines) that TrashNet doesn't contain.
4. **Decision**:
   - If the best item match is bio or special waste, or a known trap with a strong match, the item's rule wins.
   - Otherwise the probe picks the bin and the app shows the best item inside that bin.
   - When glass and plastic are close, it says how to tell them apart: weight, temperature, sound.

## How well it works (honest numbers)

Measured on the TrashNet test split (758 photos the probe never saw; 1,769 used for training; seed 42):

| | correct bin | wrong items in recycling bins* |
|---|---|---|
| Linear probe (shipped) | **90.0%** | **9.1%** |
| Zero-shot CLIP (descriptions only) | 68.6% | 21.3% |

\* share of photos sent to a recycling bin that don't belong there; this is the number that matters for contamination.

Per-bin recall:

| Bin | Recall |
|---|---|
| Paper | 95% |
| Metals & plastics | 96% |
| Mixed | 80% |
| Glass | 73% |

The main error is clear glass read as plastic (41 of 150). The app shows the glass/plastic tip for exactly that case.

**Limits:**
- TrashNet photos are single objects on a white background; real photos are harder.
- Bio and special items are matched from text descriptions and have not been measured on photos yet.
- Local rules differ (e.g. bones, ash, candle jars); the app flags those items.

Reproduce:

```bash
cd eval && npm install
node embed.mjs        # embeds TrashNet (dataset-resized) with CLIP -> embeddings.json
node evaluate.mjs     # zero-shot vs probe, writes results.json + probe-weights.json
node text-embeds.mjs  # item description embeddings -> public/item-embeds.json
```

## Run locally

Static site: serve `public/` with anything, e.g. `python -m http.server -d public 8790`, then open http://localhost:8790. Add `?demo=examples/glass.jpg` to run the photo path on a bundled example.

## Credits

- Rules: Rozporządzenie Ministra Środowiska z 29.12.2016 w sprawie szczegółowego sposobu selektywnego zbierania wybranych frakcji odpadów.
- Model: OpenAI CLIP ViT-B/32 (MIT), ONNX by Xenova, run with Transformers.js.
- Data: TrashNet by Gary Thung and Mindy Yang (MIT); the example photos in `public/examples` come from it.

MIT licence.
