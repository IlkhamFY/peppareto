import { PepParetoProvider, usePepPareto } from './context/PepParetoContext'
import { PeptideInput } from './components/PeptideInput'
import { DescriptorsView } from './components/views/DescriptorsView'
import { MLScoresView } from './components/views/MLScoresView'
import { SequenceSpaceView } from './components/views/SequenceSpaceView'
import { MapElitesView } from './components/views/MapElitesView'
import { ParetoView } from './components/views/ParetoView'
import { RadarView } from './components/views/RadarView'
import { ParallelView } from './components/views/ParallelView'
import { ShortlistView } from './components/views/ShortlistView'
import type { TabId } from './types'

const TABS: { id: TabId; label: string }[] = [
  { id: 'input',       label: 'Input'       },
  { id: 'descriptors', label: 'Descriptors' },
  { id: 'mlscores',    label: 'ML Scores'   },
  { id: 'pareto',      label: 'Pareto'      },
  { id: 'radar',       label: 'Radar'       },
  { id: 'parallel',    label: 'Parallel'    },
  { id: 'shortlist',   label: 'Shortlist'   },
  { id: 'seqspace',    label: 'Seq Space'   },
  { id: 'mapelites',   label: 'MAP-Elites'  },
]

function AppInner() {
  const { state, setTab, toggleTheme } = usePepPareto()

  const renderView = () => {
    switch (state.activeTab) {
      case 'input':       return <PeptideInput />
      case 'descriptors': return <DescriptorsView />
      case 'mlscores':    return <MLScoresView />
      case 'pareto':      return <ParetoView />
      case 'radar':       return <RadarView />
      case 'parallel':    return <ParallelView />
      case 'shortlist':   return <ShortlistView />
      case 'seqspace':    return <SequenceSpaceView />
      case 'mapelites':   return <MapElitesView />
      default:            return null
    }
  }

  return (
    <div className={`flex flex-col h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 ${state.theme === 'dark' ? 'dark' : ''}`}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-gray-200 dark:border-gray-800 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-bold text-xl text-green-500">Pep</span>
          <span className="font-bold text-xl text-gray-700 dark:text-gray-200">Pareto</span>
          <span className="ml-2 text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 rounded-full">beta</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">Multi-objective Pareto for bioactive peptides</span>
          <button
            onClick={toggleTheme}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm"
            aria-label="Toggle theme"
          >
            {state.theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      {/* Tab bar */}
      <div className="flex gap-0.5 px-4 pt-2 border-b border-gray-200 dark:border-gray-800 shrink-0 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setTab(tab.id)}
            className={`px-3 py-1.5 text-sm rounded-t-md whitespace-nowrap transition-colors ${
              state.activeTab === tab.id
                ? 'bg-white dark:bg-gray-900 text-green-500 border border-b-0 border-gray-200 dark:border-gray-700 font-medium'
                : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        {renderView()}
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-gray-300 dark:text-gray-700 py-2 shrink-0">
        PepPareto -- part of the{' '}
        <a href="https://paretomol.com" className="text-green-400 hover:underline">PARETO</a>{' '}
        family of tools
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <PepParetoProvider>
      <AppInner />
    </PepParetoProvider>
  )
}
