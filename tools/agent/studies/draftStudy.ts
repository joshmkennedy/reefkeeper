// Historical pearl-shop comparison for campaignStudy and originalStudy (combat v1).
// A player pursues one team, reads only visible choices and buys no off-plan cards.
import { canBuy, evolutionOffers, openShop, refreshCost, refreshShop, type Context } from '../../../src/offers.ts'
import { seeded32 } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import { teams } from './buildSearch.ts'

export function draft(seed: number, team: Species[], rolls: number) {
  const recruits = [...new Set(team.filter(k => k !== 'coral'))]
  const roster: Species[] = ['coral']
  const mutations: string[] = []
  let spent = 0
  const done = () => recruits.every(k => roster.includes(k))
  const moves: string[] = []
  for (const index of [0, 1]) {
    const ctx: Context = { seed, roster, mutations, index, wave: index ? 3 : 2,
      pearls: (index ? 240 : 133) - spent, coralPair: true }
    const offered = evolutionOffers(ctx)
    const recruit = recruits.find(k => offered.some(c => c.id === k))
    const fallback = offered.find(c => c.type === 'mutation')
    if (recruit) {
      roster.push(recruit)
      moves.push('evolve ' + recruit)
    } else if (fallback) {
      mutations.push(fallback.id)
      moves.push('evolve ' + fallback.id)
    } else {
      throw new Error('Unexpected draft without a mutation or desired recruit')
    }

    ctx.index++
    ctx.wave = 1
    let visit = openShop(ctx)
    while (!done()) {
      const kind = recruits.find(k => canBuy(ctx, visit, k))
      if (kind) {
        const price = visit.offers.find(c => c.id === kind)!.price
        ctx.pearls! -= price
        spent += price
        roster.push(kind)
        visit.sold.push(kind)
        moves.push('buy ' + kind)
      } else if (visit.roll < rolls) {
        const cost = refreshCost(visit)
        const next = refreshShop({ ...ctx, pearls: ctx.pearls! - cost }, visit)
        if (!next) {
          break
        }
        ctx.pearls! -= cost
        spent += cost
        visit = next
        moves.push('refresh')
      } else {
        break
      }
    }
    moves.push('enter')
  }
  return { assembled: done(), spent, roster, mutations, moves }
}

if (import.meta.main) {
  const random = seeded32(9481)
  const seeds = Array.from({ length: 1024 }, () => Math.floor(random() * 2 ** 32))
  for (const rolls of [0, 1, 2]) {
    for (const [name, team] of Object.entries(teams)) {
      const runs = seeds.map(seed => draft(seed, team, rolls))
      const complete = runs.filter(r => r.assembled)
      console.log(JSON.stringify({ name, rolls, trials: seeds.length, assembled: complete.length,
        costWhenComplete: complete.reduce((total, r) => total + r.spent, 0) / complete.length }))
    }
  }
}
