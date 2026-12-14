// Same first gift, different timing. Select one layout per team before
// comparing any blessings. Always take Spring Tide after wave two.
import { setTimeout as pause } from 'node:timers/promises'
import { seeded32 } from '../../../src/random.ts'
import { schoolSeeds } from '../experiments.ts'
import { costs } from './arrivalStudy.ts'
import { preferred } from './reference.ts'
import { simulate } from './strategyStudy.ts'
import { nearby } from './toleranceStudy.ts'

if (import.meta.main) {
  const deadline = Date.parse(process.argv[2])
  const burst = process.argv[3] === 'burst'
  const displaced = burst || process.argv[3] === 'nearby'
  const random = seeded32(58413)
  for (const [team, plan] of preferred) {
    const layouts = displaced ? Array.from({ length: 12 }, () => nearby(plan, random)) : [plan]
    if (burst && !plan.plants.some(p => p[0] === 'veil')) {
      continue
    }
    for (const [index, layout] of layouts.entries()) {
      for (const pearls of displaced ? [155] : [138, 155, 185]) {
        for (const group of displaced && !burst ? ['both'] : ['live', 'both']) {
          for (const gift of ['power', 'reach', 'harvest'] as const) {
            for (const early of burst ? [true] : [false, true]) {
              if (!(Date.now() < deadline)) {
                throw new Error('Supply a future ISO deadline.')
              }
              const rules = early ? { ...costs[group], earlyBlessing: gift, venomTicks: burst ? 3 : undefined } : costs[group]
              for (const seed of schoolSeeds) {
                const row = simulate({ ...layout, inCombat: true, blessings: [gift, 'haste'] }, seed, pearls, rules)
                console.log(JSON.stringify({ team, index, pearls, group, gift, early, seed,
                  won: row.result.status === 'won', health: row.result.health, wave: row.result.wave }))
              }
              await pause(140)
            }
          }
        }
      }
    }
    console.error(new Date().toISOString(), plan.name)
  }
}
