# Branch Review: `feat/livedesign-inspired-features`

**Reviewer:** Jarvis (subagent)  
**Date:** 2026-04-02  
**Commit:** `e156df9`  
**Branch:** `origin/feat/livedesign-inspired-features`  
**Diff size:** +1548 / -101 lines across 16 files

---

## Executive Summary

Seven distinct features shipped in one commit. Three are solid and should merge. Two need targeted fixes before merging. Two have fundamental scientific/correctness problems and should be rejected or radically reworked.

| Feature | Verdict |
|---|---|
| Sigmoid MPO desirability | ⚠️ MERGE WITH FIXES |
| QED Score (Bickerton 2012) | ⚠️ MERGE WITH FIXES |
| Formula / computed columns | ✅ MERGE |
| Session persistence (IndexedDB) | ✅ MERGE |
| MMP Analysis | ❌ REJECT |
| Series tagging (Murcko scaffold) | ❌ REJECT |
| QED badges + Series coloring in UI | ⚠️ MERGE WITH FIXES (depends on QED fix) |

---

## File-by-file Review

---

### `src/utils/qed.ts` — QED Implementation

#### Verdict: ⚠️ MERGE WITH FIXES

**What it does:** Implements Bickerton et al. 2012 QED using the Asymmetric Double Sigmoid (ADS) function. Claims to use published ADS parameters.

#### Bug 1 (CRITICAL): Wrong ALERTS parameters

Comparing against the canonical RDKit `QED.py` implementation (the reference implementation by the original authors):

**RDKit (correct):**
```python
'ALERTS': ADSparameter(A=0.010000000, B=1199.094025, C=-0.09002883, D=0.000000001, E=0.185904477, F=0.875193782, DMAX=417.7253140)
```

**This implementation:**
```typescript
ALERTS: [0.01, 199.1127630, 2.000000000, 2.000000000, 1.000000000, 1.000000000, 199.1127630],
```

The `B` parameter is off by ~6× (199 vs 1199), and `C`, `D`, `E`, `F`, `DMAX` are all wrong. This makes the ALERTS desirability function produce completely incorrect values. Since ALERTS has the highest weight (0.95), this is a significant numerical error. QED values for compounds with structural alerts will be systematically wrong.

#### Bug 2 (MODERATE): Wrong PSA B parameter

**RDKit (correct):**  `B=125.2232657`

**This implementation:** `B: 125.2325024`

Small difference (~0.01%), probably a transcription typo. Negligible in practice but sloppy.

#### Bug 3 (MODERATE): Wrong HBD weight

**RDKit `WEIGHT_MEAN`:** `HBD = 0.61`

**This implementation:**
```typescript
HBD: 0.59,
```

The paper/RDKit define WEIGHT_MEAN as `(0.66, 0.46, 0.05, 0.61, 0.06, 0.65, 0.48, 0.95)`. The HBD weight here is 0.59 instead of 0.61, and ROTB is 0.65 (correct), but HBD is wrong. Could be from an older draft of the paper.

#### Bug 4 (DESIGN): ALERTS always = 0

The code hardcodes `ALERTS: 0` when calling `computeQED`:
```typescript
ALERTS: 0, // structural alerts count - default 0 (no PAINS check for performance)
```

This means QED is computed as if no molecule ever has structural alerts, which inflates QED scores across the board. The comment says "for performance" but this is scientifically misleading — reporting QED without ALERTS is not the Bickerton QED. Either implement ALERTS counting (RDKit.js does expose substructure matching) or prominently label the score as "QED (approx., no PAINS)" so users know what they're seeing.

#### Bug 5 (MINOR): ADS formula precedence

The formula:
```typescript
A + (B / (1 + Math.exp(...)) * (1 - 1 / (1 + Math.exp(...))))
```

Due to JavaScript's left-to-right operator precedence, this parses as `A + ((B / sigmoid1) * (1 - sigmoid2))`, i.e., divides B by the first sigmoid. But the correct formula is `A + B * (1/sigmoid1) * (1 - 1/sigmoid2)`. Let's verify: the RDKit version computes:

