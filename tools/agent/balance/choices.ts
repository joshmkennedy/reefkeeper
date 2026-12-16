// Offline comparisons only. A controlled wave buys the same board for every
// treatment. A whole reef lets price differences and earlier leaks feed back.
import { Expedition } from '../../../src/expedition.ts'
import type { ReefId } from '../../../src/expeditionTypes.ts'
import { segment } from '../../../src/game.ts'
import { blessingChoices, blessingsBefore, type Reward } from '../../../src/rewards.ts'
import { species, type Opener } from '../../../src/species.ts'
import { invest, type Formation } from '../pace.ts'
import { check, Trial } from '../play.ts'

export const treatments = {
  spore: ['anemone', 'spore'],
  pressure: ['anemone', 'spore', 'pressureBloom'],
  giant: ['anemone', 'spore', 'giantBloom'],
  reed: ['anemone', 'reed'],
  maw: ['anemone', 'maw'],
  sponge: ['sponge', 'spore'],
} as const

export type Treatment = keyof typeof treatments
export const names = Object.keys(treatments) as Treatment[]
export type Setup = {
  reef: ReefId
  opener: Opener
  layout: Formation
  seed: number
  pearls: number
}

function gift(choices: readonly Reward[]) {
  const pick = (['haste', 'power', 'reach'] as const).find(id => choices.some(g => g.id === id))
  check(pick, 'Missing combat blessing')
  return pick
}

function start({ reef, seed, pearls, opener }: Setup, name: Treatment) {
  const [support, recruit, card] = treatments[name]
  return new Trial({ reef, seed, pearls, roster: [opener, support, recruit], mutations: card ? [card] : [], catalysts: [] })
}

function buy(trial: Trial, { layout, opener, reef }: Setup, reserve = 0) {
  const [, support, recruit] = trial.run.colony.roster
  const { game } = trial.run
  invest(trial, layout, [opener, support, opener, recruit], 'mixed', (point, kind) => {
    if (opener === 'urchin') {
      return kind === opener ? !!game.solitude(point) : !game.turrets.some(t =>
        t.kind === opener && Math.hypot(t.x - point.x, t.z - point.z) <= 4.8)
    }
    return layout === 'compact' && reef === 'crown' && Math.hypot(point.x - 1, point.z - 21) < 6
  }, reserve)
}

function fight(trial: Trial, spent: number) {
  const { game } = trial.run
  let closest = Infinity
  trial.onEvent = (event, fields) => {
    if (event !== 'kill') {
      return
    }
    const victim = game.enemies.find(e => e.id === fields.victim)
    check(victim, 'Missing victim at kill')
    const left = (game.map.routes[victim.routeIndex].length - 1) * segment - victim.distance
    closest = Math.min(closest, left)
  }
  trial.act('go')
  const w = trial.waves.at(-1)!
  return {
    wave: w.wave, encounter: w.encounter, spent, board: w.board, health: w.hpAfter,
    leaks: w.leaks, kills: w.kills, triggers: w.triggers, seconds: w.seconds,
    closestKill: Number.isFinite(closest) ? closest : null,
  }
}

export function reefRun(setup: Setup, name: Treatment, reserve?: { pearls: number, until: number }) {
  const trial = start(setup, name)
  const waves = []
  const { game } = trial.run
  if (reserve) {
    check(Number.isInteger(reserve.until) && reserve.until > 1 && reserve.until <= game.waveCount &&
      Number.isInteger(reserve.pearls) && reserve.pearls > 0 && reserve.pearls <= setup.pearls - species[setup.opener].cost,
      'Reserve whole pearls until a later wave and leave enough to plant the opener')
  }
  while (trial.phase === 'build' || trial.phase === 'reward') {
    if (trial.phase === 'reward') {
      trial.act('bless ' + gift(game.rewards))
    }
    const before = game.pearls
    buy(trial, setup, reserve && game.wave < reserve.until ? reserve.pearls : 0)
    waves.push(fight(trial, before - game.pearls))
  }
  check(trial.phase === 'lost' || trial.phase === 'won', 'Unfinished reef')
  return { ...setup, name, reserve, won: trial.phase === 'won', waves, blessings: game.blessings.map(g => g.id) }
}

export const layouts: Formation[] = ['compact', 'spread', 'pairs', 'gate']
export const fixtures = [
  { reef: 'crown', wave: 1, seed: 106, budgets: [185, 223, 260] },
  { reef: 'ember', wave: 7, seed: 963, budgets: [360, 470, 580] },
  { reef: 'crown', wave: 8, seed: 106, budgets: [400, 540, 680] },
] as const

