import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, type Target } from '../src/game.ts'
import { reefs, route, type Point } from '../src/layout.ts'

const leftBend = { x: -4, z: -1 }
const rightBend = { x: 8, z: 0 }
const middle = { x: 4, z: 5 }

test('free placement accepts a lane point and arbitrary offsets but rejects overlap and bad terrain', () => {
  const game = new Game()
  const point = { ...route[100] }

  for (const invalid of [reefs[0], route[0], route.at(-1)!, { x: 9999, z: 0 }, { x: NaN, z: 0 }, { x: 0, z: Infinity }]) {
    assert.ok(game.placementError(invalid, 'coral'))
    assert.equal(game.plant(invalid, 'coral'), false)
  }

  assert.equal(game.pearls, 60)
  assert.equal(game.placementError(point, 'coral'), null)
  assert.ok(game.plant(point, 'coral'))
  point.x += 1.34
  assert.ok(game.placementError(point, 'coral'))
  assert.equal(game.plant(point, 'coral'), false)
  point.x += 0.02
  assert.ok(game.plant(point, 'coral'))
  assert.equal(game.turrets[0].x, route[100].x)
  assert.equal(game.turrets[1].x, point.x)
  assert.notEqual(game.turrets[0].id, game.turrets[1].id)
})

test('building is reversible, combat sales cost pearls, and sold IDs stay invalid', () => {
  const game = new Game()
  assert.ok(game.plant(leftBend, 'anemone'))
  const first = game.turrets[0].id
  assert.equal(game.setTarget(first, 'strong'), false)
  assert.ok(game.upgrade(first))
  assert.ok(game.upgrade(first))
  assert.equal(game.upgrade(first), false)
  assert.equal(game.pearls, 0)
  assert.ok(game.placementError(rightBend, 'coral'))
  assert.equal(game.plant(rightBend, 'coral'), false)
  assert.ok(game.sell(first))
  assert.equal(game.pearls, 60)

  assert.ok(game.start())
  assert.ok(game.plant(leftBend, 'coral'))
  const second = game.turrets[0].id
  assert.equal(game.sell(first), false)
  assert.equal(game.upgrade(first), false)
  assert.equal(game.setTarget(first, 'last'), false)
  assert.ok(game.upgrade(second))
  assert.equal(game.pearls, 6)
  assert.ok(game.sell(second))
  assert.equal(game.pearls, 44)
})

test('unguarded seed falls to the final dart and remains lost', () => {
  const game = new Game()
  assert.deepEqual(game.preview, [{ kind: 'dart', count: 10, large: 2 }])
  assert.equal(game.remaining, 10)
  game.start()
  assert.equal(game.start(), false)
  game.update(1)
  assert.equal(game.remaining, 10)
  assert.equal(game.enemies.length, 2)
  game.update(100)
  assert.equal(game.phase, 'lost')
  assert.equal(game.health, 0)
  assert.equal(game.plant(leftBend, 'coral'), false)
  assert.equal(game.start(), false)
  assert.equal(game.choose(0), false)
  game.update(100)
  assert.equal(game.health, 0)
  assert.equal(new Game().health, 10)
})

test('first, strong and last change the actual target of a shot in a live wave', () => {
  const priorities: Target[] = ['first', 'strong', 'last']
  for (const [index, target] of priorities.entries()) {
    const game = new Game()
    game.start()
    game.update(1.9)
    assert.equal(game.enemies.length, 3)
    game.enemies[0].hp -= 1
    game.enemies[2].hp -= 1
    assert.ok(game.plant(route[52], 'spore'))
    const turret = game.turrets[0]
    assert.equal(turret.target, 'first')
    assert.ok(game.setTarget(turret.id, target))
    game.update(1 / 60)
    const { x, z } = game.enemies[index]
    assert.deepEqual(game.shots[0].to, { x, z })
  }
})

test('different frame intervals produce the same combat state and shot history', () => {
  const single = new Game()
  const split = new Game()
  for (const game of [single, split]) {
    assert.ok(game.plant(route[45], 'anemone'))
    assert.ok(game.plant(leftBend, 'coral'))
    game.start()
  }

  single.update(0.2)
  for (let i = 0; i < 6; i++) {
    split.update(1 / 30)
  }

  assert.ok(single.enemies.some((e) => e.slow > 0))
  assert.ok(single.shots.length > 0)
  assert.deepEqual(single.enemies, split.enemies)
  assert.deepEqual(single.shots, split.shots)
  assert.equal(single.pearls, split.pearls)
})

