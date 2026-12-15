import assert from 'node:assert/strict'
import test from 'node:test'
import { encounter, reefEncounters } from '../src/encounters.ts'
import { Expedition } from '../src/expedition.ts'
import { Game } from '../src/game.ts'
import { reefMaps } from '../src/layout.ts'
import { lateWaves, wavePlans } from '../src/schools.ts'

test('the same species and size swim at the same base speed on every reef, wave and lane', () => {
  const reference = new Expedition({ seed: 1 }).game
  const step = 1 / 60

  for (const map of reefMaps) {
    const alternatives = [...wavePlans[map.id], ...lateWaves[map.id].map(id => [id])]
    for (const [index, choices] of alternatives.entries()) {
      for (const id of choices) {
        const encounters = reefEncounters(map.id, 1)
        encounters[index] = id
        const { colony } = new Expedition({ seed: 1 })
        const game = new Game(map, undefined, { colony, encounters })
        game.wave = index + 1
        // An empty lane removes slows, crossings and hit-triggered surges.
        game.health = 1000
        assert.ok(game.start())
        const seen = new Set<number>()
        const count = encounter(id).size
        for (let tick = 0; tick < 180 / step && seen.size < count; tick++) {
          game.update(step)
          for (const enemy of game.enemies) {
            if (seen.has(enemy.id)) {
              continue
            }
            seen.add(enemy.id)
            const { kind, variant, routeIndex } = enemy
            const label = [map.id, game.wave, id, routeIndex, kind, variant].join('/')
            const expected = reference.enemyStats(kind, variant).speed
            assert.equal(game.enemyStats(kind, variant).speed, expected, label)
            assert.equal(enemy.speed, expected, label)
            assert.ok(Math.abs(enemy.distance - expected * step) < 1e-9, label)
          }
        }
        assert.equal(seen.size, count, 'Missing swimmers in encounter ' + id)
      }
    }
  }
})
