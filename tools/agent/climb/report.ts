import { readFileSync } from 'node:fs'
import { openers, recruits } from '../../../src/species.ts'
import { expeditionRoute } from '../../../src/expeditionTypes.ts'
import { check } from '../play.ts'
import { interval, summarize } from './run.ts'
import { plans } from './plans.ts'
import { access } from './access.ts'
import { targets } from './targets.ts'
import { isDraftControl, type Run } from './play.ts'

type Pair = Run & { alternative?: Run }
export function read(path: string) {
  const [header, ...lines] = readFileSync(path, 'utf8').trimEnd().split('\n')
  const manifest = JSON.parse(header)
  const rows: Pair[] = lines.map(line => JSON.parse(line))
  check(new Set(rows.map(r => r.seed)).size === rows.length, 'Repeated seeds')
  return { manifest, rows }
}

type Contrast = 'matched' | 'buyers' | 'sites' | 'upgrades'
export function compare(before: Run[], after: Run[], contrast: Contrast = 'matched') {
  const old = new Map(before.map(r => [r.seed, r]))
  let gained = 0
  let lost = 0
  let paired = 0
  let healthDelta = 0
  for (const row of after) {
    const match = old.get(row.seed)
    if (!match) {
      continue
    }
    check(match.plan === row.plan && match.all === row.all && match.style === row.style, 'Incompatible comparison')
    const arm = (r: Run) => r.coverage ? 'coverage' : r.routeSites ? 'hybrid' : 'formation'
    const compatible = contrast === 'matched' ? arm(row) === arm(match)
      : contrast === 'buyers' ? arm(match) === 'formation' && arm(row) === 'coverage'
      : contrast === 'sites' ? arm(match) === 'formation' && arm(row) === 'hybrid'
      : arm(match) === 'hybrid' && arm(row) === 'coverage'
    check(compatible, 'Incompatible placement comparison')
    gained += Number(row.won && !match.won)
    lost += Number(!row.won && match.won)
    healthDelta += row.health - match.health
    paired++
  }
  return { paired, gained, lost, healthDelta: paired ? healthDelta / paired : null }
}

// Secondary measure of progress. A tied defeat can still move a player
// into the next wave. Two health lets the seed survive another heavy leak
// when the weaker finish already cleared with at least one health left.
export function improvedFinish(a: Pick<Run, 'won' | 'waves' | 'health'>, b: Pick<Run, 'won' | 'waves' | 'health'>) {
  if (a.won !== b.won) {
    return a.won
  }
  return a.won ? a.health >= b.health + 2 : a.waves > b.waves
}

// Present effects in the direction of using the ordinary policy. Keep the
// denominator of all assigned attempts beside the subset facing a choice.
export function decisionStudy(ordinary: Run[], controls: Run[]) {
  const kind = controls[0]?.control
  check(kind && controls.every(r => r.control === kind) && ordinary.every(r => !r.control), 'Use one control and an ordinary group')
  const bySeed = new Map(controls.map(r => [r.seed, r]))
  const delta = compare(controls, ordinary)
  check(delta.paired === ordinary.length && delta.paired === controls.length &&
    bySeed.size === controls.length && new Set(ordinary.map(r => r.seed)).size === ordinary.length, 'Missing or repeated decisions')

  const exposed = ordinary.filter(r => {
    if (kind === 'alternate-card') {
      return !!bySeed.get(r.seed)!.passed
    }
    if (kind === 'skip-shops') {
      return r.decisions.some(d => d.includes('/buy '))
    }
    if (isDraftControl(kind)) {
      const choices = (row: Run) => row.decisions.filter(d => /\/(evolve|buy) /.test(d))
      return choices(r).join('|') !== choices(bySeed.get(r.seed)!).join('|')
    }
    const plan = plans[r.plan - 1]
    return r.placed.some(k => k !== plan.opener && !plan.partners.some(p => p === k))
  })
  const observed = exposed.map(r => bySeed.get(r.seed)!)
  const effect = compare(observed, exposed)
  const wins = ordinary.filter(r => r.won).length
  const recovered = controls.filter(r => r.passed && r.mutations.includes(r.passed.wanted)).length
  return {
    kind, attempts: ordinary.length, wins, controlWins: controls.filter(r => r.won).length,
    percentOfAttemptsSaved: interval(delta.gained, ordinary.length),
    betterFinish: interval(ordinary.filter(r => improvedFinish(r, bySeed.get(r.seed)!)).length, ordinary.length),
    worseFinish: interval(ordinary.filter(r => improvedFinish(bySeed.get(r.seed)!, r)).length, ordinary.length),
    percentOfWinsSaved: interval(delta.gained, wins),
    exposed: { ...effect, wins: exposed.filter(r => r.won).length, controlWins: observed.filter(r => r.won).length },
    recovered: kind === 'alternate-card' ? recovered : undefined,
    plannedTriggered: kind === 'alternate-card' ? exposed.filter(r => r.triggers[bySeed.get(r.seed)!.passed!.wanted]).length : undefined,
    alternateTriggered: kind === 'alternate-card' ? observed.filter(r => r.triggers[r.passed!.taken]).length : undefined,
  }
}

