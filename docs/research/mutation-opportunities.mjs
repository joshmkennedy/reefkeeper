// Run with node --experimental-strip-types docs/research/mutation-opportunities.mjs
// Observe existing events only. Hypothetical sparks never affect combat.
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { Game } from '../../src/game.ts'
import { createGarden } from '../../src/garden.ts'
import { currentReef } from '../../src/layout.ts'

assert.equal(currentReef.id, 'temple')
const { onRock } = createGarden(new Scene())

function opening() {
  const game = new Game(currentReef, onRock)
  assert.ok(game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(game.plant({ x: 8, z: 0 }, 'coral'))
  return game
}

// Compare requiring a hit on the original swimmer against accepting any next primary hit.
// We track only the left-to-right transfer, with one slot and a fresh timer on replacement.
function relay(priority, seconds) {
  const game = opening()
  const [left, right] = game.turrets
  assert.ok(game.setTarget(left.id, priority))
  const rows = []
  for (let wave = 1; wave <= 5; wave++) {
    assert.ok(game.start())
    let target
    let streak = 0
    let source = 0
    let same = 0
    let any = 0
    let tick = 0
    let specific
    let general

    while (game.phase === 'wave') {
      game.update(1 / 60)
      tick++
      for (const shot of game.fired) {
        if (!shot.fromTower) {
          continue
        }

        if (shot.fromId === left.id) {
          streak = target === shot.toId ? streak + 1 : 1
          target = shot.toId
          if (streak % 3 === 0) {
            source++
            specific = { target, until: tick + seconds * 60 }
            general = specific
          }
        } else if (shot.fromId === right.id) {
          if (specific && tick <= specific.until && shot.toId === specific.target) {
            same++
            specific = undefined
          }
          if (general && tick <= general.until) {
            any++
            general = undefined
          }
        }
      }
    }

    rows.push({ wave, source, same, any, health: game.health })
    if (game.phase !== 'reward') {
      break
    }
    assert.ok(game.choose(0))
    assert.ok(game.upgrade(wave % 2 === 1 ? left.id : right.id))
  }
  return rows
}

function exposure(x, z) {
  const game = opening()
  for (let wave = 1; wave <= 2; wave++) {
    assert.ok(game.start())
    game.update(150)
    assert.ok(game.choose(0))
    if (wave === 1) {
      assert.ok(game.upgrade(game.turrets[0].id))
    }
  }

  assert.ok(game.plant({ x, z }, 'anemone'))
  const plant = game.turrets.at(-1)
  assert.ok(game.start())
  let stuns = 0
  while (game.phase === 'wave') {
    const before = plant.disabledUntil
    game.update(1 / 60)
    if (plant.disabledUntil > before) {
      stuns++
    }
  }
  return { x, z, exposed: plant.exposed, stuns, plantHP: plant.hp, seedHP: game.health }
}

for (const priority of ['first', 'strong']) {
  for (const seconds of [3, 6, 12]) {
    console.log({ priority, seconds })
    console.table(relay(priority, seconds))
  }
}

console.table([exposure(-20, -6), exposure(-6, 0), exposure(4, 1), exposure(5, 1)])
