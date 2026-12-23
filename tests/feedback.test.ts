import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Expedition } from '../src/expedition.ts'
import { feedbackText } from '../src/feedback.ts'

test('only the public fields and literal comment enter a preview and the save stays detached', () => {
  const run = new Expedition({ seed: 0, combatVersion: 19 })
  const before = run.snapshot()
  const text = feedbackText(run, 'fixture.abc123', false, 'two lines\n<img> 🌊')
  assert.equal(text, [
    'Reefkeeper · Expedition',
    'Build fixture.abc123 · Combat 19 · Seed 0',
    'Sunken Temple · Wave 1/10 · Preparing',
    'Seed health 10/10 · Pearls 60',
    'Roster · Arc Coral', '', 'two lines', '<img> 🌊',
  ].join('\n'))
  assert.ok(!text.includes(run.id))
  assert.deepEqual(run.snapshot(), before)
})

test('practice and a terminal result remain distinct without a comment', () => {
  const run = new Expedition({ seed: 106, combatVersion: 22 })
  run.game.plant({ x: -4, z: -1 }, 'coral')
  run.game.health = 1
  run.start()
  run.update(180)
  const text = feedbackText(run, 'fixture', true, '  ')
  assert.match(text, /Practice/)
  assert.match(text, /Seed lost/)
  assert.match(text, /Seed health 0\/10/)
  assert.ok(text.endsWith('Arc Coral'))
})