test('a clear pays once, waits for one choice and only then advances the preview', () => {
  const game = new Game()
  game.plant(leftBend, 'coral')
  const turret = game.turrets[0]
  game.start()
  game.update(100)
  assert.equal(game.phase, 'reward')
  assert.equal(game.remaining, 0)
  assert.equal(game.wave, 1)
  assert.equal(game.rewards.length, 3)
  assert.equal(game.pearls, 72)
  assert.equal(game.plant(rightBend, 'anemone'), false)
  assert.equal(game.upgrade(turret.id), false)
  assert.equal(game.sell(turret.id), false)
  assert.equal(game.setTarget(turret.id, 'strong'), false)
  assert.equal(game.start(), false)
  assert.equal(game.choose(-1), false)
  game.update(100)
  assert.equal(game.pearls, 72)

  const before = game.stats('coral', 1)
  const chosen = game.rewards[1]
  assert.ok(game.choose(1))
  assert.equal(game.choose(1), false)
  assert.deepEqual(game.blessings, [chosen])
  assert.equal(game.stats('coral', 1).range, before.range + 1.3)
  assert.equal(game.wave, 2)
  assert.equal(game.rewards.length, 0)
  assert.equal(game.remaining, 17)
  assert.deepEqual(game.preview, [
    { kind: 'jelly', count: 12, large: 2 },
    { kind: 'puffer', count: 5, large: 1 },
  ])
})

test('mixed plantings and reinvestment protect the seed through five waves', () => {
  const game = new Game()
  assert.ok(game.plant(leftBend, 'coral'))
  assert.ok(game.plant(rightBend, 'anemone'))
  for (let wave = 1; wave <= 5; wave++) {
    assert.equal(game.wave, wave)
    assert.ok(game.start())
    game.update(100)
    assert.equal(game.health, game.maxHealth)
    if (wave < 5) {
      assert.ok(game.choose(0))
      if (wave === 1) {
        assert.ok(game.plant(middle, 'spore'))
      } else {
        assert.ok(game.upgrade(game.turrets[wave === 3 ? 2 : 0].id))
      }
    }
  }
  assert.equal(game.phase, 'won')
  assert.equal(game.remaining, 0)
  assert.equal(game.start(), false)
  assert.equal(game.choose(0), false)
})

test('covering multiple bends and upgrading both change the result', () => {
  function run(first: Point, second: Point, upgrade: boolean) {
    const game = new Game()
    assert.ok(game.plant(first, 'coral'))
    assert.ok(game.plant(second, 'coral'))
    for (let i = 0; i < 5; i++) {
      game.start()
      game.update(100)
      if (game.phase !== 'reward') {
        break
      }
      game.choose(0)
      if (upgrade) {
        assert.ok(game.upgrade(game.turrets[i % 2].id))
      }
    }
    return game.phase
  }

  assert.equal(run(leftBend, rightBend, true), 'won')
  assert.equal(run({ x: -20, z: -8 }, { x: -19, z: -7 }, true), 'lost')
  assert.equal(run(leftBend, rightBend, false), 'lost')
})

test('a spore travels before it lands and pays once even if its pod was sold', () => {
  const game = new Game()
  game.plant(route[45], 'spore')
  game.start()
  game.update(0.2)
  assert.equal(game.shots.length, 1)
  assert.equal(game.enemies[0].hp, game.enemies[0].maxHp)
  assert.ok(game.sell(game.turrets[0].id))
  const balance = game.pearls
  game.update(0.4)
  assert.equal(game.shots.length, 0)
  assert.equal(game.enemies.length, 0)
  assert.equal(game.pearls, balance + 1)
  assert.equal(game.remaining, 9)
})

test('displayed damage, range and cooldown include upgrades and expedition bonuses', () => {
  const game = new Game()
  const base = game.stats('coral', 1)
  assert.ok(game.plant(leftBend, 'coral'))
  assert.ok(game.plant(rightBend, 'coral'))
  game.start()
  game.update(100)
  assert.ok(game.choose(0))
  assert.ok(game.upgrade(game.turrets[0].id))
  const improved = game.stats('coral', 2)
  assert.equal(improved.damage, base.damage * 1.85 * 1.2)
  assert.equal(improved.range, base.range + 0.65)
  assert.equal(improved.cooldown, base.cooldown)
  game.start()
  game.update(100)
  assert.ok(game.choose(0))
  assert.equal(game.stats('coral', 2).cooldown, base.cooldown / 1.2)
})
