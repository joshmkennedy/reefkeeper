import assert from 'node:assert/strict'
import test from 'node:test'
import { openers } from '../src/species.ts'
import { jobs } from '../tools/agent/climb/run.ts'
import { plans } from '../tools/agent/climb/plans.ts'
import { checkAssignments, checkCatalysts, checkFinish, checkIndependent, parity, pressure } from '../tools/agent/climb/validation.ts'

function sample(group: string) {
  const options = { style: 'experiment', all: false, coverage: false, split: true, refresh: false } as const
  const manifest = { build: 'fixture', pilot: 'frozen', group, count: 1000, options }
  const rows = jobs(1000, group, options).map(job => ({
    plan: job.plan, seed: job.seed, opener: plans[job.plan - 1].opener, coverage: !!job.options.coverage,
    style: options.style, all: false, routeSites: false, control: undefined,
  }))
  return { manifest, rows }
}

test('a holdout must contain each scheduled seed, starter, plan and buyer once, even when workers finish out of order', () => {
  const { manifest, rows } = sample('verification-a')
  checkAssignments(manifest, rows.reverse())
  assert.throws(() => checkAssignments(manifest, rows.slice(1)), /Incomplete/)
  const replaced = (patch: object) => [{ ...rows[0], ...patch }, ...rows.slice(1)]
  for (const patch of [rows[1], { plan: 18 }, { coverage: !rows[0].coverage }, { all: true }, { control: 'skip-shops' }]) {
    assert.throws(() => checkAssignments(manifest, replaced(patch)), /assignment/)
  }
  for (const patch of [{ all: true }, { split: false }, { refresh: true }, { supportFirst: true }, { tune: { reef: 'mirror' as const, hp: 1 } }]) {
    assert.throws(() => checkAssignments({ ...manifest, options: { ...manifest.options, ...patch } }, rows), /unmodified/)
  }
})

test('validation groups must use independent draws and identical rules', () => {
  const a = sample('verification-a')
  const b = sample('verification-b')
  checkIndependent([a, b])
  assert.throws(() => checkIndependent([a, a]), /Repeated group/)
  b.manifest.pilot = 'different'
  assert.throws(() => checkIndependent([a, b]), /different builds or pilots/)
})

test('only a complete matched subset can measure Catalyst effects', () => {
  const base = sample('verification-a')
  const { manifest, rows } = base
  const extra = {
    manifest: { ...manifest, options: { ...manifest.options, all: true }, count: 8 },
    rows: rows.slice(0, 24).map(row => ({ ...row, all: true })),
  }
  checkCatalysts(base, extra)
  assert.throws(() => checkCatalysts(base, base), /unmodified/)
  assert.throws(() => checkCatalysts(sample('verification-b'), extra), /same draws/)
  extra.rows[0].seed = rows[24].seed
  assert.throws(() => checkCatalysts(base, extra), /assignment/)
})

test('victory needs all fifty waves and a surviving seed, while a loss can be stranded', () => {
  const finish = { seed: 1, arrivals: [60, 80, 90, 120, 150], reef: 'crown', wave: 10, waves: 50, won: true, health: 1 }
  checkFinish(finish)
  checkFinish({ ...finish, won: false, health: 0 })
  checkFinish({ ...finish, won: false, wave: 6, waves: 46 })
  for (const patch of [{ health: 0 }, { won: false }, { waves: 49 }, { arrivals: [] }, { wave: 9, waves: 49 }]) {
    assert.throws(() => checkFinish({ ...finish, ...patch }), /finish/)
  }
})

test('wave exposure excludes earlier defeats and counts a leaking team only once', () => {
  const waves = pressure([
    { won: false, waves: 42, leaks: [] },
    { won: false, waves: 43, leaks: [{ reef: 'crown', wave: 3, lost: 2, causes: { '0/crab': 2, '1/eel': 1 } }] },
    { won: true, waves: 50, leaks: [{ reef: 'crown', wave: 3, lost: 2, causes: { '0/crab': 1 } }] },
  ])
  assert.equal(waves.length, 50)
  assert.deepEqual(waves[42], {
    reef: 'crown', wave: 3, reached: 2, leaked: 2, swimmers: { '0/crab': 3, '1/eel': 1 }, eliminated: 1, lostHealth: 4,
  })
  assert.equal(waves[49].eliminated, 0)
})

test('small observed gaps can still be uncertain across three comparisons', () => {
  function outcomes(n: number, coral: number) {
    return openers.flatMap(opener => Array.from({ length: n }, (_, i) =>
      ({ opener, won: i < n * (opener === 'coral' ? coral : 0.4) })))
  }
  const equal = parity(outcomes(1000, 0.4))
  assert.equal(equal.length, 3)
  assert.ok(equal.every(p => p.points === 0 && p.verdict === 'uncertain'))
  assert.ok(parity(outcomes(2000, 0.4)).every(p => p.verdict === 'inside'))
  const [first, second, third] = parity(outcomes(2000, 0.52))
  assert.equal(first.points, 12)
  assert.equal(first.verdict, 'outside')
  assert.equal(second.verdict, 'outside')
  assert.equal(third.verdict, 'inside')
})
