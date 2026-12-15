import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  advanceLineage, availableEssence, canUnlock, catalystIds, catalysts, discover, earnedEssence,
  emptyLineage, entryIds, includesProgress, integrationReward, milestoneCount, unlockCatalyst, validLineage,
} from '../src/lineage.ts'
import { mutationInfo, mutations } from '../src/mutations.ts'
import { speciesIds } from '../src/species.ts'

test('offer bonuses quote just the extra Essence earned for a first acquisition', () => {
  const fresh = emptyLineage()
  const owned = { roster: ['spore'], mutations: ['giantBloom'] }
  const revealed = discover(fresh, ['spore', 'giantBloom'])
  const taken = advanceLineage(revealed, owned)
  const won = advanceLineage(taken, owned, true)
  for (const id of ['spore', 'giantBloom']) {
    assert.equal(integrationReward(fresh, id), 2)
    assert.equal(integrationReward(revealed, id), 2)
    assert.equal(integrationReward(taken, id), 0)
    assert.equal(integrationReward(won, id), 0)
  }
  assert.equal(availableEssence(taken) - availableEssence(revealed), 4)
  assert.equal(integrationReward(fresh, 'power'), 0)
  assert.equal(integrationReward(fresh, 'pearls'), 0)
})

test('passing an offer, taking it later and winning pay once at each milestone', () => {
  const start = emptyLineage()
  const seen = discover(start, ['stowaway', 'stowaway', 'power', 'pearls', 'eel'])
  assert.deepEqual(seen.entries, { stowaway: 'discovered' })
  assert.equal(availableEssence(seen), 1)
  assert.equal(discover(seen, ['stowaway']), seen)

  const owned = { roster: ['coral', 'spore'], mutations: ['stowaway'] }
  const integrated = advanceLineage(seen, owned)
  assert.equal(earnedEssence(integrated), 9)
  assert.equal(integrated.entries.stowaway, 'integrated')
  assert.equal(advanceLineage(integrated, { roster: ['coral'], mutations: [] }), integrated)
  assert.equal(discover(integrated, ['spore']), integrated)

  const won = advanceLineage(integrated, owned, true)
  assert.equal(won.entries.stowaway, 'flourished')
  assert.equal(earnedEssence(won), 18)
  assert.equal(advanceLineage(won, owned, true), won)
  assert.ok(includesProgress(won, seen))
  assert.ok(!includesProgress(seen, won))
  assert.deepEqual(start, emptyLineage())
})

test('every species has a mutation and old Lineages keep all previous earnings', () => {
  assert.deepEqual(new Set(Object.values(mutations).map(m => m.kind)), new Set(speciesIds))
  const recruits = ['twinSuns', 'giantBite', 'risingCrest', 'pearlFeast', 'soloBloom', 'mirrorFan']
  const legacy = {
    roster: speciesIds.filter(id => id !== 'drum' && id !== 'urchin'),
    mutations: Object.keys(mutations).filter(id => !mutationInfo(id)?.since && id !== 'echoBeat' && id !== 'prismStrike'),
  }
  const old = legacy.mutations.filter(id => !recruits.includes(id))
  const previous = advanceLineage(emptyLineage(), { roster: legacy.roster, mutations: old }, true)
  assert.equal(milestoneCount(previous), 54)
  assert.equal(availableEssence(previous), 108)
  assert.ok(validLineage(previous))

  const owned = { roster: speciesIds, mutations: Object.keys(mutations) }
  const beforeVeil = advanceLineage(previous,
    { ...legacy, mutations: legacy.mutations.filter(id => id !== 'mirrorFan') }, true)
  assert.equal(milestoneCount(beforeVeil), 69)
  assert.equal(availableEssence(beforeVeil), 138)
  assert.ok(validLineage(beforeVeil))

  const almost = advanceLineage(advanceLineage(emptyLineage(), owned),
    { ...owned, mutations: owned.mutations.slice(1) }, true)
  assert.equal(milestoneCount(almost), entryIds.length * 3 - 1)
  assert.equal(availableEssence(almost), entryIds.length * 6 - 3)
  assert.equal(entryIds.length, speciesIds.length + Object.keys(mutations).length)
  assert.equal(catalystIds.length, 5)
  assert.equal(catalystIds.reduce((cost, id) => cost + catalysts[id].cost, 0), 72)

  for (const last of catalystIds) {
    let lineage = almost
    for (const id of catalystIds.filter(id => id !== last)) {
      assert.ok(canUnlock(lineage, id))
      lineage = unlockCatalyst(lineage, id)
      assert.equal(unlockCatalyst(lineage, id), lineage)
    }
    assert.ok(canUnlock(lineage, last))
    const complete = advanceLineage(lineage, owned, true)
    assert.equal(milestoneCount(complete), entryIds.length * 3)
    assert.equal(availableEssence(complete), catalysts[last].cost + entryIds.length * 6 - 72)
    const purchased = unlockCatalyst(complete, last)
    assert.equal(earnedEssence(purchased), entryIds.length * 6)
    assert.equal(availableEssence(purchased), entryIds.length * 6 - 72)
    assert.ok(validLineage(purchased))
  }
})

test('malformed entries, duplicate unlocks and unaffordable purchases cannot form a valid Lineage', () => {
  const won = advanceLineage(emptyLineage(), { roster: ['coral', 'spore'], mutations: ['stowaway'] }, true)
  assert.ok(validLineage(won))
  assert.equal(unlockCatalyst(won, 'constructor'), won)
  for (const entries of [[], null, { eel: 'integrated' }, { coral: 'won' }, { power: 'flourished' }]) {
    assert.ok(!validLineage({ ...won, entries }))
  }
  for (const ids of [['missing'], ['tidalShift', 'tidalShift'], ['adaptiveRadiation', 'resilience']]) {
    assert.ok(!validLineage({ ...won, catalysts: ids }))
  }
})
