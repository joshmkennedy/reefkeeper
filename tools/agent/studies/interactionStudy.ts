// Isolate a first shot, easier feeding, control that affects the trailing
// school and an interaction that requires poison before the hold.
import { setTimeout as pause } from 'node:timers/promises'
import { variants } from './buildSearch.ts'
import { finalists } from './crossStudy.ts'
import { schoolSeeds } from '../experiments.ts'
import { simulate } from './strategyStudy.ts'
import { catalog } from './speciesStudy.ts'
import type { Treatment } from './studyReef.ts'

export const reactions: Record<string, Partial<Treatment>> = {
  none: {},
  primed: { primeClam: true },
  feeding: { feedingRadius: 6 },
  clam: { primeClam: true, feedingRadius: 6 },
  wake: { wakeSeconds: 1 },
  stronger: { wakeSeconds: 1.5 },
  toxin: { venomTicks: 3 },
  burst: { venomTicks: 6 },
  combined: { primeClam: true, feedingRadius: 6, wakeSeconds: 1, venomTicks: 3 },
}

if (import.meta.main) {
  const [, , directory, until] = process.argv
  const deadline = Date.parse(until)
  const runs = [...finalists(directory), ...catalog.map(plan => ({ plan, source: 'manual' }))]
    .filter(r => r.plan.plants.some(([kind]) => ['maw', 'clam', 'orchid'].includes(kind)))

  for (const [variant, base] of Object.entries(variants)) {
    for (const [mode, options] of Object.entries(reactions)) {
      const group = variant + '-' + mode
      for (const { plan, source } of runs) {
        if (!(Date.now() < deadline)) {
          throw new Error('Supply a future ISO deadline.')
        }
        for (const seed of schoolSeeds) {
          const trial = simulate(plan, seed, 200, { ...base, ...options })
          console.log(JSON.stringify({ ...trial, group, source }))
        }
        await pause(400)
      }
      console.error(new Date().toISOString(), group)
    }
  }
}
