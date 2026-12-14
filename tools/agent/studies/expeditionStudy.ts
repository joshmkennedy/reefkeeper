// A full draw uses the real opening wallet, waves, roster cap and two shops.
// Every policy sees the same seed. It can act only on cards already offered.
import { readFileSync } from 'node:fs'
import type { CombatVersion } from '../../../src/game.ts'
import { species, type Species } from '../../../src/species.ts'
import { Trial } from '../play.ts'
import { kelpBanks, kelpPair, templeMoves } from './kelpStudy.ts'
import { preferred } from './reference.ts'
import { defendEmber, type Plan } from './strategyStudy.ts'

const approaches = ['starter', 'partner', 'trio', 'wide'] as const
export type Approach = typeof approaches[number]

// Open three or four sites, then spread upgrades across the whole board as
// soon as the pearls come in. Kelp spending sets the next reef's wallet.
export function spreadKelp(trial: Trial, partners: Species[], approach: 'wide' | 'trio') {
  const { game } = trial.run
  const first = partners[0] ?? 'coral'
  const second = partners[1] ?? 'coral'
  const sites: [Species, number[]][] = [
    ['coral', [-10, -5]], [first, kelpBanks.middle], [second, kelpBanks.lower],
  ]
  if (approach === 'wide') {
    sites.push(['coral', kelpBanks.far])
  }

  function invest() {
    while (game.turrets.length < sites.length) {
      const [kind, [x, z]] = sites[game.turrets.length]
      if (game.pearls < species[kind].cost) {
        return
      }
      trial.act('plant ' + kind + ' ' + x + ' ' + z)
    }
    for (const level of [2, 3]) {
      for (const turret of game.turrets) {
        if (turret.level < level && game.pearls >= game.upgradeCost(turret)) {
          trial.act('upgrade ' + turret.id)
        }
      }
    }
  }

  while (trial.phase === 'build') {
    invest()
    trial.act('start')
    while (game.phase === 'wave') {
      trial.act('wait 5')
      if (game.phase === 'wave') {
        invest()
      }
    }
    if (game.phase === 'reward') {
      trial.act(game.wave === 1 ? 'bless harvest' : 'bless restore')
    }
  }
}

function recruit(trial: Trial, team: Species[], refreshes: number) {
  const cards = trial.run.evolution!.offers
  const recruit = team.find(kind => cards.some(card => card.id === kind))
  const pick = recruit ?? cards.find(card => card.type === 'mutation')?.id ?? cards[0].id
  trial.act('evolve ' + pick)

  while (trial.run.shop && team.some(kind => !trial.run.colony.roster.includes(kind))) {
    const wanted = team.find(kind => !trial.run.buyError(kind))
    if (wanted) {
      trial.act('buy ' + wanted)
    } else if (trial.run.shop.roll < refreshes && !trial.run.refreshError()) {
      trial.act('refresh')
    } else {
      break
    }
  }
  if (trial.run.shop) {
    trial.act('enter')
  }
}

export function expeditionAttempt(plan: Plan, seed: number, combatVersion: CombatVersion, approach: Approach, rolls = 1) {
  const team = [...new Set(plan.plants.map(p => p[0]))]
  const trial = new Trial({ seed, combatVersion, catalysts: [] })
  const setup = trial.setup
  const record = { team, setup, approach, rolls }

  for (const command of templeMoves) {
    trial.act(command)
  }
  recruit(trial, team, rolls)
  const available = trial.run.colony.roster
  const partners = team.filter(kind => kind !== 'coral' && available.includes(kind))
  if (approach === 'wide' || approach === 'trio') {
    spreadKelp(trial, partners, approach)
  } else {
    kelpPair(trial, approach === 'partner' && partners.length ? partners[0] : 'coral', 'middle', false)
  }
  if (trial.phase === 'lost') {
    return { ...record, arrival: undefined, assembled: false, deployed: false, result: trial.summary() }
  }

  const beforeShop = trial.run.colony.pearls
  recruit(trial, team, rolls)
  const { pearls, health, roster } = trial.run.colony
  const arrival = { beforeShop, pearls, health, roster: [...roster], mutations: [...trial.run.colony.mutations] }
  const assembled = team.every(k => roster.includes(k))
  // Keep the intended sites and level targets. Substitutions can win the
  // expedition, but never count as wins for the requested team.
  const plants = plan.plants.map(([kind, x, z, level]): Plan['plants'][number] =>
    [roster.includes(kind) ? kind : 'coral', x, z, level])
  const firstMove = trial.actions.length
  const { result, hits } = defendEmber(trial, { ...plan, plants, inCombat: true }, { offset: 0, spacing: 1.35 })
  const moves = result.actions.slice(firstMove)
  const deployed = team.every(k => moves.some(action => action.startsWith('plant ' + k + ' ')))
  return { ...record, arrival, assembled, deployed, hits, result }
}

