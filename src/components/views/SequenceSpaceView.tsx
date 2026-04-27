import { useEffect, useRef } from 'react'
import { Chart, ScatterController, LinearScale, PointElement, Tooltip, Legend } from 'chart.js'
import { usePepPareto } from '../../context/PepParetoContext'

Chart.register(ScatterController, LinearScale, PointElement, Tooltip, Legend)

export function SequenceSpaceView() {
  const { state } = usePepPareto()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const chartRef = useRef<Chart | null>(null)

  useEffect(() => {
    if (!canvasRef.current) return
    const peptides = state.peptides.filter(p => p.ampScore !== undefined || p.acpScore !== undefined)
    if (peptides.length === 0) return

    chartRef.current?.destroy()

    const activityKey = state.mode === 'acp' ? 'acpScore' : 'ampScore'
    const data = peptides.map(p => ({
      x: p.gravy,
      y: p.charge,
      label: p.id,
      activity: (p as unknown as Record<string, unknown>)[activityKey] as number ?? 0,
    }))

    // Color by activity (green=high, red=low)
    const colors = data.map(d => {
      const r = Math.round(255 * (1 - d.activity))
      const g = Math.round(200 * d.activity)
      return `rgba(${r},${g},80,0.8)`
    })

    chartRef.current = new Chart(canvasRef.current, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Peptides',
          data: data.map(d => ({ x: d.x, y: d.y })),
          backgroundColor: colors,
          pointRadius: 6,
          pointHoverRadius: 9,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const d = data[ctx.dataIndex]
                return [
                  `${d.label}`,
                  `GRAVY: ${d.x.toFixed(2)}`,
                  `Charge: ${d.y.toFixed(1)}`,
                  `Activity: ${(d.activity * 100).toFixed(0)}%`,
                ]
              },
            },
          },
          legend: { display: false },
        },
        scales: {
          x: { title: { display: true, text: 'GRAVY Index (hydrophobicity)' } },
          y: { title: { display: true, text: 'Net Charge at pH 7.4' } },
        },
      },
    })

    return () => { chartRef.current?.destroy() }
  }, [state.peptides, state.themeVersion, state.mode])

  if (state.peptides.filter(p => p.ampScore !== undefined || p.acpScore !== undefined).length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        Run analysis to see sequence space
      </div>
    )
  }

  return (
    <div className="p-4 h-full flex flex-col gap-2">
      <p className="text-xs text-gray-500">GRAVY vs charge -- each dot is a peptide. Color: green = high activity, red = low.</p>
      <div className="flex-1 relative">
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}
