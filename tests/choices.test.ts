import test from 'node:test'
import assert from 'node:assert/strict'
import { currentCombatVersion } from '../src/expeditionTypes.ts'
import { mutations } from '../src/mutations.ts'
import { blessingChoices } from '../src/rewards.ts'
import { compare, names, reefRun, summarize, waveRuns } from '../tools/agent/balance/choices.ts'
import { survey } from '../tools/agent/balance/choiceStudy.ts'
import { branch, purchasePlan, screen } from '../tools/agent/studies/bloomStudy.ts'
import { matchups } from '../tools/agent/studies/mutationChoice.ts'

const setup = { reef: 'crown', opener: 'coral', layout: 'compact', seed: 106, pearls: 400 } as const

test('each mutation comparison offers one pair and one single for an earned roster', () => {
  assert.equal(new Set(matchups.map(m => m.cards[0])).size, matchups.length)
  for (const { opener, recruits, cards } of matchups) {
    const roster = new Set([opener, ...recruits])
    assert.equal(roster.size, 3)
    assert.deepEqual(cards.map(id => mutations[id].requires.length), [2, 1])
    for (const id of cards) {
      assert.ok(mutations[id].requires.every(kind => roster.has(kind)))
    }
  }
})

test('a real Kelp draft can change the Ember result without changing the starting budget', () => {
  const pair = matchups.find(m => m.cards[0] === 'brittleShell')!
  const args = [pair.opener, 2533090654, 'compact', 'mixed', purchasePlan(false, '5'), pair] as const
  const before = branch(...args, 19)
  const after = branch(...args, 20)
  assert.ok(before.results && after.results)
  assert.equal(before.pearls, after.pearls)
  assert.equal(before.health, after.health)
  assert.deepEqual(before.offers, after.offers)
  assert.deepEqual(before.results.map(r => r.won), [false, false])
  assert.deepEqual(after.results.map(r => r.won), [true, false])

  const muted = branch(...args, 20, true)
  assert.ok(muted.results)
  assert.deepEqual(muted.results.map(r => r.opening), after.results.map(r => r.opening))
  assert.deepEqual(muted.results.map(r => r.triggers), [0, 0])
  assert.deepEqual(muted.results.map(r => r.won), [false, false])
})

test('both Bloom choices must be offered after earning the recruits and surviving Kelp', () => {
  const { seeds, offered, both } = screen('coral', 10000, 1)
  assert.ok(both > offered && offered > 0)
  assert.equal(seeds.length, 1)
  const run = branch('coral', seeds[0], 'compact', 'mixed', true)
  assert.ok(run.results && run.health > 0 && run.pearls > 0)
  assert.deepEqual(run.results.map(r => r.card), ['pressureBloom', 'giantBloom'])
  for (const result of run.results) {
    assert.ok(run.offers.includes(result.card))
    assert.ok(result.wave > 0 && result.health <= run.health)
    assert.equal(result.won, result.health > 0 && result.wave === 10)
  }
})

test('replay the historical Kelp draft with a purchase before the fatal wave on combat 21', () => {
  const args = ['urchin', 3438147442, 'compact', 'mixed'] as const
  const reactive = branch(...args, purchasePlan(true), undefined, 21)
  const early = branch(...args, purchasePlan(false, '7'), undefined, 21)
  assert.ok(reactive.results && early.results)
  assert.deepEqual(early.offers, reactive.offers)
  assert.equal(early.pearls, reactive.pearls)
  assert.equal(early.health, reactive.health)
  assert.deepEqual(early.reinforce, [7])
  assert.equal(reactive.results[0].firstLeak, 7)
  assert.equal(reactive.results[0].won, false)
  assert.equal(early.results[0].won, true)
  assert.equal(early.results[0].firstLeak, null)
})

test('the same Urchin draft with the larger Kelp bounty survives the first leak and can still prevent it', () => {
  const args = ['urchin', 3438147442, 'compact', 'mixed'] as const
  const reactive = branch(...args, purchasePlan(true), undefined, 22)
  const early = branch(...args, purchasePlan(false, '6'), undefined, 22)
  assert.ok(reactive.results && early.results)
  assert.deepEqual(reactive.offers, early.offers)
  assert.equal(reactive.pearls, 363)
  assert.deepEqual(reactive.results[0].board, early.results[0].board)
  assert.equal(reactive.results[0].firstLeak, 6)
  assert.equal(reactive.results[0].health, 8)
  assert.equal(early.results[0].firstLeak, null)
  assert.equal(early.results[0].health, 10)
})

