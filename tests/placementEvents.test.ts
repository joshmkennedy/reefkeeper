import assert from 'node:assert/strict'
import test from 'node:test'
import { Expedition } from '../src/expedition.ts'
import { attemptPlacement, rejectionCode } from '../src/placement.ts'
import { placementReport, type Evidence } from '../src/playtestReport.ts'
import { recorder } from '../src/recordPlay.ts'
import { validBatch } from '../src/remoteSchema.ts'

const build = '0766aca.0123456789'
const ground = () => ({ x: -4, z: -1 })

test('a valid release pays once and a blocked retry leaves the board and wallet intact', () => {
  const run = new Expedition({ seed: 106 })
  const first = attemptPlacement(run, ground, 'coral')
  assert.equal(first.outcome, 'placed')
  const balance = run.game.pearls
  const retry = attemptPlacement(run, ground, 'coral')
  assert.equal(retry.outcome, 'rejected')
  assert.equal(rejectionCode(retry.reason), 'spacing')
  assert.equal(run.game.pearls, balance)
  assert.equal(run.game.turrets.length, 1)

  const invalid = attemptPlacement(run, () => undefined, 'coral')
  assert.equal(invalid.outcome, 'rejected')
  assert.equal(rejectionCode(invalid.reason), 'no-ground')
  assert.equal(rejectionCode('Need 1 more pearl.'), 'cost')
})

test('a projection error and a refused validated placement are faults, never terrain rejections', () => {
  const run = new Expedition({ seed: 106 })
  const broken = attemptPlacement(run, () => { throw TypeError('example') }, 'coral')
  assert.equal(broken.outcome, 'fault')
  assert.equal(broken.code, 'exception')
  run.game.plant = () => false
  const result = attemptPlacement(run, ground, 'coral')
  assert.equal(result.outcome, 'fault')
  assert.equal(result.code, 'refused')
  assert.equal(run.game.turrets.length, 0)
})

test('replay and enabled summaries agree on outcomes, only replays keep detailed rejections and local errors', () => {
  for (const detail of ['summary', 'replay'] as const) {
    const events: Evidence[] = []
    const log = recorder((data, combatVersion) => {
      const batch = JSON.parse(JSON.stringify({ schema: 1, build, combatVersion, ...data }))
      if (detail === 'summary') {
        assert.ok(validBatch(batch))
        assert.ok(!JSON.stringify(batch).includes('private'))
        for (const event of batch.events) {
          if (event.type === 'rejected') {
            assert.ok(!validBatch({ ...batch, events: [{ ...event, code: 'private' }] }))
            assert.ok(!validBatch({ ...batch, events: [{ ...event, x: 4 }] }))
          }
        }
      }
      events.push(...batch.events)
    }, detail)

    const run = new Expedition({ seed: 106 })
    log.begin(run, 'new')
    log.action('plant', { kind: 'coral', id: 1 }) // legacy, unknown method
    log.action('plant', { kind: 'coral', id: 2, method: 'drag', recovered: true })
    log.action('deploy', { kind: 'coral', id: 3, method: 'click' })
    log.rejected('coral', ground(), 'private', 'drag')
    log.cancelled('coral', 'pointercancel')
    log.softwareError({ build, code: 'TypeError', source: 'placement', bundle: 'main', line: 1, col: 10 })
    log.placementError('coral', 'click', 'exception')
    log.flush()

    assert.equal(events.some(e => e.type === 'software-error'), detail === 'replay')
    assert.equal(events.find(e => e.type === 'rejected')?.reason, detail === 'replay' ? 'private' : undefined)
    const report = placementReport(events)
    assert.deepEqual(report.totals, [
      { method: 'drag', attempts: 3, placed: 1, rejected: 1, cancelled: 1, faults: 0, recovered: 1 },
      { method: 'click', attempts: 2, placed: 1, rejected: 0, cancelled: 0, faults: 1, recovered: 0 },
    ])
    assert.deepEqual(report.reasons.map(r => r.code), ['other', 'pointercancel', 'exception'])
  }
})
