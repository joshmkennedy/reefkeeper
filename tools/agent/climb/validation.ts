// Read-only analysis. Never treat a full file as proof of fresh draws,
// calibration of a decision policy, or human acceptance.
import { isDeepStrictEqual } from 'node:util'
import { expeditionRoute } from '../../../src/expeditionTypes.ts'
import { openers, recruits } from '../../../src/species.ts'
import { check } from '../play.ts'
import { plans } from './plans.ts'
import type { Options, Run } from './play.ts'
import { interval, jobs } from './run.ts'
import { read, report } from './report.ts'

type Manifest = { build: string, pilot: string, group: string, count: number, options: Options, opener?: string }
type Assignment = Pick<Run, 'seed' | 'plan' | 'opener' | 'coverage' | 'all' | 'style' | 'routeSites' | 'control'>
const primary: Options = { style: 'experiment', split: true, all: false, coverage: false, refresh: false }

function checkSchedule(m: Manifest, rows: Assignment[], all: boolean) {
  check(m.group && m.group !== 'train' && m.build && m.pilot, 'A named holdout, build and pilot are required')
  check(!m.opener && isDeepStrictEqual(m.options, { ...primary, all }), 'Use the unmodified split pilot with the specified Catalyst setting')
  check(Number.isSafeInteger(m.count) && m.count >= (all ? 8 : 1000) && m.count % 8 === 0, 'Missing balanced blocks per opener')
  check(rows.length === m.count * openers.length, 'Incomplete holdout')

  const expected = new Map(jobs(m.count, m.group, m.options).map(j => [j.seed, j]))
  for (const r of rows) {
    const assignment = expected.get(r.seed)
    check(assignment && assignment.plan === r.plan && plans[r.plan - 1].opener === r.opener &&
      assignment.options.coverage === r.coverage && !r.routeSites && r.style === 'experiment' && r.all === all && !r.control,
    'Repeated seed or unexpected assignment on ' + r.seed)
    expected.delete(r.seed)
  }
  check(!expected.size, 'Missing assignment')
}

export function checkAssignments(m: Manifest, rows: Assignment[]) {
  checkSchedule(m, rows, false)
}

type Batch = { manifest: Manifest, rows: Assignment[] }

export function checkCatalysts(base: Batch, extra: Batch) {
  checkAssignments(base.manifest, base.rows)
  checkSchedule(extra.manifest, extra.rows, true)
  check(base.manifest.group === extra.manifest.group && extra.manifest.count <= base.manifest.count &&
    base.manifest.build === extra.manifest.build && base.manifest.pilot === extra.manifest.pilot,
  'Catalyst comparison requires the same draws, build and pilot')
}

export function checkIndependent(batches: Batch[]) {
  const groups = new Set<string>()
  const seeds = new Set<number>()
  for (const { manifest, rows } of batches) {
    checkAssignments(manifest, rows)
    check(manifest.build === batches[0].manifest.build && manifest.pilot === batches[0].manifest.pilot,
      'Cannot combine different builds or pilots')
    check(!groups.has(manifest.group), 'Repeated group')
    groups.add(manifest.group)
    for (const { seed } of rows) {
      check(!seeds.has(seed), 'Repeated draw between groups')
      seeds.add(seed)
    }
  }
}

// Newcombe difference of independent proportions. Use Wilson bounds with
// a Bonferroni adjustment for all three comparisons, before looking at rank.
export function parity(rows: Pick<Run, 'opener' | 'won'>[]) {
  const z = 2.39398
  const estimates = openers.map(opener => {
    const sample = rows.filter(r => r.opener === opener)
    const n = sample.length
    check(n > 0, 'Missing ' + opener)
    const p = sample.filter(r => r.won).length / n
    const offset = z * Math.sqrt(n * p * (1 - p) + z ** 2 / 4)
    const middle = n * p + z ** 2 / 2
    return { opener, p, lo: (middle - offset) / (n + z ** 2), hi: (middle + offset) / (n + z ** 2) }
  })
  const pct = (p: number) => Math.round(10000 * p) / 100
  return estimates.flatMap((a, i) => estimates.slice(i + 1).map(b => {
    const gap = a.p - b.p
    const lo = gap - Math.hypot(a.p - a.lo, b.hi - b.p)
    const hi = gap + Math.hypot(a.hi - a.p, b.p - b.lo)
    const verdict = lo > 0.05 || hi < -0.05 ? 'outside' : lo > -0.05 && hi < 0.05 ? 'inside' : 'uncertain'
    return { first: a.opener, second: b.opener, points: pct(gap), ci: [pct(lo), pct(hi)], verdict }
  }))
}

type Finish = Pick<Run, 'won' | 'wave' | 'waves' | 'health' | 'reef' | 'arrivals' | 'seed'>

export function checkFinish(row: Finish) {
  const index = expeditionRoute.indexOf(row.reef as typeof expeditionRoute[number])
  // This study is specific to the five-by-ten campaign. Running out of
  // pearls can end an expedition before the seed loses its last health.
  check(index >= 0 && row.arrivals.length === index + 1 &&
    Number.isInteger(row.wave) && row.wave >= 1 && row.wave <= 10 &&
    row.waves === 10 * index + row.wave && Number.isInteger(row.health) && row.health >= 0 &&
    typeof row.won === 'boolean' && (row.won === (row.waves === 50 && row.health > 0)),
  'Inconsistent finish on ' + row.seed)
}

