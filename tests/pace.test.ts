import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalystIds } from '../src/lineage.ts'
import { replay } from '../tools/agent/experiments.ts'
import { measurePace, paceReport, summarizePace } from '../tools/agent/pace.ts'
import { Trial } from '../tools/agent/play.ts'

test('an arena branch keeps the original forecast, purchases and blessing prompt untouched', () => {
  const trial = new Trial({ reef: 'temple', catalysts: [], seed: 106 })
  trial.act('plant coral -9 4')
  trial.act('upgrade 1')
  trial.act('start')
  assert.throws(() => trial.forkDecision(), /between waves/)
  trial.act('wait 180')
  assert.equal(trial.phase, 'reward')
  const before = trial.run.snapshot()
  const branch = trial.forkDecision()
  assert.deepEqual(branch.run.snapshot(), before)
  branch.act('bless power')
  branch.act('go')
  assert.deepEqual(trial.run.snapshot(), before)
  assert.equal(trial.waves.length, 1)
  assert.equal(trial.actions.length, 4)
  assert.deepEqual(replay(branch.setup, branch.actions).summary(), branch.summary())
})

test('the pace comparison changes sites at equal cost and replays each selected wave', () => {
  const [result] = paceReport([106], 'temple')
  assert.equal(result.attempts.length, 2)
  const first = result.summary[0]
  assert.equal(first.canWait, 0)
  assert.equal(first.cleanWait, 0)
  assert.equal(first.quiet, 0)

  for (const attempt of result.attempts) {
    assert.deepEqual(attempt.setup.catalysts, [])
    assert.equal(attempt.rows[0].pearls, 60)
    assert.equal(attempt.rows[0].compact.hpBefore, 10)
    const trial = replay(attempt.setup, attempt.actions)
    assert.equal(attempt.won, trial.phase === 'won')
    assert.equal(attempt.rows.length, trial.waves.length)
    for (const [i, row] of attempt.rows.entries()) {
      assert.equal(row.compact.spend, row.spread.spend)
      const orders = (actions: string[]) => actions.map(action => action.split(' ').slice(0, 2).join(' '))
      assert.deepEqual(orders(row.compact.purchases), orders(row.spread.purchases))
      const actual = trial.waves[i]
      const selected = row[row.selected]!
      assert.equal(selected.hpAfter, actual.hpAfter)
      assert.equal(row.pearls - selected.spend, actual.pearlsBefore)
      assert.equal(row.encounter, actual.encounter)
      assert.equal(row.seconds, actual.seconds)
      assert.deepEqual(selected.leaks, actual.leaks)
      assert.equal(selected.hpAfter, Math.max(row.compact.hpAfter, row.spread.hpAfter, row.wait?.hpAfter ?? 0))
      if (row.wait && row.wait.hpBefore === row.wait.hpAfter) {
        assert.equal(row.selected, 'wait')
        if (actual.wave % 2 === 0) {
          assert.equal(new Set([row.gift, ...row.otherGifts.map(g => g.id)]).size, 3)
        } else {
          assert.equal(row.gift, undefined)
          assert.deepEqual(row.otherGifts, [])
        }
      }
    }
  }
})

test('pacing can opt into the unlocked Temple opening', () => {
  const [temple] = paceReport([106], 'temple', { catalysts: catalystIds })
  for (const attempt of temple.attempts) {
    assert.deepEqual(attempt.setup.catalysts, catalystIds)
    assert.equal(attempt.rows[0].pearls, 70)
    assert.equal(attempt.rows[0].compact.hpBefore, 11)
  }
})

test('fixed picks measure first fire independently of clear time and never imply alternate picks were tested', () => {
  const attempt = measurePace({ seed: 106, reef: 'temple', catalysts: [], combatVersion: 21 }, 'compact', false)
  const { compact, spread } = attempt.rows[0]
  assert.equal(compact.firstFire, 14.72)
  assert.equal(spread.firstFire, 1.23)
  assert.ok(attempt.rows.every(r => !r.otherGifts.length))
  assert.throws(() => summarizePace([attempt]), /alternate offers/)
})
