import { onRoute, type Target } from '../../../src/game.ts'
import { species, type Species } from '../../../src/species.ts'
import { schoolSeeds } from '../experiments.ts'
import { studyTrial, type Treatment } from './studyReef.ts'
import { observeCombat } from './strategySignals.ts'
import type { Trial } from '../play.ts'

type Plant = [Species, number, number, number]
export type Plan = {
  name: string
  plants: Plant[]
  mutations?: string[]
  forecast?: boolean
  inCombat?: boolean
  blessings?: [string, string]
  targets?: Partial<Record<Species, Target>>
}

// Each tuple gives a species, preferred bank (x, z) and desired level.
// Buy in order, resuming the same shopping list after every wave.
const ramp: Plant = ['coral', -27, 2, 3]
const last: Plant = ['coral', 29, -1, 3]
const slow: Plant = ['anemone', 31, -1, 1]
const middle: Plant = ['coral', -5, 0, 3]
const pod: Plant = ['spore', 28, -2, 3]
const fan: Plant = ['veil', -28, 2, 3]
const jaws: Plant = ['maw', 30, -3, 3]
const mark: Plant = ['sponge', 29, -1, 2]

export const plans: Plan[] = [
  { name: 'center', plants: [middle, ['anemone', -9, 0, 1], ['coral', -3, 0, 3], ['anemone', -1, 0.5, 1], ['coral', -7, 0, 3], last] },
  { name: 'finish', plants: [last, slow, ['coral', 27, -1, 3], ['anemone', 32, 1, 1], ['coral', 31, -4, 3], ramp] },
  { name: 'inlet', plants: [ramp, ['anemone', -29, 1, 1], ['coral', -26, 0, 3], ['anemone', -27, 4, 1], ['coral', -25, 2, 3], last] },
  { name: 'bookends', plants: [ramp, last, slow, ['anemone', -29, 1, 1], middle, ['anemone', -7, 0, 2]] },
  { name: 'split', forecast: true, plants: [['coral', -18, -10, 3], ['anemone', -18, -14, 1], ['coral', -20.5, 14, 3], ['anemone', -20, 18, 1], last, slow] },
  { name: 'asymmetric', forecast: true, plants: [['coral', -18, -10, 3], ['anemone', -18, -14, 1], ['spore', -20.5, 14, 3], ['anemone', -20, 18, 1], last, slow] },
  { name: 'blast', plants: [pod, slow, ['spore', 30, -4, 2], ['anemone', 26, -3, 1], ramp, middle] },
  { name: 'carrier', mutations: ['stowaway'], plants: [['spore', -27, 2, 3], last, slow, ['anemone', -29, 1, 1], middle, pod] },
  { name: 'poison', plants: [fan, last, slow, ['veil', 25, -1, 2], jaws, middle] },
  { name: 'bite', plants: [ramp, ['veil', 26, -1, 2], slow, jaws, last] },
  { name: 'expose', plants: [ramp, mark, jaws, last, ['sponge', -29, 1, 2], middle] },
  { name: 'pull', plants: [fan, ['orchid', -26, 2, 1], last, ['veil', 26, -1, 2], ['orchid', 30, -3, 2], middle] },
  { name: 'pierce', plants: [['reed', -25, 2, 3], ['clam', -28, 2, 1], last, ['reed', 30, -4, 3], ['clam', 28, -2, 2]] },
  { name: 'markedLine', plants: [['reed', 30, -4, 3], mark, slow, ramp, ['reed', -25, 2, 3]] },
]

// Closest off-path legal site on a half-unit grid. Break ties consistently.
// Cache the choices across schedules only when the board is identical.
const shifts: number[][] = []
for (let i = -44; i <= 44; i++) {
  for (let j = -44; j <= 44; j++) {
    shifts.push([i / 2, j / 2, i * i + j * j])
  }
}
shifts.sort((a, b) => a[2] - b[2])
const sites = new Map<string, string>()

