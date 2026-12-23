import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, InstancedMesh } from 'three'
import { dischargeView } from '../src/dischargeView.ts'
import { Expedition } from '../src/expedition.ts'
import { dischargeRadius, JellyDischarge, pauseSeconds, warningSeconds } from '../src/jellyDischarge.ts'
import { practiceRun } from '../src/practice.ts'
import { recorder } from '../src/recordPlay.ts'
import { Trial } from '../tools/agent/play.ts'
import { invest } from '../tools/agent/pace.ts'

test('only explicitly requested current Ember practice enables discharge, outside the replay journal', () => {
  const params = new URLSearchParams('experiment=discharge')
  const run = practiceRun('ember', () => false, params)
  assert.ok(run.game.discharge)
  assert.equal(new Expedition({ saved: run.snapshot() }).game.discharge, undefined)
  assert.equal(practiceRun('mirror', () => false, params).game.discharge, undefined)
  assert.equal(practiceRun('ember', () => false, new URLSearchParams()).game.discharge, undefined)
  params.set('combat', '20')
  assert.equal(practiceRun('ember', () => false, params).game.discharge, undefined)

  const batches: string[] = []
  const journal = recorder(batch => batches.push(batch.run))
  journal.begin(new Expedition(), 'new')
  journal.begin(run, 'new')
  journal.action('pause')
  assert.ok(!batches.includes(run.id))
})

test('large Ember Crown only, bounded warning, no refresh, safe distance and four seconds of recovery', () => {
  const game = practiceRun('ember', () => false, new URLSearchParams('experiment=discharge')).game
  const effect = game.discharge!
  assert.ok(game.plant({ x: -5, z: 1 }, 'coral'))
  assert.ok(game.start())
  game.update(0.1)
  const plant = game.turrets[0]
  const jelly = { ...game.enemies[0], kind: 'jelly' as const, variant: 'large' as const, x: plant.x, z: plant.z }
  effect.killed(game, { ...jelly, variant: 'standard' })
  effect.killed(game, { ...jelly, kind: 'crab' })
  effect.killed(new Expedition().game, jelly)
  assert.equal(effect.pulses.length, 0)

  effect.killed(game, { ...jelly, x: jelly.x + dischargeRadius + .01 })
  game.update(warningSeconds)
  assert.equal(game.disabled(plant), false)
  effect.killed(game, { ...jelly, x: jelly.x + dischargeRadius })
  game.update(warningSeconds - 1 / 60)
  assert.equal(game.disabled(plant), false)
  game.update(1 / 60)
  assert.equal(game.disabled(plant), true)
  const until = plant.disabledUntil
  effect.killed(game, jelly)
  game.update(pauseSeconds + .02)
  assert.equal(game.disabled(plant), false)
  game.update(warningSeconds)
  assert.equal(plant.disabledUntil, until)
  game.update(3)
  effect.killed(game, jelly)
  game.update(warningSeconds)
  assert.ok(plant.disabledUntil > until)
})

test('two simultaneous kills produce one warning mesh and a single pause per turret, then clear', () => {
  const trial = new Trial({ seed: 106, combatVersion: 22, reef: 'ember', pearls: 165, roster: ['coral', 'anemone', 'spore'] })
  const { game } = trial.run
  invest(trial, 'compact')
  game.discharge = new JellyDischarge()
  const stopped: number[] = []
  trial.onEvent = (name, fields) => {
    if (name === 'discharge') {
      stopped.push(Number(fields.turret))
    }
  }
  trial.act('start')
  trial.act('wait 26')
  const scene = new Group()
  const draw = dischargeView(scene)
  draw(game)
  assert.equal(scene.children.length, 1)
  assert.equal((scene.children[0] as InstancedMesh).count, 4)
  assert.deepEqual(stopped, [])
  trial.act('wait 2')
  assert.deepEqual(stopped, [1, 2])
  trial.act('go')
  draw(game)
  assert.equal(scene.children[0].visible, false)
  assert.equal(game.discharge.pulses.length, 0)
})
