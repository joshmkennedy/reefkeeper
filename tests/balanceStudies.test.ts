import assert from 'node:assert/strict'
import { test } from 'node:test'
import { speciesIds } from '../src/species.ts'
import { replay } from '../tools/agent/experiments.ts'
import { expeditionAttempt, expeditionReport, studySeeds, type ExpeditionRecord } from '../tools/agent/studies/expeditionStudy.ts'
import { shortVersions } from '../tools/agent/studies/kelpStudy.ts'
import { openingPlans, openingReport, playOpening } from '../tools/agent/studies/openingReplay.ts'
import { preferred } from '../tools/agent/studies/reference.ts'
import { layouts, summarizeTeams, trios } from '../tools/agent/studies/rosterStudy.ts'
import { playRoster, readExamples, summarizeRosters } from '../tools/agent/studies/rosterReplay.ts'
import { comparePlants, compareRosters } from '../tools/agent/studies/rosterControls.ts'

test('the same bank, upgrade and planting permutations are available to every three-species team', () => {
  const teams = [...trios()]
  assert.equal(teams.length, 84)
  assert.equal(new Set(teams.map(t => t.slice().sort().join(','))).size, teams.length)
  for (const species of speciesIds) {
    assert.equal(teams.filter(t => t.includes(species)).length, 28)
  }
  for (const team of teams) {
    const options = [...layouts(team)]
    assert.equal(new Set(options.map(p => JSON.stringify(p.plants))).size, 72)
    assert.equal(new Set(options.map(p => p.name)).size, 6)
    for (const plan of options) {
      assert.deepEqual(new Set(plan.plants.map(([kind]) => kind)), new Set(team))
    }
  }
})

test('a successful example still needs placement tolerance and independent contributions', () => {
  const score = (wins: number) => ({ wins, health: 0, kills: 0, perfect: 0, complete: 4 })
  const [first, second, third] = trios()
  const rows = [first, second, third].map((team, i) => ({
    team, plan: [...layouts(team)][0], training: score(4), trainingClears: 4, goodBanks: [], layoutsTried: 1, openings: 1,
    pearls: 155, rules: 'current' as const, validation: score(3),
    shifts: [score(2), score(i === 0 ? 1 : 2)], muted: [score(i === 1 ? 3 : 2), score(2), score(1)],
  }))
  const report = summarizeTeams(rows)
  assert.equal(report.reliable, 2)
  assert.deepEqual(report.joint, [third.join('/')])
  assert.deepEqual(report.missed, [first.join('/')])
  assert.throws(() => summarizeTeams([...rows, rows[0]]), /unique/)
  const [row, other] = rows
  for (const change of [{ gift: 'reach' }, { between: true }] as const) {
    const [plan] = layouts(other.team, change)
    assert.deepEqual(plan.plants, other.plan.plants)
    assert.throws(() => summarizeTeams([row, { ...other, plan }]), /schedule/)
  }
})

test('a between-wave layout uses its chosen opening and never buys while the school is moving', () => {
  const [plan] = layouts(['coral', 'reed', 'clam'], { gift: 'harvest', between: true })
  assert.deepEqual(plan.blessings, ['harvest', 'haste'])
  assert.equal(plan.inCombat, false)
})

test('archived short campaigns play through both shops and replay every accepted command', () => {
  const attempts: ExpeditionRecord[] = []
  for (const approach of ['partner', 'trio', 'wide'] as const) {
    for (const version of shortVersions) {
      const attempt = expeditionAttempt(preferred.get('hunt')!, 106, version, approach)
      assert.ok(attempt.arrival)
      assert.equal(attempt.setup.reef, undefined)
      assert.equal(attempt.setup.pearls, undefined)
      assert.equal(attempt.setup.roster, undefined)
      assert.ok(attempt.arrival.pearls <= attempt.arrival.beforeShop)
      assert.equal(attempt.result.actions.filter(a => a === 'enter').length, 2)
      assert.deepEqual(replay(attempt.setup, attempt.result.actions).summary(), attempt.result)
      attempts.push({ ...attempt, name: 'hunt' })
    }
  }
  const report = expeditionReport(attempts)
  assert.equal(report.length, 6)
  for (const group of report) {
    assert.equal(group.tries, 1)
    assert.equal(group.won + group.emberLosses.reduce((n, count) => n + count, 0), 1)
    assert.ok(group.wonAsPlanted <= group.planted && group.planted <= group.assembled)
  }
  assert.throws(() => expeditionReport([...attempts, attempts[0]]), /Duplicate/)
  const shellGame = attempts.find(attempt => attempt.setup.combatVersion === 2)!
  const legacy = { ...shellGame, setup: { ...shellGame.setup, shopCurrency: undefined } }
  assert.deepEqual(expeditionReport([shellGame, legacy]).map(group => group.shopCurrency), ['shells', 'pearls'])
})

