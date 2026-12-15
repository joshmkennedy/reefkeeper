// One draw is shared across plans. Estimate uncertainty across draws rather
// than treating twelve plays of the same seed as independent observations.
import { mutationInfo } from '../../../src/mutations.ts'
import { keyedRandom } from '../../../src/random.ts'
import { parseArgs } from 'node:util'
import { check } from '../play.ts'
import { revision } from '../../revision.ts'
import { draft } from './draft.ts'
import { plans, type Plan } from './plans.ts'
import { interval } from './run.ts'

type Hand = Pick<ReturnType<typeof draft>, 'roster' | 'mutations'>
export function access(plan: Plan, hand: Hand) {
  const { roster, mutations } = hand
  const partner = plan.partners.some(k => roster.includes(k))
  const formed = plan.partners.every(k => roster.includes(k))
  const linked = mutations.some(id => {
    const owners = mutationInfo(id)?.requires ?? []
    return owners.length > 1 && owners.every(k => k === plan.opener || plan.partners.some(p => p === k))
  })
  const strong = formed && plan.cards.some(id => mutations.includes(id))
  const exact = formed && plan.cards.every(id => mutations.includes(id))
  const owners = new Set(mutations.map(id => mutationInfo(id)?.kind))
  return {
    functional: partner, recognizable: formed || linked, strong,
    main: formed && mutations.includes(plan.cards[0]), exact,
    exceptional: exact && [plan.opener, ...plan.partners].every(k => owners.has(k)),
  }
}

function clustered(values: number[]) {
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const variance = values.reduce((s, n) => s + (n - mean) ** 2, 0) / (values.length - 1)
  const half = 1.96 * Math.sqrt(variance / values.length)
  const pct = (n: number) => Math.round(n * 10000) / 100
  return { draws: values.length, pct: pct(mean), ci: [pct(Math.max(0, mean - half)), pct(Math.min(1, mean + half))] }
}

function study(cohort: Plan[], seeds: number[], refresh: boolean, all: boolean) {
  const samples = cohort.map(plan => {
    check(plan.cards.every(id => mutationInfo(id)), 'Unimplemented card in plan ' + plan.id)
    return seeds.map(seed => access(plan, draft(plan, seed, refresh, all)))
  })
  const keys = Object.keys(samples[0][0]) as (keyof ReturnType<typeof access>)[]
  const measures = Object.fromEntries(keys.map(k => {
    const shares = seeds.map((_, i) => samples.filter(rows => rows[i][k]).length / cohort.length)
    return [k, clustered(shares)]
  }))
  const individual = cohort.map(({ id }, i) => ({
    id, ...Object.fromEntries(keys.map(k => [k, interval(samples[i].filter(r => r[k]).length, seeds.length)])),
  }))
  return { measures, individual }
}

if (import.meta.main) {
  const { values: v } = parseArgs({ options: { count: { type: 'string', default: '2048' },
    group: { type: 'string', default: 'train' }, all: { type: 'boolean' }, refresh: { type: 'boolean' } } })
  const count = Number(v.count)
  check(Number.isSafeInteger(count) && count >= 2, 'Use at least two draws.')
  const seeds = Array.from({ length: count }, (_, i) => Math.floor(keyedRandom('draft|' + v.group + '|' + i)() * 2 ** 32))
  check(new Set(seeds).size === count, 'Repeated draw')
  const run = (focus: boolean) => study(plans.filter(p => !!p.third === focus), seeds, !!v.refresh, !!v.all)
  const build = revision()
  console.log(JSON.stringify({ build, settings: v, wider: run(false), focused: run(true) }))
}
