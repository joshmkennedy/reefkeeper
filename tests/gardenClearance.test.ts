import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gardenClearance } from '../src/gardenClearance.ts'
import { reefMaps, type Point } from '../src/layout.ts'

test('foliage clearance matches a full lane scan up to the largest colony reach', () => {
  const reach = 4.3
  for (const map of reefMaps) {
    const clearance = gardenClearance(map, reach)
    const samples = map.lanes.flatMap((lane) => lane.filter((_, i) => i % 3 === 0))
    const temple = map.id === 'temple'

    function check({ x, z }: Point) {
      let nearest = Infinity
      for (const p of samples) {
        nearest = Math.min(nearest, (p.x - x) ** 2 + (p.z - z) ** 2)
      }
      const distance = Math.min(
        Math.sqrt(nearest),
        Math.hypot(map.seed.x - x, map.seed.z - z) - 1.1,
        ...map.entries.map((gate) => Math.hypot(gate.x - x, gate.z - z) - (temple ? 0.7 : 1.4)),
      )
      assert.equal(clearance({ x, z }), Math.min(reach, distance - (temple ? 0 : 0.2)), map.name)
    }

    check(map.seed)
    map.entries.forEach(check)
    map.reefs.forEach(check)
    // Include cell boundaries, negative coordinates and empty perimeter cells.
    for (let x = -map.bounds.x - 4; x <= map.bounds.x + 4; x += 2) {
      for (let z = -map.bounds.z - 4; z <= map.bounds.z + 4; z += 2) {
        check({ x, z })
      }
    }
  }
})
