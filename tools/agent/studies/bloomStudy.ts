// Compare two real, equally priced picks. Screening looks only at offers.
// Combat has to reach the choice before either branch can count.
import { parseArgs } from 'node:util'
import { Expedition } from '../../../src/expedition.ts'
import { currentCombatVersion, type CombatVersion } from '../../../src/expeditionTypes.ts'
import type { MutationId } from '../../../src/mutations.ts'
import { evolutionOffers, openShop, shellPrices } from '../../../src/offers.ts'
import { keyedRandom } from '../../../src/random.ts'
import { reefReward, shellReward } from '../../../src/rewards.ts'
import { openers, species, type Opener, type Recruit, type Species } from '../../../src/species.ts'
import { invest, type Formation, type Spending } from '../pace.ts'
import { check, Trial } from '../play.ts'

export type Matchup = {
  cards: readonly [MutationId, MutationId]
  recruits: readonly [Recruit, Recruit]
}

const bloom: Matchup = { cards: ['pressureBloom', 'giantBloom'], recruits: ['anemone', 'spore'] }

export function screen(
  opener: Opener, draws: number, count: number, group = 'next', matchup = bloom,
  combatVersion: CombatVersion = currentCombatVersion,
) {
  const { cards, recruits } = matchup
  const random = keyedRandom('bloom-v19-' + group + '|' + opener)
  const temple = reefReward('temple', combatVersion, 'shells')
  const kelpBounty = reefReward('kelp', combatVersion, 'shells')
  check(Math.min(temple, kelpBounty) >= 2 * species.coral.cost, 'Screen needs the actual Coral pair threshold')
  const seeds: number[] = []
  let both = 0
  let offered = 0
  for (let i = 0; i < draws; i++) {
    const seed = Math.floor(random() * 2 ** 32)
    // Only affordability and the two-Coral threshold matter in these draws.
    // Both bounties alone put the player above that threshold.
    const roster: Species[] = [opener]
    const ctx = { index: 0, seed, wave: 10, roster, pearls: temple, coralPair: true,
      shells: shellReward('temple', combatVersion), combatVersion, mutations: [] }
    const choices = evolutionOffers(ctx)
    const first = recruits.find(id => choices.some(c => c.id === id))
    if (!first) {
      continue
    }

    roster.push(first)
    const second = recruits.find(id => id !== first)!
    const kelp = { ...ctx, index: 1, wave: 1 }
    if (!openShop(kelp).offers.some(c => c.id === second && c.price <= kelp.shells)) {
      continue
    }

    both++
    roster.push(second)
    const shells = kelp.shells - shellPrices.recruit + shellReward('kelp', combatVersion)
    const offers = evolutionOffers({ ...kelp, wave: 10, shells, pearls: kelpBounty })
    if (cards.every(id => offers.some(c => c.id === id))) {
      offered++
      if (seeds.length < count) {
        seeds.push(seed)
      }
    }
  }
  return { opener, group, draws, both, offered, seeds }
}

// A fixed list makes it possible to replay a winner's purchase timing even
// when changing a mutation also changes which waves leak.
type Purchases = 'regular' | 'bank' | readonly number[]

export function purchasePlan(bank: boolean, reinforce?: string): Purchases {
  if (reinforce === undefined) {
    return bank ? 'bank' : 'regular'
  }

  check(!bank, 'Choose either --bank or --reinforce')
  const waves = reinforce.split(',').map(Number)
  check(waves.every((w, i) => Number.isInteger(w) && w > (waves[i - 1] ?? 1) && w <= 10),
    'Give increasing Ember wave numbers from 2 through 10')
  return waves
}

