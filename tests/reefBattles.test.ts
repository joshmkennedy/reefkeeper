import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/game.ts'
import { reefMaps } from '../src/layout.ts'

// Play a legal five-wave expedition with the normal budget and seed health.
// These are examples of viable placements, not constraints on how to win.
function clearWave(game: Game, blessing?: number) {
  assert.ok(game.start())
  game.update(180)
  if (blessing === undefined) {
    assert.equal(game.phase, 'won')
  } else {
    assert.ok(game.choose(blessing), `Failed to clear wave ${game.wave}`)
  }
}

for (const [id, coral, anemone, spore] of [
  ['temple', [-18, -4], [-18, -7], [-20, -3]],
  ['kelp', [-23, -20], [-23, -22], [-21, -22]],
  ['ember', [29, -1], [30, -3], [28, -2]],
  ['mirror', [-1, 3], [-1, 1], [-1, 5]],
] as const) {
  test(`five waves on ${id} with a mixed defense`, () => {
    const game = new Game(reefMaps.find((map) => map.id === id)!)
    assert.equal(game.map.id, id)
    assert.ok(game.plant({ x: coral[0], z: coral[1] }, 'coral'))
    assert.ok(game.plant({ x: anemone[0], z: anemone[1] }, 'anemone'))
    clearWave(game, 0)
    assert.ok(game.plant({ x: spore[0], z: spore[1] }, 'spore'))

    const [arc, , pod] = game.turrets
    for (const turret of [arc, pod, arc]) {
      clearWave(game, 0)
      assert.ok(game.upgrade(turret.id))
    }
    clearWave(game)
  })
}

test('five waves on Crown Trench with all three approaches defended', () => {
  const game = new Game(reefMaps.find((map) => map.id === 'crown')!)
  assert.equal(game.map.id, 'crown')
  assert.ok(game.plant({ x: 3, z: 20 }, 'coral'))
  assert.ok(game.plant({ x: -1, z: 18 }, 'coral'))
  const [east, west] = game.turrets

  for (let wave = 1; wave <= 2; wave++) {
    clearWave(game, 0)
    assert.ok(game.upgrade(east.id))
  }

  clearWave(game, 2)
  assert.ok(game.upgrade(west.id))
  assert.ok(game.plant({ x: 2, z: 22 }, 'anemone'))
  clearWave(game, 2)
  assert.ok(game.upgrade(west.id))
  assert.ok(game.upgrade(game.turrets[2].id))
  clearWave(game)
})
