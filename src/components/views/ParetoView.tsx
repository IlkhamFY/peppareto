import { useEffect, useRef, useState } from 'react'
import {
  Chart,
  ScatterController,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { usePepPareto } from '../../context/PepParetoContext'
import { getParetoObjectives } from '../../types'

Chart.register(ScatterController, LinearScale, PointElement, Tooltip, Legend)

type AxisKey = 'ampScore' | 'acpScore' | 'hemolyticScore' | 'solubilityScore' | 'activityScore' | 'gravy' | 'charge' | 'mw' | 'length'

const AXIS_OPTIONS: { key: AxisKey; label: string }[] = [
  { key: 'ampScore',       label: 'AMP Activity' },
  { key: 'acpScore',       label: 'ACP Activity' },
  { key: 'hemolyticScore', label: 'Hemolytic Risk' },
  { key: 'solubilityScore',label: 'Solubility' },
  { key: 'gravy',          label: 'GRAVY' },
  { key: 'charge',         label: 'Charge' },
  { key: 'mw',             label: 'MW (Da)' },
  { key: 'length',         label: 'Length' },
]

export function ParetoView() {
  const { state } = usePepPareto()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef = useRef<Chart | null>(null)
  const [xKey, setXKey] = useState<AxisKey>('hemolyticScore')
  const [yKey, setYKey] = useState<AxisKey>('ampScore')

  const objectives = getParetoObjectives(state.mode)

  useEffect(() => {
    if (!canvasRef.current) return
    const getVal = (p: typeof state.peptides[0], key: string) =>
      (p as unknown as Record<string, unknown>)[key] as number | undefined

    const peptides = state.peptides.filter(
      p => getVal(p, xKey) != null && getVal(p, yKey) != null
    )
    if (peptides.length === 0) return

    chartRef.current?.destroy()

    const paretoPoints = peptides.filter(p => p.paretoRank === 1)
    const dominatedPoints = peptides.filter(p => p.paretoRank !== 1)

    const toPoint = (p: typeof peptides[0]) => ({
      x: getVal(p, xKey) as number,
      y: getVal(p, yKey) as number,
      label: p.id,
    })

    chartRef.current = new Chart(canvasRef.current, {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: 'Pareto-optimal',
            data: paretoPoints.map(toPoint),
            backgroundColor: 'rgba(16, 185, 129, 0.8)',
            borderColor: '#fbbf24',
            borderWidth: 2,
            pointRadius: 7,
            pointHoverRadius: 10,
          },
          {
            label: 'Dominated',
            data: dominatedPoints.map(toPoint),
            backgroundColor: 'rgba(156, 163, 175, 0.6)',
            borderColor: 'transparent',
            pointRadius: 5,
            pointHoverRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'top' },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const d = ctx.raw as { x: number; y: number; label: string }
                return [`${d.label}`, `${xKey}: ${d.x.toFixed(3)}`, `${yKey}: ${d.y.toFixed(3)}`]
              },
            },
          },
        },
        scales: {
          x: { title: { display: true, text: AXIS_OPTIONS.find(a => a.key === xKey)?.label ?? xKey } },
          y: { title: { display: true, text: AXIS_OPTIONS.find(a => a.key === yKey)?.label ?? yKey } },
        },
      },
    })

    return () => { chartRef.current?.destroy() }
  }, [state.peptides, state.themeVersion, xKey, yKey])

  const hasData = state.peptides.some(
    p => (p as unknown as Record<string, unknown>)[xKey] != null && (p as unknown as Record<string, unknown>)[yKey] != null
  )

  if (state.peptides.length === 0) {
    return <div className="flex items-center justify-center h-full text-gray-400">Run analysis first</div>
  }

  return (
    <div className="p-4 h-full flex flex-col gap-3">
      <div className="flex gap-4 items-center flex-wrap">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500">X axis:</span>
          <select
            value={xKey}
            onChange={e => setXKey(e.target.value as AxisKey)}
            className="border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-sm bg-white dark:bg-gray-900"
          >
            {AXIS_OPTIONS.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500">Y axis:</span>
          <select
            value={yKey}
            onChange={e => setYKey(e.target.value as AxisKey)}
            className="border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-sm bg-white dark:bg-gray-900"
          >
            {AXIS_OPTIONS.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
          </select>
        </div>
        <span className="text-xs text-gray-400">
          Objectives: {objectives.map(o => `${o.label} (${o.direction})`).join(' | ')}
        </span>
      </div>
      <div className="flex-1 relative">
        {hasData ? (
          <canvas ref={canvasRef} />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            ML scores not yet available for selected axes. Run analysis to fetch scores.
          </div>
        )}
      </div>
    </div>
  )
}
