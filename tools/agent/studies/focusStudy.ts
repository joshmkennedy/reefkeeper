import { schoolSeeds } from '../experiments.ts'
import { catalog } from './speciesStudy.ts'
import { simulate } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'
import { lineups } from './slotStudy.ts'

export const adjustments: Record<string, Partial<Treatment>> = {
  live: {},
  shorter: { reach: { spore: -0.8 } },
  shortest: { reach: { spore: -1.6 } },
  slower: { rate: { spore: 0.85 } },
  specialist: { rate: { maw: 1.25, reed: 1.15, orchid: 1.2, clam: 1.2 } },
  both: { reach: { spore: -0.8 }, rate: { maw: 1.25, reed: 1.15, orchid: 1.2, clam: 1.2 } },
}

if (import.meta.main) {
  for (const [group, adjustment] of Object.entries(adjustments)) {
    const treatment = { offset: 2.5, spacing: 1.35, ...adjustment }
    for (const plan of [...catalog, ...lineups()]) {
      for (const seed of schoolSeeds) {
        console.log(JSON.stringify({ ...simulate(plan, seed, 200, treatment), group }))
      }
    }
  }
}
