import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defense, opening } from '../tools/agent/emberStudy.ts'
import { replay } from '../tools/agent/experiments.ts'

test('Ember layouts move the same opening purchases on the same forecast', () => {
  for (const kind of ['coral', 'spore'] as const) {
    const trials = (['middle', 'split', 'finish'] as const).map(layout => defense(106, 200, layout, kind))
    const first = trials.map(t => t.waves[0])
    const lineup = (board: string[]) => board.map(t => t.split(' @')[0])
    for (const wave of first) {
      assert.equal(wave.encounter, first[0].encounter)
      assert.equal(wave.pearlsBefore, first[0].pearlsBefore)
      assert.deepEqual(lineup(wave.board), ['coral L3', 'anemone L1', kind + ' L2', 'anemone L1'])
    }
    assert.equal(new Set(first.map(w => w.board.join())).size, 3)
    for (const trial of trials) {
      assert.notEqual(trial.summary().status, 'unfinished')
      assert.deepEqual(replay(trial.setup, trial.actions).summary(), trial.summary())
    }
  }
})

test('Astra counterfactuals isolate one move and the last opening upgrade', () => {
  const seed = 1119312292
  const original = opening(seed, 169, false)
  const moved = opening(seed, 169, true)
  const below = opening(seed, 199, false)
  const upgraded = opening(seed, 200, false)
  const first = original.waves[0]
  assert.equal(first.pearlsBefore, 5)
  assert.deepEqual(first.board, ['coral L3 @-5,0', 'anemone L1 @-3,0', 'coral L2 @29,-1'])
  assert.deepEqual(moved.waves[0].board, [...first.board.slice(0, 2), 'coral L2 @-9,0'])
  assert.deepEqual(below.waves[0].board, first.board)
  assert.deepEqual(upgraded.waves[0].board, [...first.board.slice(0, 2), 'coral L3 @29,-1'])
  for (const trial of [moved, below, upgraded]) {
    assert.deepEqual(trial.waves[1].board, original.waves[1].board)
  }
})

test('the forecast guard changes only the last position at equal investment', () => {
  for (const seed of [106, 963]) {
    const north = defense(seed, 230, 'split', 'coral', 'damage')
    const south = defense(seed, 230, 'split', 'coral', 'damage', 'south')
    const adaptive = defense(seed, 230, 'split', 'coral', 'damage', 'forecast')
    const crabSouth = adaptive.run.game.routePreview[1].has('crab')
    assert.deepEqual(north.waves.slice(0, 2), south.waves.slice(0, 2))
    assert.equal(north.waves[2].pearlsBefore, south.waves[2].pearlsBefore)
    assert.deepEqual(north.waves[2].board.slice(0, -1), south.waves[2].board.slice(0, -1))
    assert.notDeepEqual(north.waves[2].board, south.waves[2].board)
    assert.deepEqual(adaptive.waves, crabSouth ? south.waves : north.waves)
  }
})
