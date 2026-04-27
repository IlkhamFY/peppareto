import React, { createContext, useContext, useReducer, useCallback } from 'react'
import type { PeptideDescriptors, PeptideMode, TabId, ArchiveCell, ApiScoreResult } from '../types'
import { getParetoObjectives } from '../types'
import { parsePeptideInput, computeDescriptors } from '../utils/peptide'
import { scorePeptides } from '../utils/peptideApi'
import { computePareto } from '../utils/pareto'

// ── State ─────────────────────────────────────────────────────────────────────

interface State {
  rawInput: string
  mode: PeptideMode
  peptides: PeptideDescriptors[]
  apiStatus: 'idle' | 'loading' | 'done' | 'error' | 'warming'
  apiError: string | null
  shortlist: Set<string>
  activeTab: TabId
  theme: 'light' | 'dark'
  themeVersion: number
  mapElitesArchive: (ArchiveCell | null)[][] | null
  mapElitesRunning: boolean
  mapElitesProgress: number  // 0-100
}

const getInitialTheme = (): 'light' | 'dark' => {
  try {
    return (localStorage.getItem('theme') as 'light' | 'dark') ?? 'light'
  } catch {
    return 'light'
  }
}

const initialState: State = {
  rawInput: '',
  mode: 'amp',
  peptides: [],
  apiStatus: 'idle',
  apiError: null,
  shortlist: new Set(),
  activeTab: 'input',
  theme: getInitialTheme(),
  themeVersion: 0,
  mapElitesArchive: null,
  mapElitesRunning: false,
  mapElitesProgress: 0,
}

// ── Reducer ───────────────────────────────────────────────────────────────────

type Action =
  | { type: 'SET_INPUT'; payload: string }
  | { type: 'SET_MODE'; payload: PeptideMode }
  | { type: 'SET_PEPTIDES'; payload: PeptideDescriptors[] }
  | { type: 'MERGE_API_SCORES'; payload: { results: ApiScoreResult[]; mode: PeptideMode } }
  | { type: 'SET_API_STATUS'; payload: State['apiStatus'] }
  | { type: 'SET_API_ERROR'; payload: string | null }
  | { type: 'TOGGLE_SHORTLIST'; payload: string }
  | { type: 'SET_TAB'; payload: TabId }
  | { type: 'TOGGLE_THEME' }
  | { type: 'SET_ARCHIVE'; payload: (ArchiveCell | null)[][] }
  | { type: 'SET_ARCHIVE_RUNNING'; payload: boolean }
  | { type: 'SET_ARCHIVE_PROGRESS'; payload: number }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_INPUT':
      return { ...state, rawInput: action.payload }
    case 'SET_MODE':
      return { ...state, mode: action.payload }
    case 'SET_PEPTIDES':
      return { ...state, peptides: action.payload }
    case 'MERGE_API_SCORES': {
      const { results, mode } = action.payload
      const scoreMap = new Map(results.map(r => [r.sequence, r]))
      const objectives = getParetoObjectives(mode)
      const updated = state.peptides.map(p => {
        const s = scoreMap.get(p.sequence)
        if (!s) return p
        const merged: PeptideDescriptors = {
          ...p,
          ampScore: s.amp_score ?? undefined,
          acpScore: s.acp_score ?? undefined,
          hemolyticScore: s.hemolytic_score,
          solubilityScore: s.solubility_score,
          activityScore: mode === 'both'
            ? Math.max(s.amp_score ?? 0, s.acp_score ?? 0)
            : undefined,
        }
        return merged
      })
      // Compute Pareto ranks
      const withPareto = computePareto(updated as unknown as Record<string, unknown>[], objectives) as unknown as PeptideDescriptors[]
      return { ...state, peptides: withPareto }
    }
    case 'SET_API_STATUS':
      return { ...state, apiStatus: action.payload }
    case 'SET_API_ERROR':
      return { ...state, apiError: action.payload }
    case 'TOGGLE_SHORTLIST': {
      const next = new Set(state.shortlist)
      if (next.has(action.payload)) next.delete(action.payload)
      else next.add(action.payload)
      return { ...state, shortlist: next }
    }
    case 'SET_TAB':
      return { ...state, activeTab: action.payload }
    case 'TOGGLE_THEME': {
      const next = state.theme === 'light' ? 'dark' : 'light'
      try {
        localStorage.setItem('theme', next)
      } catch { /* noop */ }
      document.documentElement.classList.toggle('dark', next === 'dark')
      return { ...state, theme: next, themeVersion: state.themeVersion + 1 }
    }
    case 'SET_ARCHIVE':
      return { ...state, mapElitesArchive: action.payload }
    case 'SET_ARCHIVE_RUNNING':
      return { ...state, mapElitesRunning: action.payload }
    case 'SET_ARCHIVE_PROGRESS':
      return { ...state, mapElitesProgress: action.payload }
    default:
      return state
  }
}