function defend(t: Trial, opener: Opener, layout: Formation, spending: Spending, plan: Purchases = 'regular', recruits = bloom.recruits) {
  const { game, index } = t.run
  const rotation: Species[] = index ? [opener, recruits[0], opener, recruits[1]] : [opener]
  while (t.phase === 'build' || t.phase === 'reward') {
    if (t.phase === 'reward') {
      const id = ['haste', 'power', 'reach'].find(g => game.rewards.some(r => r.id === g))
      t.act('bless ' + id)
    }
    // Always buy the opening. Only the Ember fork changes purchase timing.
    const last = t.waves.at(-1)
    if (last && plan !== 'regular' &&
        (plan === 'bank' ? last.hpBefore === last.hpAfter : !plan.includes(game.wave))) {
      t.act('go')
      continue
    }

    const budget = game.pearls + game.turrets.reduce((total, turret) => total + (turret.paid ?? 0), 0)
    const reserve = Math.floor(budget * [0.22, 0.18, 0.13][index])
    invest(t, layout, rotation, spending, (p, kind) => {
      if (opener !== 'urchin') {
        return true
      }
      return kind === opener ? !!game.solitude(p) : !game.turrets.some(turret =>
        turret.kind === opener && Math.hypot(p.x - turret.x, p.z - turret.z) <= 4.8)
    }, reserve)
    t.act('go')
  }
}

export function branch(
  opener: Opener, seed: number, layout: Formation, spending: Spending, purchases: Purchases | boolean = 'regular',
  matchup = bloom, combatVersion: CombatVersion = currentCombatVersion, muteAbilities = false,
) {
  const { cards, recruits } = matchup
  // Older scripts pass the original bank flag as the fifth argument.
  const plan = typeof purchases === 'boolean' ? purchasePlan(purchases) : purchases
  const setup = { opener, seed, catalysts: [], combatVersion }
  const t = new Trial(setup)
  defend(t, opener, 'compact', 'mixed')
  if (t.phase === 'lost') {
    return { seed, opener, stopped: 'temple' }
  }
  const first = recruits.find(id => t.run.evolution!.offers.some(c => c.id === id))
  check(first, 'Missing Temple recruit')
  t.act('evolve ' + first)
  t.act('buy ' + recruits.find(id => id !== first))
  t.act('enter')
  defend(t, opener, 'compact', 'mixed', 'regular', recruits)
  if (t.run.result) {
    return { seed, opener, stopped: 'kelp' }
  }

  const offers = t.run.evolution!.offers.map(c => c.id)
  check(cards.every(id => offers.includes(id)), 'Missing Kelp choice')
  const saved = t.run.snapshot()!
  const results = cards.map(card => {
    const fork = new Trial(setup)
    fork.run = new Expedition({ saved })
    fork.act('evolve ' + card)
    if (muteAbilities) {
      // Counterfactual for this Ember board only. Keep the game's own prices
      // for every species while removing the newly drafted combat effects.
      const { game, colony } = fork.run
      const discounts = new Map(colony.roster.map(kind => [kind, game.upgradeDiscount(kind)]))
      check(colony.mutations.pop() === card, 'Expected the drafted mutation')
      game.upgradeDiscount = kind => discounts.get(kind) ?? 0
    }

    defend(fork, opener, layout, spending, plan, recruits)
    const last = fork.waves.at(-1)!
    const triggers = fork.waves.reduce((n, w) => n + (w.triggers[card] ?? 0), 0)
    return {
      opening: saved.colony.pearls - fork.waves[0].pearlsBefore, board: fork.waves[0].board,
      card, won: fork.phase === 'evolution', health: last.hpAfter, wave: last.wave, triggers,
      pearls: last.pearlsAfter, firstLeak: fork.waves.find(w => w.hpBefore > w.hpAfter)?.wave ?? null,
    }
  })
  return {
    seed, opener, layout, spending, bank: plan === 'bank', reinforce: Array.isArray(plan) ? plan : undefined,
    pearls: saved.colony.pearls, health: saved.colony.health, offers, results,
  }
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    bank: { type: 'boolean' }, group: { type: 'string' }, reinforce: { type: 'string' },
  } })
  const plan = purchasePlan(!!values.bank, values.reinforce)
  for (const opener of openers) {
    const screened = screen(opener, 50000, 12, values.group)
    console.error(JSON.stringify(screened))
    for (const [i, seed] of screened.seeds.entries()) {
      console.log(JSON.stringify(branch(opener, seed, i % 2 ? 'spread' : 'compact', i % 4 < 2 ? 'mixed' : 'even', plan)))
    }
  }
}