```python
exp1 = 1 + math.exp(-1 * (x - p.C + p.D / 2) / p.E)
exp2 = 1 + math.exp(-1 * (x - p.C - p.D / 2) / p.F)
dx = p.A + p.B / exp1 * (1 - 1 / exp2)
```

This is `A + (B/exp1) * (1 - 1/exp2)`. The TypeScript parses the same way due to left-to-right `*` and `/`. So actually **Bug 5 is NOT a bug** — the operator precedence is identical to RDKit. ✓

#### Fixes needed:
1. Fix ALERTS parameters: `[0.01, 1199.094025, -0.09002883, 0.000000001, 0.185904477, 0.875193782, 417.7253140]`
2. Fix PSA B: `125.2232657`
3. Fix HBD weight: `0.61`
4. Either implement structural alerts counting or clearly document that ALERTS=0 is an approximation

---

### `src/utils/mpo.ts` — Sigmoid Desirability Functions

#### Verdict: ⚠️ MERGE WITH FIXES

**What it does:** Implements sigmoid and double-sigmoid desirability functions for MPO scoring. Replaces the piecewise-linear trapezoid with a smooth sigmoid curve.

#### Analysis of `getRate()`:

```typescript
const GOOD_Y = 0.9;
// ...
const logit = Math.log(GOOD_Y / (1 - GOOD_Y)); // ln(9) ~ 2.197
return (2 * logit) / (good - bad);
```

The intent: find a rate `k` such that `sigmoid(good, center, k) = 0.9`. The standard sigmoid: `1/(1+exp(-k*(x-c))) = 0.9` → `k*(good-center) = ln(9)` → `k = ln(9)/(good-center)`. The center is `(good+bad)/2`, so `good-center = (good-bad)/2`, giving `k = ln(9)/((good-bad)/2) = 2*ln(9)/(good-bad)`. **This is mathematically correct.** ✓

#### Analysis of right descending sigmoid in `doubleSigmoidDesirability()`:

```typescript
const rate2 = getRate(acceptMax, idealMax); // note: reversed for decreasing
const center2 = getCenter(acceptMax, idealMax);
```

For the right sigmoid to be *descending*, we want it high in the ideal zone and low in the accept zone. So `good=idealMax`, `bad=acceptMax`. But here `good=acceptMax` and `bad=idealMax` — **the arguments are reversed**.

`getRate(acceptMax, idealMax)` = `2*ln(9)/(acceptMax-idealMax)`. If `acceptMax > idealMax` (which is always true for a proper profile), this gives a **positive** rate. A positive rate means the sigmoid is still ascending at `center2`, but we want it to descend. 

The effect: `getCenter(acceptMax, idealMax) = (acceptMax+idealMax)/2` ✓ (center is correct either way).

Let me work through a concrete example: MW profile with `acceptMin=160, idealMin=250, idealMax=400, acceptMax=500`.

Right sigmoid: `getRate(500, 400) = 2*ln(9)/(500-400) = 4.394/100 = 0.044`. Center = 450.

`sigmoid(x, 450, 0.044)` — at x=400 → `sigmoid = 1/(1+exp(-0.044*(400-450))) = 1/(1+exp(2.197)) = 1/10 = 0.1`. At x=500 → `0.9`.

So the right sigmoid goes from 0.1 at idealMax to 0.9 at acceptMax — this is ascending, **not descending**. For the double sigmoid to form an inverted-U shape, the second sigmoid should descend from 1 at idealMax to ~0 at acceptMax. The correct call should be `getRate(idealMax, acceptMax)` which gives a **negative** rate.

**This is a real bug.** The double sigmoid will produce values near `sA * sB ≈ sA * 0.9` everywhere in the ideal zone (since sB at idealMax is 0.1 not 0.9), making the desirability curve look like a rising sigmoid that never reaches 1, rather than a proper inverted-U.