// Plan before applying any blessing or mutation. A single reference order
// controls every slot and upgrade, including the two cheaper replacements.
// The whole-reef tier checks whether letting them reinvest changes the answer.
export function waveRuns(setup: Setup, wave: number) {
  const reference = start(setup, 'spore')
  const { game } = reference.run
  check(Number.isInteger(wave) && wave > 0 && wave <= game.waveCount, 'Invalid test wave')
  buy(reference, setup)
  check(game.turrets.some(t => t.kind === 'spore'), 'Budget must cover the first Spore Pod')
  const blessings = Array.from({ length: blessingsBefore(wave, game.combatVersion) }, (_, i) =>
    gift(blessingChoices(setup.seed, setup.reef, game.combatVersion, i)))

  return names.map(name => {
    const trial = start(setup, name)
    const [support, recruit] = treatments[name]
    for (const action of reference.actions) {
      const [verb, kind, x, z] = action.split(' ')
      if (verb === 'plant') {
        const replacement = kind === 'anemone' ? support : kind === 'spore' ? recruit : kind
        trial.act(`plant ${replacement} ${x} ${z}`)
      } else {
        trial.act(action)
      }
    }

    // All sites passed the normal placement and rock checks. Restore the
    // chosen wave to apply its prior gifts exactly as a resumed game would.
    const saved = trial.run.snapshot()!
    saved.game.wave = wave
    saved.game.blessings = blessings
    trial.run = new Expedition({ saved })
    const result = fight(trial, setup.pearls - trial.run.game.pearls)
    return { ...setup, name, reserve: undefined, won: result.health > 0, waves: [result], blessings }
  })
}

export type Outcome = ReturnType<typeof reefRun>
const health = (r: Outcome) => r.waves.at(-1)!.health
const clean = (r: Outcome) => r.won && r.waves.every(w => !Object.keys(w.leaks).length)
const sites = (board: string[]) => board.map(s => s.slice(s.indexOf(' '))).join('|')

export function compare(pairs: [Outcome, Outcome][]) {
  let gained = 0
  let lost = 0
  let healthier = 0
  let hurt = 0
  let moved = 0
  for (const [base, other] of pairs) {
    check(base.seed === other.seed && base.reef === other.reef && base.opener === other.opener &&
      base.pearls === other.pearls && base.waves[0].wave === other.waves[0].wave, 'Mismatched defense')
    gained += Number(other.won && !base.won)
    lost += Number(!other.won && base.won)
    healthier += Number(health(other) > health(base))
    hurt += Number(health(other) < health(base))
    // Ignore the species label. Check whether price or range also changed
    // a purchase, its level or its location before either defense ended.
    moved += Number(base.waves.some((wave, i) => {
      const b = other.waves[i]
      return b && sites(wave.board) !== sites(b.board)
    }))
  }
  return { pairs: pairs.length, gained, lost, healthier, hurt, changedBoards: moved }
}

function key(r: Outcome, layout = r.layout) {
  return [r.opener, r.reef, r.seed, r.waves[0].wave, layout].join('/')
}

export function summarize(rows: Outcome[]) {
  const groups = Map.groupBy(rows, r => key(r) + '/' + r.pearls)
  const byName = Map.groupBy(rows, r => r.name)
  check(groups.size && [...groups.values()].every(g =>
    g.length === names.length && new Set(g.map(r => r.name)).size === names.length), 'Incomplete or repeated comparison')

  function contrast(base: Treatment, name: Treatment): ReturnType<typeof compare> & { base: string, change: string } {
    const pairs = [...groups.values()].map((g): [Outcome, Outcome] =>
      [g.find(r => r.name === base)!, g.find(r => r.name === name)!])
    return { base, change: name, ...compare(pairs) }
  }
  const contrasts = names.slice(1).map(name => contrast('spore', name))
  contrasts.push(contrast('giant', 'pressure'))
  const original = byName.get('spore')!
  const layoutsUsed = Map.groupBy(original, r => r.layout)
  if (layoutsUsed.has('compact')) {
    const reference = new Map(layoutsUsed.get('compact')!.map(r => [key(r) + '/' + r.pearls, r]))
    for (const [layout, cases] of layoutsUsed) {
      if (layout !== 'compact') {
        const pairs = cases.map((r): [Outcome, Outcome] => {
          const base = reference.get(key(r, 'compact') + '/' + r.pearls)
          check(base, 'Missing compact placement control')
          return [base, r]
        })
        contrasts.push({ base: 'compact', change: layout, ...compare(pairs) })
      }
    }
  }

  const totals = names.map(name => {
    const attempts = byName.get(name)!
    const card = treatments[name][2]
    return {
      name, attempts: attempts.length, wins: attempts.filter(r => r.won).length, clean: attempts.filter(clean).length,
      activated: card ? attempts.filter(r => r.waves.some(w => w.triggers[card])).length : null,
    }
  })

  const breakdown = [...Map.groupBy(rows, r => [r.reef, r.waves[0].wave, r.layout, r.pearls].join('/'))]
    .map(([condition, cases]) => {
      const wins = names.map(name => [name, cases.filter(r => r.name === name && r.won).length])
      return { condition, attemptsPerTeam: cases.length / names.length, ...Object.fromEntries(wins) }
    })

  // A higher wallet can change the order or layout and lose. Scan the
  // entire tested grid, keeping "never cleared" separate from a tie.
  const budgets = [...Map.groupBy(rows, r => key(r)).entries()].map(([id, cases]) => {
    const lowest = (name: Treatment) => cases.filter(r => r.name === name && r.won)
      .map(r => r.pearls).sort((a, b) => a - b)[0] ?? null
    const minimum = Object.fromEntries(names.map(name => [name, lowest(name)])) as Record<Treatment, number | null>
    return { id, ...minimum }
  })
  return { totals, contrasts, breakdown, budgets }
}
