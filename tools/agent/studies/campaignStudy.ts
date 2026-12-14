// Carry actual purchases, recruits, mutations and health over all three reefs.
// A missing recruit gets the starter at its intended bank. A substitution
// counts toward the expedition outcome, never toward a win for the full team.
import { setTimeout as pause } from 'node:timers/promises'
import { seeded32 } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import { teams, variants } from './buildSearch.ts'
import { finalists } from './crossStudy.ts'
import { draft } from './draftStudy.ts'
import { kelpPair, templeMoves } from './kelpStudy.ts'
import { defendEmber, type Plan } from './strategyStudy.ts'
import { studyTrial, type Treatment } from './studyReef.ts'
import { preferred } from './reference.ts'
import { costs } from './arrivalStudy.ts'

export function expedition(seed: number, plan: Plan, treatment: Treatment, rolls: number, muted?: Species) {
  const choice = draft(seed, teams[plan.name], rolls)
  const t = studyTrial({ seed, catalysts: [] }, treatment)
  for (const move of templeMoves) {
    t.act(move)
  }
  const shop = choice.moves.indexOf('enter') + 1
  for (const move of choice.moves.slice(0, shop)) {
    t.act(move)
  }
  kelpPair(t, 'coral', 'middle', false)
  if (t.phase === 'lost') {
    return { name: plan.name, treatment, setup: t.setup, result: t.summary(), assembled: false }
  }

  for (const move of choice.moves.slice(shop)) {
    t.act(move)
  }
  const { pearls, health, roster } = t.run.colony
  const plants = plan.plants.map(([k, x, z, level]): Plan['plants'][number] =>
    [roster.includes(k) ? k : 'coral', x, z, level])
  const row = defendEmber(t, { ...plan, plants }, treatment, muted)
  return { ...row, arrival: { pearls, health, roster }, assembled: choice.assembled, spent: choice.spent }
}

if (import.meta.main) {
  const [, , directory, until, size = '96'] = process.argv
  const deadline = Date.parse(until)
  const compare = directory === 'reference'
  const controls = compare && process.argv[5] === 'partners'
  if (!(deadline > Date.now()) || !Number.isSafeInteger(Number(size)) || Number(size) <= 0) {
    throw new Error('Pass an ISO deadline and a positive number of draws.')
  }
  const random = seeded32(compare ? 796119 : 7291)
  const seeds = Array.from({ length: Number(size) }, () => Math.floor(random() * 2 ** 32))
  const selected = compare
    ? [...preferred].map(([name, plan]) => ({ plan: { ...plan, name, inCombat: true } }))
    : finalists(directory).filter(r => r.source === 'faster' &&
      ['original', 'toxic', 'hunt', 'drag', 'focus', 'lure', 'nursery'].includes(r.plan.name))
  const settings = compare ? { live: costs.live, both: costs.both } : { live: costs.live, ...variants }
  for (const { plan } of selected) {
    for (const [group, treatment] of Object.entries(settings)) {
      if (controls && group !== 'both') {
        continue
      }
      for (const seed of seeds) {
        if (controls && !draft(seed, teams[plan.name], 1).assembled) {
          continue
        }
        const partners = controls ? [...new Set(teams[plan.name])] : [undefined]
        for (const partner of partners) {
          if (!(Date.now() < deadline)) {
            throw new Error('Supply a future ISO deadline.')
          }
          console.log(JSON.stringify({ ...expedition(seed, plan, treatment, 1, partner), group }))
          await pause(compare ? 140 : 200)
        }
      }
      console.error(new Date().toISOString(), plan.name, group)
    }
  }
}
