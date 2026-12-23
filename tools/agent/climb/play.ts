import { catalystIds } from '../../../src/lineage.ts'
import { mutationInfo } from '../../../src/mutations.ts'
import { keyedRandom } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import type { CombatVersion, Offer, ReefId } from '../../../src/expeditionTypes.ts'
import { invest, type Formation, type Spending } from '../pace.ts'
import { check, Trial } from '../play.ts'
import { cover, routePlacement } from './coverage.ts'
import { branchChoice, preferred } from './draft.ts'
import type { Plan } from './plans.ts'

export const styles = ['learning', 'experiment', 'adaptive', 'specialist', 'exceptional', 'focused', 'solo'] as const
export type Style = typeof styles[number]

export function changesFormation(style: Style) {
  return style === 'adaptive' || style === 'specialist' || style === 'exceptional'
}

export const controls = ['skip-shops', 'bench-fallbacks', 'alternate-card', 'random-draft', 'role-draft', 'role-recruits'] as const

export function isDraftControl(control: Options['control']) {
  return control === 'random-draft' || control === 'role-draft' || control === 'role-recruits'
}

export type Options = {
  control?: typeof controls[number]
  style: Style
  combatVersion?: CombatVersion
  all?: boolean
  refresh?: boolean
  coverage?: boolean
  split?: boolean
  swap?: boolean
  routeSites?: boolean
  supportFirst?: boolean
  strength?: { coral: number, drum: number, urchin: number }
  third?: boolean
  formation?: Formation
  spending?: Spending
  // Probe a proportional change offline. Never change a saved expedition.
  tune?: { reef: ReefId, hp: number }
}

function planFor(plan: Plan, style: Style) {
  if (style === 'solo') {
    return { ...plan, partners: [], cards: [], third: undefined }
  }
  return plan
}

export type CrownEntry = {
  pearls: number
  health: number
  roster: Species[]
  mutations: string[]
  supports: string[]
}

