import { usePepPareto } from '../../context/PepParetoContext'

const COLS = [
  { key: 'id',               label: 'ID',       fmt: (v: unknown) => String(v) },
  { key: 'length',           label: 'Length',   fmt: (v: unknown) => String(v as number) },
  { key: 'mw',               label: 'MW (Da)',  fmt: (v: unknown) => (v as number).toFixed(2) },
  { key: 'charge',           label: 'Charge',   fmt: (v: unknown) => (v as number).toFixed(2) },
  { key: 'pI',               label: 'pI',       fmt: (v: unknown) => (v as number).toFixed(2) },
  { key: 'gravy',            label: 'GRAVY',    fmt: (v: unknown) => (v as number).toFixed(3) },
  { key: 'instabilityIndex', label: 'II',       fmt: (v: unknown) => (v as number).toFixed(1) },
  { key: 'aliphaticIndex',   label: 'AI',       fmt: (v: unknown) => (v as number).toFixed(1) },
  { key: 'aromaticity',      label: 'Arom.',    fmt: (v: unknown) => (v as number).toFixed(3) },
]

export function DescriptorsView() {
  const { state } = usePepPareto()
  if (state.peptides.length === 0) return (
    <div className="flex items-center justify-center h-full text-gray-400">
      Paste sequences and click Analyze
    </div>
  )
  return (
    <div className="overflow-auto h-full">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800 sticky top-0">
            {COLS.map(c => (
              <th key={c.key} className="px-3 py-2 text-left font-medium text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {state.peptides.map((p, i) => (
            <tr key={p.id} className={i % 2 === 0 ? '' : 'bg-gray-50/50 dark:bg-gray-800/30'}>
              {COLS.map(c => (
                <td key={c.key} className="px-3 py-1.5 border-b border-gray-100 dark:border-gray-800 font-mono text-xs">
                  {c.fmt((p as unknown as Record<string, unknown>)[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
