// Offline, one wave at a time. The alternatives share every earlier purchase,
// blessing and leak. Only the selected alternative funds the next wave.
import { expeditionRoute, type ReefId } from '../../src/expeditionTypes.ts'
import type { Game, Species } from '../../src/game.ts'
import { battleMap, type Point } from '../../src/layout.ts'
import { catalystEffects } from '../../src/lineage.ts'
import { species } from '../../src/species.ts'
import { banks } from './board.ts'
import { check, Trial, type Setup } from './play.ts'

type Layout = 'compact' | 'spread'
export type Formation = Layout | 'pairs' | 'gate'
const opening = { kelp: 135, ember: 165, mirror: 196, crown: 223 }
const teams: Species[][] = [
  ['coral'], ['coral', 'anemone', 'spore'], ['coral', 'maw', 'clam'],
  ['coral', 'sponge', 'reed'], ['coral', 'orchid', 'veil'],
]
const distance2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2

// Score access to each swim route, including shared bends on each approach.
// A compact defense favors the first site's neighborhood. A spread defense
// discounts samples already covered by other plants.
function chooseSite(game: Game, kind: Species, layout: Formation, candidates: Point[]) {
  // Each pair starts in less covered water, then gets a nearby partner.
  const partner = layout === 'pairs' && game.turrets.length % 2 === 1 ? game.turrets.at(-1) : undefined
  const anchor = layout === 'gate' ? game.map.routes[0][0]
    : layout === 'compact' ? game.turrets[0] : partner
  const samples = game.map.routes.flatMap(route => route.filter((_, i) => i % 10 === 0))
  const weights = samples.map(p => {
    if (anchor || layout === 'compact') {
      return 1
    }
    const covered = game.turrets.filter(t => distance2(t, p) <= game.range(t.kind, t.level) ** 2)
    return 1 / (1 + covered.length)
  })
  const reach2 = game.range(kind, 1) ** 2
  let best = -1
  let site = candidates[0]
  for (const point of candidates) {
    let score = 0
    for (const [i, sample] of samples.entries()) {
      if (distance2(point, sample) <= reach2) {
        score += weights[i]
      }
    }
    if (anchor) {
      score /= 1 + distance2(point, anchor) / (partner ? 8 : 60)
    }
    if (score > best) {
      site = point
      best = score
    }
  }
  return site
}

export type Spending = 'mixed' | 'rush' | 'even' | 'wide'

export function invest(
  trial: Trial, layout: Formation, rotation = trial.run.colony.roster, spending: Spending = 'mixed',
  prefer?: (point: Point, kind: Species) => boolean, reserve = 0,
  placement?: { sites: Point[], choose: (game: Game, kind: Species, candidates: Point[]) => Point },
) {
  const { game } = trial.run
  const sites = placement?.sites ?? banks(game)
  // Mixed alternates planting and upgrades. The other strategies fill a
  // group, then raise its lowest levels first. Save for the intended move.
  const groupSize = spending === 'rush' ? 1 : Math.max(3, rotation.length) * (spending === 'wide' ? 2 : 1)
  while (true) {
    const kind = rotation[game.turrets.length % rotation.length]
    const upgrade = game.turrets.filter(t => t.level < 3).sort((a, b) => a.level - b.level)[0]
    const levels = game.turrets.reduce((total, t) => total + t.level, 0)
    const budget = game.pearls - reserve
    const add = sites.length && budget >= species[kind].cost
    const improve = upgrade && budget >= game.upgradeCost(upgrade)
    const planting = spending === 'mixed'
      ? add && (game.turrets.length < 2 || levels % 3 === 2 || !improve)
      : sites.length && (!upgrade || game.turrets.length % groupSize !== 0)
    if (planting && !add) {
      break
    }
    if (planting) {
      const preferred = prefer && sites.filter(site => prefer(site, kind))
      const point = placement ? placement.choose(game, kind, sites)
        : chooseSite(game, kind, layout, preferred?.length ? preferred : sites)
      trial.act(`plant ${kind} ${point.x} ${point.z}`)
      sites.splice(sites.indexOf(point), 1)
    } else if (improve) {
      trial.act('upgrade ' + upgrade.id)
    } else {
      break
    }
  }
}

function fight(start: Trial, plan: Layout | 'wait') {
  const trial = start.forkDecision()
  if (plan !== 'wait') {
    invest(trial, plan)
  }
  const { game } = trial.run
  const purchases = trial.actions.slice(start.actions.length)
  const spend = start.run.game.pearls - game.pearls
  let firstFire: number | null = null
  trial.onEvent = event => {
    if (event === 'fire' && firstFire === null) {
      firstFire = Math.round(game.waveSeconds * 100) / 100
    }
  }
  trial.act('go')
  const { hpBefore, hpAfter, leaks, seconds, status } = trial.waves.at(-1)!
  return { trial, plan, outcome: { firstFire, spend, purchases, hpBefore, hpAfter, leaks, seconds, status } }
}

