import { schoolSeeds } from '../experiments.ts'
import { alternatives } from './strategyChecks.ts'
import { plans, simulate, type Plan } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

const classic: Plan = {
  name: 'original trio',
  plants: [['spore', 28, -2, 3], ['anemone', 31, -1, 1], ['coral', 29, -1, 3],
    ['anemone', 26, -3, 1], ['coral', -27, 2, 3], ['spore', -5, 0, 2]],
}

export const catalog = [...plans, classic, ...alternatives.filter(p => [
  'center blast', 'bite early', 'pull with slow', 'expose with blast', 'pierce after blast', 'pierce behind slow',
].includes(p.name))]

const faster = { maw: 1.2, reed: 1.2, sponge: 1.2, orchid: 1.2, clam: 1.2, veil: 1.2 }
export const tunings: Record<string, Partial<Treatment>> = {
  normal: {},
  coral: { damage: { coral: 0.9 } },
  spore: { damage: { spore: 0.9 } },
  anemone: { rate: { anemone: 0.9 } },
  original: { damage: { spore: 0.9, coral: 0.9 }, rate: { anemone: 0.9 } },
  newer: { rate: faster },
  combined: { damage: { spore: 0.9 }, rate: faster },
}

if (import.meta.main) {
  for (const [group, tuning] of Object.entries(tunings)) {
    for (const plan of catalog) {
      for (const seed of schoolSeeds) {
        const trial = simulate(plan, seed, 200, { offset: 2.5, spacing: 1.35, ...tuning })
        console.log(JSON.stringify({ ...trial, group }))
      }
    }
  }
}
