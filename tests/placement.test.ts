import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene } from 'three'
import { rockFootprints } from '../src/rockFootprints.ts'

test('gaps between ledges and indentations in a rock outline remain open', () => {
  const rocks = rockFootprints()
  rocks.add([
    { x: 0, z: 0 },
    { x: 4, z: 0 },
    { x: 4, z: 1 },
    { x: 1, z: 1 },
    { x: 1, z: 3 },
    { x: 0, z: 3 },
  ])
  rocks.add([
    { x: 2, z: 2 },
    { x: 2, z: 3 },
    { x: 4, z: 3 },
    { x: 4, z: 2 },
  ])

  assert.ok(rocks.contains({ x: 0.8, z: 2.5 }))
  assert.ok(rocks.contains({ x: 3, z: 2.5 }))
  assert.ok(!rocks.contains({ x: 1.5, z: 2.5 }))
  assert.ok(!rocks.contains({ x: 3, z: 1.1 }))
})

test('Mirror Shoals allows a drop on the open bank but rejects the adjoining rock without a charge', async (t) => {
  // Load the same authored layout and generated low rims as the browser.
  Object.assign(globalThis, { location: { search: '?level=mirror' }, history: { state: { defended: 3 } } })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'location')
    Reflect.deleteProperty(globalThis, 'history')
  })
  const { currentReef } = await import('../src/layout.ts')
  const { Game } = await import('../src/game.ts')
  const { createGarden } = await import('../src/garden.ts')
  const garden = createGarden(new Scene())
  assert.equal(currentReef.id, 'mirror')
  assert.ok(currentReef.reefs.every(garden.onRock))
  assert.ok(currentReef.lanes.every((lane) => !lane.some(garden.onRock)))

  const game = new Game(currentReef, garden.onRock)
  const rock = { x: -25, z: -11 }
  const bank = { x: -25, z: -13.76 }
  assert.equal(game.placementError(rock, 'coral'), 'Move off the rocks')
  assert.equal(game.plant(rock, 'coral'), false)
  assert.equal(game.pearls, 60)
  assert.equal(game.placementError(bank, 'coral'), null)
  assert.ok(game.plant(bank, 'coral'))
  assert.equal(game.pearls, 30)
  assert.equal(game.placementError(bank, 'anemone'), 'Too close to another turret.')
  assert.equal(game.turrets.length, 1)
})
