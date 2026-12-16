# FurGood Studio: Zero-Cost Browser AI for Shelter Triage, Photo Upgrades & Transparent PawPledge Fundraising

*(Draft Kaggle Writeup — under 1,500 words, aligned to the PetFinder.my AI Fur Good judging rubric)*

## 1. Problem: Silent Shelter Bottlenecks & Zero-Budget Reality
Across Malaysia and Southeast Asia, animal shelters and independent rescuers operate on razor-thin cash reserves. Every week that an overlooked mixed-breed adult dog or injured senior cat stays unadopted drains clinic, food, and boarding funds. Yet existing "AI for good" fundraising ideas frequently fail after a hackathon ends because they require paid cloud GPUs, commercial LLM API keys, or SaaS hosting bills that volunteer rescuers cannot sustain.

**FurGood Studio** is a 100% open-source, **zero-server-cost** web application (`$0/month` static hosting + `< 15 KB` browser inference payload) engineered specifically for **PetFinder.my**, local shelters, and independent rescuers—targeting the **Main Track**, **Budget Deployment Award**, and **Premium Feature Award**.

## 2. How the System Works (Three Integrated Browser Modules)
1. **Instant Adoption-Urgency & Counterfactual Lift Scorer (`< 1 ms` Client-Side ML)**:
   - Trained in our public Kaggle Notebook (`notebooks/train_and_export.py`) on the official `petfinder-adoption-prediction` schema using 5-fold Stratified Cross-Validation to predict slow-adoption risk (`AdoptionSpeed` in `{3, 4}`, i.e., waiting 30–100+ days).
   - Exported as a compact `< 15 KB` `model_weights.json` loaded directly by `app.js`—zero Python backend, zero cloud inference cost.
   - Instead of outputting an opaque number, FurGood Studio runs live counterfactual "what-if" simulations showing rescuers the exact expected risk drop from actionable upgrades (e.g., uploading 5+ clear photos, expanding a 40-character listing into a 220+ character temperament story, or completing vaccination/sterilization badges).
2. **HTML5 Canvas Photo Enhancer & 1080×1350 Adoption Poster Studio (Premium Feature)**:
   - Dim cage lighting is one of the strongest visual barriers to clicks and donations. Rescuers upload any phone photo locally (never leaving the device), apply instant warmth/contrast/vibrance adjustments, and generate a print-ready **1080×1350** WhatsApp/Instagram adoption & sponsor card with live medical badges and a tailored funding callout.
   - Generates one-click ready-to-paste social fundraising copy with shelter attribution.
3. **Shelter Batch Queue & Transparent PawPledge Micro-Fund Allocator**:
   - Shelters import a CSV of active listings, rank every animal by slow-adoption risk in milliseconds, and match each urgent animal to a concrete, low-friction sponsor milestone:
     - **RM 15 (~$3.50)** Photo & Bio Spotlight
     - **RM 45 (~$10.00)** Starter Medical Pack (Vaccine + Deworming)
     - **RM 120 (~$27.00)** Spay / Neuter Clinic Boost
     - **RM 250 (~$56.00)** Injury Care Micro-Fund

## 3. Monetization, Impact Flow & Simulated Hooks
- **Who Pays**: (a) Everyday pet lovers who tip **RM 10 (~$2.50)** to unlock watermark-free keepsake tribute posters or sponsor a pet's RM 15 spotlight card; (b) community donors and local pet-care brands funding concrete clinic milestones (RM 45–250) tied directly to high-urgency listings.
- **How Money Reaches Shelters**: Every PawPledge carries a transparent **90% direct shelter / 10% PetFinder.my platform rescue pool** allocation. Payout verification ties to observable PetFinder.my profile state updates (e.g., `Vaccinated` / `Sterilized` clinic badge transition or photo count update), preventing bot inflation or ghost campaigns.
- **Simulated vs. Implemented Hooks**: All ML scoring, CSV batch triage, HTML5 Canvas photo enhancement, and 1080×1350 PNG generation are **100% live and functional** in the deployed app. Payment checkout (`PawPledge` supporter unlock and milestone pledge buttons) is clearly labeled as a **client-side simulation** ready to bind to Malaysian FPX / DuitNow QR / Stripe Checkout webhooks in production.

## 4. Model Validation & Deployment Readiness
- Reproducible 5-fold Stratified Cross-Validation pipeline in `notebooks/train_and_export.py` evaluates both ROC-AUC and PR-AUC on slow-adoption prediction while preserving human-interpretable monotonic weights so shelters understand *why* a pet is flagged urgent.
- Deployed continuously on static GitHub Pages (`$0/month`, offline-capable, mobile-responsive across 390px–1920px viewports) under the **MIT License**.
