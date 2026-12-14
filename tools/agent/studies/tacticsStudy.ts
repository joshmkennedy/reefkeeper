import { schoolSeeds } from '../experiments.ts'
import { catalog } from './speciesStudy.ts'
import { simulate, type Plan } from './strategyStudy.ts'

// Only use legal commands. A mid-wave investor checks the wallet every five
// simulation seconds and follows the same purchase order as the control.
export const tactics: Record<string, Partial<Plan>> = {
  preparation: {},
  range: { blessings: ['reach', 'haste'] },
  income: { blessings: ['harvest', 'haste'] },
  recovery: { blessings: ['power', 'restore'] },
  invest: { inCombat: true },
  recoverInvest: { inCombat: true, blessings: ['power', 'restore'] },
}

if (import.meta.main) {
  for (const [group, tactic] of Object.entries(tactics)) {
    for (const pearls of [170, 200]) {
      for (const plan of catalog) {
        for (const seed of schoolSeeds) {
          const trial = simulate({ ...plan, ...tactic }, seed, pearls, { offset: 2.5, spacing: 1.35 })
          console.log(JSON.stringify({ ...trial, group }))
        }
      }
    }
  }
}
