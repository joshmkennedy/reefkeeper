import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Expedition } from '../src/expedition.ts'
import { groupEscapes } from '../src/escapes.ts'
import { Trial } from '../tools/agent/play.ts'

function fork() {
  const trial = new Trial({ seed: 106, reef: 'kelp' })
  trial.act('plant coral -23 -20')
  trial.act('start')
  trial.act('wait 6')
  return trial.run
}

test('simultaneous fork escapes retain individual HP, actual loss and the lethal excess only once', () => {
  const run = fork()
  const { game } = run
  const events: unknown[] = []
  game.observe = (type, fields) => {
    if (type === 'leak') {
      events.push(fields.lost)
    }
  }
  game.health = 4
  for (const [i, enemy] of game.enemies.slice(0, 5).entries()) {
    const routeIndex = i === 1 ? 1 : 0
    const distance = (game.map.routes[routeIndex].length - 1) * 0.1 - 0.001
    Object.assign(enemy, { routeIndex, distance, hp: i + 0.25, kind: i === 3 ? 'crab' : 'dart', variant: 'standard' })
  }
  run.update(1 / 60)
  run.update(0.1)
  assert.equal(run.result?.reason, 'seed')
  const damage = run.result!.lastDamage!
  assert.deepEqual(events, [1, 1, 1, 1])
  assert.deepEqual(groupEscapes(damage).map(g => g.map(e => e.hp)), [[0.25, 2.25], [3.25], [1.25]])
  assert.equal(damage.escapes[3].harm, 2)
  assert.equal(damage.escapes[3].lost, 1)
})

test('mid-wave saves resume exactly once, legacy and malformed summaries never invent prior events', () => {
  const run = fork()
  while (!run.game.lastDamage) {
    run.update(0.1)
  }
  const snapshot = run.snapshot()!
  const resumed = new Expedition({ saved: snapshot })
  run.update(180)
  resumed.update(180)
  assert.deepEqual(resumed.result, run.result)
  assert.equal(snapshot.game.lastDamage!.escapes.length, 1)
  assert.equal(resumed.result?.lastDamage?.escapes.length, 10)

  snapshot.game.lastDamage!.escapes[0].route = 7
  assert.equal(new Expedition({ saved: snapshot }).game.lastDamage, undefined)
  delete snapshot.game.trackingEscapes
  delete snapshot.game.lastDamage
  const legacy = new Expedition({ saved: snapshot })
  assert.equal(legacy.game.lastDamage, undefined)
  legacy.update(180)
  assert.equal(legacy.result?.lastDamage?.partial, true)
  assert.equal(legacy.result?.lastDamage?.escapes.length, 9)
})

test('a clean wave and between-reef recovery retain the last damaged wave, the next leak replaces it', () => {
  const trial = new Trial({ reef: 'temple', seed: 106, combatVersion: 22, catalysts: ['regenerativeBloom'] })
  trial.act('plant coral -4 -1')
  trial.act('go')
  const first = trial.run.game.lastDamage!
  assert.equal(first.escapes.length, 1)
  trial.act('bless power')
  trial.run.game.pearls = 1000
  trial.act('upgrade 1')
  trial.act('upgrade 1')
  trial.act('go')
  assert.equal(trial.run.game.lastDamage, first)
  const saved = trial.run.snapshot()!
  saved.game.wave = 10
  saved.game.phase = 'wave'
  saved.game.queue = []
  const last = new Expedition({ saved, catalysts: ['regenerativeBloom'] })
  last.update(1)
  assert.equal(last.evolution?.healed, 1)
  assert.ok(last.choose(last.evolution!.offers[0].id))
  const next = new Expedition({ saved: last.snapshot() })
  assert.deepEqual(next.game.lastDamage, first)
  next.enterReef()
  assert.ok(next.game.plant({ x: -23, z: -20 }, 'coral'))
  assert.ok(next.start())
  next.update(180)
  assert.equal(next.game.lastDamage?.reef, 'kelp')
  assert.equal(next.game.lastDamage?.escapes.length, 10)
})
