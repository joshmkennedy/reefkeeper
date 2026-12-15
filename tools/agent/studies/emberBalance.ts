// Archived short-expedition comparison. "current" refers to version 2.
// The same legal banks, enemies, investment order and blessing IDs within
// each block. Only the two intermediate comparisons use laboratory overrides.
import { seeded32 } from '../../../src/random.ts'
import { rooted, speciesIds, type Species } from '../../../src/species.ts'
import { schoolSeeds } from '../experiments.ts'
import { Trial } from '../play.ts'
import { preferred } from './reference.ts'
import { defendEmber, type Plan } from './strategyStudy.ts'
import { studyTrial } from './studyReef.ts'
import { nearby } from './toleranceStudy.ts'

const standard = { offset: 0, spacing: 1.35 }
export const rules = ['classic', 'recruits', 'opening', 'current'] as const
export type Comparison = typeof rules[number]
const recruits = speciesIds.filter(rooted)
const rate = Object.fromEntries(recruits.map(kind => [kind, 1.2]))
const upgrade = Object.fromEntries(recruits.map(kind => [kind, 0.8]))

export function attempt(plan: Plan, seed: number, pearls: number, rule: Comparison, muted?: Species) {
  const roster = [...new Set<Species>(['coral', ...plan.plants.map(p => p[0])])]
  const setup = { seed, pearls, reef: 'ember' as const, roster, catalysts: [], mutations: plan.mutations ?? [] }
  if (rule === 'classic' || rule === 'current') {
    const trial = new Trial({ ...setup, combatVersion: rule === 'classic' ? 1 : 2 })
    return defendEmber(trial, plan, standard, muted)
  }

  const first = plan.blessings?.[0] ?? 'power'
  if (first !== 'power' && first !== 'reach' && first !== 'harvest') {
    throw new Error('Choose an available opening blessing.')
  }
  const lab = studyTrial(setup, { ...standard, rate, upgrade, earlyBlessing: rule === 'opening' ? first : undefined })
  return defendEmber(lab, plan, standard, muted)
}

if (import.meta.main) {
  const samples = Number(process.argv[2] ?? 12)
  const pearls = Number(process.argv[3] ?? 155)
  const random = seeded32(Number(process.argv[4] ?? 58413))
  if (!Number.isSafeInteger(samples) || samples < 1 || !Number.isSafeInteger(pearls) || pearls < 35) {
    throw new Error('Use a positive whole sample count and at least 35 pearls.')
  }

  const totals = rules.map(() => ({ wins: 0, reliable: 0 }))
  const rows = []
  for (const [team, layout] of preferred) {
    const scores = rules.map(() => 0)
    for (let i = 0; i < samples; i++) {
      const plan = { ...nearby(layout, random), inCombat: true }
      for (const seed of schoolSeeds) {
        for (const [index, rule] of rules.entries()) {
          const { result } = attempt(plan, seed, pearls, rule)
          if (result.status === 'won') {
            scores[index]++
          }
        }
      }
    }
    const teamSize = samples * schoolSeeds.length
    for (const [i, wins] of scores.entries()) {
      totals[i].wins += wins
      totals[i].reliable += Number(wins * 2 >= teamSize)
    }
    const species = [...new Set(layout.plants.map(p => p[0]))]
    const row = { team, species, attempts: teamSize, ...Object.fromEntries(rules.map((rule, i) => [rule, scores[i]])) }
    rows.push(row)
    console.error(team, scores.join(' / '), 'of', teamSize)
  }
  console.log(JSON.stringify({ pearls, attempts: samples * schoolSeeds.length * preferred.size,
    totals: Object.fromEntries(rules.map((key, i) => [key, totals[i]])), rows }, null, 2))
}
