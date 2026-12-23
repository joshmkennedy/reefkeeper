import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameClock, shouldWakeOnPointerMove } from '../src/frameClock.ts'
import { supportsAttackPreview } from '../src/species.ts'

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

test('wake reacts on the next refresh after idle and cools back to 30 Hz without extra spikes', () => {
  for (const hz of [60, 90, 120, 144]) {
    const clock = frameClock()
    assert.equal(clock.tick(0, 'ambient'), 0)
    assert.equal(clock.active, false)
    clock.wake()
    assert.equal(clock.active, true)

    const step = 1000 / hz
    const firstDt = clock.tick(step, 'ambient')
    assert.ok(firstDt !== undefined && Math.abs(firstDt - step / 1000) < 1e-8)
    assert.equal(clock.active, true)

    let lastDraw = step
    let activeDraws = 1
    let ambientDraws = 0
    let firstCooldownGap: number | undefined
    for (let i = 2; i <= hz * 2; i++) {
      const now = (1000 * i) / hz
      const dt = clock.tick(now, 'ambient')
      if (dt === undefined) {
        continue
      }
      if (now < step + 300) {
        activeDraws++
      } else {
        if (firstCooldownGap === undefined) {
          firstCooldownGap = now - lastDraw
        }
        if (i > hz) {
          ambientDraws++
        }
      }
      lastDraw = now
    }

    assert.ok(activeDraws >= 17 && activeDraws <= 19, `${hz} Hz active burst: ${activeDraws}`)
    assert.ok(firstCooldownGap !== undefined && firstCooldownGap >= 1000 / 30 - 0.5, `${hz} Hz cooldown gap: ${firstCooldownGap}`)
    assert.equal(ambientDraws, 30, `${hz} Hz steady ambient`)
    assert.equal(clock.active, false)
  }
})

test('continuous wake during interaction respects the 60 Hz active budget', () => {
  for (const hz of [60, 90, 120, 144]) {
    const clock = frameClock()
    let frames = 0
    let elapsed = 0
    clock.wake()
    assert.equal(clock.tick(0, 'ambient'), 0)
    for (let i = 1; i <= hz; i++) {
      clock.wake()
      const dt = clock.tick((1000 * i) / hz, 'ambient')
      if (dt !== undefined) {
        frames++
        elapsed += dt
      }
    }
    assert.equal(frames, 60)
    assert.ok(Math.abs(elapsed - 1) < 1e-8)
  }
})

test('wake survives a long main-thread hitch and never leaks out of still scenes or reset', () => {
  const clock = frameClock()
  assert.equal(clock.tick(0, 'ambient'), 0)
  clock.wake()

  assert.equal(clock.tick(400, 'ambient'), 0.1)
  const next = clock.tick(416.7, 'ambient')
  assert.ok(next !== undefined && Math.abs(next - 0.0167) < 1e-6)

  assert.equal(clock.tick(500, 'still'), 0)
  clock.wake()
  assert.equal(clock.tick(516.7, 'still'), undefined)
  assert.equal(clock.tick(1000, 'ambient'), 0)
  assert.equal(clock.tick(1016.7, 'ambient'), undefined)
  const ambient = clock.tick(1033.4, 'ambient')
  assert.ok(ambient !== undefined && Math.abs(ambient - 0.0334) < 1e-6)

  clock.wake()
  clock.reset()
  assert.equal(clock.tick(2000, 'ambient'), 0)
  assert.equal(clock.tick(2016.7, 'ambient'), undefined)
})

test('pointermove wakes only for drags, touch, or active canvas placement, tide and attack previews', () => {
  const idle = {
    buttons: 0,
    pointerType: 'mouse',
    dragging: false,
    placing: false,
    aimingTide: false,
    attackPreview: false,
    onCanvas: true,
  }
  assert.equal(shouldWakeOnPointerMove(idle), false)
  assert.equal(shouldWakeOnPointerMove({ ...idle, buttons: 1, onCanvas: false }), true)
  assert.equal(shouldWakeOnPointerMove({ ...idle, pointerType: 'touch', onCanvas: false }), true)
  assert.equal(shouldWakeOnPointerMove({ ...idle, dragging: true, onCanvas: false }), true)
  assert.equal(shouldWakeOnPointerMove({ ...idle, placing: true }), true)
  assert.equal(shouldWakeOnPointerMove({ ...idle, placing: true, onCanvas: false }), false)
  assert.equal(shouldWakeOnPointerMove({ ...idle, aimingTide: true }), true)
  assert.equal(shouldWakeOnPointerMove({ ...idle, aimingTide: true, onCanvas: false }), false)
  assert.equal(shouldWakeOnPointerMove({ ...idle, attackPreview: true }), true)
  assert.equal(shouldWakeOnPointerMove({ ...idle, attackPreview: true, onCanvas: false }), false)

  for (const kind of ['veil', 'reed', 'spore', 'coral']) {
    assert.equal(supportsAttackPreview(kind), true)
  }
  for (const kind of ['drum', 'urchin', 'anemone', 'sponge', 'maw', 'clam', 'orchid', undefined]) {
    assert.equal(supportsAttackPreview(kind), false)
  }
})
