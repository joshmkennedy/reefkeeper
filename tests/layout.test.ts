import assert from 'node:assert/strict'
import { test } from 'node:test'
import { entry, currentReef, reefMaps, reefs, route, seed, terrainError, type Point } from '../src/layout.ts'

test('the reef picker and game share the same sampled courses and formations', () => {
  assert.equal(reefMaps[0], currentReef)
  assert.equal(currentReef.entries[0], entry)
  assert.equal(currentReef.routes[0], route)
  assert.equal(currentReef.seed, seed)
  assert.equal(currentReef.reefs, reefs)

  for (const map of reefMaps) {
    const preview = { ...map }
    for (const key of ['entries', 'routes', 'lanes', 'seed', 'reefs'] as const) {
      assert.equal(preview[key], map[key], `${map.name} ${key}`)
    }
  }
})

test('each expansion reef spans both axes and every gate has a continuous route to the seed', () => {
  assert.equal(currentReef.id, 'temple')
  assert.equal(new Set(reefMaps.map((map) => map.id)).size, 5)

  for (const map of reefMaps.slice(1)) {
    assert.ok(map.bounds.x > currentReef.bounds.x && map.bounds.z > currentReef.bounds.z)
    for (const gate of map.entries) {
      assert.ok(map.routes.some((route) => route[0] === gate))
      assert.equal(terrainError(gate, map), 'Keep the gate and seed clear')
    }
    assert.equal(terrainError(map.seed, map), 'Keep the gate and seed clear')

    const points = map.lanes.flat()
    for (const axis of ['x', 'z'] as const) {
      const positions = points.map((p) => p[axis])
      const low = Math.min(...positions)
      const high = Math.max(...positions)
      assert.ok(low >= -map.bounds[axis] && high <= map.bounds[axis])
      // Every map should use at least two thirds of each playable dimension.
      assert.ok(high - low > 2 * map.bounds[axis] * (2 / 3))
    }

    for (const route of map.routes) {
      assert.ok(map.entries.includes(route[0]))
      assert.deepEqual(route.at(-1), map.seed)
      let previousHeading = 0
      for (let i = 1; i < route.length; i++) {
        const dx = route[i].x - route[i - 1].x
        const dz = route[i].z - route[i - 1].z
        const step = Math.hypot(dx, dz)
        assert.ok(step > 0 && step < 0.2, `${map.id} gap at ${i}`)
        const heading = Math.atan2(dz, dx)
        if (i > 1) {
          assert.ok(Math.cos(heading - previousHeading) > 0.94, `${map.id} abrupt turn at ${i}`)
        }
        previousHeading = heading
      }
    }
  }
})

test('the chart and seabed cover every swim segment exactly once, including shared lanes', () => {
  function edges(points: Point[]) {
    return points.slice(1).map((p, i) => [points[i].x, points[i].z, p.x, p.z].join(','))
  }

  for (const map of reefMaps) {
    const drawn = map.lanes.flatMap(edges)
    assert.equal(new Set(drawn).size, drawn.length, map.name)
    assert.deepEqual(new Set(drawn), new Set(map.routes.flatMap(edges)), map.name)
  }
})

test('landmark reefs leave open water on both sides of the new paths', () => {
  for (const map of reefMaps.slice(1)) {
    for (const reef of map.reefs) {
      assert.equal(terrainError(reef, map), 'Move off the rocks')
      for (const lane of map.lanes) {
        assert.ok(lane.every((p) => (p.x - reef.x) ** 2 + (p.z - reef.z) ** 2 > (reef.radius + 2) ** 2))
      }
    }
  }
})
