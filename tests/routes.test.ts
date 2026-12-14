import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, onRoute } from '../src/game.ts'
import { currentReef, reefMaps, type Reef } from '../src/layout.ts'

test('the wave guide matches the actual distribution across one, two and three routes', () => {
  for (const map of reefMaps) {
    const game = new Game(map)
    // Let all swimmers reach the seed so every spawn can be counted.
    game.health = 1000
    for (let wave = 1; wave <= 5; wave++) {
      assert.equal(game.wave, wave)
      const counts = game.routeCounts
      assert.equal(counts.length, map.routes.length)
      assert.equal(
        counts.reduce((sum, n) => sum + n, 0),
        game.remaining,
      )
      assert.ok(Math.min(...counts) > 0)
      assert.ok(Math.max(...counts) - Math.min(...counts) <= 1)

      const seen = map.routes.map(() => new Set<number>())
      assert.ok(game.start())
      for (let second = 0; game.phase === 'wave' && second < 180; second++) {
        game.update(1)
        for (const enemy of game.enemies) {
          seen[enemy.routeIndex].add(enemy.id)
        }
      }

      assert.deepEqual(
        seen.map((ids) => ids.size),
        counts,
        map.name,
      )
      assert.equal(game.remaining, 0)
      if (wave < 5) {
        assert.ok(game.choose(0))
      } else {
        assert.equal(game.phase, 'won')
      }
    }
  }
})

test('swimmers emerge from their assigned gates and travel both sides of the atoll', () => {
  for (const id of ['ember', 'mirror', 'crown']) {
    const map = reefMaps.find((m) => m.id === id)!
    const game = new Game(map)
    const entered = new Set<number>()
    const separated = new Set<number>()
    game.start()
    for (let frame = 0; frame < 60 * 90 && game.phase === 'wave'; frame++) {
      game.update(1 / 60)
      for (const enemy of game.enemies) {
        const index = enemy.routeIndex
        if (!entered.has(index)) {
          const gate = map.routes[index][0]
          assert.ok(Math.hypot(enemy.x - gate.x, enemy.z - gate.z) < 0.2)
          entered.add(index)
        }
        if (id === 'ember' && frame % 30 === 0 && !separated.has(index)) {
          const otherSide = map.routes[1 - index]
          if (otherSide.every((p) => Math.hypot(enemy.x - p.x, enemy.z - p.z) > 3)) {
            separated.add(index)
          }
        }
      }
    }
    assert.equal(entered.size, map.routes.length)
    if (id === 'ember') {
      assert.equal(map.entries.length, 1)
      assert.equal(separated.size, 2)
    }
    assert.equal(game.phase, 'lost')
    assert.equal(game.health, 0)
  }
})

// A dart on the short route spawns later, travels less, and still reaches the seed first.
function unequalRoutes(): Reef {
  const routes = [-14, 7].map((x) =>
    Array.from({ length: Math.abs(x) * 10 + 1 }, (_, i) => ({ x: x - (Math.sign(x) * i) / 10, z: 0 })),
  )
  return {
    ...currentReef,
    routes,
    lanes: routes,
    entries: routes.map((path) => path[0]),
    seed: { x: 0, z: 0 },
    reefs: [],
  }
}

test('First and Last use remaining path length, and Strong breaks ties in favor of the leader', () => {
  for (const target of ['first', 'last', 'strong'] as const) {
    const game = new Game(unequalRoutes())
    game.start()
    game.update(1.7)
    assert.equal(game.enemies.length, 2)
    assert.ok(game.plant({ x: 0, z: 3 }, 'spore'))
    assert.ok(game.setTarget(game.turrets[0].id, target))
    game.update(1 / 60)
    const expected = game.enemies.find((e) => e.routeIndex === (target === 'last' ? 0 : 1))!
    assert.equal(game.shots[0].to.x, expected.x)
  }
})

test('each route leaks only when its own endpoint is reached', () => {
  const game = new Game(unequalRoutes())
  game.start()
  game.update(2.2)
  assert.equal(game.health, 9)
  assert.equal(game.remaining, 9)
  assert.deepEqual(
    game.enemies.map((e) => e.routeIndex),
    [0, 0],
  )
  game.update(0.4)
  assert.equal(game.health, 8)
  assert.equal(game.remaining, 8)
})

test('placement and contact checks include the second gate and its exclusive lane', () => {
  const map = unequalRoutes()
  const game = new Game(map)
  assert.equal(game.plant(map.entries[1], 'anemone'), false)
  const spot = { x: 4.5, z: 0 }
  assert.ok(onRoute(spot, map))
  assert.ok(!onRoute({ x: 4.5, z: 1.5 }, map))
  assert.ok(game.plant(spot, 'anemone'))
  game.start()
  game.update(0.8)
  assert.equal(game.turrets[0].hp, 100)
  game.update(20)
  assert.equal(game.turrets[0].hp, 50)
})
