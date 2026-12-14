// Internal replay test. Take the first recruit offered at each evolution
// and at the first shop. At Ember try all four trios from that exact draft.
import { readFileSync } from 'node:fs'
import type { CombatVersion } from '../../../src/game.ts'
import { seeded32 } from '../../../src/random.ts'
import type { Species } from '../../../src/species.ts'
import { replay } from '../experiments.ts'
import { Trial } from '../play.ts'
import { spreadKelp, studySeeds } from './expeditionStudy.ts'
import { templeMoves } from './kelpStudy.ts'
import { trios, type Team } from './rosterStudy.ts'
import { defendEmber, type Plan } from './strategyStudy.ts'
import { nearby } from './toleranceStudy.ts'

type Example = { team: Team; rules: string; plan: Plan }
export type Policy = 'trio' | 'wide'

function key(kinds: Species[]) {
  return kinds.slice().sort().join('/')
}

export function readExamples(rows: Example[], version: CombatVersion) {
  const plans = new Map<string, Plan>()
  const rule = version === 1 ? 'classic' : 'current'
  for (const row of rows) {
    if (row.rules !== rule) {
      continue
    }
    const team = key(row.team)
    if (plans.has(team) || team !== key([...new Set(row.plan.plants.map(p => p[0]))])) {
      throw new Error('Duplicate team or mismatched example for ' + team)
    }
    plans.set(team, row.plan)
  }
  if (![...trios()].every(team => plans.has(key(team)))) {
    throw new Error('Pass the complete roster study for ' + rule)
  }
  return plans
}

function recruitFirst(t: Trial, shop: boolean) {
  const cards = shop ? t.run.shop!.offers : t.run.evolution!.offers
  const recruit = cards.find(card => card.type === 'recruit')
  if (!recruit) {
    throw new Error('Expected an open recruit slot.')
  }
  t.act((shop ? 'buy ' : 'evolve ') + recruit.id)
}

// Stop at the second shop. Replays can compare either the next investment
// or the cost of buying here without granting a free recruit or extra cash.
export function draft(seed: number, combatVersion: CombatVersion, policy: Policy) {
  const t = new Trial({ seed, combatVersion, catalysts: [] })
  for (const command of templeMoves) {
    t.act(command)
  }
  recruitFirst(t, false)
  recruitFirst(t, true)
  t.act('enter')
  spreadKelp(t, t.run.colony.roster.slice(1), policy)
  if (t.phase !== 'lost') {
    recruitFirst(t, false)
  }
  return t
}

export function playRoster(seed: number, combatVersion: CombatVersion, policy: Policy, plans: Map<string, Plan>) {
  const t = draft(seed, combatVersion, policy)
  if (t.phase === 'lost') {
    return { setup: t.setup, policy, prefix: t.actions, arrival: undefined, options: [] }
  }
  t.act('enter')
  const { pearls, health, roster } = t.run.colony

  // Always start from the same legal command history. Even the placement
  // error at each purchase is paired. No selection sees the wave outcome.
  const options = roster.map(omit => {
    const trio = roster.filter(kind => kind !== omit)
    const team = key(trio)
    const plan = nearby(plans.get(team)!, seeded32(seed ^ 0x453ed98a))
    const trial = replay(t.setup, t.actions)
    const { result } = defendEmber(trial, plan, { offset: 0, spacing: 1.35 })
    const actions = result.actions.slice(t.actions.length)
    const planted = trio.every(kind => actions.some(move => move.startsWith('plant ' + kind + ' ')))
    return { team, omit, planted, actions, health: result.health, wave: result.wave, won: result.status === 'won' }
  })
  return { setup: t.setup, policy, prefix: t.actions, arrival: { pearls, health, roster }, options }
}

type Row = ReturnType<typeof playRoster>

export function summarizeRosters(rows: Row[]) {
  const shopCurrency = rows[0]?.setup.shopCurrency ?? 'pearls'
  if (!rows.length || new Set(rows.map(row => row.setup.seed)).size !== rows.length ||
      rows.some(r => r.policy !== rows[0].policy || r.setup.combatVersion !== rows[0].setup.combatVersion ||
        (r.setup.shopCurrency ?? 'pearls') !== shopCurrency)) {
    throw new Error('Use unique draws with the same policy and rules.')
  }
  const wins = (row: Row) => row.options.filter(o => o.planted && o.won)
  const choices = [0, 0, 0, 0, 0]
  for (const row of rows) {
    if (row.arrival) {
      choices[wins(row).length]++
    }
  }
  // The last recruit joined after Kelp. Omitting it keeps the Kelp trio.
  const stayed = (row: Row) => row.options.find(o => o.omit === row.arrival?.roster.at(-1))
  return {
    version: rows[0].setup.combatVersion, shopCurrency, policy: rows[0].policy, draws: rows.length,
    reached: rows.filter(r => r.arrival).length, choices,
    keep: rows.filter(r => stayed(r)?.won).length,
    rescued: rows.filter(r => stayed(r)?.won === false && wins(r).length).length,
    withoutCoral: rows.filter(r => wins(r).some(o => o.omit === 'coral')).length,
    winningTeams: new Set(rows.flatMap(r => wins(r).map(o => o.team))).size,
    winningRosters: new Set(rows.filter(r => wins(r).length).map(r => key(r.arrival!.roster))).size,
    unfinishedBuildWins: rows.flatMap(r => r.options).filter(o => !o.planted && o.won).length,
  }
}

if (import.meta.main && process.argv[2] === 'report') {
  for (const file of process.argv.slice(3)) {
    console.log(JSON.stringify(summarizeRosters(readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line)))))
  }
} else if (import.meta.main) {
  const [, , file, version, draws = '32', policy = 'trio'] = process.argv
  if (!file || (version !== '1' && version !== '2') || (policy !== 'trio' && policy !== 'wide')) {
    throw new Error('Pass a roster study JSONL, 1 or 2, a draw count or prior file and trio or wide.')
  }
  const rows = readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  const combat = version === '1' ? 1 : 2
  const examples = readExamples(rows, combat)
  const seeds = studySeeds(draws)
  for (const [index, seed] of seeds.entries()) {
    console.log(JSON.stringify(playRoster(seed, combat, policy, examples)))
    if ((index + 1) % 8 === 0) {
      console.error(new Date().toISOString(), index + 1, '/', seeds.length)
    }
  }
}
