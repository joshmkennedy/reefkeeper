import { readFileSync } from 'node:fs'
import { openers, recruits } from '../../../src/species.ts'
import { expeditionRoute } from '../../../src/expeditionTypes.ts'
import { check } from '../play.ts'
import { interval, summarize } from './run.ts'
import { plans } from './plans.ts'
import { access } from './access.ts'
import { targets } from './targets.ts'
import type { Run } from './play.ts'

type Pair = Run & { alternative?: Run }
function read(path: string) {
  const [header, ...lines] = readFileSync(path, 'utf8').trimEnd().split('\n')
  const manifest = JSON.parse(header)
  const rows: Pair[] = lines.map(line => JSON.parse(line))
  check(new Set(rows.map(r => r.seed)).size === rows.length, 'Repeated seeds')
  return { manifest, rows }
}

export function compare(before: Run[], after: Run[]) {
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
    check(match.plan === row.plan && match.all === row.all && match.style === row.style && !!match.coverage === !!row.coverage, 'Incompatible comparison')
    gained += Number(row.won && !match.won)
    lost += Number(!row.won && match.won)
    healthDelta += row.health - match.health
    paired++
  }
  return { paired, gained, lost, healthDelta: paired ? healthDelta / paired : null }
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
  return {
    ...summary, spread, targets: targets(rows), // Species planted and effective actions can differ.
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
      !r.all && r.style === 'experiment').length >= 1000),
  }
}

if (import.meta.main) {
  const { manifest, rows } = read(process.argv[2])
  const before = process.argv[3] ? read(process.argv[3]) : null
  const delta = before ? compare(before.rows, rows) : undefined
  if (before) {
    check(before.manifest.pilot === manifest.pilot && before.manifest.group === manifest.group &&
      before.manifest.options.refresh === manifest.options.refresh &&
      delta?.paired === rows.length && rows.length === before.rows.length, 'Incomplete or mismatched batches')
  }
  console.log(JSON.stringify({ manifest, summary: report(rows), delta }, null, 2))
}
