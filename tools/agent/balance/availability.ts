// Separate access to the roster from the cost of carrying money out of Mirror.
import { parseArgs } from 'node:util'
import { reefEncounters } from '../../../src/encounters.ts'
import { Expedition } from '../../../src/expedition.ts'
import { catalystIds } from '../../../src/lineage.ts'
import { shellPrices } from '../../../src/offers.ts'
import { seeded32 } from '../../../src/random.ts'
import { species, type Species } from '../../../src/species.ts'
import { seedsForSchools } from '../experiments.ts'
import { invest } from '../pace.ts'
import { check, Trial } from '../play.ts'
import { clusterCase } from './cluster.ts'

type Partner = 'spore' | 'reed'
const drawSeed = 9481
const sampleSize = 20000
const eligibilityFloor = Math.max(2 * species.coral.cost, ...Object.values(species).map(s => s.cost))

// In the combined comparison, carry the actual recruits, mutations and
// unspent shells into Mirror. Standardize only health and starting pearls.
function mirrorStart(seed: number, partner: Partner | 'draft') {
  if (partner !== 'draft') {
    return new Trial({ reef: 'mirror', seed, pearls: 196, roster: ['coral', 'anemone', partner] })
  }

  const run = new Expedition({ seed })
  while (run.game.map.id !== 'mirror') {
    assumeClear(run)
    recruit(run, 'either', 'refresh')
  }
  const { roster, mutations, shells } = run.colony
  const trial = new Trial({ reef: 'mirror', seed, pearls: 196, roster, mutations })
  trial.run.colony.shells = shells
  return trial
}

export function mirrorPair(seed: number, partner: Partner | 'draft') {
  const trial = mirrorStart(seed, partner)
  const { game } = trial.run
  while (trial.phase !== 'lost') {
    if (trial.phase === 'reward') {
      const gift = ['haste', 'power', 'reach'].find(id => game.rewards.some(r => r.id === id))
      check(gift, 'Missing blessing.')
      trial.act('bless ' + gift)
    }
    if (game.wave === game.waveCount) {
      break
    }
    invest(trial, 'compact')
    trial.act('go')
  }

  function finish(buy: boolean) {
    if (trial.phase === 'lost') {
      return { won: false, pearls: 0, health: 0, roster: [] as Species[] }
    }
    const branch = trial.forkDecision()
    if (buy) {
      invest(branch, 'compact')
    }
    branch.act('go')
    const won = branch.phase === 'won'
    if (won && partner === 'draft') {
      recruit(branch.run, 'either', 'refresh')
    }
    const { health, pearls, roster } = branch.run.colony
    return { won, pearls, health, roster }
  }

  return { seed, startingRoster: trial.run.colony.roster, reachedLast: trial.phase === 'build', buy: finish(true), save: finish(false) }
}

function mirrorStudy() {
  const seeds = seedsForSchools(undefined, 'mirror')
  const prices = { spore: clusterCase('control', 106).spent, reed: clusterCase('reed-for-spore', 106).spent }
  // Take the first matching seed per schedule, before looking at its draft.
  const random = seeded32(drawSeed)
  const sample = new Map<string, number>()
  for (let i = 0; i < sampleSize && sample.size < seeds.length; i++) {
    const seed = Math.floor(random() * 2 ** 32)
    const key = reefEncounters('mirror', seed).join(',')
    if (!sample.has(key)) {
      sample.set(key, seed)
    }
  }
  check(sample.size === seeds.length, 'Missing Mirror schedule.')
  return (['spore', 'reed', 'draft'] as const).map(partner => {
    const draws = partner === 'draft' ? [...sample.values()] : seeds
    const pairs = draws.map(seed => mirrorPair(seed, partner))
    const summary = (policy: 'buy' | 'save') => {
      const wins = pairs.map(r => r[policy]).filter(r => r.won)
      const wallets = wins.map(r => r.pearls).sort((a, b) => a - b)
      return {
        wins: wins.length,
        ready: wins.filter(r => r.roster.includes('anemone') &&
          (['spore', 'reed'] as const).some(p => r.roster.includes(p) && r.pearls >= prices[p])).length,
        min: wallets.at(0), max: wallets.at(-1),
      }
    }
    return {
      partner, prices, attempts: pairs.length, reachedLast: pairs.filter(r => r.reachedLast).length,
      buy: summary('buy'), save: summary('save'), lostBySaving: pairs.filter(r => r.buy.won && !r.save.won).length,
      pairs,
    }
  })
}

const strategies = ['free', 'shelf', 'refresh', 'fill'] as const
type Strategy = typeof strategies[number]
type Target = Partner | 'either'

