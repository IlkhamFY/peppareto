import { usePepPareto } from '../../context/PepParetoContext'

export function ShortlistView() {
  const { state, toggleShortlist } = usePepPareto()

  const shortlisted = state.peptides.filter(p => state.shortlist.has(p.id))

  const exportCsv = () => {
    const rows = [
      'id,sequence,length,mw,charge,pI,gravy,instabilityIndex,ampScore,acpScore,hemolyticScore,solubilityScore,paretoRank',
      ...shortlisted.map(p => [
        p.id, p.sequence, p.length, p.mw.toFixed(2), p.charge.toFixed(2),
        p.pI.toFixed(2), p.gravy.toFixed(3), p.instabilityIndex.toFixed(1),
        p.ampScore?.toFixed(3) ?? '',
        p.acpScore?.toFixed(3) ?? '',
        p.hemolyticScore?.toFixed(3) ?? '',
        p.solubilityScore?.toFixed(3) ?? '',
        p.paretoRank ?? '',
      ].join(','))
    ]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'peppareto_shortlist.csv'
    a.click()
  }

  if (state.peptides.length === 0) {
    return <div className="flex items-center justify-center h-full text-gray-400">Run analysis first</div>
  }

  return (
    <div className="p-4 h-full flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Shortlist ({shortlisted.length} / {state.peptides.length})
        </h2>
        {shortlisted.length > 0 && (
          <button
            onClick={exportCsv}
            className="text-xs px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            Export CSV
          </button>
        )}
      </div>

      <div className="overflow-auto flex-1">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800 sticky top-0">
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700 w-8"></th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700">ID</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700">Sequence</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700">AMP</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700">ACP</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700">Hemo.</th>
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 border-b border-gray-200 dark:border-gray-700">Rank</th>
            </tr>
          </thead>
          <tbody>
            {state.peptides.map((p, i) => {
              const starred = state.shortlist.has(p.id)
              return (
                <tr
                  key={p.id}
                  className={`${i % 2 === 0 ? '' : 'bg-gray-50/50 dark:bg-gray-800/30'} ${starred ? 'ring-1 ring-inset ring-green-200 dark:ring-green-900' : ''}`}
                >
                  <td className="px-2 py-1.5 border-b border-gray-100 dark:border-gray-800">
                    <button
                      onClick={() => toggleShortlist(p.id)}
                      className="text-lg leading-none"
                      title={starred ? 'Remove from shortlist' : 'Add to shortlist'}
                    >
                      {starred ? '★' : '☆'}
                    </button>
                  </td>
                  <td className="px-3 py-1.5 font-mono text-xs border-b border-gray-100 dark:border-gray-800">{p.id}</td>
                  <td className="px-3 py-1.5 font-mono text-xs border-b border-gray-100 dark:border-gray-800 max-w-[200px] truncate" title={p.sequence}>{p.sequence}</td>
                  <td className="px-3 py-1.5 font-mono text-xs border-b border-gray-100 dark:border-gray-800">
                    {p.ampScore != null ? `${(p.ampScore * 100).toFixed(0)}%` : '--'}
                  </td>
                  <td className="px-3 py-1.5 font-mono text-xs border-b border-gray-100 dark:border-gray-800">
                    {p.acpScore != null ? `${(p.acpScore * 100).toFixed(0)}%` : '--'}
                  </td>
                  <td className="px-3 py-1.5 font-mono text-xs border-b border-gray-100 dark:border-gray-800">
                    {p.hemolyticScore != null ? `${(p.hemolyticScore * 100).toFixed(0)}%` : '--'}
                  </td>
                  <td className="px-3 py-1.5 border-b border-gray-100 dark:border-gray-800">
                    {p.paretoRank === 1 ? (
                      <span className="text-xs px-1.5 py-0.5 bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300 rounded">Pareto</span>
                    ) : (
                      <span className="text-xs text-gray-400">{p.paretoRank ?? '--'}</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
