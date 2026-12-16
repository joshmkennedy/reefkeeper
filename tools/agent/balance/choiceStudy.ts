import { randomBytes } from 'node:crypto'
import { parseArgs } from 'node:util'
import { currentCombatVersion, expeditionRoute } from '../../../src/expeditionTypes.ts'
import { openers } from '../../../src/species.ts'
import { revision } from '../../revision.ts'
import { seedsForSchools } from '../experiments.ts'
import { check } from '../play.ts'
import { jobs } from '../climb/run.ts'
import { plans } from '../climb/plans.ts'
import { play } from '../climb/play.ts'
import { compare as compareRuns } from '../climb/report.ts'
import { fixtures, layouts, names, reefRun, summarize, waveRuns, type Outcome } from './choices.ts'

export function quick() {
  const rows: Outcome[] = []
  for (const { reef, wave, seed, budgets } of fixtures) {
    for (const opener of openers) {
      for (const layout of layouts) {
        for (const pearls of budgets) {
          rows.push(...waveRuns({ reef, opener, layout, seed, pearls }, wave))
        }
      }
    }
  }
  return rows
}

export function survey(id: string, starter: string, formation: string, budgets: number[], wave?: number, hold?: string) {
  const reef = expeditionRoute.find(r => r === id)
  const opener = openers.find(o => o === starter)
  const selected = formation.split(',').map(name => {
    const layout = layouts.find(l => l === name)
    check(layout, 'Choose compact, spread, pairs or gate')
    return layout
  })
  check(reef, 'Choose a reef from ' + expeditionRoute.join(', '))
  check(opener && new Set(selected).size === selected.length, 'Choose one opener and distinct layouts')
  check(budgets.length && new Set(budgets).size === budgets.length && budgets.every(p => Number.isSafeInteger(p) && p > 0),
    'Supply distinct positive whole pearl budgets')
  check(hold === undefined || (wave === undefined && /^\d+:\d+$/.test(hold)), 'Use --reserve pearls:wave on whole reefs')
  const [amount, until] = hold?.split(':').map(Number) ?? []
  const reserve = hold ? { pearls: amount, until } : undefined
  const rows: Outcome[] = []
  for (const seed of seedsForSchools(currentCombatVersion, reef)) {
    for (const layout of selected) {
      for (const pearls of budgets) {
        const setup = { reef, opener, layout, seed, pearls }
        if (wave === undefined) {
          rows.push(...names.map(name => reefRun(setup, name, reserve)))
        } else {
          rows.push(...waveRuns(setup, wave))
        }
      }
    }
  }
  return rows
}

// The same job list fixes the opener, school draws and controller assignments.
// Real offer pools, later purchases and seed health may diverge after a pick.
export function campaign(group: string, count: number) {
  check(group && Number.isSafeInteger(count) && count > 0, 'Supply a group and a positive count per opener')
  const work = jobs(count, group, { style: 'adaptive', split: true })
  const policies = [undefined, 'random-draft', 'role-recruits', 'role-draft'] as const
  const runs = policies.map(control => work.map(({ plan, seed, options }) =>
    play(plans[plan - 1], seed, { ...options, control })))
  const results = runs.map((rows, i) => {
    const policy = policies[i]
    const against = policy === 'role-draft' ? 'role-recruits' : policy === 'random-draft' ? undefined : 'random-draft'
    const base = policies.indexOf(against)
    const { paired, gained, lost } = compareRuns(runs[base], rows)
    return {
      policy: policy ?? 'ordinary', attempts: rows.length, wins: rows.filter(r => r.won).length,
      reachedDraft: rows.filter(r => r.offersSeen.length).length, vs: against ?? 'ordinary', paired, gained, lost,
    }
  })
  return { group, results, runs }
}

if (import.meta.main) {
  const string = { type: 'string' } as const
  const flag = { type: 'boolean' } as const
  const { values: v } = parseArgs({ options: {
    json: flag, reef: string, opener: string, layout: string, budgets: string, wave: string, reserve: string,
    campaign: flag, group: string, count: string,
  } })
  const build = revision()
  if (v.campaign) {
    check(Object.keys(v).every(k => ['campaign', 'group', 'count', 'json'].includes(k)), 'Use --campaign separately')
    const group = v.group ?? randomBytes(8).toString('hex')
    console.error('Expedition group', group)
    const study = campaign(group, Number(v.count ?? 8))
    if (v.json) {
      console.log(JSON.stringify({ build, ...study }))
    } else {
      console.table(study.results)
    }
  } else {
    check(v.count === undefined && v.group === undefined, 'Use --count and --group with --campaign')
    check(v.reef !== undefined || Object.keys(v).every(k => k === 'json'), 'Choose --reef for custom conditions')
    const rows = v.reef === undefined ? quick() : survey(v.reef, v.opener ?? 'coral', v.layout ?? 'compact',
      (v.budgets ?? '390').split(',').map(Number), v.wave === undefined ? undefined : Number(v.wave), v.reserve)
    const report = summarize(rows)
    if (v.json) {
      console.log(JSON.stringify({ build, ...report, rows }))
    } else {
      console.log(build, '· no Catalysts · spore = Tide Anemone + Spore Pod, no mutation')
      console.table(report.totals)
      console.table(report.contrasts)
      if (report.breakdown.length > 1) {
        console.log('Clears by reef / starting wave / placement / pearls')
        console.table(report.breakdown)
      }
      if (v.reef && new Set(rows.map(r => r.pearls)).size > 1) {
        console.log('Lowest tested pearls to clear each case')
        console.table(report.budgets)
      }
    }
  }
}