// Assume survival. Settle an empty final wave through the actual expedition
// so card eligibility, shops, shell income, refresh limits and the cap apply.
// Even the smallest clear bounty covers any plant and two Corals. Extra
// carryover can't affect the draft, and this wallet never measures savings.
function assumeClear(run: Expedition) {
  const { game } = run
  game.pearls = 0
  game.wave = game.waveCount
  game.phase = 'wave'
  check(run.update(1 / 30) && run.evolution, 'Expected an evolution after a simulated clear.')
  check(game.pearls >= eligibilityFloor, 'Review draft eligibility with the new reef bounty.')
}

function recruit(run: Expedition, target: Target, strategy: Strategy) {
  check(run.evolution, 'Expected an evolution.')
  const { roster } = run.colony
  const partners: Partner[] = target === 'either' ? ['spore', 'reed'] : [target]
  const missing = () => [
    ...(!roster.includes('anemone') ? ['anemone'] : []),
    ...(partners.some(p => roster.includes(p)) ? [] : partners),
  ]
  let spent = 0
  let refreshes = 0
  let assembled: string | undefined

  const cards = run.evolution.offers
  const preferred = missing().find(id => cards.some(c => c.id === id))
  const fallback = strategy === 'fill' ? cards.find(c => c.type === 'recruit') : undefined
  const choice = preferred ?? fallback?.id ?? cards.find(c => c.type === 'mutation')?.id ?? cards[0].id
  check(run.choose(choice), 'Invalid evolution choice.')
  if (!missing().length) {
    assembled = run.game.map.id + '/evolution'
  }

  while (run.shop && strategy !== 'free' && missing().length) {
    const id = missing().find(kind => !run.buyError(kind))
    if (id) {
      const before = run.colony.shells!
      check(run.buy(id), 'Recruitment failed.')
      spent += before - run.colony.shells!
      if (!missing().length) {
        assembled = run.game.map.id + '/shop'
      }
      continue
    }

    const price = run.refreshPrice
    if (strategy !== 'refresh' || run.shop.roll || run.colony.shells! < price + shellPrices.recruit || !run.refresh()) {
      break
    }
    spent += price
    refreshes++
  }
  run.enterReef()
  return { spent, refreshes, assembled }
}

export function draftAccess(seed: number, target: Target, strategy: Strategy, unlocked = false) {
  const run = new Expedition({ seed, catalysts: unlocked ? catalystIds : [] })
  let spent = 0
  let refreshes = 0
  let assembled: string | undefined
  while (run.game.map.id !== 'crown') {
    assumeClear(run)
    const stop = recruit(run, target, strategy)
    assembled ??= stop.assembled
    spent += stop.spent
    refreshes += stop.refreshes
  }
  return { seed, roster: run.colony.roster, assembled, spent, refreshes, shells: run.colony.shells! }
}

function draftStudy(count: number, unlocked: boolean) {
  return (['spore', 'reed', 'either'] as const).flatMap(target => strategies.map(strategy => {
    const random = seeded32(drawSeed)
    let totalSpent = 0
    let byMirror = 0
    let byCrown = 0
    let fromLastShop = 0
    for (let i = 0; i < count; i++) {
      const seed = Math.floor(random() * 2 ** 32)
      const result = draftAccess(seed, target, strategy, unlocked)
      totalSpent += result.spent
      if (result.assembled) {
        byCrown++
        if (!result.assembled.startsWith('crown/')) {
          byMirror++
        }
        if (result.assembled === 'crown/shop') {
          fromLastShop++
        }
      }
    }
    return { target, strategy, trials: count, byMirror, byCrown, fromLastShop, meanShellsSpent: totalSpent / count }
  }))
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    count: { type: 'string' }, mirror: { type: 'boolean' }, json: { type: 'boolean' }, catalysts: { type: 'string' },
  } })
  if (values.mirror) {
    check(values.count === undefined && values.catalysts === undefined, 'Mirror uses all schedules with no Catalysts.')
    const results = mirrorStudy()
    if (values.json) {
      console.log(JSON.stringify(results))
    } else {
      console.dir(results.map(({ pairs, ...summary }) => summary))
    }
  } else {
    const count = Number(values.count ?? sampleSize)
    check(Number.isSafeInteger(count) && count > 0 && count <= 2 ** 32, 'Choose a positive count up to 2^32.')
    const catalysts = values.catalysts ?? 'none'
    check(catalysts === 'none' || catalysts === 'all', 'Use --catalysts=none or --catalysts=all.')
    const results = draftStudy(count, catalysts === 'all')
    if (values.json) {
      console.log(JSON.stringify({ catalysts, results }))
    } else {
      console.log('Catalysts', catalysts)
      console.table(results.map(r => ({ ...r, percent: +(100 * r.byCrown / count).toFixed(2) })))
    }
  }
}
