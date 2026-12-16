import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, segment } from '../src/game.ts'
import { encounter } from '../src/encounters.ts'
import { battleMap } from '../src/layout.ts'
import { speciesIds } from '../src/species.ts'
import { scenarios } from '../tools/agent/balance/cases.ts'
import { compare, compareLanes, describe, readBaseline } from '../tools/agent/balance/compare.ts'
import { courses, laneReport } from '../tools/agent/balance/lane.ts'
import { runCases } from '../tools/agent/balance/simulate.ts'
import { sweepChoices } from '../tools/agent/balance/sweep.ts'
import { invest } from '../tools/agent/pace.ts'
import { Trial } from '../tools/agent/play.ts'

test('the balance reference covers live decisions, including successful and unsuccessful defenses', () => {
  const { results } = readBaseline()
  const ids = scenarios.map(c => c.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(Object.keys(results).sort(), ids.sort())
  const played = Object.values(results)
  const active = new Set(played.flatMap(r => r.waves.flatMap(w =>
    Object.entries(w.output).filter(([, stats]) => stats.attacks > 0).map(([kind]) => kind))))
  assert.deepEqual(active, new Set(speciesIds))
  assert.ok(played.some(r => r.status === 'lost'))
  assert.ok(played.some(r => r.conditions.reef === 'expedition' && r.status === 'won'))
})

test('each control route has the same length, legal spacing and the intended junction', () => {
  for (const [key, course] of Object.entries(courses)) {
    assert.notEqual(course, battleMap('temple'))
    assert.equal(course.reefs.length, 0)
    assert.equal(course.entries.length, key.endsWith('Merge') ? 2 : 1)
    for (const route of course.routes) {
      assert.equal((route.length - 1) * segment, 40)
      for (const [i, p] of route.slice(1).entries()) {
        assert.ok(Math.abs(Math.hypot(p.x - route[i].x, p.z - route[i].z) - segment) < 1e-10)
      }
      assert.equal(route.at(-1)!.x, course.seed.x)
      assert.ok(route.at(-1)!.z === course.seed.z)
    }
    if (course.routes.length === 2) {
      const [a, b] = course.routes
      const junction = (key.startsWith('early') ? 8 : 32) / segment
      assert.ok(a[junction].z === b[junction].z)
      const split = key.endsWith('Split')
      assert.equal(a[junction - 1].z === b[junction - 1].z, split)
      assert.equal(a[junction + 1].z === b[junction + 1].z, !split)
    }
  }
})

test('the short courses finish every school and match the saved combat measurements', () => {
  const rows = laneReport()
  for (const [key, r] of Object.entries(rows)) {
    const school = Number(key.split('/').at(-1))
    assert.equal(r.kills + r.leaks.reduce((sum, n) => sum + n, 0), encounter(school).size)
  }
  const changes = compareLanes(readBaseline().lanes, rows)
  assert.equal(changes.length, 0, JSON.stringify(changes.slice(0, 5)))
})

test('repeat representative builds on every reef plus a full expedition', () => {
  const ids = new Set(['temple-rush', 'temple-drum', 'temple-urchin', 'kelp-veil', 'ember-false-start-spread', 'ember-bite',
    'mirror-bend', 'crown-original-compact', 'crown-original-even', 'voyage-2147483754-early'])
  const selected = scenarios.filter(s => ids.has(s.id))
  assert.equal(selected.length, ids.size)
  const differences = compare(readBaseline(), runCases(selected, 'test'), ids)
  assert.equal(differences.length, 0, '\n' + describe(differences) +
    '\nInspect with npm run balance -- --case=ID. See docs/balance.md before accepting results.')
})

test('a swimmer health change is visible from its first wave even if both defenses win', t => {
  const opening = scenarios.filter(c => c.id === 'temple-coral')
  const before = runCases(opening, 'before')
  const stats = Game.prototype.enemyStats
  t.mock.method(Game.prototype, 'enemyStats', function (this: Game, ...args: Parameters<typeof stats>) {
    const value = stats.apply(this, args)
    return args[0] === 'dart' ? { ...value, hp: value.hp + 1 } : value
  })
  const after = runCases(opening, 'after')
  const [diff] = compare(before, after)
  assert.equal(diff.kind, 'changed')
  assert.equal(diff.changes[0].at, 'temple/1')
  assert.equal(diff.changes[0].field, 'school.swimmers.dart/standard.hp')
  assert.ok(diff.changes.some(c => c.field === 'output.coral.damage'))
})

test('new and removed cases, new conditions, changed timing and shorter runs are distinct', () => {
  const base = readBaseline()
  // Exercise status changes even when the latest Kelp defense lost.
  base.results['kelp-coral'].status = 'won'
  const candidate = structuredClone(base)
  const result = candidate.results['kelp-coral']
  result.status = 'lost'
  result.waves.pop()
  result.waves[3].seconds += 2
  candidate.results['ember-fan'].conditions.seed++
  delete candidate.results['mirror-bend']
  candidate.results['extra'] = base.results['temple-coral']
  const differences = compare(base, candidate)
  assert.deepEqual(differences.map(d => d.kind), ['won → lost', 'setup changed', 'removed', 'added'])
  assert.deepEqual(differences[0].changes.map(c => c.field), ['seconds', 'reached'])
})

test('upgrade policies spend the same starting wallet through different legal orders', () => {
  const levels = []
  for (const spending of ['rush', 'even', 'wide'] as const) {
    const trial = new Trial({ reef: 'ember', seed: 106, pearls: 165, roster: ['coral', 'anemone', 'spore'] })
    invest(trial, 'compact', trial.run.colony.roster, spending)
    levels.push(trial.run.game.turrets.map(t => t.level))
  }
  assert.deepEqual(levels, [[3, 3], [2, 2, 2], [1, 1, 1, 1, 1]])
})

test('sweep rows retain their matching seed, opening, budget and results', () => {
  const { summary, rows } = sweepChoices(scenarios.find(c => c.id === 'temple-coral')!, 'placements')
  assert.equal(summary.length, 4)
  assert.equal(new Set(rows.map(r => r.spent)).size, 1)
  assert.equal(new Set(rows.map(r => r.seed)).size, 1)
  assert.ok(new Set(rows.map(r => r.opening.join(','))).size > 1)
  assert.equal(summary.reduce((n, r) => n + r.wins, 0), rows.filter(r => r.won).length)
})
