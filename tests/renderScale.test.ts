import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderScale } from '../src/renderScale.ts'

function sample(scale: ReturnType<typeof renderScale>, seconds: number, hz: number, active = true) {
  const changes: number[] = []
  for (let i = 0; i < seconds * hz; i++) {
    const ratio = scale.sample(1 / hz, active)
    if (ratio !== undefined) {
      changes.push(ratio)
    }
  }
  return changes
}

test('idle scenes, single stalls and brief bursts preserve the original drawing buffer', () => {
  const scale = renderScale()
  assert.equal(scale.reset(844, 390, 3), 1.5)
  assert.deepEqual(sample(scale, 6, 30, false), [])
  assert.equal(scale.sample(0.1, true), undefined)
  assert.deepEqual(sample(scale, 4, 60), [])
  assert.deepEqual(sample(scale, 1, 30), [])
  assert.equal(scale.sample(0, true), undefined)
  assert.deepEqual(sample(scale, 1, 30), [])
})

test('sustained load drops resolution once and returns to full detail only after a lull', () => {
  const scale = renderScale()
  scale.reset(844, 390, 3)
  const changes = sample(scale, 5, 30)
  assert.equal(changes.length, 1)
  assert.ok(Math.abs(changes[0] - 1.2) < 1e-6)
  assert.deepEqual(sample(scale, 10, 60), [])
  assert.deepEqual(sample(scale, 2, 30, false), [])
  assert.deepEqual(sample(scale, 1, 30), [])
  assert.deepEqual(sample(scale, 4, 30, false), [1.5])
})

test('only reduces supersampling and respects the large display cap', () => {
  const scale = renderScale()
  assert.equal(scale.reset(1280, 800, 1.1), 1.1)
  assert.deepEqual(sample(scale, 4, 35), [1])

  const cap = scale.reset(3840, 2160, 2)
  assert.ok(cap < 1 && cap * cap * 3840 * 2160 <= 2_500_000)
  assert.deepEqual(sample(scale, 4, 25), [])
  assert.deepEqual(sample(scale, 4, 30, false), [])
})
