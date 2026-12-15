import { openers, recruits } from '../../../src/species.ts'
import { expeditionRoute } from '../../../src/expeditionTypes.ts'
import { plans } from './plans.ts'
import { interval } from './run.ts'
import type { Run } from './play.ts'

// No optimization seed, Catalyst pass, or combat override can certify a release.
// Count opener diversity separately from percentage-point deviations.
const policy = {
  learning: [10, 20], experiment: [35, 45], adaptive: [55, 65], specialist: [70, 80], exceptional: [90, 98],
} as const
const reefGoals = [97, 92, 84, 80, 66]

export function targets(rows: Run[]) {
  const style = rows[0]?.style
  const regular = style === 'experiment'
  const goals: { measure: string, observed: number | null, range: readonly number[], distance: number | null }[] = []
  function score(measure: string, observed: number | null, [min, max]: readonly number[]) {
    const distance = observed === null ? null : Math.max(min - observed, observed - max, 0)
    goals.push({ measure, observed, range: [min, max], distance })
  }
  function rate(sample: Run[], matches: (row: Run) => boolean) {
    if (!sample.length) {
      return null
    }
    return 100 * sample.filter(matches).length / sample.length
  }
  const won = (r: Run) => r.won
  if (style && style !== 'focused') {
    score('expedition', rate(rows, won), style === 'solo' ? [0, 10] : policy[style])
  }

  const wins = rows.filter(won)
  const byRoster = new Map<string, number>()
  for (const r of wins) {
    const key = [...r.placed].sort().join('/')
    byRoster.set(key, 1 + (byRoster.get(key) ?? 0))
  }
  const families = [...byRoster].sort((a, b) => b[1] - a[1])
  const missing = rows.filter(r => !r.mutations.includes(plans[r.plan - 1].cards[0]))
  if (regular) {
    const rates = openers.map(k => {
      const p = rate(rows.filter(r => r.opener === k), won)
      score(k, p, [35, 45])
      return p
    })
    score('opener gap', rates.every(r => r !== null) ? Math.max(...rates) - Math.min(...rates) : null, [0, 5])
    for (const recruit of recruits) {
      score(recruit + ' active in wins', rate(wins, r => r.active.includes(recruit)), [10, 60])
      score(recruit + ' winning openers', new Set(wins.filter(r => r.active.includes(recruit)).map(r => r.opener)).size, [2, 3])
    }
    score('win after missing main card', rate(missing, won), [30, 45])
  }
  const route = expeditionRoute.map((reef, i) => {
    const reached = rows.filter(r => r.arrivals.length > i)
    const cleared = reached.filter(r => r.won || r.reef !== reef)
    return { reef, goal: reefGoals[i], measured: interval(cleared.length, reached.length) }
  })
  const outside = goals.filter(g => g.distance === null || g.distance > 0)
  // Overall averages can improve while an opener disappears. Report the
  // largest deviation without converting it to a pass.
  const measured = goals.flatMap(g => g.distance === null || g.measure.endsWith(' winning openers') ? [] : [g.distance])
  return { goals, outside: outside.map(g => g.measure), route, families, worst: measured.length ? Math.max(...measured) : null }
}