**Visual effect:** The sigmoid curve in MPOView will look like an S-curve going from low to high, not a bell/trapezoid shape. If users only see monotone-increasing sigmoid for properties that should have a bilateral range (like MW, LogP), the scores will be misleading for compounds with high values.

#### Fixes needed:
1. Fix `doubleSigmoidDesirability`: swap arguments for the descending sigmoid:
   ```typescript
   const rate2 = getRate(idealMax, acceptMax); // descending: good=idealMax, bad=acceptMax  
   ```

#### Positive notes:
- The visual toggle in MPOView (Linear/Sigmoid) is a genuinely useful feature.
- The SVG curve rendering samples 50 points for smooth display — clean.
- The geometric mean with 0.01 floor is retained — consistent with existing behavior.

---

### `src/utils/formula.ts` — Expression Parser

#### Verdict: ✅ MERGE

**What it does:** Recursive descent parser for computed columns. No eval(). Supports arithmetic, power, standard math functions, and if() with comparisons.

#### Security Analysis:

No `eval()`, `new Function()`, or dynamic code execution. The parser is purely interpretive — it builds a closure tree that only calls Math.* functions. **No injection risk.** ✓

Property names are used as dictionary keys to look up values from `vars`, not as code. Unknown property names return 0 (via `vars[name] ?? 0`). This is safe.

The `preprocessComparisons()` function converts `>=`, `<=`, `==`, `>`, `<` into `__gt(a,b)` etc., but these internal functions are never actually registered! The parser's `parseFunctionCall` switch doesn't have cases for `__gt`, `__lt`, etc. This means **any expression with `>` or `<` will throw "Unknown function: __gt()" at parse time**.

However, `validateFormula` will catch this and show an error, so the user-facing experience is: you get an error message when trying to use comparisons in `if()`. The comparison preprocessing generates function calls that the parser doesn't support. It's broken, but safely broken (fails loudly, not silently). The `if()` function currently only checks `cond !== 0` — meaningful if you manually compute a numeric comparison (e.g., `if(LogP, 1, 0)` works as "LogP is nonzero"), but `if(LogP > 5, 1, 0)` will throw.

#### Edge cases tested mentally:

