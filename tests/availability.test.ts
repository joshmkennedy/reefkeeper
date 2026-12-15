import assert from 'node:assert/strict'
import { test } from 'node:test'
import { draftAccess, mirrorPair } from '../tools/agent/balance/availability.ts'
import { rosterLimit } from '../src/species.ts'

test('access counts the first completed team, including a purchase at the last shop', () => {
  assert.equal(draftAccess(17, 'either', 'shelf').assembled, 'kelp/shop')
  const last = draftAccess(31, 'either', 'refresh')
  assert.equal(last.assembled, 'crown/shop')
  assert.equal(last.refreshes, 3)
  assert.equal(last.spent, 5)
  assert.equal(last.shells, 3)
})

test('skipping fights preserves the roster cap, shell budget and target requirement', () => {
  for (let seed = 0; seed < 24; seed++) {
    for (const strategy of ['free', 'shelf', 'refresh', 'fill'] as const) {
      for (const unlocked of [false, true]) {
        const { roster, spent, shells, assembled, refreshes } = draftAccess(seed, 'spore', strategy, unlocked)
        assert.equal(spent + shells, 8)
        assert.ok(shells >= 0)
        assert.ok(roster.length <= rosterLimit)
        assert.equal(new Set(roster).size, roster.length)
        assert.equal(!!assembled, roster.includes('spore') && roster.includes('anemone'))
        if (strategy === 'free') {
          assert.equal(spent, 0)
        }
        if (strategy !== 'refresh') {
          assert.equal(refreshes, 0)
        }
      }
    }
  }
})

test('on the same draw the final recruitment agrees with playing through Mirror', () => {
  const pair = mirrorPair(23, 'draft')
  assert.ok(pair.reachedLast)
  const { roster } = draftAccess(pair.seed, 'either', 'refresh')
  for (const branch of [pair.buy, pair.save]) {
    assert.ok(branch.won)
    assert.deepEqual(branch.roster, roster)
  }
  assert.ok(pair.save.pearls > pair.buy.pearls)
})