test('a fixed buying schedule cannot also react to leaks', () => {
  assert.equal(purchasePlan(false), 'regular')
  assert.deepEqual(purchasePlan(false, '2,7,10'), [2, 7, 10])
  assert.throws(() => purchasePlan(true, '7'), /either/)
  for (const invalid of ['', '1', '11', '2.5', '4,3', '7,7']) {
    assert.throws(() => purchasePlan(false, invalid), /increasing/)
  }
})

test('a wave replay holds the board and prior blessing draws fixed across every choice', () => {
  const rows = waveRuns(setup, 8)
  assert.deepEqual(rows, waveRuns(setup, 8))
  const original = rows[0].waves[0]
  assert.equal(original.wave, 8)
  assert.deepEqual(rows.map(r => r.name), names)

  for (const row of rows) {
    const [wave] = row.waves
    assert.equal(wave.encounter, original.encounter)
    assert.equal(row.blessings.length, 4)
    assert.deepEqual(row.blessings, rows[0].blessings)
    row.blessings.forEach((id, i) => {
      assert.ok(blessingChoices(setup.seed, setup.reef, currentCombatVersion, i).some(g => g.id === id))
    })
    assert.deepEqual(wave.board.map(s => s.replace(/^\w+ /, '')), original.board.map(s => s.replace(/^\w+ /, '')))
    assert.ok(wave.spent <= setup.pearls)
    assert.ok(wave.kills > 0 && wave.closestKill !== null && wave.closestKill > 0)
  }
  assert.ok(rows.find(r => r.name === 'pressure')!.waves[0].triggers.pressureBloom > 0)
  assert.ok(rows.find(r => r.name === 'giant')!.waves[0].triggers.giantBloom > 0)
  assert.deepEqual(original.triggers, {})
  assert.throws(() => summarize(rows.slice(1)), /Incomplete/)
  assert.throws(() => summarize([...rows, ...rows]), /Incomplete/)
})

test('show both directions of a swap and keep never-cleared budgets distinct from ties', () => {
  const rows = waveRuns(setup, 1)
  const runs = [400, 500, 600].flatMap(pearls => rows.map(r => ({
    ...r, pearls, won: (r.name === 'spore' && pearls === 400) || (r.name === 'pressure' && pearls === 500),
  })))
  const { contrasts, budgets } = summarize(runs.reverse())
  const pressure = contrasts.find(c => c.change === 'pressure' && c.base === 'spore')!
  assert.equal(pressure.gained, 1)
  assert.equal(pressure.lost, 1)
  assert.equal(budgets[0].spore, 400)
  assert.equal(budgets[0].pressure, 500)
  assert.equal(budgets[0].maw, null)
  assert.throws(() => compare([[rows[0], { ...rows[1], seed: 107 }]]), /Mismatched/)
})

test('reserving pearls reproduces the smaller opening until the release wave', () => {
  const base = reefRun({ ...setup, pearls: 223 }, 'maw')
  const bank = reefRun({ ...setup, pearls: 260 }, 'maw', { pearls: 37, until: 4 })
  assert.equal(bank.waves.length >= 4, true)
  assert.deepEqual(bank.waves.slice(0, 3), base.waves.slice(0, 3))
  assert.notDeepEqual(bank.waves[3].board, base.waves[3].board)
})

test('reject comparisons that would silently change the experiment', () => {
  assert.throws(() => survey('crown', 'coral', 'compact', [400, 400]), /distinct positive/)
  assert.throws(() => survey('crown', 'coral', 'compact', [400], 7, '37:4'), /whole reefs/)
  assert.throws(() => survey('crown', 'coral', 'compact', [400], 11), /Invalid test wave/)
  assert.throws(() => waveRuns({ ...setup, pearls: 60 }, 7), /first Spore Pod/)
})