- `LogP - log(MW)`: ✓ Parses correctly: `parseMulDiv → parsePower → parseUnary → parseAtom`. 
- `MW / 0`: ✓ Returns 0 (division-by-zero protection in parseMulDiv).
- `-LogP`: ✓ Parsed as unary minus via `parseUnary`.
- `log(-1)`: ✓ Returns 0 (guard in log function).
- `sqrt(-1)`: ✓ Returns 0 (guard in sqrt).
- `MW ^ 2`: ✓ Power operator handled via `parsePower`.
- `min(LogP, 5)`: ✓ Two-argument min/max supported.
- `(LogP + HBD) * 2`: ✓ Parenthesized expressions supported.
- `logMW`: ✓ Parsed as identifier "logMW" (not `log(MW)`). Returns `vars["logMW"] ?? 0`. Expected behavior.
- `1e5`: ❌ Scientific notation not supported. `1e5` is tokenized as `1`, then `e5` (identifier). Returns `vars["e5"] ?? 0 = 0`. Silently wrong for scientific notation literals.
- Empty string `""`: ✓ Caught by `validateFormula`.
- `2^3^2`: Power is NOT right-associative (parsePower doesn't loop), so `2^3^2 = (2^3)^2 = 64` not `2^(3^2) = 512`. Minor quirk but acceptable.

#### `parsePower` uses `parseUnary` for exponent, which is good (prevents `-2^3` ambiguity). ✓

#### `getFormulaVars()`: strips comparison operators before tokenizing and excludes built-in function names. Correct. ✓

#### `validateFormula()`: test-runs the formula with all vars=1. Might miss `NaN` cases (e.g., `log(0)` would be caught by the floor to 0, but `0/0` → `d===0` so returns 0). Generally safe.

#### Fixes needed (non-blocking):
1. **Comparisons in `if()` are broken**: either implement the `__gt/__lt/__gte/__lte/__eq` functions in `parseFunctionCall`, or remove the preprocessing entirely and document that `if()` only works with numeric conditions. Since it fails with a clear error message, it's safe but misleading.
2. Scientific notation literals (`1e-3`) unsupported — add to tokenizer if needed.

These are quality-of-life issues, not bugs that break things. The core is sound.

---

### `src/utils/session.ts` — IndexedDB Session Persistence

#### Verdict: ✅ MERGE

**What it does:** Uses the `idb` library (a lightweight IndexedDB wrapper) to auto-save session state and restore it on reload.

#### Security analysis:
- Data stored is the user's own molecule data in their own browser's IndexedDB. No cross-origin risk, no data leaks to external services.
- No sensitive data (fingerprints are bit-strings of RDKit Morgan fingerprints, not identifiable info).
- The `SerializedMolecule` type correctly strips `fpPacked` (Uint32Array, not JSON-serializable) and `svg` (can be regenerated) before storage. ✓

#### Code quality:
- All async functions have try/catch with graceful fallback. ✓
- `AUTO_SESSION_ID = '__autosave__'` sentinel cleanly separates auto-save from named sessions. ✓
- `formatSessionTime()` is clean and correct. ✓
- The DB schema is minimal and appropriate.

#### Concerns:
1. **Storage quota**: No error handling for `QuotaExceededError`. For large molecule sets, IndexedDB can hit browser storage limits. The `catch` in `saveSession` logs a warning but the user gets no feedback. Should surface a toast or degraded-mode indicator.
2. **No compression**: Each molecule stores the full fingerprint string (2048 chars of '0'/'1'). For 100 molecules that's ~200KB just for fingerprints. For 1000 molecules with custom props this could get large.
3. **listSessions()** isn't used anywhere in the current UI — the named session saving feature is implemented but no UI exists to list/restore named sessions. Dead code for now, not a bug.

#### App.tsx integration:
- The restore flow correctly reconstructs `fpPacked` via `packFingerprint(sm.fingerprint)`. ✓
- Auto-save fires 2 seconds after any state change — appropriate debounce. ✓
- The "Resume session?" toast only shows when `molecules.length === 0`. Prevents false positives when user already has data loaded. ✓
- Session restore doesn't re-run `parseAndAnalyze` — molecules are restored from JSON without SVG re-rendering. SVG is set to `''` which means molecule cards will show blank until the SVG is lazily generated. This is the existing getMolSvg pattern. ✓

**One subtle bug**: The `dismissSession` callback calls `clearAutoSession()`. This permanently deletes the auto-save. If the user clicks Dismiss and then reloads, their session is gone. They might expect "dismiss" to mean "don't show this toast now" not "delete my session forever". Consider renaming or adding a "Don't ask again" note.

---

### `src/utils/mmp.ts` — Matched Molecular Pair Analysis

#### Verdict: ❌ REJECT

**This is fundamentally broken as a scientific feature.** Here's why:

#### The core problem: SMILES string ≠ molecular structure

The fallback (which is the primary code path since `RDKit.get_mcs` almost certainly doesn't exist in RDKit.js) is:

```typescript
const common = longestCommonSubstring(s1, s2);
if (common.length >= Math.min(s1.length, s2.length) * 0.4) {
  const diff1 = s1.replace(common, '*');
  // ...
}
```

This is comparing SMILES **strings**, not molecular graphs. SMILES is a linear notation with multiple valid representations for the same molecule. Consider:

- Aspirin: `CC(=O)Oc1ccccc1C(=O)O` 
- Salicylic acid: `OC(=O)c1ccccc1O`

The longest common substring of SMILES might be `C(=O)` or `ccccc1`, which is chemically meaningless — it's a substring of the linear notation, not a subgraph of the molecular graph.

Two molecules can share the same benzene ring but have completely different SMILES representations due to canonical SMILES algorithm choices, ring-opening order, stereo notation, etc. Even the same molecule can have different canonical SMILES from different RDKit.js calls under different conditions.

**Concrete failure case:**
- Imatinib: `CC1=C(C=C(C=C1)NC(=O)c2ccc(...)` 
- Nilotinib: `CC1=C(C=C(C=C1)NC(=O)c2cc(cc(...)`

The common substring might pick up `CC1=C(C=C(C=C1)NC(=O)c2` as the "core" and `cc(C(F)(F)F)` vs `cc(...)` as the "R-groups". This looks convincing but is a coincidence of the SMILES representation. Change the RDKit canonicalization and the common substring changes.

**What actual MMP analysis requires:**
1. Fragment each molecule using Hussain-Rea fragmentation (1-cut and 2-cut schemes)
2. Match fragments to identify pairs with the same attachment point SMILES (core) and differing substituents (R-groups)
3. Index the pairs in a database for efficient lookup

This cannot be done with string matching. It requires full substructure operations. RDKit.js does have `get_substruct_match` but implementing proper MMP fragmentation is ~500 lines of chemistry code, not a weekend feature.

#### The `get_mcs` path:

```typescript
const getMCS = RDKit.get_mcs as ((m1: unknown, m2: unknown) => string) | undefined;
if (typeof getMCS === 'function') {
  const mcsSmarts = getMCS(mol1, mol2);
  // ...
}
```

RDKit.js's published API does NOT include a `get_mcs` function. This will always be `undefined`. The entire primary path silently falls back to SMILES substring matching 100% of the time.

Even if MCS were available, the current code uses MCS SMARTS as the "core" but then reports `mol1.get_smiles()` and `mol2.get_smiles()` as the "from" and "to" — that's the full molecule SMILES, not the R-group fragments. The fragment extraction after MCS is missing entirely.

#### The "deltas" are the only useful part

The property delta calculation (`m2.props[k] - m1.props[k]`) is correct and useful. But you could get this from the existing Activity Cliffs analysis — it already pairs similar molecules and shows property differences. MMP deltas without correct R-group identification provide no additional medicinal chemistry insight over activity cliffs.

#### UI issues:
- Shows "core: (shared core)" for all pairs when MCS fails (which is always). Users see this string and think it means something.
- The `from`/`to` fields either show full SMILES or a nonsensical SMILES substring — neither is an R-group.
- The summary stats (avg delta) are computed correctly but are more cleanly shown in the Activity Cliffs view.

#### What to do:
- **Option A:** Remove MMP subtab entirely. Activity Cliffs already shows similar molecule pairs with property deltas.
- **Option B:** Rename to "Structural Similarity Browser" (which is what it actually is), make it clear it's showing Tanimoto-similar pairs with property changes, not true MMPs. Remove the pretense of identifying R-groups.
- **Option C:** Implement real MMP using RDKit.js fragmentation (BRICS or atom-mapped 1-cut fragmentation). This is several hundred lines of serious chemistry code and should be a separate PR.

---

### `src/utils/chem.ts` — `assignSeries()` (Murcko scaffold grouping)

#### Verdict: ❌ REJECT

**What it claims to do:** Group molecules by Murcko scaffold.

**What it actually does:** Groups molecules by a coarse descriptor tuple: `rings_${numRings}_arom_${numAromaticRings}_atoms_${roundedHeavyAtomCount}`.

```typescript
scaffoldSmiles = `rings_${numRings}_arom_${desc.NumAromaticRings || 0}_atoms_${Math.round((desc.NumHeavyAtoms || 0) / 5) * 5}`;
```

This is NOT Murcko scaffold grouping. This groups molecules by their ring count, aromatic ring count, and heavy atom count (rounded to nearest 5). Two completely different scaffolds with the same ring counts will be placed in the same "series." Two identical scaffolds with one extra heavy atom in a side chain could be in different series.

**Example failure:** 
- Aspirin (1 aromatic ring, ~13 atoms) → `rings_1_arom_1_atoms_15`
- Salicylic acid (1 aromatic ring, ~11 atoms) → `rings_1_arom_1_atoms_10`

These share a benzene scaffold but land in different series. Meanwhile:
- Chlorobenzene (1 aromatic ring, ~7 atoms) → `rings_1_arom_1_atoms_5`
- Fluorobenzene (1 aromatic ring, ~7 atoms) → `rings_1_arom_1_atoms_5`

These share a series, which is by accident correct, but also:
- Any monosubstituted benzene with ~7 heavy atoms would be in the same series regardless of substituent.

The comment at the top of the function says "Molecules sharing the same scaffold belong to the same series" — this is false. The implementation shares a series if the molecules have similar gross properties, not the same scaffold.

**What proper Murcko scaffold grouping requires:**
```python
# Python (not available in browser)
from rdkit.Chem.Scaffolds import MurckoScaffold
scaffold = MurckoScaffold.GetScaffoldForMol(mol)
scaffold_smiles = Chem.MolToSmiles(scaffold)
```

In RDKit.js, the `get_scaffold_sss_smiles()` method (or similar) may or may not be available. The code doesn't use it — likely because the developer couldn't find the right API.

The code even admits it's a hack: the ringQ substructure match is done but its result is **never actually used**:
```typescript
const matches = JSON.parse(matchStr);
if (matches.length > 0) {
  // Use ... as scaffold identifier
  // Simplified: use the number of rings and aromatic rings as a grouping key
  scaffoldSmiles = `rings_...`; // not using matches at all!
}
```

#### Downstream issues:
- Sidebar "Series" filter shows misleading groups.
- ChemSpace view colors by "series" but the series assignment is wrong.
- Molecule cards show Series A/B/C badges with no chemical meaning.

**A falsely scientific feature is worse than no feature.** A medicinal chemist will trust "Series A" means same scaffold family and make decisions accordingly.

#### What to do:
- **Option A:** Remove until proper Murcko scaffold via RDKit.js is available.
- **Option B:** Rename to "Structural Class" and be explicit that grouping is by `(ring_count, arom_ring_count, approx_size)` — a rough similarity bucket, not a scaffold. Remove the word "Murcko" entirely from code and docs.
- **Option C:** Check if RDKit.js exposes `get_scaffold_sss_smiles()` and use it properly.

---

### `src/App.tsx` — Integration Changes

#### Verdict: ⚠️ (depends on fixes to features above)

#### Performance concern: `parseFormula` called in `useMemo` per molecule

```typescript
const moleculesWithFormulas = useMemo(() => {
  if (formulaColumns.length === 0) return molecules;
  return molecules.map(m => {
    // ...
    for (const fc of formulaColumns) {
      const fn = parseFormula(fc.expr); // ← Re-parses every render!
      newCustom[fc.name] = fn(vars);
    }
  });
}, [molecules, formulaColumns]);
```

`parseFormula` is not free — it tokenizes and builds a closure tree. For 3 formula columns and 1000 molecules, this runs `parseFormula` 3000 times on every molecule state change. Should pre-parse formulas once:

```typescript
const parsedFormulas = useMemo(() => 
  formulaColumns.map(fc => ({ ...fc, fn: parseFormula(fc.expr) })),
[formulaColumns]);
```

Then `moleculesWithFormulas` uses `parsedFormulas` (which only changes when formulaColumns change, not when molecules change).

#### Substructure filter indices — subtle correctness issue

```typescript
const indices = filterBySubstructure(molecules, substructureFilter); // returns indices into `molecules`
const molSet = new Set(indices);
result = result.filter((_, i) => molSet.has(i));  // `result` is `moleculesWithFormulas`
```

`result` here is `moleculesWithFormulas` which has the same length and ordering as `molecules` (since it's a `.map()`). The index `i` in `result.filter(_, i)` matches the index into `molecules`. **This is correct** as long as `moleculesWithFormulas` preserves order, which it does. ✓

#### Hook ordering:

All hooks are declared before any early returns. No conditional hook calls. React hooks rules are not violated. ✓

#### `restoreSession` types:

```typescript
props: sm.props as unknown as import('./utils/types').MolProps,
```

The double-cast suggests `sm.props` is `Record<string, number>` from JSON but needs to be `MolProps`. This works at runtime (JS is duck-typed) but the `as unknown as` is a TypeScript smell. The `SerializedMolecule.props` type should be `MolProps` instead of `Record<string, number>` to avoid this.

---

### `src/components/views/MPOView.tsx`

#### Verdict: ✅ (assuming mpo.ts sigmoid bug is fixed)

The Linear/Sigmoid toggle is well-implemented. State is local, doesn't affect global state. The visual toggle UI is clean. The curve rendering correctly samples 50 points for smooth sigmoid display. The existing geometric mean and color coding are unchanged.

**One note:** The MPO score with sigmoid will produce numerically different values than linear — a compound that scores 0.6 linear might score 0.7 sigmoid (since sigmoid is smoother near the boundaries). Users should be warned that switching curve types changes their scores.

---

### `src/components/views/TableView.tsx`

#### Verdict: ✅ MERGE

The computed column UI is well done:
- Add column modal with live validation feedback ✓
- Preview value for first molecule ✓  
- Click-to-insert variable buttons ✓
- Remove column via ✕ on header ✓
- Formula columns visually distinguished from regular custom props ✓

The Series column only appears when molecules have series data — conditional column is correct. ✓

**Minor issue:** The modal has no keyboard shortcut (Enter to confirm) — minor UX gap.

---

### `src/components/views/ActivityCliffsView.tsx`

#### Verdict: ⚠️ MERGE WITH FIXES (once MMP is fixed/replaced)

The refactoring to hoist `tanimotoMatrix` out of separate `useMemo` computations is a genuine improvement — previously the matrix was computed twice (once for cliffs, once for network edges). Now it's computed once. ✓

The sub-tab structure (Cliffs | MMP Analysis) is clean code. The problem is purely with what's inside the MMP tab.

The `MMPPanel` component itself is well-structured UI. If MMP were replaced with "Similarity Browser" (honest naming), the UI could stay.

**Tanimoto matrix memoization:** `useMemo(() => computeTanimotoMatrix(molecules), [molecules])` — this is now shared across both tabs correctly. Good refactor. ✓

---

### `src/components/views/ChemSpaceView.tsx`

#### Verdict: ⚠️ MERGE WITH FIXES (depends on series fix)

The QED coloring mode is useful and correct — thresholding at 0.33/0.67 matches common QED interpretation bins.

The Series coloring depends on the broken `assignSeries()` function. If series is fixed (or feature is removed), the coloring code itself is correct.

`seriesColors` is memoized separately from `getColor` — avoiding the palette recalculation on every molecule. ✓

---

### `src/components/Sidebar.tsx`

#### Verdict: ⚠️ MERGE WITH FIXES (depends on series/QED fixes)

**QED badges on molecule cards:** Useful and visually clear. The green/yellow/red color coding at 0.67/0.33 thresholds is standard practice. These should stay.

**Series badges:** Only shown when `m.series !== 'Singleton'`. The series assignment being broken means the badges will show misleading chemistry. Should be gated on the series fix.

**Series filter panel:** The IIFE pattern `{molecules.some(m => m.series) && (() => { ... })()}` is unusual React. Just extract this to a named component or variable. Not a bug but code smell.

---

### `package.json`

#### Verdict: ✅

`idb@^8.0.3` is a mature, well-maintained library (authored by Jake Archibald at Google). Lightweight wrapper over IndexedDB with excellent TypeScript types. Good choice. The version pin is sensible.

---

## Summary of Required Fixes

### Must-fix before merge:

1. **`qed.ts`**: Fix ALERTS parameters (`B=1199.094025, C=-0.09002883, E=0.185904477, F=0.875193782, DMAX=417.7253140`), PSA B parameter, and HBD weight (0.61).
2. **`mpo.ts`**: Fix `doubleSigmoidDesirability` — swap arguments for descending sigmoid: `getRate(idealMax, acceptMax)` and `getCenter(idealMax, acceptMax)`.
3. **`mmp.ts`**: Reject entirely or rebrand as "Similarity Browser" removing all claims of R-group/MMP identification.
4. **`chem.ts` `assignSeries()`**: Reject or rebrand with honest documentation (not Murcko scaffolds).

### Fix before merge (quality):

5. **`App.tsx`**: Move `parseFormula` calls outside the per-molecule loop (pre-parse formulas once).
6. **`session.ts`**: Add user-visible feedback for IndexedDB quota errors.
7. **`formula.ts`**: Fix or remove the broken comparison preprocessing (document `if()` limitation clearly).

### Nice-to-have:

8. **`session.ts`**: Clarify "Dismiss" behavior to users (it deletes the session).
9. **`session.ts`**: Consider compressing fingerprint strings before storage (or strip and re-compute on restore).
10. **`TableView.tsx`**: Add Enter keypress to confirm formula column creation.
11. **`MPOView.tsx`**: Add a tooltip/note that switching Linear↔Sigmoid changes MPO scores.

---

## Final Verdicts

| File | Verdict | Key Issue |
|---|---|---|
| `src/utils/qed.ts` | ⚠️ MERGE WITH FIXES | Wrong ALERTS params (B off by 6×), HBD weight wrong, ALERTS always=0 |
| `src/utils/mpo.ts` | ⚠️ MERGE WITH FIXES | Descending sigmoid arguments reversed — double sigmoid broken |
| `src/utils/formula.ts` | ✅ MERGE | Comparisons in if() broken but safely fails; core parser solid |
| `src/utils/session.ts` | ✅ MERGE | Good design, minor UX issues with "dismiss" semantics |
| `src/utils/mmp.ts` | ❌ REJECT | SMILES string matching ≠ MMP analysis; scientifically misleading |
| `src/utils/chem.ts` (assignSeries) | ❌ REJECT | Not Murcko scaffolds; descriptor tuple grouping mislabeled as scaffold |
| `src/App.tsx` | ⚠️ MERGE WITH FIXES | parseFormula in inner loop (perf); types smell with double-cast |
| `src/components/views/MPOView.tsx` | ✅ MERGE | Clean sigmoid toggle implementation |
| `src/components/views/TableView.tsx` | ✅ MERGE | Formula column UI well done |
| `src/components/views/ActivityCliffsView.tsx` | ⚠️ MERGE WITH FIXES | Good tanimoto refactor; MMP panel content needs rework |
| `src/components/views/ChemSpaceView.tsx` | ⚠️ MERGE WITH FIXES | QED coloring good; series coloring depends on series fix |
| `src/components/Sidebar.tsx` | ⚠️ MERGE WITH FIXES | QED badges good; series badges depend on series fix |
| `package.json` | ✅ MERGE | `idb` is a good choice |

---

## Recommended Merge Strategy

**Merge in a single fixup commit:**

1. Cherry-pick the formula parser + session persistence (these are clean)
2. Fix QED parameters from RDKit source of truth
3. Fix sigmoid direction bug
4. Strip MMP entirely (or rebrand with full disclosure)
5. Strip assignSeries entirely (or rebrand with full disclosure)
6. Move parseFormula pre-parse out of the molecule map loop

Do NOT merge the MMP or series features as-is. A medicinal chemist relying on "Matched Molecular Pairs" for SAR interpretation will draw wrong conclusions from string-matched SMILES fragments presented as R-groups.

---

*Review verified QED parameters against: `https://raw.githubusercontent.com/rdkit/rdkit/master/rdkit/Chem/QED.py` (canonical reference implementation by original authors).*
