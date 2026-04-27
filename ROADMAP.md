# ParetoMol Roadmap

## Shipped

### v0.1-v0.10 (Core)
- SMILES input, RDKit.js WASM parsing, property computation
- Pareto non-dominated sorting across 6 objectives
- 9 analysis views: Pareto scatter, BOILED-Egg, Radar, Scoring, Parallel coords, Similarity matrix, Activity cliffs, Compare, Table & Dominance
- Drug-likeness filters: Lipinski Ro5, Veber, Ghose
- CSV/SDF import/export, Share URL (LZ-String compressed)
- ChEMBL batch fetch by ID
- Dark theme, GitHub Pages auto-deploy

### v0.11-v0.12 (AI + React Migration)
- AI Copilot slide-out panel (BYOK: Gemini, OpenAI, Anthropic)
- React 19 + TypeScript + Vite 6 migration
- Tailwind CSS styling

### v0.13 (Visual Polish)
- Fixed Chart.js rendering issues (Pareto auto-scale, Radar normalization, Similarity centering)
- BOILED-Egg axis labels + threshold lines
- Consistent dark palette across all canvas views
- Zero console errors

### v0.14 (Interaction)
- Empty state hero with Lucide feature cards
- Lipinski threshold annotation lines on Pareto scatter
- Click-to-select molecules on Pareto charts
- Compare tab molecule dropdowns
- Expandable sidebar cards (SMILES copy, full properties)
- Keyboard navigation (arrow keys, Escape)
- Sidebar auto-scroll to selected molecule

### v0.15 (Polish + Features)
- Lead-like drug filter (MW<=450, LogP<=4.5, RotB<=10, HBD<=5, HBA<=8)
- Per-filter color coding (green/yellow/cyan/orange) across Table and Pareto
- FDA Approved Drugs example set (18 molecules)
- JSON export (structured data for downstream analysis)
- BOILED-Egg label collision avoidance
- Cross-view molecule selection (BOILED-Egg, Parallel Coordinates)
- AI Copilot suggestion buttons + canned trade-off/Ro5 queries
- Click similarity matrix cells to compare
- SEO/Open Graph meta tags
- BibTeX citation
- Warm background palette (#121110)
- Underscore-free molecule names

### v0.16 (ADMET + Session)
- ADMET-AI integration: 41 endpoints via Chemprop D-MPNN, hERG/DILI/AMES/ClinTox risk badges
- Atom-level attribution heatmap (per-endpoint gradient visualization)
- Structural alerts: PAINS, Brenk, NIH filters
- Applicability domain check (OOD badge for out-of-distribution molecules)
- Session auto-save / restore (IndexedDB)
- ChEMBL target ID fetch (e.g. CHEMBL203 for EGFR) with pChEMBL values
- Activity Cliffs view with molecule structures
- Property range sliders with mini histograms (DataWarrior-style)
- Box plots and property distributions (Statistics tab)
- Chemical Space Explorer (UMAP/PCA/t-SNE)
- Scaffold analysis (Murcko decomposition)
- Light/dark mode toggle

### v0.17 (Polish + Paper)
- Auto-insights Copilot summary on prediction
- SDF export (Pareto subset or all)
- PubChem link-out per molecule
- Kinase real names and ChEMBL target integration improvements
- Compare verdict bar + delta charts
- Pareto chart expand/collapse panel
- Correlation heatmap (Pearson/Spearman)
- RDKit.js 2025.03 upgrade
- Paper: Digital Discovery resubmission preparation

### v0.18 (ADMET Tier 2 — Personal Space Deploy)
- One-click personal HF Space deploy (AdmetTierModal)
- Three-tier endpoint system: shared → personal → local
- Local ADMET-AI auto-detection on startup (localhost:7860)
- Tier-specific status badges: "Your Space" / "Local · Private"
- Reset-to-shared button
- Sleeping Space UX: tier-specific messages, "Wake & Predict" button
- Safari private mode: all localStorage calls now guarded
- ParetoView: fixed theme subscription for dark/light mode redraws

### v0.19 (UX + Polish + QED)
- Clipboard paste button (TSV/CSV auto-detect + auto-analyze)
- Per-tab PNG export (stitches multi-canvas views into grid)
- PubChem link-out in molecule cards (SwissADME/ADMETlab removed — competitor tools)
- QED* drug-likeness score (Bickerton 2012, ALERTS=0 upper bound) in sidebar + Pareto objectives
- Performance benchmarks: 50 mol 0.69 s → 1,949 mol 9.64 s (near-linear)
- Paper: quantitative load-time data, QED description, corrected bundle size (329 KB / 100 KB gzip)

## Next Up

### Performance
- [ ] Web Worker for RDKit.js analysis (unblock UI on 100+ molecules)
- [x] Virtual scrolling for sidebar with 500+ molecules (shipped in v0.16)

### Features
- [ ] Molecule editor (RDKit.js drawing integration)

### Academic
- [ ] JCIM application note
- [ ] DOI via Zenodo

### Distribution
- [ ] awesome-cheminformatics PR
- [ ] Browser extension (right-click SMILES -> analyze)
- [ ] npm package / PyPI wrapper