export type ExpeditionRecord = ReturnType<typeof expeditionAttempt> & { name: string }

export function expeditionReport(records: ExpeditionRecord[]) {
  if (!records.length || records.some(r => r.result.status === 'unfinished')) {
    throw new Error('Use at least one completed expedition and exclude unfinished trials.')
  }
  const condition = (r: ExpeditionRecord) =>
    [r.setup.combatVersion, r.setup.shopCurrency ?? 'pearls', r.approach, r.rolls].join('/')
  const unique = new Set(records.map(r => [condition(r), r.name, r.setup.seed].join('/')))
  if (unique.size !== records.length) {
    throw new Error('Duplicate seed for the same team and rules.')
  }

  function summarize(rows: ExpeditionRecord[]) {
    const wallets = rows.flatMap(r => r.arrival ? [r.arrival.pearls] : []).sort((a, b) => a - b)
    const quantile = (q: number) => wallets[Math.floor((wallets.length - 1) * q)] ?? null
    const won = rows.filter(r => r.result.status === 'won')
    return {
      tries: rows.length, arrived: wallets.length, wallet: [quantile(0.1), quantile(0.5), quantile(0.9)],
      assembled: rows.filter(r => r.assembled).length, planted: rows.filter(r => r.deployed).length,
      won: won.length, wonAsPlanted: won.filter(r => r.deployed).length,
      emberLosses: [1, 2, 3].map(wave => rows.filter(r =>
        r.arrival && r.result.wave === wave && r.result.status === 'lost').length),
    }
  }

  const groups = new Map<string, ExpeditionRecord[]>()
  for (const record of records) {
    const key = condition(record)
    if (!groups.has(key)) {
      groups.set(key, [])
    }
    groups.get(key)!.push(record)
  }
  return [...groups.values()].map(rows => ({
    version: rows[0].setup.combatVersion, shopCurrency: rows[0].setup.shopCurrency ?? 'pearls',
    policy: rows[0].approach, refreshes: rows[0].rolls,
    seeds: new Set(rows.map(r => r.setup.seed)).size, ...summarize(rows),
    teams: [...new Set(rows.map(r => r.name))].map(name => ({ name, ...summarize(rows.filter(r => r.name === name)) })),
  }))
}

export function studySeeds(countOrFile: string) {
  let seeds: number[]
  if (/^\d+$/.test(countOrFile)) {
    const count = Number(countOrFile)
    if (count > 0x100000000) {
      throw new Error('There are only 2^32 possible draws.')
    }
    const draws = new Set<number>()
    while (draws.size < count) {
      draws.add(crypto.getRandomValues(new Uint32Array(1))[0])
    }
    seeds = [...draws]
  } else {
    const source = readFileSync(countOrFile, 'utf8').trim()
    const draws = source.startsWith('[') ? JSON.parse(source)
      : source.split('\n').map(line => JSON.parse(line).setup.seed)
    seeds = [...new Set<number>(draws)]
  }
  if (!seeds.length || !seeds.every(seed => Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error('Choose at least one valid draw.')
  }
  return seeds
}

if (import.meta.main && process.argv[2] === 'report') {
  const records = process.argv.slice(3).flatMap(file =>
    readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line) as ExpeditionRecord))
  console.log(JSON.stringify(expeditionReport(records), null, 2))
} else if (import.meta.main) {
  const [, , countOrFile = '32', policy = 'partner', limit = '1', only] = process.argv
  const approach = approaches.find(value => value === policy)
  const rolls = Number(limit)
  if (!approach || !Number.isSafeInteger(rolls) || rolls < 0 ||
      (only && !preferred.has(only))) {
    throw new Error('Use a draw count or previous JSONL, starter, partner, trio or wide, a refresh limit and an optional team name.')
  }
  const seeds = studySeeds(countOrFile)
  for (const [index, seed] of seeds.entries()) {
    for (const [name, plan] of preferred) {
      if (only && name !== only) {
        continue
      }
      for (const version of [1, 2] as const) {
        console.log(JSON.stringify({ name, ...expeditionAttempt(plan, seed, version, approach, rolls) }))
      }
    }
    console.error(new Date().toISOString(), index + 1, '/', seeds.length)
  }
}
