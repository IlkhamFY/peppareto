import { useState, useCallback, useRef } from 'react'
import { usePepPareto } from '../../context/PepParetoContext'
import { computeDescriptors } from '../../utils/peptide'
import { scorePeptides } from '../../utils/peptideApi'
import type { ArchiveCell } from '../../types'

// Conservative substitution map (BLOSUM62 top-3 per AA, no Cys)
const BLOSUM_TOP3: Record<string, string[]> = {
  A: ['G','S','T'], D: ['E','N','S'], E: ['D','Q','K'], F: ['Y','L','I'],
  G: ['A','S','N'], H: ['N','Q','R'], I: ['L','V','M'], K: ['R','Q','E'],
  L: ['I','V','M'], M: ['L','I','V'], N: ['D','S','H'], P: ['A','S','T'],
  Q: ['E','K','N'], R: ['K','H','Q'], S: ['T','A','N'], T: ['S','A','N'],
  V: ['I','L','A'], W: ['F','Y','L'], Y: ['F','H','W'],
}

function mutate(seq: string): string {
  const aa = seq.split('')
  // Exclude Cys positions
  const positions = aa.map((_c, i) => i).filter(i => aa[i] !== 'C')
  if (positions.length === 0) return seq
  const pos = positions[Math.floor(Math.random() * positions.length)]
  const subs = BLOSUM_TOP3[aa[pos]] ?? ['A', 'G', 'S']
  aa[pos] = subs[Math.floor(Math.random() * subs.length)]
  return aa.join('')
}

function getCell(gravyVal: number, chargeVal: number): [number, number] {
  const gi = Math.min(9, Math.max(0, Math.floor((gravyVal + 4.5) / 9.0 * 10)))
  const ci = Math.min(9, Math.max(0, Math.floor((chargeVal + 10) / 20.0 * 10)))
  return [gi, ci]
}

