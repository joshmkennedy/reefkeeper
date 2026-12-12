import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameClock } from '../src/frameClock.ts'

test('idle and active rendering have separate budgets without slowing simulation time', () => {
  for (const hz of [60, 90, 120, 144]) {
    for (const pace of ['ambient', 'active'] as const) {
      const clock = frameClock()
      let frames = 0
      let elapsed = 0
      assert.equal(clock.tick(0, pace), 0)
      for (let i = 1; i <= hz; i++) {
        const dt = clock.tick((1000 * i) / hz, pace)
        if (dt !== undefined) {
          frames++
          elapsed += dt
        }
      }
      assert.equal(frames, pace === 'active' ? 60 : 30)
      assert.ok(Math.abs(elapsed - 1) < 1e-8)
    }
  }
})

test('a paused scene draws once, refreshes on resize and never catches up paused time', () => {
  const clock = frameClock()
  clock.tick(0, 'active')
  assert.equal(clock.tick(8, 'still'), 0)
  assert.equal(clock.tick(1000, 'still'), undefined)
  clock.reset()
  assert.equal(clock.tick(1100, 'still'), 0)
  assert.equal(clock.tick(5000, 'still'), undefined)
  assert.equal(clock.tick(7000, 'active'), 0)
  assert.equal(clock.tick(7020, 'active'), 0.02)
  clock.reset()
  assert.equal(clock.tick(12000, 'active'), 0)
})
