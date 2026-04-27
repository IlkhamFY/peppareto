import { usePepPareto } from '../../context/PepParetoContext'

function ScoreBar({ value, danger }: { value: number | undefined; danger?: boolean }) {
  if (value === undefined) return <span className="text-gray-300 dark:text-gray-600">--</span>
  const pct = Math.round(value * 100)
  const color = danger
    ? value > 0.5 ? 'bg-red-400' : 'bg-green-400'
    : value > 0.5 ? 'bg-green-400' : 'bg-red-400'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-2 bg-gray-100 dark:bg-gray-700 rounded">
        <div className={`h-2 rounded ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs">{pct}%</span>
    </div>
  )
}

export function MLScoresView() {
  const { state } = usePepPareto()

  if (state.apiStatus === 'idle') return (
    <div className="flex items-center justify-center h-full text-gray-400">Click Analyze to fetch ML scores</div>
  )
  if (state.apiStatus === 'loading' || state.apiStatus === 'warming') return (
    <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400">
      <div className="w-8 h-8 border-2 border-green-400 border-t-transparent rounded-full animate-spin" />
      {state.apiStatus === 'warming' ? 'API warming up (~30s)...' : 'Computing ML scores...'}
    </div>
  )
  if (state.apiStatus === 'error') return (
    <div className="flex items-center justify-center h-full text-red-400">{state.apiError}</div>
  )

  return (
    <div className="overflow-auto h-full">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800 sticky top-0">
            {['ID', 'AMP Activity', 'ACP Activity', 'Hemolytic Risk', 'Solubility'].map(h => (
              <th key={h} className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {state.peptides.map((p, i) => (
            <tr key={p.id} className={i % 2 === 0 ? '' : 'bg-gray-50/50 dark:bg-gray-800/30'}>
              <td className="px-3 py-1.5 font-mono text-xs border-b border-gray-100 dark:border-gray-800">{p.id}</td>
              <td className="px-3 py-1.5 border-b border-gray-100 dark:border-gray-800"><ScoreBar value={p.ampScore} /></td>
              <td className="px-3 py-1.5 border-b border-gray-100 dark:border-gray-800"><ScoreBar value={p.acpScore} /></td>
              <td className="px-3 py-1.5 border-b border-gray-100 dark:border-gray-800"><ScoreBar value={p.hemolyticScore} danger /></td>
              <td className="px-3 py-1.5 border-b border-gray-100 dark:border-gray-800"><ScoreBar value={p.solubilityScore} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
