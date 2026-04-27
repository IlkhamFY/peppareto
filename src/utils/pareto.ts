import type { ParetoObjective } from '../types'

/**
 * Generic Pareto computation — works for PeptideDescriptors or any Record<string, any>.
 * Sets paretoRank (1 = non-dominated, 2 = dominated) and isDominated on each item.
 * Returns the same array (mutated).
 */
export function computePareto<T extends Record<string, unknown>>(
  items: T[],
  objectives: ParetoObjective[]
): T[] {
  const n = items.length
  if (n === 0) return items

  const dominated = new Array<boolean>(n).fill(false)

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let iBetter = 0, jBetter = 0
      for (const obj of objectives) {
        const vi = items[i][obj.key as string] as number | undefined
        const vj = items[j][obj.key as string] as number | undefined
        // Skip if either value is missing (not yet computed)
        if (vi == null || vj == null) continue
        if (obj.direction === 'maximize') {
          if (vi > vj) iBetter++
          else if (vi < vj) jBetter++
        } else {
          if (vi < vj) iBetter++
          else if (vi > vj) jBetter++
        }
      }
      if (iBetter > 0 && jBetter === 0) {
        dominated[j] = true
      } else if (jBetter > 0 && iBetter === 0) {
        dominated[i] = true
      }
    }
  }

  items.forEach((item, i) => {
    (item as Record<string, unknown>)['paretoRank'] = dominated[i] ? 2 : 1
    ;(item as Record<string, unknown>)['isDominated'] = dominated[i]
  })

  return items
}
