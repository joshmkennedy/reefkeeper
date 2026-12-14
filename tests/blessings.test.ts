import assert from 'node:assert/strict'
import { test } from 'node:test'
import { trophies } from '../src/blessings.ts'
import { Game } from '../src/game.ts'

test('the compact tray groups repeated blessings without changing the expedition history', () => {
  const game = new Game()
  assert.equal(trophies(game.blessings, 'earned-'), '')

  assert.ok(game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(game.plant({ x: 8, z: 0 }, 'anemone'))
  for (const pick of [0, 1]) {
    assert.ok(game.start())
    game.update(100)
    assert.ok(game.choose(pick))
    if (game.wave === 2) {
      assert.ok(game.plant({ x: 4, z: 5 }, 'spore'))
    }
  }

  const before = game.blessings.slice()
  const tray = trophies(game.blessings, 'earned-')
  assert.match(tray, /Deep Current ×2/)
  assert.equal(tray.match(/class="relic"/g)?.length, 1)
  assert.equal(game.blessings.length, 2)
  assert.deepEqual(game.blessings, before)
})
