import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { Game, type Species } from '../src/game.ts'
import { opener, openerRigs } from '../src/openers/model.ts'
import type { Mesh } from 'three'
import { currentReef } from '../src/layout.ts'
import { observeSolitude } from '../tools/agent/studies/solitude.ts'

function shot(rule: Parameters<typeof observeSolitude>[1], neighbor: Species, gap: number) {
  const colony = new Expedition({ seed: 1 }).colony
  colony.roster = ['urchin', 'anemone']
  colony.supports = ['reach']
  const combatVersion = rule === 'partial' ? 10 : 9
  const game = new Game({ ...currentReef, reefs: [] }, undefined, { colony, encounters: [1, 2], combatVersion })
  assert.ok(game.plant({ x: 0, z: 0 }, 'urchin'))
  assert.ok(game.plant({ x: gap, z: 0 }, neighbor))
  const [plant, other] = game.turrets
  other.disabledUntil = 20
  const counters = observeSolitude(game, rule)
  game.phase = 'wave'
  game.enemies = [{
    id: 100, kind: 'dart', variant: 'standard', routeIndex: 0, x: -8, z: 0, distance: 0,
    hp: 500, maxHp: 500, speed: 0, heading: 0, crossed: new Set(), slow: 0, surge: 0,
  }]
  game['fireOpener'](plant)
  assert.equal(counters.attacks, 1)
  assert.equal(plant.charge, 1)
  return [500 - game.enemies[0].hp, game.cooldownLeft(plant), counters.crowded]
}

test('Solitude only weakens qualifying neighbors inside the fixed radius, even with Long Fronds', () => {
  const normal = [27, 1.58, 0]
  const crowded = [24, 1.75, 1]
  assert.deepEqual(shot('current', 'urchin', 3), normal)
  assert.deepEqual(shot('partial', 'anemone', 4.8), crowded)
  assert.deepEqual(shot('partial', 'urchin', 4.81), normal)
  assert.deepEqual(shot('strict', 'anemone', 9.6), crowded)
  assert.deepEqual(shot('strict', 'urchin', 9.61), normal)
  assert.deepEqual(shot('species', 'anemone', 2), normal)
  assert.deepEqual(shot('species', 'urchin', 9.6), crowded)
})

test('selling a neighbor restores the upgraded Urchin without disturbing charge or old saves', () => {
  for (const combatVersion of [9, 10] as const) {
    const colony = new Expedition({ seed: 1 }).colony
    colony.pearls = 200
    colony.roster = ['urchin', 'spore']
    const game = new Game({ ...currentReef, reefs: [] }, undefined, { colony, combatVersion, encounters: [1] })
    assert.ok(game.plant({ x: 0, z: 0 }, 'urchin'))
    const [plant] = game.turrets
    assert.ok(game.upgrade(plant.id))
    assert.ok(game.plant({ x: 3, z: 0 }, 'spore'))
    plant.charge = 2
    assert.equal(game.solitude(plant), combatVersion === 9 ? undefined : false)
    assert.equal(game.stats('urchin', 2, 0, plant).damage, (combatVersion === 9 ? 27 : 24) * 1.85)
    assert.ok(game.sell(game.turrets[1].id))
    assert.equal(game.solitude(plant), combatVersion === 9 ? undefined : true)
    assert.equal(game.stats('urchin', 2, 0, plant).damage, 27 * 1.85)
    assert.equal(plant.charge, 2)
  }
})

test('Solitude lights only the isolated shell and plume and reuses their materials', () => {
  for (const stage of [1, 2, 3] as const) {
    const { root } = opener('comet', stage)
    const parts = root.children[0].children as Mesh[]
    const neighbors = opener('comet', stage).root.children[0].children as Mesh[]
    const light = openerRigs.get(root)!.solitude!
    light(true)
    const bright = parts.map(part => part.material)
    for (const [i, part] of parts.entries()) {
      assert.notEqual(part.material, neighbors[i].material)
      assert.equal(part.geometry, neighbors[i].geometry)
    }
    light(false)
    parts.forEach((part, i) => assert.equal(part.material, neighbors[i].material))
    light(true)
    parts.forEach((part, i) => assert.equal(part.material, bright[i]))
  }
})
