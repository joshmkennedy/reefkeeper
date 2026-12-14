import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspectorControl, nextControl } from '../src/focus.ts'

test('arrow navigation handles empty controls, missing focus and both wrap directions', () => {
  const controls = ['resume', 'sound', 'back']
  assert.equal(nextControl([], -1, 1), undefined)
  assert.equal(nextControl([], -1, -1), undefined)
  assert.equal(nextControl(controls, -1, 1), 'resume')
  assert.equal(nextControl(controls, -1, -1), 'back')
  assert.equal(nextControl(controls, 0, -1), 'back')
  assert.equal(nextControl(controls, 2, 1), 'resume')
  assert.equal(nextControl(controls, 1, 1), 'back')
  assert.equal(nextControl(['only'], 0, -1), 'only')
})

function button(action: string, disabled = false) {
  return { dataset: { action }, disabled }
}

test('rebuilding an inspector preserves focus and never moves an upgrade to Sell', () => {
  const upgrade = button('upgrade')
  const target = button('target-strong')
  const close = button('cancel')
  const controls = [target, upgrade, button('sell'), close]
  assert.equal(inspectorControl(controls, 'target-strong'), target)
  assert.equal(inspectorControl(controls, 'upgrade'), upgrade)
  upgrade.disabled = true
  assert.equal(inspectorControl(controls, 'upgrade'), close)
  assert.equal(inspectorControl(controls, 'aim-tide'), close)
})

test('the same Borrowed Tide control keeps focus as it toggles', () => {
  const aim = button('aim-tide')
  const cancel = button('cancel-tide')
  const close = button('cancel')
  assert.equal(inspectorControl([aim, close], 'cancel-tide'), aim)
  assert.equal(inspectorControl([cancel, close], 'aim-tide'), cancel)
})
