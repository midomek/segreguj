# Segreguj — which bin does it go in?

Take a photo of a piece of waste (or type its name) and get the right bin under Poland's five-bin system, plus a warning when the item is one of the classic traps: receipts, greasy pizza boxes, drinking glasses, mirrors, bulbs, milk cartons.

It runs entirely in the browser. Two small image models (DINOv2-small 8-bit for the bin, MobileCLIP-S0 for naming the item; about 47 MB together) are downloaded once and cached; **photos never leave the phone**. No account, no server, no tracking.

**Live:** https://midomek.github.io/segreguj/  ·  Arbiter Hacks V1, track "Rethinking Waste"

## Why

Poland moved to one national sorting system in 2017 (Jednolity System Segregacji Odpadów: paper, glass, metals & plastics, bio, mixed). Most people know the colours. They get the edge cases wrong. A receipt in the paper bin, a drinking glass in the glass bin or a Tetra Pak carton with paper contaminates a whole batch of recyclables. Segreguj is built around those edge cases, not around the easy ones.

## How it works

1. **Rules** (`src/rules.js`): 48 items with Polish and English names, search synonyms, the correct bin, a short reason, and a `varies` flag where municipalities differ. When rules differ, the app says so instead of guessing.
2. **Bin from the photo:** DINOv2-small image features feed a logistic-regression probe trained on TrashNet. The probe predicts 6 TrashNet classes, which are summed into 4 bins: paper, glass, metals & plastics, mixed.
3. **Item from the photo:** a MobileCLIP-S0 image embedding is compared with precomputed text embeddings of all 48 item descriptions. This names the item and catches bio and special waste (batteries, bulbs, medicines) that TrashNet does not contain.
4. **Decision:**
   - If the best item match is bio or special waste, or a known trap with a strong match, the item's rule wins.
   - Otherwise the probe picks the bin.
   - When glass and plastic are close, the app explains how to tell them apart.

## How well it works (honest numbers)

TrashNet test split: 758 photos never used for training or for choosing the model; 1,769 used for training; seed 42. The model and its settings were chosen by 5-fold cross-validation on the training photos only. The test split was then scored once.

| | correct bin | wrong items in recycling bins* | download |
|---|---|---|---|
| **DINOv2-small + probe (shipped)** | **94.5%** | **4.1%** | 24 MB (+23 MB item model) |
| CLIP ViT-B/32 + probe (first version) | 90.0% | 9.1% | 88 MB |
| CLIP ViT-B/32, descriptions only (no training) | 68.6% | 21.3% | 88 MB |

\* Share of photos sent to a recycling bin that don't belong there. This is the number that matters for contamination.

The main remaining error is clear glass read as plastic (11 of 150, down from 41). The app shows the glass/plastic tip in that case.

**Note on models:** the 8-bit MobileCLIP-S0 *vision* model is broken: on a 48-photo sample it matched 7 of 48 against 30–32 for fp16 or fp32. The app therefore uses its fp16 version.

**Limits:**
- TrashNet photos show single objects on a white background, so real photos are harder. The app tells you that better photos (one item, plain background, good light) give higher confidence.
- Bio and special items are matched from text descriptions and are not yet measured on photos.
- Local rules differ; the app flags those items.

**Reproduce:**

```bash
cd eval && npm install
node embed2.mjs <dataset-resized> onnx-community/dinov2-small q8 dino_q8.json dino   # image features
python -I probe.py <dir with dino_q8.json>                                         # cross-validation on train only
python -I probe.py <dir> --final dino_q8 6 100 final_dino.json                     # one-time test score + weights
node text-embeds2.mjs Xenova/mobileclip_s0 s0_fp16                                  # item description embeddings
```

## Run locally

Static site: serve `public/` with anything, e.g. `python -m http.server -d public 8790`, then open http://localhost:8790. Add `?demo=examples/glass.jpg` to run the photo path on a bundled example.

## Credits

- Rules: Rozporządzenie Ministra Środowiska z 29.12.2016 w sprawie szczegółowego sposobu selektywnego zbierania wybranych frakcji odpadów.
- Models: DINOv2-small (Meta, Apache-2.0), ONNX by onnx-community; MobileCLIP-S0 (Apple), ONNX by Xenova; CLIP ViT-B/32 (MIT) for the earlier version. All run with Transformers.js.
- Data: TrashNet by Gary Thung and Mindy Yang (MIT); the example photos in `public/examples` come from it.

MIT licence.