export function measurePace(setup: Setup & { reef: ReefId }, tie: Layout, compareGifts = true) {
  let trial = new Trial(setup)
  const rows = []
  while (trial.phase === 'build' || trial.phase === 'reward') {
    const beforeGift = trial
    const offers = trial.run.game.rewards
    const gift = ['haste', 'power', 'reach'].find(id => offers.some(g => g.id === id))
    if (trial.phase === 'reward') {
      check(gift, 'No supported combat blessing.')
      trial = beforeGift.forkDecision()
      trial.act('bless ' + gift)
    }

    const { game } = trial.run
    const wait = game.turrets.length ? fight(trial, 'wait') : null
    // A clean hold can still depend on the last blessing. Change just that
    // choice and count leaks before any between-reef recovery.
    const otherGifts = []
    if (compareGifts && wait && wait.outcome.hpAfter === wait.outcome.hpBefore && gift) {
      for (const { id } of offers) {
        if (id === gift) {
          continue
        }
        const alternative = beforeGift.forkDecision()
        alternative.act('bless ' + id)
        alternative.act('go')
        const { hpBefore, hpAfter, seconds, leaks } = alternative.waves.at(-1)!
        otherGifts.push({ id, hpBefore, hpAfter, seconds, leaks })
      }
    }

    const compact = fight(trial, 'compact')
    const spread = fight(trial, 'spread')
    check(compact.outcome.spend === spread.outcome.spend, 'Layout spending diverged.')
    // Plant coordinates may differ. The species and upgrade IDs must match.
    const orders = (moves: string[]) => moves.map(move => move.split(' ', 2).join(' ')).join(';')
    check(orders(compact.outcome.purchases) === orders(spread.outcome.purchases), 'Layout purchases diverged.')

    const difference = spread.outcome.hpAfter - compact.outcome.hpAfter
    const best = difference > 0 || (difference === 0 && tie === 'spread') ? spread : compact
    const selected = wait && wait.outcome.hpAfter >= best.outcome.hpAfter ? wait : best
    rows.push({
      wave: game.wave, encounter: game.encounterId, pearls: game.pearls, gift, otherGifts,
      wait: wait?.outcome ?? null, compact: compact.outcome, spread: spread.outcome,
      selected: selected.plan, seconds: selected.outcome.seconds,
    })
    trial = selected.trial
  }
  check(trial.phase === 'won' || trial.phase === 'lost', 'Incomplete pace trial.')
  return { setup: trial.setup, compareGifts, tie, won: trial.phase === 'won', actions: trial.actions, rows }
}

type Attempt = ReturnType<typeof measurePace>

export function summarizePace(attempts: Attempt[]) {
  check(attempts.every(a => a.compareGifts), 'Quiet requires testing the alternate offers.')
  const rows = attempts.flatMap(attempt => attempt.rows)
  return Array.from(new Set(rows.map(row => row.wave))).map(wave => {
    const at = rows.filter(row => row.wave === wave)
    const clean = at.filter(row => row.wait && row.wait.hpAfter === row.wait.hpBefore)
    const quiet = clean.filter(row => row.otherGifts.every(gift => gift.hpAfter === gift.hpBefore))
    const saved = at.filter(row => row.wait && Math.max(row.compact.hpAfter, row.spread.hpAfter) > row.wait.hpAfter)
    return {
      wave, reached: at.length, canWait: at.filter(row => row.wait).length, cleanWait: clean.length,
      quiet: quiet.length, spendHelped: saved.length,
      differentSites: at.filter(row => row.compact.purchases.join(';') !== row.spread.purchases.join(';')).length,
      layoutChangedHealth: at.filter(row => row.compact.hpAfter !== row.spread.hpAfter).length,
      layoutChangedSurvival: at.filter(row => row.compact.status !== row.spread.status).length,
      lost: at.filter(row => row[row.selected]?.status === 'lost').length,
      seconds: Math.round(at.reduce((s, r) => s + r.seconds, 0) / at.length),
    }
  })
}

type PaceOptions = Partial<Pick<Setup, 'pearls' | 'roster' | 'catalysts'>>

export function paceReport(seeds: number[], reef?: ReefId, options: PaceOptions = {}) {
  const { pearls, roster, catalysts = [] } = options
  const reefs = reef ? [reef] : expeditionRoute
  return reefs.map(id => {
    const attempts: Attempt[] = []
    const lineups = roster ? [roster] : id === 'temple' ? teams.slice(0, 1) : teams
    // Only Temple starts an expedition. Later reefs use fixed arrival budgets.
    const budget = pearls ?? (id === 'temple' ? catalystEffects(catalysts).startingPearls : opening[id])
    for (const seed of seeds) {
      for (const team of lineups) {
        for (const tie of ['compact', 'spread'] as const) {
          attempts.push(measurePace({ reef: id, seed, pearls: budget, roster: team, catalysts }, tie))
        }
      }
    }
    return { reef: id, name: battleMap(id).name, wins: attempts.filter(a => a.won).length,
      attempts, summary: summarizePace(attempts) }
  })
}
