// Offline only. Run with Node 24 and redirect the JSON lines to compare matched draws.
import type { ReefId } from '../../../src/expeditionTypes.ts'
import { urchinThreshold, type Game, type Species } from '../../../src/game.ts'
import type { Point } from '../../../src/layout.ts'
import { canBuy, openShop, type Context } from '../../../src/offers.ts'
import { seeded32 } from '../../../src/random.ts'
import { invest } from '../pace.ts'
import { check, Trial } from '../play.ts'

type Rule = 'current' | 'strict' | 'partial' | 'species'
type Layout = 'compact' | 'spread' | 'pairs'
const solo: Species[] = ['urchin']
const mixed: Species[] = ['urchin', 'anemone', 'spore']

// Use base reach even after upgrades, Long Fronds or range blessings.
function interferes(game: Game, rule: Rule, point: Point, kind: Species) {
  const radius = rule === 'partial' ? 4.8 : 9.6
  return game.turrets.some(other => {
    if (point === other || (kind !== 'urchin' && other.kind !== 'urchin')) {
      return false
    }
    if (rule === 'species' && (kind !== 'urchin' || other.kind !== 'urchin')) {
      return false
    }
    return (point.x - other.x) ** 2 + (point.z - other.z) ** 2 <= radius ** 2
  })
}

// Count only attacks that acquired a live target. Keep the game's own level,
// support, blessing, charge and mutation multipliers on top of the base values.
export function observeSolitude(game: Game, rule: Rule) {
  const totals = { attacks: 0, crowded: 0, far: 0, critical: 0 }
  const target = game.openerTarget.bind(game)
  const stats = game.stats.bind(game)
  let crowded: boolean | undefined
  game.openerTarget = turret => {
    const enemy = target(turret)
    if (enemy && turret.kind === 'urchin') {
      check(crowded === undefined, 'Unconsumed attack')
      crowded = rule !== 'current' && interferes(game, rule, turret, turret.kind)
      totals.attacks++
      totals.crowded += Number(crowded)
      if (Math.hypot(enemy.x - turret.x, enemy.z - turret.z) >= urchinThreshold) {
        totals.far++
        totals.critical += Number(turret.charge === 2)
      }
    }
    return enemy
  }
  game.stats = (kind, level, beats, position) => {
    const result = stats(kind, level, beats, position)
    if (kind === 'urchin' && crowded !== undefined) {
      if (game.combatVersion >= 10) {
        check(rule === 'partial' && position && game.solitude(position) === !crowded, 'Live Solitude diverged')
      } else if (crowded) {
        result.damage *= 24 / 27
        result.cooldown *= 1.75 / 1.58
      }
      crowded = undefined
    }
    return result
  }
  return totals
}

type Case = { reef: ReefId, pearls: number, seed: number, plants: Species[], grantBoth?: boolean }

function run({ reef, pearls, seed, plants, grantBoth }: Case, rule: Rule, layout: Layout, adapt: boolean) {
  // Replay the shipped partial rule directly. The control and alternative
  // penalties need the preceding combat version to avoid stacking penalties.
  const combatVersion = rule === 'partial' ? 10 : 9
  const shopVisit = reef === 'crown' && !grantBoth
  const roster: Species[] = shopVisit ? [...mixed, 'clam'] : [...plants]
  const mutations = shopVisit ? ['prismStrike'] : []
  const supports = grantBoth ? ['power', 'reach'] : []
  if (shopVisit) {
    const ctx: Context = { seed, index: 4, wave: 1, roster, mutations, pearls, shells: 2, combatVersion }
    const shop = openShop(ctx)
    for (const id of ['power', 'reach', 'haste']) {
      if (ctx.shells && canBuy(ctx, shop, id)) {
        shop.sold.push(id)
        ctx.shells--
        supports.push(id)
      }
    }
  }
  const t = new Trial({ reef, seed, pearls, roster, mutations, supports, combatVersion })
  const game = t.run.game
  const counters = observeSolitude(game, rule)
  const prefer = adapt ? (p: Point, kind: Species) => !interferes(game, rule, p, kind) : undefined
  while (t.phase === 'reward' || t.phase === 'build') {
    if (t.phase === 'reward') {
      const gift = ['haste', 'power', 'reach'].find(id => game.rewards.some(r => r.id === id))
      check(gift, 'No combat blessing')
      t.act('bless ' + gift)
    }
    invest(t, layout, plants, 'mixed', prefer)
    t.act('go')
  }
  const wave = t.waves.at(-1)!
  check(counters.attacks > 0 && (t.phase === 'won' || t.phase === 'lost'), 'Incomplete defense')
  console.log(JSON.stringify({
    reef, pearls, seed, team: plants.join(','), rule, layout, adapt, supports, mutations, ...counters,
    hp: wave.hpAfter, won: t.phase === 'won', wave: wave.wave, count: wave.board.length,
  }))
}

function compare(scenario: Case, layouts: Layout[] = ['compact', 'spread']) {
  for (const rule of ['current', 'partial', 'strict', 'species'] as const) {
    // With only Urchins planted, strict and species are the same rule.
    if (rule === 'species' && scenario.plants.length === 1) {
      continue
    }
    for (const layout of layouts) {
      run(scenario, rule, layout, false)
      if (rule !== 'current') {
        run(scenario, rule, layout, true)
      }
    }
  }
}

if (import.meta.main) {
  const random = seeded32(35294861)
  const draw = () => Math.floor(random() * 2 ** 32)
  const seeds = Array.from({ length: 16 }, draw)
  if (process.argv.includes('--pairs')) {
    for (const seed of seeds) {
      compare({ reef: 'crown', pearls: 380, seed, plants: mixed }, ['pairs'])
    }
  } else if (process.argv.includes('--stress')) {
    // Revisit the original eight wins, then use unseen draws with higher savings.
    for (const seed of [106, 2147483754, 963, 2147484611]) {
      compare({ reef: 'crown', pearls: 380, seed, plants: solo, grantBoth: true })
    }
    for (const seed of Array.from({ length: 8 }, draw)) {
      compare({ reef: 'crown', pearls: 460, seed, plants: solo })
    }
  } else {
    for (const seed of seeds) {
      compare({ reef: 'crown', pearls: 380, seed, plants: solo })
      compare({ reef: 'crown', pearls: 380, seed, plants: mixed })
    }
    for (const seed of seeds.slice(0, 8)) {
      compare({ reef: 'temple', pearls: 60, seed, plants: solo })
      compare({ reef: 'kelp', pearls: 135, seed, plants: mixed })
      compare({ reef: 'ember', pearls: 165, seed, plants: mixed })
      compare({ reef: 'mirror', pearls: 196, seed, plants: mixed })
    }
  }
}
