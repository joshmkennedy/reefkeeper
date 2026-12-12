import type { Level, Point } from './layout.ts'

// Return the clearance available for foliage, capped at its maximum reach.
// Index each sample in every cell it can affect so placement needs one lookup.
export function gardenClearance(map: Level, reach: number) {
  const cell = 2
  const margin = map.id === 'temple' ? 0 : 0.2
  const gateRadius = map.id === 'temple' ? 0.7 : 1.4
  const radius = reach + margin
  const rows = new Map<number, Map<number, Point[]>>()

  for (const lane of map.lanes) {
    // Preserve the garden's original sampling density on each branch.
    for (let i = 0; i < lane.length; i += 3) {
      const p = lane[i]
      const left = Math.floor((p.x - radius) / cell)
      const right = Math.floor((p.x + radius) / cell)
      const bottom = Math.floor((p.z + radius) / cell)
      for (let z = Math.floor((p.z - radius) / cell); z <= bottom; z++) {
        const row = rows.get(z) ?? new Map<number, Point[]>()
        rows.set(z, row)
        for (let x = left; x <= right; x++) {
          const bucket = row.get(x) ?? []
          bucket.push(p)
          row.set(x, bucket)
        }
      }
    }
  }

  return ({ x, z }: Point) => {
    const nearby = rows.get(Math.floor(z / cell))?.get(Math.floor(x / cell))
    let best = radius ** 2
    if (nearby) {
      for (const p of nearby) {
        best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2)
      }
    }

    let clearance = Math.min(Math.sqrt(best), Math.hypot(x - map.seed.x, z - map.seed.z) - 1.1)
    for (const gate of map.entries) {
      clearance = Math.min(clearance, Math.hypot(x - gate.x, z - gate.z) - gateRadius)
    }
    return clearance - margin
  }
}
