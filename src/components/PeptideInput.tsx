import { useRef } from 'react'
import { usePepPareto } from '../context/PepParetoContext'
import { parsePeptideInput } from '../utils/peptide'
import type { PeptideMode } from '../types'

const MODES: { value: PeptideMode; label: string; desc: string }[] = [
  { value: 'amp', label: 'AMP', desc: 'Antimicrobial peptides' },
  { value: 'acp', label: 'ACP', desc: 'Anticancer peptides' },
  { value: 'both', label: 'Both', desc: 'Score for both classes' },
]

const EXAMPLE_FASTA = `>Magainin-2
GIGKFLKSAKKFGKAFVGEIMNS
>Melittin
GIGAVLKVLTTGLPALISWIKRKRQQ
>LL-37
LLGDFFRKSKEKIGKEFKRIVQRIKDFLRNLVPRTES
>Temporin-B
LLPIVGNLLKSLL`

export function PeptideInput() {
  const { state, setInput, setMode, analyze } = usePepPareto()
  const fileRef = useRef<HTMLInputElement>(null)

  const parsed = parsePeptideInput(state.rawInput)
  const validCount = parsed.filter(p => !p.error).length
  const errorCount = parsed.filter(p => p.error).length

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => setInput(ev.target?.result as string ?? '')
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="flex flex-col gap-4 p-4 h-full">
      {/* Mode selector */}
      <div>
        <label className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2 block">
          Peptide class
        </label>
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
          {MODES.map(m => (
            <button
              key={m.value}
              onClick={() => setMode(m.value)}
              title={m.desc}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                state.mode === m.value
                  ? 'bg-white dark:bg-gray-700 shadow text-green-600 dark:text-green-400'
                  : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sequence input */}
      <div className="flex-1 flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
          Peptide sequences
        </label>
        <textarea
          value={state.rawInput}
          onChange={e => setInput(e.target.value)}
          placeholder={`Paste FASTA or one sequence per line:\n\n${EXAMPLE_FASTA}`}
          className="flex-1 font-mono text-sm p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 resize-none focus:outline-none focus:ring-2 focus:ring-green-400"
          spellCheck={false}
        />
        {/* Status bar */}
        {state.rawInput.trim() && (
          <div className="flex gap-3 text-xs text-gray-500 dark:text-gray-400">
            <span className="text-green-600 dark:text-green-400">
              {validCount} valid
            </span>
            {errorCount > 0 && (
              <span className="text-red-500">{errorCount} invalid</span>
            )}
            {parsed.slice(0, 3).filter(p => p.error).map(p => (
              <span key={p.id} className="text-red-400">
                {p.id}: {p.error}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="flex gap-2">
        <button
          onClick={analyze}
          disabled={validCount === 0 || state.apiStatus === 'loading'}
          className="flex-1 py-2.5 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-semibold rounded-lg transition-colors"
        >
          {state.apiStatus === 'loading' ? 'Analyzing...' :
           state.apiStatus === 'warming' ? 'Warming up API...' :
           `Analyze ${validCount > 0 ? validCount : ''} sequences`}
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          title="Upload FASTA file"
        >
          Upload
        </button>
        <button
          onClick={() => setInput('')}
          className="px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          title="Clear input"
        >
          Clear
        </button>
        <input ref={fileRef} type="file" accept=".fasta,.fa,.txt" onChange={handleFile} className="hidden" />
      </div>

      {/* Load example */}
      <button
        onClick={() => setInput(EXAMPLE_FASTA)}
        className="text-xs text-green-500 hover:text-green-600 text-left"
      >
        Load example AMPs (4 sequences)
      </button>
    </div>
  )
}