// A team that failed on an earlier wave had no chance to leak here.
// Count teams affected separately from the number of swimmers that escaped.
type Exposure = Pick<Run, 'waves' | 'leaks' | 'won'>

export function pressure(rows: Exposure[]) {
  return expeditionRoute.flatMap((reef, i) => Array.from({ length: 10 }, (_, j) => {
    const wave = j + 1
    const position = 10 * i + wave
    const exposed = rows.filter(row => row.waves >= position)
    const hits = exposed.flatMap(row => row.leaks.filter(l => l.reef === reef && l.wave === wave))
    const swimmers: Record<string, number> = {}
    for (const hit of hits) {
      for (const [key, count] of Object.entries(hit.causes)) {
        swimmers[key] = (swimmers[key] ?? 0) + count
      }
    }
    return {
      reef, wave, reached: exposed.length, leaked: hits.length, swimmers,
      eliminated: exposed.filter(row => !row.won && row.waves === position).length,
      lostHealth: hits.reduce((n, hit) => n + hit.lost, 0),
    }
  }))
}

export function evidence(rows: Run[]) {
  const wins = rows.filter(r => r.won)
  const winRate = (sample: Run[]) => interval(sample.filter(r => r.won).length, sample.length)
  const missing = rows.filter(r => !r.mutations.includes(plans[r.plan - 1].cards[0]))
  const families = new Map<string, Run[]>()
  for (const row of rows) {
    checkFinish(row)
    const plan = plans[row.plan - 1]
    const key = [row.opener, ...plan.partners.slice().sort()].join('/')
    const family = families.get(key) ?? []
    family.push(row)
    families.set(key, family)
  }
  const intended = [...families].sort(([a], [b]) => a.localeCompare(b)).map(([family, attempts]) => {
    const formed = attempts.filter(r => plans[r.plan - 1].partners.every(k => r.active.includes(k)))
    return { family, assigned: winRate(attempts), bothPartnersFired: winRate(formed) }
  })
  // The same active species can serve more than one strategy. Preserve
  // concentration by stated intent, roster and actual actions separately.
  const share = (key: (r: Run) => string) => {
    const counts = new Map<string, number>()
    for (const r of wins) {
      const id = key(r)
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
      .map(([id, count]) => ({ id, share: interval(count, wins.length) }))
  }
  return {
    summary: report(rows), parity: parity(rows), intended,
    pressure: Object.fromEntries(openers.map(k => [k, pressure(rows.filter(r => r.opener === k))])),
    missingMain: winRate(missing), missingAtCrown: winRate(missing.filter(r => r.reef === 'crown')),
    byBuyer: openers.map(opener => ({
      opener, route: winRate(rows.filter(r => r.opener === opener && r.coverage)),
      formation: winRate(rows.filter(r => r.opener === opener && !r.coverage)),
    })),
    winningPartners: recruits.map(kind => ({ kind, openers: openers.map(opener => ({
      opener, firedInWins: wins.filter(r => r.opener === opener && r.active.includes(kind)).length,
    })) })),
    concentration: { intended: share(r => String(r.plan)), planted: share(r => [...r.placed].sort().join('/')),
      active: share(r => [...r.active].sort().join('/')) },
  }
}

// The Catalyst subset is the first N assignments for each opener, fixed
// before seeing outcomes. Never add it to the primary validation totals.
if (import.meta.main && process.argv[2] === '--catalysts') {
  check(process.argv.length === 5, 'Supply the ordinary holdout then its Catalyst subset')
  const base = read(process.argv[3])
  const extra = read(process.argv[4])
  checkCatalysts(base, extra)
  const original = new Map(base.rows.map(r => [r.seed, r]))
  const pairs = extra.rows.map(after => {
    const before = original.get(after.seed)!
    checkFinish(before)
    checkFinish(after)
    return { before, after }
  })
  const effects = (sample: typeof pairs) => ({
    ordinary: interval(sample.filter(r => r.before.won).length, sample.length),
    catalysts: interval(sample.filter(r => r.after.won).length, sample.length),
    gained: sample.filter(r => !r.before.won && r.after.won).length,
    lost: sample.filter(r => r.before.won && !r.after.won).length,
  })
  const byOpener = openers.map(opener => ({ opener, ...effects(pairs.filter(r => r.before.opener === opener)) }))
  console.log(JSON.stringify({ manifest: extra.manifest, overall: effects(pairs), byOpener }, null, 2))
} else if (import.meta.main) {
  const batches = process.argv.slice(2).map(read)
  check(batches.length, 'Pass one or more complete holdout JSONL files')
  checkIndependent(batches)
  const separate = batches.map(({ manifest, rows }) => ({ manifest, ...evidence(rows) }))
  const combined = batches.length > 1 ? evidence(batches.flatMap(b => b.rows)) : undefined
  console.log(JSON.stringify({ separate, combined }, null, 2))
}
