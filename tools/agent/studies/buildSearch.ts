// Search for layouts with a specified team. The objective measures survivability,
// never fun. Freeze the best plan before playing the four held-out schedules.
import { mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as pause } from 'node:timers/promises'
import { seeded32 } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import { schoolSeeds } from '../experiments.ts'
import { simulate, type Plan } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

const banks = [
  [-27, 2], [-28, 0], [-26, 4], [-18, -12], [-20, 15],
  [-9, 0], [-5, 0.5], [-2, 1], [12, -14], [28, 14], [28, -1], [31, -1], [30, -4],
]
export const teams: Record<string, Species[]> = {
  original: ['spore', 'anemone', 'coral'],
  coral: ['coral', 'anemone', 'coral'],
  toxic: ['veil', 'anemone', 'maw'],
  focus: ['reed', 'sponge', 'anemone'],
  nursery: ['reed', 'clam', 'anemone'],
  lure: ['veil', 'orchid', 'anemone'],
  hunter: ['sponge', 'maw', 'spore'],
  // These last six never plant any of the three original species.
  hunt: ['reed', 'maw', 'sponge'],
  drag: ['veil', 'orchid', 'reed'],
  lockdown: ['reed', 'sponge', 'clam'],
  garden: ['veil', 'maw', 'orchid'],
  ambush: ['veil', 'sponge', 'maw'],
  barrage: ['reed', 'veil', 'clam'],
}

export const training = [schoolSeeds[0], schoolSeeds[4], schoolSeeds[5], schoolSeeds[6]]
export const holdout = schoolSeeds.filter(seed => !training.includes(seed))
const price = 200

type Plant = Plan['plants'][number]
type Candidate = { plan: Plan; score: number; wins: number }

function generator(random: () => number, name: string, team: Species[]) {
  const index = (n: number) => Math.floor(random() * n)
  function site(slot: number) {
    const [x, z] = banks[slot]
    return [x + (index(7) - 3) / 2, z + (index(7) - 3) / 2]
  }
  function initial(): Plan {
    const anchor = [0, 6, 10, 12][index(4)]
    const places = [anchor, anchor, [0, 6, 10][index(3)], 0, 10, 6]
    const plants = places.map((p, i): Plant => {
      const [x, z] = site(p)
      const kind = team[i % 3]
      const level = i === 0 && ['reed', 'coral', 'spore', 'veil'].includes(kind) ? 3 : 1 + index(3)
      return [kind, x, z, level]
    })
    return { name, plants }
  }
  function mutate(parent: Plan) {
    const plan = structuredClone(parent)
    const queue = plan.plants
    const count = random() < 0.5 ? 1 : 2
    for (let j = 0; j < count; j++) {
      const i = index(4)
      const p = queue[i]
      switch (index(5)) {
        case 0: {
          const k = index(3)
          const tmp = queue[k]
          queue[k] = p
          queue[i] = tmp
          break
        }
        case 1:
          p[3] = 1 + index(3)
          break
        case 2: {
          const [x, z] = site(index(banks.length))
          p[1] = x
          p[2] = z
          break
        }
        case 3: {
          const k = index(5)
          for (const axis of [1, 2] as const) {
            const tmp = queue[k][axis]
            queue[k][axis] = p[axis]
            p[axis] = tmp
          }
          break
        }
        default:
          p[1] += (index(9) - 4) / 2
          p[2] += (index(9) - 4) / 2
      }
    }
    return plan
  }
  return (pool: Candidate[]) => {
    if (pool.length < 5 || random() < 0.22) {
      return initial()
    }
    return mutate(pool[index(4)].plan)
  }
}

export const variants: Record<string, Treatment> = {
  standard: { offset: 2.5, spacing: 1.35 },
  faster: { offset: 2.5, spacing: 1.35, rate: { reed: 1.2, maw: 1.2, veil: 1.2, clam: 1.2, orchid: 1.2, sponge: 1.2 } },
}

export async function search(name: string, rules: Treatment, count: number, deadline: number,
  explore?: (plan: Plan) => Plan[]) {
  const team = teams[name]
  const next = generator(seeded32(219 + Object.keys(teams).indexOf(name)), name, team)
  const pool: Candidate[] = []
  const seen = new Set<string>()
  while (pool.length < count) {
    if (Date.now() >= deadline) {
      throw new Error('Search deadline reached.')
    }
    const plan = next(pool)
    const key = JSON.stringify(plan)
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    const layouts = [plan, ...(explore?.(plan) ?? [])]
    let score = 0
    let wins = 0
    for (const layout of layouts) {
      for (const seed of training) {
        const { result } = simulate(layout, seed, price, rules)
        const won = result.status === 'won'
        wins += Number(won)
        const kills = result.waves.reduce((sum, w) => sum + w.kills, 0)
        score += (won ? 100 : 0) + result.health + kills / 5
        // A plan must actually plant the whole team to qualify as a winning example.
        if (won && !team.every(k => result.waves.at(-1)!.board.some(t => t.startsWith(k + ' ')))) {
          score -= 150
        }
      }
    }
    pool.push({ plan, score, wins })
    pool.sort((a, b) => b.score - a.score)
    await pause(80 * layouts.length)
  }

  const winner = pool[0]
  const evaluate = (seeds: number[], muted?: Species) =>
    seeds.map(seed => simulate(winner.plan, seed, price, rules, muted))
  const validation = evaluate(holdout)
  const controls = [...new Set(team)].map(kind => ({ kind, plays: evaluate(holdout, kind) }))
  return { name, rules, candidates: pool.length, winner, validation, controls }
}

async function main() {
  const [, , directory, until, amount = '40'] = process.argv
  const count = Number(amount)
  const deadline = Date.parse(until)
  if (!directory || !(deadline > Date.now()) || !Number.isInteger(count) || count < 1) {
    throw new Error('Pass a new directory, ISO deadline and positive candidate count.')
  }
  mkdirSync(directory)
  for (const name of Object.keys(teams)) {
    for (const [label, rules] of Object.entries(variants)) {
      const report = await search(name, rules, count, deadline)
      writeFileSync(directory + '/' + name + '-' + label + '.json', JSON.stringify(report))
      console.log(new Date().toISOString(), name, label, report.winner.wins,
        report.validation.filter(r => r.result.status === 'won').length)
    }
  }
}

if (import.meta.main) {
  await main()
}
