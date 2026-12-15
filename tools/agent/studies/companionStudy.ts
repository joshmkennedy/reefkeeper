// What if only one recruit is available? Keep the same two jobs, including
// a Coral-only control. Freeze the training winner before counting clears.
import { setTimeout as pause } from 'node:timers/promises'
import type { Species } from '../../../src/species.ts'
import { originalSpecies } from './kelpStudy.ts'
import { holdout, training } from './buildSearch.ts'
import { contenders } from './toleranceStudy.ts'
import { simulate, type Plan } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

const banks = {
  inlet: [[-27, 2], [-26, 0]],
  middle: [[-5, 0], [-8, 0]],
  finish: [[29, -1], [31, -5]],
  ends: [[-27, 2], [31, -5]],
  reversed: [[29, -1], [-27, 2]],
  split: [[-18, -11], [-21, 15]],
}

function* pairs(kind: Species): Generator<Plan> {
  for (const [name, [a, b]] of Object.entries(banks)) {
    const rest: Plan['plants'] = [['coral', 30, -3, 3], [kind, -28, 0, 3], ['coral', -6, 0, 3]]
    const coral: Plan['plants'][number] = ['coral', a[0], a[1], 3]
    const recruit: Plan['plants'][number] = [kind, b[0], b[1], 3]
    for (const first of [[coral, recruit], [recruit, coral]]) {
      yield { name, inCombat: true, plants: [...first, ...rest] }
    }
  }
}

const upgrade = { sponge: 0.8, reed: 0.8, orchid: 0.8, maw: 0.8, veil: 0.8, clam: 0.8 }
const comparisons: Record<string, Treatment> = {
  live: contenders.live,
  faster: contenders.stockFaster,
  both: { ...contenders.stockFaster, upgrade },
  wider: { ...contenders.widerFaster, upgrade },
}
if (import.meta.main) {
  const deadline = Date.parse(process.argv[2])
  for (const [group, rules] of Object.entries(comparisons)) {
    for (const kind of originalSpecies) {
      const scores = []
      for (const plan of pairs(kind)) {
        if (!(Date.now() < deadline)) {
          throw new Error('Supply a future ISO deadline.')
        }
        const rows = training.map(seed => simulate(plan, seed, 155, rules))
        const score = rows.reduce((sum, r) => sum + (r.result.health ? 100 : 0) + r.result.health +
          r.result.waves.reduce((s, w) => s + w.kills / 10, 0), 0)
        scores.push({ plan, score })
        await pause(450)
      }
      const { plan } = scores.sort((a, b) => b.score - a.score)[0]
      for (const seed of holdout) {
        const trial = simulate(plan, seed, 155, rules)
        const mute = simulate(plan, seed, 155, rules, kind)
        console.log(JSON.stringify({ ...trial, group, kind, plan, off: mute.result.status }))
      }
      console.error(new Date().toISOString(), group, kind)
    }
  }
}
