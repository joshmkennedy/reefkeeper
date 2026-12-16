import test from 'node:test'
import assert from 'node:assert/strict'
import { openers } from '../src/species.ts'
import { mutationInfo } from '../src/mutations.ts'
import { plans } from '../tools/agent/climb/plans.ts'
import { draft } from '../tools/agent/climb/draft.ts'
import { interval, jobs } from '../tools/agent/climb/run.ts'
import { access } from '../tools/agent/climb/access.ts'
import { buyerStudy, report, compare, decisionStudy, improvedFinish } from '../tools/agent/climb/report.ts'
import { play } from '../tools/agent/climb/play.ts'
import { assertReplay, replayCrown } from '../tools/agent/climb/crown.ts'

test('six focused plans and twelve wider plans have eligible signature cards', () => {
  for (const opener of openers) {
    assert.equal(plans.filter(p => p.opener === opener && p.third).length, 2)
    assert.equal(plans.filter(p => p.opener === opener && !p.third).length, 4)
  }
  for (const plan of plans) {
    const team = [plan.opener, ...plan.partners]
    assert.equal(new Set(team).size, plan.third ? 2 : 3)
    assert.ok(!plan.third || !team.includes(plan.third))
    for (const id of plan.cards) {
      const mutation = mutationInfo(id)
      if (mutation) {
        assert.ok(mutation.requires.every(k => team.includes(k)), id)
      }
    }
  }
})

test('survey draws use distinct validation seeds and count plans evenly', () => {
  const first = jobs(1000, 'train', { style: 'experiment' })
  const second = jobs(1000, 'validation', { style: 'experiment' })
  assert.equal(new Set([...first, ...second].map(j => j.seed)).size, 6000)
  assert.deepEqual(first, jobs(1000, 'train', { style: 'experiment' }))
  for (const plan of plans.slice(0, 12)) {
    assert.equal(first.filter(j => j.plan === plan.id).length, 250)
  }
  assert.equal(interval(0, 0), null)
  assert.deepEqual(interval(40, 100), { success: 40, total: 100, pct: 40, ci: [30.9, 49.8] })
})

test('a missing partner cannot count as a completed build even with refreshes', () => {
  for (const p of plans) {
    for (let i = 0; i < 16; i++) {
      const draw = draft(p, i, i % 2 === 0)
      assert.ok(draw.shells >= 0)
      assert.equal(draw.complete, p.partners.every(k => draw.roster.includes(k)) &&
        p.cards.every(k => draw.mutations.includes(k)))
      for (const id of draw.mutations) {
        assert.ok(mutationInfo(id)?.requires.every(k => draw.roster.includes(k)))
      }
    }
  }
})

test('a forced recruit never changes the focused planting policy', () => {
  const r = play(plans[14], 2252602329, { style: 'focused', combatVersion: 10 })
  assert.deepEqual(r.forced, ['kelp'])
  assert.deepEqual(r.roster, ['drum', 'anemone', 'spore', 'clam'])
  assert.deepEqual(r.placed, ['drum', 'clam'])
  const result = report([r])
  assert.equal(result.benched[2]?.total, 1)
  assert.equal(Object.values(r.investment).reduce((n, p) => n + p, 0),
    Object.values(r.spend).reduce((n, p) => n + p, 0))
  assert.equal(r.investment.anemone, undefined)
  assert.equal(result.planted[2]?.total, 1)
  assert.equal(result.targets.route.at(-1)?.measured?.total ?? 0, Number(r.reef === 'crown'))
  assert.equal(result.primarySampleReached, false)
  const winner = { ...r, won: true, decisions: ['crown/buy haste'] }
  const skipped = { ...r, won: false, control: 'skip-shops' as const }
  const effect = decisionStudy([winner], [skipped])
  assert.equal(effect.percentOfWinsSaved?.pct, 100)
  assert.equal(effect.exposed.gained, 1)
  assert.equal(effect.exposed.lost, 0)
  assert.throws(() => decisionStudy([winner, winner], [skipped, skipped]), /repeated/)
  assert.throws(() => decisionStudy([winner], [winner]), /ordinary/)
  const alternate = { ...r, control: 'alternate-card' as const,
    passed: { reef: 'mirror' as const, wanted: 'shellRhythm', taken: 'downbeat' }, mutations: ['downbeat', 'shellRhythm'] }
  assert.equal(decisionStudy([winner], [alternate]).recovered, 1)
  const formation = { ...r, won: false }
  const hybrid = { ...r, routeSites: true, won: true }
  const coverage = { ...r, coverage: true, won: true }
  assert.throws(() => compare([formation], [coverage]), /Incompatible/)
  assert.throws(() => buyerStudy([formation, hybrid]), /Missing buyer/)
  const study = buyerStudy([formation, coverage, hybrid])
  assert.equal(study.both.gained, 1)
  assert.equal(study.sites?.gained, 1)
  assert.equal(study.upgrades?.gained, 0)
  assert.ok(r.placed.every(k => k === 'drum' || k === 'clam'))
  assert.ok(r.active.every(k => r.placed.includes(k)))
  assert.ok(Object.values(r.planted).every(team => team.length <= 2))
  assert.ok(r.waves > 0 && r.waves <= 50)
})

