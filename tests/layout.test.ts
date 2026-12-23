import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reefEncounters } from '../src/encounters.ts'
import { chartVersionFor, currentCharts, currentCombatVersion } from '../src/expeditionTypes.ts'
import { Game, onRoute } from '../src/game.ts'
import { gardenCollision } from '../src/garden.ts'
import { battleMap, entry, currentReef, reefMaps, reefs, route, seed, terrainError, type Point } from '../src/layout.ts'

const layouts = reefMaps.flatMap(({ id }) => currentCharts(id).map(chart => battleMap(id, chart)))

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

test('each reef spans both axes and every gate has a continuous route to the seed', () => {
  assert.equal(currentReef.id, 'temple')
  assert.equal(new Set(reefMaps.map((map) => map.id)).size, 5)

  for (const map of layouts) {
    if (map.id !== 'temple') {
      assert.ok(map.bounds.x > currentReef.bounds.x && map.bounds.z > currentReef.bounds.z)
    }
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
      // Temple has a wider border for its colonnade.
      const fraction = map.id === 'temple' && axis === 'z' ? 0.55 : 2 / 3
      assert.ok(high - low > 2 * map.bounds[axis] * fraction, `${map.name} chart ${map.alternate ?? 4} on ${axis}`)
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

  for (const map of layouts) {
    const drawn = map.lanes.flatMap(edges)
    assert.equal(new Set(drawn).size, drawn.length, map.name)
    assert.deepEqual(new Set(drawn), new Set(map.routes.flatMap(edges)), map.name)
  }
})

test('landmark reefs leave open water on both sides of the new paths', () => {
  for (const map of layouts.filter(map => map !== currentReef)) {
    for (const reef of map.reefs) {
      assert.equal(terrainError(reef, map), 'Move off the rocks')
      for (const lane of map.lanes) {
        assert.ok(lane.every((p) => (p.x - reef.x) ** 2 + (p.z - reef.z) ** 2 > (reef.radius + 2) ** 2))
      }
    }
  }
})

test('the same schools get distinct paths while preserving gate and lane counts', () => {
  for (const map of layouts) {
    const original = battleMap(map.id)
    assert.equal(map.entries.length, original.entries.length)
    assert.equal(map.routes.length, original.routes.length)
    assert.equal(map.lanes.length, original.lanes.length)
    for (const [i, route] of map.routes.entries()) {
      const reference = original.routes[i]
      assert.ok(map.entries.includes(route[0]))
      assert.deepEqual(route.at(-1), map.seed)
      if (map.alternate) {
        assert.ok(route.some((p, j) => reference[j] && Math.hypot(p.x - reference[j].x, p.z - reference[j].z) > 5))
      }
    }
  }
})

test('all 243 expeditions are reachable with unchanged waves and previous charts', () => {
  const combinations = new Set<string>()
  for (let seed = 0; seed < 4000; seed++) {
    const charts = reefMaps.map(({ id }) => chartVersionFor(currentCombatVersion, id, seed))
    combinations.add(charts.join(''))
  }
  assert.equal(combinations.size, 243)

  for (const { id } of reefMaps) {
    for (let seed = 0; seed < 32; seed++) {
      assert.equal(chartVersionFor(22, id, seed), 4)
      assert.deepEqual(reefEncounters(id, seed, currentCombatVersion), reefEncounters(id, seed, 22))
    }
  }
})

test('Kelp alternates the long side and has a truly equal split', () => {
  const [south, north, equal] = currentCharts('kelp').map(chart => battleMap('kelp', chart))
  assert.ok(south.routes[0].length > south.routes[1].length)
  assert.ok(north.routes[1].length > north.routes[0].length)
  assert.equal(equal.routes[0].length, equal.routes[1].length)
  for (const { lanes } of [south, north, equal]) {
    const [, bottom, top] = lanes
    assert.ok(bottom[Math.floor(bottom.length / 2)].z > top[Math.floor(top.length / 2)].z)
  }
})

test('only the third Mirror layout retains its first draft, including its collision shelves', () => {
  for (const { id } of reefMaps) {
    const [, second, third] = currentCharts(id)
    assert.notEqual(battleMap(id, 5), battleMap(id, second))
    assert.equal(battleMap(id, 6) === battleMap(id, third), id === 'mirror')
  }
})

test('Ember and Crown have plantable banks that cover two paths away from the endpoints', () => {
  const banks = [
    ['ember', 7, [[-11, -9]]],
    ['ember', 8, [[-10, 7], [14, -5]]],
    ['crown', 7, [[-8, 8], [15, 13]]],
    ['crown', 8, [[19, -9], [9, 10]]],
  ] as const

  for (const [reef, chart, points] of banks) {
    const map = battleMap(reef, chart)
    const game = new Game(map, gardenCollision(map))
    const reach = game.range('coral', 1)
    for (const [x, z] of points) {
      const withinReach = (p: Point) => Math.hypot(p.x - x, p.z - z) <= reach
      assert.ok(!game.siteError({ x, z }) && !onRoute({ x, z }, map))
      assert.ok(![...map.entries, map.seed].some(withinReach))
      assert.equal(map.routes.filter(route => route.some(withinReach)).length, 2)
    }
  }
})
