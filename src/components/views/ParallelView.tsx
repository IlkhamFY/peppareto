import { useEffect, useRef } from 'react'
import { usePepPareto } from '../../context/PepParetoContext'
import type { PeptideDescriptors } from '../../types'

const AXES: { key: keyof PeptideDescriptors; label: string }[] = [
  { key: 'length',           label: 'Length' },
  { key: 'mw',               label: 'MW' },
  { key: 'charge',           label: 'Charge' },
  { key: 'gravy',            label: 'GRAVY' },
  { key: 'instabilityIndex', label: 'Instab.' },
  { key: 'ampScore',         label: 'AMP' },
  { key: 'hemolyticScore',   label: 'Hemo.' },
  { key: 'solubilityScore',  label: 'Solub.' },
]

const COLORS = [
  '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
  '#06b6d4', '#84cc16', '#f97316', '#a855f7',
]

function getRange(peptides: PeptideDescriptors[], key: keyof PeptideDescriptors): [number, number] {
  const vals = peptides.map(p => p[key] as number).filter(v => v != null)
  if (vals.length === 0) return [0, 1]
  return [Math.min(...vals), Math.max(...vals)]
}

function norm(val: number | undefined, min: number, max: number): number {
  if (val == null) return 0.5
  if (max === min) return 0.5
  return (val - min) / (max - min)
}

export function ParallelView() {
  const { state } = usePepPareto()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return
    const peptides = state.peptides
    if (peptides.length === 0) return

    const canvas = canvasRef.current
    const rect = containerRef.current.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)

    const W = rect.width
    const H = rect.height
    const padL = 30, padR = 30, padT = 40, padB = 30
    const innerW = W - padL - padR
    const innerH = H - padT - padB

    const ranges = AXES.map(ax => getRange(peptides, ax.key))
    const nAxes = AXES.length
    const axisX = (i: number) => padL + (i / (nAxes - 1)) * innerW

    // Draw axes
    const isDark = document.documentElement.classList.contains('dark')
    const axisColor = isDark ? 'rgba(156,163,175,0.4)' : 'rgba(107,114,128,0.3)'
    const labelColor = isDark ? '#9ca3af' : '#6b7280'

    AXES.forEach((ax, i) => {
      const x = axisX(i)
      ctx.strokeStyle = axisColor
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, padT)
      ctx.lineTo(x, padT + innerH)
      ctx.stroke()

      ctx.fillStyle = labelColor
      ctx.font = '11px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(ax.label, x, padT - 8)

      // Min/max labels
      ctx.font = '9px system-ui'
      const [min, max] = ranges[i]
      ctx.fillText(max.toFixed(1), x, padT - 1)
      ctx.fillText(min.toFixed(1), x, padT + innerH + 10)
    })

    // Draw lines
    peptides.forEach((p, pi) => {
      const color = COLORS[pi % COLORS.length]
      const isPareto = p.paretoRank === 1
      ctx.strokeStyle = isPareto ? color : color + '50'
      ctx.lineWidth = isPareto ? 2 : 1
      ctx.beginPath()
      AXES.forEach((ax, i) => {
        const [min, max] = ranges[i]
        const y = padT + (1 - norm(p[ax.key] as number, min, max)) * innerH
        const x = axisX(i)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
    })
  }, [state.peptides, state.themeVersion])

  if (state.peptides.length === 0) {
    return <div className="flex items-center justify-center h-full text-gray-400">Run analysis first</div>
  }

  return (
    <div ref={containerRef} className="p-4 h-full flex flex-col gap-2">
      <p className="text-xs text-gray-500">Parallel coordinates. Bright lines = Pareto-optimal.</p>
      <div className="flex-1 relative">
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>
    </div>
  )
}
