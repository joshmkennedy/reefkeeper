// Budgets drawn from actual expeditions. Isolate the wallet by resetting
// everything else, including health, between tests.
import { readFileSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { finalists } from './crossStudy.ts'
import { variants } from './buildSearch.ts'
import { schoolSeeds } from '../experiments.ts'
import { simulate, type Plan } from './strategyStudy.ts'
import { contenders, nearby } from './toleranceStudy.ts'
import { seeded32 } from '../../../src/random.ts'
import { preferred, reference } from './reference.ts'
import type { Treatment } from './studyReef.ts'

const discount = { upgrade: { sponge: 0.8, veil: 0.8, reed: 0.8, maw: 0.8, orchid: 0.8, clam: 0.8 } }
const rules: Record<string, Treatment> = {
  live: contenders.live,
  faster: contenders.widerFaster,
  hold: contenders.reactions,
  discount: { ...contenders.reactions, ...discount },
}

export const costs: Record<string, Treatment> = {
  live: contenders.live,
  sale: { ...contenders.live, ...discount },
  liveFaster: contenders.stockFaster,
  both: { ...contenders.stockFaster, ...discount },
  wider: variants.standard,
  widerSale: { ...variants.standard, ...discount },
  widerFaster: contenders.widerFaster,
  widerBoth: { ...contenders.widerFaster, ...discount },
  interactions: { ...contenders.reactions, ...discount },
  cheaper: { ...contenders.widerFaster, upgrade: { sponge: 0.7, veil: 0.7, reed: 0.7, maw: 0.7, orchid: 0.7, clam: 0.7 } },
}

const advances: Record<string, Treatment> = {
  live: contenders.live,
  early: { ...contenders.live, advance: 30 },
  currentBoth: costs.both,
  currentEarly: { ...costs.both, advance: 30 },
  widerBoth: costs.widerBoth,
  widerHalf: { ...costs.widerBoth, advance: 15 },
  widerEarly: { ...costs.widerBoth, advance: 30 },
}

function loadLayouts(directory: string) {
  if (directory === 'reference') {
    return reference
  }
  const layouts = finalists(directory + '/search1').filter(r => r.source === 'faster').map(r => r.plan)
  for (const id of ['drag-faster', 'garden-reactions', 'barrage-faster', 'hunt-faster']) {
    const plan: Plan = JSON.parse(readFileSync(directory + '/refine/' + id + '.json', 'utf8')).winner.plan
    layouts.push({ ...plan, name: id })
  }
  return layouts
}

// Quick offline comparison. No regenerated search, model calls or disk writes.
function compare(pearls: number, only?: string) {
  const subset = reference.filter(plan => !only || plan.name.split('-')[0] === only)
  if (!subset.length || !Number.isSafeInteger(pearls) || pearls < 35) {
    throw new Error('Use at least 35 pearls and an optional team name from reference.ts.')
  }
  const scores = subset.map(plan => {
    function clears(treatment: Treatment, muted?: Plan['plants'][number][0]) {
      return schoolSeeds.filter(seed =>
        simulate({ ...plan, inCombat: true }, seed, pearls, treatment, muted).result.status === 'won').length
    }
    const species = [...new Set(plan.plants.map(p => p[0]))]
    const current = clears(costs.live)
    const both = clears(costs.both)
    const disabled = only ? species.map(k => k + ' ' + clears(costs.both, k)).join(', ') : undefined
    return { team: plan.name.split('-')[0], layout: plan.name, species: species.join(', '), current, both, disabled }
  })
  console.table(scores)
  for (const field of ['current', 'both'] as const) {
    const teams = new Set(scores.map(r => r.team))
    const viable = new Set(scores.filter(r => r[field] >= 4).map(r => r.team))
    const total = scores.reduce((sum, row) => sum + row[field], 0)
    console.log(field, viable.size + '/' + teams.size, 'teams at four clears or more,',
      total + '/' + scores.length * schoolSeeds.length, 'clears across all layouts')
  }
}

// One layout per team, preferring the four refined layouts. Keep the exact
// same perturbation for both trials, including each preferred planting site.
async function placementChecks(deadline: number, poison: boolean) {
  const random = seeded32(58413)
  const settings: Record<string, Treatment> = poison ? {
    poison: { ...costs.live, venomTicks: 3 },
    bothPoison: { ...costs.both, venomTicks: 3 },
  } : { current: costs.live, both: costs.both }
  for (const [team, plan] of preferred) {
    for (let index = 1; index <= 12; index++) {
      const candidate = { ...nearby(plan, random), inCombat: true }
      // Advance the same random sequence even when skipping unaffected teams.
      if (poison && !plan.plants.some(p => p[0] === 'veil')) {
        continue
      }
      for (const [group, rules] of Object.entries(settings)) {
        if (!(Date.now() < deadline)) {
          throw new Error('Supply a future ISO deadline.')
        }
        for (const seed of schoolSeeds) {
          const row = simulate(candidate, seed, 155, rules)
          console.log(JSON.stringify({ ...row, team, index, group }))
        }
        await pause(350)
      }
    }
    console.error(new Date().toISOString(), plan.name)
  }
}

if (import.meta.main && process.argv[2] === 'nearby') {
  await placementChecks(Date.parse(process.argv[3]), process.argv[4] === 'poison')
} else if (import.meta.main && process.argv[2] === 'compare') {
  compare(Number(process.argv[3] ?? 155), process.argv[4])
} else if (import.meta.main) {
  const [, , directory, until, mode] = process.argv
  const deadline = Date.parse(until)
  const layouts = loadLayouts(directory)
  const settings = mode === 'costs' ? costs : mode === 'advances' ? advances
    : mode === 'mute' ? { both: costs.both } : rules
  const budgets = mode === 'costs' ? [155, 185, 200, 138] : mode === 'mute' ? [155, 185] : [155, 138, 85, 200]
  for (const pearls of budgets) {
    for (const [label, treatment] of Object.entries(settings)) {
      for (const inCombat of settings === rules ? [false, true] : [true]) {
        const group = label + (inCombat ? 'Active' : '')
        for (const plan of layouts) {
          if (!(Date.now() < deadline)) {
            throw new Error('Supply a future ISO deadline.')
          }
          const partners = mode === 'mute' ? [...new Set(plan.plants.map(p => p[0]))] : [undefined]
          for (const partner of partners) {
            for (const seed of schoolSeeds) {
              const row = simulate({ ...plan, inCombat }, seed, pearls, treatment, partner)
              console.log(JSON.stringify({ ...row, group }))
            }
            await pause(650)
          }
        }
        console.error(new Date().toISOString(), pearls, group)
      }
    }
  }
}
