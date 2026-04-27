// ── Peptide mode ──────────────────────────────────────────────────────────────
export type PeptideMode = 'amp' | 'acp' | 'both'

// ── Core peptide data structure ───────────────────────────────────────────────
export interface PeptideDescriptors {
  id: string
  sequence: string
  length: number
  mw: number           // monoisotopic molecular weight (Da)
  charge: number       // net charge at pH 7.4
  pI: number           // isoelectric point
  gravy: number        // Kyte-Doolittle GRAVY index
  instabilityIndex: number  // Guruprasad 1990; >40 = unstable
  aliphaticIndex: number    // Ala + 2.9*Val + 3.9*(Ile+Leu) × 100
  aromaticity: number       // fraction of Phe/Tyr/Trp
  // ML scores (undefined until API responds)
  ampScore?: number         // 0-1; higher = better AMP activity
  acpScore?: number         // 0-1; higher = better ACP activity
  hemolyticScore?: number   // 0-1; higher = more hemolytic (lower is safer)
  solubilityScore?: number  // 0-1; higher = more soluble
  // Derived
  activityScore?: number    // max(ampScore, acpScore) in 'both' mode
  // Pareto metadata (set after Pareto computation)
  paretoRank?: number
  isDominated?: boolean
  // UI state
  isInShortlist?: boolean
  error?: string            // validation error, if any
}

// ── MAP-Elites archive ────────────────────────────────────────────────────────
export interface ArchiveCell {
  sequence: string
  activity: number      // ampScore or acpScore depending on mode
  hemolytic: number
  gravy: number
  charge: number
  gi: number            // grid index 0-9 (GRAVY axis)
  ci: number            // grid index 0-9 (charge axis)
}

// ── Tab IDs ───────────────────────────────────────────────────────────────────
export type TabId =
  | 'input'
  | 'descriptors'
  | 'mlscores'
  | 'pareto'
  | 'radar'
  | 'parallel'
  | 'shortlist'
  | 'seqspace'
  | 'mapelites'
  | 'export'

// ── API response ──────────────────────────────────────────────────────────────
export interface ApiScoreResult {
  sequence: string
  amp_score: number | null
  acp_score: number | null
  hemolytic_score: number
  solubility_score: number
}

// ── Pareto objective ──────────────────────────────────────────────────────────
export interface ParetoObjective {
  key: keyof PeptideDescriptors
  direction: 'maximize' | 'minimize'
  label: string
  color: string
}

export function getParetoObjectives(mode: PeptideMode): ParetoObjective[] {
  const activity: ParetoObjective =
    mode === 'acp'
      ? { key: 'acpScore',      direction: 'maximize', label: 'ACP Activity',        color: '#8b5cf6' }
      : { key: 'ampScore',      direction: 'maximize', label: 'AMP Activity',        color: '#10b981' }
  if (mode === 'both') {
    return [
      { key: 'activityScore',   direction: 'maximize', label: 'Activity (AMP/ACP)', color: '#f59e0b' },
      { key: 'hemolyticScore',  direction: 'minimize', label: 'Hemolytic Risk',      color: '#ef4444' },
      { key: 'solubilityScore', direction: 'maximize', label: 'Solubility',          color: '#3b82f6' },
    ]
  }
  return [
    activity,
    { key: 'hemolyticScore',    direction: 'minimize', label: 'Hemolytic Risk',      color: '#ef4444' },
    { key: 'solubilityScore',   direction: 'maximize', label: 'Solubility',          color: '#3b82f6' },
  ]
}
