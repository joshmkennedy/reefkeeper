// Freeze both finalists for each team before comparison. A faster turret
// can change the best bank, so compare the *same* positions under both rules.
import { readFileSync, readdirSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { schoolSeeds } from '../experiments.ts'
import { simulate, type Plan } from './strategyStudy.ts'
import { variants } from './buildSearch.ts'
import type { Treatment } from './studyReef.ts'

export function finalists(directory: string) {
  return readdirSync(directory).filter(f => f.endsWith('.json')).sort().map(file => {
    const row = JSON.parse(readFileSync(directory + '/' + file, 'utf8'))
    const plan: Plan = row.winner.plan
    return { plan, source: row.rules.rate ? 'faster' : 'standard' }
  })
}

const specialists = (factor: number) => ({
  maw: factor, reed: factor, veil: factor, clam: factor, sponge: factor, orchid: factor,
})

export const comparisons: Record<string, Partial<Treatment>> = {
  live: { offset: 0 },
  wider: {},
  lighter: { openingHealth: 0.9 },
  dense: { interval: 0.8 },
  sparse: { interval: 1.2 },
  discount: { upgrade: specialists(0.8) },
  ten: { rate: specialists(1.1) },
  twenty: { rate: specialists(1.2) },
  thirty: { rate: specialists(1.3) },
  selective: { rate: { maw: 1.2, reed: 1.2, orchid: 1.2 } },
  gradual: { rate: specialists(1.2), openingHealth: 0.9 },
  paced: { rate: specialists(1.2), interval: 1.2 },
  sale: { rate: specialists(1.2), upgrade: specialists(0.8) },
  compressed: { rate: specialists(1.2), interval: 0.8 },
}

if (import.meta.main) {
  const [, , directory, until] = process.argv
  const deadline = Date.parse(until)
  const runs = finalists(directory)
  for (const [group, options] of Object.entries(comparisons)) {
    for (const { plan, source } of runs) {
      if (!(Date.now() < deadline)) {
        throw new Error('Supply a future ISO deadline.')
      }
      for (const seed of schoolSeeds) {
        const trial = simulate(plan, seed, 200, { ...variants.standard, ...options })
        console.log(JSON.stringify({ ...trial, group, source }))
      }
      await pause(300)
    }
    console.error(new Date().toISOString(), group)
  }
}
