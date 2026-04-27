# LinkedIn Launch Post — ParetoMol (DRAFT — needs Ilkham's review)

---

**100% of the top 50 EGFR inhibitors are predicted to trigger AhR activation.**

We found this while building ParetoMol, a free tool for multi-objective analysis of drug safety and pharmacokinetics.

Here's what happened: we loaded 50 top EGFR inhibitors from ChEMBL, ran ADMET predictions across 41 endpoints, and noticed something striking — every single compound shares a predicted liability for aryl hydrocarbon receptor activation, a toxicity pathway linked to immunosuppression and carcinogenesis.

The signal was strong and scaffold-specific: U = 2,150, p = 5.61 × 10⁻¹⁰ vs 50 matched non-EGFR kinase inhibitors (only 50% above the same threshold). Glass's δ = 1.12. Not subtle.

This is exactly the kind of insight that gets buried when you evaluate molecules one property at a time. Multi-objective Pareto analysis lets you see trade-offs across all safety dimensions simultaneously — and flag patterns that individual endpoint tools miss.

**ParetoMol** is open source, runs entirely in your browser (nothing uploaded), and gives you:
→ 14 interactive analysis views
→ 41 ADMET predictions via Chemprop D-MPNN
→ Pareto front identification across any combination of properties
→ Drug-likeness filters (Lipinski, Veber, Ghose, Lead-like)
→ BOILED-Egg permeation model
→ Substructure search, scaffold analysis, activity cliffs
→ Export: SDF, CSV, JSON, shareable URL

Try it: https://paretomol.com
Source: https://github.com/IlkhamFY/molparetolab
Paper in preparation for Digital Discovery (RSC)

Built with Rodrigo A. Vargas-Hernández at McMaster University.

#DrugDiscovery #Cheminformatics #ADMET #OpenSource #CompChem #ParetoAnalysis

---

**Notes for Ilkham:**
- Hook is the EGFR/AhR finding, not the tool itself
- Stats are from the verified CS2 dataset
- "Paper in preparation" is safe language pre-submission
- Consider adding a screenshot of the Pareto view with EGFR data loaded
- Tag Rodrigo when posting
- CORRECTED: changed "68%" to "100%" — 100% of EGFR inhibitors are above the 0.5 AhR threshold; 68% is the "triple-hit" stat (AhR>0.8 AND CYP1A2>0.8 AND DILI>0.9)