test('a better finish needs another wave, a win or enough health to absorb an extra heavy swimmer', () => {
  const loss = { won: false, waves: 50, health: 0 }
  const win = { ...loss, won: true, health: 1 }
  assert.equal(improvedFinish(loss, win), false)
  assert.ok(improvedFinish(win, loss))
  assert.ok(improvedFinish(loss, { ...loss, waves: 49 }))
  assert.equal(improvedFinish({ ...win, health: 2 }, win), false)
  assert.ok(improvedFinish({ ...win, health: 3 }, win))
})

test('draft controls see the same first hand and change only the decision policy', () => {
  const opts = { style: 'adaptive', combatVersion: 18, coverage: true } as const
  const plan = plans[5]
  const seed = 4187289140
  const normal = play(plan, seed, opts)
  const random = play(plan, seed, { ...opts, control: 'random-draft' })
  const roles = play(plan, seed, { ...opts, control: 'role-draft' })

  for (const row of [normal, random, roles]) {
    assert.deepEqual(row.offersSeen[0], ['clam', 'reed', 'splinter'])
    assert.equal(row.spending, normal.spending)
    assert.equal(row.layout, normal.layout)
    assert.equal(row.coverage, normal.coverage)
  }
  assert.ok(normal.decisions.includes('temple/evolve clam'))
  assert.ok(random.decisions.includes('temple/evolve splinter'))
  assert.ok(roles.decisions.includes('temple/evolve reed'))
  assert.equal(decisionStudy([normal], [roles]).exposed.paired, 1)
  assert.equal(decisionStudy([normal], [{ ...normal, control: 'random-draft' }]).exposed.paired, 0)
})

test('Crown replay respects an adaptive formation switch and distinguishes healing from flawless wins', () => {
  const row = play(plans[9], 2556486351, { style: 'adaptive', combatVersion: 18 })
  assert.equal(row.layout, 'pairs')
  assertReplay(row, replayCrown(row))
  assert.ok(row.won && row.leaks.length > 0)
  const finishes = report([row]).finishes
  assert.equal(finishes.fullHealth?.success, 1)
  assert.equal(finishes.fullAfterDamage?.success, 1)
  assert.equal(finishes.untouched?.success, 0)
})

test('both placement pilots run every build and a draw stays matched across offline probes', () => {
  const control = jobs(16, 'paired', { style: 'experiment', split: true })
  const swapped = jobs(16, 'paired', { style: 'experiment', split: true, swap: true })
  assert.deepEqual(swapped.map(r => [r.seed, r.plan, !r.options.coverage]),
    control.map(r => [r.seed, r.plan, r.options.coverage]))
  const altered = jobs(16, 'paired', { style: 'experiment', split: true, tune: { reef: 'crown', hp: 0.98 } })
  assert.deepEqual(control.map(r => [r.plan, r.seed, r.options.coverage]), altered.map(r => [r.plan, r.seed, r.options.coverage]))
  for (const p of plans.slice(0, 12)) {
    const count = control.filter(r => r.plan === p.id && r.options.coverage).length
    assert.equal(count, 2)
  }
})

test('draft access distinguishes a connected pair, full plan and mutation on each species', () => {
  const plan = plans[0]
  const partial = access(plan, { roster: ['coral', 'anemone'], mutations: ['conductiveTide'] })
  assert.equal(partial.recognizable, true)
  assert.equal(partial.strong, false)
  const cards = [...plan.cards]
  const hand = { roster: [plan.opener, ...plan.partners], mutations: cards }
  assert.equal(access(plan, hand).exact, true)
  assert.equal(access(plan, hand).exceptional, false)
  cards.push('deepHold')
  assert.equal(access(plan, hand).exceptional, true)
})