test('a fresh draft offers four paired Ember retries on the same earned wallet', () => {
  const rows = [...trios()].map(team => ({ team, rules: 'current', plan: [...layouts(team)][0] }))
  assert.throws(() => readExamples(rows.slice(1), 2), /complete roster/)
  assert.throws(() => readExamples([...rows, rows[0]], 2), /Duplicate team/)
  const examples = readExamples(rows, 2)
  const row = playRoster(106, 2, 'trio', examples)
  assert.ok(row.arrival)
  assert.equal(row.arrival.roster.length, 4)
  assert.deepEqual(row.options.map(o => o.omit), row.arrival.roster)
  assert.equal(row.prefix.filter(a => a.startsWith('buy ')).length, 1)
  const arrival = replay(row.setup, row.prefix).run.colony
  assert.equal(arrival.pearls, row.arrival.pearls)
  assert.deepEqual(arrival.roster, row.arrival.roster)

  for (const option of row.options) {
    const result = replay(row.setup, [...row.prefix, ...option.actions]).summary()
    assert.equal(result.status, option.won ? 'won' : 'lost')
    assert.equal(result.health, option.health)
    assert.ok(!option.actions.some(a => a.startsWith('plant ' + option.omit + ' ')))
  }

  // A victory before all three are bought counts separately.
  const options = row.options.map((o, i) => ({ ...o, planted: i !== 1, won: i !== 3 }))
  const report = summarizeRosters([{ ...row, options }])
  assert.deepEqual(report.choices, [0, 0, 1, 0, 0])
  assert.equal(report.rescued, 1)
  assert.equal(report.unfinishedBuildWins, 1)
  assert.throws(() => summarizeRosters([row, row]), /unique draws/)
  const old = { ...row, setup: { ...row.setup, seed: 107, shopCurrency: undefined } }
  assert.throws(() => summarizeRosters([row, old]), /same policy and rules/)
})

test('substitution trials first reproduce the exact earned opening and the original purchases', () => {
  const rows = [...trios()].map(team => ({ team, rules: 'current', plan: [...layouts(team)][0] }))
  const examples = readExamples(rows, 2)
  const draw = playRoster(106, 2, 'wide', examples)
  const controls = compareRosters([draw], examples)
  assert.equal(controls.attempts, 4)
  assert.equal(controls.wins, draw.options.filter(o => o.won && o.planted).length)
  assert.ok(controls.both <= controls.noReplacement && controls.both <= controls.allThreeNeeded)
  assert.ok(controls.noReplacement <= controls.wins && controls.allThreeNeeded <= controls.wins)

  assert.throws(() => comparePlants({ ...draw, prefix: [...draw.prefix, 'buy power'] }, examples), /recruit-only/)
  draw.options[0].health++
  assert.throws(() => comparePlants(draw, examples), /no longer matches/)
})

test('the opening study picks one available team before comparing gifts and paying at the second shop', () => {
  const rows = [...trios()].map((team, i) => ({
    team, plan: [...layouts(team)][0], rules: 'current' as const, pearls: 155, openings: i,
    training: { wins: 3, health: 22, kills: 145, perfect: 0, complete: 4 },
  }))
  const select = openingPlans(rows)
  assert.throws(() => openingPlans([...rows.slice(1), { ...rows[0], pearls: 145 }]), /budget/)
  const row = playOpening(106, 'wide', select)
  assert.ok(row.arrival)
  assert.deepEqual(row.arrival.team, rows.findLast(r => r.team.every(k => row.arrival!.roster.includes(k)))!.team)
  assert.equal(replay(row.setup, row.prefix).phase, 'shop')
  assert.equal(row.options.length, 6)
  const firstSites = new Set<string>()
  for (const option of row.options) {
    assert.equal(option.pearls, row.arrival.pearls)
    assert.equal(option.shells! < row.arrival.shells!, !!option.purchase)
    assert.equal(option.actions[option.purchase ? 2 : 1], 'bless ' + option.gift)
    const result = replay(row.setup, [...row.prefix, ...option.actions]).summary()
    assert.equal(result.status, option.won ? 'won' : 'lost')
    assert.equal(result.health, option.health)
    firstSites.add(option.actions.find(a => a.startsWith('plant '))!)
  }
  assert.equal(firstSites.size, 1)

  const options = row.options.map(o => ({ ...o, planted: o.gift !== 'harvest', won: !o.purchase && o.gift !== 'reach' }))
  const [save, buy] = openingReport([{ ...row, options }])
  assert.deepEqual(save.gifts.map(g => g.onlyWin), [1, 0, 0])
  assert.equal(save.unfinishedBuildWins, 1)
  assert.equal(buy.lossesWithEveryGift, 1)
  assert.throws(() => openingReport([row, row]), /distinct/)
  const old = { ...row, setup: { ...row.setup, seed: 107, shopCurrency: undefined } }
  assert.throws(() => openingReport([row, old]), /one shop currency/)
})

test('a shared draw list can reproduce the comparisons without keeping every action log', () => {
  const draws = studySeeds('docs/research/ember-draws.json')
  assert.equal(draws.length, 256)
  assert.equal(draws[0], 3773327920)
  assert.throws(() => studySeeds('0'), /at least one/)
  assert.throws(() => studySeeds('4294967297'), /possible draws/)
})
