import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, onRoute } from '../src/game.ts'
import { currentReef, route } from '../src/layout.ts'
import { Expedition } from '../src/expedition.ts'

test('the preview matches all five waves and large swimmers trade speed for health', () => {
  for (let wave = 1; wave <= 5; wave++) {
    const game = new Game()
    game.wave = wave
    const preview = game.preview
    const seen = new Map<number, (typeof game.enemies)[number]>()
    game.start()
    // Record the complete spawn list without ending the wave on a seed leak.
    game.health = 100
    for (let i = 0; i < 100 && game.phase === 'wave'; i++) {
      game.update(1)
      for (const enemy of game.enemies) {
        seen.set(enemy.id, enemy)
      }
    }

    for (const { kind, count, large } of preview) {
      const group = [...seen.values()].filter((e) => e.kind === kind)
      assert.equal(group.length, count)
      assert.equal(group.filter((e) => e.variant === 'large').length, large)
      const standard = game.enemyStats(kind, 'standard')
      const bigger = game.enemyStats(kind, 'large')
      assert.ok(bigger.hp > standard.hp)
      assert.ok(bigger.speed < standard.speed)
      for (const enemy of group) {
        const stats = game.enemyStats(kind, enemy.variant)
        assert.equal(enemy.hp, stats.hp)
        assert.equal(enemy.speed, stats.speed)
      }
    }
  }
})

test('a slowed swimmer damages each exposed turret once and leaves nearby turrets unharmed', () => {
  const game = new Game()
  const beside = { x: route[30].x, z: route[30].z + 1.7 }
  assert.equal(onRoute(beside), false)
  assert.equal(onRoute(route[30]), true)
  for (const p of [route[30], route[46], beside]) {
    assert.ok(game.plant(p, 'anemone'))
  }
  const [first, second, safe] = game.turrets
  game.start()
  game.update(0.9)
  assert.ok(game.enemies[0].slow > 0)
  assert.equal(first.hp, 90)
  assert.equal(second.hp, 100)
  game.update(0.25)
  assert.equal(first.hp, 90)
  assert.equal(second.hp, 100)
  // With the longer slow, the next dart reaches the first turret as the leader reaches the second.
  game.update(0.25)
  assert.equal(first.hp, 80)
  assert.equal(second.hp, 90)
  game.update(0.5)
  assert.equal(first.hp, 80)
  assert.equal(second.hp, 80)
  assert.equal(safe.hp, 100)
})

test('contact damage is frame independent and removes a destroyed turret without a refund', () => {
  for (const frames of [1, 120, 720]) {
    const game = new Game()
    assert.ok(game.plant(route[30], 'anemone'))
    const [turret] = game.turrets
    game.start()
    for (let i = 0; i < frames; i++) {
      game.update(12 / frames)
    }
    assert.equal(turret.hp, 0)
    assert.equal(game.turrets.length, 0)
    assert.equal(game.pearls, 40)
    assert.equal(game.upgrade(turret.id), false)
    assert.equal(game.sell(turret.id), false)
    assert.ok(game.plant(route[30], 'anemone'))
  }
})

test('upgrades retain damage and surviving turrets regrow between waves', () => {
  const game = new Game()
  game.plant(route[30], 'coral')
  const [turret] = game.turrets
  game.start()
  game.update(0.6)
  assert.equal(turret.hp, 90)
  assert.ok(game.upgrade(turret.id))
  assert.equal(turret.maxHp, 135)
  assert.equal(turret.hp, 125)
  game.update(100)
  assert.equal(game.phase, 'reward')
  assert.ok(turret.hp > 0 && turret.hp < turret.maxHp)
  assert.ok(game.choose(0))
  assert.equal(turret.hp, turret.maxHp)
})

test('a turret planted directly under a live enemy is exposed immediately', () => {
  const game = new Game()
  game.start()
  game.update(1)
  const [dart] = game.enemies
  assert.ok(game.plant(dart, 'coral'))
  game.update(1 / 60)
  assert.equal(game.turrets[0].hp, 90)
})

test('a swimmer cutting the inside of a bend respects the planting warning', () => {
  const lane = Array.from({ length: 61 }, (_, i) => ({
    x: (i - 30) / 10,
    z: Math.abs(i - 30) * 0.003,
  }))
  const map = { ...currentReef, routes: [lane], lanes: [lane], entries: [lane[0]], seed: lane.at(-1)!, reefs: [] }

  for (const exposed of [false, true]) {
    const { colony } = new Expedition({ seed: 1 })
    const game = new Game(map, undefined, { colony, encounters: [1] })
    game.start()
    game.update(1 / 60)

    // One tick spans two segments. Its chord passes slightly closer to the
    // inside bank than either of the two lane segments used during planting.
    const swimmer = game.enemies[0]
    Object.assign(swimmer, { distance: 2.95, x: -0.05, z: 0.0015, speed: 6 })
    assert.ok(game.plant({ x: 0, z: exposed ? 0.899 : 0.901 }, 'coral'))
    const [turret] = game.turrets
    assert.equal(turret.exposed, exposed)
    game.update(1 / 60)
    assert.equal(turret.hp, exposed ? 90 : 100)
  }
})
