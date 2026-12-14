// A one-at-a-time control can miss redundant support. Disable both other
// species together, charging for all three as in the original defense.
import { setTimeout as pause } from 'node:timers/promises'
import { seeded32 } from '../../../src/random.ts'
import { schoolSeeds } from '../experiments.ts'
import { teams } from './buildSearch.ts'
import { expedition } from './campaignStudy.ts'
import { draft } from './draftStudy.ts'
import { preferred } from './reference.ts'
import { simulate } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

if (import.meta.main) {
  const deadline = Date.parse(process.argv[2])
  const plan = { ...preferred.get('original')!, inCombat: true }
  const random = seeded32(796119)
  const seeds = Array.from({ length: 96 }, () => Math.floor(random() * 2 ** 32))
    .filter(seed => draft(seed, teams.original, 1).assembled)
  const settings: Record<string, Partial<Treatment>> = {
    live: {},
    solo: { onlyAttacker: 'spore' },
    smaller: { blastRadius: 3.2 },
    smallerSolo: { blastRadius: 3.2, onlyAttacker: 'spore' },
    slower: { rate: { spore: 0.85 } },
    slowerSolo: { rate: { spore: 0.85 }, onlyAttacker: 'spore' },
  }
  for (const [group, options] of Object.entries(settings)) {
    const rules = { offset: 0, spacing: 1.35, ...options }
    for (const budget of [138, 155, 185, 200, 'campaign'] as const) {
      for (const seed of budget === 'campaign' ? seeds : schoolSeeds) {
        if (!(Date.now() < deadline)) {
          throw new Error('Supply a future ISO deadline.')
        }
        const row = budget === 'campaign' ? expedition(seed, plan, rules, 1) : simulate(plan, seed, budget, rules)
        console.log(JSON.stringify({ ...row, group, budget }))
        await pause(110)
      }
    }
    console.error(new Date().toISOString(), group)
  }
}
