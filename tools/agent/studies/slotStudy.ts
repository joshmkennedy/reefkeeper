import { schoolSeeds } from '../experiments.ts'
import { simulate, type Plan } from './strategyStudy.ts'
import { tunings } from './speciesStudy.ts'

// Equal prices at every slot and level. These are substitutes in one
// specific last-stand layout, not the best placement for each species.
export function* lineups(): Generator<Plan> {
  for (const primary of ['spore', 'reed'] as const) {
    for (const support of ['anemone', 'sponge'] as const) {
      for (const guard of ['coral', 'maw', 'veil'] as const) {
        yield {
          name: [primary, support, guard].join('/'),
          plants: [[primary, 28, -2, 3], [support, 31, -1, 1], [guard, 29, -1, 3],
            [support, 26, -3, 1], [guard, -27, 2, 3], [primary, -5, 0, 2]],
        }
      }
    }
  }
}

if (import.meta.main) {
  for (const [pearls, group] of [[200, 'normal'], [170, 'normal'], [230, 'normal'],
    [200, 'spore'], [200, 'newer'], [200, 'combined']] as const) {
    for (const plan of lineups()) {
      for (const seed of schoolSeeds) {
        const trial = simulate(plan, seed, pearls, { offset: 2.5, spacing: 1.35, ...tunings[group] })
        console.log(JSON.stringify({ ...trial, group }))
      }
    }
  }
}