export function play(original: Plan, seed: number, options: Options, crown?: CrownEntry) {
  const { style, all = false } = options
  const plan = planFor(original, style)
  const trial = new Trial({
    seed, combatVersion: options.combatVersion, opener: plan.opener, catalysts: all ? [...catalystIds] : [],
    ...(crown && { reef: 'crown', ...crown }),
  })
  const locked = style === 'focused' || style === 'solo'
  const expert = style === 'exceptional'
  const specialist = style === 'specialist' || expert
  const skilled = changesFormation(style)
  const routeSites = !!options.routeSites || (specialist && plan.opener === 'urchin' && !options.coverage)
  const learning = style === 'learning'
  const placed = new Set<Species>()
  const active = new Set<Species>()
  const planted = new Map<ReefId, Set<Species>>()
  const triggers: Record<string, number> = {}
  const spend: Record<string, number> = {}
  const damage: Record<string, number> = {}
  const investment: Partial<Record<Species, number>> = {}
  const decisions: string[] = []
  const arrivals: number[] = []
  const entryHealth: number[] = []
  let entrySupports: string[] = []
  const rng = keyedRandom('pilot|' + seed)
  const spending = options.spending ?? (learning ? 'rush' : rng() < 0.25 ? 'even' : 'mixed')
  // Cross formation with every opener. The preferred plan still gets half the trials.
  const layout = options.formation ?? (learning && rng() < 0.2 ? 'gate' : rng() < 0.5 ? plan.layout :
    (['spread', 'compact', 'pairs'] as const)[Math.floor(rng() * 3)])
  const allow: Species[] = [plan.opener, ...plan.partners]
  let branch = ''
  const forced: string[] = []
  const offersSeen: string[][] = []
  let firstMiss = false
  let emptyChoices = 0
  let mutationBuys = 0

  function relevant(card: Offer) {
    if (card.type === 'mutation') {
      return !locked || mutationInfo(card.id)!.requires.every(k => allow.includes(k))
    }
    return card.type === 'recruit' && (!locked || allow.includes(card.kind!))
  }

  function tactical(cards: Offer[]) {
    const useful = cards.filter(relevant)
    // Change only the recruit or mutation pick. Never consume the game's RNG.
    if (options.control === 'random-draft' && useful.length) {
      const draw = keyedRandom('blind|' + seed + '|' + decisions.length)()
      return useful[Math.floor(draw * useful.length)].id
    }
    const main = preferred(plan, useful)
    const mutation = useful.find(c => c.type === 'mutation')
    const recruit = !locked && trial.run.colony.roster.length < 3 ? useful.find(c => c.type === 'recruit') : undefined
    if (expert || options.control === 'role-draft' || options.control === 'role-recruits') {
      // Look for a missing role before filling a slot with an off-plan pick.
      const pool = trial.run.colony.roster
      const needArea = !pool.includes('spore') && !pool.includes('reed')
      const needControl = !pool.some(k => k === 'anemone' || k === 'clam' || k === 'orchid')
      const alternatives = [...(needArea ? ['spore', 'reed'] : []), ...(needControl ? ['anemone', 'clam'] : [])]
      const missing = alternatives.find(id => useful.some(c => c.id === id))
      if (options.control === 'role-recruits') {
        return missing ?? main ?? (recruit || mutation)?.id
      }
      if (options.control === 'role-draft') {
        // Fill an open role, then look for a mutation linking two species.
        const link = useful.find(c => c.type === 'mutation' && mutationInfo(c.id)!.requires.length > 1)
        return missing ?? link?.id ?? main ?? (recruit || mutation)?.id
      }
      return main ?? missing ?? mutation?.id
    }
    return main ?? (recruit || mutation)?.id
  }

  trial.onEvent = (event, fields) => {
    if (event === 'fire' && fields.primary) {
      active.add(fields.kind as Species)
    }
    if (event === 'hit') {
      const k = String(fields.kind)
      damage[k] = (damage[k] ?? 0) + Number(fields.damage) + Number(fields.shared)
    }
  }

  // Pass up the first planned mutation only when an equally priced,
  // off-plan mutation is legal on this same shelf or in this same draft.
  let passed: { reef: ReefId, wanted: string, taken: string } | undefined
  function cardChoice(pick: string, cards: Offer[]) {
    if (options.control !== 'alternate-card' || passed || !plan.cards.includes(pick)) {
      return pick
    }

    const price = cards.find(c => c.id === pick)!.price
    const other = cards.find(c => c.type === 'mutation' && !plan.cards.includes(c.id) && c.price === price)
    if (!other) {
      return pick
    }
    passed = { reef: trial.run.game.map.id, wanted: pick, taken: other.id }
    return other.id
  }

  function act(action: string) {
    decisions.push(trial.run.game.map.id + '/' + action)
    trial.act(action)
  }

  while (trial.phase !== 'won' && trial.phase !== 'lost') {
    const run = trial.run
    const { game, colony } = run
    if (run.evolution) {
      const offers = run.evolution.offers
      offersSeen.push(offers.map(o => o.id))
      if (offers.filter(relevant).length < 2) {
        emptyChoices++
      }
      if (locked && offers.every(o => o.type === 'recruit' && !allow.includes(o.kind!))) {
        forced.push(game.map.id)
      }
      const choice = (learning ? undefined : tactical(offers)) ?? offers[0].id
      if (run.index === 0 && !plan.partners.some(kind => kind === choice)) {
        firstMiss = true
      }
      act('evolve ' + cardChoice(choice, offers))
      continue
    }
    if (run.shop) {
      while (options.control !== 'skip-shops') {
        const cards = run.shop.offers.filter(o => !run.buyError(o.id))
        const pair = locked && !branch && branchChoice(run, plan)
        let pick: string | undefined
        if (pair) {
          branch = game.map.id + '/' + pair.mutation
          if (options.third) {
            allow.push(pair.recruit)
          }
          pick = options.third ? pair.recruit : pair.mutation
        } else if (learning) {
          pick = cards[0]?.id
        } else {
          const support = cards.find(c => ['power', 'haste', 'reach'].includes(c.id))
          pick = (skilled || options.supportFirst) && game.map.id === 'crown' && support ? support.id : tactical(cards)
          if (!pick && (options.refresh || expert) && !run.shop.roll && colony.shells! >= 2 + run.refreshPrice && !run.refreshError()) {
            act('refresh')
            continue
          }
          if (!pick && (!locked || game.map.id === 'crown')) {
            pick = support?.id
          }
        }
        if (!pick) {
          break
        }
        mutationBuys += Number(!!mutationInfo(pick))
        act('buy ' + cardChoice(pick, cards))
      }
      act('enter')
      continue
    }
    if (trial.phase === 'reward') {
      const priority = game.health <= 6 && skilled ? ['restore', 'haste', 'power', 'reach'] : ['haste', 'power', 'reach']
      const gift = learning ? game.rewards[0].id : priority.find(id => game.rewards.some(r => r.id === id))
      act('bless ' + gift)
      continue
    }
    check(trial.phase === 'build', 'Expected a build')
    const reef = game.map.id
    if (game.wave === 1) {
      arrivals.push(game.pearls)
      entryHealth.push(game.health)
      entrySupports = [...colony.supports]
      planted.set(reef, new Set())
      if (options.strength) {
        const stats = game.stats.bind(game)
        const factor = options.strength[plan.opener]
        game.stats = (...args) => {
          const base = stats(...args)
          if (args[0] === plan.opener) {
            base.damage *= factor
          }
          return base
        }
      }
      if (options.tune?.reef === reef) {
        const stats = game.enemyStats.bind(game)
        const factor = options.tune.hp
        game.enemyStats = (...args) => {
          const base = stats(...args)
          return { ...base, hp: base.hp * factor }
        }
      }
    }
    const stayOnPlan = locked || options.control === 'bench-fallbacks'
    const team = colony.roster.filter(k => !stayOnPlan || allow.includes(k))
    const rotation = team.flatMap((kind, i) => i && kind !== 'reed' && kind !== 'spore' ? [kind, plan.opener] : [kind])
    if (expert) {
      // Spend the first few slots on distinct roles. Repeat damage plants
      // before duplicating a slow, pull or mark on the same piece of water.
      const area: Species[] = team.filter(k => k === 'reed' || k === 'spore')
      const support = team.filter(k => k !== plan.opener && !area.includes(k))
      rotation.splice(0, rotation.length, plan.opener, ...area, ...support, plan.opener, ...area)
    }
    const formation = options.formation ?? (skilled && reef === 'crown'
      ? plan.opener === 'urchin' ? 'spread' : 'compact' : layout)
    const isolated = !learning && plan.opener === 'urchin'
    const before = game.pearls
    const budget = before + game.turrets.reduce((n, t) => n + (t.paid ?? 0), 0)
    const fraction = [0.22, 0.18, 0.13, 0.08, 0][run.index]
    const leaked = trial.waves.at(-1)
    const respond = expert && leaked && leaked.reef === reef && leaked.hpBefore > leaked.hpAfter
    const reserve = learning || respond || game.health < 6 || (!game.turrets.length && game.wave > 1)
      ? 0 : Math.floor(budget * fraction * (skilled ? 1.2 : 1))
    // Preserve the original bias for older charts. Follow the seed to the center or east.
    const goal = game.map.seed
    const nearSeed = (p: { x: number, z: number }) =>
      Math.hypot(p.x - (goal.x > 0 ? goal.x - 2 : 1), p.z - (goal.z - 2 * Math.sign(goal.z))) < 6
    const prefer = (p: { x: number, z: number }, kind: Species) => {
      if (specialist && reef === 'crown' && game.turrets.length < 4) {
        return nearSeed(p) && (kind !== 'urchin' || !!game.solitude(p))
      }
      if (isolated) {
        return kind === 'urchin' ? !!game.solitude(p) : !game.turrets.some(t =>
          t.kind === 'urchin' && Math.hypot(p.x - t.x, p.z - t.z) <= 4.8)
      }
      return reef === 'crown' && formation === 'compact' && nearSeed(p)
    }
    const paid = new Map(game.turrets.map(t => [t.id, t.paid ?? 0]))
    if (options.coverage) {
      cover(trial, rotation, reserve)
    } else if (routeSites) {
      invest(trial, formation, rotation, spending, undefined, reserve, routePlacement(game))
    } else {
      invest(trial, formation, rotation, spending, isolated || reef === 'crown' ? prefer : undefined, reserve)
    }
    spend[reef] = (spend[reef] ?? 0) + before - game.pearls
    for (const t of game.turrets) {
      investment[t.kind] = (investment[t.kind] ?? 0) + (t.paid ?? 0) - (paid.get(t.id) ?? 0)
      placed.add(t.kind)
      planted.get(reef)!.add(t.kind)
    }
    trial.act('go')
    for (const [key, hits] of Object.entries(trial.waves.at(-1)!.triggers)) {
      triggers[key] = (triggers[key] ?? 0) + hits
    }
  }
  const { colony } = trial.run
  const last = trial.waves.at(-1)!
  return {
    seed, combatVersion: trial.run.game.combatVersion, plan: plan.id, opener: plan.opener,
    style, all, layout, spending, coverage: !!options.coverage, routeSites,
    ...(options.formation && { formationOverride: options.formation }),
    control: options.control, passed, branch, forced, offersSeen, firstMiss, emptyChoices, entryHealth, entrySupports,
    leaks: trial.waves.filter(w => w.hpAfter < w.hpBefore).map(w => ({
      reef: w.reef, wave: w.wave, lost: w.hpBefore - w.hpAfter, causes: w.leaks,
    })),
    won: trial.phase === 'won', reef: last.reef, wave: last.wave, health: last.hpAfter,
    waves: trial.waves.length, placed: [...placed], active: [...active], roster: colony.roster,
    planted: Object.fromEntries([...planted].map(([reef, set]) => [reef, [...set]])),
    mutations: colony.mutations, mutationBuys, triggers, damage, shells: colony.shells, investment, spend, arrivals, decisions,
  }
}
export type Run = ReturnType<typeof play>
