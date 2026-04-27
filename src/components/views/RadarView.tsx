import { useEffect, useRef } from 'react'
import {
  Chart,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import { usePepPareto } from '../../context/PepParetoContext'

Chart.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

// Radar labels and their normalization ranges
const AXES = [
  { key: 'mw',              label: 'MW',       min: 0,   max: 5000 },
  { key: 'charge',          label: 'Charge',   min: -10, max: 10   },
  { key: 'gravy',           label: 'GRAVY',    min: -4,  max: 4    },
  { key: 'instabilityIndex',label: 'Instab.',  min: 0,   max: 100  },
  { key: 'aliphaticIndex',  label: 'Aliphatic',min: 0,   max: 300  },
  { key: 'aromaticity',     label: 'Arom.',    min: 0,   max: 0.3  },
]

const COLORS = [
  '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
  '#06b6d4', '#84cc16', '#f97316', '#a855f7',
]

export function RadarView() {
  const { state } = usePepPareto()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef = useRef<Chart | null>(null)

  useEffect(() => {
    if (!canvasRef.current) return
    const peptides = state.peptides.slice(0, 10) // limit to 10 for readability
    if (peptides.length === 0) return

    chartRef.current?.destroy()

    const datasets = peptides.map((p, i) => {
      const color = COLORS[i % COLORS.length]
      const data = AXES.map(ax => {
        const val = (p as unknown as Record<string, unknown>)[ax.key] as number ?? 0
        return Math.max(0, Math.min(1, (val - ax.min) / (ax.max - ax.min)))
      })
      return {
        label: p.id,
        data,
        borderColor: color,
        backgroundColor: color + '20',
        borderWidth: 1.5,
        pointRadius: 3,
      }
    })

    chartRef.current = new Chart(canvasRef.current, {
      type: 'radar',
      data: {
        labels: AXES.map(a => a.label),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'right', labels: { boxWidth: 10, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const p = peptides[ctx.datasetIndex]
                const ax = AXES[ctx.dataIndex]
                const raw = (p as unknown as Record<string, unknown>)[ax.key] as number ?? 0
                return `${p.id}: ${ax.label} = ${raw.toFixed(2)}`
              },
            },
          },
        },
        scales: {
          r: {
            suggestedMin: 0,
            suggestedMax: 1,
            ticks: { display: false },
          },
        },
      },
    })

    return () => { chartRef.current?.destroy() }
  }, [state.peptides, state.themeVersion])

  if (state.peptides.length === 0) {
    return <div className="flex items-center justify-center h-full text-gray-400">Run analysis first</div>
  }

  return (
    <div className="p-4 h-full flex flex-col gap-2">
      <p className="text-xs text-gray-500">Physicochemical descriptors normalized to [0,1]. Showing up to 10 peptides.</p>
      <div className="flex-1 relative">
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}
