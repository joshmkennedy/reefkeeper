import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/game.ts'
import { currentReef, route } from '../src/layout.ts'

const step = 1 / 60

test('rounding to the last route sample is safe and does not trigger an early leak', () => {
  const path = route.slice(0, 18)
  const game = new Game({ ...currentReef, routes: [path], lanes: [path], seed: path.at(-1)! })
  game.start()
  game.update(step)

  // 1.7 is less than 17 * 0.1, but 1.7 / 0.1 rounds to exactly 17.
  const swimmer = game.enemies[0]
  swimmer.distance = 1.7
  swimmer.speed = 0
  game.update(step)
  assert.deepEqual({ x: swimmer.x, z: swimmer.z }, game.map.seed)
  assert.ok(Number.isFinite(swimmer.heading))
  assert.equal(game.health, game.maxHealth)

  swimmer.speed = 1
  game.update(step)
  assert.equal(game.health, game.maxHealth - 1)
  assert.equal(game.enemies.length, 0)
})

test('defeat removes the leaking swimmer, leaves survivors and never awards a kill', () => {
  for (const health of [1, 10]) {
    const game = new Game()
    game.health = health
    game.start()
    game.update(100)

    assert.equal(game.phase, 'lost')
    assert.equal(game.enemies.length, 10 - health)
    assert.equal(game.remaining, 10 - health)
    assert.deepEqual(game.kills, [])
    assert.equal(game.pearls, 60)
  }
})

test('a long update reports each kill once, including the one that finishes the wave', () => {
  const game = new Game()
  assert.ok(game.plant({ x: -4, z: -1 }, 'coral'))
  assert.equal(game.turrets[0].exposed, false)
  const expected = game.remaining
  game.start()
  game.update(100)

  assert.equal(game.phase, 'reward')
  assert.equal(game.kills.length, expected)
  assert.ok(game.kills.every(({ x, z }) => Number.isFinite(x) && Number.isFinite(z)))
  game.update(0)
  assert.deepEqual(game.kills, [])
})

test('a spore kill records the moving victim’s position and clears on the next update', () => {
  const game = new Game()
  assert.ok(game.plant(route[45], 'spore'))
  game.start()
  game.update(0.2)
  const [enemy] = game.enemies
  const [shot] = game.shots
  assert.ok(game.sell(game.turrets[0].id))
  assert.equal(shot.fromTower, true)
  assert.deepEqual(game.kills, [])

  game.update(0.4)
  assert.deepEqual(game.kills, [{ x: enemy.x, z: enemy.z }])
  assert.notDeepEqual(game.kills[0], shot.to)
  game.update(step)
  assert.deepEqual(game.kills, [])
})

test('chain hops have distinct origins even when their coordinates match a turret', () => {
  const game = new Game()
  game.start()
  game.update(1.9)
  const spot = route[30]
  for (const enemy of game.enemies) {
    Object.assign(enemy, spot, { distance: 3, speed: 0 })
  }
  assert.ok(game.plant(spot, 'coral'))
  assert.equal(game.turrets[0].exposed, true)
  game.update(step)
  assert.ok(game.sell(game.turrets[0].id))

  assert.deepEqual(
    game.shots.map((shot) => shot.from),
    [spot, spot, spot],
  )
  assert.deepEqual(
    game.shots.map((shot) => shot.fromTower),
    [true, false, false],
  )
  assert.deepEqual(
    game.enemies.map((enemy) => enemy.hp),
    [23 - 8, 23 - 8 * 0.7, 23 - 8 * 0.7 ** 2],
  )
})
