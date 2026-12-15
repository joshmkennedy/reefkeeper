import { reefEncounters } from '../../../src/encounters.ts'
import type { Species } from '../../../src/species.ts'
import { seedsForSchools } from '../experiments.ts'
import { check } from '../play.ts'
import type { ReefCase } from './cases.ts'
import { runCases } from './simulate.ts'

// Crown's original mixed-spending opening at 294 pearls. Fix the sites and
// levels when changing the position or species. Later waves can reinvest.
const sites = [
  [0, 1, 16, 3], [1, 3, 20, 2], [2, -1, 17, 2], [0, -2, 13, 2], [1, 3, 15, 2],
] as const
const original: Species[] = ['coral', 'anemone', 'spore']

function fixed(plants: Species[], dx = 0, dz = 0): ReefCase {
  return {
    reef: 'crown', seed: 106, layout: 'compact', pearls: 294, plants,
    opening: sites.map(([slot, x, z, level]) => [plants[slot], x + dx, z + dz, level]),
  }
}

const plans: Record<string, ReefCase> = {
  control: fixed(original),
  west: fixed(original, -1, 0),
  east: fixed(original, 1, 0),
  upstream: fixed(original, 0, -1),
  downstream: fixed(original, 0, 1),
  'maw-for-coral': fixed(['maw', 'anemone', 'spore']),
  'sponge-for-anemone': fixed(['coral', 'sponge', 'spore']),
  'reed-for-spore': fixed(['coral', 'anemone', 'reed']),
}

// Let the same buyer react to each wallet, including upgrade thresholds.
for (const pearls of [223, 227, 243, 259, 278, 284, 285, 294]) {
  plans['budget-' + pearls] = { reef: 'crown', seed: 106, layout: 'compact', plants: original, pearls }
}
plans.spread = { ...plans['budget-294'], layout: 'spread' }
// At this wallet a sixth planting fits before the next Coral upgrade does.
// Hold those 35 pearls until W2, keeping the five level-two sites unchanged.
plans['save-278'] = {
  ...plans['budget-278'], opening: sites.map(([slot, x, z]) => [original[slot], x, z, 2]),
}
// Keep the extra Pod. Change just the first purchase before wave two.
plans['upgrade-278'] = { ...plans['budget-278'], upgradeFirst: { wave: 2, plantId: 1 } }

export const clusterIds = Object.keys(plans)

export function clusterCase(id: string, seed: number) {
  check(Object.hasOwn(plans, id), 'Unknown Crown cluster case ' + id)
  const scenario = { ...plans[id], id, question: 'What makes the Crown cluster reliable?', seed }
  const { waves, status } = runCases([scenario], '').results[id]
  const last = waves.at(-1)!
  const leak = waves.find(w => Object.keys(w.leaks).length)
  return {
    seed, won: status === 'won', health: last.health, waves: waves.length,
    firstLeak: leak ? Number(leak.at.split('/')[1]) : null,
    leaks: leak?.leaks ?? {}, opening: waves[0].purchases, spent: waves[0].spent,
    healthByWave: waves.map(w => w.health),
  }
}

export function clusterStudy(ids = clusterIds) {
  const seeds = seedsForSchools(undefined, 'crown')
  const schedules = seeds.map(seed => reefEncounters('crown', seed))
  check(new Set(schedules.map(s => s.join(','))).size === seeds.length, 'Duplicate Crown schedules.')
  const results = ids.map(id => {
    const outcomes = seeds.map(seed => clusterCase(id, seed))
    const { opening, spent } = outcomes[0]
    check(outcomes.every(r => r.spent === spent && r.opening.join(';') === opening.join(';')), 'Opening varied by seed.')
    return {
      id, pearls: plans[id].pearls, spent, opening,
      wins: outcomes.filter(r => r.won).length,
      clean: outcomes.filter(r => r.won && r.firstLeak === null).length,
      outcomes: outcomes.map(({ opening, spent, ...r }) => r),
    }
  })
  return { seeds, schedules, results }
}

// Keep the per-draw health curves. A gain on one schedule can hide a loss
// on another if we only store clear percentages.
export function clusterReference(study: ReturnType<typeof clusterStudy>) {
  return {
    seeds: study.seeds,
    schedules: study.schedules,
    cases: Object.fromEntries(study.results.map(r => [r.id, {
      pearls: r.pearls, spent: r.spent, opening: r.opening, wins: r.wins, clean: r.clean,
      draws: r.outcomes.map(o => [o.won, o.healthByWave] as const),
    }])),
  }
}

// One line per opening so a change to a single strategy stays reviewable.
export function formatClusterReference(reference: ReturnType<typeof clusterReference>) {
  return [
    '{',
    '  "seeds": ' + JSON.stringify(reference.seeds) + ',',
    '  "schedules": ' + JSON.stringify(reference.schedules) + ',',
    '  "cases": {',
    Object.entries(reference.cases).map(([id, row]) => '    ' + JSON.stringify(id) + ': ' + JSON.stringify(row)).join(',\n'),
    '  }',
    '}',
    '',
  ].join('\n')
}