export function MapElitesView() {
  const { state } = usePepPareto()
  const [seedId, setSeedId] = useState<string>('')
  const [iterations, setIterations] = useState(50)
  const [archive, setArchive] = useState<(ArchiveCell | null)[][]>(
    Array(10).fill(null).map(() => Array(10).fill(null) as (ArchiveCell | null)[])
  )
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [hovered, setHovered] = useState<ArchiveCell | null>(null)
  const abortRef = useRef<boolean>(false)

  const shortlisted = state.peptides.filter(
    p => state.shortlist.has(p.id) && (p.ampScore !== undefined || p.acpScore !== undefined)
  )
  const allScored = state.peptides.filter(p => p.ampScore !== undefined || p.acpScore !== undefined)
  const candidates = shortlisted.length > 0 ? shortlisted : allScored

  const run = useCallback(async () => {
    const seed = candidates.find(p => p.id === seedId) ?? candidates[0]
    if (!seed) return

    abortRef.current = false
    setRunning(true)
    setProgress(0)

    const grid: (ArchiveCell | null)[][] = Array(10).fill(null).map(
      () => Array(10).fill(null) as (ArchiveCell | null)[]
    )
    const activityKey = state.mode === 'acp' ? 'acpScore' : 'ampScore'

    const place = (cell: ArchiveCell) => {
      const [gi, ci] = getCell(cell.gravy, cell.charge)
      const existing = grid[gi][ci]
      if (!existing || cell.activity > existing.activity) {
        grid[gi][ci] = { ...cell, gi, ci }
      }
    }

    // Initialize with seed
    place({
      sequence: seed.sequence,
      activity: (seed as unknown as Record<string, unknown>)[activityKey] as number ?? 0,
      hemolytic: seed.hemolyticScore ?? 0,
      gravy: seed.gravy,
      charge: seed.charge,
      gi: 0, ci: 0,
    })

    for (let iter = 0; iter < iterations; iter++) {
      if (abortRef.current) break

      const occupied = grid.flat().filter(Boolean) as ArchiveCell[]
      const parent = occupied[Math.floor(Math.random() * occupied.length)]
      const mutants = Array(5).fill(null).map(() => mutate(parent.sequence))

      try {
        const scores = await scorePeptides(mutants, state.mode)
        for (let i = 0; i < mutants.length; i++) {
          const s = scores[i]
          const desc = computeDescriptors('', mutants[i])
          place({
            sequence: mutants[i],
            activity: (state.mode === 'acp' ? s.acp_score : s.amp_score) ?? 0,
            hemolytic: s.hemolytic_score,
            gravy: desc.gravy,
            charge: desc.charge,
            gi: 0, ci: 0,
          })
        }
      } catch {
        // Skip failed API calls silently
      }

      setProgress(Math.round(((iter + 1) / iterations) * 100))
      setArchive(grid.map(row => [...row]))
    }

    setRunning(false)
  }, [candidates, seedId, iterations, state.mode])

  const stop = () => { abortRef.current = true }

  const exportCsv = () => {
    const cells = archive.flat().filter(Boolean) as ArchiveCell[]
    const rows = [
      'sequence,activity,hemolytic,gravy,charge',
      ...cells.map(c =>
        `${c.sequence},${c.activity.toFixed(3)},${c.hemolytic.toFixed(3)},${c.gravy.toFixed(3)},${c.charge.toFixed(2)}`
      ),
    ]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'mapelites_archive.csv'
    a.click()
  }

  const occupiedCount = archive.flat().filter(Boolean).length

  return (
    <div className="p-4 h-full flex flex-col gap-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Seed sequence</label>
          <select
            value={seedId}
            onChange={e => setSeedId(e.target.value)}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-900"
            disabled={running}
          >
            {candidates.length === 0 && <option value="">No scored sequences yet</option>}
            {candidates.map(p => (
              <option key={p.id} value={p.id}>{p.id} ({p.sequence.slice(0, 12)}...)</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Iterations</label>
          <select
            value={iterations}
            onChange={e => setIterations(Number(e.target.value))}
            disabled={running}
            className="text-sm border border-gray-200 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-900"
          >
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        {!running ? (
          <button
            onClick={run}
            disabled={candidates.length === 0}
            className="px-4 py-1.5 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Run MAP-Elites
          </button>
        ) : (
          <button
            onClick={stop}
            className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg"
          >
            Stop
          </button>
        )}
        {occupiedCount > 0 && !running && (
          <button
            onClick={exportCsv}
            className="px-3 py-1.5 border border-gray-200 dark:border-gray-700 text-sm rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            Export CSV
          </button>
        )}
      </div>

      {/* Progress */}
      {running && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-700 rounded">
            <div className="h-2 bg-green-400 rounded transition-all" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs text-gray-500">{progress}% -- {occupiedCount}/100 cells filled</span>
        </div>
      )}

      {/* Archive heatmap */}
      <div className="flex-1 flex gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs text-gray-400 mb-1">GRAVY (axis 0-9)</p>
          <div
            className="grid gap-0.5"
            style={{
              gridTemplateColumns: 'repeat(10, minmax(0, 1fr))',
              gridTemplateRows: 'repeat(10, minmax(0, 1fr))',
              width: 'fit-content',
            }}
          >
            {archive.map((row, gi) =>
              row.map((cell, ci) => (
                <div
                  key={`${gi}-${ci}`}
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  className="w-8 h-8 rounded-sm cursor-pointer transition-opacity hover:opacity-80"
                  style={{
                    backgroundColor: cell
                      ? `rgba(${Math.round(255 * (1 - cell.activity))}, ${Math.round(200 * cell.activity)}, 80, 0.9)`
                      : 'rgba(200,200,200,0.2)',
                    border: '1px solid rgba(0,0,0,0.05)',
                  }}
                />
              ))
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1">Charge (axis 0-9)</p>
        </div>

        {/* Hover detail */}
        <div className="flex-1">
          {hovered ? (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-sm space-y-1">
              <p className="font-mono text-xs break-all">{hovered.sequence}</p>
              <p>Activity: <span className="font-medium text-green-600">{(hovered.activity * 100).toFixed(1)}%</span></p>
              <p>Hemolytic risk: <span className="font-medium text-red-500">{(hovered.hemolytic * 100).toFixed(1)}%</span></p>
              <p>GRAVY: {hovered.gravy.toFixed(3)}</p>
              <p>Charge: {hovered.charge.toFixed(2)}</p>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-300 dark:text-gray-600 text-sm">
              Hover a cell to see details
            </div>
          )}
          {!running && occupiedCount > 0 && (
            <p className="text-xs text-gray-500 mt-3">{occupiedCount}/100 cells occupied</p>
          )}
        </div>
      </div>
    </div>
  )
}
