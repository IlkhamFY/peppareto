# ParetoMol Project Status
**Last updated by agent: 2026-04-08 17:30 UTC**

## Current Phase
v0.19.0 released locally (45 commits ahead of origin). QED integration, clipboard paste, PNG export, external link-outs, ADMET Tier 2, and paper polish complete. Push to origin pending.

## Target
Digital Digital Discovery (RSC) Full Paper. Resubmission after editor (Dr. Pierpaolo Morgante) feedback — four questions addressed.

## Paper Status
- `paper/latex/main.tex` — ~4,700 words, zero LaTeX errors
- `paper/latex/esi.tex` — 4 pages, zero errors
- 4 figures (fig1, fig2, fig_cs2_controls, fig_cs3_heatmap)
- 4 tables + 1 feature comparison table
- 53 citations in references.bib
- `paper/cover_letter.md` — updated; title and email corrected
- `paper/chemrxiv_metadata.md` — URL updated to paretomol.com

### Addressed in resubmission (2026-04-08)
- Title aligned: "ParetoMol: A Free Web Application for Multi-Objective Pareto Analysis of Molecular Safety and Pharmacokinetics"
- Email corrected: yabbaroi@mcmaster.ca
- ECFP4 → ECFP4/ECFP6 in §3.2 for consistency
- "case studies" → "demonstrations" in cover letter
- "predominantly" → "exclusively" for quinazoline scaffold description
- "structurally diverse" removed (not verified)
- PI3Kalpha notation fixed to LaTeX math
- Abstract Demo 3 reframed from validation claim to discovery finding
- QED* (Bickerton 2012) added to descriptor set; ALERTS=0 approximation documented
- Bundle size updated to 329 KB / 100 KB gzipped
- Performance benchmarks added: 50 mol 0.69 s, 500 mol 2.42 s, 1000 mol 4.73 s, 1949 mol 9.64 s
- SwissADME + ADMETlab 3.0 link-outs removed (competitor tools; PubChem retained)

## Remaining Before Submission
1. **Rodrigo's final review** — paper needs co-author sign-off (ONLY BLOCKER)
2. Check if NSERC acknowledgment needed (ask Rodrigo)
3. Run RSC submission checker
4. TOC graphic / graphical abstract (human design decision)
5. Zenodo DOI on acceptance (deferred per journal guidance)
6. **git push origin main** — 45+ commits not yet pushed

## ChemRxiv Package (READY — awaiting Rodrigo sign-off)
- `paper/chemrxiv_package/main.pdf` — compiled 2026-04-14, 1.21 MB (tectonic 0.15.0)
- `paper/chemrxiv_package/si.pdf` — 963 KB
- `paper/chemrxiv_package/fda_approved_1949.csv` — 2.1 MB
- `paper/chemrxiv_package/egfr_top50.csv`, `cross_class_admet.json`, `validate_pareto_full.py`, `cs3_statistics.py`, `README.md`

## App Status (v0.19.0)
- Live: paretomol.com (v0.17.1 deployed; v0.19.0 ready to push)
- 14 tabs, ~332 KB bundle (101 KB gzip), 0 TS errors
- HF Space: ilkhamfy-admet-ai-api.hf.space (shared tier)
- ADMET Tier 2: one-click personal HF Space deploy — shipped in v0.18.0
- QED*: Bickerton 2012 asymmetric double-sigmoid, ALERTS=0 approximation

## New in v0.19.0
1. **QED (Drug-likeness)** — Bickerton 2012 implementation in `src/utils/qed.ts`
   - Displayed as QED* (ALERTS=0 upper bound approximation)
   - Shown in compact card, expanded details, Pareto objectives panel
   - Verified against canonical RDKit QED.py parameters
2. **Clipboard Paste** — "Paste" button in sidebar; TSV/CSV auto-analyzed
3. **Per-tab PNG Export** — "PNG ↓" button in Shortlist toolbar; stitches multi-canvas views
4. **External Link-out** — PubChem only (SwissADME/ADMETlab removed; competitor tools)
5. **Benchmarks data** — `benchmarks/` directory with results.json (10→50k molecules)

## New in v0.18.0
- ADMET Tier 2: personal HF Space one-click deploy
  - `src/utils/admetTiers.ts` — tier state, local detect, HF deploy, polling
  - `src/components/AdmetTierModal.tsx` — deploy flow modal
  - `src/utils/admetAI.ts` — delegates to getActiveEndpoint()
  - `src/components/views/ADMETAIView.tsx` — tier badge, Get Unlimited button, Reset to shared
  - `src/App.tsx` — detectLocalServer() on startup
- 8 bugs fixed in Tier 2 implementation (priority inversion, localStorage SecurityError, modal UX, polling abort, etc.)

## Known Issues / Limitations
- QED ALERTS=0: structural alerts are not computed at parse time (performance). Labeled QED* in UI.
- Web Worker for RDKit.js: still on roadmap (too risky for autonomous session)
- Molecule editor: still on roadmap (complex)
- v0.19.0 not yet deployed to paretomol.com (git push pending)
