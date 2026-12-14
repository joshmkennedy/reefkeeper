import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deepStrictEqual } from 'node:assert'
import { playModel, withCodex, type Player, type TurnLog } from '../codex.ts'
import { Trial, type TrialOptions } from '../play.ts'
import { observeCombat } from './strategySignals.ts'
import type { Rating } from '../rating.ts'
import { studyTrial, type Treatment } from './studyReef.ts'
import type { Species } from '../../../src/species.ts'
import { costAtLevel } from '../../../src/game.ts'
import { revision } from '../../revision.ts'

export const briefs: [string, Species[], string][] = [
  ['open', ['anemone', 'spore'], 'Choose your own strategy.'],
  ['poison', ['veil', 'anemone', 'maw'], 'Try an upstream poison fan, slow survivors and bite weakened swimmers later on.'],
  ['pierce', ['clam', 'reed'], 'Find a place where a pin can let following swimmers catch up for a piercing shot. The Clam needs two kills within 4 units to fire.'],
  ['expose', ['sponge', 'maw'], 'Arrange for an exposed swimmer to reach the jaws before the mark expires. Try to keep other shots from spending it.'],
  ['pull', ['orchid', 'veil'], 'Pull the leader back into its own school and poison the group.'],
  ['blast', ['spore', 'anemone'], 'Try slowing a group for a delayed area blast, using different stages of the route.'],
  ['split', ['anemone', 'spore'], 'Defend the rims separately. Adapt to the displayed enemy mix when it changes.'],
  ['ambush', ['reed', 'sponge', 'anemone'], 'Use a long firing line and a mark or slow. Look for a different angle after each wave.'],
]

export type Scenario = {
  name: string
  player: Player
  setup: TrialOptions
  treatment?: Treatment
  strategy: string
  recap?: boolean
  checkpoint?: number
}

export function round(spacing: number): Scenario[] {
  return briefs.map(([name, recruits, brief]) => ({
    name, player: { model: 'gpt-6.3-astra', effort: 'low' },
    setup: { reef: 'ember', catalysts: [], seed: 106, pearls: 200, health: 10, roster: ['coral', ...recruits] },
    treatment: { offset: 2.5, spacing },
    strategy: 'Consider several creative ways to use these species and the route shape. ' + brief +
      ' Try the idea but prioritize survival and pivot if needed. Do not describe private reasoning. Return only your move and its short public intent.',
  }))
}

async function play(directory: string, scenario: Scenario, deadline: number, previous?: string) {
  const { name, player, treatment, recap, checkpoint } = scenario
  const build = revision()
  const trial = treatment ? studyTrial(scenario.setup, treatment) : new Trial(scenario.setup)
  const strategy = (treatment && treatment.spacing > 1.35
    ? (treatment.all ? 'All' : 'Same-species') + ' centers must be at least ' + treatment.spacing +
      ' units apart. Bank suggestions do not check the extra gap. ' : '') + scenario.strategy
  const turns: TurnLog[] = []
  const signals = observeCombat(trial)
  let rating: Rating | undefined
  let thread: string | null = null
  const file = directory + '/' + name + '.json'
  if (previous) {
    const prior = JSON.parse(readFileSync(previous, 'utf8'))
    deepStrictEqual([prior.setup, prior.treatment, prior.player, prior.strategy, prior.checkpoint, prior.recap],
      [trial.setup, treatment, player, strategy, checkpoint, recap])
    for (const command of prior.result.actions) {
      trial.act(command)
    }
    deepStrictEqual(JSON.parse(JSON.stringify(trial.summary())), prior.result)
    turns.push(...prior.turns)
    thread = prior.thread
    if (!thread || prior.rating) {
      throw new Error('Resume only a saved, unrated player thread.')
    }
  }
  function save(error?: string) {
    const record = { build, player, name, treatment, recap, checkpoint, strategy, setup: trial.setup,
      turns, result: trial.summary(), signals, rating, error, thread }
    writeFileSync(file + '.tmp', JSON.stringify(record, null, 2), { mode: 0o600 })
    renameSync(file + '.tmp', file)
  }

  save()
  try {
    await withCodex(player, async (decide, rate, id) => {
      const choose = (prompt: string) => {
        const { game, colony } = trial.run
        if (treatment?.upgrade && game.map.id === 'ember' && (trial.phase === 'build' || trial.phase === 'wave')) {
          const prices = Object.fromEntries(colony.roster.map(k => {
            const factor = treatment.upgrade?.[k] ?? 1
            const costs = [1, 2].map(level => Math.round((costAtLevel(k, level + 1) - costAtLevel(k, level)) * factor))
            return [k, costs]
          }))
          prompt += '\nUse these exact upgrade prices [to L2, to L3] in place of the default percentages. ' + JSON.stringify(prices)
        }
        const last = signals.at(-1)
        if (!recap || !last) {
          return decide(prompt)
        }
        const damage = Object.fromEntries(Object.entries(last.damage).map(([k, d]) => [k, Math.round(d)]))
        return decide(prompt + '\nLatest wave so far. Damage by species, interaction counts and escaped HP: ' +
          JSON.stringify({ ...last, damage }))
      }
      await playModel(trial, choose, trial.setup.reef ? 32 : 60, strategy, turns, () => {
        thread = id()
        save()
      }, checkpoint)
      rating = await rate(trial.summary())
      save()
    }, { deadline, resume: thread ?? undefined })
  } catch (error) {
    save(String(error))
    throw error
  }
  console.log(new Date().toISOString(), name, trial.phase, trial.summary().health, rating?.variety, rating?.replay)
}

async function main() {
  const [, , directory, config, until, resumeFirst] = process.argv
  const deadline = until ? Date.parse(until) : Infinity
  if (!directory || !config || !(deadline > Date.now())) {
    throw new Error('Pass a new output directory and standard, spaced or a scenario JSON file. Optional last argument is an ISO deadline.')
  }
  const scenarios: Scenario[] = config === 'standard' || config === 'spaced'
    ? round(config === 'standard' ? 1.35 : 6)
    : JSON.parse(readFileSync(config, 'utf8'))
  if (new Set(scenarios.map(s => s.name)).size !== scenarios.length ||
      scenarios.some(s => !/^[a-z0-9_-]+$/i.test(s.name) || (s.setup.reef && s.treatment && s.setup.seed === undefined))) {
    throw new Error('Use distinct simple trial names and explicit schedules for isolated reef comparisons.')
  }
  mkdirSync(directory, { mode: 0o700 })
  for (const scenario of scenarios) {
    if (Date.now() >= deadline) {
      break
    }
    await play(directory, scenario, deadline, scenario === scenarios[0] ? resumeFirst : undefined)
  }
}

if (import.meta.main) {
  await main()
}
