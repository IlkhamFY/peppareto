# Twitter/X Thread — ParetoMol Launch (DRAFT — needs Ilkham's review)

---

**Tweet 1 (Hook)**

100% of top-50 EGFR inhibitors are predicted to trigger AhR activation — a toxicity pathway linked to immunosuppression.

We found this by analyzing 50 top compounds across 41 ADMET endpoints simultaneously.

Here's the tool that made it possible 🧵

---

**Tweet 2 (The problem)**

In drug discovery, we optimize one property at a time: potency, then solubility, then toxicity.

But molecules don't work that way. Every change creates trade-offs across dozens of dimensions.

You need to see all the trade-offs at once. That's Pareto analysis.

---

**Tweet 3 (The tool)**

ParetoMol: free, open-source, 100% in your browser.

Paste SMILES or upload SDF → get Pareto-optimal compounds across any combination of properties.

14 views. 41 ADMET predictions. Drug-likeness filters. Scaffold analysis. Activity cliffs.

No install. No data upload. No account.

🔗 https://paretomol.com

---

**Tweet 4 (The EGFR finding)**

Back to those EGFR inhibitors:

We loaded 50 top-activity compounds + 50 matched non-EGFR kinase controls.

AhR activation: 100% (EGFR) vs 50% (controls)
p = 5.61 × 10⁻¹⁰, Glass's δ = 1.12

The structural features that make good EGFR inhibitors may inherently activate AhR.

[screenshot: CS2 ADMET comparison view]

---

**Tweet 5 (FDA case study)**

We also ran 1,949 FDA-approved drugs through ParetoMol.

Only 50 (2.6%) are Pareto-optimal across all computed properties. But when you add ADMET predictions as objectives → 181 compounds become optimal (3.6× expansion).

131 drugs "rescued" by safety properties the basic descriptors miss.

[screenshot: Pareto view with FDA data]

---

**Tweet 6 (Technical pride)**

Under the hood:
- RDKit.js (WebAssembly) — all chemistry runs client-side
- Chemprop D-MPNN for ADMET (41 TDC endpoints)
- React + TypeScript, ~330 KB initial bundle
- UMAP/PCA/t-SNE for chemical space
- Tanimoto similarity, Murcko scaffolds
- Works on mobile

Your molecules never leave the browser. Ever.

---

**Tweet 7 (CTA)**

Try ParetoMol: https://paretomol.com
Source code: https://github.com/IlkhamFY/molparetolab
Paper in preparation (Digital Discovery, RSC)

Built with @RodrigoVH at McMaster.

If you work in drug discovery, I'd love to hear what you think.

---

**Notes for Ilkham:**
- Find Rodrigo's Twitter handle and replace @RodrigoVH
- Attach screenshots to tweets 4, 5 (I can generate these)
- Tweet 1 can be standalone if thread engagement is low
- Consider posting mid-week morning (Tue/Wed 9-10 AM EST) for max reach
- Thread can be trimmed to 5 tweets by merging 5+6
