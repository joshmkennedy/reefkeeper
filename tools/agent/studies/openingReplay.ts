// Lock a team and a placement before playing Ember. Compare each blessing
// with the same shopping list, both before and after buying at the shop.
import { readFileSync } from 'node:fs'
import { seeded32 } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import { replay } from '../experiments.ts'
import { studySeeds } from './expeditionStudy.ts'
import { draft, readExamples, type Policy } from './rosterReplay.ts'
import type { compare } from './rosterStudy.ts'
import { defendEmber } from './strategyStudy.ts'
import { nearby } from './toleranceStudy.ts'

type Example = Pick<ReturnType<typeof compare>, 'team' | 'plan' | 'openings' | 'training' | 'rules' | 'pearls'>
const gifts = ['power', 'reach', 'harvest'] as const

// Rank by the four training schools only. Bank tolerance breaks ties before
// remaining health. Do not use validation outcomes, the current draw or wallet.
export function openingPlans(rows: Example[]) {
  readExamples(rows, 2)
  const examples = rows.filter(r => r.rules === 'current')
  if (new Set(examples.map(r => r.pearls)).size !== 1) {
    throw new Error('Use the same training budget for every team.')
  }
  examples.sort((a, b) => b.training.wins - a.training.wins || b.openings - a.openings ||
    b.training.health - a.training.health || b.training.kills - a.training.kills)
  return (roster: Species[]) => examples.find(r => r.team.every(k => roster.includes(k)))!
}

export function playOpening(seed: number, policy: Policy, select: ReturnType<typeof openingPlans>) {
  const trial = draft(seed, 2, policy)
  const { setup, actions: prefix } = trial
  if (trial.phase === 'lost') {
    return { setup, policy, prefix, arrival: undefined, options: [] }
  }

  const { colony, shop } = trial.run
  const { team, plan } = select(colony.roster)
  const shifted = nearby(plan, seeded32(seed ^ 0x453ed98a))
  const arrival = { roster: colony.roster, pearls: colony.pearls, shells: colony.shells, health: colony.health, team, bank: plan.name }
  const available = shop!.offers.filter(card => !trial.run.buyError(card.id))
  const item = available.find(c => c.type === 'mutation') ?? available.find(c => c.type === 'support')
  const purchases = item ? [undefined, item.id] : [undefined]

  const options = purchases.flatMap(purchase => gifts.map(gift => {
    const t = replay(setup, prefix)
    if (purchase) {
      t.act('buy ' + purchase)
    }
    t.act('enter')
    const { pearls, shells } = t.run.colony
    const { result } = defendEmber(t, { ...shifted, blessings: [gift, 'haste'] }, { offset: 0, spacing: 1.35 })
    const actions = result.actions.slice(prefix.length)
    const planted = team.every(kind => actions.some(a => a.startsWith('plant ' + kind + ' ')))
    return { purchase, pearls, shells, gift, actions, planted, wave: result.wave, won: result.status === 'won', health: result.health }
  }))
  return { setup, policy, prefix, arrival, options }
}

type Row = ReturnType<typeof playOpening>

export function openingReport(rows: Row[]) {
  const shopCurrency = rows[0]?.setup.shopCurrency ?? 'pearls'
  if (!rows.length || new Set(rows.map(r => r.setup.seed)).size !== rows.length ||
      rows.some(r => r.policy !== rows[0].policy || (r.setup.shopCurrency ?? 'pearls') !== shopCurrency)) {
    throw new Error('Use distinct seeds, one shop currency and one Kelp policy per report.')
  }
  return [false, true].map(bought => {
    const attempts = rows.map(r => r.options.filter(o => !!o.purchase === bought)).filter(group => group.length)
    const wallets = attempts.map(a => a[0].pearls).sort((a, b) => a - b)
    const winners = attempts.map(a => a.filter(o => o.won && o.planted).map(o => o.gift))
    return {
      policy: rows[0].policy, shopCurrency, bought, draws: rows.length, attempts: attempts.length,
      median: wallets[Math.floor((wallets.length - 1) / 2)] ?? null,
      lossesWithEveryGift: attempts.filter(a => a.every(o => !o.won)).length,
      unfinishedBuildWins: attempts.flat().filter(o => o.won && !o.planted).length,
      gifts: gifts.map(gift => ({
        gift, wins: winners.filter(group => group.includes(gift)).length,
        onlyWin: winners.filter(group => group.length === 1 && group.includes(gift)).length,
        firstWaveLosses: attempts.filter(a => a.some(o => o.gift === gift && !o.won && o.wave === 1)).length,
      })),
    }
  })
}

if (import.meta.main && process.argv[2] === 'report') {
  for (const file of process.argv.slice(3)) {
    const rows = readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))
    console.log(JSON.stringify(openingReport(rows)))
  }
} else if (import.meta.main) {
  const [, , file, draws = '32', policy = 'trio'] = process.argv
  if (!file || (policy !== 'trio' && policy !== 'wide')) {
    throw new Error('Pass a roster study JSONL, a draw count or prior file and trio or wide.')
  }
  const select = openingPlans(readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line)))
  const seeds = studySeeds(draws)
  for (const [index, seed] of seeds.entries()) {
    console.log(JSON.stringify(playOpening(seed, policy, select)))
    if ((index + 1) % 8 === 0) {
      console.error(new Date().toISOString(), index + 1, '/', seeds.length)
    }
  }
}
