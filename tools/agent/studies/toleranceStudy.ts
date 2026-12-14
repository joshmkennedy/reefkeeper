// Different players rarely land at the same exact pixel. Move every planned
// planting independently, then snap to the closest legal off-path site.
import { setTimeout as pause } from 'node:timers/promises'
import { mkdirSync, writeFileSync } from 'node:fs'
import { seeded32 } from '../../../src/random.ts'
import { holdout, search, variants } from './buildSearch.ts'
import { finalists } from './crossStudy.ts'
import { schoolSeeds } from '../experiments.ts'
import { simulate, type Plan } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

export const contenders: Record<string, Treatment> = {
  live: { offset: 0, spacing: 1.35 },
  stockFaster: { ...variants.faster, offset: 0 },
  widerFaster: variants.faster,
  reactions: { ...variants.faster, primeClam: true, feedingRadius: 6, venomTicks: 3 },
}

export function nearby(plan: Plan, random: () => number): Plan {
  return { ...plan, plants: plan.plants.map(([kind, x, z, level]) => {
    const theta = random() * 2 * Math.PI
    const radius = 1.5 * Math.sqrt(random())
    return [kind, Math.round((x + Math.cos(theta) * radius) * 2) / 2,
      Math.round((z + Math.sin(theta) * radius) * 2) / 2, level]
  }) }
}

async function refine(directory: string, deadline: number) {
  mkdirSync(directory)
  for (const name of ['drag', 'lockdown', 'garden', 'barrage', 'ambush', 'hunt']) {
    for (const [label, rules] of Object.entries({ faster: contenders.widerFaster, reactions: contenders.reactions })) {
      const random = seeded32(7162)
      const result = await search(name, rules, 96, deadline, plan => [nearby(plan, random), nearby(plan, random)])
      const fresh = seeded32(93013)
      const neighbors = Array.from({ length: 12 }, () => {
        const plan = nearby(result.winner.plan, fresh)
        return holdout.map(seed => simulate(plan, seed, 200, rules))
      })
      writeFileSync(directory + '/' + name + '-' + label + '.json', JSON.stringify({ ...result, neighbors }))
      const won = neighbors.flat().filter(r => r.result.status === 'won').length
      console.error(new Date().toISOString(), name, label, result.winner.wins, won)
    }
  }
}

if (import.meta.main && process.argv[4] === 'refine') {
  await refine(process.argv[2], Date.parse(process.argv[3]))
} else if (import.meta.main) {
  const [, , directory, until] = process.argv
  const deadline = Date.parse(until)
  const runs = finalists(directory).filter(r => r.source === 'faster')
  const random = seeded32(21833)
  for (const { plan } of runs) {
    const candidates = [plan, ...Array.from({ length: 12 }, () => nearby(plan, random))]
    for (const [group, rules] of Object.entries(contenders)) {
      for (const [index, candidate] of candidates.entries()) {
        if (!(Date.now() < deadline)) {
          throw new Error('Supply a future ISO deadline.')
        }
        for (const seed of schoolSeeds) {
          const row = simulate(candidate, seed, 200, rules)
          console.log(JSON.stringify({ ...row, group, index }))
        }
        await pause(650)
      }
    }
    console.error(new Date().toISOString(), plan.name)
  }
}
