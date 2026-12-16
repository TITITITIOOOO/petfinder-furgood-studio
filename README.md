# FurGood Studio — Zero-Cost Browser AI Fundraising & Adoption Urgency Engine

> Built for the **PetFinder.my — AI Fur Good** Kaggle Competition (`Budget Deployment Award` + `Premium Feature Award` + `Main Track`).
> **License**: MIT (100% open-source for animal shelters and rescuers worldwide).

## Live Demo
- Hosted free (`$0/month`) on GitHub Pages: `https://titititioooo.github.io/petfinder-furgood-studio/`

## Why FurGood Studio?
Small shelters and independent rescuers rarely have the engineering budget to maintain cloud GPUs or pay per-token LLM API bills. **FurGood Studio** solves digital fundraising with **zero recurring server cost**:

1. **Zero-Server Adoption-Urgency Triage (`< 15 KB` JSON Model)** — Runs an interpretable logistic model exported directly from our Kaggle Notebook (`notebooks/train_and_export.py`) in `< 1 ms` inside the browser. Scores every pet's slow-adoption risk (`0–100`) and simulates counterfactual fixes (adding clear photos, expanding story bio, funding sterilization/vaccination).
2. **Browser HD Adoption Poster & Photo Studio (Premium Supporter Feature)** — Pure HTML5 Canvas shelter photo brightness/clarity enhancer + 1080×1350 WhatsApp/Instagram adoption & micro-donation poster generator. Supporters can tip a simulated **RM 10 (~$2.50) PawPledge** to unlock watermark-free keepsake editions.
3. **Shelter Batch Queue & Transparent PawPledge Allocator** — Import any shelter CSV, automatically prioritize pets facing 100+ day stays, allocate verifiable medical micro-funds (`RM 15 / RM 45 / RM 120 / RM 250` with a transparent **90% direct shelter / 10% PetFinder.my rescue pool** split), and export a ready triage plan CSV.

## Repository Layout
```text
├── index.html                  # Zero-dependency static web application
├── styles.css                  # Editorial responsive shelter UI
├── app.js                      # Client-side ML inference, Canvas poster studio & PawPledge ledger
├── model_weights.json          # Compact <15 KB browser model weights
├── notebooks/
│   └── train_and_export.py     # Reproducible 5-fold CV Kaggle training + weight exporter
├── KAGGLE-WRITEUP-DRAFT.md     # 1,200-word Kaggle Writeup aligned to judging rubric
└── LICENSE                     # MIT License
```

## Retraining on Official Kaggle Data
Once `train.csv` from `petfinder-adoption-prediction` is available:
```bash
python3 notebooks/train_and_export.py \
  --train-csv /kaggle/input/petfinder-ai-fur-good/petfinder-adoption-prediction/train/train.csv \
  --out-json model_weights.json
```
