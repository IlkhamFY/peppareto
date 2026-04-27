import type { PeptideDescriptors } from '../types'

// ── Amino acid constants ──────────────────────────────────────────────────────

/** Monoisotopic residue masses (Da) */
const RESIDUE_MASS: Record<string, number> = {
  A: 71.03711,  C: 103.00919, D: 115.02694, E: 129.04259,
  F: 147.06841, G: 57.02146,  H: 137.05891, I: 113.08406,
  K: 128.09496, L: 113.08406, M: 131.04049, N: 114.04293,
  P: 97.05276,  Q: 128.05858, R: 156.10111, S: 87.03203,
  T: 101.04768, V: 99.06841,  W: 186.07931, Y: 163.06333,
}
const WATER_MASS = 18.01056

/** Kyte-Doolittle hydrophobicity scale */
const KD: Record<string, number> = {
  A: 1.8,  C: 2.5,  D: -3.5, E: -3.5, F: 2.8,
  G: -0.4, H: -3.2, I: 4.5,  K: -3.9, L: 3.8,
  M: 1.9,  N: -3.5, P: -1.6, Q: -3.5, R: -4.5,
  S: -0.8, T: -0.7, V: 4.2,  W: -0.9, Y: -1.3,
}

/** pKa of ionizable side chains: [pKa, sign_of_charge_when_protonated] */
const PKA_SIDE: Record<string, [number, number]> = {
  D: [3.9,  -1], E: [4.1,  -1], H: [6.0,  +1],
  C: [8.3,  -1], Y: [10.1, -1], K: [10.5, +1], R: [12.5, +1],
}
const PKA_NTERM = 8.0
const PKA_CTERM = 3.1

/**
 * DIWV — Dipeptide Instability Weight Values (Guruprasad et al. 1990, CABIOS 6:307)
 * All dipeptides not listed default to 1.0 (neutral, no contribution to instability).
 */
const DIWV: Record<string, number> = {
  WW: 1.0,  WC: 1.0,  WT: -14.03, WM: 24.68,  WN: 13.34,  WQ: 1.0,
  WK: 1.0,  WR: 1.0,  WH: 58.28,  WI: 1.0,    WL: 13.34,  WF: 1.0,
  WV: -7.49,WS: 1.0,  WP: 1.0,    WD: 1.0,    WE: 1.0,    WG: -9.37,
  WA: -14.03,WY: 28.35,
  CW: 24.68, CC: 1.0,  CT: 33.60,  CM: 33.60,  CN: 1.0,   CQ: -6.54,
  CK: 1.0,   CR: 1.0,  CH: 33.60,  CI: 1.0,    CL: 20.26, CF: 1.0,
  CV: -6.54, CS: 1.0,  CP: 20.26,  CD: 20.26,  CE: 1.0,   CG: 1.0,
  CA: 1.0,   CY: 1.0,
  // Additional destabilizing pairs (Table 1 of Guruprasad 1990)
  KK: 1.0,  KR: 33.60,  RR: 58.28,  RH: 58.28,
  HG: -9.37, HL: -9.37, HW: 24.68,
  FW: 1.0,  YW: 33.60,
}

// ── Descriptor functions ──────────────────────────────────────────────────────

export function molecularWeight(seq: string): number {
  return seq.split('').reduce((sum, aa) => sum + (RESIDUE_MASS[aa] ?? 0), WATER_MASS)
}

export function chargeAtPH(seq: string, pH: number): number {
  // N-terminus: protonated (positive) when pH < pKa
  let charge = 1.0 / (1.0 + Math.pow(10, pH - PKA_NTERM))
  // C-terminus: deprotonated (negative) when pH > pKa
  charge -= 1.0 / (1.0 + Math.pow(10, PKA_CTERM - pH))
  // Side chains
  for (const aa of seq) {
    const entry = PKA_SIDE[aa]
    if (!entry) continue
    const [pKa, sign] = entry
    if (sign > 0) {
      charge += 1.0 / (1.0 + Math.pow(10, pH - pKa))
    } else {
      charge -= 1.0 / (1.0 + Math.pow(10, pKa - pH))
    }
  }
  return Math.round(charge * 100) / 100
}

export function isoelectricPoint(seq: string): number {
  let lo = 0, hi = 14
  for (let i = 0; i < 1000; i++) {
    const mid = (lo + hi) / 2
    if (chargeAtPH(seq, mid) > 0) lo = mid
    else hi = mid
    if (hi - lo < 0.001) break
  }
  return Math.round(((lo + hi) / 2) * 100) / 100
}

export function gravy(seq: string): number {
  const sum = seq.split('').reduce((s, aa) => s + (KD[aa] ?? 0), 0)
  return Math.round((sum / seq.length) * 1000) / 1000
}

export function instabilityIndex(seq: string): number {
  let sum = 0
  for (let i = 0; i < seq.length - 1; i++) {
    sum += DIWV[seq[i] + seq[i + 1]] ?? 1.0
  }
  return Math.round((10.0 / seq.length) * sum * 100) / 100
}

export function aliphaticIndex(seq: string): number {
  const n = seq.length
  const count = (aa: string) => seq.split('').filter(c => c === aa).length
  const ala = count('A') / n
  const val = count('V') / n
  const ile = count('I') / n
  const leu = count('L') / n
  return Math.round((ala + 2.9 * val + 3.9 * (ile + leu)) * 100 * 100) / 100
}

export function aromaticity(seq: string): number {
  const aromatic = seq.split('').filter(aa => 'FYW'.includes(aa)).length
  return Math.round((aromatic / seq.length) * 1000) / 1000
}

// ── Validation and parsing ────────────────────────────────────────────────────

const VALID_AA = new Set(Object.keys(RESIDUE_MASS))

export function validateSequence(seq: string): string | null {
  if (seq.length < 4)   return `Too short (min 4 AAs, got ${seq.length})`
  if (seq.length > 200) return `Too long (max 200 AAs, got ${seq.length})`
  const invalid = [...new Set(seq.split('').filter(aa => !VALID_AA.has(aa)))]
  if (invalid.length > 0) return `Invalid characters: ${invalid.join(', ')}`
  return null
}

export function parsePeptideInput(raw: string): Array<{ id: string; seq: string; error?: string }> {
  const lines = raw.trim().split('\n').map(l => l.trim()).filter(Boolean)
  const results: Array<{ id: string; seq: string; error?: string }> = []
  let currentId = ''
  let currentSeq = ''
  let idx = 0

  const flush = () => {
    if (!currentSeq) return
    const seq = currentSeq.toUpperCase().replace(/\s/g, '')
    const error = validateSequence(seq) ?? undefined
    results.push({ id: currentId || `pep_${String(idx + 1).padStart(3, '0')}`, seq, error })
    idx++
    currentId = ''
    currentSeq = ''
  }

  for (const line of lines) {
    if (line.startsWith('>')) {
      flush()
      currentId = line.slice(1).trim().split(/\s+/)[0]
    } else {
      currentSeq += line
    }
  }
  flush()
  return results
}

// ── Full descriptor computation ───────────────────────────────────────────────

export function computeDescriptors(id: string, seq: string): PeptideDescriptors {
  return {
    id,
    sequence: seq,
    length: seq.length,
    mw: molecularWeight(seq),
    charge: chargeAtPH(seq, 7.4),
    pI: isoelectricPoint(seq),
    gravy: gravy(seq),
    instabilityIndex: instabilityIndex(seq),
    aliphaticIndex: aliphaticIndex(seq),
    aromaticity: aromaticity(seq),
  }
}
