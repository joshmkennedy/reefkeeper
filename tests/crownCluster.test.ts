import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clusterCase } from '../tools/agent/balance/cluster.ts'
import { readBaseline } from '../tools/agent/balance/compare.ts'

test('the pinned Crown control reproduces the mixed buyer and the reviewed defense', () => {
  const fixed = clusterCase('control', 106)
  const buyer = clusterCase('budget-294', 106)
  const original = readBaseline().results['crown-original-compact']
  assert.deepEqual(fixed.healthByWave, original.waves.map(w => w.health))
  assert.equal(fixed.spent, original.waves[0].spent)
  assert.equal(fixed.spent, buyer.spent)
  assert.deepEqual(fixed.healthByWave, buyer.healthByWave)
  // The fixed opening upgrades immediately after planting. Order within
  // the preparation can differ, so compare final positions and levels.
  const board = (moves: string[]) => ({
    sites: moves.filter(m => m.startsWith('plant')),
    upgrades: moves.filter(m => m.startsWith('upgrade')).sort(),
  })
  assert.deepEqual(board(fixed.opening), board(buyer.opening))
})

test('moving the Crown cluster preserves the entire formation and purchase cost', () => {
  const fixed = clusterCase('control', 106)
  const upstream = clusterCase('upstream', 106)
  assert.equal(upstream.spent, fixed.spent)
  assert.deepEqual(upstream.opening, fixed.opening.map(action => {
    const [verb, kind, x, z] = action.split(' ')
    if (verb === 'plant') {
      return [verb, kind, x, Number(z) - 1].join(' ')
    }
    return action
  }))
})

test('the 278-pearl comparison isolates a single extra Pod before the first wave', () => {
  const spend = clusterCase('budget-278', 106)
  const save = clusterCase('save-278', 106)
  const prioritize = clusterCase('upgrade-278', 106)
  const pod = spend.opening.at(-1)!
  assert.match(pod, /^plant spore /)
  assert.deepEqual(spend.opening.slice(0, -1).sort(), save.opening.slice().sort())
  assert.equal(spend.spent - save.spent, 35)
  assert.equal(spend.healthByWave[0], save.healthByWave[0])
  assert.deepEqual(prioritize.opening, spend.opening)
  assert.equal(prioritize.healthByWave[0], spend.healthByWave[0])
  // The revised east bend lets both openings clear wave two cleanly.
  // Check which purchase actually happened even when the outcomes tie.
  assert.deepEqual(spend.secondWavePurchases, ['plant coral 0 15', 'upgrade 6'])
  assert.deepEqual(prioritize.secondWavePurchases, ['upgrade 1'])
  assert.equal(spend.healthByWave[1], 10)
  assert.equal(prioritize.healthByWave[1], 10)
})
