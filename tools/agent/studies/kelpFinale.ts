// One synchronous, process-local change. Never write a school or a replay.
import assert from 'node:assert/strict'
import { planWave } from '../../../src/encounters.ts'
import { schools } from '../../../src/schools.ts'
import { openers, type Species } from '../../../src/species.ts'
import { scenarios } from '../balance/cases.ts'
import { runCases } from '../balance/simulate.ts'
import { measurePace } from '../pace.ts'

const live = schools[99]
const candidate = structuredClone(live)
assert.deepEqual(candidate.packs[2], ['crab', 9, 0.4, 4, 0, 3])
candidate.packs[2][4] = 1

const original = planWave(99, 2)
function paired<T>(run: () => T) {
  const base = run()
  try {
    schools[99] = candidate
    const expected = original.map(spawn => spawn.kind === 'crab' ? { ...spawn, routeIndex: 1 } : spawn)
    assert.deepEqual(planWave(99, 2), expected)
    return { base, test: run() }
  } finally {
    schools[99] = live
  }
}

function compare(seed: number, roster: Species[], tie: 'compact' | 'spread') {
  const { base, test } = paired(() =>
    measurePace({ seed, roster, reef: 'kelp', combatVersion: 21, pearls: 135, catalysts: [] }, tie, false).rows)
  assert.deepEqual(test.slice(0, 9), base.slice(0, 9))
  const before = base[9]
  const after = test[9]
  if (before) {
    assert.equal(before.encounter, 99)
    assert.equal(after.pearls, before.pearls)
    assert.equal(after.gift, before.gift)
    for (const plan of ['compact', 'spread', 'wait'] as const) {
      assert.deepEqual(after[plan]?.purchases, before[plan]?.purchases)
    }
  }
  console.log(JSON.stringify({ seed, roster, tie, reached: base.length, base: base.at(-1), test: test.at(-1) }))
}

if (process.argv.includes('--controls')) {
  const controls = scenarios.filter(c => c.reef === 'kelp')
  const { base, test } = paired(() => runCases(controls, 'study').results)
  for (const { id } of controls) {
    assert.deepEqual(base[id].waves.slice(0, 9), test[id].waves.slice(0, 9))
    assert.deepEqual(base[id].waves[9]?.purchases, test[id].waves[9]?.purchases)
    console.log(JSON.stringify({ id, base: base[id].waves.at(-1), test: test[id].waves.at(-1) }))
  }
} else {
  const fresh = process.argv.includes('--fresh')
  for (const seed of fresh ? [18491, 1234567] : [106, 2147483754]) {
    for (const opener of openers) {
      for (const tie of ['compact', 'spread'] as const) {
        compare(seed, [opener, 'anemone', 'spore'], tie)
        if (fresh) {
          compare(seed, [opener, 'anemone', 'veil'], tie)
        }
      }
    }
  }
}
