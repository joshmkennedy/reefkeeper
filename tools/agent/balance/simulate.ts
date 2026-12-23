import { summarizeCombat } from '../../../src/combatStats.ts'
import { encounter, planWave } from '../../../src/encounters.ts'
import type { Game, Species } from '../../../src/game.ts'
import { invest } from '../pace.ts'
import { Trial, check } from '../play.ts'
import type { Scenario } from './cases.ts'

// Keep the authored timing and actual scaled stats even if a defense still
// kills everything. Share each forecast across the cases that encounter it.
function school(game: Game) {
  const id = game.encounterId
  const swimmers: Record<string, ReturnType<Game['enemyStats']>> = {}
  for (const { kind, variant } of planWave(id, game.map.routes.length)) {
    swimmers[kind + '/' + variant] ??= game.enemyStats(kind, variant)
  }
  return { packs: encounter(id).packs, swimmers, routes: game.routeCounts }
}

type Schools = Record<string, ReturnType<typeof school>>

function reinforce(trial: Trial, scenario: Scenario) {
  const { game } = trial.run
  if (scenario.reef === 'expedition') {
    // Only use species acquired through legal offers. Cover Crown's three gates.
    invest(trial, game.map.id === 'crown' ? scenario.crownLayout ?? 'spread' : scenario.layout)
    return
  }
  if (game.wave === 1 && scenario.opening) {
    for (const [kind, x, z, level = 1] of scenario.opening) {
      trial.act(`plant ${kind} ${x} ${z}`)
      for (let n = 1; n < level; n++) {
        trial.act('upgrade ' + game.turrets.at(-1)!.id)
      }
    }
  } else if (!scenario.skipBuying?.includes(game.wave)) {
    if (scenario.upgradeFirst?.wave === game.wave) {
      const { plantId } = scenario.upgradeFirst
      const plant = game.turrets.find(t => t.plantId === plantId)
      check(plant, 'Missing plant for priority upgrade.')
      trial.act('upgrade ' + plant.id)
    }
    invest(trial, scenario.layout, scenario.plants, scenario.spending)
  }
  if (scenario.target) {
    const [kind, priority] = scenario.target
    for (const turret of game.turrets) {
      if (turret.kind === kind && turret.target !== priority) {
        trial.act(`target ${turret.id} ${priority}`)
      }
    }
  }
}

function prepare(trial: Trial, scenario: Scenario) {
  const decisions: string[] = []
  const choose = (action: string) => {
    trial.act(action)
    decisions.push(action)
  }
  if (scenario.reef === 'expedition' && trial.run.evolution) {
    const cards = trial.run.evolution.offers
    const preferred = scenario.plants.find(kind => cards.some(c => c.id === kind))
    choose('evolve ' + (preferred ?? cards.find(c => c.type === 'mutation')?.id ?? cards[0].id))
  }
  if (scenario.reef === 'expedition' && trial.run.shop) {
    const run = trial.run
    if (scenario.shop === 'early' || (scenario.shop === 'save' && run.game.map.id !== 'kelp')) {
      while (true) {
        const cards = run.shop!.offers.filter(card => !run.buyError(card.id))
        const wanted = scenario.plants.find(kind => cards.some(c => c.id === kind))
        const pick = wanted ?? cards.find(c => c.type === 'mutation')?.id ?? cards[0]?.id
        if (!pick) {
          break
        }
        choose('buy ' + pick)
      }
    }
    choose('enter')
  }
  if (trial.phase === 'reward') {
    const choice = ['haste', 'power', 'reach'].find(id => trial.run.game.rewards.some(r => r.id === id))
    check(choice, 'No matching blessing.')
    choose('bless ' + choice)
  }
  return decisions
}

function simulate(scenario: Scenario, schools: Schools) {
  const { reef, seed, question, id, ...conditions } = scenario
  const opener = scenario.opener
  // The reviewed matrix and Crown cluster use fixed coordinates on the original charts.
  const setup = { seed, opener, combatVersion: 22 as const }
  const trial = new Trial(reef === 'expedition' ? { ...setup, catalysts: scenario.catalysts } : {
    ...setup, reef, pearls: scenario.pearls, health: scenario.health, mutations: scenario.mutations, supports: scenario.supports,
    roster: [...new Set<Species>([opener ?? 'coral', ...scenario.plants])],
  })
  trial.run.trackCombat()
  const waves = []
  while (trial.phase !== 'won' && trial.phase !== 'lost') {
    const decisions = prepare(trial, scenario)
    if (trial.run.result) {
      break
    }
    const { game, colony } = trial.run
    check(trial.phase === 'build', 'Expected to prepare a defense.')
    const incoming = game.map.id + '/' + game.encounterId
    schools[incoming] ??= school(game)
    const budget = game.pearls
    const actionsBefore = trial.actions.length
    reinforce(trial, scenario)
    // Combat uses transient IDs. Address upgrades by permanent plant ID.
    const purchases = trial.actions.slice(actionsBefore).map(action => {
      const [verb, id, priority] = action.split(' ')
      if (verb === 'plant') {
        return action
      }
      const turret = game.turrets.find(t => t.id === Number(id))!
      return [verb, turret.plantId, priority].filter(Boolean).join(' ')
    })
    const spent = budget - game.pearls
    const shells = colony.shells
    trial.act('go')

    const w = trial.waves.at(-1)!
    const report = summarizeCombat([game.report!.waves.at(-1)!])
    const output = Object.fromEntries(report.species.map(s => [s.kind, {
      damage: Math.round(s.damage), attacks: s.attacks, effects: s.effects,
    }]))
    waves.push({
      at: w.reef + '/' + w.wave, incoming, decisions, budget, spent, purchases, shells,
      health: w.hpAfter, pearls: w.pearlsAfter, kills: w.kills, leaks: w.leaks,
      destroyed: w.destroyed, seconds: w.seconds, triggers: w.triggers, output,
    })
  }
  const end = trial.summary()
  check(end.status !== 'unfinished', 'Unfinished case.')
  return { conditions: { reef, seed, ...conditions }, status: end.status, waves }
}

export type Result = ReturnType<typeof simulate>
export type Snapshot = { build: string; schools: Schools; results: Record<string, Result> }

export function runCases(cases: readonly Scenario[], build: string): Snapshot {
  const schools: Schools = {}
  const results: Snapshot['results'] = {}
  for (const scenario of cases) {
    check(!Object.hasOwn(results, scenario.id), 'Duplicate case ' + scenario.id)
    try {
      results[scenario.id] = simulate(scenario, schools)
    } catch (error) {
      throw new Error(scenario.id + ' could not run. ' + String(error), { cause: error })
    }
  }
  return { build, schools, results }
}

export function reefOutcome(scenario: Scenario) {
  const { seed, id } = scenario
  check(scenario.reef !== 'expedition', 'Expected an isolated reef.')
  const { waves, status } = runCases([scenario], '').results[id]
  const last = waves.at(-1)!
  const leak = waves.find(w => Object.keys(w.leaks).length)
  return {
    seed, won: status === 'won', health: last.health, waves: waves.length,
    firstLeak: leak ? Number(leak.at.split('/')[1]) : null,
    leaks: leak?.leaks ?? {}, opening: waves[0].purchases, spent: waves[0].spent,
    secondWavePurchases: waves[1]?.purchases ?? [],
    healthByWave: waves.map(w => w.health),
  }
}
