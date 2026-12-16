import type { Point } from './layout.ts'

// Store only the low rim of each solid ledge. Ground cover, shadows and
// overhanging plants don't occupy space on the seabed.
export function rockFootprints(initialRims?: Point[][]) {
  const rocks: { rim: Point[]; left: number; right: number; back: number; front: number }[] = []

  function add(rim: Point[]) {
    const x = rim.map((p) => p.x)
    const z = rim.map((p) => p.z)
    rocks.push({
      rim,
      left: Math.min(...x),
      right: Math.max(...x),
      back: Math.min(...z),
      front: Math.max(...z),
    })
  }

  if (initialRims) {
    for (const rim of initialRims) {
      add(rim)
    }
  }

  function contains({ x, z }: Point) {
    for (const { rim, left, right, back, front } of rocks) {
      if (x < left || x > right || z < back || z > front) {
        continue
      }

      // A horizontal ray crosses an odd number of edges inside the outline.
      let inside = false
      let a = rim[rim.length - 1]
      for (const b of rim) {
        if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) {
          inside = !inside
        }
        a = b
      }
      if (inside) {
        return true
      }
    }
    return false
  }

  function exportRims() {
    return rocks.map((rock) => rock.rim)
  }

  return { add, contains, exportRims }
}