function plant(t: Trial, spec: Plant, treatment: Treatment) {
  const [kind, x, z] = spec
  const g = t.run.game
  const key = JSON.stringify([treatment, kind, x, z, g.turrets.map(p => [p.kind, p.x, p.z])])
  let command = sites.get(key)
  if (!command) {
    for (const [dx, dz] of shifts) {
      const p = { x: x + dx, z: z + dz }
      if (!g.placementError(p, kind) && !onRoute(p, g.map)) {
        command = 'plant ' + kind + ' ' + p.x + ' ' + p.z
        sites.set(key, command)
        break
      }
    }
  }
  if (!command) {
    throw new Error('No reachable site for ' + spec)
  }
  t.act(command)
}

export function simulate(plan: Plan, seed: number, pearls: number, treatment: Treatment, muted?: Species) {
  const roster = [...new Set<Species>(['coral', ...plan.plants.map(p => p[0])])]
  const t = studyTrial({ seed, pearls, reef: 'ember', roster, mutations: plan.mutations ?? [], health: 10, catalysts: [] }, treatment)
  return defendEmber(t, plan, treatment, muted)
}

export function defendEmber(t: Trial, plan: Plan, treatment: Treatment, muted?: Species) {
  const g = t.run.game
  if (t.phase === 'reward' && g.openingBlessing) {
    t.act('bless ' + (plan.blessings?.[0] ?? 'power'))
  }
  if (g.map.id !== 'ember' || t.phase !== 'build' || g.wave !== 1 || g.turrets.length) {
    throw new Error('Start before planting on Ember.')
  }
  // Contribution control. Pay for the plant and keep its footprint, but
  // suppress its attacks without changing the rest of the shopping list.
  if (muted) {
    const disabled = g.disabled.bind(g)
    g.disabled = tower => tower.kind === muted || disabled(tower)
  }
  const south = plan.forecast && g.routePreview[1].has('crab')
  const queue = plan.plants.map(([k, x, z, level], i): Plant => {
    if (south && i < 4) {
      const [, px, pz] = plan.plants[(i + 2) % 4]
      return [k, px, pz, level]
    }
    return [k, x, z, level]
  })
  const signals = observeCombat(t)
  let slot = 0
  function invest() {
    while (slot < queue.length) {
      const spec = queue[slot]
      const tower = g.turrets[slot]
      if (!tower) {
        if (g.pearls < species[spec[0]].cost) {
          break
        }
        plant(t, spec, treatment)
        const target = plan.targets?.[spec[0]]
        if (target) {
          t.act('target ' + g.turrets[slot].id + ' ' + target)
        }
      } else if (tower.level < spec[3]) {
        if (g.pearls < g.upgradeCost(tower)) {
          break
        }
        t.act('upgrade ' + tower.id)
      } else {
        slot++
      }
    }
  }
  while (t.phase === 'build') {
    invest()
    if (plan.inCombat) {
      t.act('start')
      while (g.phase === 'wave') {
        t.act('wait 5')
        if (g.phase === 'wave') {
          invest()
        }
      }
    } else {
      t.act('go')
    }
    if (t.waves.at(-1)!.destroyed) {
      throw new Error('Off-path study lost a plant.')
    }
    if (g.phase === 'reward') {
      const pick = plan.blessings?.[g.wave - 1] ?? (g.wave === 1 ? 'power' : 'haste')
      t.act('bless ' + pick)
    }
  }
  const hits: Record<string, number> = {}
  for (const wave of signals) {
    for (const [key, count] of Object.entries(wave.interactions)) {
      hits[key] = (hits[key] ?? 0) + count
    }
  }
  return { name: plan.name, treatment, setup: t.setup, muted, hits, result: t.summary() }
}

export const treatments: Treatment[] = [
  { offset: 0, spacing: 1.35 }, { offset: 0, spacing: 6 }, { offset: 0, spacing: 6, all: true },
  { offset: 2.5, spacing: 1.35 }, { offset: 2.5, spacing: 6 }, { offset: 5, spacing: 1.35 },
]

if (import.meta.main) {
  for (const treatment of treatments) {
    for (const plan of plans) {
      for (const seed of schoolSeeds) {
        console.log(JSON.stringify(simulate(plan, seed, 200, treatment)))
      }
    }
  }
}
