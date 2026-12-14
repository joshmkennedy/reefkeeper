import { schoolSeeds } from '../experiments.ts'
import type { Species } from '../../../src/species.ts'
import { plans, simulate, type Plan } from './strategyStudy.ts'
import type { Treatment } from './studyReef.ts'

const candidate = { offset: 2.5, spacing: 1.35 }

// These are exploratory follow-ups to losing lines, not additional votes
// in the original build count. Keep the proposed partners in each roster.
export const alternatives: Plan[] = [
  { name: 'center north and south', plants: [['coral', -6, -2, 3], ['coral', -4, 3, 3], ['anemone', -9, 0, 1], ['anemone', -2, 1, 1], ['coral', -5, 0, 3], ['coral', -11, 1, 3]] },
  { name: 'center two carries', plants: [['coral', -9, 0, 3], ['coral', -2, 1, 3], ['anemone', -5, 0.5, 1], ['anemone', -6, 1, 1], ['coral', -4, 0, 3], ['coral', -11, 1, 3]] },
  { name: 'center blast', plants: [['spore', -5, 0, 3], ['anemone', -7, 0.5, 1], ['coral', -3, 0, 3], ['anemone', -4, 1, 1], ['spore', -9, 0, 3], ['coral', -11, 1, 3]] },
  { name: 'bite late', plants: [['veil', -28, 2, 3], ['anemone', -26, 2, 1], ['coral', 29, -1, 2], ['maw', 30, -3, 3], ['coral', -27, 0, 3]] },
  { name: 'bite early', plants: [['veil', -28, 2, 3], ['anemone', -26, 2, 1], ['maw', -27, 0, 1], ['coral', 29, -1, 3], ['coral', 26, -1, 3]] },
  { name: 'bite rear fan', plants: [['veil', 28, -1, 3], ['anemone', 31, -1, 1], ['maw', 30, -3, 1], ['coral', -27, 2, 3], ['coral', 26, -1, 3]] },
  { name: 'expose bigger bite', plants: [['coral', -27, 2, 3], ['sponge', 29, -1, 1], ['maw', 30, -3, 3], ['coral', 29, 1, 3], ['sponge', -29, 0, 2]] },
  { name: 'expose with blast', plants: [['spore', 28, -2, 3], ['sponge', 29, -1, 2], ['maw', 30, -3, 2], ['coral', -27, 2, 3], ['coral', 31, -1, 1]] },
  { name: 'expose behind slow', plants: [['coral', 29, -1, 3], ['anemone', 31, -1, 1], ['sponge', -29, 1, 2], ['maw', -26, 2, 3], ['coral', -27, 0, 3]] },
  { name: 'pull late', plants: [['coral', -27, 2, 3], ['veil', 28, -2, 2], ['orchid', 29, -1, 2], ['coral', 30, -3, 3], ['veil', -28, 0, 2]] },
  { name: 'pull with slow', plants: [['veil', -28, 2, 3], ['orchid', -26, 2, 1], ['anemone', -27, 0, 1], ['coral', 29, -1, 3], ['anemone', 31, -1, 2], ['coral', -5, 0, 3]] },
  { name: 'pull into barrage', plants: [['spore', 28, -2, 3], ['veil', -28, 2, 2], ['orchid', -26, 2, 1], ['coral', 29, -1, 3], ['veil', 31, -1, 2]] },
  { name: 'pierce from finish', plants: [['reed', 30, -4, 3], ['clam', 29, -1, 1], ['coral', -27, 2, 3], ['reed', -25, 2, 3]] },
  { name: 'pierce behind slow', plants: [['reed', 30, -4, 3], ['anemone', 31, -1, 1], ['clam', 28, -2, 1], ['coral', -27, 2, 3], ['reed', -25, 2, 3]] },
  { name: 'pierce after blast', plants: [['spore', 28, -2, 3], ['clam', 29, -1, 1], ['reed', 30, -4, 3], ['coral', -27, 2, 3]] },
]

function run(plan: Plan, pearls: number, treatment: Treatment, group: string, muted?: Species) {
  for (const seed of schoolSeeds) {
    console.log(JSON.stringify({ ...simulate(plan, seed, pearls, treatment, muted), group }))
  }
}

const pairs: [string, number, number][] = [
  ['carrier', 0, 1], ['poison', 0, 1], ['bite', 1, 3], ['expose', 1, 2],
  ['pull', 0, 1], ['pierce', 0, 1], ['markedLine', 0, 1], ['blast', 0, 1],
]

function orderChecks() {
  for (const [name, a, b] of pairs) {
    const original = plans.find(p => p.name === name)!
    const plants = structuredClone(original.plants)
    for (const axis of [1, 2] as const) {
      const old = plants[a][axis]
      plants[a][axis] = plants[b][axis]
      plants[b][axis] = old
    }
    const variants = [original, { ...original, plants }]
    if (name === 'carrier') {
      variants.push({ ...original, mutations: [] }, { ...original, plants, mutations: [] })
    }
    for (const [index, plan] of variants.entries()) {
      for (const pearls of [170, 200, 230]) {
        run(plan, pearls, candidate, ['original', 'reversed', 'plain', 'plain reversed'][index])
      }
    }
  }
}

const controls: [string, Species[]][] = [
  ['bite early', ['veil', 'maw', 'anemone']], ['expose with blast', ['sponge', 'maw', 'spore']],
  ['pull with slow', ['orchid', 'veil', 'anemone']], ['pierce after blast', ['clam', 'reed', 'spore']],
  ['markedLine', ['sponge', 'reed']], ['poison', ['veil', 'maw']], ['center blast', ['spore', 'coral']],
  ['pierce behind slow', ['clam', 'reed', 'anemone']],
]

function contributionChecks() {
  for (const [name, partners] of controls) {
    const plan = [...plans, ...alternatives].find(p => p.name === name)!
    const pearls = name === 'pierce behind slow' ? 230 : 200
    for (const muted of partners) {
      run(plan, pearls, candidate, muted, muted)
    }
  }
}

function followUps() {
  for (const [offset, spacing, ends, pearls] of [
    [1.25, 1.35, 0, 200], [2.5, 1.35, 1.5, 200], [2.5, 1.35, 3, 200],
    [2.5, 6, 0, 170], [2.5, 6, 0, 230], [2.5, 1.35, 0, 170], [2.5, 1.35, 0, 230],
  ]) {
    for (const plan of plans) {
      run(plan, pearls, { offset, spacing, ends }, 'follow-up')
    }
  }
}

if (import.meta.main) {
  switch (process.argv[2]) {
    case 'budget':
      for (const pearls of [180, 190, 210, 220]) {
        for (const plan of plans) {
          run(plan, pearls, candidate, 'budget')
        }
      }
      break
    case 'order':
      orderChecks()
      break
    case 'contribution':
      contributionChecks()
      break
    case 'map':
      followUps()
      break
    case 'alternatives':
      for (const plan of alternatives) {
        for (const pearls of [200, 230]) {
          run(plan, pearls, candidate, 'alternative')
        }
      }
      break
    default:
      throw new Error('Choose order, contribution, map, budget or alternatives.')
  }
}
