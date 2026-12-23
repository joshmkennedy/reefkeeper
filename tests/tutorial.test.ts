import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { openers } from '../src/species.ts'
import { tutorialStep } from '../src/tutorial.ts'

test('each starter can follow the guide through placement, inspection, upgrade and combat', () => {
  for (const kind of openers) {
    const run = new Expedition({ seed: 106 })
    run.chooseOpener(kind)
    const guide = { expeditionId: run.id, inspected: false }
    const step = (selected = -1) => tutorialStep(run, guide, selected)
    assert.equal(step(), 'card')
    assert.equal(tutorialStep(run, guide, -1, kind), 'plant')
    assert.equal(step(), 'card')
    assert.ok(run.game.plant({ x: -4, z: -1 }, kind))
    const { id } = run.game.turrets[0]
    assert.equal(step(), 'inspect')
    guide.inspected = true
    assert.equal(step(id), 'upgrade')
    assert.equal(step(), 'start')
    assert.ok(run.game.upgrade(id))
    assert.equal(step(id), 'start')
    assert.ok(run.start())
    assert.equal(step(), 'seed')
    run.update(7)
    assert.equal(step(), undefined)
  }
})

test('a second planting or an early start bypasses the upgrade and guidance ends before the blessing', () => {
  for (const second of [true, false]) {
    const run = new Expedition({ seed: 106 })
    const guide = { expeditionId: run.id, inspected: false }
    assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))
    if (second) {
      assert.ok(run.game.plant({ x: 8, z: 0 }, 'coral'))
      assert.equal(tutorialStep(run, guide, -1), 'start')
    }
    assert.ok(run.start())
    assert.equal(tutorialStep(run, guide, -1), 'seed')
    run.update(180)
    assert.equal(tutorialStep(run, guide, -1), undefined)
    if (second) {
      assert.ok(run.chooseBlessing(0))
      assert.equal(tutorialStep(run, guide, -1), undefined)
    }
  }
})

test('skipped guides, unrelated runs and other reefs have no cues', () => {
  const run = new Expedition()
  assert.equal(tutorialStep(run, undefined, -1), undefined)
  assert.equal(tutorialStep(run, { expeditionId: 'other', inspected: false }, -1), undefined)
  run.index = 1
  assert.equal(tutorialStep(run, { expeditionId: run.id, inspected: false }, -1), undefined)
})