// ── Context ───────────────────────────────────────────────────────────────────

interface ContextValue {
  state: State
  analyze: () => Promise<void>
  setMode: (m: PeptideMode) => void
  setInput: (s: string) => void
  toggleShortlist: (id: string) => void
  setTab: (tab: TabId) => void
  toggleTheme: () => void
}

const Ctx = createContext<ContextValue | null>(null)

export function PepParetoProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const analyze = useCallback(async () => {
    const parsed = parsePeptideInput(state.rawInput)
    const valid = parsed.filter(p => !p.error)
    if (valid.length === 0) return

    // Step 1: compute in-browser descriptors immediately
    const descriptors = valid.map(p => computeDescriptors(p.id, p.seq))
    dispatch({ type: 'SET_PEPTIDES', payload: descriptors })
    dispatch({ type: 'SET_API_STATUS', payload: 'loading' })
    dispatch({ type: 'SET_TAB', payload: 'descriptors' })

    // Step 2: fetch ML scores from API
    try {
      const sequences = valid.map(p => p.seq)
      const results = await scorePeptides(sequences, state.mode)
      dispatch({ type: 'MERGE_API_SCORES', payload: { results, mode: state.mode } })
      dispatch({ type: 'SET_API_STATUS', payload: 'done' })
    } catch (e: unknown) {
      const err = e as Error & { isColdStart?: boolean }
      if (err?.message === 'cold_start' || err?.isColdStart) {
        dispatch({ type: 'SET_API_STATUS', payload: 'warming' })
        try {
          const results = await scorePeptides(valid.map(p => p.seq), state.mode)
          dispatch({ type: 'MERGE_API_SCORES', payload: { results, mode: state.mode } })
          dispatch({ type: 'SET_API_STATUS', payload: 'done' })
        } catch (e2: unknown) {
          const err2 = e2 as Error
          dispatch({ type: 'SET_API_STATUS', payload: 'error' })
          dispatch({ type: 'SET_API_ERROR', payload: err2.message })
        }
      } else {
        dispatch({ type: 'SET_API_STATUS', payload: 'error' })
        dispatch({ type: 'SET_API_ERROR', payload: err.message })
      }
    }
  }, [state.rawInput, state.mode])

  const value: ContextValue = {
    state,
    analyze,
    setMode: (m) => dispatch({ type: 'SET_MODE', payload: m }),
    setInput: (s) => dispatch({ type: 'SET_INPUT', payload: s }),
    toggleShortlist: (id) => dispatch({ type: 'TOGGLE_SHORTLIST', payload: id }),
    setTab: (tab) => dispatch({ type: 'SET_TAB', payload: tab }),
    toggleTheme: () => dispatch({ type: 'TOGGLE_THEME' }),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePepPareto(): ContextValue {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePepPareto must be used within PepParetoProvider')
  return ctx
}