export function buyerStudy(rows: Run[]) {
  const formation = rows.filter(r => !r.coverage && !r.routeSites)
  const hybrid = rows.filter(r => r.routeSites)
  const coverage = rows.filter(r => r.coverage)
  for (const sample of [formation, coverage, hybrid]) {
    check(new Set(sample.map(r => r.seed)).size === sample.length, 'Repeated buyer')
  }
  const contrast = (first: Run[], second: Run[], mode: Contrast) => {
    const delta = compare(first, second, mode)
    check(delta.paired === first.length && delta.paired === second.length && delta.paired > 0, 'Missing buyer')
    return delta
  }
  const outcome = (sample: Run[]) => interval(sample.filter(r => r.won).length, sample.length)
  return {
    formation: outcome(formation), hybrid: outcome(hybrid), coverage: outcome(coverage),
    both: contrast(formation, coverage, 'buyers'),
    sites: hybrid.length ? contrast(formation, hybrid, 'sites') : null,
    upgrades: hybrid.length ? contrast(hybrid, coverage, 'upgrades') : null,
  }
}

export function report(rows: Pair[]) {
  const wins = rows.filter(r => r.won)
  const focused = rows.filter(r => r.alternative)
  const sample = (a: Run[], fn: (r: Run) => boolean) => interval(a.filter(fn).length, a.length)
  const groups = (a: Run[], fn: (r: Run) => string) => Object.fromEntries([...new Set(a.map(fn))].map(k => {
    const group = a.filter(r => fn(r) === k)
    return [k, sample(group, r => r.won)]
  }))
  const atCrown = rows.filter(r => r.reef === 'crown')
  const reached = atCrown.map(row => {
    const plan = plans[row.plan - 1]
    const hand = access(plan, row)
    return {
      ...hand, won: row.won,
      plantedPlan: plan.partners.every(k => row.placed.includes(k)),
      activePlan: plan.partners.every(k => row.active.includes(k)),
      mainTriggered: !!row.triggers[plan.cards[0]],
    }
  })
  function measure(predicate: (r: typeof reached[number]) => boolean) {
    const group = reached.filter(predicate)
    return { access: interval(group.length, reached.length), victory: interval(group.filter(r => r.won).length, group.length) }
  }
  const summary = summarize(rows)
  const rates = openers.map(k => summary.byOpener[k]?.pct).filter(p => p !== undefined)
  const spread = rates.length === 3 ? Math.max(...rates) - Math.min(...rates) : null
  const full = (r: Run) => r.health === (r.entryHealth?.[0] ?? (r.all ? 11 : 10))
  return {
    ...summary, spread, targets: targets(rows), // Species planted and effective actions can differ.
    // Recovery, repairs and New Bloom can erase earlier leaks.
    finishes: {
      fullHealth: sample(wins, full),
      fullAfterDamage: sample(wins, r => full(r) && r.leaks.length > 0),
      untouched: sample(wins, r => !r.leaks.length),
      cleanCrown: sample(wins, r => !r.leaks.some(l => l.reef === 'crown')),
    },
    benched: groups(rows, r => String(r.roster.filter(k => !r.placed.includes(k)).length)),
    active: groups(rows, r => String(r.active.length)),
    recruits: Object.fromEntries(recruits.map(k => [k, sample(wins, r => r.active.includes(k))])),
    crownEntrants: rows[0]?.style === 'solo' ? undefined : {
      functional: measure(r => r.functional), recognizable: measure(r => r.recognizable),
      strong: measure(r => r.strong), main: measure(r => r.main),
      exact: measure(r => r.exact), exceptional: measure(r => r.exceptional),
      plannedPartnersPlanted: measure(r => r.plantedPlan),
      plannedPartnersFired: measure(r => r.activePlan),
      signatureTriggered: measure(r => r.mainTriggered),
    },
    bought: sample(wins, r => r.decisions.some(action => action.includes('/buy '))),
    forcedByReef: Object.fromEntries(expeditionRoute.map(id => [id, rows.filter(r => r.forced.includes(id)).length])),
    focused: { opportunity: interval(focused.length, rows.length), takingThird: compare(focused, focused.map(r => r.alternative!)) },
    primarySampleReached: openers.every(k => rows.filter(r => r.opener === k &&
      !r.all && !r.control && r.style === 'experiment').length >= 1000),
  }
}

if (import.meta.main && process.argv[2] === '--buyers') {
  const files = process.argv.slice(3).map(read)
  check(files.length >= 2 && files.every(({ manifest: m }) =>
    m.group === files[0].manifest.group && m.pilot === files[0].manifest.pilot &&
    m.build === files[0].manifest.build && m.options.refresh === files[0].manifest.options.refresh &&
    m.options.supportFirst === files[0].manifest.options.supportFirst && !m.options.tune && !m.options.strength),
  'Use matching surveys of the same game and pilot.')
  console.log(JSON.stringify(buyerStudy(files.flatMap(f => f.rows)), null, 2))
} else if (import.meta.main) {
  const { manifest, rows } = read(process.argv[2])
  const before = process.argv[3] ? read(process.argv[3]) : null
  const delta = before ? compare(before.rows, rows) : undefined
  if (before) {
    check(before.manifest.pilot === manifest.pilot && before.manifest.group === manifest.group &&
      before.manifest.options.refresh === manifest.options.refresh &&
      delta?.paired === rows.length && rows.length === before.rows.length, 'Incomplete or mismatched batches')
  }
  let decisions
  if (before && manifest.options.control) {
    const { control, ...policy } = manifest.options
    check(manifest.build === before.manifest.build && JSON.stringify(policy) === JSON.stringify(before.manifest.options),
      'Compare one control with the ordinary policy on the same build')
    decisions = decisionStudy(before.rows, rows)
  }
  console.log(JSON.stringify({ manifest, summary: report(rows), delta, decisions }, null, 2))
}
