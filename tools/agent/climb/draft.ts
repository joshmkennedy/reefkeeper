import { Expedition } from '../../../src/expedition.ts'
import { catalystIds } from '../../../src/lineage.ts'
import { mutationInfo } from '../../../src/mutations.ts'
import { shellPrices } from '../../../src/offers.ts'
import type { Offer } from '../../../src/expeditionTypes.ts'
import { check } from '../play.ts'
import type { Plan } from './plans.ts'

export function preferred(plan: Plan, offers: Offer[]) {
  for (const id of [...plan.partners, ...plan.cards]) {
    if (offers.some(o => o.id === id)) {
      return id
    }
  }
}

export function branchChoice(run: Expedition, plan: Plan) {
  if (!plan.third || !run.shop || run.colony.roster.length !== 2 ||
      !run.colony.roster.includes(plan.partners[0]) || run.buyError(plan.third)) {
    return
  }
  const card = run.shop.offers.find(o => o.type === 'mutation' && !run.buyError(o.id))
  if (card && card.price === shellPrices.recruit) {
    return { mutation: card.id, recruit: plan.third }
  }
}

// Conditional access only. Let the engine award shells and generate the real
// shelf. No plant purchases, no rewards beyond the actual clear bounties.
export function draft(plan: Plan, seed: number, refresh: boolean, all = false) {
  const run = new Expedition({ seed, catalysts: all ? catalystIds : [] })
  check(run.chooseOpener(plan.opener), 'Missing opener')
  let forced = false
  let choices = 0
  let refreshes = 0
  let mutationsBought = 0
  const colony = run.colony
  while (run.game.map.id !== 'crown') {
    const game = run.game
    game.pearls = 0
    game.wave = game.waveCount
    game.phase = 'wave'
    check(run.update(1 / 30) && run.evolution, 'Missing evolution')
    const offers = run.evolution.offers
    const choice = preferred(plan, offers) ?? offers.find(o => o.type === 'mutation')?.id ?? offers[0].id
    if (plan.third && offers.every(o => o.type === 'recruit' && o.kind !== plan.partners[0])) {
      forced = true
    }
    check(run.choose(choice), 'Illegal evolution')
    while (run.shop) {
      const available = run.shop.offers.filter(o => !run.buyError(o.id))
      choices += Number(!!branchChoice(run, plan))
      const buy = preferred(plan, available) ?? (plan.third && colony.roster.includes(plan.partners[0])
        ? available.find(o => o.type === 'mutation' && mutationInfo(o.id)!.requires.every(k => k === plan.opener || k === plan.partners[0]))?.id : undefined)
      if (buy) {
        check(run.buy(buy), 'Illegal purchase')
        mutationsBought += Number(!!mutationInfo(buy))
        continue
      }

      const complete = plan.partners.every(k => colony.roster.includes(k)) &&
        plan.cards.every(k => colony.mutations.includes(k))
      if (!refresh || complete || run.shop.roll || colony.shells! < run.refreshPrice + shellPrices.mutation || !run.refresh()) {
        break
      }
      refreshes++
    }
    run.enterReef()
  }
  const formed = plan.partners.every(k => colony.roster.includes(k))
  return {
    formed, exactRoster: formed && colony.roster.length === 1 + plan.partners.length,
    ready: formed && colony.mutations.includes(plan.cards[0]),
    complete: formed && plan.cards.every(k => colony.mutations.includes(k)),
    available: plan.cards.every(k => !!mutationInfo(k)), forced, choices, mutationsBought, refreshes,
    shells: colony.shells!, roster: colony.roster, mutations: colony.mutations,
  }
}
