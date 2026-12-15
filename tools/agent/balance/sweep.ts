import { reefEncounters } from '../../../src/encounters.ts'
import { seedsForSchools } from '../experiments.ts'
import { check } from '../play.ts'
import type { Scenario } from './cases.ts'
import { runCases } from './simulate.ts'

const spending = ['mixed', 'rush', 'even', 'wide'] as const
const formations = ['compact', 'spread', 'pairs', 'gate'] as const

// Compare the same legal spending policy on every school schedule. After
// leaks or losses the wallets can diverge, which is part of the result.
export function sweepChoices(scenario: Scenario, variable: 'placements' | 'upgrades') {
  check(scenario.reef !== 'expedition' && !scenario.opening, 'Choose an isolated case without a fixed opening.')
  const { reef } = scenario
  const seeds = seedsForSchools(undefined, reef)
  const schedules = seeds.map(seed => reefEncounters(reef, seed))
  check(new Set(schedules.map(s => s.join(','))).size === seeds.length, 'Duplicate schedules. Refresh the seed sample.')

  const options = variable === 'placements'
    ? formations.map(layout => ({ name: layout, layout }))
    : spending.map(spending => ({ name: spending, spending }))
  const rows = options.flatMap(({ name, ...option }) => seeds.map((seed, i) => {
    const test = { ...scenario, seed, ...option }
    const { waves, status } = runCases([test], '').results[test.id]
    const last = waves.at(-1)!
    return {
      plan: name, seed, schedule: schedules[i], opening: waves[0].purchases, spent: waves[0].spent,
      firstLeak: waves.findIndex(w => Object.keys(w.leaks).length > 0) + 1 || null,
      waves: waves.length, health: last.health, won: status === 'won', leaks: last.leaks,
    }
  }))
  const summary = options.map(({ name }) => {
    const group = rows.filter(r => r.plan === name)
    const wins = group.filter(r => r.won).length
    const clean = group.filter(r => r.firstLeak !== 1)
    return {
      plan: name, openingSpent: group[0].spent, attempts: group.length, wins, percent: +(100 * wins / group.length).toFixed(1),
      cleanOpenings: clean.length, cleanThenLost: clean.filter(r => !r.won).length,
      meanWavesStarted: +(group.reduce((sum, r) => sum + r.waves, 0) / group.length).toFixed(2),
    }
  })
  return { scenario, variable, summary, rows }
}
